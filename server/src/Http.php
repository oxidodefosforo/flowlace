<?php
declare(strict_types=1);
namespace Flowlace;

final class HttpExit extends \Exception {}

final class Http
{
    public static function headers(): void
    {
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: no-store');
        header('X-Content-Type-Options: nosniff');
        header('Referrer-Policy: no-referrer');
        header('X-Frame-Options: DENY');
        header("Content-Security-Policy: default-src 'none'; frame-ancestors 'none'");
        if (Auth::isHttps()) header('Strict-Transport-Security: max-age=31536000');
    }

    public static function send(array $data, int $status = 200): void
    {
        http_response_code($status);
        echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE | JSON_PRESERVE_ZERO_FRACTION);
        throw new HttpExit();
    }
    public static function sendRaw(string $json, int $status = 200): void { http_response_code($status); echo $json; throw new HttpExit(); }
    public static function fail(string $kind, string $message, int $status, array $extra = []): void { self::send(['ok' => false, 'kind' => $kind, 'message' => $message] + $extra, $status); }

    public static function method(): string { return strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET'); }

    private static $body = null;
    /* JSON body as objects (stdClass), so {} and [] stay distinct for records. */
    public static function body(): object
    {
        if (self::$body !== null) return self::$body;
        $raw = file_get_contents('php://input');
        if ($raw === '' || $raw === false) return self::$body = new \stdClass();
        $d = json_decode($raw, false, 512, JSON_BIGINT_AS_STRING);
        if (!is_object($d)) self::fail('invalid', 'The request is not valid JSON.', 400);
        return self::$body = $d;
    }
    public static function str(string $k, int $max = 500): string
    {
        $v = self::body()->{$k} ?? '';
        if (!is_string($v)) return '';
        return mb_substr($v, 0, $max);
    }

    public static function ip(): string
    {
        $ip = $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
        if (cfg('security.trust_proxy', false)) {
            $f = $_SERVER['HTTP_X_FORWARDED_FOR'] ?? '';
            if ($f !== '') { $c = trim(explode(',', $f)[0]); if (filter_var($c, FILTER_VALIDATE_IP)) $ip = $c; }
        }
        return substr($ip, 0, 45);
    }

    /* Every state-changing request: POST + JSON + our custom header (blocks cross-site form posts; a cross-origin
       script can't add the header without a CORS preflight, which this API never allows) + same-origin Origin. */
    public static function requireWrite(): void
    {
        if (self::method() !== 'POST') self::fail('invalid', 'Use POST.', 405);
        if (($_SERVER['HTTP_X_FLOWLACE'] ?? '') !== '1') self::fail('forbidden', 'Missing request header.', 403);
        $ct = strtolower($_SERVER['CONTENT_TYPE'] ?? '');
        if (strpos($ct, 'application/json') !== 0) self::fail('invalid', 'Send JSON.', 415);
        $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
        if ($origin !== '' && $origin !== 'null') {
            $host = parse_url($origin, PHP_URL_HOST) . (parse_url($origin, PHP_URL_PORT) ? ':' . parse_url($origin, PHP_URL_PORT) : '');
            if (strcasecmp($host, (string)($_SERVER['HTTP_HOST'] ?? '')) !== 0) self::fail('forbidden', 'Cross-site request refused.', 403);
        }
    }

    /* Signed-in person for a request (context with company, role and permissions); on POST also checks CSRF. */
    public static function requireUser(): Ctx
    {
        $c = Ctx::current();
        if (!$c) self::fail('auth', 'Your session has ended. Sign in again.', 401);
        if (self::method() === 'POST') {
            $t = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
            if (!is_string($t) || !hash_equals((string)Auth::csrf(), $t)) self::fail('csrf', 'The page is out of date. Reload it and try again.', 403);
        }
        return $c;
    }
    /* …working in a company where the membership and the company are active (checked on every request). */
    public static function requireCompany(): Ctx
    {
        $c = self::requireUser();
        if (!$c->hasCompany()) self::fail('no-company', 'You don’t have access to any active company right now. Ask a company administrator for an invitation, or use a company link.', 409);
        return $c;
    }
    public static function requirePlatform(): Ctx
    {
        $c = self::requireUser();
        if (!$c->isPlatform()) self::fail('forbidden', 'Only the Platform Owner can do this.', 403);
        return $c;
    }
}
