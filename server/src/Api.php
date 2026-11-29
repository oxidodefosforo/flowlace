<?php
declare(strict_types=1);
namespace Flowlace;

/* JSON API. One entry point: public_html/api/index.php?r=<route>. Every route checks session, role and project access. */
final class Api
{
    public static function handle(): void
    {
        Http::headers();
        $r = (string)($_GET['r'] ?? '');
        try {
            if ($r !== 'health' && $r !== 'install' && Migrator::current() < Migrator::latest())
                Http::fail('maintenance', 'The database needs to be updated. The administrator must run: php bin/migrate.php', 503);
            self::route($r);
            Http::fail('invalid', 'Unknown request.', 404);
        } catch (HttpExit $e) {
            return;
        } catch (\DomainException $e) {
            try { Http::send(['ok' => false, 'kind' => 'invalid', 'message' => $e->getMessage()], 400); } catch (HttpExit $x) { return; }
        } catch (\Throwable $e) {
            log_error($r . ': ' . get_class($e) . ': ' . $e->getMessage() . ' @ ' . $e->getFile() . ':' . $e->getLine());
            http_response_code(500);
            echo json_encode(['ok' => false, 'kind' => 'error', 'message' => cfg('app.env') === 'development' ? $e->getMessage() : 'Server error. Nothing was changed. Try again; if it keeps happening, contact the administrator.']);
        }
    }

    private static function get(): void { if (Http::method() !== 'GET') Http::fail('invalid', 'Use GET.', 405); }

    private static function route(string $r): void
    {
        switch ($r) {
            case 'health': self::get(); Http::send(['ok' => true, 'app' => 'flowlace-web', 'version' => APP_VERSION, 'db' => Migrator::current(), 'dbLatest' => Migrator::latest()]);

            /* ---- session ---- */
            case 'me': self::get(); Http::send(Account::me(Http::requireUser()));
            case 'login':
                Http::requireWrite();
                $res = Auth::login(Http::str('email', 300), Http::str('password', 300));
                if (!$res['ok']) Http::send($res, $res['kind'] === 'rate' ? 429 : 401);
                Http::send(Account::me(Auth::user()));
            case 'logout': Http::requireWrite(); Http::requireUser(); Auth::endSession(); Http::send(['ok' => true]);
            case 'me/password': Http::requireWrite(); Http::send(Account::changePassword(Http::requireUser()));
            case 'me/profile': Http::requireWrite(); Http::send(Account::profile(Http::requireUser()));

            /* ---- invitations and recovery (no session) ---- */
            case 'invite/check': self::get(); Http::send(Account::inviteCheck());
            case 'invite/accept': Http::requireWrite(); Http::send(Account::inviteAccept());
            case 'password/forgot': Http::requireWrite(); Http::send(Account::forgot());
            case 'password/check': self::get(); Http::send(Account::resetCheck());
            case 'password/reset': Http::requireWrite(); Http::send(Account::reset());

            /* ---- workspace data ---- */
            case 'snapshot': self::get(); Http::sendRaw(Store::snapshotJson(Http::requireUser()));
            case 'changes': self::get(); Http::sendRaw(Store::changesJson(Http::requireUser(), max(0, (int)($_GET['since'] ?? 0))));
            case 'commit': {
                Http::requireWrite(); $u = Http::requireUser();
                $res = Store::commit(Http::body(), $u);
                Http::send($res, $res['ok'] ? 200 : ($res['kind'] === 'forbidden' ? 403 : ($res['kind'] === 'conflict' ? 409 : 400)));
            }
            case 'me/state':
                $u = Http::requireUser();
                if (Http::method() === 'GET') Http::send(Store::getUserState($u['id']));
                Http::requireWrite(); Http::send(Store::setUserState($u['id'], Http::body()->data ?? null));
            case 'activity': self::get(); Http::send(['ok' => true, 'activity' => Store::activity(Http::requireUser(), (int)($_GET['limit'] ?? 30))]);
            case 'export': {
                self::get(); $u = Http::requireUser();
                header('Content-Disposition: attachment; filename="flowlace-export-' . gmdate('Y-m-d') . '.json"');
                Http::sendRaw(Store::snapshotJson($u));            // same filter as the screen: only what this user may see
            }

            /* ---- Master only ---- */
            case 'admin/overview': self::get(); Http::requireMaster(); Http::send(Admin::overview());
            case 'admin/invite': Http::requireWrite(); Http::send(Admin::invite(Http::requireMaster()));
            case 'admin/invite/resend': Http::requireWrite(); Http::send(Admin::resend(Http::requireMaster()));
            case 'admin/invite/revoke': Http::requireWrite(); Http::send(Admin::revoke(Http::requireMaster()));
            case 'admin/user/access': Http::requireWrite(); Http::send(Admin::setUserAccess(Http::requireMaster()));
            case 'admin/user/active': Http::requireWrite(); Http::send(Admin::setActive(Http::requireMaster()));
            case 'admin/project/access': Http::requireWrite(); Http::send(Admin::setProjectAccess(Http::requireMaster()));
            case 'admin/mail-test': Http::requireWrite(); Http::send(Admin::mailTest(Http::requireMaster()));
            case 'admin/rename': Http::requireWrite(); Http::send(Admin::rename(Http::requireMaster()));
            case 'admin/audit': {
                self::get(); Http::requireMaster();
                $rows = Db::all('SELECT a.at, a.action, a.detail, a.ip, u.email FROM audit_log a LEFT JOIN users u ON u.id = a.user_id ORDER BY a.id DESC LIMIT 100');
                Http::send(['ok' => true, 'log' => array_map(fn($x) => ['at' => iso($x['at']), 'action' => $x['action'], 'detail' => $x['detail'], 'ip' => $x['ip'], 'email' => $x['email']], $rows)]);
            }

            /* ---- first installation from the browser (only if enabled in config.php and no Master exists yet) ---- */
            case 'install': Http::requireWrite(); Http::send(Install::web());
        }
    }
}
