<?php
declare(strict_types=1);
namespace Flowlace;

/* Simple rate limits in the database (no extra services): attempts per bucket within a time window. */
final class Throttle
{
    public static function tooMany(string $bucket, int $max, int $windowSec): bool
    {
        $n = (int)Db::val('SELECT COUNT(*) FROM throttle WHERE bucket = ? AND at > ?', [self::key($bucket), gmdate('Y-m-d H:i:s', time() - $windowSec)]);
        return $n >= $max;
    }
    public static function hit(string $bucket): void
    {
        Db::q('INSERT INTO throttle (bucket, at) VALUES (?, ?)', [self::key($bucket), now_utc()]);
        if (random_int(1, 50) === 1) Db::q('DELETE FROM throttle WHERE at < ?', [gmdate('Y-m-d H:i:s', time() - 86400)]);
    }
    public static function clear(string $bucket): void { Db::q('DELETE FROM throttle WHERE bucket = ?', [self::key($bucket)]); }
    private static function key(string $b): string { return substr(hash('sha256', $b), 0, 40); }
}
