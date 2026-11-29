<?php
/* Creates the single Master account (or resets its password). Run on the server over SSH:
     php bin/create-master.php --email=juan@example.com --name="Juan"
     php bin/create-master.php --reset-password            (asks for the new password of the existing Master)
   The password is asked without echo (or read from the FLOWLACE_MASTER_PASSWORD environment variable, for scripts).
   It is never written to a file or shown. Only one Master can exist (enforced by a unique index in the database). */
require __DIR__ . '/cli.php';
use Flowlace\{Install, Db, Auth, Migrator, Audit};

if (Migrator::current() < Migrator::latest()) { foreach (Migrator::run() as $m) out("Applied migration $m"); }

$pw = function (): string {
    $p = getenv('FLOWLACE_MASTER_PASSWORD');
    if ($p !== false && $p !== '') return $p;
    $a = ask('Password: ', true); $b = ask('Repeat the password: ', true);
    if ($a !== $b) fail('The passwords are different.');
    return $a;
};

if (arg('reset-password')) {
    $m = Db::one("SELECT id, email FROM users WHERE role = 'master'");
    if (!$m) fail('There is no Master account yet. Run without --reset-password.');
    out("Master: {$m['email']}");
    $p = $pw();
    if ($e = Auth::checkPasswordRules($p, $m['email'])) fail($e);
    Db::q('UPDATE users SET password_hash = ?, active = 1, updated_at = ? WHERE id = ?', [Auth::hash($p), \Flowlace\now_utc(), $m['id']]);
    Auth::revokeAll((int)$m['id']);
    Audit::log((int)$m['id'], 'master-password-reset', 'cli');
    out('Password changed. Every open session of the Master was signed out.');
    exit(0);
}

$email = arg('email') ?? ask('Master email: ');
$name = arg('name') ?? ask('Master name: ');
$r = Install::createMaster($email, $name, $pw());
if (!$r['ok']) fail($r['message']);
out("Master account created for " . Auth::normEmail($email) . ". Sign in at " . \Flowlace\cfg('app.base_url'));
