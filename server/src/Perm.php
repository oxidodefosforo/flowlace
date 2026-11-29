<?php
declare(strict_types=1);
namespace Flowlace;

/* Who may see and change what. Checked on the server for every read and every write.

   MASTER  — everything.
   MEMBER  — reads: shared company data (people, phases, disciplines, roles, project teams, workflow standard, company
             details…) and ONLY the projects listed in project_access for that user, with their deliverables, tasks,
             project phases and planned hours.
             writes: operational information of authorised projects only:
               • tasks, deliverables, planned hours (assignments): create, change, delete, reorder
               • project phases: change dates/status/notes, add (never remove)
               • the project record itself: only the fields in MEMBER_PROJECT_FIELDS
             Never: create / delete / reorder projects, project structure (name, code, client, team, disciplines,
             archive, workflow scope, workflow diagram layout), company settings, catalogues, people, workflow
             definitions, users, invitations or access lists (those are not records at all, see Admin.php). */
final class Perm
{
    /* Operational fields of a project record a member may change. Everything else is structure. */
    public const MEMBER_PROJECT_FIELDS = ['status', 'pmId', 'description', 'notes', 'links', 'wfRoleMap'];

    public static function isMaster(array $u): bool { return ($u['role'] ?? '') === 'master'; }

    /** @return string[]|null  null = all projects (master) */
    public static function projectIds(array $u): ?array
    {
        if (self::isMaster($u)) return null;
        $k = (int)$u['id'];
        if (!isset(self::$cache[$k])) self::$cache[$k] = array_map('strval', Db::q('SELECT project_id FROM project_access WHERE user_id = ?', [$k])->fetchAll(\PDO::FETCH_COLUMN));
        return self::$cache[$k];
    }
    private static array $cache = [];
    public static function forgetCache(): void { self::$cache = []; }

    public static function canSeeProject(array $u, ?string $pid): bool
    {
        if ($pid === null) return true;           // shared company data
        $ids = self::projectIds($u);
        return $ids === null || in_array($pid, $ids, true);
    }

    /* Checks one write operation of a member. $cur = current DB row (or null), $curData = decoded current data.
       Returns null when allowed, otherwise the reason. May drop a member's position change on a project put. */
    public static function checkWrite(array $u, object $op, ?array $cur, $curData): ?string
    {
        if (self::isMaster($u)) return null;
        $coll = $op->coll;
        $curPid = $cur ? ($cur['project_id'] !== null ? (string)$cur['project_id'] : null) : null;
        $alive = $cur && !(int)$cur['deleted'];

        if (in_array($coll, Schema::PROJECT_CHILDREN, true)) {
            if ($cur && $curPid !== null && !self::canSeeProject($u, $curPid)) return 'It belongs to a project you do not have access to.';
            if ($op->type === 'move') return null;
            if ($op->type === 'del') {
                if ($alive && $coll === 'projectPhases') return 'Only the Master can remove a phase from a project.';
                return null;
            }
            $pid = Schema::projectOf($coll, $op->id, $op->data);
            if ($pid === null || !self::canSeeProject($u, $pid)) return 'You do not have access to that project.';
            return null;
        }

        if ($coll === 'projects') {
            if (!$alive) return 'Only the Master can create projects.';
            if (!self::canSeeProject($u, $op->id)) return 'You do not have access to that project.';
            if ($op->type === 'del') return 'Only the Master can delete projects.';
            if ($op->type === 'move') return 'Only the Master can reorder projects.';
            $bad = self::changedFields($curData, $op->data, self::MEMBER_PROJECT_FIELDS);
            if ($bad) return 'Only the Master can change ' . implode(', ', array_slice($bad, 0, 4)) . ' of a project.';
            unset($op->pos);                       // the order of projects is not theirs to change
            return null;
        }

        return 'Only the Master can change company settings, catalogues, people and workflow definitions.';
    }

    /** Fields that differ between two objects and are not in $allowed. */
    public static function changedFields($a, $b, array $allowed): array
    {
        $a = is_object($a) ? get_object_vars($a) : [];
        $b = is_object($b) ? get_object_vars($b) : [];
        $bad = [];
        foreach (array_unique(array_merge(array_keys($a), array_keys($b))) as $k) {
            $k = (string)$k;
            if (in_array($k, $allowed, true)) continue;
            $va = array_key_exists($k, $a) ? Canon::encode($a[$k]) : 'null';
            $vb = array_key_exists($k, $b) ? Canon::encode($b[$k]) : 'null';
            if ($va !== $vb) $bad[] = $k;
        }
        return $bad;
    }
}
