<?php
declare(strict_types=1);
namespace Flowlace;

/* Consistent backup of the whole database (all tables except sessions and rate-limit counters) into one gzip file
   of JSON lines, and restore from it. Works without mysqldump (shared hosting). */
final class Backup
{
    public const FORMAT = 'flowlace-web-backup';
    public const TABLES = ['meta', 'users', 'companies', 'company_roles', 'memberships', 'company_codes', 'platform_settings', 'project_access', 'invitations', 'password_resets', 'records', 'batches', 'changes', 'user_state', 'audit_log'];

    public static function dir(): string { return storage_dir('backups'); }
    /** The tables of TABLES that exist in this database (an older schema has fewer). */
    public static function existing(): array
    {
        $have = Db::q('SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE()')->fetchAll(\PDO::FETCH_COLUMN);
        return array_values(array_filter(self::TABLES, fn($t) => in_array($t, $have, true)));
    }

    public static function create(string $reason = 'manual'): array
    {
        $file = self::dir() . '/flowlace-' . gmdate('Ymd-His') . '-' . $reason . '.jsonl.gz';
        $tmp = $file . '.partial';
        $gz = gzopen($tmp, 'wb6');
        if (!$gz) throw new \RuntimeException('Cannot write ' . $tmp);
        $pdo = Db::pdo();
        $pdo->exec('SET SESSION TRANSACTION ISOLATION LEVEL REPEATABLE READ');
        $pdo->exec('START TRANSACTION WITH CONSISTENT SNAPSHOT');         // one consistent view while the app keeps running
        $counts = [];
        $tables = self::existing();
        try {
            foreach ($tables as $t) $counts[$t] = (int)Db::val("SELECT COUNT(*) FROM `$t`");
            gzwrite($gz, json_encode(['format' => self::FORMAT, 'app' => APP_VERSION, 'schema' => Migrator::current(), 'takenAt' => gmdate('c'), 'reason' => $reason, 'counts' => $counts]) . "\n");
            foreach ($tables as $t) {
                $st = $pdo->query("SELECT * FROM `$t`", \PDO::FETCH_ASSOC);
                while ($row = $st->fetch()) gzwrite($gz, json_encode(['t' => $t, 'r' => $row], JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE) . "\n");
            }
            $pdo->commit();
        } catch (\Throwable $e) { if ($pdo->inTransaction()) $pdo->rollBack(); gzclose($gz); @unlink($tmp); throw $e; }
        finally { $pdo->exec('SET SESSION TRANSACTION ISOLATION LEVEL READ COMMITTED'); }
        gzclose($gz);
        $check = self::inspect($tmp);
        if (!$check['ok']) { @unlink($tmp); throw new \RuntimeException('The backup could not be verified: ' . $check['message']); }
        rename($tmp, $file);
        Db::q('INSERT INTO meta (k, v) VALUES (?, ?) ON DUPLICATE KEY UPDATE v = VALUES(v)', ['last_backup_at', gmdate('c')]);
        return ['file' => $file, 'size' => filesize($file), 'counts' => $counts];
    }

    /* Reads the whole file: format, every line valid, row counts match the header. Changes nothing. */
    public static function inspect(string $file): array
    {
        if (!is_file($file)) return ['ok' => false, 'message' => 'The file does not exist.'];
        $gz = @gzopen($file, 'rb');
        if (!$gz) return ['ok' => false, 'message' => 'Not a gzip file.'];
        $head = json_decode((string)gzgets($gz, 1 << 20), true);
        if (!is_array($head) || ($head['format'] ?? '') !== self::FORMAT) { gzclose($gz); return ['ok' => false, 'message' => 'This file is not a Flowlace Web backup.']; }
        $n = [];
        while (($l = gzgets($gz, 64 << 20)) !== false) {
            if (trim($l) === '') continue;
            $x = json_decode($l, true);
            if (!is_array($x) || !in_array($x['t'] ?? '', self::TABLES, true) || !is_array($x['r'] ?? null)) { gzclose($gz); return ['ok' => false, 'message' => 'The file is damaged.']; }
            $n[$x['t']] = ($n[$x['t']] ?? 0) + 1;
        }
        gzclose($gz);
        foreach ($head['counts'] as $t => $c) if ((int)($n[$t] ?? 0) !== (int)$c) return ['ok' => false, 'message' => "Table $t is incomplete in the file."];
        if ((int)$head['schema'] > Migrator::latest()) return ['ok' => false, 'message' => 'The backup was made by a newer version of Flowlace Web. Update the application first.'];
        return ['ok' => true, 'head' => $head];
    }

    /* Replaces ALL data with the backup. A backup of the current data is made first. */
    public static function restore(string $file): array
    {
        $c = self::inspect($file);
        if (!$c['ok']) throw new \RuntimeException('This backup can’t be restored: ' . $c['message']);
        $pre = self::create('before-restore');
        $pdo = Db::pdo();
        $schema = (int)$c['head']['schema'];
        if ($schema < Migrator::current()) {
            // a backup of an older version: rebuild the database structure of that version, load the data, then upgrade it
            $pdo->exec('SET FOREIGN_KEY_CHECKS = 0');
            foreach (Db::q('SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE()')->fetchAll(\PDO::FETCH_COLUMN) as $t)
                if (in_array($t, array_merge(self::TABLES, ['sessions', 'throttle', 'schema_migrations']), true)) $pdo->exec("DROP TABLE `$t`");
            $pdo->exec('SET FOREIGN_KEY_CHECKS = 1');
            Migrator::run($schema);
        }
        $pdo->exec('SET FOREIGN_KEY_CHECKS = 0');
        $pdo->beginTransaction();
        try {
            foreach (array_reverse(self::existing()) as $t) $pdo->exec("DELETE FROM `$t`");
            $pdo->exec('DELETE FROM sessions');                         // everyone signs in again
            $gz = gzopen($file, 'rb'); gzgets($gz, 1 << 20);
            $stmts = [];
            while (($l = gzgets($gz, 64 << 20)) !== false) {
                if (trim($l) === '') continue;
                $x = json_decode($l, true); $t = $x['t']; $r = $x['r'];
                $cols = array_keys($r);
                foreach ($cols as $col) if (!preg_match('/^[a-z_]+$/', $col)) throw new \RuntimeException('Invalid column in backup.');
                $key = $t . ':' . implode(',', $cols);
                if (!isset($stmts[$key])) $stmts[$key] = $pdo->prepare("INSERT INTO `$t` (`" . implode('`,`', $cols) . '`) VALUES (' . Db::marks(count($cols)) . ')');
                $stmts[$key]->execute(array_values($r));
            }
            gzclose($gz);
            if (in_array('companies', self::existing(), true)) $pdo->exec('UPDATE companies SET epoch = epoch + 1');   // open browsers reload everything
            else $pdo->exec("UPDATE meta SET v = v + 1 WHERE k = 'epoch'");
            $pdo->commit();
        } catch (\Throwable $e) { if ($pdo->inTransaction()) $pdo->rollBack(); $pdo->exec('SET FOREIGN_KEY_CHECKS = 1'); throw $e; }
        $pdo->exec('SET FOREIGN_KEY_CHECKS = 1');
        Migrator::run();                                               // a backup from an older version is brought up to date
        if ($schema < 2) Db::q('UPDATE companies SET epoch = epoch + 1');
        return ['restored' => $c['head'], 'preRestore' => $pre['file']];
    }
}
