<?php
declare(strict_types=1);
namespace Flowlace;

/* Sessions (stored in the database, cookie holds a random token; only its hash is stored), sign-in, CSRF and rate limits.
   The user, role, status and access list are read from the database on EVERY request, so deactivating a user,
   changing their password or removing a project from them takes effect immediately in sessions already open. */
final class Auth
{
    private static ?array $user = null;
    private static ?array $session = null;

    public static function cookieName(): string { return (string)cfg('security.cookie_name', 'flowlace_session'); }

    public static function isHttps(): bool
    {
        if (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') return true;
        if ((int)($_SERVER['SERVER_PORT'] ?? 0) === 443) return true;
        if (cfg('security.trust_proxy', false) && strtolower($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https') return true;
        return false;
    }

    private static function cookiePath(): string
    {
        $p = parse_url((string)cfg('app.base_url', ''), PHP_URL_PATH) ?: '/';
        return rtrim($p, '/') . '/';
    }

    private static function setCookie(string $value, int $expires): void
    {
        $secure = (bool)cfg('security.cookie_secure', true);
        if ($secure && !self::isHttps() && cfg('app.env') === 'development') $secure = false;   // local http://localhost only
        setcookie(self::cookieName(), $value, ['expires' => $expires, 'path' => self::cookiePath(), 'secure' => $secure, 'httponly' => true, 'samesite' => 'Lax']);
    }

    /* Current signed-in user (fresh from the database) or null. */
    public static function user(): ?array
    {
        if (self::$user !== null) return self::$user;
        $tok = $_COOKIE[self::cookieName()] ?? '';
        if (!is_string($tok) || strlen($tok) < 20 || strlen($tok) > 200) return null;
        $row = Db::one('SELECT s.id_hash, s.csrf, s.expires_at, s.last_seen_at, s.auth_version AS s_ver, s.company_id, u.id, u.email, u.name, u.role, u.active, u.auth_version
                        FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id_hash = ?', [token_hash($tok)]);
        if (!$row) return null;
        $now = now_utc();
        $idle = (int)cfg('security.session_idle_hours', 24 * 7) * 3600;
        if ($row['expires_at'] < $now || !(int)$row['active'] || (int)$row['s_ver'] !== (int)$row['auth_version'] || strtotime($row['last_seen_at'] . ' UTC') < time() - $idle) {
            Db::q('DELETE FROM sessions WHERE id_hash = ?', [$row['id_hash']]);
            return null;
        }
        if (strtotime($row['last_seen_at'] . ' UTC') < time() - 300) Db::q('UPDATE sessions SET last_seen_at = ? WHERE id_hash = ?', [$now, $row['id_hash']]);
        self::$session = ['id_hash' => $row['id_hash'], 'csrf' => $row['csrf']];
        self::$user = ['id' => (int)$row['id'], 'email' => $row['email'], 'name' => $row['name'], 'role' => $row['role'], 'company_id' => $row['company_id'] === null ? null : (int)$row['company_id']];
        return self::$user;
    }

    public static function csrf(): ?string { self::user(); return self::$session['csrf'] ?? null; }

    /* The company this session works in (set only after a membership check, see Ctx / Account::switchCompany). */
    public static function setSessionCompany(int $cid): void
    {
        if (!self::$session) return;
        Db::q('UPDATE sessions SET company_id = ? WHERE id_hash = ?', [$cid, self::$session['id_hash']]);
        Db::q('UPDATE users SET last_company_id = ? WHERE id = ?', [$cid, self::$user['id']]);
        self::$user['company_id'] = $cid;
    }

    public static function startSession(array $u, ?int $companyId = null): void
    {
        $tok = random_token(32);
        $now = now_utc();
        $ttl = (int)cfg('security.session_days', 30) * 86400;
        $ver = (int)Db::val('SELECT auth_version FROM users WHERE id = ?', [$u['id']]);
        Db::q('INSERT INTO sessions (id_hash, user_id, company_id, csrf, auth_version, created_at, last_seen_at, expires_at, ip, user_agent) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [token_hash($tok), $u['id'], $companyId, random_token(32), $ver, $now, $now, gmdate('Y-m-d H:i:s', time() + $ttl), Http::ip(), mb_substr((string)($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 250)]);
        Db::q('UPDATE users SET last_login_at = ? WHERE id = ?', [$now, $u['id']]);
        Db::q('DELETE FROM sessions WHERE expires_at < ?', [$now]);
        self::setCookie($tok, time() + $ttl);
        self::$user = null; self::$session = null;
        $_COOKIE[self::cookieName()] = $tok;
    }

    public static function endSession(): void
    {
        $tok = $_COOKIE[self::cookieName()] ?? '';
        if (is_string($tok) && $tok !== '') Db::q('DELETE FROM sessions WHERE id_hash = ?', [token_hash($tok)]);
        self::setCookie('', time() - 3600);
        self::$user = null; self::$session = null;
    }

    /* Ends every session of a user (deactivation, password reset). Bumping auth_version also invalidates them. */
    public static function revokeAll(int $userId, bool $keepCurrent = false): void
    {
        Db::q('UPDATE users SET auth_version = auth_version + 1 WHERE id = ?', [$userId]);
        if ($keepCurrent && self::$session) {
            Db::q('DELETE FROM sessions WHERE user_id = ? AND id_hash <> ?', [$userId, self::$session['id_hash']]);
            Db::q('UPDATE sessions SET auth_version = (SELECT auth_version FROM users WHERE id = ?) WHERE id_hash = ?', [$userId, self::$session['id_hash']]);
        } else Db::q('DELETE FROM sessions WHERE user_id = ?', [$userId]);
    }

    /* ---- passwords ---- */
    public static function checkPasswordRules(string $pw, string $email = ''): ?string
    {
        $min = (int)cfg('security.password_min', 10);
        if (mb_strlen($pw) < $min) return "Use at least $min characters.";
        if (strlen($pw) > 200) return 'That password is too long.';
        if ($email !== '' && strcasecmp($pw, $email) === 0) return 'The password can’t be your email address.';
        return null;
    }
    public static function hash(string $pw): string { return password_hash($pw, PASSWORD_DEFAULT); }

    public static function login(string $email, string $password): array
    {
        $email = self::normEmail($email);
        $ip = Http::ip();
        if (Throttle::tooMany('login-ip:' . $ip, 30, 900) || ($email !== '' && Throttle::tooMany('login-email:' . $email, 8, 900)))
            return ['ok' => false, 'kind' => 'rate', 'message' => 'Too many sign-in attempts. Wait 15 minutes and try again.'];
        $u = $email !== '' ? Db::one('SELECT id, email, name, role, active, password_hash FROM users WHERE email = ?', [$email]) : null;
        // unknown email: hash anyway, so the answer takes the same time and doesn't reveal which emails have accounts
        $ok = $u ? password_verify($password, $u['password_hash']) : (password_hash($password, PASSWORD_DEFAULT) && false);
        if (!$u || !$ok || !(int)$u['active']) {
            Throttle::hit('login-ip:' . $ip); if ($email !== '') Throttle::hit('login-email:' . $email);
            Audit::log($u ? (int)$u['id'] : null, 'login-failed', $email);
            return ['ok' => false, 'kind' => 'auth', 'message' => $u && $ok && !(int)$u['active'] ? 'This account is deactivated. Ask the administrator.' : 'Email or password is incorrect.'];
        }
        if (password_needs_rehash($u['password_hash'], PASSWORD_DEFAULT)) Db::q('UPDATE users SET password_hash = ? WHERE id = ?', [self::hash($password), $u['id']]);
        Throttle::clear('login-email:' . $email);
        self::startSession(['id' => (int)$u['id']]);
        Audit::log((int)$u['id'], 'login', '');
        return ['ok' => true];
    }

    public static function normEmail(string $e): string { return mb_strtolower(trim($e)); }
    public static function validEmail(string $e): bool { return strlen($e) <= 190 && filter_var($e, FILTER_VALIDATE_EMAIL) !== false; }
}
