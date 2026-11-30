<?php
declare(strict_types=1);
namespace Flowlace;

/* Creating the single Master account.
   Preferred: command line (SSH) — php bin/create-master.php
   Alternative for hosts without SSH: set 'install_key' in config.php to a long random value, open
   https://your-site/?install, enter that key + the Master's details, then REMOVE install_key from config.php.
   Both refuse to run when a Master already exists, so nobody can become Master through the web afterwards. */
final class Install
{
    public static function createMaster(string $email, string $name, string $password): array
    {
        $email = Auth::normEmail($email); $name = trim($name);
        if (!Auth::validEmail($email)) return ['ok' => false, 'message' => 'Enter a valid email address.'];
        if ($name === '') return ['ok' => false, 'message' => 'Enter a name.'];
        if ($e = Auth::checkPasswordRules($password, $email)) return ['ok' => false, 'message' => $e];
        if (Migrator::current() < Migrator::latest()) Migrator::run();
        return Db::tx(function () use ($email, $name, $password) {
            if (Db::val("SELECT id FROM users WHERE role = 'master' FOR UPDATE")) return ['ok' => false, 'message' => 'A Master account already exists. Use bin/create-master.php --reset-password to change its password.'];
            if (Db::val('SELECT id FROM users WHERE email = ?', [$email])) return ['ok' => false, 'message' => 'A member already uses that email.'];
            Db::q("INSERT INTO users (email, name, role, master_lock, password_hash, active, auth_version, created_at, updated_at) VALUES (?, ?, 'master', 1, ?, 1, 1, ?, ?)",
                [$email, $name, Auth::hash($password), now_utc(), now_utc()]);
            $uid = Db::lastId();
            // Platform Owner; also Company Owner of the first company when it has no owner yet (a fresh installation)
            $cid = (int)Db::val('SELECT MIN(id) FROM companies');
            if ($cid && !Db::val("SELECT 1 FROM memberships m JOIN company_roles r ON r.id = m.role_id WHERE m.company_id = ? AND r.is_protected = 1", [$cid])) {
                Db::q("INSERT INTO memberships (user_id, company_id, role_id, status, created_at, updated_at) VALUES (?, ?, ?, 'active', ?, ?)", [$uid, $cid, Roles::ownerRoleId($cid), now_utc(), now_utc()]);
                Db::q('UPDATE users SET last_company_id = ? WHERE id = ?', [$cid, $uid]);
            }
            Audit::log($uid, 'master-created', $email);
            return ['ok' => true];
        });
    }

    public static function web(): array
    {
        $key = (string)cfg('security.install_key', '');
        if (strlen($key) < 24) return ['ok' => false, 'kind' => 'forbidden', 'message' => 'Installation from the browser is disabled. Use the command line (php bin/create-master.php) or set a long install_key in config.php.'];
        if (Migrator::current() < Migrator::latest()) Migrator::run();      // creates the tables (idempotent)
        if (Throttle::tooMany('install:' . Http::ip(), 10, 3600)) return ['ok' => false, 'kind' => 'rate', 'message' => 'Too many attempts.'];
        Throttle::hit('install:' . Http::ip());
        if (!hash_equals($key, Http::str('key', 500))) return ['ok' => false, 'kind' => 'forbidden', 'message' => 'The installation key is not correct.'];
        $r = self::createMaster(Http::str('email', 300), Http::str('name', 120), Http::str('password', 300));
        return $r['ok'] ? ['ok' => true, 'message' => 'Master account created. Now remove install_key from config.php.'] : ['ok' => false, 'kind' => 'invalid', 'message' => $r['message']];
    }
}
