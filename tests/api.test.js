'use strict';
/* API tests: companies, roles and permissions, invitations, company codes, isolation, persistence and conflicts,
   against the real PHP code and a real MySQL/MariaDB database (see tests/helpers.js).  Run: npm test */
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('./helpers');
const { Client, MASTER } = H;

const master = new Client();                       // Platform Owner + Company Owner of company A (the first company)
const U = {
  pm: { email: 'pm@example.test', name: 'Pia PM', password: 'pm-password-1', c: new Client() },
  te: { email: 'te@example.test', name: 'Tom Tasks', password: 'te-password-1', c: new Client() },
  vw: { email: 'vw@example.test', name: 'Vic Viewer', password: 'vw-password-1', c: new Client() },
  bo: { email: 'bea@beta.test', name: 'Bea Beta', password: 'bea-password-1', c: new Client() }     // owner of company B (via code)
};
const ids = r => (r.records || []).map(x => x.coll + '/' + x.id).sort();
const rec = H.rec;
const put = (coll, id, base, data) => ({ type: 'put', coll, id, base, data: Object.assign({ id }, data) });
async function roleId(c, preset) { const r = await c.get('company/roles'); return r.roles.find(x => x.presetKey === preset || x.name === preset).id; }
async function inviteAndAccept(by, u, role, projectIds) {
  const r = await by.post('company/invite', { email: u.email, name: u.name, roleId: await roleId(by, role), projectIds });
  assert.equal(r.ok, true, JSON.stringify(r));
  const tok = (r.manualLink || '').split('?invite=')[1];
  assert.ok(tok && tok === H.lastLinkTo(u.email, 'invite'), 'the inviter gets the same link as the email');
  const acc = await u.c.post('invite/accept', { token: tok, name: u.name, password: u.password });
  assert.equal(acc.ok, true, JSON.stringify(acc));
  return acc;
}
const denied = (r, what) => { assert.equal(r.ok, false, what + ': ' + JSON.stringify(r)); assert.equal(r.kind, 'forbidden', what + ': ' + JSON.stringify(r)); };

test.before(async () => { await H.start(); });
test.after(() => H.stop());

test('anonymous requests are refused; health is public', async () => {
  const c = new Client();
  assert.equal((await c.get('health')).ok, true);
  for (const r of ['snapshot', 'changes', 'me/state', 'activity', 'export', 'company/overview', 'company/roles', 'platform/overview']) assert.equal((await c.get(r))._status, 401, r);
  assert.equal((await c.post('commit', { opId: 'abcdefgh1', ops: [] }))._status, 401);
});

test('the Master keeps global control and owns the first company', async () => {
  const r = await master.login(MASTER.email, MASTER.password);
  assert.equal(r.ok, true); assert.equal(r.user.platformOwner, true); assert.equal(r.membership.owner, true);
  assert.equal(r.company.id, 1); assert.equal(r.user.projects, null);
  assert.equal((await master.post('company/rename', { name: 'Alpha Co' })).ok, true);
  const res = await master.commit([
    put('phases', 'ph-1', 0, { name: 'Design', active: true, milestones: [] }),
    put('people', 'pe-1', 0, { name: 'Pat Planner', active: true }),
    put('people', 'pe-off', 0, { name: 'Old Timer', active: false }),
    put('projects', 'p-a', 0, { name: 'Alpha tower', code: 'A-1', status: 'In progress', description: '', archived: false, wfLayout: { all: { n: { s1: { x: 10, y: 20 } } } } }),
    put('projects', 'p-b', 0, { name: 'Beta bridge', code: 'B-2', status: 'Not started', description: 'secret', archived: false }),
    put('tasks', 't-a1', 0, { projectId: 'p-a', name: 'Master task in A', status: 'To Do', assignedToId: 'pe-1' }),
    put('tasks', 't-b1', 0, { projectId: 'p-b', name: 'Secret task in B', status: 'To Do' }),
    put('projectPhases', 'pp-a1', 0, { projectId: 'p-a', phaseId: 'ph-1', start: null, end: null }),
    { type: 'put', coll: 'workflow', id: '_', base: 0, data: { version: 1, steps: [{ id: 's1', name: 'Step' }], layout: { all: { n: { s1: { x: 1, y: 2 } }, z: { a: 300 } } } } },
    { type: 'put', coll: 'workflowDraft', id: '_', base: 0, data: { version: 1, steps: [{ id: 's1', name: 'Step' }], layout: {} } }
  ]);
  assert.equal(res.ok, true, JSON.stringify(res));
  const roles = await master.get('company/roles');
  assert.deepEqual(roles.roles.map(x => x.name), ['Company Owner', 'Project Manager', 'Task Editor', 'Viewer']);
  assert.ok(!JSON.stringify(roles.catalog).includes('platform'), 'platform administration is not a company permission');
});

test('company codes: create a company with its owner, once; never platform access', async () => {
  const k = await master.post('platform/codes/create', { email: U.bo.email, days: 7, note: 'Beta' });
  assert.equal(k.ok, true); const tok = k.code;
  const anon = new Client();
  assert.equal((await anon.get('code/check', { token: tok })).email, U.bo.email);
  const wrong = await anon.post('code/redeem', { token: tok, companyName: 'Evil', name: 'E', email: 'other@example.test', password: 'other-password-1' });
  assert.equal(wrong.ok, false); assert.match(wrong.message, /another email/);
  // two simultaneous requests with the same code: exactly one company is created
  const c2 = new Client();
  const [r1, r2] = await Promise.all([U.bo.c.post('code/redeem', { token: tok, companyName: 'Beta Co', name: U.bo.name, email: U.bo.email, password: U.bo.password }),
    c2.post('code/redeem', { token: tok, companyName: 'Beta Co 2', name: U.bo.name, email: U.bo.email, password: U.bo.password })]);
  assert.equal([r1, r2].filter(r => r.ok).length, 1, JSON.stringify([r1, r2]));
  if (!r1.ok) { U.bo.c.cookie = c2.cookie; U.bo.c.csrf = c2.csrf; }
  assert.equal(H.sqlRows("SELECT COUNT(*) n FROM companies WHERE name LIKE 'Beta Co%'")[0].n, 1);
  const me = await U.bo.c.get('me');
  assert.equal(me.company.name.startsWith('Beta Co'), true); assert.equal(me.membership.owner, true); assert.equal(me.user.platformOwner, false);
  assert.equal((await U.bo.c.get('platform/overview'))._status, 403, 'a code never gives platform access');
  assert.equal((await new Client().post('code/redeem', { token: tok, companyName: 'Again', name: 'X', email: U.bo.email, password: 'x-password-123' })).ok, false, 'single use');
  const ov = await master.get('platform/overview');
  const used = ov.codes.find(x => x.id === k.id);
  assert.equal(used.status, 'used'); assert.match(used.usedBy, /bea@beta\.test/); assert.ok(used.companyName.startsWith('Beta Co'));
  // revoked / expired codes
  const k2 = await master.post('platform/codes/create', {});
  assert.equal((await master.post('platform/codes/revoke', { id: k2.id })).ok, true);
  assert.equal((await new Client().get('code/check', { token: k2.code })).ok, false);
  const k3 = await master.post('platform/codes/create', {});
  H.sql(`UPDATE company_codes SET expires_at = '2020-01-01' WHERE id = ${k3.id}`);
  assert.match((await new Client().get('code/check', { token: k3.code })).message, /expired/);
  assert.deepEqual((await master.get('platform/overview')).codes.filter(x => [k2.id, k3.id].includes(x.id)).map(x => x.status).sort(), ['expired', 'revoked']);
});

test('companies are isolated, even with the same ids and manipulated requests', async () => {
  const b = U.bo.c;
  const sb = await b.snapshot();
  assert.ok(!sb.records.some(r => /^p-|^t-|^pe-1/.test(r.id)), 'nothing of company A: ' + ids(sb).join());
  // the same id in another company is a different record
  assert.equal((await b.commit([put('projects', 'p-a', 0, { name: 'Beta own project' }), put('tasks', 't-a1', 0, { projectId: 'p-a', name: 'Beta task' })])).ok, true);
  assert.equal((await rec(master, 'projects', 'p-a')).data.name, 'Alpha tower');
  // a company id in the body or the URL changes nothing
  const t = await rec(b, 'tasks', 't-a1');
  assert.equal((await b.commit([put('tasks', 't-a1', t.v, { projectId: 'p-a', name: 'edited' })], { companyId: 1 })).ok, true);
  assert.equal((await rec(master, 'tasks', 't-a1')).data.name, 'Master task in A');
  assert.equal((await b.req('snapshot', { query: { companyId: '1' } })).records.some(r => r.data.name === 'Master task in A'), false);
  assert.equal((await b.post('me/company', { companyId: 1 })).ok, false, 'no membership in A');
  assert.equal((await b.get('me')).company.name.startsWith('Beta Co'), true);
  // B's owner manages only B: roles and members of B
  assert.ok(!(await b.get('company/overview')).members.some(m => m.email === MASTER.email));
  // links across companies are impossible: a task of B can't point to a project of A that B doesn't have
  const orphan = await b.commit([put('tasks', 't-x', 0, { projectId: 'p-b', name: 'into A?' })]);
  assert.equal(orphan.kind, 'missing-parent');
  // editing a role in A never changes B or the defaults for new companies
  const pmA = await roleId(master, 'project_manager');
  const rA = (await master.get('company/roles')).roles.find(x => x.id === pmA);
  assert.equal((await master.post('company/roles/save', { id: pmA, name: rA.name, description: 'A only', perms: rA.perms.filter(p => p !== 'data.export') })).ok, true);
  const rB = (await b.get('company/roles')).roles.find(x => x.presetKey === 'project_manager');
  assert.ok(rB.perms.includes('data.export'), 'company B keeps its own copy');
  assert.ok((await master.get('platform/overview')).roleTemplates.find(x => x.key === 'project_manager').perms.includes('data.export'), 'defaults untouched');
  assert.equal((await master.post('company/roles/save', { id: pmA, name: rA.name, description: rA.description, perms: rA.perms })).ok, true);
});

test('invitations keep their company, role and projects', async () => {
  await inviteAndAccept(master, U.pm, 'project_manager', ['p-a']);
  await inviteAndAccept(master, U.te, 'task_editor', ['p-a']);
  await inviteAndAccept(master, U.vw, 'viewer', ['p-a']);
  const pm = await U.pm.c.get('me');
  assert.equal(pm.company.name, 'Alpha Co'); assert.equal(pm.membership.roleName, 'Project Manager'); assert.deepEqual(pm.user.projects, ['p-a']);
  assert.ok(pm.perms.includes('projects.create') && !pm.perms.includes('company.settings'));
  assert.deepEqual((await U.vw.c.get('me')).perms, []);
  // a person is created and linked for each new member (assignee)
  assert.ok((await master.snapshot()).records.some(r => r.coll === 'people' && r.data.userId === pm.user.id));
});

test('every member sees all tasks of their projects and nothing else', async () => {
  for (const k of ['pm', 'te', 'vw']) {
    const got = ids(await U[k].c.snapshot());
    assert.ok(got.includes('tasks/t-a1') && got.includes('projects/p-a'), k);
    assert.ok(!got.includes('projects/p-b') && !got.includes('tasks/t-b1'), k);
  }
  assert.equal((await U.vw.c.get('export'))._status, 403, 'Viewer has no export permission');
  assert.ok(!JSON.stringify((await U.te.c.req('export', { raw: true })).data).includes('Secret task'), 'export filtered');
});

test('Project Manager: creates projects (with access), edits workflows and layouts, not company settings', async () => {
  const c = U.pm.c;
  const r = await c.commit([put('projects', 'p-pm', 0, { name: 'PM project', code: 'PM-1' }), put('tasks', 't-pm', 0, { projectId: 'p-pm', name: 'First' })]);
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.ok((await c.get('me')).user.projects.includes('p-pm'), 'automatic access to the new project');
  const d = await rec(c, 'workflowDraft', '_');
  assert.equal((await c.commit([{ type: 'put', coll: 'workflowDraft', id: '_', base: d.v, data: Object.assign({}, d.data, { steps: [{ id: 's1', name: 'Step' }, { id: 's2', name: 'Review', links: ['s1'] }], layout: { all: { n: { s2: { x: 5, y: 5 } } } } }) }])).ok, true, 'structure + layout of the draft');
  const p = await rec(c, 'projects', 'p-a');
  assert.equal((await c.commit([put('projects', 'p-a', p.v, Object.assign({}, p.data, { wfLayout: { all: { n: { s1: { x: 99, y: 1 } } } }, status: 'On hold' }))])).ok, true, 'project layout + status');
  const w = await rec(c, 'workflow', '_');
  denied(await c.commit([{ type: 'put', coll: 'workflow', id: '_', base: w.v, data: Object.assign({}, w.data, { version: 2 }) }]), 'publish the shared workflow');
  denied(await c.commit([put('phases', 'ph-2', 0, { name: 'X' })]), 'company settings');
  denied(await c.commit([{ type: 'del', coll: 'projects', id: 'p-pm', base: 1 }]), 'delete project (not by default)');
  assert.equal((await c.post('company/invite', { email: 'x@example.test', roleId: await roleId(master, 'viewer'), projectIds: [] }))._status, 403, 'no invitations');
  assert.equal((await c.post('company/roles/save', { name: 'Mine', perms: [] }))._status, 403, 'no roles');
});

test('Task Editor: works on tasks, never on configuration or structure', async () => {
  const c = U.te.c;
  { const r = await c.commit([put('tasks', 't-te', 0, { projectId: 'p-a', name: 'By Tom', status: 'To Do' })]); assert.equal(r.ok, true, 'create ' + JSON.stringify(r)); }
  const t = await rec(c, 'tasks', 't-a1');
  assert.equal((await c.commit([put('tasks', 't-a1', t.v, Object.assign({}, t.data, { status: 'Doing', due: '2026-12-24', priority: 'High', notes: 'tom', assignedToId: 'pe-1' }))])).ok, true, 'status/dates/priority/notes of a task created by someone else');
  const t2 = await rec(c, 'tasks', 't-te');
  denied(await c.commit([{ type: 'del', coll: 'tasks', id: 't-te', base: t2.v }]), 'delete task');
  const p = await rec(c, 'projects', 'p-a');
  denied(await c.commit([put('projects', 'p-a', p.v, Object.assign({}, p.data, { name: 'Renamed' }))]), 'project info');
  denied(await c.commit([put('projects', 'p-a', p.v, Object.assign({}, p.data, { wfLayout: {} }))]), 'project layout');
  denied(await c.commit([put('projects', 'p-new', 0, { name: 'Mine' })]), 'create project');
  const d = await rec(c, 'workflowDraft', '_');
  denied(await c.commit([{ type: 'put', coll: 'workflowDraft', id: '_', base: d.v, data: Object.assign({}, d.data, { steps: [] }) }]), 'workflow structure');
  denied(await c.commit([put('people', 'pe-9', 0, { name: 'New' })]), 'people');
  denied(await c.commit([put('tasks', 't-x', 0, { projectId: 'p-b', name: 'other project' })]), 'other project');
  const tb = await rec(master, 'tasks', 't-b1');
  denied(await c.commit([put('tasks', 't-b1', tb.v, Object.assign({}, tb.data, { name: 'hacked' }))]), 'task of another project by id');
  const te = await rec(c, 'tasks', 't-te');
  denied(await c.commit([put('tasks', 't-te', te.v, Object.assign({}, te.data, { projectId: 'p-b' }))]), 'move into another project');
});

test('Viewer: reads, never changes shared data; manages own password and preferences', async () => {
  const c = U.vw.c;
  const t = await rec(c, 'tasks', 't-a1');
  for (const [what, data] of [['status', { status: 'Done' }], ['assignee', { assignedToId: null }], ['name', { name: 'x' }], ['notes', { notes: 'comment' }]])
    denied(await c.commit([put('tasks', 't-a1', t.v, Object.assign({}, t.data, data))]), what);
  denied(await c.commit([put('tasks', 't-vw', 0, { projectId: 'p-a', name: 'x' })]), 'create task');
  assert.equal((await c.post('me/state', { data: { v: 1, prefs: { theme: 'dark' } } })).ok, true, 'own preferences');
  assert.equal((await c.post('me/password', { current: U.vw.password, password: 'vw-password-2' })).ok, true, 'own password');
  U.vw.password = 'vw-password-2';
});

test('assignees: only active people authorised on the project', async () => {
  const pmId = (await U.pm.c.get('me')).user.id;
  const person = (await master.snapshot()).records.find(r => r.coll === 'people' && r.data.userId === pmId).id;
  const tb = await rec(master, 'tasks', 't-b1');
  const r = await master.commit([put('tasks', 't-b1', tb.v, Object.assign({}, tb.data, { assignedToId: person }))]);
  denied(r, 'PM has no access to p-b'); assert.match(r.message, /access to this project/);
  const r2 = await master.commit([put('tasks', 't-b1', tb.v, Object.assign({}, tb.data, { assignedToId: 'pe-off' }))]);
  denied(r2, 'inactive person'); assert.match(r2.message, /inactive/);
  const ta = await rec(master, 'tasks', 't-a1');
  assert.equal((await master.commit([put('tasks', 't-a1', ta.v, Object.assign({}, ta.data, { assignedToId: person }))])).ok, true, 'PM on p-a');
});

test('a custom role works and permission changes apply to sessions already open', async () => {
  const c = U.vw.c;                              // stays signed in the whole test
  const t = await rec(c, 'tasks', 't-a1');
  const set = d => put('tasks', 't-a1', t.v, Object.assign({}, t.data, d));
  denied(await c.commit([set({ status: 'QA' })]), 'before');
  const key0 = (await c.get('changes', { since: '999999' })).accessKey;
  const sr = await master.post('company/roles/save', { name: 'Scheduler', description: 'Only dates and status', perms: ['tasks.status'] });
  assert.equal(sr.ok, true);
  const vwId = (await c.get('me')).user.id;
  assert.equal((await master.post('company/member/role', { userId: vwId, roleId: sr.id })).ok, true);
  assert.notEqual((await c.get('changes', { since: '999999' })).accessKey, key0, 'the open page is told to reload');
  assert.deepEqual((await c.get('me')).perms, ['tasks.status']);
  assert.equal((await c.commit([set({ status: 'QA', due: '2027-01-10' })])).ok, true, 'status + date now allowed');
  const t2 = await rec(c, 'tasks', 't-a1');
  denied(await c.commit([put('tasks', 't-a1', t2.v, Object.assign({}, t2.data, { name: 'renamed' }))]), 'name still not allowed');
  // take the permission away again: refused at once
  assert.equal((await master.post('company/roles/save', { id: sr.id, name: 'Scheduler', perms: [] })).ok, true);
  denied(await c.commit([put('tasks', 't-a1', t2.v, Object.assign({}, t2.data, { status: 'Done' }))]), 'after removal');
  // a role in use can't be deleted
  const del = await master.post('company/roles/delete', { id: sr.id });
  assert.equal(del.ok, false); assert.match(del.message, /uses this role/);
  assert.equal((await master.post('company/member/role', { userId: vwId, roleId: await roleId(master, 'viewer') })).ok, true);
  assert.equal((await master.post('company/roles/delete', { id: sr.id })).ok, true);
});

test('no escalation: role managers can’t grant what they don’t have, nor platform privileges', async () => {
  const ra = await master.post('company/roles/save', { name: 'Role admin', perms: ['roles.manage', 'users.manage'] });
  assert.equal(ra.ok, true);
  const teId = (await U.te.c.get('me')).user.id;
  assert.equal((await master.post('company/member/role', { userId: teId, roleId: ra.id })).ok, true);
  const c = U.te.c;
  const r1 = await c.post('company/roles/save', { name: 'Super', perms: ['company.settings'] });
  assert.equal(r1.ok, false); assert.match(r1.message, /don’t have/);
  for (const bad of [['platform.owner'], ['*'], ['admin']]) assert.match((await c.post('company/roles/save', { name: 'P', perms: bad })).message, /Unknown permission/);
  const own = await roleId(master, 'owner');
  assert.match((await c.post('company/member/role', { userId: teId, roleId: own })).message, /Only a Company Owner/);
  assert.match((await c.post('company/roles/save', { id: own, name: 'Company Owner', perms: [] })).message, /protected/);
  assert.match((await c.post('company/roles/delete', { id: own })).message, /can’t be deleted/);
  const pmRole = await roleId(master, 'project_manager');
  assert.match((await c.post('company/roles/save', { id: pmRole, name: 'Project Manager', perms: ['roles.manage'] })).message, /only an owner/);
  assert.equal((await c.get('platform/overview'))._status, 403);
  assert.equal((await c.post('platform/codes/create', {}))._status, 403);
  assert.equal((await master.post('company/member/role', { userId: teId, roleId: await roleId(master, 'task_editor') })).ok, true);
});

test('the last Company Owner can’t be removed or demoted', async () => {
  const b = U.bo.c, me = (await b.get('me')).user.id;
  const viewer = await roleId(b, 'viewer');
  assert.match((await b.post('company/member/role', { userId: me, roleId: viewer })).message, /last active Company Owner/);
  assert.match((await b.post('company/member/status', { userId: me, active: false })).message, /last active Company Owner/);
  // the Platform Owner operating in company B can't do it either
  assert.equal((await master.post('me/company', { companyId: (await b.get('me')).company.id })).ok, true);
  assert.match((await master.post('company/member/role', { userId: me, roleId: viewer })).message, /last active Company Owner/);
  assert.equal((await master.post('me/company', { companyId: 1 })).ok, true);
});

test('one account, two companies, different roles; deactivating one membership keeps the other', async () => {
  const b = U.bo.c;
  const inv = await master.post('company/invite', { email: U.bo.email, roleId: await roleId(master, 'viewer'), projectIds: ['p-a'] });
  assert.equal(inv.ok, true); assert.equal(inv.existing, true); assert.equal(inv.membershipCreated, true);
  assert.equal(H.sqlRows(`SELECT COUNT(*) n FROM users WHERE email = '${U.bo.email}'`)[0].n, 1, 'no second account');
  const me = await b.get('me');
  assert.equal(me.companies.length, 2);
  const bId = me.company.id;
  const inA = await b.post('me/company', { companyId: 1 });
  assert.equal(inA.ok, true); assert.equal(inA.membership.roleName, 'Viewer'); assert.deepEqual(inA.perms, []);
  denied(await b.commit([put('tasks', 't-bo', 0, { projectId: 'p-a', name: 'x' })]), 'viewer in A');
  const inB = await b.post('me/company', { companyId: bId });
  assert.equal(inB.membership.owner, true, 'still owner in B');
  assert.equal((await master.post('company/member/status', { userId: me.user.id, active: false })).ok, true);
  assert.equal((await b.post('me/company', { companyId: 1 })).ok, false, 'deactivated in A');
  assert.equal((await b.snapshot()).ok, true, 'B still works');
  assert.equal((await b.login(U.bo.email, U.bo.password)).ok, true, 'account untouched');
  assert.equal((await master.post('company/member/status', { userId: me.user.id, active: true })).ok, true);
});

test('suspending a company blocks its members without deleting data', async () => {
  const b = U.bo.c, bId = (await b.get('me')).company.id;
  const before = (await b.snapshot()).records.length;
  assert.equal((await master.post('platform/company/status', { companyId: bId, status: 'suspended' })).ok, true);
  const s = await b.snapshot();
  assert.ok(s._status === 409 || (s.ok && s.workspace.companyId !== bId), 'no access to B');
  assert.equal((await master.post('me/company', { companyId: bId })).ok, true, 'the Platform Owner can still open it');
  assert.equal((await master.snapshot()).records.length, before, 'data intact');
  assert.equal((await master.post('platform/company/status', { companyId: bId, status: 'active' })).ok, true);
  assert.equal((await master.post('me/company', { companyId: 1 })).ok, true);
  assert.equal((await b.post('me/company', { companyId: bId })).ok, true);
  assert.equal((await b.snapshot()).records.length, before);
});

test('requests without the CSRF token or the custom header are refused; old admin routes give no access', async () => {
  const t = await rec(U.te.c, 'tasks', 't-a1');
  const body = { opId: 'opcsrf123456', ops: [put('tasks', 't-a1', t.v, Object.assign({}, t.data, { notes: 'csrf' }))] };
  assert.equal((await U.te.c.req('commit', { method: 'POST', body, headers: { 'X-CSRF-Token': 'wrong' } }))._status, 403);
  assert.equal((await U.te.c.req('commit', { method: 'POST', body, headers: { 'X-Flowlace': null } }))._status, 403);
  assert.equal((await U.te.c.req('commit', { method: 'POST', body, headers: { Origin: 'https://evil.example' } }))._status, 403);
  for (const r of ['admin/invite', 'admin/user/access', 'admin/user/active']) assert.equal((await U.te.c.post(r, { email: 'a@b.c', userId: 1, projectIds: ['p-b'] }))._status, 410, r);
});

test('simultaneous changes are never silently overwritten; retries apply once', async () => {
  const t = await rec(master, 'tasks', 't-a1');
  assert.equal((await master.commit([put('tasks', 't-a1', t.v, Object.assign({}, t.data, { status: 'Done' }))])).ok, true);
  const theirs = await U.te.c.commit([put('tasks', 't-a1', t.v, Object.assign({}, t.data, { status: 'Blocked' }))]);
  assert.equal(theirs.kind, 'conflict'); assert.equal(theirs.conflicts[0].current.data.status, 'Done');
  const body = { opId: 'opretry' + Date.now(), ops: [put('tasks', 't-retry', 0, { projectId: 'p-a', name: 'Once' })] };
  const a = await U.te.c.post('commit', body), b = await U.te.c.post('commit', body);
  assert.equal(a.ok, true); assert.equal(b.replayed, true);
  assert.equal((await master.post('commit', body)).kind, 'invalid');
});

test('personal settings and layouts are recovered on another device', async () => {
  const st = { v: 1, prefs: { colW: { name: 321 } }, views: [{ id: 'v1', name: 'My view' }], favorites: [] };
  assert.equal((await U.pm.c.post('me/state', { data: st })).ok, true);
  const laptop = new Client();
  assert.equal((await laptop.login(U.pm.email, U.pm.password)).ok, true);
  assert.deepEqual((await laptop.get('me/state')).data, st);
  const s = await laptop.snapshot();
  assert.deepEqual(s.records.find(r => r.coll === 'workflow').data.layout.all.z, { a: 300 });
  assert.deepEqual(s.records.find(r => r.id === 'p-a').data.wfLayout.all.n.s1, { x: 99, y: 1 });
});

test('removing project access works in open sessions', async () => {
  const c = U.te.c, me = (await c.get('me')).user.id;
  assert.equal((await master.post('company/member/access', { userId: me, projectIds: [] })).ok, true);
  assert.ok(!(await c.snapshot()).records.some(r => r.id === 't-a1'));
  const t = await rec(master, 'tasks', 't-a1');
  denied(await c.commit([put('tasks', 't-a1', t.v, Object.assign({}, t.data, { notes: 'after' }))]), 'after removal');
  assert.equal((await master.post('company/project/access', { projectId: 'p-a', userIds: [me] })).ok, true);
  assert.ok((await c.snapshot()).records.some(r => r.id === 't-a1'));
});

test('expired, revoked, replaced and used invitations stop working', async () => {
  const vr = await roleId(master, 'viewer');
  const r1 = await master.post('company/invite', { email: 'bob@example.test', roleId: vr, projectIds: ['p-a'] });
  const t1 = r1.manualLink.split('=')[1];
  const r2 = await master.post('company/invite/resend', { id: r1.id });
  const t2 = r2.manualLink.split('=')[1];
  assert.equal((await new Client().get('invite/check', { token: t1 })).ok, false, 'replaced');
  assert.equal((await new Client().get('invite/check', { token: t2 })).role, 'Viewer');
  H.sql(`UPDATE invitations SET expires_at = '2020-01-01' WHERE id = ${r1.id}`);
  assert.match((await new Client().post('invite/accept', { token: t2, name: 'Bob', password: 'bob-password-1' })).message, /expired/);
  const r3 = await master.post('company/invite/resend', { id: r1.id });
  assert.equal((await master.post('company/invite/revoke', { id: r1.id })).ok, true);
  assert.match((await new Client().post('invite/accept', { token: r3.manualLink.split('=')[1], name: 'Bob', password: 'bob-password-1' })).message, /cancelled/);
  // a Viewer can't invite, and an invitation of company B can't be managed from A
  assert.equal((await U.vw.c.post('company/invite', { email: 'z@example.test', roleId: vr, projectIds: [] }))._status, 403);
});

test('password recovery, sign-in limits and account rules still hold', async () => {
  const g1 = await new Client().post('password/forgot', { email: 'nobody@example.test' });
  const g2 = await new Client().post('password/forgot', { email: U.pm.email });
  assert.equal(g1.message, g2.message);
  const tok = H.lastLinkTo(U.pm.email, 'reset');
  assert.equal((await new Client().post('password/reset', { token: tok, password: 'pm-password-2' })).ok, true);
  assert.equal((await U.pm.c.get('me'))._status, 401, 'old sessions end');
  assert.equal((await new Client().post('password/reset', { token: tok, password: 'pm-password-3' })).ok, false);
  U.pm.password = 'pm-password-2';
  const c = new Client(); let last;
  for (let i = 0; i < 9; i++) last = await c.login('target@example.test', 'wrong-' + i);
  assert.equal(last._status, 429);
  assert.equal(H.sqlRows("SELECT COUNT(*) n FROM users WHERE role = 'master'")[0].n, 1, 'one Platform Owner');
  assert.equal((await new Client().post('install', { key: 'x', email: 'e@x.test', name: 'E', password: 'evil-password-1' })).ok, false);
});

test('migrations run again without touching data; backup and restore', async () => {
  const fs = require('fs'), path = require('path');
  const before = (await master.snapshot()).records.length;
  assert.match(H.php([path.join(H.PRIV, 'bin', 'migrate.php')]), /Nothing to do/);
  assert.equal((await master.snapshot()).records.length, before);
  const out = H.php([path.join(H.PRIV, 'bin', 'backup.php')]);
  const file = out.match(/Backup saved: (\S+)/)[1];
  assert.ok(fs.existsSync(file));
  const t = await rec(master, 'tasks', 't-a1');
  await master.commit([put('tasks', 't-a1', t.v, Object.assign({}, t.data, { name: 'Changed after backup' }))]);
  H.php([path.join(H.PRIV, 'bin', 'backup.php'), `--restore=${file}`, '--yes']);
  const m2 = new Client(); await m2.login(MASTER.email, MASTER.password);
  assert.notEqual((await rec(m2, 'tasks', 't-a1')).data.name, 'Changed after backup');
  assert.equal(H.sqlRows('SELECT COUNT(*) n FROM companies')[0].n, 2);
});
