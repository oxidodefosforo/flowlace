<?php
declare(strict_types=1);
namespace Flowlace;

/* Applies migrations/NNN_*.sql in order, once each, recorded in schema_migrations. Never drops or rewrites data. */
final class Migrator
{
    public static function files(): array
    {
        $out = [];
        foreach (glob(PRIVATE_DIR . '/migrations/*.sql') ?: [] as $f) {
            if (preg_match('/^(\d+)_([a-z0-9_-]+)\.sql$/i', basename($f), $m)) $out[(int)$m[1]] = ['version' => (int)$m[1], 'name' => $m[2], 'file' => $f];
        }
        foreach (glob(PRIVATE_DIR . '/migrations/*.php') ?: [] as $f) {
            if (preg_match('/^(\d+)_([a-z0-9_-]+)\.php$/i', basename($f), $m)) $out[(int)$m[1]] = ['version' => (int)$m[1], 'name' => $m[2], 'file' => $f];
        }
        ksort($out);
        return array_values($out);
    }
    public static function latest(): int { $f = self::files(); return $f ? end($f)['version'] : 0; }

    public static function current(): int
    {
        try { return (int)(Db::val('SELECT MAX(version) FROM schema_migrations') ?? 0); }
        catch (\PDOException $e) { return 0; }
    }

    /** @return string[] names applied */
    public static function run(?int $upTo = null): array
    {
        $pdo = Db::pdo();
        $pdo->exec('CREATE TABLE IF NOT EXISTS schema_migrations (version INT NOT NULL PRIMARY KEY, name VARCHAR(190) NOT NULL, applied_at DATETIME(3) NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
        // one runner at a time
        if ((int)Db::val("SELECT GET_LOCK('flowlace_migrate', 30)") !== 1) throw new \RuntimeException('Another migration is running.');
        $done = [];
        try {
            $have = array_map('intval', Db::q('SELECT version FROM schema_migrations')->fetchAll(\PDO::FETCH_COLUMN));
            foreach (self::files() as $m) {
                if (in_array($m['version'], $have, true)) continue;
                if ($upTo !== null && $m['version'] > $upTo) break;
                if (substr($m['file'], -4) === '.php') { $fn = require $m['file']; $fn($pdo); }          // checks before each step: safe to re-run
                else foreach (self::statements((string)file_get_contents($m['file'])) as $sql) $pdo->exec($sql);   // DDL auto-commits in MySQL
                Db::q('INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)', [$m['version'], $m['name'], now_utc()]);
                $done[] = sprintf('%03d_%s', $m['version'], $m['name']);
            }
        } finally { Db::val("SELECT RELEASE_LOCK('flowlace_migrate')"); }
        return $done;
    }

    /* Splits a .sql file on ";" at line ends, ignoring "--" comment lines. */
    private static function statements(string $sql): array
    {
        $lines = array_filter(preg_split('/\R/', $sql), fn($l) => !preg_match('/^\s*--/', $l));
        $out = [];
        foreach (preg_split('/;\s*(\R|$)/', implode("\n", $lines)) as $s) { $s = trim($s); if ($s !== '') $out[] = $s; }
        return $out;
    }
}
