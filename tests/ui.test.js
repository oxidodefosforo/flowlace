'use strict';
/* Browser test of the main flows (Playwright + Chromium, real PHP + MySQL):
   Master signs in → loads example projects → invites a member to ONE project (development outbox) → the member accepts
   the invitation in another browser → sees only that project and all its tasks → updates a task → the change is saved
   on the server and reaches the Master's open page → member settings are read-only → after signing out and in again
   (new browser = another device) data and personal preferences come back → removing access reloads the member.
   Run: npm run test:ui   (screenshots in tests/.tmp/shots) */
const assert = require('node:assert/strict');
const path = require('path');
const fs = require('fs');
const H = require('./helpers');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'))); }

const SHOTS = path.join(H.TMP, 'shots');
const MEMBER = { email: 'maria@example.test', name: 'María', password: 'maria-password-1' };
const until = async (fn, ms, what) => { const t0 = Date.now(); for (;;) { try { if (await fn()) return; } catch (e) { /* retry */ } if (Date.now() - t0 > ms) throw new Error('timeout: ' + what); await H.sleep(100); } };
const saved = p => until(() => p.evaluate(() => { const s = document.getElementById('save-ind'); return s && /^Saved|All changes saved/.test(s.textContent.trim()); }), 10000, 'saved');
const go = async (p, h) => { await p.evaluate(x => { location.hash = x; }, h); await H.sleep(350); };

async function newPage(b, errors) {
  const ctx = await b.newContext({ viewport: { width: 1400, height: 880 } });
  const p = await ctx.newPage();
  p.on('pageerror', e => errors.push(e.message));
  p.on('dialog', d => d.accept());
  return p;
}
async function signIn(p, email, password) {
  await p.goto(H.BASE);
  await p.waitForSelector('#ms-start form[data-sform=login]');
  await p.fill('#ms-start input[name=email]', email); await p.fill('#ms-start input[name=password]', password);
  await p.click('#ms-start button.primary');
  await until(() => p.evaluate(() => document.getElementById('ms-start').hidden), 10000, 'app loaded');
}

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  await H.start();
  fs.mkdirSync(SHOTS, { recursive: true });
  const b = await chromium.launch();
  const errors = [];
  let step = '';
  const shot = (p, n) => p.screenshot({ path: path.join(SHOTS, n + '.png') });
  try {
    step = 'master signs in and loads example projects';
    const m = await newPage(b, errors);
    await signIn(m, H.MASTER.email, H.MASTER.password);
    await saved(m);
    await m.click('#main [data-act=load-examples]');
    await until(() => m.evaluate(() => document.querySelectorAll('#side [data-act=open-project], #side a[href^="#p-"]').length > 1 || /example/i.test(document.getElementById('toasts').textContent)), 8000, 'examples');
    await saved(m);
    const master = new H.Client(); await master.login(H.MASTER.email, H.MASTER.password);
    const snap = await master.snapshot();
    const projects = snap.records.filter(r => r.coll === 'projects');
    assert.ok(projects.length >= 2, 'example projects stored on the server');
    const shared = projects[0].data, other = projects[1].data;
    const sharedTasks = snap.records.filter(r => r.coll === 'tasks' && r.data.projectId === shared.id).length;
    await shot(m, '01-master-overview');

    step = 'master: Workspace & account tab, export and import (desktop format)';
    await go(m, 'settings'); await m.click('[role=tab][data-act=stab][data-v=data]'); await H.sleep(400);
    assert.equal(await m.evaluate(() => document.querySelector('[role=tab][aria-selected=true]').dataset.v), 'data', 'Workspace tab opens');
    const [dl] = await Promise.all([m.waitForEvent('download'), m.click('[data-dact=export-json]')]);
    const exported = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
    assert.ok(Array.isArray(exported.data.projects) && exported.data.projects.length === projects.length, 'export has the projects');
    const extra = JSON.parse(JSON.stringify(exported));
    const np = Object.assign({}, extra.data.projects[0], { id: 'p-imported-1', code: 'IMP-1', name: 'Imported from desktop' });
    extra.data.projects.push(np);
    extra.data.tasks.push({ id: 't-imported-1', projectId: 'p-imported-1', name: 'Imported task', status: 'To Do' });
    const impFile = path.join(H.TMP, 'desktop-export.json'); fs.writeFileSync(impFile, JSON.stringify(extra));
    await m.setInputFiles('#imp-file', impFile);
    await until(() => m.evaluate(() => /Import this file\?/.test(document.getElementById('modal-root').textContent)), 5000, 'import summary');
    await shot(m, '01b-master-import-summary');
    await m.click('#modal-root [data-act=cf-choice][data-v=go]');
    await until(() => m.evaluate(() => /Imported:/.test(document.getElementById('toasts').textContent)), 10000, 'imported');
    await saved(m);
    const afterImp = await master.snapshot();
    assert.ok(afterImp.records.some(r => r.id === 'p-imported-1') && afterImp.records.some(r => r.id === 't-imported-1'), 'imported records stored on the server');
    await shot(m, '01c-master-workspace-tab');

    step = 'master invites a member to one project';
    await go(m, 'settings'); await m.click('[role=tab][data-act=stab][data-v=users]');
    await m.waitForSelector('form[data-dform=invite]');
    await m.fill('form[data-dform=invite] input[name=email]', MEMBER.email);
    await m.fill('form[data-dform=invite] input[name=name]', MEMBER.name);
    await m.check(`form[data-dform=invite] input[name=pid][value="${shared.id}"]`);
    await shot(m, '02-master-invite');
    await m.click('form[data-dform=invite] button.primary');
    await until(() => m.evaluate(() => /NOT emailed/.test(document.getElementById('toasts').textContent) && !!document.getElementById('manual-link')), 8000, 'invite toast + link');
    const shownLink = await m.evaluate(() => document.getElementById('manual-link').value);
    await shot(m, '02b-master-manual-link');
    await m.click('#modal-root [data-dact=manual-close]');
    await until(() => m.evaluate(e => document.querySelector('#main').textContent.includes(e), MEMBER.email), 8000, 'pending invitation listed');
    await shot(m, '03-master-users');
    const tok = H.lastLinkTo(MEMBER.email, 'invite');
    assert.ok(tok, 'invitation email in the outbox');
    assert.ok(shownLink.endsWith('?invite=' + tok), 'the Master sees the same link');

    step = 'the member accepts the invitation';
    const a = await newPage(b, errors);
    await a.goto(H.BASE + '?invite=' + tok);
    await a.waitForSelector('#ms-start form[data-sform=invite]');
    assert.equal(new URL(a.url()).search, '', 'token removed from the address bar');
    await shot(a, '04-member-invite');
    await a.fill('#ms-start input[name=password]', MEMBER.password); await a.fill('#ms-start input[name=password2]', MEMBER.password);
    await a.click('#ms-start button.primary');
    await until(() => a.evaluate(() => document.getElementById('ms-start').hidden), 10000, 'member app');
    await saved(a);

    step = 'the member sees only the shared project, with all its tasks';
    await go(a, 'projects'); await H.sleep(300);
    const txt = await a.evaluate(() => document.getElementById('main').textContent);
    assert.ok(txt.includes(shared.name), 'shared project visible');
    assert.ok(!txt.includes(other.name), 'other project hidden');
    await go(a, 'tasks'); await H.sleep(400);
    const rows = await a.evaluate(() => [...document.querySelectorAll('tr[data-trow]')].map(r => r.dataset.trow));
    const sharedIds = new Set(snap.records.filter(r => r.coll === 'tasks' && r.data.projectId === shared.id).map(r => r.id));
    assert.ok(rows.length && rows.every(id => sharedIds.has(id)), 'only tasks of the shared project');
    await go(m, 'tasks'); await H.sleep(300);
    const masterRows = await m.evaluate(() => [...document.querySelectorAll('tr[data-trow]')].map(r => r.dataset.trow));
    assert.deepEqual([...new Set(rows)].sort(), [...new Set(masterRows.filter(id => sharedIds.has(id)))].sort(), 'the same tasks of that project as the Master sees (created by others included)');
    const mine = await a.evaluate(async () => { const r = await fetch('api/index.php?r=snapshot', { headers: { 'X-Flowlace': '1' } }); return (await r.json()).records.filter(x => x.coll === 'tasks').map(x => x.data.projectId); });
    assert.equal(mine.length, sharedTasks); assert.ok(mine.every(pid => pid === shared.id));
    assert.equal(await a.evaluate(() => !!document.querySelector('[data-act=new-project]:not([hidden])') && getComputedStyle(document.querySelector('[data-act=new-project]')).display !== 'none'), false, 'no New project for members');
    await shot(a, '05-member-tasks');

    step = 'the member changes a task status; it is saved and reaches the Master';
    const tid = rows[0];
    await a.click(`#to-${tid}`);
    await until(() => a.evaluate(() => !document.getElementById('panel').hidden && !!document.getElementById('pt-status')), 5000, 'panel');
    await a.selectOption('#pt-status', 'QA');
    await saved(a);
    await shot(a, '06-member-task-panel');
    await a.keyboard.press('Escape');
    assert.equal((await H.rec(master, 'tasks', tid)).data.status, 'QA', 'stored on the server');
    await go(m, 'tasks');
    await m.click(`#to-${tid}`);
    await until(() => m.evaluate(() => document.getElementById('pt-status') && document.getElementById('pt-status').value === 'QA'), 12000, 'live update on the Master page');
    await m.keyboard.press('Escape');

    step = 'member opens every tab of the project page (including the workflow diagram) without errors';
    await go(a, 'p-' + shared.id);
    for (const t of await a.evaluate(() => [...document.querySelectorAll('[role=tab][data-act=ptab]')].map(x => x.dataset.v))) {
      await a.click(`[role=tab][data-act=ptab][data-v="${t}"]`); await H.sleep(250);
      assert.ok((await a.evaluate(() => document.getElementById('main').textContent.length)) > 50, 'tab ' + t);
      if (t === 'workflow') await shot(a, '06b-member-project-workflow');
    }
    assert.deepEqual(errors, [], 'no page errors on project tabs');

    step = 'member settings: company settings read-only, no Users tab';
    await go(a, 'settings'); await a.click('[role=tab][data-act=stab][data-v=phases]');
    assert.ok(await a.evaluate(() => !!document.querySelector('.ro-note') && !!document.querySelector('.ro-box[inert]')), 'read-only');
    assert.equal(await a.evaluate(() => !!document.querySelector('[data-act=stab][data-v=users]')), false);
    await shot(a, '07-member-settings-readonly');

    step = 'personal preference + data recovered on another device after signing out';
    await go(a, 'tasks');
    await a.evaluate(() => { const b = document.querySelector('[data-act=cfg-layout][data-v=calendar]'); if (b) b.click(); });
    await H.sleep(1200);
    await go(a, 'settings'); await a.click('[role=tab][data-act=stab][data-v=data]');
    await a.click('[data-dact=sign-out]');
    await a.waitForSelector('#ms-start form[data-sform=login]');
    const a2 = await newPage(b, errors);
    await signIn(a2, MEMBER.email, MEMBER.password);
    await go(a2, 'tasks'); await H.sleep(400);
    assert.ok(await a2.evaluate(() => !!document.querySelector('[data-act=cfg-layout][data-v=calendar][aria-pressed=true], [data-act=cfg-layout][data-v=calendar].on, [data-act=cfg-layout][data-v=calendar][aria-selected=true]') || !!document.querySelector('.cal, .calendar, [class*=cal-]')), 'calendar layout remembered');
    await a2.evaluate(() => { const b = document.querySelector('[data-act=cfg-layout][data-v=table]'); if (b) b.click(); });
    await H.sleep(300);
    await a2.click(`#to-${tid}`);
    await until(() => a2.evaluate(() => document.getElementById('pt-status') && document.getElementById('pt-status').value === 'QA'), 5000, 'data recovered');
    await a2.keyboard.press('Escape');

    step = 'removing access: the member page reloads without the project';
    const me = await master.get('company/overview');
    const uid = me.members.find(u => u.email === MEMBER.email).id;
    await master.post('company/member/access', { userId: uid, projectIds: [] });
    await until(() => a2.evaluate(() => /access has changed/i.test(document.getElementById('modal-root').textContent)), 15000, 'access changed notice');
    await until(() => a2.evaluate(() => document.getElementById('ms-start').hidden && !document.getElementById('modal-root').textContent.includes('access has changed') && !!document.getElementById('save-ind')), 15000, 'reloaded');
    await go(a2, 'projects'); await H.sleep(300);
    assert.ok(!(await a2.evaluate(() => document.getElementById('main').textContent)).includes(shared.name), 'project gone');
    await shot(a2, '08-member-after-removal');

    step = 'Roles & Permissions: a custom role from the panel works for the member at once';
    await go(m, 'settings'); await m.click('[role=tab][data-act=stab][data-v=roles]');
    await m.waitForSelector('.rp-wrap [data-rp-sel]');
    await m.selectOption('.rp-wrap [data-rp-sel]', { label: 'Viewer' });
    await H.sleep(200);
    await m.check('.rp-wrap [data-rp-perm="tasks.status"]'); await H.sleep(150);
    assert.ok(await m.evaluate(() => /Unsaved changes/.test(document.querySelector('.rp-wrap').textContent)), 'dirty indicator');
    m.once('dialog', d => d.accept());
    await m.click('[data-dact=rp-saveas]');
    await m.waitForSelector('form[data-pbox] input[name=v]');
    await m.fill('form[data-pbox] input[name=v]', 'Status updater'); await m.click('form[data-pbox] button.primary');
    await until(() => m.evaluate(() => /Role “Status updater” created/.test(document.getElementById('toasts').textContent)), 8000, 'role created');
    await shot(m, '10-roles-panel');
    const roles = await master.get('company/roles');
    const su = roles.roles.find(r => r.name === 'Status updater');
    assert.deepEqual(su.perms, ['tasks.status']);
    await master.post('company/member/access', { userId: uid, projectIds: [shared.id] });
    await go(m, 'settings'); await m.click('[role=tab][data-act=stab][data-v=users]');
    await m.waitForSelector(`[data-ua-role="${uid}"]`);
    await m.selectOption(`[data-ua-role="${uid}"]`, String(su.id));
    await until(async () => (await master.get('company/overview')).members.find(u => u.id === uid).roleName === 'Status updater', 8000, 'role assigned');
    await shot(m, '11-users-panel');
    // the member's open page reloads with the new permissions
    await until(() => a2.evaluate(() => /access has changed/i.test(document.getElementById('modal-root').textContent)), 15000, 'permission change noticed');
    await until(() => a2.evaluate(() => document.getElementById('ms-start').hidden && !!document.getElementById('save-ind') && !document.getElementById('modal-root').textContent.includes('access has changed')), 15000, 'reloaded');
    await go(a2, 'tasks'); await H.sleep(400);
    await a2.click(`#to-${tid}`);
    await until(() => a2.evaluate(() => !!document.getElementById('pt-status')), 5000, 'panel');
    await a2.selectOption('#pt-status', 'Done'); await saved(a2);
    assert.equal((await H.rec(master, 'tasks', tid)).data.status, 'Done', 'status change allowed and saved');
    const before = (await H.rec(master, 'tasks', tid)).data.name;
    await a2.evaluate(() => { const i = document.querySelector('#panel input[data-f=name], #panel [data-f=name]'); if (i) { i.value = 'Renamed by member'; i.dispatchEvent(new Event('change', { bubbles: true })); } });
    await H.sleep(1500);
    assert.equal((await H.rec(master, 'tasks', tid)).data.name, before, 'name change refused (and put back)');
    await a2.keyboard.press('Escape');

    step = 'Platform: a company link creates a new company; its owner sees only it';
    await go(m, 'settings'); await m.click('[role=tab][data-act=stab][data-v=platform]');
    await m.waitForSelector('form[data-dform=pf-code]');
    await m.click('form[data-dform=pf-code] button.primary');
    await until(() => m.evaluate(() => !!document.getElementById('manual-link')), 8000, 'code link');
    const codeLink = await m.evaluate(() => document.getElementById('manual-link').value);
    await shot(m, '12-platform');
    await m.click('#modal-root [data-dact=manual-close]');
    const n = await newPage(b, errors);
    await n.goto(codeLink.replace(/^https?:\/\/[^/]+\//, H.BASE));
    await n.waitForSelector('#ms-start form[data-sform=company]');
    await n.fill('#ms-start input[name=companyName]', 'Gamma Studio');
    await n.fill('#ms-start input[name=name]', 'Gus Gamma'); await n.fill('#ms-start input[name=email]', 'gus@gamma.test');
    await n.fill('#ms-start input[name=password]', 'gus-password-1'); await n.fill('#ms-start input[name=password2]', 'gus-password-1');
    await shot(n, '13-company-code');
    await n.click('#ms-start button.primary');
    await until(() => n.evaluate(() => document.getElementById('ms-start').hidden && !!document.getElementById('co-bar')), 10000, 'new company app');
    assert.match(await n.evaluate(() => document.getElementById('co-bar').textContent), /Gamma Studio[\s\S]*Company Owner/);
    await go(n, 'projects'); await H.sleep(300);
    assert.ok(!(await n.evaluate(() => document.getElementById('main').textContent)).includes(shared.name), 'no data of other companies');
    assert.ok(!(await n.evaluate(() => !!document.querySelector('[data-act=stab][data-v=platform]'))), 'no platform tab');
    await shot(n, '14-new-company');

    step = 'company switcher for the Platform Owner';
    await go(m, 'overview');
    const opts = await m.evaluate(() => [...document.querySelectorAll('[data-co-switch] option')].map(o => o.textContent));
    assert.ok(opts.some(t => /All companies/.test(t)));
    await go(m, 'settings'); await m.click('[role=tab][data-act=stab][data-v=platform]');
    await m.waitForSelector('[data-dact=pf-open]');
    await m.click('[data-dact=pf-open]');
    await until(() => m.evaluate(() => /Gamma Studio/.test((document.getElementById('co-bar') || {}).textContent || '') && /Platform Owner/.test(document.getElementById('co-bar').textContent)), 15000, 'opened Gamma as Platform Owner');
    await shot(m, '15-platform-in-other-company');

    step = 'password reset screen';
    const r = await newPage(b, errors);
    await r.goto(H.BASE); await r.click('#ms-start [data-sact=forgot]');
    await r.fill('#ms-start input[name=email]', MEMBER.email); await r.click('#ms-start button.primary');
    await until(() => r.evaluate(() => /on its way/.test(document.getElementById('ms-start').textContent)), 5000, 'forgot message');
    await shot(r, '09-forgot');

    assert.deepEqual(errors.filter(e => !/401|Unauthorized/.test(e)), [], 'no page errors');
    console.log('ui test: all steps passed');
    await b.close(); H.stop(); process.exit(0);
  } catch (e) {
    console.error('FAILED at step: ' + step + '\n', e);
    console.error('page errors:', errors);
    for (const [i, pg] of b.contexts().flatMap(c => c.pages()).entries()) await pg.screenshot({ path: path.join(SHOTS, `ERROR-${i}.png`) }).catch(() => {});
    await b.close(); H.stop(); process.exit(1);
  }
})();
