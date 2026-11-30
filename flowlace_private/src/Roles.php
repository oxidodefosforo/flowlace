<?php
declare(strict_types=1);
namespace Flowlace;

/* Company roles. Each company owns its own copies; editing a role never touches another company or the platform
   templates used for new companies. The Company Owner role is protected: always every permission, never deleted or
   renamed, and a company always keeps at least one active owner. */
final class Roles
{
    private static ?array $catalog = null;

    public static function catalog(): array
    {
        if (self::$catalog === null) self::$catalog = json_decode((string)file_get_contents(__DIR__ . '/permissions.json'), true);
        return self::$catalog;
    }
    /** @return array<string,array> key => {key,label,group,requires,hint} */
    public static function perms(): array
    {
        static $by = null;
        if ($by === null) { $by = []; foreach (self::catalog()['groups'] as $g) foreach ($g['perms'] as $p) $by[$p['key']] = $p + ['group' => $g['key'], 'requires' => $p['requires'] ?? []]; }
        return $by;
    }
    public static function allKeys(): array { return array_keys(self::perms()); }

    /** Valid keys only, with their requirements added; anything unknown (e.g. a "platform" privilege) is rejected. */
    public static function normalize($perms): array
    {
        if (!is_array($perms)) throw new \DomainException('Permissions must be a list.');
        $all = self::perms(); $out = [];
        foreach ($perms as $k) {
            if (!is_string($k) || !isset($all[$k])) throw new \DomainException('Unknown permission: ' . (is_string($k) ? $k : '?') . '.');
            $out[$k] = 1;
        }
        do { $added = false; foreach (array_keys($out) as $k) foreach ($all[$k]['requires'] as $r) if (!isset($out[$r])) { $out[$r] = 1; $added = true; } } while ($added);
        $keys = array_keys($out); sort($keys); return $keys;
    }

    /** Built-in presets (from permissions.json), with "*" expanded. */
    public static function builtinPresets(): array
    {
        return array_map(fn($p) => ['key' => $p['key'], 'name' => $p['name'], 'description' => $p['description'], 'protected' => !empty($p['protected']),
            'perms' => $p['perms'] === '*' ? self::allKeys() : self::normalize($p['perms'])], self::catalog()['presets']);
    }
    /** Templates for new companies (editable by the Platform Owner); falls back to the built-in presets. */
    public static function templates(?\PDO $pdo = null): array
    {
        $pdo = $pdo ?: Db::pdo();
        $v = $pdo->query("SELECT v FROM platform_settings WHERE k = 'role_templates'")->fetchColumn();
        $t = $v ? json_decode((string)$v, true) : null;
        if (!is_array($t) || !$t) return self::builtinPresets();
        foreach ($t as &$r) { if (!empty($r['protected'])) $r['perms'] = self::allKeys(); else { try { $r['perms'] = self::normalize($r['perms'] ?? []); } catch (\Throwable $e) { $r['perms'] = []; } } }
        return $t;
    }
    public static function createPresets(int $companyId, ?\PDO $pdo = null): void
    {
        $pdo = $pdo ?: Db::pdo();
        $st = $pdo->prepare('INSERT IGNORE INTO company_roles (company_id, preset_key, name, description, perms, is_protected, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
        $now = gmdate('Y-m-d H:i:s');
        $tpl = self::templates($pdo);
        if (!array_filter($tpl, fn($r) => ($r['key'] ?? '') === 'owner')) array_unshift($tpl, self::builtinPresets()[0]);
        foreach ($tpl as $r) $st->execute([$companyId, $r['key'] ?? null, mb_substr((string)$r['name'], 0, 80), mb_substr((string)($r['description'] ?? ''), 0, 500),
            json_encode(($r['key'] ?? '') === 'owner' ? self::allKeys() : $r['perms']), ($r['key'] ?? '') === 'owner' ? 1 : 0, $now, $now]);
    }

    public static function permsOf(array $role): array
    {
        if ((int)$role['is_protected']) return self::allKeys();
        $p = json_decode((string)$role['perms'], true);
        return is_array($p) ? array_values(array_intersect($p, self::allKeys())) : [];
    }

    public static function list(int $companyId): array
    {
        $count = [];
        foreach (Db::all('SELECT role_id, COUNT(*) n FROM memberships WHERE company_id = ? GROUP BY role_id', [$companyId]) as $r) $count[(int)$r['role_id']] = (int)$r['n'];
        $inv = [];
        foreach (Db::all('SELECT role_id, COUNT(*) n FROM invitations WHERE company_id = ? AND used_at IS NULL AND revoked_at IS NULL AND expires_at > ? GROUP BY role_id', [$companyId, now_utc()]) as $r) $inv[(int)$r['role_id']] = (int)$r['n'];
        return array_map(fn($r) => ['id' => (int)$r['id'], 'presetKey' => $r['preset_key'], 'name' => $r['name'], 'description' => $r['description'], 'protected' => (bool)(int)$r['is_protected'],
            'perms' => self::permsOf($r), 'users' => $count[(int)$r['id']] ?? 0, 'pendingInvitations' => $inv[(int)$r['id']] ?? 0, 'updatedAt' => iso($r['updated_at'])],
            Db::all('SELECT * FROM company_roles WHERE company_id = ? ORDER BY is_protected DESC, (preset_key IS NULL), id', [$companyId]));
    }
    public static function get(int $companyId, int $roleId): ?array { return Db::one('SELECT * FROM company_roles WHERE company_id = ? AND id = ?', [$companyId, $roleId]); }
    public static function ownerRoleId(int $companyId): int { return (int)Db::val('SELECT id FROM company_roles WHERE company_id = ? AND is_protected = 1 ORDER BY id LIMIT 1', [$companyId]); }

    /* ---- editing (Ctx must hold roles.manage; checked by the caller) ---- */
    private static function guardGrant(Ctx $c, array $perms): void
    {
        // nobody can hand out permissions they don't hold themselves (owners and the Platform Owner hold all)
        $missing = array_diff($perms, $c->perms());
        if ($missing) throw new \DomainException('You can’t grant permissions you don’t have: ' . implode(', ', array_map(fn($k) => Roles::perms()[$k]['label'], $missing)) . '.');
    }
    private static function cleanName($n): string
    {
        $n = trim(is_string($n) ? $n : '');
        if ($n === '') throw new \DomainException('Enter a role name.');
        if (mb_strlen($n) > 80) throw new \DomainException('The role name is too long.');
        if (preg_match('/platform/i', $n) && preg_match('/owner|admin/i', $n)) throw new \DomainException('That name is reserved.');
        return $n;
    }
    private static function nameFree(int $cid, string $name, int $except = 0): void
    {
        if (Db::val('SELECT id FROM company_roles WHERE company_id = ? AND name = ? AND id <> ?', [$cid, $name, $except])) throw new \DomainException('Another role already has that name.');
    }

    public static function save(Ctx $c, object $b): array
    {
        $cid = $c->companyId();
        $id = (int)($b->id ?? 0);
        $perms = self::normalize($b->perms ?? []);
        $desc = mb_substr(trim(is_string($b->description ?? null) ? $b->description : ''), 0, 500);
        if ($id) {
            $r = self::get($cid, $id);
            if (!$r) throw new \DomainException('That role no longer exists.');
            if ((int)$r['is_protected']) throw new \DomainException('The Company Owner role is protected: it always has every permission.');
            $old = self::permsOf($r);
            self::guardGrant($c, array_diff($perms, $old));
            if (!$c->isOwner() && array_diff($old, $c->perms())) throw new \DomainException('This role has permissions you don’t have, so only an owner can change it.');
            $name = isset($b->name) ? self::cleanName($b->name) : $r['name'];
            self::nameFree($cid, $name, $id);
            Db::q('UPDATE company_roles SET name = ?, description = ?, perms = ?, updated_at = ?, updated_by = ? WHERE id = ? AND company_id = ?', [$name, $desc, json_encode($perms), now_utc(), $c->userId(), $id, $cid]);
            Audit::log($c->userId(), 'role-update', "$name: " . implode(',', $perms), $cid);
            return ['ok' => true, 'id' => $id];
        }
        $name = self::cleanName($b->name ?? '');
        self::guardGrant($c, $perms);
        self::nameFree($cid, $name);
        Db::q('INSERT INTO company_roles (company_id, preset_key, name, description, perms, is_protected, created_at, updated_at, updated_by) VALUES (?, NULL, ?, ?, ?, 0, ?, ?, ?)',
            [$cid, $name, $desc, json_encode($perms), now_utc(), now_utc(), $c->userId()]);
        $nid = Db::lastId();
        Audit::log($c->userId(), 'role-create', "$name: " . implode(',', $perms), $cid);
        return ['ok' => true, 'id' => $nid];
    }

    public static function delete(Ctx $c, int $id): array
    {
        $cid = $c->companyId();
        $r = self::get($cid, $id);
        if (!$r) throw new \DomainException('That role no longer exists.');
        if ((int)$r['is_protected']) throw new \DomainException('The Company Owner role can’t be deleted.');
        if (!$c->isOwner() && array_diff(self::permsOf($r), $c->perms())) throw new \DomainException('This role has permissions you don’t have, so only an owner can delete it.');
        $n = (int)Db::val('SELECT COUNT(*) FROM memberships WHERE company_id = ? AND role_id = ?', [$cid, $id]);
        if ($n) throw new \DomainException("$n member" . ($n > 1 ? 's use' : ' uses') . ' this role. Give them another role first.');
        $i = (int)Db::val('SELECT COUNT(*) FROM invitations WHERE company_id = ? AND role_id = ? AND used_at IS NULL AND revoked_at IS NULL', [$cid, $id]);
        if ($i) throw new \DomainException("$i pending invitation" . ($i > 1 ? 's use' : ' uses') . ' this role. Revoke or resend them with another role first.');
        Db::q('DELETE FROM company_roles WHERE id = ? AND company_id = ?', [$id, $cid]);
        Audit::log($c->userId(), 'role-delete', $r['name'], $cid);
        return ['ok' => true];
    }

    /* Back to the template permissions (the platform default for new companies) of a predefined role. */
    public static function reset(Ctx $c, int $id): array
    {
        $cid = $c->companyId();
        $r = self::get($cid, $id);
        if (!$r) throw new \DomainException('That role no longer exists.');
        if ((int)$r['is_protected']) throw new \DomainException('The Company Owner role always has every permission.');
        if (!$r['preset_key']) throw new \DomainException('Only predefined roles have default permissions.');
        $tpl = null;
        foreach (array_merge(self::templates(), self::builtinPresets()) as $t) if (($t['key'] ?? '') === $r['preset_key']) { $tpl = $t; break; }
        if (!$tpl) throw new \DomainException('There is no default for this role.');
        $b = (object)['id' => $id, 'perms' => $tpl['perms'], 'description' => $tpl['description'] ?? $r['description']];
        return self::save($c, $b);
    }
}
