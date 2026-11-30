'use strict';
/* Migration test: a database of Flowlace Web 1.0 (one workspace, Master + member) is upgraded to companies and roles.
   Checks that the Master stays Platform Owner with the same password, data/ids/positions/layouts are untouched,
   access and invitations are kept, nothing is duplicated when it runs again, and a 1.0 backup still restores.
   Uses its own database (flowlace_test2) and port, so it can run next to api.test.js.  Run: npm test */
process.env.FLW_TEST_DB = process.env.FLW_TEST_DB2 || 'flowlace_test2';
process.env.FLW_TEST_PORT = process.env.FLW_TEST_PORT2 || '8092';
process.env.FLW_TEST_TAG = '-mig';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const fs = require('fs');
const H = require('./helpers');
const { Client } = H;

const MASTER = { email: 'juan@studio.test', password: 'old-master-pass-1' };
const MEMBER = { email: 'ana@studio.test', password: 'old-member-pass-1' };
const LAYOUT = { all: { n: { s1: { x: 120.5, y: -40 }, s2: { x: 300, y: 80 } }, z: { 'ph-1': 420 }, l: { 'sv-1': 180 }, e: { 's1>s2': { pts: [[200, 10], [250, 60]], a: { from: 'r', to: 'l' } } } } };
let v1Records = [];
let v1Backup = null;

function seedV1() {
  const priv = H.PRIV;
  H.php(['-r', `require '${priv}/src/bootstrap.php'; Flowlace\\Migrator::run(1);`]);
  const hash = pw => H.php(['-r', 'echo password_hash($argv[1], PASSWORD_DEFAULT);', pw]);
  const now = '2026-11-01 10:00:00.000';
  const q = (sql, ...args) => H.php(['-r', `require '${priv}/src/bootstrap.php'; Flowlace\\Db::q($argv[1], json_decode($argv[2], true));`, sql, JSON.stringify(args)]);
  q('INSERT INTO users (id, email, name, role, master_lock, password_hash, active, auth_version, created_at, updated_at) VALUES (1, ?, ?, ?, 1, ?, 1, 1, ?, ?)', MASTER.email, 'Juan', 'master', hash(MASTER.password), now, now);
  q('INSERT INTO users (id, email, name, role, master_lock, password_hash, active, auth_version, created_at, updated_at) VALUES (2, ?, ?, ?, NULL, ?, 1, 1, ?, ?)', MEMBER.email, 'Ana', 'member', hash(MEMBER.password), now, now);
  q("UPDATE meta SET v = 'Juan Studio' WHERE k = 'workspace_name'");
  q("UPDATE meta SET v = '7' WHERE k = 'seq'");
  const recs = [
    ['projects', 'p1', { id: 'p1', name: 'Hospital', code: 'H-1', wfLayout: LAYOUT }, 1024, 'p1'],
    ['projects', 'p2', { id: 'p2', name: 'School', code: 'S-2' }, 2048, 'p2'],
    ['tasks', 't1', { id: 't1', projectId: 'p1', name: 'Clash review', status: 'Doing', assignedToId: 'pe-1' }, 1024, 'p1'],
    ['tasks', 't2', { id: 't2', projectId: 'p2', name: 'Survey', status: 'To Do' }, 2048, 'p2'],
    ['people', 'pe-1', { id: 'pe-1', name: 'Pat', active: true }, 1024, null],
    ['phases', 'ph-1', { id: 'ph-1', name: 'Design' }, 1024, null],
    ['workflow', '_', { version: 3, steps: [{ id: 's1' }, { id: 's2', links: ['s1'] }], layout: LAYOUT }, null, null]
  ];
  for (const [coll, id, data, pos, pid] of recs) q('INSERT INTO records (coll, id, data, version, pos, deleted, seq, project_id, created_at, updated_at) VALUES (?, ?, ?, 3, ?, 0, 7, ?, ?, ?)', coll, id, JSON.stringify(data), pos, pid, now, now);
  q('INSERT INTO project_access (user_id, project_id, granted_by, granted_at) VALUES (2, ?, 1, ?)', 'p1', now);
  q("INSERT INTO invitations (email, name, token_hash, project_ids, invited_by, created_at, expires_at) VALUES ('new@studio.test', 'New', ?, ?, 1, ?, '2030-01-01 00:00:00')", 'a'.repeat(64), JSON.stringify(['p1']), now);
  q('INSERT INTO user_state (user_id, data, updated_at) VALUES (1, ?, ?)', JSON.stringify({ v: 1, prefs: { theme: 'dark' }, views: [{ id: 'v1' }] }), now);
  v1Records = H.sqlRows('SELECT coll, id, data, version, pos FROM records ORDER BY coll, id');
  // a backup made by the 1.0 version, before upgrading
  const out = H.php([path.join(priv, 'bin', 'backup.php'), '--reason=v1']);
  v1Backup = out.match(/Backup saved: (\S+)/)[1];
  // the upgrade itself, as on the server: backup first, then the migration
  const up = H.php([path.join(priv, 'bin', 'migrate.php'), '--backup']);
  assert.match(up, /Backup: .*before-migrate/);
  assert.match(up, /Applied 002_companies/);
}

test.before(async () => { await H.start({ beforeMigrate: seedV1 }); });
test.after(() => H.stop());

test('the existing workspace becomes the initial company with every record intact', () => {
  const co = H.sqlRows('SELECT id, name, seq, status FROM companies');
  assert.equal(co.length, 1); assert.equal(co[0].name, 'Juan Studio'); assert.equal(Number(co[0].seq), 7); assert.equal(co[0].status, 'active');
  const after = H.sqlRows('SELECT company_id, coll, id, data, version, pos FROM records ORDER BY coll, id');
  assert.equal(after.length, v1Records.length);
  after.forEach((r, i) => {
    assert.equal(Number(r.company_id), co[0].id);
    assert.deepEqual([r.coll, r.id, r.data, r.version, r.pos], [v1Records[i].coll, v1Records[i].id, v1Records[i].data, v1Records[i].version, v1Records[i].pos], 'same id, data, version and position');
  });
  for (const t of ['changes', 'batches', 'user_state', 'project_access', 'invitations']) assert.equal(H.sqlRows(`SELECT COUNT(*) n FROM ${t} WHERE company_id IS NULL OR company_id <> ${co[0].id}`)[0].n, 0, t + ' all in the initial company');
});

test('the Master keeps the password and becomes Platform Owner + Company Owner; nobody else', async () => {
  const m = new Client();
  const r = await m.login(MASTER.email, MASTER.password);
  assert.equal(r.ok, true); assert.equal(r.user.platformOwner, true); assert.equal(r.membership.owner, true);
  assert.equal(H.sqlRows("SELECT COUNT(*) n FROM users WHERE role = 'master'")[0].n, 1);
  const s = await m.snapshot();
  assert.deepEqual(s.records.find(x => x.id === 'p1').data.wfLayout, LAYOUT, 'project layout, routes and anchors');
  assert.deepEqual(s.records.find(x => x.coll === 'workflow').data.layout, LAYOUT, 'company workflow layout');
  assert.deepEqual((await m.get('me/state')).data, { v: 1, prefs: { theme: 'dark' }, views: [{ id: 'v1' }] }, 'personal settings');
  // the existing member: Task Editor with the same projects, same password, no platform access
  const a = new Client();
  const ra = await a.login(MEMBER.email, MEMBER.password);
  assert.equal(ra.ok, true); assert.equal(ra.user.platformOwner, false); assert.equal(ra.membership.roleName, 'Task Editor'); assert.deepEqual(ra.user.projects, ['p1']);
  const sa = await a.snapshot();
  assert.ok(sa.records.some(x => x.id === 't1') && !sa.records.some(x => x.id === 't2'));
  assert.equal((await a.get('platform/overview'))._status, 403);
  // the pending invitation keeps its projects and gets the Task Editor role
  const inv = H.sqlRows('SELECT i.project_ids, r.name FROM invitations i JOIN company_roles r ON r.id = i.role_id')[0];
  assert.deepEqual(JSON.parse(inv.project_ids), ['p1']); assert.equal(inv.name, 'Task Editor');
});

test('running the migration again duplicates nothing', () => {
  H.sql('DELETE FROM schema_migrations WHERE version = 2');
  assert.match(H.php([path.join(H.PRIV, 'bin', 'migrate.php')]), /Applied 002_companies/);
  assert.deepEqual(H.sqlRows('SELECT (SELECT COUNT(*) FROM companies) c, (SELECT COUNT(*) FROM company_roles) r, (SELECT COUNT(*) FROM memberships) m, (SELECT COUNT(*) FROM records) rec')[0], { c: 1, r: 4, m: 2, rec: v1Records.length });
});

test('a backup made by version 1.0 restores into the new version', async () => {
  H.sql("UPDATE records SET data = JSON_SET(data, '$.name', 'changed') WHERE id = 't1'");
  H.php([path.join(H.PRIV, 'bin', 'backup.php'), `--restore=${v1Backup}`, '--yes']);
  const m = new Client(); await m.login(MASTER.email, MASTER.password);
  const s = await m.snapshot();
  assert.equal(s.records.find(x => x.id === 't1').data.name, 'Clash review');
  assert.equal(H.sqlRows('SELECT COUNT(*) n FROM companies')[0].n, 1);
  assert.ok(fs.existsSync(v1Backup));
});
