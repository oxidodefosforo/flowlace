<?php
declare(strict_types=1);
namespace Flowlace;

/* Canonical JSON (object keys sorted) — same idea as frontend/shared/canonical.js: two records with the same content
   always serialise identically, so the store can recognise an identical concurrent write and avoid false conflicts.
   Values come from json_decode($x, false): objects are stdClass (so {} and [] stay distinct), arrays are lists. */
final class Canon
{
    private const F = JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE | JSON_PRESERVE_ZERO_FRACTION;

    public static function encode($v): string
    {
        if ($v === null) return 'null';
        if (is_bool($v)) return $v ? 'true' : 'false';
        if (is_int($v)) return (string)$v;
        if (is_float($v)) {
            if (!is_finite($v)) return 'null';
            if ($v == floor($v) && abs($v) < 1e15) return sprintf('%.0f', $v) === '-0' ? '0' : sprintf('%.0f', $v);
            return json_encode($v, self::F);
        }
        if (is_string($v)) return json_encode($v, self::F);
        if (is_array($v)) {
            if (!array_is_list($v)) return self::encode((object)$v);
            return '[' . implode(',', array_map([self::class, 'encode'], $v)) . ']';
        }
        if (is_object($v)) {
            $a = get_object_vars($v);
            $keys = array_map('strval', array_keys($a));
            sort($keys, SORT_STRING);
            $out = [];
            foreach ($keys as $k) $out[] = json_encode($k, self::F) . ':' . self::encode($a[$k] ?? $v->{$k});
            return '{' . implode(',', $out) . '}';
        }
        return 'null';
    }
}
