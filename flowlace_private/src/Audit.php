<?php
declare(strict_types=1);
namespace Flowlace;

/* Security log: sign-ins, invitations, access changes, deactivations (who, what, when, from where). */
final class Audit
{
    /* $companyId: the company concerned (null = account or platform event). */
    public static function log(?int $userId, string $action, string $detail, ?int $companyId = null): void
    {
        try {
            Db::q('INSERT INTO audit_log (company_id, at, user_id, action, detail, ip) VALUES (?, ?, ?, ?, ?, ?)', [$companyId, now_utc(), $userId, mb_substr($action, 0, 64), mb_substr($detail, 0, 1000), PHP_SAPI === 'cli' ? 'cli' : Http::ip()]);
        } catch (\Throwable $e) { log_error('audit: ' . $e->getMessage()); }
    }
}
