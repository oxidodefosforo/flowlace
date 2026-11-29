<?php
declare(strict_types=1);
namespace Flowlace;

/* Own account, invitation acceptance and password recovery. */
final class Account
{
    public static function me(array $u): array
    {
        return ['ok' => true, 'user' => $u + ['projects' => Perm::projectIds($u)], 'csrf' => Auth::csrf(), 'workspace' => Store::workspace(),
            'app' => ['version' => APP_VERSION, 'env' => cfg('app.env', 'production'), 'mail' => Perm::isMaster($u) ? Mailer::mode() : null],
            'counts' => (object)Store::counts($u), 'accessKey' => Store::accessKey($u)];
    }

    public static function changePassword(array $u): array
    {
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

    public static function profile(array $u): array
    {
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
        return ['ok' => true, 'email' => $i['email'], 'name' => $i['name'], 'workspace' => Store::workspace()['name']];
    }

    public static function inviteAccept(): array
    {
        if (Throttle::tooMany('token-ip:' . Http::ip(), 60, 900)) return ['ok' => false, 'kind' => 'rate', 'message' => 'Too many attempts. Wait 15 minutes.'];
        $tok = Http::str('token', 300); $name = trim(Http::str('name', 120)); $pw = Http::str('password', 300);
        [$i, $err] = self::findInvite($tok);
        if (!$i) { Throttle::hit('token-ip:' . Http::ip()); return ['ok' => false, 'kind' => 'invalid', 'message' => $err]; }
        if ($name === '') return ['ok' => false, 'kind' => 'invalid', 'message' => 'Enter your name.'];
        if ($e = Auth::checkPasswordRules($pw, $i['email'])) return ['ok' => false, 'kind' => 'invalid', 'message' => $e];
        $uid = Db::tx(function () use ($i, $name, $pw) {
            // single use: mark it used first, only if still unused (two tabs submitting at once → one wins)
            $n = Db::q('UPDATE invitations SET used_at = ? WHERE id = ? AND used_at IS NULL AND revoked_at IS NULL', [now_utc(), $i['id']])->rowCount();
            if (!$n) throw new \DomainException('This invitation was already used.');
            if (Db::val('SELECT id FROM users WHERE email = ?', [$i['email']])) throw new \DomainException('An account with this email already exists. Sign in instead.');
            Db::q('INSERT INTO users (email, name, role, password_hash, active, auth_version, created_at, updated_at) VALUES (?, ?, \'member\', ?, 1, 1, ?, ?)',
                [$i['email'], $name, Auth::hash($pw), now_utc(), now_utc()]);
            $uid = Db::lastId();
            Db::q('UPDATE invitations SET used_by = ? WHERE id = ?', [$uid, $i['id']]);
            $pids = array_values(array_filter(json_decode($i['project_ids'], true) ?: [], fn($p) => is_string($p) && Store::projectExists($p)));
            Admin::grant($uid, $pids, (int)$i['invited_by']);
            return $uid;
        });
        Audit::log($uid, 'invite-accept', $i['email']);
        Auth::startSession(['id' => $uid]);
        return ['ok' => true];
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
            'Choose a new password', Admin::baseUrl() . '?reset=' . rawurlencode($tok), "The link works once and expires in " . (int)cfg('security.reset_minutes', 60) . " minutes. If you didn't ask for it, ignore this email: your password stays the same.");
        Audit::log((int)$u['id'], 'password-forgot', $m['ok'] ? 'sent' : 'mail failed: ' . $m['error']);
        if (!$m['ok']) return ['ok' => false, 'kind' => 'mail', 'message' => 'The email could not be sent right now. Try again later or contact the administrator.'];
        return $generic + (cfg('app.env') === 'development' && $m['mode'] === 'outbox' ? ['devLink' => Admin::baseUrl() . '?reset=' . rawurlencode($tok)] : []);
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
}
