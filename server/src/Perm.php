<?php
declare(strict_types=1);
namespace Flowlace;

/* What a change needs. Every write operation is classified from the collection, the operation and the fields that
   actually change (rules in permissions.json, also built into the browser), then checked against the permissions of
   the user's role IN THE CURRENT COMPANY and their access to the project(s) involved. Anything not granted is denied. */
final class Perm
{
    /** Requirements of one change: list of any-of lists of permission keys. */
    public static function required(string $coll, string $type, $cur, $next): array
    {
        $rules = Roles::catalog()['rules'][$coll] ?? null;
        if (!$rules) return [['__never__']];
        $one = fn($v) => is_array($v) ? $v : [$v];
        if (isset($rules['all'])) return [$one($rules['all'])];
        if ($type === 'move') return isset($rules['move']) ? [$one($rules['move'])] : [$one($rules['other'])];
        if ($type === 'del') return isset($rules['delete']) ? [$one($rules['delete'])] : [$one($rules['other'])];
        if (!is_object($cur) && isset($rules['create'])) return [$one($rules['create'])];
        $req = [];
        $a = is_object($cur) ? get_object_vars($cur) : [];
        $b = is_object($next) ? get_object_vars($next) : [];
        $neutral = $rules['neutral'] ?? [];
        foreach (array_unique(array_merge(array_map('strval', array_keys($a)), array_map('strval', array_keys($b)))) as $k) {
            if (in_array($k, $neutral, true)) continue;
            $va = array_key_exists($k, $a) ? Canon::encode($a[$k]) : 'null';
            $vb = array_key_exists($k, $b) ? Canon::encode($b[$k]) : 'null';
            if ($va === $vb) continue;
            $p = $one($rules['fields'][$k] ?? $rules['other']);
            $req[implode('|', $p)] = $p;
        }
        return array_values($req);
    }

    public static function label(string $key): string { return Roles::perms()[$key]['label'] ?? $key; }

    /* Checks one write. $cur = current DB row (or null); $curData = its decoded data. null = allowed, else the reason.
       Drops a position change on a project put when the user may not reorder projects. */
    public static function checkWrite(Ctx $c, object $op, ?array $cur, $curData): ?string
    {
        $coll = $op->coll;
        $isProjectRec = $coll === 'projects' || in_array($coll, Schema::PROJECT_CHILDREN, true);
        $alive = $cur && !(int)$cur['deleted'];
        $curData = $alive ? $curData : null;

        // project access: the project the record is in now AND the one it goes to
        if ($isProjectRec) {
            $curPid = $cur && $cur['project_id'] !== null ? (string)$cur['project_id'] : null;
            if ($cur && $curPid !== null && !$c->canSeeProject($curPid)) return 'It belongs to a project you don’t have access to.';
            if ($op->type === 'put') {
                $pid = Schema::projectOf($coll, $op->id, $op->data);
                $creatingProject = $coll === 'projects' && !$alive;
                if (!$creatingProject && ($pid === null || !$c->canSeeProject($pid))) return 'You don’t have access to that project.';
            }
        }
        foreach (self::required($coll, $op->type, $curData, $op->type === 'put' ? $op->data : null) as $any) {
            if (in_array('__never__', $any, true)) return 'That change is not allowed.';
            $ok = false;
            foreach ($any as $p) if ($c->has($p)) { $ok = true; break; }
            if (!$ok) return 'Your role doesn’t allow this: ' . implode(' or ', array_map([self::class, 'label'], $any)) . '.';
        }
        if ($coll === 'projects' && $op->type === 'put' && $alive && property_exists($op, 'pos') && !$c->has('projects.edit')) unset($op->pos);
        return null;
    }

    /* Assignees must be active people of this company; a person linked to an account must also be an active member
       with access to the project. Checked only when the assignee changes. */
    public static function checkAssignee(Ctx $c, string $coll, object $data, $curData): ?string
    {
        $field = $coll === 'tasks' ? 'assignedToId' : ($coll === 'deliverables' ? 'ownerId' : null);
        if (!$field) return null;
        $new = $data->{$field} ?? null;
        $old = is_object($curData) ? ($curData->{$field} ?? null) : null;
        if ($new === null || $new === '' || $new === $old) return null;
        if (!is_string($new)) return 'Invalid assignee.';
        $pe = Db::val("SELECT data FROM records WHERE company_id = ? AND coll = 'people' AND id = ? AND deleted = 0", [$c->companyId(), $new]);
        if (!$pe) return 'That person is not in this company’s people list.';
        $pe = json_decode((string)$pe, true) ?: [];
        if (isset($pe['active']) && $pe['active'] === false) return ($pe['name'] ?? 'That person') . ' is inactive and can’t be assigned.';
        if (!empty($pe['userId'])) {
            $uid = (int)$pe['userId'];
            $m = Db::one("SELECT m.status, r.is_protected FROM memberships m JOIN company_roles r ON r.id = m.role_id JOIN users u ON u.id = m.user_id
                          WHERE m.company_id = ? AND m.user_id = ? AND u.active = 1", [$c->companyId(), $uid]);
            if (!$m || $m['status'] !== 'active') return ($pe['name'] ?? 'That person') . ' is not an active member of this company.';
            $pid = (string)($data->projectId ?? '');
            if (!(int)$m['is_protected'] && !Db::val('SELECT 1 FROM project_access WHERE company_id = ? AND user_id = ? AND project_id = ?', [$c->companyId(), $uid, $pid]))
                return ($pe['name'] ?? 'That person') . ' doesn’t have access to this project.';
        }
        return null;
    }
}
