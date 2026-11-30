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
        } catch (NoCompany $e) {
            try { Http::send(['ok' => false, 'kind' => 'no-company', 'message' => 'Choose a company first.'], 409); } catch (HttpExit $x) { return; }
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
                Ctx::forget();
                Http::send(Account::me(Ctx::current()));
            case 'logout': Http::requireWrite(); Http::requireUser(); Auth::endSession(); Http::send(['ok' => true]);
            case 'me/password': Http::requireWrite(); Http::send(Account::changePassword(Http::requireUser()));
            case 'me/profile': Http::requireWrite(); Http::send(Account::profile(Http::requireUser()));
            case 'me/company': Http::requireWrite(); Http::send(Account::switchCompany(Http::requireUser()));

            /* ---- invitations, company links and recovery (no session needed) ---- */
            case 'invite/check': self::get(); Http::send(Account::inviteCheck());
            case 'invite/accept': Http::requireWrite(); Http::send(Account::inviteAccept());
            case 'code/check': self::get(); Http::send(Account::codeCheck());
            case 'code/redeem': {
                Http::requireWrite();
                if (Auth::user()) Http::requireUser();                     // signed in: CSRF of that session
                Http::send(Account::codeRedeem());
            }
            case 'password/forgot': Http::requireWrite(); Http::send(Account::forgot());
            case 'password/check': self::get(); Http::send(Account::resetCheck());
            case 'password/reset': Http::requireWrite(); Http::send(Account::reset());

            /* ---- workspace data of the current company ---- */
            case 'snapshot': self::get(); Http::sendRaw(Store::snapshotJson(Http::requireCompany()));
            case 'changes': self::get(); Http::sendRaw(Store::changesJson(Http::requireCompany(), max(0, (int)($_GET['since'] ?? 0))));
            case 'commit': {
                Http::requireWrite(); $c = Http::requireCompany();
                $res = Store::commit(Http::body(), $c);
                Http::send($res, $res['ok'] ? 200 : ($res['kind'] === 'forbidden' ? 403 : ($res['kind'] === 'conflict' ? 409 : 400)));
            }
            case 'me/state':
                $c = Http::requireCompany();
                if (Http::method() === 'GET') Http::send(Store::getUserState($c));
                Http::requireWrite(); Http::send(Store::setUserState($c, Http::body()->data ?? null));
            case 'activity': self::get(); Http::send(['ok' => true, 'activity' => Store::activity(Http::requireCompany(), (int)($_GET['limit'] ?? 30))]);
            case 'export': {
                self::get(); $c = Http::requireCompany();
                if (!$c->has('data.export')) Http::fail('forbidden', 'Your role doesn’t allow this: ' . Perm::label('data.export') . '.', 403);
                header('Content-Disposition: attachment; filename="flowlace-export-' . gmdate('Y-m-d') . '.json"');
                Http::sendRaw(Store::snapshotJson($c));            // same filter as the screen: only what this user may see
            }

            /* ---- company administration (permissions of the role in the current company) ---- */
            case 'company/overview': self::get(); Http::send(Company::overview(Http::requireCompany()));
            case 'company/invite': Http::requireWrite(); Http::send(Company::invite(Http::requireCompany()));
            case 'company/invite/resend': Http::requireWrite(); Http::send(Company::resend(Http::requireCompany()));
            case 'company/invite/revoke': Http::requireWrite(); Http::send(Company::revoke(Http::requireCompany()));
            case 'company/member/role': Http::requireWrite(); Http::send(Company::setRole(Http::requireCompany()));
            case 'company/member/status': Http::requireWrite(); Http::send(Company::setStatus(Http::requireCompany()));
            case 'company/member/access': Http::requireWrite(); Http::send(Company::setMemberAccess(Http::requireCompany()));
            case 'company/member/person': Http::requireWrite(); Http::send(Company::linkPerson(Http::requireCompany()));
            case 'company/project/access': Http::requireWrite(); Http::send(Company::setProjectAccess(Http::requireCompany()));
            case 'company/rename': Http::requireWrite(); Http::send(Company::rename(Http::requireCompany()));
            case 'company/audit': self::get(); Http::send(Company::audit(Http::requireCompany()));
            case 'company/mail-test': Http::requireWrite(); Http::send(Company::mailTest(Http::requireCompany()));
            case 'company/roles': self::get(); Http::send(Company::roles(Http::requireCompany()));
            case 'company/roles/save': Http::requireWrite(); Http::send(Company::roleSave(Http::requireCompany()));
            case 'company/roles/delete': Http::requireWrite(); Http::send(Company::roleDelete(Http::requireCompany()));
            case 'company/roles/reset': Http::requireWrite(); Http::send(Company::roleReset(Http::requireCompany()));

            /* ---- platform administration (Platform Owner only) ---- */
            case 'platform/overview': self::get(); Http::send(Platform::overview(Http::requirePlatform()));
            case 'platform/company/status': Http::requireWrite(); Http::send(Platform::setCompanyStatus(Http::requirePlatform()));
            case 'platform/codes/create': Http::requireWrite(); Http::send(Platform::createCode(Http::requirePlatform()));
            case 'platform/codes/revoke': Http::requireWrite(); Http::send(Platform::revokeCode(Http::requirePlatform()));
            case 'platform/templates/roles': Http::requireWrite(); Http::send(Platform::saveRoleTemplates(Http::requirePlatform()));
            case 'platform/templates/config': { Http::requireWrite(); $c = Http::requirePlatform(); if (!$c->hasCompany()) Http::fail('no-company', 'Open a company first.', 409); Http::send(Platform::saveConfigTemplate($c)); }
            case 'platform/templates/config/clear': Http::requireWrite(); Http::send(Platform::clearConfigTemplate(Http::requirePlatform()));
            case 'platform/account/active': Http::requireWrite(); Http::send(Platform::setAccountActive(Http::requirePlatform()));

            /* ---- old routes (before companies): kept so an old page gets a clear answer, never a bypass ---- */
            case 'admin/overview': case 'admin/invite': case 'admin/invite/resend': case 'admin/invite/revoke': case 'admin/user/access':
            case 'admin/user/active': case 'admin/project/access': case 'admin/mail-test': case 'admin/rename': case 'admin/audit':
                Http::requireUser(); Http::fail('gone', 'Flowlace was updated. Reload the page.', 410);

            /* ---- first installation from the browser (only if enabled in config.php and no Master exists yet) ---- */
            case 'install': Http::requireWrite(); Http::send(Install::web());
        }
    }
}
