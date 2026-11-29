<?php
declare(strict_types=1);
namespace Flowlace;

/* Workspace records in MySQL — port of the desktop store (shared/store.js) with per-project access control.

   - Every list item (project, task, deliverable, person…) is one record (coll, id) with its own version.
     Single objects (company details, workflow standard…) are records with id "_".
   - Clients send batches of put / del / move operations; a batch is applied in one transaction: all or nothing.
   - Each put/del carries the version the client started from. If the record changed since then (and the new content
     differs) the batch is rejected with the current version for review — never a silent "last save wins".
   - Repeating a batch id (a retry after a lost reply) returns the first result instead of applying it twice.
   - Each committed batch gets a sequence number; clients ask for "everything since N" (polling).
   - Reads and writes are filtered by Perm: a member never receives a record of a project they can't access. */
final class Store
{
    private static function meta(string $k): ?string { $v = Db::val('SELECT v FROM meta WHERE k = ?', [$k]); return $v === null ? null : (string)$v; }
    public static function setMeta(string $k, string $v): void { Db::q('INSERT INTO meta (k, v) VALUES (?, ?) ON DUPLICATE KEY UPDATE v = VALUES(v)', [$k, $v]); }
    public static function seq(): int { return (int)(self::meta('seq') ?? 0); }
    public static function epoch(): int { return (int)(self::meta('epoch') ?? 1); }
    public static function workspace(): array { return ['id' => self::meta('workspace_id'), 'name' => self::meta('workspace_name') ?: 'Flowlace']; }

    /* SQL condition + params limiting rows to what $u may see. */
    private static function scope(array $u, string $col = 'project_id'): array
    {
        $ids = Perm::projectIds($u);
        if ($ids === null) return ['1=1', []];
        if (!$ids) return ["$col IS NULL", []];
        return ["($col IS NULL OR $col IN (" . Db::marks(count($ids)) . '))', $ids];
    }

    /* A key that changes whenever the user's role, status or project list changes (client reloads then). */
    public static function accessKey(array $u): string
    {
        $ids = Perm::projectIds($u);
        if ($ids !== null) sort($ids, SORT_STRING);
        return substr(hash('sha256', $u['role'] . '|' . ($ids === null ? '*' : implode(',', $ids))), 0, 16);
    }

    /* Whole visible workspace, as a JSON string (records' data are already JSON in the table). */
    public static function snapshotJson(array $u): string
    {
        [$w, $p] = self::scope($u);
        // seq is read first: a change committed while reading is sent again by the next poll (harmless)
        $seq = self::seq();
        $st = Db::q("SELECT coll, id, data, version, pos FROM records WHERE deleted = 0 AND $w ORDER BY coll, pos, id", $p);
        $parts = [];
        while ($r = $st->fetch()) {
            $parts[] = '{"coll":' . json_encode($r['coll']) . ',"id":' . json_encode($r['id']) . ',"v":' . (int)$r['version'] . ',"pos":' . ($r['pos'] === null ? 'null' : json_encode((float)$r['pos'])) . ',"data":' . $r['data'] . '}';
        }
        $head = ['ok' => true, 'workspace' => self::workspace(), 'seq' => $seq, 'epoch' => self::epoch(), 'dataVersion' => (int)(self::meta('data_version') ?? Schema::DATA_VERSION), 'accessKey' => self::accessKey($u)];
        return substr(json_encode($head, JSON_UNESCAPED_UNICODE), 0, -1) . ',"records":[' . implode(',', $parts) . ']}';
    }

    /* Records changed after `since` that $u may see. A record that left the user's projects (moved to another project)
       is sent as deleted, so it disappears from their screen. */
    public static function changesJson(array $u, int $since): string
    {
        $seq = self::seq();
        [$w, $p] = self::scope($u);
        $st = Db::q("SELECT coll, id, data, version, pos, deleted FROM records WHERE seq > ? AND $w ORDER BY seq, coll, pos", array_merge([$since], $p));
        $parts = []; $seen = [];
        while ($r = $st->fetch()) {
            $seen[$r['coll'] . "\1" . $r['id']] = 1;
            $parts[] = (int)$r['deleted']
                ? '{"coll":' . json_encode($r['coll']) . ',"id":' . json_encode($r['id']) . ',"v":' . (int)$r['version'] . ',"deleted":true}'
                : '{"coll":' . json_encode($r['coll']) . ',"id":' . json_encode($r['id']) . ',"v":' . (int)$r['version'] . ',"pos":' . ($r['pos'] === null ? 'null' : json_encode((float)$r['pos'])) . ',"data":' . $r['data'] . '}';
        }
        if (Perm::projectIds($u) !== null) {
            [$w2, $p2] = self::scope($u, 'c.old_project_id');
            $gone = Db::all("SELECT DISTINCT c.coll, c.rid, r.version FROM changes c JOIN records r ON r.coll = c.coll AND r.id = c.rid
                             WHERE c.seq > ? AND c.old_project_id IS NOT NULL AND $w2", array_merge([$since], $p2));
            foreach ($gone as $g) {
                if (isset($seen[$g['coll'] . "\1" . $g['rid']])) continue;
                $parts[] = '{"coll":' . json_encode($g['coll']) . ',"id":' . json_encode($g['rid']) . ',"v":' . (int)$g['version'] . ',"deleted":true}';
            }
        }
        $head = ['ok' => true, 'seq' => $seq, 'epoch' => self::epoch(), 'accessKey' => self::accessKey($u)];
        return substr(json_encode($head), 0, -1) . ',"records":[' . implode(',', $parts) . ']}';
    }

    /* Applies a batch for user $u. Returns the response array. */
    public static function commit(object $batch, array $u): array
    {
        $err = Schema::checkBatch($batch);
        if ($err) return ['ok' => false, 'kind' => 'invalid', 'message' => $err];
        foreach ($batch->ops as $op) {
            if ($op->type === 'put') {
                $size = strlen(Canon::encode($op->data));
                if ($size > (Schema::isSingleton($op->coll) ? Schema::MAX_SINGLETON : Schema::MAX_RECORD)) return ['ok' => false, 'kind' => 'invalid', 'message' => "{$op->coll}/{$op->id} is too large (" . round($size / 1024) . ' KB).'];
            }
        }
        $prev = Db::one('SELECT result, user_id FROM batches WHERE op_id = ?', [$batch->opId]);
        if ($prev) {
            if ((int)$prev['user_id'] !== (int)$u['id']) return ['ok' => false, 'kind' => 'invalid', 'message' => 'Operation id already used.'];
            return json_decode($prev['result'], true) + ['replayed' => true];
        }

        $pdo = Db::pdo();
        $at = now_utc(); $uid = (int)$u['id']; $uname = (string)$u['name'];
        $pdo->beginTransaction();
        try {
            $seq = (int)Db::val("SELECT v FROM meta WHERE k = 'seq' FOR UPDATE") + 1;     // serialises commits
            $conflicts = []; $results = []; $changes = []; $forbidden = [];
            $nextPos = [];
            $posFor = function (string $coll) use (&$nextPos): float {
                if (!isset($nextPos[$coll])) { $m = Db::val('SELECT MAX(pos) FROM records WHERE coll = ?', [$coll]); $nextPos[$coll] = ($m === null ? 0 : (float)$m) + 1024; }
                $p = $nextPos[$coll]; $nextPos[$coll] += 1024; return $p;
            };
            $get = $pdo->prepare('SELECT coll, id, data, version, pos, deleted, project_id, updated_at, updated_by_name FROM records WHERE coll = ? AND id = ? FOR UPDATE');
            foreach ($batch->ops as $op) {
                $get->execute([$op->coll, $op->id]);
                $cur = $get->fetch() ?: null;
                $curData = $cur && $cur['data'] !== null ? json_decode($cur['data'], false) : null;
                $why = Perm::checkWrite($u, $op, $cur, $curData);
                if ($why !== null) { $forbidden[] = ['coll' => $op->coll, 'id' => $op->id, 'reason' => $why]; continue; }
                if ($forbidden) continue;
                $hasPos = property_exists($op, 'pos') && $op->pos !== null;
                $isColl = Schema::isColl($op->coll);

                if ($op->type === 'move') {
                    if ($cur && !(int)$cur['deleted']) {
                        Db::q('UPDATE records SET pos = ?, seq = ? WHERE coll = ? AND id = ?', [(float)$op->pos, $seq, $op->coll, $op->id]);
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
                        Db::q('INSERT INTO records (coll, id, data, version, pos, deleted, seq, project_id, created_at, created_by, updated_at, updated_by, updated_by_name)
                               VALUES (?, ?, ?, 1, ?, 0, ?, ?, ?, ?, ?, ?, ?)', [$op->coll, $op->id, $json, $pos, $seq, $pid, $at, $uid, $at, $uid, $uname]);
                        $results[] = ['coll' => $op->coll, 'id' => $op->id, 'v' => 1, 'pos' => $pos];
                        $changes[] = [$op->coll, $op->id, 'create', 1, $label, $pid, null];
                    } elseif ((int)$cur['deleted']) {
                        if ($op->base !== (int)$cur['version']) { $conflicts[] = self::conflictOf($op, $cur, 'deleted'); continue; }
                        $v = (int)$cur['version'] + 1;
                        $pos = $isColl ? ($hasPos ? (float)$op->pos : ($cur['pos'] !== null ? (float)$cur['pos'] : $posFor($op->coll))) : null;
                        self::update($json, $v, $pos, $seq, $pid, $at, $uid, $uname, $op);
                        $results[] = ['coll' => $op->coll, 'id' => $op->id, 'v' => $v, 'pos' => $pos];
                        $changes[] = [$op->coll, $op->id, 'restore', $v, $label, $pid, $cur['project_id']];
                    } elseif ($cur['data'] === $json) {
                        // already exactly like this (the same change saved twice): nothing to do, no conflict
                        if ($hasPos && (float)$op->pos !== (float)$cur['pos']) Db::q('UPDATE records SET pos = ?, seq = ? WHERE coll = ? AND id = ?', [(float)$op->pos, $seq, $op->coll, $op->id]);
                        $results[] = ['coll' => $op->coll, 'id' => $op->id, 'v' => (int)$cur['version'], 'pos' => $hasPos ? (float)$op->pos : ($cur['pos'] === null ? null : (float)$cur['pos']), 'unchanged' => true];
                    } elseif ((int)$cur['version'] !== $op->base) {
                        $conflicts[] = self::conflictOf($op, $cur, 'changed');
                    } else {
                        $v = (int)$cur['version'] + 1;
                        $pos = $hasPos ? (float)$op->pos : ($cur['pos'] === null ? null : (float)$cur['pos']);
                        self::update($json, $v, $pos, $seq, $pid, $at, $uid, $uname, $op);
                        $results[] = ['coll' => $op->coll, 'id' => $op->id, 'v' => $v, 'pos' => $pos];
                        $changes[] = [$op->coll, $op->id, 'update', $v, $label, $pid, $cur['project_id'] !== $pid ? $cur['project_id'] : null];
                    }
                    continue;
                }
                // del
                if (!$cur || (int)$cur['deleted']) { $results[] = ['coll' => $op->coll, 'id' => $op->id, 'v' => $cur ? (int)$cur['version'] : 0, 'deleted' => true, 'unchanged' => true]; continue; }
                if ((int)$cur['version'] !== $op->base) { $conflicts[] = self::conflictOf($op, $cur, 'changed'); continue; }
                $v = (int)$cur['version'] + 1;
                Db::q('UPDATE records SET version = ?, deleted = 1, seq = ?, updated_at = ?, updated_by = ?, updated_by_name = ? WHERE coll = ? AND id = ?', [$v, $seq, $at, $uid, $uname, $op->coll, $op->id]);
                $results[] = ['coll' => $op->coll, 'id' => $op->id, 'v' => $v, 'deleted' => true];
                $changes[] = [$op->coll, $op->id, 'delete', $v, Schema::recordLabel($op->coll, $curData), $cur['project_id'], null];
            }
            if ($forbidden) {
                $pdo->rollBack();
                return ['ok' => false, 'kind' => 'forbidden', 'message' => $forbidden[0]['reason'] . (count($forbidden) > 1 ? ' (' . count($forbidden) . ' changes refused.)' : ''), 'keys' => $forbidden];
            }
            if ($conflicts) { $pdo->rollBack(); return ['ok' => false, 'kind' => 'conflict', 'conflicts' => $conflicts]; }
            // records that belong to a project need that project to exist when the whole batch is applied
            $orphans = [];
            foreach ($batch->ops as $op) {
                if ($op->type !== 'put' || !in_array($op->coll, Schema::PROJECT_CHILDREN, true)) continue;
                if (!Db::val("SELECT 1 FROM records WHERE coll = 'projects' AND id = ? AND deleted = 0", [$op->data->projectId])) $orphans[] = ['coll' => $op->coll, 'id' => $op->id, 'projectId' => $op->data->projectId, 'data' => $op->data];
            }
            if ($orphans) {
                $pdo->rollBack();
                return ['ok' => false, 'kind' => 'missing-parent', 'message' => (count($orphans) === 1 ? 'A change refers' : count($orphans) . ' changes refer') . ' to a project that no longer exists (it was deleted by someone else).', 'keys' => $orphans];
            }
            $result = ['ok' => true, 'seq' => $seq, 'at' => iso($at), 'epoch' => self::epoch(), 'by' => ['id' => $uid, 'name' => $uname], 'results' => $results];
            $ins = $pdo->prepare('INSERT INTO changes (seq, coll, rid, action, version, label, project_id, old_project_id, at, user_id, user_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
            foreach ($changes as $c) $ins->execute([$seq, $c[0], $c[1], $c[2], $c[3], $c[4], $c[5], $c[6], $at, $uid, $uname]);
            Db::q('INSERT INTO batches (seq, op_id, at, user_id, n_ops, result) VALUES (?, ?, ?, ?, ?, ?)', [$seq, $batch->opId, $at, $uid, count($batch->ops), json_encode($result, JSON_UNESCAPED_UNICODE)]);
            Db::q("UPDATE meta SET v = ? WHERE k = 'seq'", [(string)$seq]);
            $pdo->commit();
            return $result;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            throw $e;
        }
    }

    private static function update(string $json, int $v, ?float $pos, int $seq, ?string $pid, string $at, int $uid, string $uname, object $op): void
    {
        Db::q('UPDATE records SET data = ?, version = ?, pos = ?, deleted = 0, seq = ?, project_id = ?, updated_at = ?, updated_by = ?, updated_by_name = ? WHERE coll = ? AND id = ?',
            [$json, $v, $pos, $seq, $pid, $at, $uid, $uname, $op->coll, $op->id]);
    }

    private static function conflictOf(object $op, ?array $cur, string $reason): array
    {
        return ['coll' => $op->coll, 'id' => $op->id, 'base' => $op->base, 'type' => $op->type, 'reason' => $reason,
            'current' => $cur ? ['v' => (int)$cur['version'], 'deleted' => (bool)(int)$cur['deleted'], 'data' => (int)$cur['deleted'] ? null : json_decode((string)$cur['data'], false),
                'updatedAt' => iso($cur['updated_at']), 'updatedBy' => $cur['updated_by_name']] : null];
    }

    public static function getUserState(int $uid): array
    {
        $r = Db::one('SELECT data, updated_at FROM user_state WHERE user_id = ?', [$uid]);
        return $r ? ['ok' => true, 'data' => json_decode($r['data'], false), 'updatedAt' => iso($r['updated_at'])] : ['ok' => true, 'data' => null, 'updatedAt' => null];
    }
    public static function setUserState(int $uid, $data): array
    {
        $json = json_encode($data ?? new \stdClass(), JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE | JSON_PRESERVE_ZERO_FRACTION);
        if (strlen($json) > 8 * 1024 * 1024) return ['ok' => false, 'kind' => 'invalid', 'message' => 'Personal settings are too large.'];
        $at = now_utc();
        Db::q('INSERT INTO user_state (user_id, data, updated_at) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE data = VALUES(data), updated_at = VALUES(updated_at)', [$uid, $json, $at]);
        return ['ok' => true, 'updatedAt' => iso($at)];
    }

    public static function activity(array $u, int $limit): array
    {
        $n = max(1, min(200, $limit));
        [$w, $p] = self::scope($u);
        $rows = Db::all("SELECT seq, coll, rid, action, version, label, at, user_id, user_name FROM changes WHERE $w ORDER BY seq DESC, id DESC LIMIT $n", $p);
        return array_map(fn($r) => ['seq' => (int)$r['seq'], 'coll' => $r['coll'], 'id' => $r['rid'], 'action' => $r['action'], 'version' => (int)$r['version'], 'label' => $r['label'],
            'at' => iso($r['at']), 'userId' => $r['user_id'] === null ? null : (int)$r['user_id'], 'userName' => $r['user_name']], $rows);
    }

    public static function counts(array $u): array
    {
        [$w, $p] = self::scope($u);
        $out = [];
        foreach (Db::all("SELECT coll, COUNT(*) AS n FROM records WHERE deleted = 0 AND $w GROUP BY coll", $p) as $r) $out[$r['coll']] = (int)$r['n'];
        return $out;
    }

    /* Projects (id, code, name, archived) — for the access management screens (Master). */
    public static function projectList(): array
    {
        $out = [];
        foreach (Db::all("SELECT id, data FROM records WHERE coll = 'projects' AND deleted = 0 ORDER BY pos, id") as $r) {
            $d = json_decode($r['data'], true) ?: [];
            $out[] = ['id' => $r['id'], 'code' => (string)($d['code'] ?? ''), 'name' => (string)($d['name'] ?? ''), 'archived' => !empty($d['archived'])];
        }
        return $out;
    }
    public static function projectExists(string $id): bool { return (bool)Db::val("SELECT 1 FROM records WHERE coll = 'projects' AND id = ? AND deleted = 0", [$id]); }
}
