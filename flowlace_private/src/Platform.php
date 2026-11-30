<?php
declare(strict_types=1);
namespace Flowlace;

/* Platform administration — only the Platform Owner (the account with users.role = 'master', master_lock = 1).
   It is a protected account flag, not a company role or permission: no company endpoint can grant or change it. */
final class Platform
{
    public const CONFIG_COLLS = ['phases', 'services', 'roles', 'projectTeams'];
    public const CONFIG_SINGLETONS = ['branding', 'defaults', 'workflow'];

    public static function need(Ctx $c): void { if (!$c->isPlatform()) Http::fail('forbidden', 'Only the Platform Owner can do this.', 403); }

    public static function overview(Ctx $c): array
    {
        self::need($c);
        $now = now_utc();
        $companies = Db::all("SELECT c.id, c.name, c.status, c.created_at, c.suspended_at, u.email AS created_by_email, cc.id AS code_id,
              (SELECT COUNT(*) FROM memberships m WHERE m.company_id = c.id AND m.status = 'active') AS members,
              (SELECT COUNT(*) FROM records r WHERE r.company_id = c.id AND r.coll = 'projects' AND r.deleted = 0) AS projects,
              (SELECT GROUP_CONCAT(u2.email SEPARATOR ', ') FROM memberships m2 JOIN company_roles r2 ON r2.id = m2.role_id JOIN users u2 ON u2.id = m2.user_id WHERE m2.company_id = c.id AND r2.is_protected = 1 AND m2.status = 'active') AS owners
            FROM companies c LEFT JOIN users u ON u.id = c.created_by LEFT JOIN company_codes cc ON cc.company_id = c.id ORDER BY c.id");
        $codes = Db::all('SELECT k.id, k.email, k.note, k.created_at, k.expires_at, k.revoked_at, k.used_at, k.company_id, cu.email AS created_by, uu.email AS used_by, uu.name AS used_by_name, co.name AS company_name
            FROM company_codes k LEFT JOIN users cu ON cu.id = k.created_by LEFT JOIN users uu ON uu.id = k.used_by LEFT JOIN companies co ON co.id = k.company_id ORDER BY k.id DESC LIMIT 200');
        $cfg = Db::one("SELECT updated_at, v FROM platform_settings WHERE k = 'config_template'");
        return ['ok' => true,
            'companies' => array_map(fn($x) => ['id' => (int)$x['id'], 'name' => $x['name'], 'status' => $x['status'], 'createdAt' => iso($x['created_at']), 'suspendedAt' => iso($x['suspended_at']),
                'createdBy' => $x['created_by_email'], 'fromCode' => $x['code_id'] ? (int)$x['code_id'] : null, 'members' => (int)$x['members'], 'projects' => (int)$x['projects'], 'owners' => $x['owners']], $companies),
            'codes' => array_map(fn($k) => ['id' => (int)$k['id'], 'email' => $k['email'], 'note' => $k['note'], 'createdAt' => iso($k['created_at']), 'expiresAt' => iso($k['expires_at']),
                'status' => $k['used_at'] ? 'used' : ($k['revoked_at'] ? 'revoked' : ($k['expires_at'] < $now ? 'expired' : 'pending')), 'usedAt' => iso($k['used_at']),
                'createdBy' => $k['created_by'], 'usedBy' => $k['used_by'] ? trim(($k['used_by_name'] ?? '') . ' <' . $k['used_by'] . '>') : null, 'companyId' => $k['company_id'] ? (int)$k['company_id'] : null, 'companyName' => $k['company_name']], $codes),
            'roleTemplates' => Roles::templates(), 'catalog' => Roles::catalog()['groups'],
            'configTemplate' => $cfg ? ['updatedAt' => iso($cfg['updated_at']), 'records' => count(json_decode($cfg['v'], true)['records'] ?? [])] : null];
    }

    public static function setCompanyStatus(Ctx $c): array
    {
        self::need($c);
        $b = Http::body();
        $id = (int)($b->companyId ?? 0); $st = ($b->status ?? '') === 'suspended' ? 'suspended' : 'active';
        $co = Db::one('SELECT id, name FROM companies WHERE id = ?', [$id]);
        if (!$co) return ['ok' => false, 'kind' => 'invalid', 'message' => 'That company does not exist.'];
        Db::q('UPDATE companies SET status = ?, suspended_at = ?, suspended_by = ? WHERE id = ?', [$st, $st === 'suspended' ? now_utc() : null, $st === 'suspended' ? $c->userId() : null, $id]);
        Audit::log($c->userId(), $st === 'suspended' ? 'company-suspend' : 'company-reactivate', $co['name'], $id);
        return ['ok' => true];
    }

    /* A code (link) to create one company. Random, single use, expiring, revocable, optionally bound to an email. */
    public static function createCode(Ctx $c): array
    {
        self::need($c);
        $b = Http::body();
        $email = Auth::normEmail(Http::str('email', 300));
        if ($email !== '' && !Auth::validEmail($email)) return ['ok' => false, 'kind' => 'invalid', 'message' => 'Enter a valid email address or leave it empty.'];
        $days = max(1, min(90, (int)($b->days ?? 14)));
        $tok = random_token(24);
        Db::q('INSERT INTO company_codes (token_hash, email, note, created_by, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)',
            [token_hash($tok), $email ?: null, mb_substr(trim(Http::str('note', 200)), 0, 200) ?: null, $c->userId(), now_utc(), gmdate('Y-m-d H:i:s', time() + $days * 86400)]);
        $id = Db::lastId();
        Audit::log($c->userId(), 'company-code-create', "#$id" . ($email ? " for $email" : '') . ", $days days");
        $url = Company::baseUrl() . '?company=' . rawurlencode($tok);
        $mail = null;
        if ($email && Mailer::mode() === 'smtp') $mail = Mailer::linkEmail($email, 'Create your company on Flowlace', "Hello,\n\n{$c->user()['name']} invited you to create your company workspace on Flowlace.", 'Create my company', $url, "The link works once and expires in $days days.");
        return ['ok' => true, 'id' => $id, 'link' => $url, 'code' => $tok, 'mail' => $mail];
    }
    public static function revokeCode(Ctx $c): array
    {
        self::need($c);
        $id = (int)(Http::body()->id ?? 0);
        $n = Db::q('UPDATE company_codes SET revoked_at = ? WHERE id = ? AND used_at IS NULL AND revoked_at IS NULL', [now_utc(), $id])->rowCount();
        if (!$n) return ['ok' => false, 'kind' => 'invalid', 'message' => 'That code is not pending any more.'];
        Audit::log($c->userId(), 'company-code-revoke', "#$id");
        return ['ok' => true];
    }

    /* Default roles for NEW companies (existing companies keep their own copies). */
    public static function saveRoleTemplates(Ctx $c): array
    {
        self::need($c);
        $in = Http::body()->templates ?? null;
        if (!is_array($in) || !$in) return ['ok' => false, 'kind' => 'invalid', 'message' => 'No roles.'];
        $out = []; $names = [];
        foreach ($in as $r) {
            if (!is_object($r)) return ['ok' => false, 'kind' => 'invalid', 'message' => 'Invalid role.'];
            $key = is_string($r->key ?? null) && preg_match('/^[a-z0-9_]{1,40}$/', $r->key) ? $r->key : null;
            $name = trim(is_string($r->name ?? null) ? $r->name : '');
            if ($name === '' || mb_strlen($name) > 80 || isset($names[mb_strtolower($name)])) return ['ok' => false, 'kind' => 'invalid', 'message' => 'Every role needs a different name.'];
            $names[mb_strtolower($name)] = 1;
            $isOwner = $key === 'owner';
            $out[] = ['key' => $key, 'name' => $name, 'description' => mb_substr(trim(is_string($r->description ?? null) ? $r->description : ''), 0, 500), 'protected' => $isOwner, 'perms' => $isOwner ? Roles::allKeys() : Roles::normalize($r->perms ?? [])];
        }
        if (!array_filter($out, fn($r) => $r['key'] === 'owner')) array_unshift($out, Roles::builtinPresets()[0]);
        Db::q("INSERT INTO platform_settings (k, v, updated_at, updated_by) VALUES ('role_templates', ?, ?, ?) ON DUPLICATE KEY UPDATE v = VALUES(v), updated_at = VALUES(updated_at), updated_by = VALUES(updated_by)", [json_encode($out, JSON_UNESCAPED_UNICODE), now_utc(), $c->userId()]);
        Audit::log($c->userId(), 'platform-role-templates', implode(', ', array_map(fn($r) => $r['name'], $out)));
        return ['ok' => true];
    }

    /* Default configuration for NEW companies: a copy of the current company's catalogues, defaults and workflow
       (no projects, tasks, people or any other operational data). */
    public static function saveConfigTemplate(Ctx $c): array
    {
        self::need($c);
        $cid = $c->companyId();
        $colls = array_merge(self::CONFIG_COLLS, self::CONFIG_SINGLETONS);
        $rows = Db::all('SELECT coll, id, data, pos FROM records WHERE company_id = ? AND deleted = 0 AND coll IN (' . Db::marks(count($colls)) . ')', array_merge([$cid], $colls));
        $recs = array_map(fn($r) => ['coll' => $r['coll'], 'id' => $r['id'], 'pos' => $r['pos'] === null ? null : (float)$r['pos'], 'data' => json_decode($r['data'], false)], $rows);
        Db::q("INSERT INTO platform_settings (k, v, updated_at, updated_by) VALUES ('config_template', ?, ?, ?) ON DUPLICATE KEY UPDATE v = VALUES(v), updated_at = VALUES(updated_at), updated_by = VALUES(updated_by)",
            [json_encode(['from' => $cid, 'records' => $recs], JSON_UNESCAPED_UNICODE | JSON_PRESERVE_ZERO_FRACTION), now_utc(), $c->userId()]);
        Audit::log($c->userId(), 'platform-config-template', 'from company #' . $cid . ' (' . count($recs) . ' records)');
        return ['ok' => true, 'records' => count($recs)];
    }
    public static function clearConfigTemplate(Ctx $c): array
    {
        self::need($c);
        Db::q("DELETE FROM platform_settings WHERE k = 'config_template'");
        Audit::log($c->userId(), 'platform-config-template', 'cleared (built-in defaults)');
        return ['ok' => true];
    }

    /* Inside the transaction that creates a company: independent copies of the default configuration. */
    public static function seedCompany(int $cid, int $byUser, string $byName): int
    {
        $v = Db::val("SELECT v FROM platform_settings WHERE k = 'config_template'");
        $t = $v ? json_decode((string)$v, false) : null;
        $recs = is_object($t) && is_array($t->records ?? null) ? $t->records : [];
        $allowed = array_merge(self::CONFIG_COLLS, self::CONFIG_SINGLETONS);
        $n = 0; $at = now_utc();
        foreach ($recs as $r) {
            if (!in_array($r->coll ?? '', $allowed, true) || !is_object($r->data ?? null)) continue;
            if ($r->coll === 'workflow') { $r->data->appliedAt = null; }
            Db::q('INSERT IGNORE INTO records (company_id, coll, id, data, version, pos, deleted, seq, project_id, created_at, created_by, updated_at, updated_by, updated_by_name) VALUES (?, ?, ?, ?, 1, ?, 0, 1, NULL, ?, ?, ?, ?, ?)',
                [$cid, $r->coll, (string)$r->id, Canon::encode($r->data), $r->pos, $at, $byUser, $at, $byUser, $byName]);
            $n++;
        }
        if ($n) Db::q('UPDATE companies SET seq = 1 WHERE id = ?', [$cid]);
        return $n;
    }

    /* Global account switch (Platform Owner only): a disabled account can't sign in anywhere. */
    public static function setAccountActive(Ctx $c): array
    {
        self::need($c);
        $b = Http::body();
        $uid = (int)($b->userId ?? 0);
        $u = Db::one('SELECT id, email, role FROM users WHERE id = ?', [$uid]);
        if (!$u) return ['ok' => false, 'kind' => 'invalid', 'message' => 'That account does not exist.'];
        if ($u['role'] === 'master') return ['ok' => false, 'kind' => 'invalid', 'message' => 'The Platform Owner account can’t be disabled.'];
        $active = !empty($b->active);
        Db::q('UPDATE users SET active = ?, updated_at = ? WHERE id = ?', [$active ? 1 : 0, now_utc(), $uid]);
        if (!$active) Auth::revokeAll($uid);
        Audit::log($c->userId(), $active ? 'account-enable' : 'account-disable', $u['email']);
        return ['ok' => true];
    }
}
