<?php
/* Read-only summary of the installation (no secrets): version, database, companies, members and records.
   Usage: php bin/status.php */
require __DIR__ . '/cli.php';
use Flowlace\{Db, Migrator, Mailer};

out('Flowlace Web ' . Flowlace\APP_VERSION . ' · database version ' . Migrator::current() . ' (latest ' . Migrator::latest() . ') · mail: ' . Mailer::mode());
$po = Db::all("SELECT id, email FROM users WHERE role = 'master'");
out('Platform Owner: ' . implode(', ', array_map(fn($u) => "#{$u['id']} {$u['email']}", $po)));
foreach (Db::all('SELECT id, name, status, seq FROM companies ORDER BY id') as $c) {
    $recs = Db::all('SELECT coll, COUNT(*) n FROM records WHERE company_id = ? AND deleted = 0 GROUP BY coll ORDER BY coll', [$c['id']]);
    $mem = Db::all("SELECT u.email, r.name role, m.status FROM memberships m JOIN users u ON u.id = m.user_id JOIN company_roles r ON r.id = m.role_id WHERE m.company_id = ? ORDER BY r.is_protected DESC, u.email", [$c['id']]);
    $roles = Db::all('SELECT name FROM company_roles WHERE company_id = ? ORDER BY id', [$c['id']]);
    out("\nCompany #{$c['id']} {$c['name']} ({$c['status']}, change #{$c['seq']})");
    out('  records: ' . implode(', ', array_map(fn($r) => "{$r['coll']} {$r['n']}", $recs)));
    out('  roles: ' . implode(', ', array_column($roles, 'name')));
    foreach ($mem as $m) out("  member: {$m['email']} — {$m['role']} ({$m['status']})");
}
$orph = (int)Db::val('SELECT COUNT(*) FROM records r LEFT JOIN companies c ON c.id = r.company_id WHERE c.id IS NULL');
out("\nRecords without a company: $orph");
