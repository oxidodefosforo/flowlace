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

async function bootWeb(meRes) {
  const snap = await API.data.snapshot();
  if (!snap.ok) { if (snap.kind === 'auth') showStart('login'); else showStart('error', { err: snap.message }); return; }
  const ps = await API.data.getUserState();
  SY.user = meRes.user; SY.isAdmin = meRes.user.role === 'master';
  SY.access = Array.isArray(meRes.user.projects) ? new Set(meRes.user.projects) : null;
  SY.ws = Object.assign({}, snap.workspace); SY.conn = { state: 'connected' };
  WEB.accessKey = snap.accessKey;
  document.body.classList.toggle('is-member', !SY.isAdmin);
  document.body.classList.toggle('is-master', SY.isAdmin);
  const empty = loadFromSnapshot(snap, ps && ps.ok ? ps.data : null);
  memberAdoptLocal();
  PS.last = JSON.stringify({ v: 1, prefs, views: S.views || [], favorites: S.favorites || [] });
  wfBoot(); applyTheme();
  ui.stab = prefs.stab || 'phases'; ui.phOpen = new Set(Array.isArray(prefs.phOpen) ? prefs.phOpen : []);
  hideStart();
  API.setConn('connected');
  setState('saved');
  route();
  if (empty && SY.isAdmin) save();        // the standard configuration of a new workspace is saved once
  const t = sessionStorageSafe('ms-toast'); if (t) { toast(t); sessionStorageSafe('ms-toast', null); }
  if (!SY.isAdmin && SY.access && !SY.access.size) toast('No project has been shared with you yet. Ask the administrator for access.');
  offerPending();
  startPolling();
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

/* Members: structure actions are refused before anything changes on screen (the server refuses them anyway). */
const MASTER_ONLY_ACTS = new Set(['new-project', 'side-new-project', 'dup-project', 'delete-project', 'archive-project', 'restore-project', 'wf-import', 'load-examples', 'remove-examples']);
document.addEventListener('click', e => {
  if (!SY.started || isMaster()) return;
  const a = e.target.closest && e.target.closest('[data-act]');
  if (a && MASTER_ONLY_ACTS.has(a.dataset.act)) { e.preventDefault(); e.stopImmediatePropagation(); toast('Only the Master can create, archive or delete projects and import workflows.', 'err'); }
}, true);
