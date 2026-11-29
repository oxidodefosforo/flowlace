'use strict';
/* API tests: permissions, invitations, password recovery, persistence and conflicts, against the real PHP code and a
   real MySQL/MariaDB database (see tests/helpers.js).  Run: npm test */
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('./helpers');
const { Client, MASTER } = H;

const master = new Client();
const member = new Client();          // Ana: invited to project A only
const MEMBER = { email: 'ana@example.test', name: 'Ana', password: 'ana-password-1' };
const ids = r => (r.records || []).map(x => x.coll + '/' + x.id).sort();

test.before(async () => { await H.start(); });
test.after(() => H.stop());

test('anonymous requests are refused; health is public', async () => {
  const c = new Client();
  assert.equal((await c.get('health')).ok, true);
  for (const r of ['snapshot', 'changes', 'me/state', 'activity', 'export', 'admin/overview']) assert.equal((await c.get(r))._status, 401, r);
  assert.equal((await c.post('commit', { opId: 'abcdefgh1', ops: [] }))._status, 401);
});

test('master signs in and creates the workspace data', async () => {
  const r = await master.login(MASTER.email, MASTER.password);
  assert.equal(r.ok, true); assert.equal(r.user.role, 'master'); assert.equal(r.user.projects, null);
  const res = await master.commit([
    { type: 'put', coll: 'phases', id: 'ph-1', base: 0, data: { id: 'ph-1', name: 'Design', color: '#123456', active: true, milestones: [] } },
    { type: 'put', coll: 'people', id: 'pe-1', base: 0, data: { id: 'pe-1', name: 'Pat Planner' } },
    { type: 'put', coll: 'projects', id: 'p-a', base: 0, data: { id: 'p-a', name: 'Alpha tower', code: 'A-1', status: 'In progress', description: '', notes: '', links: [], archived: false, wfLayout: { 'all': { n: { s1: { x: 10, y: 20 } } } } } },
    { type: 'put', coll: 'projects', id: 'p-b', base: 0, data: { id: 'p-b', name: 'Beta bridge', code: 'B-2', status: 'Not started', description: 'secret', notes: '', links: [], archived: false } },
    { type: 'put', coll: 'tasks', id: 't-a1', base: 0, data: { id: 't-a1', projectId: 'p-a', name: 'Master task in A', status: 'Not started', progress: 0, assignedToId: 'pe-1' } },
    { type: 'put', coll: 'tasks', id: 't-b1', base: 0, data: { id: 't-b1', projectId: 'p-b', name: 'Secret task in B', status: 'Not started' } },
    { type: 'put', coll: 'deliverables', id: 'd-b1', base: 0, data: { id: 'd-b1', projectId: 'p-b', name: 'B deliverable' } },
    { type: 'put', coll: 'projectPhases', id: 'pp-a1', base: 0, data: { id: 'pp-a1', projectId: 'p-a', phaseId: 'ph-1', start: null, end: null } },
    { type: 'put', coll: 'assignments', id: 'as-b1', base: 0, data: { id: 'as-b1', projectId: 'p-b', personId: 'pe-1', hours: 10 } },
    { type: 'put', coll: 'workflow', id: '_', base: 0, data: { version: 1, steps: [{ id: 's1', name: 'Step' }], layout: { all: { n: { s1: { x: 1, y: 2 } }, z: { a: 300 }, e: { 'x>y': { pts: [[1, 2]] } } } } } }
  ]);
  assert.equal(res.ok, true, JSON.stringify(res));
});

test('master invites a member: one-use expiring link, account created by the person', async () => {
  const r = await master.post('admin/invite', { email: 'Ana@Example.test ', name: 'Ana', projectIds: ['p-a'] });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.mail.mode, 'outbox');
  const tok = H.lastLinkTo(MEMBER.email, 'invite');
  assert.ok(tok, 'the email contains the link');
  assert.ok(!H.outbox().some(m => /password/i.test(m.text) && m.text.includes(MEMBER.password)), 'no password in emails');
  const stored = H.sqlRows("SELECT token_hash, sent_at FROM invitations WHERE email = 'ana@example.test'");
  assert.equal(stored.length, 1); assert.notEqual(stored[0].token_hash, tok, 'only the hash is stored'); assert.ok(stored[0].sent_at);
  const anon = new Client();
  const chk = await anon.get('invite/check', { token: tok });
  assert.equal(chk.ok, true); assert.equal(chk.email, MEMBER.email);
  assert.equal((await anon.post('invite/accept', { token: tok, name: 'Ana', password: 'short' })).ok, false, 'password rules');
  const acc = await member.post('invite/accept', { token: tok, name: MEMBER.name, password: MEMBER.password });
  assert.equal(acc.ok, true, JSON.stringify(acc));
  const me = await member.get('me');
  assert.equal(me.user.role, 'member'); assert.deepEqual(me.user.projects, ['p-a']);
  // used: the link no longer works
  const again = await new Client().post('invite/accept', { token: tok, name: 'X', password: 'another-password-1' });
  assert.equal(again.ok, false); assert.match(again.message, /already used/);
});

test('a member sees every task of their projects and nothing of other projects', async () => {
  const s = await member.snapshot();
  const got = ids(s);
  assert.ok(got.includes('projects/p-a') && got.includes('tasks/t-a1') && got.includes('projectPhases/pp-a1'), 'own project with tasks created by others');
  assert.ok(got.includes('phases/ph-1') && got.includes('people/pe-1') && got.includes('workflow/_'), 'shared company data');
  for (const k of ['projects/p-b', 'tasks/t-b1', 'deliverables/d-b1', 'assignments/as-b1']) assert.ok(!got.includes(k), 'hidden: ' + k);
  const ch = await member.get('changes', { since: '0' });
  assert.ok(!ids(ch).some(k => /p-b|t-b1|d-b1|as-b1/.test(k)), 'changes feed filtered');
  const ex = await member.req('export', { raw: true });
  assert.ok(!JSON.stringify(ex.data).includes('Secret task'), 'export filtered');
  const act = await member.get('activity', { limit: '100' });
  assert.ok(!JSON.stringify(act).includes('Secret') && !JSON.stringify(act).includes('Beta'), 'activity filtered');
  assert.equal((await member.get('me')).counts.projects, 1, 'counters filtered');
});

test('a member updates operational information of their project', async () => {
  const t = await H.rec(member, 'tasks', 't-a1');
  const r1 = await member.commit([{ type: 'put', coll: 'tasks', id: 't-a1', base: t.v, data: Object.assign({}, t.data, { status: 'In progress', progress: 40, due: '2026-12-15', priority: 'High', assignedToId: 'pe-1', notes: 'Ana was here' }) }]);
  assert.equal(r1.ok, true, JSON.stringify(r1));
  const r2 = await member.commit([{ type: 'put', coll: 'tasks', id: 't-a2', base: 0, data: { id: 't-a2', projectId: 'p-a', name: 'New task by Ana' } },
    { type: 'put', coll: 'deliverables', id: 'd-a2', base: 0, data: { id: 'd-a2', projectId: 'p-a', name: 'Report' } },
    { type: 'put', coll: 'assignments', id: 'as-a2', base: 0, data: { id: 'as-a2', projectId: 'p-a', personId: 'pe-1', hours: 4 } }]);
  assert.equal(r2.ok, true, JSON.stringify(r2));
  const pp = await H.rec(member, 'projectPhases', 'pp-a1');
  assert.equal((await member.commit([{ type: 'put', coll: 'projectPhases', id: 'pp-a1', base: pp.v, data: Object.assign({}, pp.data, { start: '2026-12-01', end: '2027-01-31' }) }])).ok, true, 'phase dates');
  const p = await H.rec(member, 'projects', 'p-a');
  const r3 = await member.commit([{ type: 'put', coll: 'projects', id: 'p-a', base: p.v, pos: 1, data: Object.assign({}, p.data, { status: 'On hold', description: 'Updated by Ana', notes: 'n' }) }]);
  assert.equal(r3.ok, true, JSON.stringify(r3));
  assert.equal((await member.commit([{ type: 'del', coll: 'tasks', id: 't-a2', base: 1 }])).ok, true, 'delete own-project task');
});

test('a member cannot change configuration, structure or other projects — even calling the API directly', async () => {
  const snapM = await master.snapshot();
  const cur = (c, id) => snapM.records.find(r => r.coll === c && r.id === id);
  const pa = await H.rec(member, 'projects', 'p-a');
  const cases = {
    'task in another project': [{ type: 'put', coll: 'tasks', id: 't-x', base: 0, data: { id: 't-x', projectId: 'p-b', name: 'sneaky' } }],
    'edit a task of another project': [{ type: 'put', coll: 'tasks', id: 't-b1', base: cur('tasks', 't-b1').v, data: { id: 't-b1', projectId: 'p-b', name: 'hacked' } }],
    'pull a task out of another project': [{ type: 'put', coll: 'tasks', id: 't-b1', base: cur('tasks', 't-b1').v, data: { id: 't-b1', projectId: 'p-a', name: 'stolen' } }],
    'delete a task of another project': [{ type: 'del', coll: 'tasks', id: 't-b1', base: cur('tasks', 't-b1').v }],
    'move own task to another project': [{ type: 'put', coll: 'tasks', id: 't-a1', base: (await H.rec(member, 'tasks', 't-a1')).v, data: { id: 't-a1', projectId: 'p-b', name: 'x' } }],
    'create a project': [{ type: 'put', coll: 'projects', id: 'p-new', base: 0, data: { id: 'p-new', name: 'Mine' } }],
    'delete a project': [{ type: 'del', coll: 'projects', id: 'p-a', base: pa.v }],
    'rename a project': [{ type: 'put', coll: 'projects', id: 'p-a', base: pa.v, data: Object.assign({}, pa.data, { name: 'Renamed' }) }],
    'archive a project': [{ type: 'put', coll: 'projects', id: 'p-a', base: pa.v, data: Object.assign({}, pa.data, { archived: true }) }],
    'change the project diagram layout': [{ type: 'put', coll: 'projects', id: 'p-a', base: pa.v, data: Object.assign({}, pa.data, { wfLayout: { all: { n: { s1: { x: 999, y: 0 } } } } }) }],
    'change the project workflow scope': [{ type: 'put', coll: 'projects', id: 'p-a', base: pa.v, data: Object.assign({}, pa.data, { wfScope: { 'ph-1': { specs: ['_none'] } } }) }],
    'edit another project record': [{ type: 'put', coll: 'projects', id: 'p-b', base: cur('projects', 'p-b').v, data: Object.assign({}, cur('projects', 'p-b').data, { status: 'Done' }) }],
    'reorder projects': [{ type: 'move', coll: 'projects', id: 'p-a', pos: -5 }],
    'change a catalogue phase': [{ type: 'put', coll: 'phases', id: 'ph-1', base: cur('phases', 'ph-1').v, data: { id: 'ph-1', name: 'Hacked' } }],
    'add a role': [{ type: 'put', coll: 'roles', id: 'r-1', base: 0, data: { id: 'r-1', name: 'Boss' } }],
    'add a discipline': [{ type: 'put', coll: 'services', id: 'sv-1', base: 0, data: { id: 'sv-1', name: 'X' } }],
    'change people': [{ type: 'put', coll: 'people', id: 'pe-1', base: cur('people', 'pe-1').v, data: { id: 'pe-1', name: 'Renamed' } }],
    'change the workflow definition / global layout': [{ type: 'put', coll: 'workflow', id: '_', base: cur('workflow', '_').v, data: Object.assign({}, cur('workflow', '_').data, { steps: [] }) }],
    'change company details': [{ type: 'put', coll: 'company', id: '_', base: 0, data: { name: 'Evil' } }],
    'change defaults': [{ type: 'put', coll: 'defaults', id: '_', base: 0, data: { phaseIds: [] } }],
    'remove a phase from a project': [{ type: 'del', coll: 'projectPhases', id: 'pp-a1', base: (await H.rec(member, 'projectPhases', 'pp-a1')).v }],
    'mixed batch (allowed + forbidden) is all-or-nothing': [{ type: 'put', coll: 'tasks', id: 't-ok', base: 0, data: { id: 't-ok', projectId: 'p-a', name: 'fine' } }, { type: 'put', coll: 'phases', id: 'ph-2', base: 0, data: { id: 'ph-2', name: 'x' } }]
  };
  for (const [what, ops] of Object.entries(cases)) {
    const r = await member.commit(ops);
    assert.equal(r.ok, false, what); assert.equal(r.kind, 'forbidden', what + ': ' + JSON.stringify(r)); assert.equal(r._status, 403, what);
  }
  const after = await master.snapshot();
  assert.equal(after.records.find(r => r.id === 't-b1').data.name, 'Secret task in B');
  assert.equal(after.records.find(r => r.id === 'ph-1').data.name, 'Design');
  assert.ok(!after.records.some(r => r.id === 't-ok' || r.id === 'p-new' || r.id === 't-x'));
  assert.equal(after.records.find(r => r.id === 'p-a').data.name, 'Alpha tower');
});

test('a member cannot use any admin endpoint or raise their role', async () => {
  const calls = [['admin/invite', { email: 'z@example.test', projectIds: ['p-b'] }], ['admin/user/access', { userId: member.user.id, projectIds: ['p-a', 'p-b'] }],
    ['admin/project/access', { projectId: 'p-b', userIds: [member.user.id] }], ['admin/user/active', { userId: 1, active: false }], ['admin/rename', { name: 'X' }],
    ['admin/invite/revoke', { id: 1 }], ['admin/invite/resend', { id: 1 }], ['admin/mail-test', {}]];
  for (const [r, b] of calls) assert.equal((await member.post(r, b))._status, 403, r);
  for (const r of ['admin/overview', 'admin/audit']) assert.equal((await member.get(r))._status, 403, r);
  // profile accepts only the name; extra fields (role, projects, email) are ignored
  const p = await member.post('me/profile', { name: 'Ana López', role: 'master', projects: ['p-b'], email: 'juan@example.test', active: 1 });
  assert.equal(p.ok, true);
  const me = await member.get('me');
  assert.equal(me.user.role, 'member'); assert.deepEqual(me.user.projects, ['p-a']); assert.equal(me.user.email, MEMBER.email); assert.equal(me.user.name, 'Ana López');
  // admin fields inside records are just data: they grant nothing
  const t = await H.rec(member, 'tasks', 't-a1');
  await member.commit([{ type: 'put', coll: 'tasks', id: 't-a1', base: t.v, data: Object.assign({}, t.data, { role: 'master', authorizedUsers: [1, 2] }) }]);
  assert.equal((await member.get('me')).user.role, 'member');
  assert.ok(!(await member.snapshot()).records.some(r => r.id === 'p-b'));
});

test('requests without the CSRF token or the custom header are refused', async () => {
  const t = await H.rec(member, 'tasks', 't-a1');
  const body = { opId: 'opcsrf123456', ops: [{ type: 'put', coll: 'tasks', id: 't-a1', base: t.v, data: Object.assign({}, t.data, { notes: 'csrf' }) }] };
  assert.equal((await member.req('commit', { method: 'POST', body, headers: { 'X-CSRF-Token': 'wrong' } }))._status, 403);
  assert.equal((await member.req('commit', { method: 'POST', body, headers: { 'X-Flowlace': null } }))._status, 403);
  assert.equal((await member.req('commit', { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'text/plain' } }))._status, 415);
  assert.equal((await member.req('commit', { method: 'POST', body, headers: { Origin: 'https://evil.example' } }))._status, 403);
  assert.notEqual((await H.rec(member, 'tasks', 't-a1')).data.notes, 'csrf');
});

test('simultaneous changes are never silently overwritten', async () => {
  const t = await H.rec(master, 'tasks', 't-a1');
  const mine = await master.commit([{ type: 'put', coll: 'tasks', id: 't-a1', base: t.v, data: Object.assign({}, t.data, { status: 'Done' }) }]);
  assert.equal(mine.ok, true);
  const theirs = await member.commit([{ type: 'put', coll: 'tasks', id: 't-a1', base: t.v, data: Object.assign({}, t.data, { status: 'Blocked' }) }]);
  assert.equal(theirs.ok, false); assert.equal(theirs.kind, 'conflict'); assert.equal(theirs._status, 409);
  assert.equal(theirs.conflicts[0].current.data.status, 'Done'); assert.equal(theirs.conflicts[0].current.updatedBy, MASTER.name);
  // the same content written twice from the same base is not a conflict
  const same = await member.commit([{ type: 'put', coll: 'tasks', id: 't-a1', base: t.v, data: Object.assign({}, t.data, { status: 'Done' }) }]);
  assert.equal(same.ok, true);
  // a deleted record cannot be "updated back" from an old copy
  const tn = await H.rec(master, 'tasks', 't-a1');
  await master.commit([{ type: 'put', coll: 'tasks', id: 't-old', base: 0, data: { id: 't-old', projectId: 'p-a', name: 'temp' } }]);
  await master.commit([{ type: 'del', coll: 'tasks', id: 't-old', base: 1 }]);
  const stale = await member.commit([{ type: 'put', coll: 'tasks', id: 't-old', base: 1, data: { id: 't-old', projectId: 'p-a', name: 'from an old copy' } }]);
  assert.equal(stale.kind, 'conflict');
  assert.ok(tn);
});

test('a lost reply can be retried safely (same operation id is applied once)', async () => {
  const opId = 'opretry' + Date.now();
  const body = { opId, ops: [{ type: 'put', coll: 'tasks', id: 't-retry', base: 0, data: { id: 't-retry', projectId: 'p-a', name: 'Once' } }] };
  const a = await member.post('commit', body), b = await member.post('commit', body);
  assert.equal(a.ok, true); assert.equal(b.ok, true); assert.equal(b.replayed, true); assert.equal(a.seq, b.seq);
  assert.equal((await master.post('commit', body)).kind, 'invalid', 'another user cannot replay it');
});

test('personal settings and layouts are recovered after signing out, on another device', async () => {
  const st = { v: 1, prefs: { theme: 'dark', colW: { name: 321 }, filters: { status: 'Open' } }, views: [{ id: 'v1', name: 'My view' }], favorites: [{ id: 'v1' }] };
  assert.equal((await member.post('me/state', { data: st })).ok, true);
  assert.equal((await member.post('logout', {})).ok, true);
  assert.equal((await member.get('snapshot'))._status, 401, 'signed out');
  const laptop = new Client();
  assert.equal((await laptop.login(MEMBER.email, MEMBER.password)).ok, true);
  const got = await laptop.get('me/state');
  assert.deepEqual(got.data, st);
  const s = await laptop.snapshot();
  assert.equal(s.records.find(r => r.id === 'p-a').data.description, 'Updated by Ana', 'operational data');
  assert.deepEqual(s.records.find(r => r.coll === 'workflow').data.layout.all.z, { a: 300 }, 'global diagram layout (zones, routes)');
  assert.deepEqual(s.records.find(r => r.id === 'p-a').data.wfLayout.all.n.s1, { x: 10, y: 20 }, 'project diagram layout');
  member.cookie = laptop.cookie; member.csrf = laptop.csrf;
});

test('removing project access takes effect in sessions already open', async () => {
  const before = await member.get('changes', { since: '0' });
  assert.equal((await master.post('admin/user/access', { userId: member.user.id, projectIds: [] })).ok, true);
  const after = await member.get('changes', { since: '0' });
  assert.notEqual(after.accessKey, before.accessKey, 'the open page is told to reload');
  assert.ok(!(await member.snapshot()).records.some(r => r.id === 'p-a' || r.id === 't-a1'));
  const t = await H.rec(master, 'tasks', 't-a1');
  assert.equal((await member.commit([{ type: 'put', coll: 'tasks', id: 't-a1', base: t.v, data: Object.assign({}, t.data, { notes: 'after removal' }) }])).kind, 'forbidden');
  // the project list can also be managed per project
  assert.equal((await master.post('admin/project/access', { projectId: 'p-a', userIds: [member.user.id] })).ok, true);
  assert.ok((await member.snapshot()).records.some(r => r.id === 't-a1'));
});

test('a task moved by the Master out of the member’s project disappears from the member’s screen', async () => {
  const seq = (await member.get('changes', { since: '0' })).seq;
  const t = await H.rec(master, 'tasks', 't-retry');
  await master.commit([{ type: 'put', coll: 'tasks', id: 't-retry', base: t.v, data: Object.assign({}, t.data, { projectId: 'p-b' }) }]);
  const ch = await member.get('changes', { since: String(seq) });
  const x = ch.records.find(r => r.id === 't-retry');
  assert.ok(x && x.deleted === true && !x.data, 'sent as removed, without its content');
});

test('existing accounts get new projects without changing their password', async () => {
  const r = await master.post('admin/invite', { email: MEMBER.email, projectIds: ['p-a', 'p-b'] });
  assert.equal(r.ok, true); assert.equal(r.existing, true); assert.equal(r.added, 1);
  assert.equal(H.sqlRows("SELECT COUNT(*) AS n FROM users WHERE email = 'ana@example.test'")[0].n, 1, 'no duplicate account');
  const c = new Client();
  assert.equal((await c.login(MEMBER.email, MEMBER.password)).ok, true, 'same password');
  assert.deepEqual((await c.get('me')).user.projects.sort(), ['p-a', 'p-b']);
  await master.post('admin/user/access', { userId: member.user.id, projectIds: ['p-a'] });
  assert.equal((await master.post('admin/invite', { email: MASTER.email, projectIds: ['p-a'] })).ok, false, 'the Master cannot be invited');
});

test('expired, revoked, replaced and used invitations stop working', async () => {
  await master.post('admin/invite', { email: 'bob@example.test', projectIds: ['p-a'] });
  const t1 = H.lastLinkTo('bob@example.test', 'invite');
  const ov = await master.get('admin/overview');
  const inv = ov.invitations.find(i => i.email === 'bob@example.test');
  assert.equal(inv.status, 'sent');
  // resend → new link, old one dead
  assert.equal((await master.post('admin/invite/resend', { id: inv.id })).ok, true);
  const t2 = H.lastLinkTo('bob@example.test', 'invite');
  assert.notEqual(t1, t2);
  assert.equal((await new Client().get('invite/check', { token: t1 })).ok, false);
  assert.equal((await new Client().get('invite/check', { token: t2 })).ok, true);
  // expired
  H.sql(`UPDATE invitations SET expires_at = '2020-01-01 00:00:00' WHERE id = ${inv.id}`);
  const ex = await new Client().post('invite/accept', { token: t2, name: 'Bob', password: 'bob-password-1' });
  assert.equal(ex.ok, false); assert.match(ex.message, /expired/);
  assert.equal((await master.get('admin/overview')).invitations.find(i => i.id === inv.id).status, 'expired');
  // revoked
  await master.post('admin/invite/resend', { id: inv.id });
  const t3 = H.lastLinkTo('bob@example.test', 'invite');
  assert.equal((await master.post('admin/invite/revoke', { id: inv.id })).ok, true);
  const rv = await new Client().post('invite/accept', { token: t3, name: 'Bob', password: 'bob-password-1' });
  assert.equal(rv.ok, false); assert.match(rv.message, /cancelled/);
  assert.equal(H.sqlRows("SELECT COUNT(*) AS n FROM users WHERE email = 'bob@example.test'")[0].n, 0);
  assert.equal((await new Client().post('invite/accept', { token: 'made-up-token-value', name: 'Eve', password: 'eve-password-1' })).ok, false);
});

test('an invitation is never reported as sent when the email fails', async () => {
  const bad = H.CONFIG.replace('config.php', 'config-badmail.php');
  require('fs').writeFileSync(bad, require('fs').readFileSync(H.CONFIG, 'utf8').replace("'transport' => 'outbox'", "'transport' => 'smtp', 'host' => '127.0.0.1', 'port' => 1, 'secure' => 'tls'"));
  const out = H.php(['-r', `putenv('FLOWLACE_CONFIG=${bad}'); require '${H.PRIV}/src/bootstrap.php'; echo json_encode(Flowlace\\Mailer::send('x@example.test', 's', 't'));`], { FLOWLACE_CONFIG: bad });
  const m = JSON.parse(out);
  assert.equal(m.ok, false); assert.ok(m.error);
  // through the API: the invitation is stored as "not sent"
  const r = H.php(['-r', `
    require '${H.PRIV}/src/bootstrap.php';
    $_SERVER['REQUEST_METHOD']='POST'; $_SERVER['HTTP_X_FLOWLACE']='1'; $_SERVER['CONTENT_TYPE']='application/json';
    $m = Flowlace\\Db::one("SELECT id, email, name, role FROM users WHERE role='master'");
    $id = Flowlace\\Db::lastId();
    $r = (new ReflectionMethod('Flowlace\\\\Admin', 'sendInvite'));
    Flowlace\\Db::q("INSERT INTO invitations (email, token_hash, project_ids, invited_by, created_at, expires_at) VALUES ('carl@example.test', ?, '[]', ?, NOW(), NOW() + INTERVAL 1 DAY)", [hash('sha256','tok-carl'), $m['id']]);
    $iid = Flowlace\\Db::lastId();
    echo json_encode($r->invoke(null, $iid, 'tok-carl', 'carl@example.test', '', $m));`], { FLOWLACE_CONFIG: bad });
  const res = JSON.parse(r);
  assert.equal(res.ok, false); assert.equal(res.kind, 'mail'); assert.match(res.message, /could NOT be sent/);
  const ov = await master.get('admin/overview');
  const c = ov.invitations.find(i => i.email === 'carl@example.test');
  assert.equal(c.status, 'not-sent'); assert.ok(c.sendError);
});

test('password recovery by email; old sessions end; links work once', async () => {
  const other = new Client(); await other.login(MEMBER.email, MEMBER.password);
  const generic1 = await new Client().post('password/forgot', { email: 'nobody@example.test' });
  const generic2 = await new Client().post('password/forgot', { email: MEMBER.email });
  assert.equal(generic1.message, generic2.message, 'does not reveal which emails exist');
  const tok = H.lastLinkTo(MEMBER.email, 'reset');
  assert.ok(tok);
  assert.equal((await new Client().get('password/check', { token: tok })).ok, true);
  assert.equal((await new Client().post('password/reset', { token: tok, password: 'new-ana-password-2' })).ok, true);
  assert.equal((await other.get('me'))._status, 401, 'sessions opened before the reset are closed');
  assert.equal((await new Client().post('password/reset', { token: tok, password: 'third-password-3' })).ok, false, 'single use');
  assert.equal((await new Client().login(MEMBER.email, MEMBER.password)).ok, false, 'old password no longer works');
  MEMBER.password = 'new-ana-password-2';
  assert.equal((await member.login(MEMBER.email, MEMBER.password)).ok, true);
});

test('changing the password signs out other devices but keeps the current one', async () => {
  const phone = new Client(); await phone.login(MEMBER.email, MEMBER.password);
  assert.equal((await member.post('me/password', { current: 'wrong-wrong-1', password: 'x-password-12345' })).ok, false);
  assert.equal((await member.post('me/password', { current: MEMBER.password, password: 'ana-password-4' })).ok, true);
  MEMBER.password = 'ana-password-4';
  assert.equal((await member.get('me')).ok, true);
  assert.equal((await phone.get('me'))._status, 401);
});

test('deactivating a user blocks sessions that are already open', async () => {
  const uid = member.user.id;
  assert.equal((await member.get('me')).ok, true);
  assert.equal((await master.post('admin/user/active', { userId: uid, active: false })).ok, true);
  assert.equal((await member.get('snapshot'))._status, 401);
  assert.equal((await member.commit([{ type: 'put', coll: 'tasks', id: 't-z', base: 0, data: { id: 't-z', projectId: 'p-a', name: 'z' } }]))._status, 401);
  const l = await new Client().login(MEMBER.email, MEMBER.password);
  assert.equal(l.ok, false);
  assert.equal((await master.post('admin/user/active', { userId: uid, active: true })).ok, true);
  assert.equal((await member.login(MEMBER.email, MEMBER.password)).ok, true);
  assert.equal((await master.post('admin/user/active', { userId: (await master.get('me')).user.id, active: false })).ok, false, 'the Master cannot be deactivated');
});

test('sign-in attempts are rate limited', async () => {
  const c = new Client();
  let last;
  for (let i = 0; i < 9; i++) last = await c.login('target@example.test', 'wrong-password-' + i);
  assert.equal(last._status, 429);
  for (let i = 0; i < 4; i++) last = await c.post('password/forgot', { email: 'target2@example.test' });
  assert.equal(last.kind, 'rate');
});

test('there is exactly one Master and no way to create another through the web', async () => {
  assert.equal(H.sqlRows("SELECT COUNT(*) AS n FROM users WHERE role = 'master'")[0].n, 1);
  const r = await new Client().post('install', { key: 'x', email: 'evil@example.test', name: 'E', password: 'evil-password-1' });
  assert.equal(r.ok, false);
  assert.throws(() => H.sql("INSERT INTO users (email, name, role, master_lock, password_hash, active, auth_version, created_at, updated_at) VALUES ('e2@x.test','E','master',1,'x',1,1,NOW(),NOW())"));
});

test('migrations can run again without touching data', async () => {
  const before = (await master.snapshot()).records.length;
  const out = H.php([require('path').join(H.PRIV, 'bin', 'migrate.php')]);
  assert.match(out, /Nothing to do/);
  assert.equal((await master.snapshot()).records.length, before);
});

test('backup and restore', async () => {
  const fs = require('fs');
  const out = H.php([require('path').join(H.PRIV, 'bin', 'backup.php')]);
  const file = out.match(/Backup saved: (\S+)/)[1];
  assert.ok(fs.existsSync(file));
  const t = await H.rec(master, 'tasks', 't-a1');
  await master.commit([{ type: 'put', coll: 'tasks', id: 't-a1', base: t.v, data: Object.assign({}, t.data, { name: 'Changed after backup' }) }]);
  H.php([require('path').join(H.PRIV, 'bin', 'backup.php'), `--restore=${file}`, '--yes']);
  assert.equal((await master.get('me'))._status, 401, 'everyone signs in again after a restore');
  const m2 = new Client(); await m2.login(MASTER.email, MASTER.password);
  const s = await m2.snapshot();
  assert.notEqual(s.records.find(r => r.id === 't-a1').data.name, 'Changed after backup');
  assert.equal(s.epoch, 2, 'open pages see a new epoch and reload');
});
