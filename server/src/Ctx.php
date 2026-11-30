<?php
declare(strict_types=1);
namespace Flowlace;

/* The context of one request: who (account), in which company (from the SESSION, chosen through me/company after a
   membership check — never from the request body or URL), with which role and permissions, and which projects.
   Everything is read from the database on every request, so a changed role, permission, access list, deactivated
   membership or suspended company takes effect immediately, also in sessions that are already open. */
final class Ctx
{
    private array $u;
    private ?array $company = null;
    private ?array $member = null;        // membership + role row
    private ?array $projectIds = null;
    private bool $projectsLoaded = false;
    private static ?Ctx $current = null;

    private function __construct(array $u) { $this->u = $u; }

    public static function current(): ?Ctx
    {
        if (self::$current) return self::$current;
        $u = Auth::user();
        if (!$u) return null;
        $c = new Ctx($u);
        $c->resolve();
        return self::$current = $c;
    }
    public static function forget(): void { self::$current = null; }
    /* Context for a given user and company (command line tools, tests). */
    public static function for(int $userId, int $companyId): Ctx
    {
        $u = Db::one('SELECT id, email, name, role FROM users WHERE id = ?', [$userId]);
        $c = new Ctx(['id' => (int)$u['id'], 'email' => $u['email'], 'name' => $u['name'], 'role' => $u['role'], 'company_id' => $companyId]);
        $c->load($companyId);
        return $c;
    }

    private function resolve(): void
    {
        $want = $this->u['company_id'] ?? null;
        if ($want && $this->load((int)$want)) return;
        // no (valid) company in the session: the last one used, else the first active membership
        $cands = [];
        $last = Db::val('SELECT last_company_id FROM users WHERE id = ?', [$this->u['id']]);
        if ($last) $cands[] = (int)$last;
        foreach (Db::all("SELECT m.company_id FROM memberships m JOIN companies c ON c.id = m.company_id WHERE m.user_id = ? AND m.status = 'active' AND c.status = 'active' ORDER BY m.created_at", [$this->u['id']]) as $r) $cands[] = (int)$r['company_id'];
        if ($this->isPlatform()) $cands[] = (int)Db::val('SELECT MIN(id) FROM companies');
        foreach (array_unique($cands) as $cid) {
            if ($cid && $this->load($cid)) { Auth::setSessionCompany($cid); return; }
        }
        $this->company = null; $this->member = null;
    }

    /** Loads company + membership; false when the user may not work in it now. */
    private function load(int $cid): bool
    {
        $co = Db::one('SELECT id, name, status, seq, epoch, data_version FROM companies WHERE id = ?', [$cid]);
        if (!$co) return false;
        $m = Db::one("SELECT m.role_id, m.status, r.name AS role_name, r.preset_key, r.perms, r.is_protected
                      FROM memberships m JOIN company_roles r ON r.id = m.role_id AND r.company_id = m.company_id
                      WHERE m.user_id = ? AND m.company_id = ?", [$this->u['id'], $cid]);
        if ($this->isPlatform()) { $this->company = $co; $this->member = $m && $m['status'] === 'active' ? $m : null; return true; }
        if ($co['status'] !== 'active' || !$m || $m['status'] !== 'active') return false;
        $this->company = $co; $this->member = $m;
        $this->projectsLoaded = false;
        return true;
    }

    public function user(): array { return $this->u; }
    public function userId(): int { return (int)$this->u['id']; }
    public function isPlatform(): bool { return ($this->u['role'] ?? '') === 'master'; }
    public function hasCompany(): bool { return $this->company !== null; }
    public function company(): ?array { return $this->company; }
    public function companyId(): int
    {
        if (!$this->company) throw new NoCompany();
        return (int)$this->company['id'];
    }
    /** Owner of the current company (or the Platform Owner, who has full control everywhere). */
    public function isOwner(): bool { return $this->isPlatform() || ($this->member && (int)$this->member['is_protected'] === 1); }
    public function roleName(): ?string { return $this->member ? $this->member['role_name'] : null; }
    public function roleId(): ?int { return $this->member ? (int)$this->member['role_id'] : null; }
    /** Operating as Platform Owner in a company where the account is not an owner member. */
    public function viaPlatform(): bool { return $this->isPlatform() && !($this->member && (int)$this->member['is_protected'] === 1); }

    public function perms(): array
    {
        if ($this->isOwner()) return Roles::allKeys();
        return $this->member ? Roles::permsOf(['is_protected' => 0, 'perms' => $this->member['perms']]) : [];
    }
    public function has(string $perm): bool { return $this->isOwner() || in_array($perm, $this->perms(), true); }

    /** @return string[]|null  null = every project of the company */
    public function projectIds(): ?array
    {
        if ($this->isOwner()) return null;
        if (!$this->projectsLoaded) {
            $this->projectIds = array_map('strval', Db::q('SELECT project_id FROM project_access WHERE company_id = ? AND user_id = ?', [$this->companyId(), $this->userId()])->fetchAll(\PDO::FETCH_COLUMN));
            $this->projectsLoaded = true;
        }
        return $this->projectIds;
    }
    public function canSeeProject(?string $pid): bool
    {
        if ($pid === null) return true;
        $ids = $this->projectIds();
        return $ids === null || in_array($pid, $ids, true);
    }
    public function grantedProject(string $pid): void { if ($this->projectIds() !== null && !in_array($pid, $this->projectIds, true)) $this->projectIds[] = $pid; }
}

final class NoCompany extends \RuntimeException {}
