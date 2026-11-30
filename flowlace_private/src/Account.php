<?php
declare(strict_types=1);
namespace Flowlace;

/* Own account, invitation acceptance and password recovery. */
final class Account
{
    /* Everything the page needs about the signed-in person in the current company. */
    public static function me(Ctx $c): array
    {
        $u = $c->user();
        $companies = array_map(fn($r) => ['id' => (int)$r['id'], 'name' => $r['name'], 'role' => $r['role_name'], 'status' => $r['status']],
            Db::all("SELECT c.id, c.name, c.status, r.name AS role_name FROM memberships m JOIN companies c ON c.id = m.company_id JOIN company_roles r ON r.id = m.role_id
                     WHERE m.user_id = ? AND m.status = 'active' AND (c.status = 'active' OR ?) ORDER BY c.name", [$u['id'], $c->isPlatform() ? 1 : 0]));
        $co = $c->company();
        return ['ok' => true,
            'user' => ['id' => (int)$u['id'], 'email' => $u['email'], 'name' => $u['name'], 'platformOwner' => $c->isPlatform(), 'role' => $c->isPlatform() ? 'master' : 'member',
                'projects' => $c->hasCompany() ? $c->projectIds() : []],
            'company' => $co ? ['id' => (int)$co['id'], 'name' => $co['name'], 'status' => $co['status']] : null,
            'membership' => $co ? ['roleId' => $c->roleId(), 'roleName' => $c->roleName(), 'owner' => $c->isOwner() && !$c->viaPlatform(), 'viaPlatform' => $c->viaPlatform()] : null,
            'perms' => $c->hasCompany() ? $c->perms() : [], 'companies' => $companies, 'team' => $co ? self::team((int)$co['id']) : [],
            'csrf' => Auth::csrf(), 'workspace' => $co ? ['id' => 'company-' . $co['id'], 'name' => $co['name']] : null,
            'app' => ['version' => APP_VERSION, 'env' => cfg('app.env', 'production'), 'mail' => Mailer::mode()],
            'counts' => (object)Store::counts($c), 'accessKey' => Store::accessKey($c)];
    }

    /* Who can be assigned work: active members (ids only) with their projects (null = owner, every project). */
    private static function team(int $cid): array
    {
        $acc = [];
        foreach (Db::all('SELECT user_id, project_id FROM project_access WHERE company_id = ?', [$cid]) as $r) $acc[(int)$r['user_id']][] = $r['project_id'];
        return array_map(fn($m) => ['id' => (int)$m['user_id'], 'projects' => (int)$m['is_protected'] ? null : ($acc[(int)$m['user_id']] ?? [])],
            Db::all("SELECT m.user_id, r.is_protected FROM memberships m JOIN company_roles r ON r.id = m.role_id JOIN users u ON u.id = m.user_id WHERE m.company_id = ? AND m.status = 'active' AND u.active = 1", [$cid]));
    }

    /* Choose the company to work in: only an active membership of an active company (or any company for the Platform
       Owner). The choice is stored in the server session; requests never carry a company id. */
    public static function switchCompany(Ctx $c): array
    {
        $cid = (int)(Http::body()->companyId ?? 0);
        $co = Db::one('SELECT id, status FROM companies WHERE id = ?', [$cid]);
        $ok = $co && ($c->isPlatform() || ($co['status'] === 'active' && Db::val("SELECT 1 FROM memberships WHERE user_id = ? AND company_id = ? AND status = 'active'", [$c->userId(), $cid])));
        if (!$ok) return ['ok' => false, 'kind' => 'forbidden', 'message' => 'You are not an active member of that company.'];
        Auth::setSessionCompany($cid);
        if ($c->isPlatform() && !Db::val("SELECT 1 FROM memberships WHERE user_id = ? AND company_id = ? AND status = 'active'", [$c->userId(), $cid])) Audit::log($c->userId(), 'platform-open-company', '', $cid);
        Ctx::forget();
        return self::me(Ctx::current());
    }

    public static function changePassword(Ctx $c): array
    {
        $u = $c->user();
        $cur = Http::str('current', 300); $new = Http::str('password', 300);
        $row = Db::one('SELECT password_hash FROM users WHERE id = ?', [$u['id']]);
        if (Throttle::tooMany('pw-change:' . $u['id'], 10, 900)) return ['ok' => false, 'kind' => 'rate', 'message' => 'Too many attempts. Wait 15 minutes.'];
        if (!$row || !password_verify($cur, $row['password_hash'])) { Throttle::hit('pw-change:' . $u['id']); return ['ok' => false, 'kind' => 'invalid', 'message' => 'The current password is not correct.']; }
        if ($e = Auth::checkPasswordRules($new, $u['email'])) return ['ok' => false, 'kind' => 'invalid', 'message' => $e];
        Db::q('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?', [Auth::hash($new), now_utc(), $u['id']]);
        Auth::revokeAll((int)$u['id'], true);            // other devices must sign in again
        Audit::log((int)$u['id'], 'password-change', '');
        return ['ok' => true];
    }

    public static function profile(Ctx $c): array
    {
        $u = $c->user();
        $name = trim(Http::str('name', 120));
        if ($name === '') return ['ok' => false, 'kind' => 'invalid', 'message' => 'Enter your name.'];
        Db::q('UPDATE users SET name = ?, updated_at = ? WHERE id = ?', [$name, now_utc(), $u['id']]);   // only the name: never role, email or access
        return ['ok' => true, 'name' => $name];
    }

    /* ---- invitations ---- */
    private static function findInvite(string $tok): array
    {
        if ($tok === '' || strlen($tok) > 200) return [null, 'This invitation link is not valid.'];
        $i = Db::one('SELECT * FROM invitations WHERE token_hash = ?', [token_hash($tok)]);
        if (!$i) return [null, 'This invitation link is not valid or was replaced by a newer one. Ask for a new invitation.'];
        if ($i['used_at']) return [null, 'This invitation was already used. Sign in with your email and password.'];
        if ($i['revoked_at']) return [null, 'This invitation was cancelled. Ask for a new invitation.'];
        if ($i['expires_at'] < now_utc()) return [null, 'This invitation has expired. Ask for a new invitation.'];
        return [$i, null];
    }

    public static function inviteCheck(): array
    {
        if (Throttle::tooMany('token-ip:' . Http::ip(), 60, 900)) return ['ok' => false, 'kind' => 'rate', 'message' => 'Too many attempts. Wait 15 minutes.'];
        [$i, $err] = self::findInvite((string)($_GET['token'] ?? ''));
        if (!$i) { Throttle::hit('token-ip:' . Http::ip()); return ['ok' => false, 'kind' => 'invalid', 'message' => $err]; }
        $co = Db::one('SELECT name, status FROM companies WHERE id = ?', [$i['company_id']]);
        if (!$co || $co['status'] !== 'active') return ['ok' => false, 'kind' => 'invalid', 'message' => 'This company is not available right now. Contact the person who invited you.'];
        $role = Db::val('SELECT name FROM company_roles WHERE id = ? AND company_id = ?', [$i['role_id'], $i['company_id']]);
        return ['ok' => true, 'email' => $i['email'], 'name' => $i['name'], 'workspace' => $co['name'], 'company' => $co['name'], 'role' => $role];
    }

    public static function inviteAccept(): array
    {
        if (Throttle::tooMany('token-ip:' . Http::ip(), 60, 900)) return ['ok' => false, 'kind' => 'rate', 'message' => 'Too many attempts. Wait 15 minutes.'];
        $tok = Http::str('token', 300); $name = trim(Http::str('name', 120)); $pw = Http::str('password', 300);
        [$i, $err] = self::findInvite($tok);
        if (!$i) { Throttle::hit('token-ip:' . Http::ip()); return ['ok' => false, 'kind' => 'invalid', 'message' => $err]; }
        if ($name === '') return ['ok' => false, 'kind' => 'invalid', 'message' => 'Enter your name.'];
        if ($e = Auth::checkPasswordRules($pw, $i['email'])) return ['ok' => false, 'kind' => 'invalid', 'message' => $e];
        $cid = (int)$i['company_id'];
        if (Db::val('SELECT status FROM companies WHERE id = ?', [$cid]) !== 'active') return ['ok' => false, 'kind' => 'invalid', 'message' => 'This company is not available right now.'];
        $uid = Db::tx(function () use ($i, $name, $pw, $cid) {
            // single use: mark it used first, only if still unused (two tabs submitting at once → one wins)
            $n = Db::q('UPDATE invitations SET used_at = ? WHERE id = ? AND used_at IS NULL AND revoked_at IS NULL', [now_utc(), $i['id']])->rowCount();
            if (!$n) throw new \DomainException('This invitation was already used.');
            if (Db::val('SELECT id FROM users WHERE email = ?', [$i['email']])) throw new \DomainException('An account with this email already exists. Sign in instead.');
            $roleId = (int)$i['role_id'] ?: (int)Db::val("SELECT id FROM company_roles WHERE company_id = ? AND preset_key = 'viewer' ORDER BY id LIMIT 1", [$cid]);
            if (!Db::val('SELECT 1 FROM company_roles WHERE id = ? AND company_id = ?', [$roleId, $cid])) throw new \DomainException('The role of this invitation no longer exists. Ask for a new invitation.');
            Db::q("INSERT INTO users (email, name, role, password_hash, active, auth_version, created_at, updated_at, last_company_id) VALUES (?, ?, 'member', ?, 1, 1, ?, ?, ?)",
                [$i['email'], $name, Auth::hash($pw), now_utc(), now_utc(), $cid]);
            $uid = Db::lastId();
            Db::q("INSERT INTO memberships (user_id, company_id, role_id, status, created_at, updated_at, invited_by) VALUES (?, ?, ?, 'active', ?, ?, ?)", [$uid, $cid, $roleId, now_utc(), now_utc(), $i['invited_by']]);
            Db::q('UPDATE invitations SET used_by = ? WHERE id = ?', [$uid, $i['id']]);
            $pids = array_values(array_filter(json_decode($i['project_ids'], true) ?: [], fn($p) => is_string($p) && Store::projectExists($cid, $p)));
            Company::grant($cid, $uid, $pids, $i['invited_by'] === null ? null : (int)$i['invited_by']);
            return $uid;
        });
        Company::ensurePerson($cid, $uid, $name);
        Audit::log($uid, 'invite-accept', $i['email'], $cid);
        Auth::startSession(['id' => $uid], $cid);
        return ['ok' => true, 'csrf' => Auth::csrf()];
    }
    /* ---- password recovery ---- */
    public static function forgot(): array
    {
        $email = Auth::normEmail(Http::str('email', 300));
        $generic = ['ok' => true, 'message' => 'If an active account uses that address, an email with a link to choose a new password is on its way. The link expires in ' . (int)cfg('security.reset_minutes', 60) . ' minutes.'];
        if (Throttle::tooMany('forgot-ip:' . Http::ip(), 10, 3600) || ($email !== '' && Throttle::tooMany('forgot-email:' . $email, 3, 3600)))
            return ['ok' => false, 'kind' => 'rate', 'message' => 'Too many requests. Wait an hour and try again.'];
        Throttle::hit('forgot-ip:' . Http::ip());
        if (!Auth::validEmail($email)) return ['ok' => false, 'kind' => 'invalid', 'message' => 'Enter a valid email address.'];
        Throttle::hit('forgot-email:' . $email);
        $u = Db::one('SELECT id, name, email FROM users WHERE email = ? AND active = 1', [$email]);
        if (!$u) return $generic;                     // same answer: doesn't reveal which emails have accounts
        $tok = random_token(32);
        Db::q('UPDATE password_resets SET used_at = ? WHERE user_id = ? AND used_at IS NULL', [now_utc(), $u['id']]);
        Db::q('INSERT INTO password_resets (user_id, token_hash, created_at, expires_at, ip) VALUES (?, ?, ?, ?, ?)',
            [$u['id'], token_hash($tok), now_utc(), gmdate('Y-m-d H:i:s', time() + (int)cfg('security.reset_minutes', 60) * 60), Http::ip()]);
        $m = Mailer::linkEmail($u['email'], 'Choose a new Flowlace password', "Hello {$u['name']},\n\nSomeone (hopefully you) asked to reset the password of your Flowlace account.",
            'Choose a new password', Company::baseUrl() . '?reset=' . rawurlencode($tok), "The link works once and expires in " . (int)cfg('security.reset_minutes', 60) . " minutes. If you didn't ask for it, ignore this email: your password stays the same.");
        Audit::log((int)$u['id'], 'password-forgot', $m['ok'] ? 'sent' : 'mail failed: ' . $m['error']);
        if (!$m['ok']) return ['ok' => false, 'kind' => 'mail', 'message' => 'The email could not be sent right now. Try again later or contact the administrator.'];
        return $generic + (cfg('app.env') === 'development' && $m['mode'] === 'outbox' ? ['devLink' => Company::baseUrl() . '?reset=' . rawurlencode($tok)] : []);
    }

    private static function findReset(string $tok): ?array
    {
        if ($tok === '' || strlen($tok) > 200) return null;
        $r = Db::one('SELECT r.id, r.user_id, r.expires_at, r.used_at, u.email, u.active FROM password_resets r JOIN users u ON u.id = r.user_id WHERE r.token_hash = ?', [token_hash($tok)]);
        if (!$r || $r['used_at'] || $r['expires_at'] < now_utc() || !(int)$r['active']) return null;
        return $r;
    }
    public static function resetCheck(): array
    {
        if (Throttle::tooMany('token-ip:' . Http::ip(), 60, 900)) return ['ok' => false, 'kind' => 'rate', 'message' => 'Too many attempts. Wait 15 minutes.'];
        $r = self::findReset((string)($_GET['token'] ?? ''));
        if (!$r) { Throttle::hit('token-ip:' . Http::ip()); return ['ok' => false, 'kind' => 'invalid', 'message' => 'This link is not valid, was already used or has expired. Ask for a new one.']; }
        return ['ok' => true, 'email' => $r['email']];
    }
    public static function reset(): array
    {
        if (Throttle::tooMany('token-ip:' . Http::ip(), 60, 900)) return ['ok' => false, 'kind' => 'rate', 'message' => 'Too many attempts. Wait 15 minutes.'];
        $r = self::findReset(Http::str('token', 300));
        if (!$r) { Throttle::hit('token-ip:' . Http::ip()); return ['ok' => false, 'kind' => 'invalid', 'message' => 'This link is not valid, was already used or has expired. Ask for a new one.']; }
        $pw = Http::str('password', 300);
        if ($e = Auth::checkPasswordRules($pw, $r['email'])) return ['ok' => false, 'kind' => 'invalid', 'message' => $e];
        $n = Db::q('UPDATE password_resets SET used_at = ? WHERE id = ? AND used_at IS NULL', [now_utc(), $r['id']])->rowCount();
        if (!$n) return ['ok' => false, 'kind' => 'invalid', 'message' => 'This link was already used.'];
        Db::q('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?', [Auth::hash($pw), now_utc(), $r['user_id']]);
        Auth::revokeAll((int)$r['user_id']);         // every open session must sign in with the new password
        Audit::log((int)$r['user_id'], 'password-reset', '');
        return ['ok' => true, 'email' => $r['email']];
    }

    /* ---- company creation codes ---- */
    private static function findCode(string $tok, bool $lock = false): array
    {
        if ($tok === '' || strlen($tok) > 200) return [null, 'This company link is not valid.'];
        $k = Db::one('SELECT * FROM company_codes WHERE token_hash = ?' . ($lock ? ' FOR UPDATE' : ''), [token_hash($tok)]);
        if (!$k) return [null, 'This company link is not valid.'];
        if ($k['used_at']) return [null, 'This company link was already used.'];
        if ($k['revoked_at']) return [null, 'This company link was cancelled.'];
        if ($k['expires_at'] < now_utc()) return [null, 'This company link has expired.'];
        return [$k, null];
    }
    public static function codeCheck(): array
    {
        if (Throttle::tooMany('token-ip:' . Http::ip(), 60, 900)) return ['ok' => false, 'kind' => 'rate', 'message' => 'Too many attempts. Wait 15 minutes.'];
        [$k, $err] = self::findCode((string)($_GET['token'] ?? ''));
        if (!$k) { Throttle::hit('token-ip:' . Http::ip()); return ['ok' => false, 'kind' => 'invalid', 'message' => $err]; }
        $u = Auth::user();
        return ['ok' => true, 'email' => $k['email'], 'expiresAt' => iso($k['expires_at']), 'signedIn' => $u ? ['name' => $u['name'], 'email' => $u['email']] : null];
    }

    /* Creates the company, its roles and default configuration, makes the person its Company Owner and consumes the
       code — all in one transaction, with the code row locked (two simultaneous requests: one wins). Never grants any
       platform privilege. Signed in: the company is added to that account. Not signed in: a new account is created. */
    public static function codeRedeem(): array
    {
        if (Throttle::tooMany('token-ip:' . Http::ip(), 60, 900)) return ['ok' => false, 'kind' => 'rate', 'message' => 'Too many attempts. Wait 15 minutes.'];
        $tok = Http::str('token', 300); $companyName = trim(Http::str('companyName', 120));
        $me = Auth::user();
        if ($companyName === '') return ['ok' => false, 'kind' => 'invalid', 'message' => 'Enter the name of your company.'];
        if (!$me) {
            $email = Auth::normEmail(Http::str('email', 300)); $name = trim(Http::str('name', 120)); $pw = Http::str('password', 300);
            if (!Auth::validEmail($email)) return ['ok' => false, 'kind' => 'invalid', 'message' => 'Enter a valid email address.'];
            if ($name === '') return ['ok' => false, 'kind' => 'invalid', 'message' => 'Enter your name.'];
            if ($e = Auth::checkPasswordRules($pw, $email)) return ['ok' => false, 'kind' => 'invalid', 'message' => $e];
        } else { $email = $me['email']; $name = $me['name']; $pw = null; }
        [$k0, $err] = self::findCode($tok);
        if (!$k0) { Throttle::hit('token-ip:' . Http::ip()); return ['ok' => false, 'kind' => 'invalid', 'message' => $err]; }
        if ($k0['email'] && $k0['email'] !== $email) return ['ok' => false, 'kind' => 'invalid', 'message' => 'This company link is reserved for another email address.'];
        if (!$me && Db::val('SELECT id FROM users WHERE email = ?', [$email])) return ['ok' => false, 'kind' => 'exists', 'message' => 'An account with this email already exists. Sign in first, then open the company link again.'];
        [$uid, $cid] = Db::tx(function () use ($tok, $companyName, $me, $email, $name, $pw) {
            [$k, $err] = self::findCode($tok, true);                       // row lock: the second request waits, then sees it used
            if (!$k) throw new \DomainException($err);
            if ($me) $uid = (int)$me['id'];
            else {
                Db::q("INSERT INTO users (email, name, role, password_hash, active, auth_version, created_at, updated_at) VALUES (?, ?, 'member', ?, 1, 1, ?, ?)", [$email, $name, Auth::hash($pw), now_utc(), now_utc()]);
                $uid = Db::lastId();
            }
            Db::q("INSERT INTO companies (name, status, seq, epoch, data_version, created_at, created_by, created_with_code) VALUES (?, 'active', 0, 1, 4, ?, ?, ?)", [$companyName, now_utc(), $uid, $k['id']]);
            $cid = Db::lastId();
            Roles::createPresets($cid);
            Platform::seedCompany($cid, $uid, $name);
            Db::q("INSERT INTO memberships (user_id, company_id, role_id, status, created_at, updated_at) VALUES (?, ?, ?, 'active', ?, ?)", [$uid, $cid, Roles::ownerRoleId($cid), now_utc(), now_utc()]);
            Db::q('UPDATE users SET last_company_id = ? WHERE id = ?', [$cid, $uid]);
            $n = Db::q('UPDATE company_codes SET used_at = ?, used_by = ?, company_id = ? WHERE id = ? AND used_at IS NULL AND revoked_at IS NULL', [now_utc(), $uid, $cid, $k['id']])->rowCount();
            if ($n !== 1) throw new \DomainException('This company link was already used.');
            return [$uid, $cid];
        });
        Company::ensurePerson($cid, $uid, $name);
        Audit::log($uid, 'company-create', "$companyName (code #{$k0['id']})", $cid);
        if ($me) Auth::setSessionCompany($cid); else Auth::startSession(['id' => $uid], $cid);
        return ['ok' => true, 'companyId' => $cid, 'csrf' => Auth::csrf()];
    }
}
