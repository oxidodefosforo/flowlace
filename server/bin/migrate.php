<?php
/* Creates or updates the database structure. Safe to run any number of times: applies only missing migrations and
   never deletes data. Usage:  php bin/migrate.php [--backup]   (--backup makes a backup first if data exists) */
require __DIR__ . '/cli.php';
use Flowlace\{Migrator, Backup};

$cur = Migrator::current(); $latest = Migrator::latest();
out("Database version: $cur (application expects $latest)");
if ($cur >= $latest) { out('Nothing to do.'); exit(0); }
if (arg('backup') && $cur > 0) { $b = Backup::create('before-migrate'); out('Backup: ' . $b['file']); }
foreach (Migrator::run() as $m) out("Applied $m");
out('Database is up to date (version ' . Migrator::current() . ').');
