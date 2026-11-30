<?php
declare(strict_types=1);
namespace Flowlace;

/* Administration of ONE company (the one of the request context): members, invitations, roles, project access.
   Every action checks a permission of the actor's role in this company. Company administrators never touch accounts
   (passwords, emails, other companies): only the membership in their company. Users, memberships, roles and access
   lists are not workspace records, so they can't be changed through `commit`. */
final class Company
{
    public static function baseUrl(): string { return rtrim((string)cfg('app.base_url', ''), '/') . '/'; }

    private static function need(Ctx $c, string $perm): void
    {
        if (!$c->has($perm)) Http::fail('forbidden', 'Your role doesn’t allow this: ' . Perm::label($perm) . '.', 403);
    }

    /** Valid project ids of this company that the actor can access. */
    private static function projectIdsFrom(Ctx $c, $v): array
    {
        if (!is_array($v)) throw new \DomainException('Choose the projects.');
        $ids = [];
        foreach ($v as $id) {
            if (!is_string($id) || !preg_match(Schema::ID_RE, $id) || !Store::projectExists($c->companyId(), $id)) throw new \DomainException('One of the projects no longer exists. Reload and try again.');
            if (!$c->canSeeProject($id)) throw new \DomainException('You can only give access to projects you can access yourself.');
            $ids[$id] = 1;
        }
        return array_keys($ids);
    }

    /** A role of this company that the actor may give to someone. */
    private static function assignableRole(Ctx $c, $roleId): array
    {
        $r = is_int($roleId) ? Roles::get($c->companyId(), $roleId) : null;
        if (!$r) throw new \DomainException('Choose a role of this company.');
        if ((int)$r['is_protected'] && !$c->isOwner()) throw new \DomainException('Only a Company Owner can make someone an owner.');
        $missing = array_diff(Roles::permsOf($r), $c->perms());
        if ($missing) throw new \DomainException('You can’t give a role with permissions you don’t have yourself.');
        return $r;
    }

    private static function member(Ctx $c, int $uid): array
    {
        $m = Db::one('SELECT m.user_id, m.role_id, m.status, r.is_protected, r.name AS role_name, u.email, u.name FROM memberships m JOIN company_roles r ON r.id = m.role_id JOIN users u ON u.id = m.user_id
                      WHERE m.company_id = ? AND m.user_id = ?', [$c->companyId(), $uid]);
        if (!$m) throw new \DomainException('That person is not a member of this company.');
        return $m;
    }
    private static function activeOwners(int $cid): int
    {
        return (int)Db::val("SELECT COUNT(*) FROM memberships m JOIN company_roles r ON r.id = m.role_id JOIN users u ON u.id = m.user_id
                             WHERE m.company_id = ? AND r.is_protected = 1 AND m.status = 'active' AND u.active = 1", [$cid]);
    }

    public static function overview(Ctx $c): array
    {
        self::need($c, 'users.view');
        $cid = $c->companyId();
        $acc = [];
        foreach (Db::all('SELECT user_id, project_id FROM project_access WHERE company_id = ?', [$cid]) as $r) $acc[(int)$r['user_id']][] = $r['project_id'];
        $people = [];
        foreach (Db::all("SELECT id, data FROM records WHERE company_id = ? AND coll = 'people' AND deleted = 0", [$cid]) as $r) {
            $d = json_decode($r['data'], true) ?: [];
            if (!empty($d['userId'])) $people[(int)$d['userId']] = ['id' => $r['id'], 'name' => $d['name'] ?? ''];
        }
        $members = Db::all('SELECT u.id, u.email, u.name, u.active AS account_active, u.last_login_at, m.role_id, m.status, m.created_at, r.name AS role_name, r.is_protected
                            FROM memberships m JOIN users u ON u.id = m.user_id JOIN company_roles r ON r.id = m.role_id WHERE m.company_id = ? ORDER BY r.is_protected DESC, u.name', [$cid]);
        $now = now_utc();
        $inv = Db::all('SELECT i.id, i.email, i.name, i.project_ids, i.role_id, i.created_at, i.expires_at, i.sent_at, i.send_error, i.send_count, u.name AS by_name
                        FROM invitations i LEFT JOIN users u ON u.id = i.invited_by WHERE i.company_id = ? AND i.used_at IS NULL AND i.revoked_at IS NULL ORDER BY i.created_at DESC LIMIT 200', [$cid]);
        return ['ok' => true, 'company' => ['id' => $cid, 'name' => $c->company()['name'], 'status' => $c->company()['status']],
            'members' => array_map(fn($m) => ['id' => (int)$m['id'], 'email' => $m['email'], 'name' => $m['name'], 'roleId' => (int)$m['role_id'], 'roleName' => $m['role_name'], 'owner' => (bool)(int)$m['is_protected'],
                'status' => !(int)$m['account_active'] ? 'account-disabled' : $m['status'], 'lastLoginAt' => iso($m['last_login_at']), 'since' => iso($m['created_at']),
                'projects' => (int)$m['is_protected'] ? null : ($acc[(int)$m['id']] ?? []), 'person' => $people[(int)$m['id']] ?? null, 'self' => (int)$m['id'] === $c->userId()], $members),
            'invitations' => array_map(fn($i) => ['id' => (int)$i['id'], 'email' => $i['email'], 'name' => $i['name'], 'roleId' => $i['role_id'] === null ? null : (int)$i['role_id'], 'projects' => json_decode($i['project_ids'], true) ?: [],
                'createdAt' => iso($i['created_at']), 'expiresAt' => iso($i['expires_at']), 'sentAt' => iso($i['sent_at']), 'sendError' => $i['send_error'], 'sendCount' => (int)$i['send_count'],
                'status' => $i['expires_at'] < $now ? 'expired' : ($i['sent_at'] ? 'sent' : 'not-sent'), 'by' => $i['by_name']], $inv),
            'roles' => Roles::list($cid), 'projects' => array_values(array_filter(Store::projectList($cid), fn($p) => $c->canSeeProject($p['id']))),
            'mail' => ['mode' => Mailer::mode()],
            'can' => ['invite' => $c->has('users.invite'), 'manage' => $c->has('users.manage'), 'access' => $c->has('projects.access'), 'roles' => $c->has('roles.manage'), 'owner' => $c->isOwner()]];
    }

    /* Invite by email into THIS company with a role and projects. An existing account gets the membership/projects
       directly (its password is never touched); otherwise a single-use invitation link is emailed. */
    public static function invite(Ctx $c): array
    {
        self::need($c, 'users.invite');
        $cid = $c->companyId();
        $b = Http::body();
        $email = Auth::normEmail(Http::str('email', 300));
        $name = trim(Http::str('name', 120));
        if (!Auth::validEmail($email)) return ['ok' => false, 'kind' => 'invalid', 'message' => 'Enter a valid email address.'];
        $role = self::assignableRole($c, $b->roleId ?? null);
        $pids = (int)$role['is_protected'] ? [] : self::projectIdsFrom($c, $b->projectIds ?? []);
        $existing = Db::one('SELECT id, name, active FROM users WHERE email = ?', [$email]);
        if ($existing) {
            if (!(int)$existing['active']) return ['ok' => false, 'kind' => 'invalid', 'message' => 'That account is disabled on this platform.'];
            $uid = (int)$existing['id'];
            $m = Db::one('SELECT status, role_id FROM memberships WHERE company_id = ? AND user_id = ?', [$cid, $uid]);
            if ($m && $m['status'] !== 'active') return ['ok' => false, 'kind' => 'invalid', 'message' => 'That person’s membership in this company is deactivated. Reactivate it in the members list.'];
            Db::tx(function () use ($m, $cid, $uid, $role, $c) {
                if (!$m) Db::q('INSERT INTO memberships (user_id, company_id, role_id, status, created_at, updated_at, invited_by) VALUES (?, ?, ?, \'active\', ?, ?, ?)', [$uid, $cid, $role['id'], now_utc(), now_utc(), $c->userId()]);
            });
            $added = self::grant($cid, $uid, $pids, $c->userId());
            if (!$m) self::ensurePerson($cid, $uid, (string)$existing['name'], $c);
            Audit::log($c->userId(), $m ? 'access-grant' : 'member-add', "$email: role " . ($m ? '(kept)' : $role['name']) . '; projects ' . implode(',', $pids), $cid);
            $mail = Mailer::linkEmail($email, $m ? 'You have access to new projects in Flowlace' : 'You were added to a company in Flowlace',
                "Hello {$existing['name']},\n\n{$c->user()['name']} " . ($m ? 'gave you access to more projects' : "added you to {$c->company()['name']} as {$role['name']}") . '.', 'Open Flowlace', self::baseUrl(), 'Sign in with your email and your usual password. If you belong to several companies, choose it with the company switcher.');
            return ['ok' => true, 'existing' => true, 'membershipCreated' => !$m, 'added' => count($added), 'mail' => $mail];
        }
        if (Throttle::tooMany('invite:' . $c->userId(), 100, 3600)) return ['ok' => false, 'kind' => 'rate', 'message' => 'Too many invitations in the last hour.'];
        Throttle::hit('invite:' . $c->userId());
        $tok = random_token(32);
        $id = Db::tx(function () use ($email, $name, $pids, $tok, $c, $cid, $role) {
            Db::q('UPDATE invitations SET revoked_at = ? WHERE company_id = ? AND email = ? AND used_at IS NULL AND revoked_at IS NULL', [now_utc(), $cid, $email]);
            Db::q('INSERT INTO invitations (company_id, role_id, email, name, token_hash, project_ids, invited_by, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
                [$cid, $role['id'], $email, $name !== '' ? $name : null, token_hash($tok), json_encode($pids), $c->userId(), now_utc(), gmdate('Y-m-d H:i:s', time() + (int)cfg('security.invite_hours', 168) * 3600)]);
            return Db::lastId();
        });
        Audit::log($c->userId(), 'invite', "$email as {$role['name']}: " . implode(',', $pids), $cid);
        return self::sendInvite($c, $id, $tok, $email, $name) + ['id' => $id];
    }

    private static function sendInvite(Ctx $c, int $id, string $tok, string $email, string $name): array
    {
        $url = self::baseUrl() . '?invite=' . rawurlencode($tok);
        $days = max(1, (int)round((int)cfg('security.invite_hours', 168) / 24));
        $co = $c->company()['name'];
        $m = Mailer::linkEmail($email, "Invitation to $co on Flowlace",
            ($name !== '' ? "Hello $name,\n\n" : "Hello,\n\n") . "{$c->user()['name']} invited you to work with $co on Flowlace. Choose your password to activate your account; your email address will be your sign-in name.",
            'Accept the invitation', $url, "This link works once and expires in $days days. If you weren't expecting this email, ignore it.");
        if ($m['ok']) Db::q('UPDATE invitations SET sent_at = ?, send_error = NULL, send_count = send_count + 1 WHERE id = ?', [now_utc(), $id]);
        else Db::q('UPDATE invitations SET sent_at = NULL, send_error = ? WHERE id = ?', [mb_substr((string)$m['error'], 0, 500), $id]);
        if (!$m['ok']) return ['ok' => false, 'kind' => 'mail', 'message' => 'The invitation was saved but the email could NOT be sent: ' . $m['error'] . ' Check the email settings and use “Resend”.', 'mail' => $m];
        // no email service (outbox mode): the inviter gets the link to pass on personally; shown once, works once
        return ['ok' => true, 'mail' => $m, 'manualLink' => $m['mode'] === 'outbox' ? $url : null];
    }

    public static function resend(Ctx $c): array
    {
        self::need($c, 'users.invite');
        $id = (int)(Http::body()->id ?? 0);
        $i = Db::one('SELECT id, email, name, role_id FROM invitations WHERE id = ? AND company_id = ? AND used_at IS NULL AND revoked_at IS NULL', [$id, $c->companyId()]);
        if (!$i) return ['ok' => false, 'kind' => 'invalid', 'message' => 'That invitation is no longer pending.'];
        if ($i['role_id']) self::assignableRole($c, (int)$i['role_id']);
        $tok = random_token(32);
        Db::q('UPDATE invitations SET token_hash = ?, expires_at = ?, sent_at = NULL WHERE id = ?', [token_hash($tok), gmdate('Y-m-d H:i:s', time() + (int)cfg('security.invite_hours', 168) * 3600), $id]);
        Audit::log($c->userId(), 'invite-resend', $i['email'], $c->companyId());
        return self::sendInvite($c, $id, $tok, $i['email'], (string)$i['name']);
    }

    public static function revoke(Ctx $c): array
    {
        self::need($c, 'users.invite');
        $id = (int)(Http::body()->id ?? 0);
        $n = Db::q('UPDATE invitations SET revoked_at = ? WHERE id = ? AND company_id = ? AND used_at IS NULL AND revoked_at IS NULL', [now_utc(), $id, $c->companyId()])->rowCount();
        if (!$n) return ['ok' => false, 'kind' => 'invalid', 'message' => 'That invitation is no longer pending.'];
        Audit::log($c->userId(), 'invite-revoke', (string)$id, $c->companyId());
        return ['ok' => true];
    }

    /** Adds project access in a company; returns the project ids that were new. */
    public static function grant(int $cid, int $userId, array $pids, ?int $by): array
    {
        $have = array_map('strval', Db::q('SELECT project_id FROM project_access WHERE company_id = ? AND user_id = ?', [$cid, $userId])->fetchAll(\PDO::FETCH_COLUMN));
        $new = array_values(array_diff($pids, $have));
        foreach ($new as $p) Db::q('INSERT IGNORE INTO project_access (company_id, user_id, project_id, granted_by, granted_at) VALUES (?, ?, ?, ?, ?)', [$cid, $userId, $p, $by, now_utc()]);
        return $new;
    }

    /* A person in the company's people list linked to the account, so they can be assigned tasks. */
    public static function ensurePerson(int $cid, int $uid, string $name, ?Ctx $by = null): void
    {
        foreach (Db::all("SELECT id, data FROM records WHERE company_id = ? AND coll = 'people' AND deleted = 0", [$cid]) as $r) {
            $d = json_decode($r['data'], true) ?: [];
            if ((int)($d['userId'] ?? 0) === $uid) return;
        }
        $match = null;
        foreach (Db::all("SELECT id, data FROM records WHERE company_id = ? AND coll = 'people' AND deleted = 0", [$cid]) as $r) {
            $d = json_decode($r['data'], false);
            if (is_object($d) && empty($d->userId) && isset($d->name) && mb_strtolower(trim((string)$d->name)) === mb_strtolower(trim($name))) { $match = [$r['id'], $d]; break; }
        }
        if ($match) { $match[1]->userId = $uid; Store::systemPut($cid, 'people', $match[0], $match[1], $by ? $by->userId() : $uid, $by ? (string)$by->user()['name'] : $name); return; }
        $id = 'pe-u' . $uid;
        Store::systemPut($cid, 'people', $id, (object)['id' => $id, 'name' => $name, 'active' => true, 'roleIds' => [], 'userId' => $uid], $by ? $by->userId() : $uid, $by ? (string)$by->user()['name'] : $name);
    }

    public static function setRole(Ctx $c): array
    {
        self::need($c, 'users.manage');
        $b = Http::body();
        $m = self::member($c, (int)($b->userId ?? 0));
        $role = self::assignableRole($c, $b->roleId ?? null);
        if ((int)$m['is_protected'] && !$c->isOwner()) throw new \DomainException('Only a Company Owner can change the role of an owner.');
        if (!(int)$m['is_protected'] && array_diff(Roles::permsOf(Roles::get($c->companyId(), (int)$m['role_id'])), $c->perms())) throw new \DomainException('That person’s role has permissions you don’t have, so only an owner can change it.');
        $cid = $c->companyId();
        Db::tx(function () use ($m, $role, $cid) {
            Db::val('SELECT id FROM companies WHERE id = ? FOR UPDATE', [$cid]);     // owner count checked under lock
            if ((int)$m['is_protected'] && !(int)$role['is_protected'] && $m['status'] === 'active' && self::activeOwners($cid) <= 1) throw new \DomainException('This is the last active Company Owner. Make someone else an owner first.');
            Db::q('UPDATE memberships SET role_id = ?, updated_at = ? WHERE company_id = ? AND user_id = ?', [$role['id'], now_utc(), $cid, $m['user_id']]);
        });
        Audit::log($c->userId(), 'member-role', "{$m['email']}: {$m['role_name']} → {$role['name']}", $cid);
        return ['ok' => true];
    }

    /* Deactivates or reactivates a membership in THIS company only (other companies and the account are untouched). */
    public static function setStatus(Ctx $c): array
    {
        self::need($c, 'users.manage');
        $b = Http::body();
        $m = self::member($c, (int)($b->userId ?? 0));
        $active = !empty($b->active);
        if ((int)$m['is_protected'] && !$c->isOwner()) throw new \DomainException('Only a Company Owner can deactivate an owner.');
        $cid = $c->companyId();
        Db::tx(function () use ($m, $active, $cid) {
            Db::val('SELECT id FROM companies WHERE id = ? FOR UPDATE', [$cid]);
            if (!$active && (int)$m['is_protected'] && $m['status'] === 'active' && self::activeOwners($cid) <= 1) throw new \DomainException('This is the last active Company Owner and can’t be deactivated.');
            Db::q('UPDATE memberships SET status = ?, updated_at = ? WHERE company_id = ? AND user_id = ?', [$active ? 'active' : 'inactive', now_utc(), $cid, $m['user_id']]);
        });
        Audit::log($c->userId(), $active ? 'member-reactivate' : 'member-deactivate', $m['email'], $cid);
        return ['ok' => true];
    }

    public static function setMemberAccess(Ctx $c): array
    {
        self::need($c, 'projects.access');
        $b = Http::body();
        $m = self::member($c, (int)($b->userId ?? 0));
        if ((int)$m['is_protected']) throw new \DomainException('Company Owners always see every project.');
        $pids = self::projectIdsFrom($c, $b->projectIds ?? null);
        $cid = $c->companyId();
        Db::tx(function () use ($m, $pids, $c, $cid) {
            $have = array_map('strval', Db::q('SELECT project_id FROM project_access WHERE company_id = ? AND user_id = ?', [$cid, $m['user_id']])->fetchAll(\PDO::FETCH_COLUMN));
            // only projects the actor can access are changed; others stay as they are
            $gone = array_values(array_filter(array_diff($have, $pids), fn($p) => $c->canSeeProject($p)));
            if ($gone) Db::q('DELETE FROM project_access WHERE company_id = ? AND user_id = ? AND project_id IN (' . Db::marks(count($gone)) . ')', array_merge([$cid, $m['user_id']], $gone));
            self::grant($cid, (int)$m['user_id'], $pids, $c->userId());
        });
        Audit::log($c->userId(), 'access-set', $m['email'] . ': ' . implode(',', $pids), $cid);
        return ['ok' => true];
    }

    public static function setProjectAccess(Ctx $c): array
    {
        self::need($c, 'projects.access');
        $b = Http::body();
        $cid = $c->companyId();
        $pid = is_string($b->projectId ?? null) ? $b->projectId : '';
        if (!preg_match(Schema::ID_RE, $pid) || !Store::projectExists($cid, $pid)) return ['ok' => false, 'kind' => 'invalid', 'message' => 'That project no longer exists.'];
        if (!$c->canSeeProject($pid)) throw new \DomainException('You can only manage access to projects you can access yourself.');
        if (!is_array($b->userIds ?? null)) return ['ok' => false, 'kind' => 'invalid', 'message' => 'Choose the users.'];
        $ids = [];
        foreach ($b->userIds as $x) { if (!is_int($x)) throw new \DomainException('Invalid user.'); $m = self::member($c, $x); if (!(int)$m['is_protected']) $ids[$x] = 1; }
        $ids = array_keys($ids);
        Db::tx(function () use ($pid, $ids, $c, $cid) {
            if ($ids) Db::q('DELETE FROM project_access WHERE company_id = ? AND project_id = ? AND user_id NOT IN (' . Db::marks(count($ids)) . ')', array_merge([$cid, $pid], $ids));
            else Db::q('DELETE FROM project_access WHERE company_id = ? AND project_id = ?', [$cid, $pid]);
            foreach ($ids as $uid) Db::q('INSERT IGNORE INTO project_access (company_id, user_id, project_id, granted_by, granted_at) VALUES (?, ?, ?, ?, ?)', [$cid, $uid, $pid, $c->userId(), now_utc()]);
        });
        Audit::log($c->userId(), 'project-access', "$pid: " . implode(',', $ids), $cid);
        return ['ok' => true];
    }

    /* Links (or unlinks) a member's account with a person of the people list (assignee). */
    public static function linkPerson(Ctx $c): array
    {
        self::need($c, 'users.manage');
        $b = Http::body();
        $cid = $c->companyId();
        $m = self::member($c, (int)($b->userId ?? 0));
        $pid = $b->personId ?? null;
        foreach (Db::all("SELECT id, data FROM records WHERE company_id = ? AND coll = 'people' AND deleted = 0", [$cid]) as $r) {
            $d = json_decode($r['data'], false);
            if (is_object($d) && (int)($d->userId ?? 0) === (int)$m['user_id'] && $r['id'] !== $pid) { unset($d->userId); Store::systemPut($cid, 'people', $r['id'], $d, $c->userId(), (string)$c->user()['name']); }
        }
        if ($pid !== null) {
            if (!is_string($pid)) throw new \DomainException('Invalid person.');
            $r = Db::one("SELECT data FROM records WHERE company_id = ? AND coll = 'people' AND id = ? AND deleted = 0", [$cid, $pid]);
            if (!$r) throw new \DomainException('That person is not in this company’s people list.');
            $d = json_decode($r['data'], false);
            if (!empty($d->userId) && (int)$d->userId !== (int)$m['user_id']) throw new \DomainException('That person is already linked to another account.');
            $d->userId = (int)$m['user_id'];
            Store::systemPut($cid, 'people', $pid, $d, $c->userId(), (string)$c->user()['name']);
        }
        Audit::log($c->userId(), 'member-person', $m['email'] . ' → ' . ($pid ?? 'none'), $cid);
        return ['ok' => true];
    }

    public static function rename(Ctx $c): array
    {
        self::need($c, 'company.settings');
        $n = trim(Http::str('name', 120));
        if ($n === '') return ['ok' => false, 'kind' => 'invalid', 'message' => 'Enter a company name.'];
        Db::q('UPDATE companies SET name = ? WHERE id = ?', [$n, $c->companyId()]);
        Audit::log($c->userId(), 'company-rename', $n, $c->companyId());
        return ['ok' => true, 'name' => $n];
    }

    public static function audit(Ctx $c): array
    {
        self::need($c, 'company.audit');
        $rows = Db::all('SELECT a.at, a.action, a.detail, a.ip, u.email FROM audit_log a LEFT JOIN users u ON u.id = a.user_id WHERE a.company_id = ? ORDER BY a.id DESC LIMIT 150', [$c->companyId()]);
        return ['ok' => true, 'log' => array_map(fn($x) => ['at' => iso($x['at']), 'action' => $x['action'], 'detail' => $x['detail'], 'ip' => $x['ip'], 'email' => $x['email']], $rows)];
    }

    public static function mailTest(Ctx $c): array
    {
        self::need($c, 'users.invite');
        $to = Auth::normEmail(Http::str('to', 300)) ?: $c->user()['email'];
        $m = Mailer::send($to, 'Flowlace email test', "This is a test message from Flowlace (" . self::baseUrl() . ").\nIf you can read it, outgoing email works.");
        return $m['ok'] ? ['ok' => true, 'mail' => $m] : ['ok' => false, 'kind' => 'mail', 'message' => 'The test email could not be sent: ' . $m['error'], 'mail' => $m];
    }

    public static function roles(Ctx $c): array
    {
        if (!$c->has('roles.manage') && !$c->has('users.view')) Http::fail('forbidden', 'Your role doesn’t allow this: ' . Perm::label('roles.manage') . '.', 403);
        return ['ok' => true, 'roles' => Roles::list($c->companyId()), 'catalog' => Roles::catalog()['groups'], 'mine' => $c->perms(), 'canEdit' => $c->has('roles.manage')];
    }
    public static function roleSave(Ctx $c): array { self::need($c, 'roles.manage'); return Roles::save($c, Http::body()); }
    public static function roleDelete(Ctx $c): array { self::need($c, 'roles.manage'); return Roles::delete($c, (int)(Http::body()->id ?? 0)); }
    public static function roleReset(Ctx $c): array { self::need($c, 'roles.manage'); return Roles::reset($c, (int)(Http::body()->id ?? 0)); }
}
