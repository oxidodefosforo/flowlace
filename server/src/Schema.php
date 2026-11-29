<?php
declare(strict_types=1);
namespace Flowlace;

/* Data model — the same rules as frontend/shared/schema.js (copied from Flowlace desktop). */
final class Schema
{
    public const DATA_VERSION = 4;
    public const COLLECTIONS = ['people', 'roles', 'phases', 'services', 'projects', 'deliverables', 'tasks', 'projectPhases', 'projectTeams', 'assignments', 'capacityOverrides'];
    public const SINGLETONS = ['branding', 'company', 'defaults', 'resMeeting', 'workflow', 'workflowDraft'];
    public const SINGLETON_ID = '_';
    public const PROJECT_CHILDREN = ['deliverables', 'tasks', 'projectPhases', 'assignments'];
    public const REQUIRED = [
        'people' => ['name' => 'string'], 'roles' => ['name' => 'string'], 'phases' => ['name' => 'string'], 'services' => ['name' => 'string'],
        'projects' => ['name' => 'string'], 'deliverables' => ['projectId' => 'string'], 'tasks' => ['projectId' => 'string', 'name' => 'string'],
        'projectPhases' => ['projectId' => 'string', 'phaseId' => 'string'], 'projectTeams' => ['name' => 'string'],
        'assignments' => ['projectId' => 'string', 'personId' => 'string'], 'capacityOverrides' => ['personId' => 'string'],
    ];
    public const ID_RE = '/^[A-Za-z0-9_.:-]{1,120}$/';
    public const MAX_RECORD = 2 * 1024 * 1024;
    public const MAX_SINGLETON = 12 * 1024 * 1024;
    public const MAX_OPS = 50000;

    public static function isColl(string $c): bool { return in_array($c, self::COLLECTIONS, true); }
    public static function isSingleton(string $c): bool { return in_array($c, self::SINGLETONS, true); }

    /* Project a record belongs to (for access control); null = shared company data. */
    public static function projectOf(string $coll, string $id, $data): ?string
    {
        if ($coll === 'projects') return $id;
        if (in_array($coll, self::PROJECT_CHILDREN, true) && is_object($data) && isset($data->projectId) && is_string($data->projectId)) return $data->projectId;
        return null;
    }

    public static function checkOp($op): ?string
    {
        if (!is_object($op)) return 'Each operation must be an object.';
        $type = $op->type ?? null; $coll = $op->coll ?? null; $id = $op->id ?? null;
        if (!in_array($type, ['put', 'del', 'move'], true)) return 'Unknown operation type.';
        if (!is_string($coll) || (!self::isColl($coll) && !self::isSingleton($coll))) return 'Unknown collection.';
        if (self::isSingleton($coll) ? $id !== self::SINGLETON_ID : !(is_string($id) && preg_match(self::ID_RE, $id))) return "Invalid id for $coll.";
        if ($type !== 'move' && !(is_int($op->base ?? null) && $op->base >= 0)) return "Missing base version for $coll/$id.";
        $hasPos = property_exists($op, 'pos') && $op->pos !== null;
        if ($type === 'move') {
            if (!self::isColl($coll)) return 'Only list records have a position.';
            if (!is_int($op->pos ?? null) && !is_float($op->pos ?? null)) return "Invalid position for $coll/$id.";
            return null;
        }
        if ($hasPos && !is_int($op->pos) && !is_float($op->pos)) return "Invalid position for $coll/$id.";
        if ($type === 'del') return self::isSingleton($coll) ? 'Singleton records are replaced, not deleted.' : null;
        $d = $op->data ?? null;
        if (self::isSingleton($coll)) {
            if (!($d === null || is_object($d))) return "$coll must be an object.";
        } else {
            if (!is_object($d)) return "$coll/$id: data must be an object.";
            if (($d->id ?? null) !== $id) return "$coll/$id: the id inside the record doesn't match.";
            foreach (self::REQUIRED[$coll] ?? [] as $k => $t) {
                if (!isset($d->{$k}) || gettype($d->{$k}) !== $t) return "$coll/$id: \"$k\" is missing or has the wrong type.";
            }
        }
        return null;
    }

    public static function checkBatch($b): ?string
    {
        if (!is_object($b)) return 'The request must be an object.';
        if (!is_string($b->opId ?? null) || !preg_match('/^[A-Za-z0-9_-]{8,80}$/', $b->opId)) return 'Missing or invalid operation id.';
        if (!is_array($b->ops ?? null) || !count($b->ops)) return 'No operations to apply.';
        if (count($b->ops) > self::MAX_OPS) return 'Too many operations in one request.';
        $seen = [];
        foreach ($b->ops as $op) {
            $e = self::checkOp($op);
            if ($e) return $e;
            $k = $op->type . "\0" . $op->coll . "\0" . $op->id;
            if ($op->type !== 'move' && isset($seen[$k])) return "{$op->coll}/{$op->id} appears twice in the same request.";
            $seen[$k] = 1;
        }
        return null;
    }

    public static function recordLabel(string $coll, $data): string
    {
        $names = ['people' => 'Person', 'roles' => 'Role', 'phases' => 'Phase', 'services' => 'Discipline', 'projects' => 'Project', 'deliverables' => 'Deliverable', 'tasks' => 'Task',
            'projectPhases' => 'Project phase', 'projectTeams' => 'Project team', 'assignments' => 'Planned hours', 'capacityOverrides' => 'Capacity',
            'branding' => 'Appearance', 'company' => 'Company details', 'defaults' => 'Project defaults', 'resMeeting' => 'Resources meeting', 'workflow' => 'Company workflow', 'workflowDraft' => 'Workflow draft'];
        $n = '';
        if (is_object($data)) {
            $name = isset($data->name) && is_scalar($data->name) ? (string)$data->name : '';
            $code = isset($data->code) && is_scalar($data->code) ? (string)$data->code : '';
            $n = $code !== '' && $name !== '' ? "$code $name" : ($name !== '' ? $name : ($code !== '' ? $code : (isset($data->weekStart) && is_scalar($data->weekStart) ? (string)$data->weekStart : '')));
        }
        return mb_substr(($names[$coll] ?? $coll) . ($n !== '' ? ' · ' . $n : ''), 0, 200);
    }
}
