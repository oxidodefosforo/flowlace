/* ---------- web: Settings → Workspace (account, saving, export/import, activity) and Users & access (Master) ----------
   Adapted from Flowlace desktop (d04-workspace-settings.js). Users, invitations and project access are managed only by
   the Master, through admin endpoints the server refuses to anyone else. Company settings are read-only for members. */
const WSD = { me: null, activity: null, admin: null, at: 0, loading: false, test: null, adminErr: null };
const canAdmin = () => isMaster();

async function refreshWSD(force) {
  if (WSD.loading || (!force && Date.now() - WSD.at < 2500)) return;
  WSD.loading = true;
  try {
    const [m, a, ad] = await Promise.all([API.workspace.info(), API.data.activity(30), isMaster() && ui.stab === 'users' ? API.admin.overview() : Promise.resolve(null)]);
    if (m && m.ok) { WSD.me = m; SY.user = m.user; if (m.workspace && SY.ws) SY.ws.name = m.workspace.name; }
    WSD.activity = a && a.ok ? a.activity : WSD.activity;
    if (ad) { if (ad.ok) { WSD.admin = ad; WSD.adminErr = null; } else WSD.adminErr = ad.message; }
  } finally { WSD.loading = false; WSD.at = Date.now(); }
  if (ui.view === 'settings' && ['data', 'users'].includes(ui.stab) && !userIsBusy()) render();
}

function renderSettings() {
  let tab = ui.stab || 'phases';
  if (tab === 'users' && !isMaster()) tab = ui.stab = 'data';
  const tabs = [['phases', 'Phases & milestones'], ['defaults', 'Project defaults'], ['people', 'People'], ['workflow', 'Company workflow'], ['brand', 'Company & appearance'], ['data', 'Workspace & account']].concat(isMaster() ? [['users', 'Users & access']] : []);
  let h = `<div class="pagehead"><h1>Settings</h1></div><div class="tabs" role="tablist">${tabs.map(([v, l]) => `<button role="tab" data-act="stab" data-v="${v}" aria-selected="${tab === v}">${esc(l)}</button>`).join('')}</div>`;
  if (tab === 'data') return h + settingsData();
  if (tab === 'users') return h + settingsUsers();
  const ro = !isMaster() && ['phases', 'defaults', 'people', 'workflow', 'brand'].includes(tab);
  const note = ro ? `<p class="notice ro-note">Only the Master account can change ${tab === 'brand' ? 'the company details and logo (your appearance choice below is personal)' : tab === 'people' ? 'the people list' : 'these company settings'}. You can view them here.</p>` : '';
  if (tab === 'brand') { let b = settingsBrand(); if (ro) b = b.replace('<section class="panelbox"><h2>Company</h2>', '<section class="panelbox ro-box" inert><h2>Company</h2>').replace('<section class="panelbox"><h2>Company logo</h2>', '<section class="panelbox ro-box" inert><h2>Company logo</h2>'); return h + note + b; }
  const inner = tab === 'defaults' ? settingsDefaults() : tab === 'people' ? settingsPeople() : tab === 'workflow' ? settingsWorkflow() : settingsPhases();
  return h + note + (ro ? `<div class="ro-box" inert>${inner}</div>` : inner);
}

function settingsData() {
  setTimeout(() => refreshWSD(), 0);
  const ws = SY.ws || {}, me = SY.user || {}, M = WSD.me;
  const counts = M && M.counts ? `${M.counts.projects || 0} projects · ${M.counts.deliverables || 0} deliverables · ${M.counts.tasks || 0} tasks · ${M.counts.people || 0} people` : '';
  const conn = { connected: '<span class="ok-t">● Connected</span>', connecting: 'Connecting…', offline: '<span class="od">● Disconnected</span>', auth: '<span class="od">Signed out — sign in to save</span>' }[SY.conn && SY.conn.state] || '';
  let h = `<div class="sgrid ws-grid"><section class="panelbox"><h2>Workspace</h2>
    <dl class="defl ws-dl">
      <dt>Name</dt><dd><b>${esc(ws.name || '')}</b> ${isMaster() ? '<button class="btn sm ghost" data-dact="ws-rename">Rename…</button>' : ''}</dd>
      <dt>Server</dt><dd class="mono">${esc(location.host)}${location.protocol !== 'https:' ? ' <span class="od">(not encrypted)</span>' : ''}</dd>
      <dt>Connection</dt><dd>${conn}</dd>
      <dt>Saving</dt><dd>${esc(saveText())}${SY.error && SY.state !== 'saved' ? `<div class="hint od">${esc(SY.error)}</div>` : ''}${unsavedCount() ? `<div class="hint">${plural(unsavedCount(), 'change')} not saved yet</div>` : ''}</dd>
      ${counts ? `<dt>${isMaster() ? 'Contents' : 'You can see'}</dt><dd>${counts}</dd>` : ''}
    </dl>
    ${WSD.test ? `<p class="${WSD.test.ok ? 'note' : 'od'}" role="status">${esc(WSD.test.text)}</p>` : ''}
    <div class="data-actions"><button class="btn ghost" data-dact="ws-test">Test connection</button></div>
    <p class="hint" style="margin-top:8px">Everything is saved on the server as soon as you change it, and appears on any device where you sign in.</p></section>`;

  h += `<section class="panelbox"><h2>My account</h2>
    <dl class="defl ws-dl"><dt>Name</dt><dd><b>${esc(me.name || '')}</b> <button class="btn sm ghost" data-dact="me-name">Change…</button></dd>
      <dt>Email</dt><dd class="mono">${esc(me.email || '')}</dd>
      <dt>Role</dt><dd>${isMaster() ? '<span class="chip c-a">Master</span> full control of every project and setting' : `<span class="chip c-n">Member</span> ${SY.access ? plural(SY.access.size, 'project') : ''} shared with you`}</dd></dl>
    <div class="data-actions"><button class="btn" data-dact="pw-change">Change my password</button><button class="btn ghost" data-dact="sign-out">Sign out</button></div></section>`;

  h += `<section class="panelbox"><h2>Export and import</h2>
    <p class="note">The export is a JSON copy of ${isMaster() ? 'the whole workspace' : 'the projects you can see (and the shared company settings)'}, in the same format as Flowlace desktop, so it can be imported in either version.</p>
    <div class="data-actions"><button class="btn" data-dact="export-json">Download JSON export</button>${isMaster() ? '<button class="btn primary" data-dact="import-json">Import a JSON export…</button>' : ''}</div>
    ${isMaster() ? '<p class="hint" style="margin-top:6px">Imports a Flowlace export (desktop or web): new records are added, nothing is deleted, and it is saved in one step. Server backups are described in the installation guide.</p>' : ''}
    <input type="file" id="imp-file" accept=".json,application/json" hidden></section>`;

  if (isMaster()) {
    const ex = S.projects.filter(p => p.example).length, exNoDates = S.projects.filter(p => p.example).some(p => ppOf(p.id).every(pp => !pp.start && !pp.end));
    h += `<section class="panelbox"><h2>Example data</h2>${ex ? `<p class="note">${plural(ex, 'example project')} loaded, marked <span class="ex">Example</span>. Removing them also removes their phases, deliverables, tasks, and example people who aren’t used elsewhere.</p><div class="data-actions"><button class="btn" data-act="remove-examples">Remove example data</button>${missingExampleTasks().length ? '<button class="btn ghost" data-act="add-example-tasks">Add example tasks</button>' : ''}${exNoDates ? '<button class="btn ghost" data-act="ex-phases">Add example phase dates</button>' : ''}</div>` : `<p class="note">Example projects are only added when you ask for them, and are marked <span class="ex">Example</span> so they never mix with real data unnoticed. Everyone in this workspace will see them.</p><div class="data-actions">${canAdmin() ? '<button class="btn" data-act="load-examples">Load example data</button>' : '<span class="hint">Only administrators can load example data into a Company workspace.</span>'}</div>`}</section>`;
  }

  const act = WSD.activity || [];
  h += `<section class="panelbox span2"><h2>Recent changes</h2><p class="note" style="margin:0 0 8px">Who changed what and when${isMaster() ? '' : ' in your projects'}, as recorded by the server.</p>${act.length ? `<ul class="act-list">${act.map(a => `<li><span class="num">${esc(fmtStamp(a.at))}</span> <b>${esc(a.userName || '—')}</b> ${esc({ create: 'created', update: 'changed', delete: 'deleted', restore: 'restored' }[a.action] || a.action)} ${esc(a.label || a.coll)}</li>`).join('')}</ul>` : '<p class="hint">No changes recorded yet.</p>'}</section>`;
  return h + '</div>';
}

/* ----- Users & access (Master) ----- */
const UA = { q: '' };
function projLabel(p) { return `${p.code ? p.code + ' · ' : ''}${p.name}${p.archived ? ' (archived)' : ''}`; }
function projectChecks(all, sel, name) {
  if (!all.length) return '<p class="hint">There are no projects yet. Create a project first; you can give access later too.</p>';
  return `<div class="ua-tools"><input class="in sm" type="search" placeholder="Filter projects" data-ua-filter aria-label="Filter projects"><button type="button" class="btn sm ghost" data-ua-all="1">Select all</button><button type="button" class="btn sm ghost" data-ua-all="0">None</button></div>
    <div class="ua-list">${all.map(p => `<label class="chk block" data-ua-item="${esc(projLabel(p).toLowerCase())}"><input type="checkbox" name="${name}" value="${esc(p.id)}"${sel.includes(p.id) ? ' checked' : ''}> ${esc(projLabel(p))}</label>`).join('')}</div>`;
}
function settingsUsers() {
  if (!WSD.admin) { setTimeout(() => refreshWSD(true), 0); return `<p class="${WSD.adminErr ? 'od' : 'note'}">${esc(WSD.adminErr || 'Loading users…')}</p>`; }
  setTimeout(() => refreshWSD(), 0);
  const A = WSD.admin, P = A.projects || [], pn = new Map(P.map(p => [p.id, p]));
  const members = A.users.filter(u => u.role !== 'master');
  const nm = ids => ids.map(id => pn.get(id)).filter(Boolean);
  const mailNote = A.mail && A.mail.mode === 'outbox' ? '<p class="notice"><span><b>No email service is configured:</b> invitations are <b>not emailed</b>. After inviting someone, Flowlace shows the link for you to send personally. Password-reset emails can’t be sent either. Set up SMTP in config.php on the server to send them automatically.</span></p>' : '';
  let h = `<div class="sgrid ws-grid">${mailNote ? `<div class="span2">${mailNote}</div>` : ''}
    <section class="panelbox span2"><h2>Invite someone</h2>
    <p class="note" style="margin:0 0 8px">They receive an email with a link to choose their password; their email is their sign-in name. Members see every task of the projects you give them, can update operational information (tasks, deliverables, dates, status, progress, assignees, planned hours) and can’t change settings, workflow definitions, people, users or access. If the person already has an account, they simply get the new projects.</p>
    <form data-dform="invite" class="ua-invite">
      <div class="fgrid">${fld('Email', '<input class="in" type="email" name="email" required maxlength="190" autocomplete="off">')}${fld('Name (optional)', '<input class="in" name="name" maxlength="120" autocomplete="off">')}</div>
      <div class="ua-pick"><div class="lbl">Projects they can access</div>${projectChecks(P, [], 'pid')}</div>
      <p class="err" id="inv-err" role="alert"></p>
      <div class="data-actions"><button class="btn primary">Send invitation</button></div>
    </form></section>`;

  h += `<section class="panelbox span2"><h2>Users</h2><div class="twrap"><table class="tbl ua-tbl"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Projects</th><th>Last sign-in</th><th>Status</th><th class="act"><span class="sr">Actions</span></th></tr></thead><tbody>
    ${A.users.map(u => `<tr data-uid="${u.id}"><td><b>${esc(u.name)}</b></td><td class="mono">${esc(u.email)}</td><td>${u.role === 'master' ? '<span class="chip c-a">Master</span>' : '<span class="chip c-n">Member</span>'}</td>
      <td>${u.role === 'master' ? '<span class="muted">All projects</span>' : (u.projects.length ? `<span title="${esc(nm(u.projects).map(projLabel).join('\n'))}">${plural(u.projects.length, 'project')}</span>` : '<span class="od">None</span>')}</td>
      <td>${u.lastLoginAt ? esc(fmtStamp(u.lastLoginAt)) : '<span class="muted">Never</span>'}</td><td>${u.active ? '<span class="ok-t">Active</span>' : '<span class="od">Deactivated</span>'}</td>
      <td class="act">${u.role === 'master' ? '' : `<button class="btn sm" data-dact="ua-user" data-id="${u.id}">Projects…</button> ${u.active ? `<button class="btn sm ghost" data-dact="ua-deact" data-id="${u.id}">Deactivate</button>` : `<button class="btn sm ghost" data-dact="ua-react" data-id="${u.id}">Reactivate</button>`}`}</td></tr>`).join('')}
    </tbody></table></div></section>`;

  const inv = A.invitations || [];
  h += `<section class="panelbox span2"><h2>Pending invitations</h2>${inv.length ? `<div class="twrap"><table class="tbl ua-tbl"><thead><tr><th>Email</th><th>Projects</th><th>Email status</th><th>Expires</th><th class="act"><span class="sr">Actions</span></th></tr></thead><tbody>
    ${inv.map(i => `<tr><td class="mono">${esc(i.email)}${i.name ? `<div class="hint">${esc(i.name)}</div>` : ''}</td><td>${plural(i.projects.length, 'project')}</td>
      <td>${i.status === 'expired' ? '<span class="od">Expired</span>' : i.status === 'sent' ? `<span class="ok-t">Sent</span> <span class="hint">${esc(fmtStamp(i.sentAt))}</span>` : `<span class="od">Not sent</span>${i.sendError ? `<div class="hint od">${esc(i.sendError)}</div>` : ''}`}</td>
      <td>${esc(fmtStamp(i.expiresAt))}</td><td class="act"><button class="btn sm" data-dact="inv-resend" data-id="${i.id}">Resend</button> <button class="btn sm ghost" data-dact="inv-revoke" data-id="${i.id}">Revoke</button></td></tr>`).join('')}
    </tbody></table></div><p class="hint">Resending creates a new link; the previous one stops working. Accepted invitations disappear from this list.</p>` : '<p class="hint">No pending invitations.</p>'}</section>`;

  h += `<section class="panelbox span2"><h2>Access by project</h2><div class="twrap"><table class="tbl ua-tbl"><thead><tr><th>Project</th><th>Members with access</th><th class="act"><span class="sr">Actions</span></th></tr></thead><tbody>
    ${P.map(p => { const who = members.filter(u => u.projects.includes(p.id)); return `<tr><td><b>${esc(projLabel(p))}</b></td><td>${who.length ? who.map(u => `<span class="chip ${u.active ? 'c-n' : 'c-w'}">${esc(u.name)}</span>`).join(' ') : '<span class="muted">Only the Master</span>'}</td><td class="act"><button class="btn sm" data-dact="ua-proj" data-id="${esc(p.id)}">Members…</button></td></tr>`; }).join('') || '<tr><td colspan="3" class="muted">No projects yet.</td></tr>'}
    </tbody></table></div></section>
    <section class="panelbox"><h2>Email</h2><p class="note">Mode: <b>${A.mail.mode === 'smtp' ? 'SMTP (real emails)' : 'No email service (nothing is sent)'}</b>. The SMTP server and its password are set in config.php on the server, never here.</p>
    <form data-dform="mail-test" class="addrow"><input class="in" type="email" name="to" placeholder="${esc(SY.user.email)}" aria-label="Send a test email to"><button class="btn">Send test email</button></form></section>
    <section class="panelbox"><h2>Security log</h2><p class="note">Sign-ins, invitations, access changes and deactivations.</p><div class="data-actions"><button class="btn" data-dact="ua-audit">Show the latest events</button></div></section>`;
  return h + '</div>';
}

/* Without an email service the Master passes the link on personally. Shown once; it works once and expires. */
function showManualLink(url, email) {
  openModal(`<div class="m-head"><div><div class="eyebrow">Not emailed</div><h2>Send this invitation link${email ? ` to ${esc(email)}` : ''}</h2></div><button type="button" class="x" data-dact="manual-close" aria-label="Close">×</button></div>
    <p>No email service is configured on the server, so Flowlace did not send anything. Copy the link and send it to the person yourself (a private message, not a public channel). It works once, expires in 7 days, and is shown only now — use <b>Resend</b> later to get a new one.</p>
    <input class="in mono" id="manual-link" readonly value="${esc(url)}" style="width:100%">
    <div class="m-actions"><button class="btn ghost" data-dact="manual-close">Close</button><button class="btn primary" data-dact="copy-link">Copy link</button></div>`, { focus: '#manual-link' });
}

function accessModal(kind, id) {
  const A = WSD.admin; if (!A) return;
  if (kind === 'user') {
    const u = A.users.find(x => x.id === +id); if (!u) return;
    openModal(`<form data-dform="ua-user" data-id="${u.id}"><div class="m-head"><div><div class="eyebrow">${esc(u.email)}</div><h2>Projects of ${esc(u.name)}</h2></div><button type="button" class="x" data-act="modal-close" aria-label="Close">×</button></div>
      <p class="note">${esc(u.name)} sees every task of the selected projects and can update their operational information. Removing a project takes effect immediately, also in an open browser.</p>
      ${projectChecks(A.projects, u.projects, 'pid')}<p class="err" id="ua-err" role="alert"></p>
      <div class="m-actions"><button type="button" class="btn ghost" data-act="modal-close">Cancel</button><button class="btn primary">Save access</button></div></form>`);
  } else {
    const p = A.projects.find(x => x.id === id); if (!p) return;
    const ms = A.users.filter(u => u.role !== 'master');
    openModal(`<form data-dform="ua-proj" data-id="${esc(p.id)}"><div class="m-head"><div><div class="eyebrow">Access</div><h2>${esc(projLabel(p))}</h2></div><button type="button" class="x" data-act="modal-close" aria-label="Close">×</button></div>
      ${ms.length ? `<div class="ua-list">${ms.map(u => `<label class="chk block"><input type="checkbox" name="uid" value="${u.id}"${u.projects.includes(p.id) ? ' checked' : ''}> ${esc(u.name)} <span class="muted mono">${esc(u.email)}</span>${u.active ? '' : ' <span class="od">(deactivated)</span>'}</label>`).join('')}</div>` : '<p class="hint">No members yet. Invite someone first.</p>'}
      <p class="err" id="ua-err" role="alert"></p>
      <div class="m-actions"><button type="button" class="btn ghost" data-act="modal-close">Cancel</button>${ms.length ? '<button class="btn primary">Save access</button>' : ''}</div></form>`);
  }
}
document.addEventListener('input', e => {
  const f = e.target.closest && e.target.closest('[data-ua-filter]'); if (!f) return;
  const q = f.value.trim().toLowerCase(), box = f.closest('form') || document;
  box.querySelectorAll('[data-ua-item]').forEach(l => { l.hidden = q && !l.dataset.uaItem.includes(q); });
});
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-ua-all]'); if (!b) return;
  e.preventDefault(); const box = b.closest('form') || document;
  box.querySelectorAll('[data-ua-item]:not([hidden]) input[type=checkbox]').forEach(c => { c.checked = b.dataset.uaAll === '1'; });
});

function infoBox(title, html) { return new Promise(res => { if (confirmResolve) { const r = confirmResolve; confirmResolve = null; r(false); } openModal(`<div class="m-head"><div><h2>${title}</h2></div></div><div class="cmsg">${html}</div><div class="m-actions"><button class="btn primary" data-act="cf-choice" data-v="ok">OK</button></div>`); confirmResolve = () => res(true); }); }
function waitIdle(ms = 8000) { return new Promise(res => { const t0 = Date.now(); const k = setInterval(() => { if ((!SY.inflight && !SY.timer && !SY.dirty) || Date.now() - t0 > ms) { clearInterval(k); res(!SY.inflight && !SY.timer); } }, 60); }); }
function busyModal(title, text) { openModal(`<div class="m-head"><div><h2>${esc(title)}</h2></div></div><p class="busy-p"><span class="spin" aria-hidden="true"></span> ${esc(text)}</p>`); }
async function beforeLeaving(what) {
  if (SY.inflight || SY.timer) await waitIdle(4000);
  const n = unsavedCount();
  if (!n) return true;
  return confirmBox('Some changes are not saved', `${plural(n, 'change')} ${n === 1 ? 'has' : 'have'} not been saved on the server yet (${esc(saveText())}). If you ${what} now, they are kept only in this browser and offered again when you sign in here.`, 'Continue anyway');
}

async function wsAct(a) {
  const act = a.dataset.dact, id = a.dataset.id;
  switch (act) {
    case 'save-status': if (['saved', 'saving'].includes(SY.state)) { go('settings'); ui.stab = 'data'; prefs.stab = 'data'; render(); } else retrySave(); return;
    case 'retry': retrySave(); return;
    case 'discard-unsaved': discardUnsaved(); return;
    case 'sign-in': askSignIn(); return;
    case 'resign-later': signInOpen = false; closeModal(true); return;
    case 'conflicts': openConflicts(); return;
    case 'conflicts-apply': applyConflictChoices(); return;
    case 'conflicts-later': closeModal(true); updateBanner(); return;
    case 'rejected': openRejected(); return;
    case 'rejected-discard': discardRejected(); return;
    case 'modal-close': closeModal(); return;
    case 'reload': if (SY.started) savePendingFile(true); location.reload(); return;
    case 'refresh': refreshWSD(true); return;
    case 'ws-test': {
      WSD.test = { ok: true, text: 'Testing…' }; render();
      const r = await API.workspace.testConnection();
      WSD.test = r.ok ? { ok: true, text: `Connected to ${location.host} in ${r.ms} ms${r.https ? ' over HTTPS' : ' — not encrypted (HTTP)'}; signed in as ${r.user.name}.` } : { ok: false, text: r.message || 'The test failed.' };
      render(); return;
    }
    case 'ws-rename':
      openModal(`<form data-dform="ws-rename"><div class="m-head"><div><h2>Rename workspace</h2></div><button type="button" class="x" data-act="modal-close" aria-label="Close">×</button></div>${fld('Name', `<input class="in" name="name" value="${esc(SY.ws ? SY.ws.name : '')}" maxlength="120" required>`)}<div class="m-actions"><button type="button" class="btn ghost" data-act="modal-close">Cancel</button><button class="btn primary">Rename</button></div></form>`, { focus: 'input[name=name]' });
      return;
    case 'me-name':
      openModal(`<form data-dform="me-name"><div class="m-head"><div><h2>Your name</h2></div><button type="button" class="x" data-act="modal-close" aria-label="Close">×</button></div>${fld('Name', `<input class="in" name="name" value="${esc(SY.user.name)}" maxlength="120" required>`)}<p class="err" id="me-err" role="alert"></p><div class="m-actions"><button type="button" class="btn ghost" data-act="modal-close">Cancel</button><button class="btn primary">Save</button></div></form>`, { focus: 'input[name=name]' });
      return;
    case 'pw-change':
      openModal(`<form data-dform="pw"><div class="m-head"><div><h2>Change my password</h2></div><button type="button" class="x" data-act="modal-close" aria-label="Close">×</button></div><div class="fgrid">${fld('Current password', '<input class="in" type="password" name="current" autocomplete="current-password" required>')}${fld('New password', '<input class="in" type="password" name="password" autocomplete="new-password" minlength="10" required>')}${fld('Repeat the new password', '<input class="in" type="password" name="password2" autocomplete="new-password" minlength="10" required>')}</div><p class="hint">At least 10 characters. Other devices signed in to your account will have to sign in again.</p><p class="err" id="pw-err" role="alert"></p><div class="m-actions"><button type="button" class="btn ghost" data-act="modal-close">Cancel</button><button class="btn primary">Change password</button></div></form>`, { focus: 'input[name=current]' });
      return;
    case 'sign-out': {
      if (!await beforeLeaving('sign out')) return;
      await API.account.signOut(); location.replace(location.pathname); return;
    }
    case 'export-json': exportData(); return;
    case 'import-json': { const f = document.getElementById('imp-file'); if (f) { f.value = ''; f.click(); } return; }
    case 'manual-close': closeModal(true); refreshWSD(true); return;
    case 'copy-link': { const i = document.getElementById('manual-link'); if (!i) return; i.select(); try { await navigator.clipboard.writeText(i.value); toast('Link copied'); } catch (e) { document.execCommand('copy'); toast('Link copied'); } return; }
    case 'ua-user': accessModal('user', id); return;
    case 'ua-proj': accessModal('proj', id); return;
    case 'ua-deact': case 'ua-react': {
      const u = WSD.admin && WSD.admin.users.find(x => x.id === +id); if (!u) return;
      const on = act === 'ua-react';
      if (!on && !await confirmBox(`Deactivate ${esc(u.name)}?`, `${esc(u.email)} is signed out everywhere immediately and can’t sign in until you reactivate the account. Their project access is kept for a possible reactivation. Their work stays in the projects.`, 'Deactivate')) return;
      const r = await API.admin.setActive(u.id, on);
      if (!r.ok) { toast(r.message, 'err'); return; }
      toast(on ? `${u.name} can sign in again` : `${u.name} was deactivated and signed out`); refreshWSD(true); return;
    }
    case 'inv-resend': {
      const r = await API.admin.resend(+id);
      if (!r.ok) toast(r.message, 'err'); else toast(r.mail && r.mail.mode === 'outbox' ? 'New invitation link created (not emailed). The previous link no longer works.' : 'New invitation sent. The previous link no longer works.');
      if (r.manualLink) showManualLink(r.manualLink); else refreshWSD(true);
      return;
    }
    case 'inv-revoke': {
      if (!await confirmBox('Revoke this invitation?', 'The link in the email stops working. You can invite the same address again later.', 'Revoke')) return;
      const r = await API.admin.revoke(+id); if (!r.ok) toast(r.message, 'err'); else toast('Invitation revoked'); refreshWSD(true); return;
    }
    case 'ua-audit': {
      const r = await API.admin.audit(); if (!r.ok) { toast(r.message, 'err'); return; }
      openModal(`<div class="m-head"><div><h2>Security log</h2></div><button type="button" class="x" data-act="modal-close" aria-label="Close">×</button></div><div class="twrap" style="max-height:60vh;overflow:auto"><table class="tbl"><thead><tr><th>When</th><th>Account</th><th>Event</th><th>Detail</th><th>IP</th></tr></thead><tbody>${r.log.map(x => `<tr><td>${esc(fmtStamp(x.at))}</td><td class="mono">${esc(x.email || '—')}</td><td>${esc(x.action)}</td><td>${esc(x.detail || '')}</td><td class="mono">${esc(x.ip || '')}</td></tr>`).join('')}</tbody></table></div>`);
      return;
    }
  }
}

async function wsForm(form) {
  const k = form.dataset.dform, F = form.elements;
  const checked = n => [...form.querySelectorAll(`input[name=${n}]:checked`)].map(c => c.value);
  if (k === 'resign') return submitResign(form);
  if (k === 'ws-rename') { const r = await API.admin.rename(F.name.value.trim()); if (!r.ok) { toast(r.message, 'err'); return; } if (SY.ws) SY.ws.name = r.name; closeModal(true); toast('Workspace renamed'); refreshWSD(true); render(); return; }
  if (k === 'me-name') { const r = await API.account.profile(F.name.value.trim()); if (!r.ok) { document.getElementById('me-err').textContent = r.message; return; } SY.user.name = r.name; closeModal(true); toast('Name changed'); render(); return; }
  if (k === 'pw') {
    const err = document.getElementById('pw-err');
    if (F.password.value !== F.password2.value) { err.textContent = 'The new passwords are different.'; return; }
    const r = await API.account.changePassword(F.current.value, F.password.value);
    if (!r.ok) { err.textContent = r.message; return; }
    closeModal(true); toast('Password changed. Other devices must sign in again.'); return;
  }
  if (k === 'invite') {
    const err = document.getElementById('inv-err'); err.textContent = '';
    const email = F.email.value.trim(), pids = checked('pid');
    if (!email) { err.textContent = 'Enter an email address.'; return; }
    if (!pids.length && !await confirmBox('No projects selected', 'The person will be able to sign in but won’t see any project until you give access. Send the invitation anyway?', 'Send')) return;
    const btn = form.querySelector('button.primary'); btn.disabled = true; btn.textContent = 'Sending…';
    const r = await API.admin.invite(email, F.name.value.trim(), pids);
    btn.disabled = false; btn.textContent = 'Send invitation';
    if (!r.ok) { err.textContent = r.message; refreshWSD(true); return; }
    if (r.existing) toast(r.added ? `${email} already has an account: ${plural(r.added, 'project')} added. ${r.mail && !r.mail.ok ? 'The notification email could not be sent.' : ''}` : `${email} already had access to those projects.`);
    else if (r.mail && r.mail.mode === 'outbox') toast(`Invitation for ${email} created — it was NOT emailed (no email service configured).`);
    else toast(`Invitation sent to ${email}`);
    form.reset();
    if (r.manualLink) showManualLink(r.manualLink, email); else refreshWSD(true);
    return;
  }
  if (k === 'ua-user' || k === 'ua-proj') {
    const r = k === 'ua-user' ? await API.admin.setUserAccess(+form.dataset.id, checked('pid')) : await API.admin.setProjectAccess(form.dataset.id, checked('uid').map(Number));
    if (!r.ok) { document.getElementById('ua-err').textContent = r.message; return; }
    closeModal(true); toast('Access saved'); refreshWSD(true); return;
  }
  if (k === 'mail-test') {
    const r = await API.admin.mailTest(F.to.value.trim());
    if (!r.ok) toast(r.message, 'err'); else toast(r.mail.mode === 'outbox' ? 'Test email saved in the development outbox (not sent).' : 'Test email sent. Check the inbox (and the spam folder).');
  }
}

document.addEventListener('change', e => {
  if (e.target && e.target.id === 'imp-file') {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    if (f.size > 60 * 1024 * 1024) { toast('That file is too large to import.', 'err'); return; }
    const rd = new FileReader();
    rd.onload = () => importText(String(rd.result || ''), { name: f.name });
    rd.onerror = () => toast('The file could not be read.', 'err');
    rd.readAsText(f);
  }
});

const IMP = { replace: false };
/* the hidden creation number (seq) is renumbered by the workspace when two records share it: not a real difference */
function sameButSeq(j, it) { if (!('seq' in it)) return false; const a = JSON.parse(j); delete a.seq; const b = Object.assign({}, it); delete b.seq; return MS.canon(a) === MS.canon(b); }

/* JSON copy of what this user can see, in the Flowlace export format (desktop and web import it). */
function exportData() {
  const json = JSON.stringify({ app: 'alphazeta-project-planner', version: 4, exportedAt: new Date().toISOString(), workspace: SY.ws ? { id: SY.ws.id, name: SY.ws.name } : null, data: S }, null, 2);
  const name = `${(String(SY.ws && SY.ws.name || 'flowlace').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'flowlace')}-export-${dn2iso(todayDN())}.json`;
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  toast(`Downloaded ${name}`);
}

/* Imports a JSON export (HTML version or another workspace) into this workspace: validated, summarised, applied in
   one transaction, without duplicates (same identifier = same record) and without deleting anything. */
async function importText(text, src) {
  if (!isMaster()) { toast('Only the Master can import.', 'err'); return false; }
  let obj; try { obj = JSON.parse(text); } catch (e) { await infoBox('This file can’t be imported', '<p>It is not valid JSON. Export the backup again from the HTML version (Settings → Data &amp; backup → Export backup).</p>'); return false; }
  const d = obj && obj.data ? obj.data : obj;
  const problem = !d || typeof d !== 'object' ? 'It is empty.' : !Array.isArray(d.projects) || !Array.isArray(d.deliverables) || !Array.isArray(d.phases) ? 'Projects, deliverables or phases are missing: it doesn’t look like a Flowlace export.' : d.tasks != null && !Array.isArray(d.tasks) ? 'The task list is damaged.' : null;
  if (problem) { await infoBox('This file can’t be imported', `<p>${problem}</p><p>Nothing was changed.</p>`); return false; }
  if (SY.inflight || SY.timer || unsavedCount()) { await waitIdle(5000); if (unsavedCount()) { toast('Wait until your current changes are saved, then import.', 'err'); return false; } }
  const iss = relIssues(d);
  const nd = normalize(JSON.parse(JSON.stringify(d)));
  const rows = [], plan = [];
  const LBL = { people: 'People', phases: 'Phases', services: 'Disciplines', projects: 'Projects', deliverables: 'Deliverables', tasks: 'Tasks', projectPhases: 'Project phases', projectTeams: 'Project teams', assignments: 'Planned hours', capacityOverrides: 'Capacity changes' };
  let nNew = 0, nSame = 0, nDiff = 0;
  for (const c of MS.COLLECTIONS) {
    let a = 0, s = 0, df = 0;
    for (const it of nd[c] || []) {
      const b = SY.base.get(SKEY(c, it.id));
      if (!b || b.j === null) { a++; plan.push({ c, it, kind: 'new' }); }
      else if (b.j === MS.canon(it) || sameButSeq(b.j, it)) s++;
      else { df++; plan.push({ c, it, kind: 'diff' }); }
    }
    if (a + s + df) rows.push(`<tr><td>${LBL[c] || c}</td><td class="num">${a}</td><td class="num">${s}</td><td class="num">${df}</td></tr>`);
    nNew += a; nSame += s; nDiff += df;
  }
  const singles = MS.SINGLETONS.filter(c => d[c] != null && nd[c] != null);
  const singlePlan = [];
  // an empty workflow standard (a new workspace has one) is simply filled from the file
  const blank = (c, v) => v == null || (c === 'workflow' && !(v.steps || []).length) || (c === 'workflowDraft' && !(v.steps || []).length);
  for (const c of singles) { const b = SY.base.get(SKEY(c, MS.SINGLETON_ID)); const j = MS.canon(nd[c]); if (!b || b.j === null || blank(c, JSON.parse(b.j))) { if (!b || b.j !== j) singlePlan.push({ c, kind: 'new' }); } else if (b.j !== j) singlePlan.push({ c, kind: 'diff' }); }
  // a workspace without projects only has the standard configuration: the file's version is suggested
  const fresh = !S.projects.some(p => SY.base.has(SKEY('projects', p.id)));
  const pv = (Array.isArray(d.views) ? d.views : []).filter(v => v && v.id && !(S.views || []).some(x => x.id === v.id));
  const pf = (Array.isArray(d.favorites) ? d.favorites : []).filter(v => v && v.id && !(S.favorites || []).some(x => x.id === v.id));
  if (!nNew && !nDiff && !singlePlan.length && !pv.length && !pf.length) {
    await infoBox('Nothing to import', `<p>Everything in <span class="mono">${esc(src && src.name || 'the file')}</span> is already in this workspace (${plural(nSame, 'record')} with the same identifiers and content). Nothing was changed.</p>`);
    return false;
  }
  const html = `<p><span class="mono">${esc(src && src.name || 'Pasted text')}</span>${obj.exportedAt ? `, exported ${esc(fmtStamp(obj.exportedAt))}` : ''}${obj.app ? ` from ${obj.app === 'alphazeta-project-planner' ? 'Flowlace' : esc(obj.app)}` : ''}.</p>
    <div class="twrap"><table class="tbl imp-tbl"><thead><tr><th></th><th class="num">New</th><th class="num">Already here</th><th class="num">Different here</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>
    ${singlePlan.length ? `<p class="note">Settings in the file: ${singlePlan.map(s => `${MS.recordLabel(s.c, null)}${s.kind === 'diff' ? ' (different here)' : ''}`).join(', ')}.</p>` : ''}
    ${pv.length || pf.length ? `<p class="note">${plural(pv.length, 'saved view')} and ${plural(pf.length, 'favorite')} are added to <b>your</b> personal views.</p>` : ''}
    ${iss.length ? `<p class="warnt"><b>${plural(iss.length, 'broken link')} in the file</b> (repaired while importing): ${iss.slice(0, 4).map(esc).join('; ')}${iss.length > 4 ? '…' : ''}</p>` : ''}
    ${nDiff || singlePlan.some(s => s.kind === 'diff') ? `<fieldset class="imp-opt"><legend>Records that exist here with different content</legend><label class="chk block"><input type="radio" name="imp-diff" value="keep" data-dchg="imp-diff"${fresh ? '' : ' checked'}> Keep the version in this workspace${fresh ? '' : ' (recommended)'}</label><label class="chk block"><input type="radio" name="imp-diff" value="replace" data-dchg="imp-diff"${fresh ? ' checked' : ''}> Replace it with the version in the file${fresh ? ' (recommended: this workspace has no projects yet, only the standard phases and disciplines)' : ''}</label></fieldset>` : ''}
    <p class="hint">Records that are only in this workspace are never deleted. Everything is saved in one step: if any part fails, nothing is imported. Everyone connected sees the result.</p>`;
  IMP.replace = fresh;
  const ok = await choiceBox('Import this file?', html, [{ v: 'go', l: 'Import', c: 'primary' }]);
  if (ok !== 'go') return false;
  const replace = IMP.replace;
  const before = JSON.stringify(S);
  let added = 0, replaced = 0;
  for (const p of plan) { if (p.kind === 'new' || replace) { localPut(p.c, p.it.id, p.it); p.kind === 'new' ? added++ : replaced++; } }
  for (const s of singlePlan) if (s.kind === 'new' || replace) S[s.c] = nd[s.c];
  if (pv.length) S.views.push(...pv); if (pf.length) S.favorites.push(...pf);
  // make the merged data consistent the same way the application does on load
  S = normalize(JSON.parse(JSON.stringify(S)));
  if (!S.workflow) S.workflow = emptyStd();
  busyModal('Importing', 'Saving in the workspace…');
  const { ops, sent } = buildOps();
  SY.inflight = { opId: newOpId(), ops, sent }; SY.dirty = false; clearTimeout(SY.timer); SY.timer = null;
  await sendInflight();
  closeModal(true);
  if (SY.state === 'saved') {
    schedulePersonal(); render();
    toast(`Imported: ${plural(added, 'new record')}${replaced ? `, ${replaced} replaced` : ''}${nSame ? `, ${nSame} already here` : ''}`);
    return true;
  }
  if (SY.state === 'failed') {
    // nothing was applied in the workspace (one transaction): go back to what was there before
    S = JSON.parse(before); SY.rejected = null; SY.inflight = null; setState('saved'); render();
    toast('The import failed and nothing was changed: ' + (SY.error || ''), 'err');
  }
  render(); return false;
}


document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('[data-dact]'); if (a && !a.closest('#ms-start')) { e.preventDefault(); wsAct(a); } });
document.addEventListener('submit', e => { const f = e.target.closest && e.target.closest('form[data-dform]'); if (f) { e.preventDefault(); e.stopPropagation(); wsForm(f); } }, true);
document.addEventListener('change', e => { const el = e.target.closest && e.target.closest('[data-dchg]'); if (el && el.dataset.dchg === 'imp-diff') IMP.replace = el.value === 'replace' && el.checked; });
