<?php
declare(strict_types=1);
namespace Flowlace;

/* Outgoing email.
   transport = 'smtp'   → sends through the SMTP server in config.php (e.g. Hostinger: smtp.hostinger.com, 465, ssl)
   transport = 'outbox' → development: nothing is sent; each message is written to storage/outbox/*.eml so invitation and
                          reset links can be tested without emailing real people.
   send() returns ['ok'=>bool, 'mode'=>'smtp'|'outbox', 'error'=>?string]. Callers never report "sent" unless ok. */
final class Mailer
{
    public static function mode(): string { return cfg('mail.transport', 'outbox') === 'smtp' ? 'smtp' : 'outbox'; }

    public static function send(string $to, string $subject, string $text, string $html = ''): array
    {
        $from = (string)cfg('mail.from_email', '');
        $fromName = (string)cfg('mail.from_name', 'Flowlace');
        if (!Auth::validEmail($to)) return ['ok' => false, 'mode' => self::mode(), 'error' => 'Invalid recipient address.'];
        $msg = self::build($from, $fromName, $to, $subject, $text, $html);
        if (self::mode() === 'outbox') {
            $f = storage_dir('outbox') . '/' . gmdate('Ymd-His') . sprintf('-%06d-', (int)fmod(microtime(true) * 1e6, 1e6)) . bin2hex(random_bytes(3)) . '.eml';
            $ok = @file_put_contents($f, $msg) !== false;
            return ['ok' => $ok, 'mode' => 'outbox', 'error' => $ok ? null : 'The development outbox folder is not writable.', 'file' => $ok ? basename($f) : null];
        }
        try { self::smtp($from, $to, $msg); return ['ok' => true, 'mode' => 'smtp', 'error' => null]; }
        catch (\Throwable $e) { log_error('mail to ' . $to . ': ' . $e->getMessage()); return ['ok' => false, 'mode' => 'smtp', 'error' => $e->getMessage()]; }
    }

    private static function hdr(string $s): string { return preg_match('/[^\x20-\x7e]/', $s) ? '=?UTF-8?B?' . base64_encode($s) . '?=' : $s; }

    private static function build(string $from, string $fromName, string $to, string $subject, string $text, string $html): string
    {
        $b = 'b' . bin2hex(random_bytes(8));
        $host = parse_url((string)cfg('app.base_url', 'http://localhost'), PHP_URL_HOST) ?: 'localhost';
        $h = [
            'Date: ' . gmdate('D, d M Y H:i:s') . ' +0000',
            'From: ' . self::hdr(str_replace(['"', "\r", "\n"], '', $fromName)) . ' <' . $from . '>',
            'To: <' . $to . '>',
            'Subject: ' . self::hdr(str_replace(["\r", "\n"], ' ', $subject)),
            'Message-ID: <' . bin2hex(random_bytes(12)) . '@' . $host . '>',
            'MIME-Version: 1.0',
            'Auto-Submitted: auto-generated',
        ];
        if ($html === '') {
            $h[] = 'Content-Type: text/plain; charset=UTF-8'; $h[] = 'Content-Transfer-Encoding: base64';
            return implode("\r\n", $h) . "\r\n\r\n" . chunk_split(base64_encode($text));
        }
        $h[] = 'Content-Type: multipart/alternative; boundary="' . $b . '"';
        return implode("\r\n", $h) . "\r\n\r\n"
            . "--$b\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($text))
            . "--$b\r\nContent-Type: text/html; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($html))
            . "--$b--\r\n";
    }

    /* Minimal SMTP client: implicit TLS (465, secure=ssl) or STARTTLS (587, secure=tls), AUTH LOGIN/PLAIN. */
    private static function smtp(string $from, string $to, string $msg): void
    {
        $host = (string)cfg('mail.host'); $port = (int)cfg('mail.port', 465); $secure = (string)cfg('mail.secure', 'ssl');
        if ($host === '') throw new \RuntimeException('SMTP is not configured (mail.host).');
        $ctx = stream_context_create(['ssl' => ['verify_peer' => true, 'verify_peer_name' => true, 'SNI_enabled' => true]]);
        $s = @stream_socket_client(($secure === 'ssl' ? 'ssl://' : 'tcp://') . $host . ':' . $port, $en, $es, 20, STREAM_CLIENT_CONNECT, $ctx);
        if (!$s) throw new \RuntimeException("Could not connect to $host:$port ($es).");
        stream_set_timeout($s, 30);
        $read = function () use ($s): array {
            $lines = '';
            while (($l = fgets($s, 2048)) !== false) { $lines .= $l; if (strlen($l) < 4 || $l[3] === ' ') break; }
            return [(int)substr($lines, 0, 3), trim($lines)];
        };
        $cmd = function (string $c, array $expect) use ($s, $read): string {
            if ($c !== '') fwrite($s, $c . "\r\n");
            [$code, $txt] = $read();
            if (!in_array($code, $expect, true)) throw new \RuntimeException('SMTP error after ' . (preg_match('/^(AUTH|[A-Za-z0-9+\/=]{8,}$)/', $c) ? 'authentication' : strtok($c, ' ')) . ': ' . $txt);
            return $txt;
        };
        $ehloName = parse_url((string)cfg('app.base_url', 'http://localhost'), PHP_URL_HOST) ?: 'localhost';
        $cmd('', [220]);
        $ext = $cmd("EHLO $ehloName", [250]);
        if ($secure === 'tls') {
            $cmd('STARTTLS', [220]);
            if (!stream_socket_enable_crypto($s, true, STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT | STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT)) throw new \RuntimeException('STARTTLS failed.');
            $ext = $cmd("EHLO $ehloName", [250]);
        }
        $user = (string)cfg('mail.username', ''); $pass = (string)cfg('mail.password', '');
        if ($user !== '') {
            if (stripos($ext, 'AUTH') !== false && stripos($ext, 'LOGIN') !== false) {
                $cmd('AUTH LOGIN', [334]); $cmd(base64_encode($user), [334]); $cmd(base64_encode($pass), [235]);
            } else $cmd('AUTH PLAIN ' . base64_encode("\0$user\0$pass"), [235]);
        }
        $cmd("MAIL FROM:<$from>", [250]);
        $cmd("RCPT TO:<$to>", [250, 251]);
        $cmd('DATA', [354]);
        $body = preg_replace('/^\./m', '..', str_replace(["\r\n", "\r"], "\n", $msg));
        $cmd(str_replace("\n", "\r\n", $body) . "\r\n.", [250]);
        try { $cmd('QUIT', [221]); } catch (\Throwable $e) { /* already delivered */ }
        fclose($s);
    }

    /* Plain + HTML email with one button. */
    public static function linkEmail(string $to, string $subject, string $intro, string $button, string $url, string $outro): array
    {
        $e = fn($s) => htmlspecialchars($s, ENT_QUOTES, 'UTF-8');
        $text = "$intro\n\n$button:\n$url\n\n$outro\n";
        $html = '<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;color:#222;max-width:560px">'
            . '<p>' . nl2br($e($intro)) . '</p><p><a href="' . $e($url) . '" style="display:inline-block;background:#2f5bea;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">' . $e($button) . '</a></p>'
            . '<p style="font-size:12px;color:#666">If the button does not work, copy this address into your browser:<br>' . $e($url) . '</p>'
            . '<p style="font-size:13px;color:#555">' . nl2br($e($outro)) . '</p></div>';
        return self::send($to, $subject, $text, $html);
    }
}
