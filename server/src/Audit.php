<?php
declare(strict_types=1);
namespace Flowlace;

/* Security log: sign-ins, invitations, access changes, deactivations (who, what, when, from where). */
final class Audit
{
    public static function log(?int $userId, string $action, string $detail): void
    {
        try {
            Db::q('INSERT INTO audit_log (at, user_id, action, detail, ip) VALUES (?, ?, ?, ?, ?)', [now_utc(), $userId, mb_substr($action, 0, 64), mb_substr($detail, 0, 1000), Http::ip()]);
        } catch (\Throwable $e) { log_error('audit: ' . $e->getMessage()); }
    }
}
