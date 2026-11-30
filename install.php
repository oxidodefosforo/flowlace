<?php
/* Flowlace Web — installer/updater for shared hosting without SSH.
   Two ways to use it:
   A) package mode: __ZIP__/__CFG__/__PUBLIC__/__PRIVATE__ placeholders replaced, run once next to the uploaded zip;
   B) directory mode (the "web-dist" branch, cloned with git):  php install.php <public_dir> <private_dir>
      — the package is the folder this file is in (public_html/ + flowlace_private/); config.php must already exist;
   C) site mode:  php install.php <site> [<key>]  — reads sites/<site>.json (target folders, not secret). On the first
      install config.php is decrypted from sites/<site>.config.enc with <key> (AES-256-GCM; the key never goes in git).
      Short enough for a temporary hPanel cron job (255 characters) when there is no SSH.
   Upload next to it (same folder, inside public_html): the package zip and, for a first install only, a config file.
   Run it ONCE from the command line, e.g. a temporary hPanel cron job:  php /path/to/this-file.php
   It: extracts the package; copies the public files into PUBLIC_DIR and the private code into PRIVATE_DIR (outside
   public_html); puts the config in place only if none exists (never overwrites config.php or storage/); points the API
   to the private folder; applies pending database migrations (after a backup if there is data); then deletes the zip,
   the temporary config and itself. Re-running it later with a newer zip updates the code without touching data. */
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }

$site = isset($argv[1]) && preg_match('/^[a-z0-9_-]+$/', $argv[1]) && is_file(__DIR__ . "/sites/{$argv[1]}.json") ? $argv[1] : null;
$dirMode = $site !== null || isset($argv[2]);
$siteCfg = $site ? json_decode((string)file_get_contents(__DIR__ . "/sites/$site.json"), true) : null;
define('ZIP', $dirMode ? '' : __DIR__ . '/__ZIP__');
define('CFG_TMP', $dirMode ? '' : __DIR__ . '/__CFG__');
define('PUBLIC_DIR', $site ? rtrim($siteCfg['public'], '/') : ($dirMode ? rtrim($argv[1], '/') : '__PUBLIC__'));
define('PRIVATE_DIR', $site ? rtrim($siteCfg['private'], '/') : ($dirMode ? rtrim($argv[2], '/') : '__PRIVATE__'));
function decrypt_config(string $file, string $key): string {
    $raw = base64_decode((string)file_get_contents($file), true);
    if ($raw === false || strlen($raw) < 29) throw new RuntimeException('encrypted config is damaged');
    $out = openssl_decrypt(substr($raw, 28), 'aes-256-gcm', hash('sha256', $key, true), OPENSSL_RAW_DATA, substr($raw, 0, 12), substr($raw, 12, 16));
    if ($out === false) throw new RuntimeException('wrong key for the encrypted config');
    return $out;
}

function say($s) { echo '[' . gmdate('H:i:s') . '] ' . $s . "\n"; }
function rcopy($src, $dst, $skip = []) {
    if (!is_dir($dst)) mkdir($dst, 0755, true);
    foreach (scandir($src) as $f) {
        if ($f === '.' || $f === '..' || in_array($f, $skip, true)) continue;
        $s = "$src/$f"; $d = "$dst/$f";
        if (is_dir($s)) rcopy($s, $d); else { if (!copy($s, $d)) throw new RuntimeException("copy failed: $d"); }
    }
}
function rrm($p) { if (!file_exists($p)) return; if (is_dir($p) && !is_link($p)) { foreach (scandir($p) as $f) if ($f !== '.' && $f !== '..') rrm("$p/$f"); rmdir($p); } else unlink($p); }

say('PHP ' . PHP_VERSION . ' — ' . (extension_loaded('pdo_mysql') ? 'pdo_mysql ok' : 'pdo_mysql MISSING'));
if (!$dirMode && !is_file(ZIP)) { say('Package not found: ' . ZIP . ' (already installed?)'); exit(1); }
$tmp = $dirMode ? __DIR__ : PRIVATE_DIR . '.unpack-' . getmypid();
try {
    if (!$dirMode) {
        $z = new ZipArchive();
        if ($z->open(ZIP) !== true) throw new RuntimeException('cannot open the zip');
        rrm($tmp); mkdir($tmp, 0750, true);
        if (!$z->extractTo($tmp)) throw new RuntimeException('cannot extract the zip');
        $z->close();
    }
    if (!is_dir("$tmp/public_html") || !is_dir("$tmp/flowlace_private/src")) throw new RuntimeException('the zip is not a Flowlace Web package');

    // private code: replace src/bin/migrations, keep config.php and storage/
    if (!is_dir(PRIVATE_DIR)) mkdir(PRIVATE_DIR, 0750, true);
    foreach (['src', 'bin', 'migrations'] as $d) { rrm(PRIVATE_DIR . "/$d"); rcopy("$tmp/flowlace_private/$d", PRIVATE_DIR . "/$d"); }
    foreach (['config.example.php', 'VERSION', '.htaccess'] as $f) copy("$tmp/flowlace_private/$f", PRIVATE_DIR . "/$f");
    if (!is_dir(PRIVATE_DIR . '/storage')) mkdir(PRIVATE_DIR . '/storage', 0750, true);
    copy("$tmp/flowlace_private/storage/.htaccess", PRIVATE_DIR . '/storage/.htaccess');
    if (is_file(PRIVATE_DIR . '/config.php')) { say('config.php already exists: kept as it is'); if (CFG_TMP && is_file(CFG_TMP)) unlink(CFG_TMP); }
    elseif ($site && isset($argv[2]) && is_file(__DIR__ . "/sites/$site.config.enc")) {
        file_put_contents(PRIVATE_DIR . '/config.php', decrypt_config(__DIR__ . "/sites/$site.config.enc", $argv[2]));
        chmod(PRIVATE_DIR . '/config.php', 0600); say('config.php decrypted and installed (600)');
    }
    elseif (CFG_TMP && is_file(CFG_TMP)) { rename(CFG_TMP, PRIVATE_DIR . '/config.php'); chmod(PRIVATE_DIR . '/config.php', 0600); say('config.php installed (600)'); }
    else throw new RuntimeException('no config.php: upload one for the first installation');
    say('private code → ' . PRIVATE_DIR);

    // public files
    rcopy("$tmp/public_html", PUBLIC_DIR);
    file_put_contents(PUBLIC_DIR . '/api/private-path.php', "<?php return " . var_export(PRIVATE_DIR, true) . ";\n");
    say('public files → ' . PUBLIC_DIR);

    // database
    require PRIVATE_DIR . '/src/bootstrap.php';
    $cur = Flowlace\Migrator::current();
    if ($cur > 0 && $cur < Flowlace\Migrator::latest()) { $b = Flowlace\Backup::create('before-update'); say('backup: ' . $b['file']); }
    foreach (Flowlace\Migrator::run() as $m) say("migration applied: $m");
    say('database version ' . Flowlace\Migrator::current() . ' (latest ' . Flowlace\Migrator::latest() . ')');
    $hasMaster = (bool)Flowlace\Db::val("SELECT 1 FROM users WHERE role = 'master'");
    say($hasMaster ? 'Master account: exists' : 'Master account: not created yet (open ' . Flowlace\cfg('app.base_url') . '?install)');
    say('Flowlace Web ' . trim((string)@file_get_contents(PRIVATE_DIR . '/VERSION')) . ' installed OK');
} catch (Throwable $e) {
    say('FAILED: ' . $e->getMessage());
    if (!$dirMode) rrm($tmp);
    exit(1);
}
if (!$dirMode) { rrm($tmp); @unlink(ZIP); @unlink(__FILE__); say('package and installer removed'); }
if ($site) {
    foreach ((array)($siteCfg['remove'] ?? []) as $f) if (preg_match('/^[A-Za-z0-9._-]+$/', $f) && is_file(PUBLIC_DIR . "/$f")) { unlink(PUBLIC_DIR . "/$f"); say("removed $f"); }
    if (!empty($siteCfg['cleanup'])) { rrm(__DIR__); say('installer copy removed'); }
}
