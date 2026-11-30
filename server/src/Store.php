<?php
declare(strict_types=1);
namespace Flowlace;

/* Workspace records in MySQL — port of the desktop store (shared/store.js), one logical workspace per company.

   - Every list item (project, task, deliverable, person…) is one record (company, coll, id) with its own version.
     Single objects (company details, workflow standard…) are records with id "_".
   - EVERY query is limited to the company of the request context (Ctx), which comes from the session after a membership
     check — a company id sent by the browser is never used. The same id can exist in two companies without clashing.
   - Clients send batches of put / del / move operations; a batch is applied in one transaction: all or nothing.
   - Each put/del carries the version the client started from. If the record changed since then (and the new content
     differs) the batch is rejected with the current version for review — never a silent "last save wins".
   - Repeating a batch id (a retry after a lost reply) returns the first result instead of applying it twice.
   - Each committed batch gets a sequence number per company; clients ask for "everything since N" (polling).
   - Reads and writes are filtered by project access and checked against the role's permissions (Perm). */
final class Store
{
    public static function company(int $cid): array { return Db::one('SELECT id, name, status, seq, epoch, data_version FROM companies WHERE id = ?', [$cid]) ?? []; }

    /* SQL condition + params limiting rows to the company and to what $c may see. */
    private static function scope(Ctx $c, string $col = 'project_id', string $ccol = 'company_id'): array
    {
        $ids = $c->projectIds();
        $w = "$ccol = ?"; $p = [$c->companyId()];
        if ($ids === null) return [$w, $p];
        if (!$ids) return ["$w AND $col IS NULL", $p];
        return ["$w AND ($col IS NULL OR $col IN (" . Db::marks(count($ids)) . '))', array_merge($p, $ids)];
    }

    /* Changes whenever company, role, permissions or project list change (the open page then reloads). */
    public static function accessKey(Ctx $c): string
    {
        if (!$c->hasCompany()) return 'none';
        $ids = $c->projectIds();
        if ($ids !== null) sort($ids, SORT_STRING);
        $perms = $c->perms(); sort($perms);
        return substr(hash('sha256', $c->companyId() . '|' . ($c->isPlatform() ? 'P' : '') . ($c->isOwner() ? 'O' : '') . '|' . implode(',', $perms) . '|' . ($ids === null ? '*' : implode(',', $ids))), 0, 16);
    }

    private static function recJson(array $r): string
    {
        return '{"coll":' . json_encode($r['coll']) . ',"id":' . json_encode($r['id']) . ',"v":' . (int)$r['version'] . ',"pos":' . ($r['pos'] === null ? 'null' : json_encode((float)$r['pos'])) . ',"data":' . $r['data'] . '}';
    }

    /* Whole visible workspace of the current company, as a JSON string. */
    public static function snapshotJson(Ctx $c): string
    {
        [$w, $p] = self::scope($c);
        $co = self::company($c->companyId());       // seq first: a change committed while reading is sent again by the next poll
        $st = Db::q("SELECT coll, id, data, version, pos FROM records WHERE deleted = 0 AND $w ORDER BY coll, pos, id", $p);
        $parts = [];
        while ($r = $st->fetch()) $parts[] = self::recJson($r);
        $head = ['ok' => true, 'workspace' => ['id' => 'company-' . $co['id'], 'name' => $co['name'], 'companyId' => (int)$co['id']], 'seq' => (int)$co['seq'], 'epoch' => (int)$co['epoch'],
            'dataVersion' => (int)$co['data_version'], 'accessKey' => self::accessKey($c)];
        return substr(json_encode($head, JSON_UNESCAPED_UNICODE), 0, -1) . ',"records":[' . implode(',', $parts) . ']}';
    }

    /* Records changed after `since` that $c may see. A record that left the user's projects is sent as deleted. */
    public static function changesJson(Ctx $c, int $since): string
    {
        $co = self::company($c->companyId());
        [$w, $p] = self::scope($c);
        $st = Db::q("SELECT coll, id, data, version, pos, deleted FROM records WHERE seq > ? AND $w ORDER BY seq, coll, pos", array_merge([$since], $p));
        $parts = []; $seen = [];
        while ($r = $st->fetch()) {
            $seen[$r['coll'] . "\1" . $r['id']] = 1;
            $parts[] = (int)$r['deleted'] ? '{"coll":' . json_encode($r['coll']) . ',"id":' . json_encode($r['id']) . ',"v":' . (int)$r['version'] . ',"deleted":true}' : self::recJson($r);
        }
        if ($c->projectIds() !== null) {
            [$w2, $p2] = self::scope($c, 'c.old_project_id', 'c.company_id');
            $gone = Db::all("SELECT DISTINCT c.coll, c.rid, r.version FROM changes c JOIN records r ON r.company_id = c.company_id AND r.coll = c.coll AND r.id = c.rid
                             WHERE c.seq > ? AND c.old_project_id IS NOT NULL AND $w2", array_merge([$since], $p2));
            foreach ($gone as $g) {
                if (isset($seen[$g['coll'] . "\1" . $g['rid']])) continue;
                $parts[] = '{"coll":' . json_encode($g['coll']) . ',"id":' . json_encode($g['rid']) . ',"v":' . (int)$g['version'] . ',"deleted":true}';
            }
        }
        $head = ['ok' => true, 'seq' => (int)$co['seq'], 'epoch' => (int)$co['epoch'], 'accessKey' => self::accessKey($c)];
        return substr(json_encode($head), 0, -1) . ',"records":[' . implode(',', $parts) . ']}';
    }

    /* Applies a batch in the current company. Returns the response array. */
    public static function commit(object $batch, Ctx $c): array
    {
        $err = Schema::checkBatch($batch);
        if ($err) return ['ok' => false, 'kind' => 'invalid', 'message' => $err];
        foreach ($batch->ops as $op) {
            if ($op->type === 'put') {
                $size = strlen(Canon::encode($op->data));
                if ($size > (Schema::isSingleton($op->coll) ? Schema::MAX_SINGLETON : Schema::MAX_RECORD)) return ['ok' => false, 'kind' => 'invalid', 'message' => "{$op->coll}/{$op->id} is too large (" . round($size / 1024) . ' KB).'];
            }
        }
        $cid = $c->companyId();
        $prev = Db::one('SELECT result, user_id, company_id FROM batches WHERE op_id = ?', [$batch->opId]);
        if ($prev) {
            if ((int)$prev['user_id'] !== $c->userId() || (int)$prev['company_id'] !== $cid) return ['ok' => false, 'kind' => 'invalid', 'message' => 'Operation id already used.'];
            return json_decode($prev['result'], true) + ['replayed' => true];
        }

        $pdo = Db::pdo();
        $at = now_utc(); $uid = $c->userId(); $uname = (string)$c->user()['name'];
        $pdo->beginTransaction();
        try {
            $seq = (int)Db::val('SELECT seq FROM companies WHERE id = ? FOR UPDATE', [$cid]) + 1;     // serialises commits of this company
            $conflicts = []; $results = []; $changes = []; $forbidden = []; $invalid = [];
            $nextPos = []; $newProjects = [];
            $posFor = function (string $coll) use (&$nextPos, $cid): float {
                if (!isset($nextPos[$coll])) { $m = Db::val('SELECT MAX(pos) FROM records WHERE company_id = ? AND coll = ?', [$cid, $coll]); $nextPos[$coll] = ($m === null ? 0 : (float)$m) + 1024; }
                $p = $nextPos[$coll]; $nextPos[$coll] += 1024; return $p;
            };
            $get = $pdo->prepare('SELECT coll, id, data, version, pos, deleted, project_id, updated_at, updated_by_name FROM records WHERE company_id = ? AND coll = ? AND id = ? FOR UPDATE');
            foreach ($batch->ops as $op) {
                $get->execute([$cid, $op->coll, $op->id]);
                $cur = $get->fetch() ?: null;
                $curData = $cur && $cur['data'] !== null ? json_decode($cur['data'], false) : null;
                $why = Perm::checkWrite($c, $op, $cur, $curData);
                if ($why === null && $op->type === 'put') $why = Perm::checkAssignee($c, $op->coll, $op->data, $cur && !(int)$cur['deleted'] ? $curData : null);
                if ($why !== null) { $forbidden[] = ['coll' => $op->coll, 'id' => $op->id, 'reason' => $why]; continue; }
                if ($forbidden) continue;
                $hasPos = property_exists($op, 'pos') && $op->pos !== null;
                $isColl = Schema::isColl($op->coll);

                if ($op->type === 'move') {
                    if ($cur && !(int)$cur['deleted']) {
                        Db::q('UPDATE records SET pos = ?, seq = ? WHERE company_id = ? AND coll = ? AND id = ?', [(float)$op->pos, $seq, $cid, $op->coll, $op->id]);
                        $results[] = ['coll' => $op->coll, 'id' => $op->id, 'v' => (int)$cur['version'], 'pos' => (float)$op->pos];
                    }
                    continue;
                }
                if ($op->type === 'put') {
                    $json = Canon::encode($op->data);
                    $label = Schema::recordLabel($op->coll, $op->data);
                    $pid = Schema::projectOf($op->coll, $op->id, $op->data);
                    if (!$cur) {
                        if ($op->base !== 0) { $conflicts[] = self::conflictOf($op, null, 'missing'); continue; }
                        $pos = $isColl ? ($hasPos ? (float)$op->pos : $posFor($op->coll)) : null;
                        Db::q('INSERT INTO records (company_id, coll, id, data, version, pos, deleted, seq, project_id, created_at, created_by, updated_at, updated_by, updated_by_name)
                               VALUES (?, ?, ?, ?, 1, ?, 0, ?, ?, ?, ?, ?, ?, ?)', [$cid, $op->coll, $op->id, $json, $pos, $seq, $pid, $at, $uid, $at, $uid, $uname]);
                        $results[] = ['coll' => $op->coll, 'id' => $op->id, 'v' => 1, 'pos' => $pos];
                        $changes[] = [$op->coll, $op->id, 'create', 1, $label, $pid, null];
                        if ($op->coll === 'projects') { $newProjects[] = $op->id; $c->grantedProject($op->id); }
                    } elseif ((int)$cur['deleted']) {
                        if ($op->base !== (int)$cur['version']) { $conflicts[] = self::conflictOf($op, $cur, 'deleted'); continue; }
                        $v = (int)$cur['version'] + 1;
                        $pos = $isColl ? ($hasPos ? (float)$op->pos : ($cur['pos'] !== null ? (float)$cur['pos'] : $posFor($op->coll))) : null;
                        self::update($cid, $json, $v, $pos, $seq, $pid, $at, $uid, $uname, $op);
                        $results[] = ['coll' => $op->coll, 'id' => $op->id, 'v' => $v, 'pos' => $pos];
                        $changes[] = [$op->coll, $op->id, 'restore', $v, $label, $pid, $cur['project_id']];
                        if ($op->coll === 'projects') { $newProjects[] = $op->id; $c->grantedProject($op->id); }
                    } elseif ($cur['data'] === $json) {
                        if ($hasPos && (float)$op->pos !== (float)$cur['pos']) Db::q('UPDATE records SET pos = ?, seq = ? WHERE company_id = ? AND coll = ? AND id = ?', [(float)$op->pos, $seq, $cid, $op->coll, $op->id]);
                        $results[] = ['coll' => $op->coll, 'id' => $op->id, 'v' => (int)$cur['version'], 'pos' => $hasPos ? (float)$op->pos : ($cur['pos'] === null ? null : (float)$cur['pos']), 'unchanged' => true];
                    } elseif ((int)$cur['version'] !== $op->base) {
                        $conflicts[] = self::conflictOf($op, $cur, 'changed');
                    } else {
                        $v = (int)$cur['version'] + 1;
                        $pos = $hasPos ? (float)$op->pos : ($cur['pos'] === null ? null : (float)$cur['pos']);
                        self::update($cid, $json, $v, $pos, $seq, $pid, $at, $uid, $uname, $op);
                        $results[] = ['coll' => $op->coll, 'id' => $op->id, 'v' => $v, 'pos' => $pos];
                        $changes[] = [$op->coll, $op->id, 'update', $v, $label, $pid, $cur['project_id'] !== $pid ? $cur['project_id'] : null];
                    }
                    continue;
                }
                // del
                if (!$cur || (int)$cur['deleted']) { $results[] = ['coll' => $op->coll, 'id' => $op->id, 'v' => $cur ? (int)$cur['version'] : 0, 'deleted' => true, 'unchanged' => true]; continue; }
                if ((int)$cur['version'] !== $op->base) { $conflicts[] = self::conflictOf($op, $cur, 'changed'); continue; }
                $v = (int)$cur['version'] + 1;
                Db::q('UPDATE records SET version = ?, deleted = 1, seq = ?, updated_at = ?, updated_by = ?, updated_by_name = ? WHERE company_id = ? AND coll = ? AND id = ?', [$v, $seq, $at, $uid, $uname, $cid, $op->coll, $op->id]);
                $results[] = ['coll' => $op->coll, 'id' => $op->id, 'v' => $v, 'deleted' => true];
                $changes[] = [$op->coll, $op->id, 'delete', $v, Schema::recordLabel($op->coll, $curData), $cur['project_id'], null];
            }
            if ($forbidden) {
                $pdo->rollBack();
                return ['ok' => false, 'kind' => 'forbidden', 'message' => $forbidden[0]['reason'] . (count($forbidden) > 1 ? ' (' . count($forbidden) . ' changes refused.)' : ''), 'keys' => $forbidden];
            }
            if ($conflicts) { $pdo->rollBack(); return ['ok' => false, 'kind' => 'conflict', 'conflicts' => $conflicts]; }
            // links must stay inside the company: a record of a project needs that project here; a task's deliverable must be of the same project
            $orphans = [];
            foreach ($batch->ops as $op) {
                if ($op->type !== 'put' || !in_array($op->coll, Schema::PROJECT_CHILDREN, true)) continue;
                if (!Db::val("SELECT 1 FROM records WHERE company_id = ? AND coll = 'projects' AND id = ? AND deleted = 0", [$cid, $op->data->projectId])) { $orphans[] = ['coll' => $op->coll, 'id' => $op->id, 'projectId' => $op->data->projectId, 'data' => $op->data]; continue; }
                if ($op->coll === 'tasks' && !empty($op->data->deliverableId) && is_string($op->data->deliverableId)) {
                    $dp = Db::val("SELECT project_id FROM records WHERE company_id = ? AND coll = 'deliverables' AND id = ? AND deleted = 0", [$cid, $op->data->deliverableId]);
                    if ($dp !== null && $dp !== $op->data->projectId) { $pdo->rollBack(); return ['ok' => false, 'kind' => 'invalid', 'message' => 'A task can only belong to a deliverable of the same project.']; }
                }
            }
            if ($orphans) {
                $pdo->rollBack();
                return ['ok' => false, 'kind' => 'missing-parent', 'message' => (count($orphans) === 1 ? 'A change refers' : count($orphans) . ' changes refer') . ' to a project that no longer exists (it was deleted by someone else).', 'keys' => $orphans];
            }
            // whoever creates a project gets access to it automatically (owners see every project anyway)
            foreach ($newProjects as $p) if (!$c->isOwner()) Db::q('INSERT IGNORE INTO project_access (company_id, user_id, project_id, granted_by, granted_at) VALUES (?, ?, ?, ?, ?)', [$cid, $uid, $p, $uid, $at]);
            $result = ['ok' => true, 'seq' => $seq, 'at' => iso($at), 'epoch' => (int)Db::val('SELECT epoch FROM companies WHERE id = ?', [$cid]), 'by' => ['id' => $uid, 'name' => $uname], 'results' => $results];
            $ins = $pdo->prepare('INSERT INTO changes (company_id, seq, coll, rid, action, version, label, project_id, old_project_id, at, user_id, user_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
            foreach ($changes as $ch) $ins->execute([$cid, $seq, $ch[0], $ch[1], $ch[2], $ch[3], $ch[4], $ch[5], $ch[6], $at, $uid, $uname]);
            Db::q('INSERT INTO batches (company_id, seq, op_id, at, user_id, n_ops, result) VALUES (?, ?, ?, ?, ?, ?, ?)', [$cid, $seq, $batch->opId, $at, $uid, count($batch->ops), json_encode($result, JSON_UNESCAPED_UNICODE)]);
            Db::q('UPDATE companies SET seq = ? WHERE id = ?', [$seq, $cid]);
            $pdo->commit();
            if ($newProjects) $result['accessKey'] = self::accessKey($c);
            return $result;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            throw $e;
        }
    }

    private static function update(int $cid, string $json, int $v, ?float $pos, int $seq, ?string $pid, string $at, int $uid, string $uname, object $op): void
    {
        Db::q('UPDATE records SET data = ?, version = ?, pos = ?, deleted = 0, seq = ?, project_id = ?, updated_at = ?, updated_by = ?, updated_by_name = ? WHERE company_id = ? AND coll = ? AND id = ?',
            [$json, $v, $pos, $seq, $pid, $at, $uid, $uname, $cid, $op->coll, $op->id]);
    }

    private static function conflictOf(object $op, ?array $cur, string $reason): array
    {
        return ['coll' => $op->coll, 'id' => $op->id, 'base' => $op->base, 'type' => $op->type, 'reason' => $reason,
            'current' => $cur ? ['v' => (int)$cur['version'], 'deleted' => (bool)(int)$cur['deleted'], 'data' => (int)$cur['deleted'] ? null : json_decode((string)$cur['data'], false),
                'updatedAt' => iso($cur['updated_at']), 'updatedBy' => $cur['updated_by_name']] : null];
    }

    /* Records written by the server itself (e.g. the person created for a new member), as one committed batch. */
    public static function systemPut(int $cid, string $coll, string $id, object $data, int $byUser, string $byName): void
    {
        Db::tx(function () use ($cid, $coll, $id, $data, $byUser, $byName) {
            $seq = (int)Db::val('SELECT seq FROM companies WHERE id = ? FOR UPDATE', [$cid]) + 1;
            $at = now_utc(); $json = Canon::encode($data);
            $cur = Db::one('SELECT version, deleted FROM records WHERE company_id = ? AND coll = ? AND id = ? FOR UPDATE', [$cid, $coll, $id]);
            $pid = Schema::projectOf($coll, $id, $data);
            if ($cur) Db::q('UPDATE records SET data = ?, version = version + 1, deleted = 0, seq = ?, project_id = ?, updated_at = ?, updated_by = ?, updated_by_name = ? WHERE company_id = ? AND coll = ? AND id = ?', [$json, $seq, $pid, $at, $byUser, $byName, $cid, $coll, $id]);
            else {
                $pos = Schema::isColl($coll) ? ((float)(Db::val('SELECT MAX(pos) FROM records WHERE company_id = ? AND coll = ?', [$cid, $coll]) ?? 0) + 1024) : null;
                Db::q('INSERT INTO records (company_id, coll, id, data, version, pos, deleted, seq, project_id, created_at, created_by, updated_at, updated_by, updated_by_name) VALUES (?, ?, ?, ?, 1, ?, 0, ?, ?, ?, ?, ?, ?, ?)', [$cid, $coll, $id, $json, $pos, $seq, $pid, $at, $byUser, $at, $byUser, $byName]);
            }
            Db::q('INSERT INTO changes (company_id, seq, coll, rid, action, version, label, project_id, at, user_id, user_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [$cid, $seq, $coll, $id, $cur ? 'update' : 'create', $cur ? (int)$cur['version'] + 1 : 1, Schema::recordLabel($coll, $data), $pid, $at, $byUser, $byName]);
            Db::q('UPDATE companies SET seq = ? WHERE id = ?', [$seq, $cid]);
        });
    }

    public static function getUserState(Ctx $c): array
    {
        $r = Db::one('SELECT data, updated_at FROM user_state WHERE user_id = ? AND company_id = ?', [$c->userId(), $c->companyId()]);
        return $r ? ['ok' => true, 'data' => json_decode($r['data'], false), 'updatedAt' => iso($r['updated_at'])] : ['ok' => true, 'data' => null, 'updatedAt' => null];
    }
    public static function setUserState(Ctx $c, $data): array
    {
        $json = json_encode($data ?? new \stdClass(), JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE | JSON_PRESERVE_ZERO_FRACTION);
        if (strlen($json) > 8 * 1024 * 1024) return ['ok' => false, 'kind' => 'invalid', 'message' => 'Personal settings are too large.'];
        $at = now_utc();
        Db::q('INSERT INTO user_state (user_id, company_id, data, updated_at) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE data = VALUES(data), updated_at = VALUES(updated_at)', [$c->userId(), $c->companyId(), $json, $at]);
        return ['ok' => true, 'updatedAt' => iso($at)];
    }

    public static function activity(Ctx $c, int $limit): array
    {
        $n = max(1, min(200, $limit));
        [$w, $p] = self::scope($c);
        $rows = Db::all("SELECT seq, coll, rid, action, version, label, at, user_id, user_name FROM changes WHERE $w ORDER BY seq DESC, id DESC LIMIT $n", $p);
        return array_map(fn($r) => ['seq' => (int)$r['seq'], 'coll' => $r['coll'], 'id' => $r['rid'], 'action' => $r['action'], 'version' => (int)$r['version'], 'label' => $r['label'],
            'at' => iso($r['at']), 'userId' => $r['user_id'] === null ? null : (int)$r['user_id'], 'userName' => $r['user_name']], $rows);
    }

    public static function counts(Ctx $c): array
    {
        if (!$c->hasCompany()) return [];
        [$w, $p] = self::scope($c);
        $out = [];
        foreach (Db::all("SELECT coll, COUNT(*) AS n FROM records WHERE deleted = 0 AND $w GROUP BY coll", $p) as $r) $out[$r['coll']] = (int)$r['n'];
        return $out;
    }

    public static function projectList(int $cid): array
    {
        $out = [];
        foreach (Db::all("SELECT id, data FROM records WHERE company_id = ? AND coll = 'projects' AND deleted = 0 ORDER BY pos, id", [$cid]) as $r) {
            $d = json_decode($r['data'], true) ?: [];
            $out[] = ['id' => $r['id'], 'code' => (string)($d['code'] ?? ''), 'name' => (string)($d['name'] ?? ''), 'archived' => !empty($d['archived'])];
        }
        return $out;
    }
    public static function projectExists(int $cid, string $id): bool { return (bool)Db::val("SELECT 1 FROM records WHERE company_id = ? AND coll = 'projects' AND id = ? AND deleted = 0", [$cid, $id]); }
    public static function bumpEpoch(int $cid): void { Db::q('UPDATE companies SET epoch = epoch + 1 WHERE id = ?', [$cid]); }
}
