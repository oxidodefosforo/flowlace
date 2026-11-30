<?php
/* Puts index.html (next to this file) on bimreadystudio.com. Command line only (temporary hPanel cron job).
   Safety: replaces the live page only if it is exactly the version this change was made from; keeps a backup outside
   public_html; writes atomically; then removes this folder. */
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
const LIVE = '/home/u331117814/domains/bimreadystudio.com/public_html/index.html';
const BACKUPS = '/home/u331117814/domains/bimreadystudio.com/site_backups';
const FROM = '29b3ebe560ec35fc06bf07d70cfbf1699c2711b638f293cff8850ac4f135409d';
const TO = '8f36de58642c2bb7e23712611ef2f35afa9785a415164fa995bc9215201aa180';
function out($s) { echo '[' . gmdate('H:i:s') . "] $s\n"; }
function rrm($p) { if (is_dir($p) && !is_link($p)) { foreach (scandir($p) as $f) if ($f !== '.' && $f !== '..') rrm("$p/$f"); rmdir($p); } elseif (file_exists($p)) unlink($p); }
$new = __DIR__ . '/../index.html';
if (!is_file($new) || hash_file('sha256', $new) !== TO) { out('the new page is missing or damaged'); exit(1); }
$cur = hash_file('sha256', LIVE);
if ($cur === TO) { out('already up to date'); rrm(dirname(__DIR__)); exit(0); }
if ($cur !== FROM) { out('the live page was changed since this update was prepared: nothing replaced'); exit(1); }
if (!is_dir(BACKUPS)) mkdir(BACKUPS, 0750, true);
$bk = BACKUPS . '/index-' . gmdate('Ymd-His') . '.html';
if (!copy(LIVE, $bk)) { out('backup failed: nothing replaced'); exit(1); }
$tmp = LIVE . '.new';
copy($new, $tmp); chmod($tmp, 0644);
if (!rename($tmp, LIVE)) { @unlink($tmp); out('replace failed'); exit(1); }
out('index.html updated (backup: ' . $bk . ')');
rrm(dirname(__DIR__));
out('deploy folder removed');
