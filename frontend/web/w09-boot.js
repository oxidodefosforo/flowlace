/* ---------- web: start-up and live updates ----------
   1. A link from an email (?invite= / ?reset=) opens its screen; otherwise the session is checked.
   2. Signed in: the visible part of the workspace and the user's personal settings are loaded from the server
      (so the same data, layouts and preferences appear on any device), then the application starts.
   3. Changes by others arrive by polling the server (shared hosting has no push); a change of the user's access
      (project added/removed, role) or a restore reloads the data. */
ui.view = 'starting';
ui.winStart = todayDN(); ui.phOpen = new Set(); ui.suggest = {}; ui.stab = 'phases';
setInterval(() => { const t = todayDN(); if (t !== window.__azDay) { window.__azDay = t; if (SY.started && !userIsBusy()) render(); } }, 60000);
window.__azDay = todayDN();
document.addEventListener('toggle', e => { const d = e.target; if (d.classList && d.classList.contains('phcard')) { d.open ? ui.phOpen.add(d.dataset.ph) : ui.phOpen.delete(d.dataset.ph); } }, true);
listenWorkspace();

const WEB = { accessKey: null, poll: null, polling: false, reloading: false };

/* The person, company, role and permissions from me / login (re-read from the server at every page load). */
function applyMe(me) {
  SY.user = me.user;
  SY.company = me.company; SY.membership = me.membership; SY.companies = me.companies || [];
  SY.perms = me.membership && (me.membership.owner || me.membership.viaPlatform) ? null : new Set(me.perms || []);
  SY.access = Array.isArray(me.user.projects) ? new Set(me.user.projects) : null;
  SY.team = me.team || [];
  SY.isAdmin = SY.perms === null;
  document.body.classList.toggle('is-member', SY.perms !== null);
  document.body.classList.toggle('is-master', SY.perms === null);
  document.body.classList.toggle('is-platform', !!me.user.platformOwner);
  for (const g of PERMS.groups) for (const p of g.perms) document.body.classList.toggle('no-' + p.key.replace(/\./g, '-'), !can(p.key));
}

async function bootWeb(meRes) {
  if (!meRes.company) { showStart('no-company', { info: meRes }); return; }
  const snap = await API.data.snapshot();
  if (!snap.ok) { if (snap.kind === 'auth') showStart('login'); else if (snap.kind === 'no-company') showStart('no-company', { info: meRes }); else showStart('error', { err: snap.message }); return; }
  const ps = await API.data.getUserState();
  applyMe(meRes);
  SY.ws = Object.assign({}, snap.workspace); SY.conn = { state: 'connected' };
  WEB.accessKey = snap.accessKey;
  const empty = loadFromSnapshot(snap, ps && ps.ok ? ps.data : null);
  memberAdoptLocal();
  PS.last = JSON.stringify({ v: 1, prefs, views: S.views || [], favorites: S.favorites || [] });
  wfBoot(); applyTheme();
  ui.stab = prefs.stab || 'phases'; ui.phOpen = new Set(Array.isArray(prefs.phOpen) ? prefs.phOpen : []);
  hideStart();
  API.setConn('connected');
  setState('saved');
  route();
  companyBar();
  if (empty && can('company.settings')) save();        // the standard configuration of a new company is saved once
  const t = sessionStorageSafe('ms-toast'); if (t) { toast(t); sessionStorageSafe('ms-toast', null); }
  if (SY.access && !SY.access.size && !can('projects.create')) toast('No project has been shared with you yet in this company. Ask a company administrator for access.');
  offerPending();
  startPolling();
}

/* ----- which company: indicator + switcher at the top of the sidebar ----- */
function companyBar() {
  if (!SY.company || !SY.user) return;
  let el = document.getElementById('co-bar');
  const side = document.getElementById('side');
  if (!side) return;
  if (!el) { el = document.createElement('div'); el.id = 'co-bar'; side.insertBefore(el, side.children[1] || null); }
  const co = SY.company || {}, mine = SY.companies || [], via = SY.membership && SY.membership.viaPlatform;
  const others = mine.filter(c => c.id !== co.id);
  el.className = 'co-bar' + (via ? ' via' : '') + (co.status === 'suspended' ? ' susp' : '');
  el.innerHTML = `<div class="co-eyebrow">${via ? 'Administering as Platform Owner' : 'Company'}</div>
    <div class="co-name" title="${esc(co.name || '')}">${esc(co.name || '')}${co.status === 'suspended' ? ' <span class="co-tag">Suspended</span>' : ''}</div>
    <div class="co-role">${esc(via ? 'Full platform access' : (SY.membership && SY.membership.roleName) || '')}</div>
    ${others.length || SY.user.platformOwner ? `<select class="in sm co-switch" aria-label="Switch company" data-co-switch>
      <option value="">Switch company…</option>${others.map(c => `<option value="${c.id}">${esc(c.name)} — ${esc(c.role)}</option>`).join('')}
      ${SY.user.platformOwner ? '<option value="__platform">All companies (Platform)…</option>' : ''}</select>` : ''}`;
}
document.addEventListener('change', async e => {
  const s = e.target.closest && e.target.closest('[data-co-switch]'); if (!s) return;
  const v = s.value; s.value = '';
  if (!v) return;
  if (v === '__platform') { go('settings'); ui.stab = 'platform'; prefs.stab = 'platform'; render(); return; }
  switchCompany(+v);
});
async function switchCompany(id) {
  if (!await beforeLeaving('switch company')) return;
  WEB.reloading = true;
  const r = await API.account.switchCompany(id);
  if (!r.ok) { WEB.reloading = false; toast(r.message, 'err'); return; }
  savePendingFile(true);
  location.hash = 'overview';
  location.reload();
}

/* ----- live updates ----- */
function startPolling() {
  clearTimeout(WEB.poll);
  const every = () => document.hidden ? 30000 : 4000;
  const tick = async () => { await pollOnce(); WEB.poll = setTimeout(tick, every()); };
  WEB.poll = setTimeout(tick, every());
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { clearTimeout(WEB.poll); tick(); } });
  window.addEventListener('online', () => { clearTimeout(WEB.poll); tick(); });
}
async function pollOnce() {
  if (WEB.polling || !SY.started || WEB.reloading) return;
  WEB.polling = true;
  try {
    const r = await API.data.changes(SY.seq);
    if (!r.ok) return;                                   // offline / signed out: the connection banner says so
    if (SY.epoch != null && r.epoch !== SY.epoch) { WEB.reloading = true; API.emit('reset', {}); return; }
    if (r.accessKey !== WEB.accessKey) { accessChanged(); return; }
    if (r.records && r.records.length) applyRemote(r.records, null);
    if (r.seq > SY.seq) SY.seq = r.seq;
    if (SY.state === 'offline' || SY.state === 'maintenance') { setState('saved'); if (SY.inflight) sendInflight(); else if (SY.dirty || unsavedCount()) flush(); }
  } finally { WEB.polling = false; }
}
async function accessChanged() {
  WEB.reloading = true;
  await waitIdle(4000);
  savePendingFile(true);
  openModal(`<div class="m-head"><div><div class="eyebrow">Access</div><h2>Your access has changed</h2></div></div><p>The administrator changed which projects you can see. Flowlace reloads the data now${unsavedCount() ? '; your unsaved changes are kept and offered again' : ''}.</p><div class="m-actions"><button class="btn primary" data-dact="reload">Reload</button></div>`);
  setTimeout(() => location.reload(), 4000);
}

(async function startWeb() {
  if (await startFromLink()) return;
  const me = await API.auth.me();
  if (me.ok) { bootWeb(me); return; }
  if (me.kind === 'auth') showStart('login');
  else showStart('error', { err: me.message || 'The server did not answer.' });
})();

/* Actions that need a permission are refused before anything changes on screen (the server refuses them anyway). */
const ACT_PERMS = { 'new-project': 'projects.create', 'side-new-project': 'projects.create', 'dup-project': 'projects.create', 'delete-project': 'projects.delete',
  'archive-project': 'projects.archive', 'restore-project': 'projects.archive', 'wf-import': 'workflows.edit', 'wf-save': 'workflows.publish', 'wf-discard': 'workflows.edit',
  'wf-retire': 'workflows.edit', 'wf-restore': 'workflows.edit', 'wf-move': 'workflows.edit', 'load-examples': '*', 'remove-examples': '*', 'clear-examples': '*' };
document.addEventListener('click', e => {
  if (!SY.started || canAll()) return;
  const a = e.target.closest && e.target.closest('[data-act]');
  const need = a && ACT_PERMS[a.dataset.act];
  if (need && !(need === '*' ? canAll() : can(need))) { e.preventDefault(); e.stopImmediatePropagation(); toast(`Your role doesn’t allow this${need === '*' ? '' : ` (${PERM_LABEL[need]})`}.`, 'err'); }
}, true);
