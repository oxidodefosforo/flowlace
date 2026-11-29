<?php
declare(strict_types=1);
/* Shared start-up for command-line tools. Refuses to run from a web server. */
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require __DIR__ . '/../src/bootstrap.php';

function arg(string $name, ?string $default = null): ?string
{
    global $argv;
    foreach ($argv as $a) {
        if ($a === "--$name") return '1';
        if (strpos($a, "--$name=") === 0) return substr($a, strlen($name) + 3);
    }
    return $default;
}
function ask(string $q, bool $hidden = false): string
{
    fwrite(STDOUT, $q);
    if ($hidden && DIRECTORY_SEPARATOR === '/' && stream_isatty(STDIN)) { shell_exec('stty -echo'); $v = trim((string)fgets(STDIN)); shell_exec('stty echo'); fwrite(STDOUT, "\n"); return $v; }
    return trim((string)fgets(STDIN));
}
function out(string $s): void { fwrite(STDOUT, $s . "\n"); }
function fail(string $s): void { fwrite(STDERR, "Error: $s\n"); exit(1); }
