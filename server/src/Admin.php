<?php
declare(strict_types=1);
namespace Flowlace;

/* Master-only management: users, invitations, project access. Users, roles and access lists are NOT workspace records:
   they live in their own tables and can only be changed through these endpoints, which all require the Master.
   There is no endpoint that sets a role: members are always created as members, the single Master only by the
   installation command (bin/create-master.php). */
final class Admin
{
    public static function baseUrl(): string { return rtrim((string)cfg('app.base_url', ''), '/') . '/'; }

    public static function overview(): array
    {
        $users = Db::all('SELECT id, email, name, role, active, created_at, last_login_at FROM users ORDER BY role = \'master\' DESC, name');
        $acc = [];
        foreach (Db::all('SELECT user_id, project_id FROM project_access') as $r) $acc[(int)$r['user_id']][] = $r['project_id'];
        $now = now_utc();
        $inv = Db::all('SELECT i.id, i.email, i.name, i.project_ids, i.created_at, i.expires_at, i.sent_at, i.send_error, i.send_count, i.used_at, i.revoked_at, u.name AS by_name
                        FROM invitations i LEFT JOIN users u ON u.id = i.invited_by
                        WHERE i.used_at IS NULL AND i.revoked_at IS NULL ORDER BY i.created_at DESC LIMIT 200');
        return ['ok' => true,
            'users' => array_map(fn($u) => ['id' => (int)$u['id'], 'email' => $u['email'], 'name' => $u['name'], 'role' => $u['role'], 'active' => (bool)(int)$u['active'],
                'createdAt' => iso($u['created_at']), 'lastLoginAt' => iso($u['last_login_at']), 'projects' => $u['role'] === 'master' ? null : ($acc[(int)$u['id']] ?? [])], $users),
            'invitations' => array_map(fn($i) => ['id' => (int)$i['id'], 'email' => $i['email'], 'name' => $i['name'], 'projects' => json_decode($i['project_ids'], true) ?: [],
                'createdAt' => iso($i['created_at']), 'expiresAt' => iso($i['expires_at']), 'sentAt' => iso($i['sent_at']), 'sendError' => $i['send_error'], 'sendCount' => (int)$i['send_count'],
                'status' => $i['expires_at'] < $now ? 'expired' : ($i['sent_at'] ? 'sent' : 'not-sent'), 'by' => $i['by_name']], $inv),
            'projects' => Store::projectList(), 'mail' => ['mode' => Mailer::mode()]];
    }

    /** Valid, existing project ids from the request. */
    private static function projectIdsFrom($v): array
    {
        if (!is_array($v)) Http::fail('invalid', 'Choose the projects.', 400);
        $ids = [];
        foreach ($v as $id) {
            if (!is_string($id) || !preg_match(Schema::ID_RE, $id)) Http::fail('invalid', 'Invalid project.', 400);
            if (!Store::projectExists($id)) Http::fail('invalid', 'One of the projects no longer exists. Reload and try again.', 400);
            $ids[$id] = 1;
        }
        return array_keys($ids);
    }

    /* Invite by email. An existing active account simply receives access to the projects (its password is untouched).
       A pending invitation for the same email is replaced (the old link stops working). */
    public static function invite(array $master): array
    {
        $b = Http::body();
        $email = Auth::normEmail(Http::str('email', 300));
        $name = trim(Http::str('name', 120));
        if (!Auth::validEmail($email)) return ['ok' => false, 'kind' => 'invalid', 'message' => 'Enter a valid email address.'];
        $pids = self::projectIdsFrom($b->projectIds ?? null);
        $existing = Db::one('SELECT id, role, active, name FROM users WHERE email = ?', [$email]);
        if ($existing) {
            if ($existing['role'] === 'master') return ['ok' => false, 'kind' => 'invalid', 'message' => 'That is the Master account: it already sees every project.'];
            if (!(int)$existing['active']) return ['ok' => false, 'kind' => 'invalid', 'message' => 'That account is deactivated. Reactivate it in the users list first.'];
            $added = self::grant((int)$existing['id'], $pids, (int)$master['id']);
            Audit::log((int)$master['id'], 'access-grant', "$email: " . implode(',', $pids));
            $mail = null;
            if ($added) {
                $list = self::projectNames($added);
                $mail = Mailer::linkEmail($email, 'You have access to new projects in Flowlace', "Hello {$existing['name']},\n\n{$master['name']} gave you access to: $list.", 'Open Flowlace', self::baseUrl(), 'Sign in with your email and your usual password.');
            }
            return ['ok' => true, 'existing' => true, 'added' => count($added), 'mail' => $mail];
        }
        if (Throttle::tooMany('invite:' . $master['id'], 100, 3600)) return ['ok' => false, 'kind' => 'rate', 'message' => 'Too many invitations in the last hour.'];
        Throttle::hit('invite:' . $master['id']);
        $tok = random_token(32);
        $hours = (int)cfg('security.invite_hours', 168);
        $id = Db::tx(function () use ($email, $name, $pids, $tok, $hours, $master) {
            Db::q('UPDATE invitations SET revoked_at = ? WHERE email = ? AND used_at IS NULL AND revoked_at IS NULL', [now_utc(), $email]);
            Db::q('INSERT INTO invitations (email, name, token_hash, project_ids, invited_by, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
                [$email, $name !== '' ? $name : null, token_hash($tok), json_encode($pids), $master['id'], now_utc(), gmdate('Y-m-d H:i:s', time() + $hours * 3600)]);
            return Db::lastId();
        });
        Audit::log((int)$master['id'], 'invite', "$email: " . implode(',', $pids));
        return self::sendInvite($id, $tok, $email, $name, $master) + ['id' => $id];
    }

    private static function sendInvite(int $id, string $tok, string $email, string $name, array $master): array
    {
        $url = self::baseUrl() . '?invite=' . rawurlencode($tok);
        $days = max(1, (int)round((int)cfg('security.invite_hours', 168) / 24));
        $ws = Store::workspace()['name'];
        $m = Mailer::linkEmail($email, "Invitation to $ws on Flowlace",
            ($name !== '' ? "Hello $name,\n\n" : "Hello,\n\n") . "{$master['name']} invited you to work on projects in $ws (Flowlace). Choose your password to activate your account; your email address will be your sign-in name.",
            'Accept the invitation', $url, "This link works once and expires in $days days. If you weren't expecting this email, ignore it.");
        if ($m['ok']) Db::q('UPDATE invitations SET sent_at = ?, send_error = NULL, send_count = send_count + 1 WHERE id = ?', [now_utc(), $id]);
        else Db::q('UPDATE invitations SET sent_at = NULL, send_error = ? WHERE id = ?', [mb_substr((string)$m['error'], 0, 500), $id]);
        if (!$m['ok']) return ['ok' => false, 'kind' => 'mail', 'message' => 'The invitation was saved but the email could NOT be sent: ' . $m['error'] . ' Check the email settings and use “Resend”.', 'mail' => $m];
        // no email service configured (outbox mode): the Master gets the link to pass on personally (it is shown once,
        // only to the Master, and works once like any invitation link)
        return ['ok' => true, 'mail' => $m, 'manualLink' => $m['mode'] === 'outbox' ? $url : null];
    }

    /* New link (the previous one stops working) and a new expiry date. */
    public static function resend(array $master): array
    {
        $id = (int)(Http::body()->id ?? 0);
        $i = Db::one('SELECT id, email, name FROM invitations WHERE id = ? AND used_at IS NULL AND revoked_at IS NULL', [$id]);
        if (!$i) return ['ok' => false, 'kind' => 'invalid', 'message' => 'That invitation is no longer pending.'];
        $tok = random_token(32);
        Db::q('UPDATE invitations SET token_hash = ?, expires_at = ?, sent_at = NULL WHERE id = ?', [token_hash($tok), gmdate('Y-m-d H:i:s', time() + (int)cfg('security.invite_hours', 168) * 3600), $id]);
        Audit::log((int)$master['id'], 'invite-resend', $i['email']);
        return self::sendInvite($id, $tok, $i['email'], (string)$i['name'], $master);
    }

    public static function revoke(array $master): array
    {
        $id = (int)(Http::body()->id ?? 0);
        $n = Db::q('UPDATE invitations SET revoked_at = ? WHERE id = ? AND used_at IS NULL AND revoked_at IS NULL', [now_utc(), $id])->rowCount();
        if (!$n) return ['ok' => false, 'kind' => 'invalid', 'message' => 'That invitation is no longer pending.'];
        Audit::log((int)$master['id'], 'invite-revoke', (string)$id);
        return ['ok' => true];
    }

    /** Adds access; returns the project ids that were new for that user. */
    public static function grant(int $userId, array $pids, ?int $by): array
    {
        $have = array_map('strval', Db::q('SELECT project_id FROM project_access WHERE user_id = ?', [$userId])->fetchAll(\PDO::FETCH_COLUMN));
        $new = array_values(array_diff($pids, $have));
        foreach ($new as $p) Db::q('INSERT IGNORE INTO project_access (user_id, project_id, granted_by, granted_at) VALUES (?, ?, ?, ?)', [$userId, $p, $by, now_utc()]);
        return $new;
    }

    private static function memberOrFail(int $id): array
    {
        $u = Db::one('SELECT id, email, name, role, active FROM users WHERE id = ?', [$id]);
        if (!$u) Http::fail('invalid', 'That user no longer exists.', 404);
        if ($u['role'] === 'master') Http::fail('invalid', 'The Master account always has access to everything and can’t be changed here.', 400);
        return $u;
    }

    /* Replaces the list of projects of one member. */
    public static function setUserAccess(array $master): array
    {
        $b = Http::body();
        $u = self::memberOrFail((int)($b->userId ?? 0));
        $pids = self::projectIdsFrom($b->projectIds ?? null);
        Db::tx(function () use ($u, $pids, $master) {
            $have = array_map('strval', Db::q('SELECT project_id FROM project_access WHERE user_id = ?', [$u['id']])->fetchAll(\PDO::FETCH_COLUMN));
            $gone = array_values(array_diff($have, $pids));
            if ($gone) Db::q('DELETE FROM project_access WHERE user_id = ? AND project_id IN (' . Db::marks(count($gone)) . ')', array_merge([$u['id']], $gone));
            self::grant((int)$u['id'], $pids, (int)$master['id']);
        });
        Audit::log((int)$master['id'], 'access-set', $u['email'] . ': ' . implode(',', $pids));
        return ['ok' => true];
    }

    /* Replaces the list of members authorised on one project. */
    public static function setProjectAccess(array $master): array
    {
        $b = Http::body();
        $pid = is_string($b->projectId ?? null) ? $b->projectId : '';
        if (!preg_match(Schema::ID_RE, $pid) || !Store::projectExists($pid)) return ['ok' => false, 'kind' => 'invalid', 'message' => 'That project no longer exists.'];
        if (!is_array($b->userIds ?? null)) return ['ok' => false, 'kind' => 'invalid', 'message' => 'Choose the users.'];
        $ids = [];
        foreach ($b->userIds as $x) { if (!is_int($x)) return ['ok' => false, 'kind' => 'invalid', 'message' => 'Invalid user.']; self::memberOrFail($x); $ids[$x] = 1; }
        $ids = array_keys($ids);
        Db::tx(function () use ($pid, $ids, $master) {
            if ($ids) Db::q('DELETE FROM project_access WHERE project_id = ? AND user_id NOT IN (' . Db::marks(count($ids)) . ')', array_merge([$pid], $ids));
            else Db::q('DELETE FROM project_access WHERE project_id = ?', [$pid]);
            foreach ($ids as $uid) Db::q('INSERT IGNORE INTO project_access (user_id, project_id, granted_by, granted_at) VALUES (?, ?, ?, ?)', [$uid, $pid, $master['id'], now_utc()]);
        });
        Audit::log((int)$master['id'], 'project-access', "$pid: " . implode(',', $ids));
        return ['ok' => true];
    }

    /* Deactivate / reactivate a member. Deactivating ends all their sessions immediately. */
    public static function setActive(array $master): array
    {
        $b = Http::body();
        $u = self::memberOrFail((int)($b->userId ?? 0));
        $active = !empty($b->active);
        Db::q('UPDATE users SET active = ?, updated_at = ? WHERE id = ?', [$active ? 1 : 0, now_utc(), $u['id']]);
        if (!$active) { Auth::revokeAll((int)$u['id']); Db::q('UPDATE password_resets SET used_at = ? WHERE user_id = ? AND used_at IS NULL', [now_utc(), $u['id']]); }
        Audit::log((int)$master['id'], $active ? 'user-reactivate' : 'user-deactivate', $u['email']);
        return ['ok' => true];
    }

    public static function mailTest(array $master): array
    {
        $to = Auth::normEmail(Http::str('to', 300)) ?: $master['email'];
        $m = Mailer::send($to, 'Flowlace email test', "This is a test message from Flowlace (" . self::baseUrl() . ").\nIf you can read it, outgoing email works.");
        return $m['ok'] ? ['ok' => true, 'mail' => $m] : ['ok' => false, 'kind' => 'mail', 'message' => 'The test email could not be sent: ' . $m['error'], 'mail' => $m];
    }

    public static function rename(array $master): array
    {
        $n = trim(Http::str('name', 120));
        if ($n === '') return ['ok' => false, 'kind' => 'invalid', 'message' => 'Enter a workspace name.'];
        Store::setMeta('workspace_name', $n);
        return ['ok' => true, 'name' => $n];
    }

    private static function projectNames(array $ids): string
    {
        $by = [];
        foreach (Store::projectList() as $p) $by[$p['id']] = trim($p['code'] . ' ' . $p['name']);
        return implode(', ', array_map(fn($i) => $by[$i] ?? $i, $ids));
    }
}
