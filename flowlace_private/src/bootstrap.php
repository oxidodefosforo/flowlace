<?php
declare(strict_types=1);
/* Flowlace Web — private part (keep this folder OUTSIDE public_html).
   Loaded by public_html/api/index.php and by the command-line tools in bin/. */

namespace Flowlace;

const APP_VERSION = '1.1.0';
const PRIVATE_DIR = __DIR__ . '/..';

if (PHP_VERSION_ID < 80100) { http_response_code(500); exit('Flowlace needs PHP 8.1 or newer.'); }

spl_autoload_register(function (string $cls): void {
    if (strncmp($cls, 'Flowlace\\', 9) !== 0) return;
    $f = __DIR__ . '/' . str_replace('\\', '/', substr($cls, 9)) . '.php';
    if (is_file($f)) require $f;
});

/* Configuration: config.php next to src/ (never in the repository, never in public_html).
   FLOWLACE_CONFIG can point to another file (tests). */
function cfg(?string $path = null, $default = null)
{
    static $c = null;
    if ($c === null) {
        $file = getenv('FLOWLACE_CONFIG') ?: PRIVATE_DIR . '/config.php';
        if (!is_file($file)) throw new \RuntimeException('Missing configuration file (' . basename($file) . '). Copy config.example.php to config.php and fill it in.');
        $c = require $file;
        if (!is_array($c)) throw new \RuntimeException('config.php must return an array.');
    }
    if ($path === null) return $c;
    $v = $c;
    foreach (explode('.', $path) as $k) {
        if (!is_array($v) || !array_key_exists($k, $v)) return $default;
        $v = $v[$k];
    }
    return $v;
}

function storage_dir(string $sub = ''): string
{
    $d = cfg('paths.storage') ?: PRIVATE_DIR . '/storage';
    $d = rtrim($d, '/') . ($sub !== '' ? '/' . $sub : '');
    if (!is_dir($d)) @mkdir($d, 0770, true);
    return $d;
}

function now_utc(): string { return gmdate('Y-m-d H:i:s') . sprintf('.%03d', (int)(microtime(true) * 1000) % 1000); }
function iso(?string $dt): ?string { return $dt ? str_replace(' ', 'T', substr($dt, 0, 23)) . 'Z' : null; }
function random_token(int $bytes = 32): string { return rtrim(strtr(base64_encode(random_bytes($bytes)), '+/', '-_'), '='); }
function token_hash(string $t): string { return hash('sha256', $t); }

function log_error(string $msg): void
{
    @file_put_contents(storage_dir('logs') . '/error-' . gmdate('Y-m') . '.log', '[' . gmdate('c') . '] ' . $msg . "\n", FILE_APPEND | LOCK_EX);
}
