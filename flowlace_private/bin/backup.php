<?php
/* Backup:   php bin/backup.php [--keep=30]           → storage/backups/flowlace-YYYYMMDD-HHMMSS-manual.jsonl.gz
   Check:    php bin/backup.php --inspect=FILE
   Restore:  php bin/backup.php --restore=FILE [--yes] (makes a "before-restore" backup first; everyone signs in again)
   Suitable for a daily cron job in hPanel:  php /home/USER/domains/DOMAIN/flowlace_private/bin/backup.php --keep=30 */
require __DIR__ . '/cli.php';
use Flowlace\Backup;

if ($f = arg('inspect')) { $c = Backup::inspect($f); if (!$c['ok']) fail($c['message']); out(json_encode($c['head'], JSON_PRETTY_PRINT)); exit(0); }
if ($f = arg('restore')) {
    $c = Backup::inspect($f); if (!$c['ok']) fail($c['message']);
    out('Backup taken ' . $c['head']['takenAt'] . ': ' . json_encode($c['head']['counts']));
    if (!arg('yes') && strtolower(ask('ALL current data will be replaced by this backup. Type RESTORE to continue: ')) !== 'restore') fail('Cancelled.');
    $r = Backup::restore($f);
    out('Restored. The previous data was saved in ' . $r['preRestore']);
    exit(0);
}
$b = Backup::create(arg('reason', 'manual'));
out('Backup saved: ' . $b['file'] . ' (' . round($b['size'] / 1024) . ' KB) ' . json_encode($b['counts']));
$keep = (int)arg('keep', '0');
if ($keep > 0) {
    $files = glob(Backup::dir() . '/flowlace-*-manual.jsonl.gz') ?: [];
    rsort($files);
    foreach (array_slice($files, $keep) as $old) { unlink($old); out('Removed old backup ' . basename($old)); }
}
