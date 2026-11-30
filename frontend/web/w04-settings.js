/* ---------- web: Settings → Workspace & account, Users & Invitations, Roles & Permissions, Platform ----------
   Adapted from Flowlace desktop (d04-workspace-settings.js). Every tab and button follows the permissions of the
   person's role IN THE CURRENT COMPANY; the server checks the same permissions on every request. */
const WSD = { me: null, activity: null, admin: null, at: 0, loading: false, test: null, adminErr: null, plat: null, platErr: null };
const canAdmin = () => canAll();

async function refreshWSD(force) {
  if (WSD.loading || (!force && Date.now() - WSD.at < 2500)) return;
  WSD.loading = true;
  try {
    const [m, a, ad, pl] = await Promise.all([API.workspace.info(), API.data.activity(30),
      ui.stab === 'users' && can('users.view') ? API.company.overview() : Promise.resolve(null),
      ui.stab === 'platform' && SY.user && SY.user.platformOwner ? API.platform.overview() : Promise.resolve(null)]);
    if (m && m.ok) { WSD.me = m; if (m.workspace && SY.ws) SY.ws.name = m.workspace.name; if (m.accessKey && WEB.accessKey && m.accessKey !== WEB.accessKey) accessChanged(); }
    WSD.activity = a && a.ok ? a.activity : WSD.activity;
    if (ad) { if (ad.ok) { WSD.admin = ad; WSD.adminErr = null; } else WSD.adminErr = ad.message; }
    if (pl) { if (pl.ok) { WSD.plat = pl; WSD.platErr = null; } else WSD.platErr = pl.message; }
  } finally { WSD.loading = false; WSD.at = Date.now(); }
  if (ui.view === 'settings' && ['data', 'users', 'platform'].includes(ui.stab) && !userIsBusy()) render();
}

function settingsTabs() {
  return [['phases', 'Phases & milestones'], ['defaults', 'Project defaults'], ['people', 'People'], ['workflow', 'Company workflow'], ['brand', 'Company & appearance'], ['data', 'Workspace & account']]
    .concat(can('users.view') ? [['users', 'Users & Invitations']] : [])
    .concat(can('users.view') || can('roles.manage') ? [['roles', 'Roles & Permissions']] : [])
    .concat(SY.user && SY.user.platformOwner ? [['platform', 'Platform']] : []);
}
function renderSettings() {
  const tabs = settingsTabs();
  let tab = ui.stab || 'phases';
  if (!tabs.some(t => t[0] === tab)) tab = ui.stab = 'data';
  let h = `<div class="pagehead"><h1>Settings</h1><span class="muted">${esc(SY.company ? SY.company.name : '')}</span></div><div class="tabs" role="tablist">${tabs.map(([v, l]) => `<button role="tab" data-act="stab" data-v="${v}" aria-selected="${tab === v}">${esc(l)}</button>`).join('')}</div>`;
  if (tab === 'data') return h + settingsData();
  if (tab === 'users') return h + settingsUsers();
  if (tab === 'roles') return h + settingsRoles();
  if (tab === 'platform') return h + settingsPlatform();
  const need = { phases: 'company.settings', defaults: 'company.settings', brand: 'company.settings', people: 'resources.manage' }[tab];
  if (tab === 'workflow') {
    const e = can('workflows.edit'), l = can('workflows.layout'), p = can('workflows.publish');
    const inner = settingsWorkflow();
    if (!e && !l && !p) return h + `<p class="notice ro-note"><span>Your role can view the company workflow but not change it.</span></p><div class="ro-box" inert>${inner}</div>`;
    const parts = [e && 'edit steps and dependencies', l && 'edit diagram layouts', p && 'publish the workflow to projects'].filter(Boolean);
    const not = [!e && 'edit steps', !l && 'move cards or edit layouts', !p && 'publish'].filter(Boolean);
    return h + (canAll() ? '' : `<p class="notice"><span>Your role can ${parts.join(', ')}${not.length ? `; it can’t ${not.join(' or ')}` : ''}.</span></p>`) + inner;
  }
  const ro = need && !can(need);
  const note = ro ? `<p class="notice ro-note"><span>Your role can’t change ${tab === 'brand' ? 'the company details and logo (your appearance choice below is personal)' : tab === 'people' ? 'the people list' : 'these company settings'}: “${esc(PERM_LABEL[need])}” is needed. You can view them here.</span></p>` : '';
  if (tab === 'brand') { let b = settingsBrand(); if (ro) b = b.replace('<section class="panelbox"><h2>Company</h2>', '<section class="panelbox ro-box" inert><h2>Company</h2>').replace('<section class="panelbox"><h2>Company logo</h2>', '<section class="panelbox ro-box" inert><h2>Company logo</h2>'); return h + note + b; }
  const inner = tab === 'defaults' ? settingsDefaults() : tab === 'people' ? settingsPeople() : settingsPhases();
  return h + note + (ro ? `<div class="ro-box" inert>${inner}</div>` : inner);
}

function settingsData() {
  setTimeout(() => refreshWSD(), 0);
  const ws = SY.ws || {}, me = SY.user || {}, M = WSD.me, via = SY.membership && SY.membership.viaPlatform;
  const counts = M && M.counts ? `${M.counts.projects || 0} projects · ${M.counts.deliverables || 0} deliverables · ${M.counts.tasks || 0} tasks · ${M.counts.people || 0} people` : '';
  const conn = { connected: '<span class="ok-t">● Connected</span>', connecting: 'Connecting…', offline: '<span class="od">● Disconnected</span>', auth: '<span class="od">Signed out — sign in to save</span>' }[SY.conn && SY.conn.state] || '';
  let h = `<div class="sgrid ws-grid"><section class="panelbox"><h2>Company</h2>
    <dl class="defl ws-dl">
      <dt>Name</dt><dd><b>${esc(ws.name || '')}</b> ${can('company.settings') ? '<button class="btn sm ghost" data-dact="ws-rename">Rename…</button>' : ''}</dd>
      <dt>Your role</dt><dd>${via ? '<span class="chip c-a">Platform Owner</span> full access (you are not a member of this company)' : `<span class="chip ${canAll() ? 'c-a' : 'c-n'}">${esc(SY.membership ? SY.membership.roleName : '')}</span>${SY.access ? ` · ${plural(SY.access.size, 'project')} shared with you` : ' · every project'}`}</dd>
      <dt>Server</dt><dd class="mono">${esc(location.host)}${location.protocol !== 'https:' ? ' <span class="od">(not encrypted)</span>' : ''}</dd>
      <dt>Connection</dt><dd>${conn}</dd>
      <dt>Saving</dt><dd>${esc(saveText())}${SY.error && SY.state !== 'saved' ? `<div class="hint od">${esc(SY.error)}</div>` : ''}${unsavedCount() ? `<div class="hint">${plural(unsavedCount(), 'change')} not saved yet</div>` : ''}</dd>
      ${counts ? `<dt>${SY.access ? 'You can see' : 'Contents'}</dt><dd>${counts}</dd>` : ''}
    </dl>
    ${WSD.test ? `<p class="${WSD.test.ok ? 'note' : 'od'}" role="status">${esc(WSD.test.text)}</p>` : ''}
    <div class="data-actions"><button class="btn ghost" data-dact="ws-test">Test connection</button></div>
    <p class="hint" style="margin-top:8px">Everything is saved on the server as soon as you change it, and appears on any device where you sign in.</p></section>`;

  h += `<section class="panelbox"><h2>My account</h2>
    <dl class="defl ws-dl"><dt>Name</dt><dd><b>${esc(me.name || '')}</b> <button class="btn sm ghost" data-dact="me-name">Change…</button></dd>
      <dt>Email</dt><dd class="mono">${esc(me.email || '')}</dd>
      ${me.platformOwner ? '<dt>Platform</dt><dd><span class="chip c-a">Platform Owner</span></dd>' : ''}
      ${(SY.companies || []).length > 1 ? `<dt>Companies</dt><dd>${SY.companies.map(c => esc(c.name) + ` <span class="muted">(${esc(c.role)})</span>`).join(', ')}</dd>` : ''}</dl>
    <div class="data-actions"><button class="btn" data-dact="pw-change">Change my password</button><button class="btn ghost" data-dact="sign-out">Sign out</button></div></section>`;

  if (can('data.export') || can('data.import')) h += `<section class="panelbox"><h2>Export and import</h2>
    <p class="note">The export is a JSON copy of ${SY.access ? 'the projects you can see (and the company settings)' : 'the whole company workspace'}, in the same format as Flowlace desktop.</p>
    <div class="data-actions">${can('data.export') ? '<button class="btn" data-dact="export-json">Download JSON export</button>' : ''}${can('data.import') ? '<button class="btn primary" data-dact="import-json">Import a JSON export…</button>' : ''}</div>
    ${can('data.import') ? '<p class="hint" style="margin-top:6px">New records are added, nothing is deleted, and it is saved in one step. Each change still needs its own permission.</p>' : ''}
    <input type="file" id="imp-file" accept=".json,application/json" hidden></section>`;

  if (canAll()) {
    const ex = S.projects.filter(p => p.example).length;
    h += `<section class="panelbox"><h2>Example data</h2>${ex ? `<p class="note">${plural(ex, 'example project')} loaded, marked <span class="ex">Example</span>.</p><div class="data-actions"><button class="btn" data-act="clear-examples">Remove example data…</button></div>` : '<p class="note">Load a few example projects to try Flowlace. They are marked <span class="ex">Example</span> and can be removed in one step. Everyone in this company will see them.</p><div class="data-actions"><button class="btn" data-act="load-examples">Load example data</button></div>'}</section>`;
  }

  const act = WSD.activity || [];
  h += `<section class="panelbox span2"><h2>Recent changes</h2><p class="note" style="margin:0 0 8px">Who changed what and when${SY.access ? ' in your projects' : ''}, as recorded by the server.</p>${act.length ? `<ul class="act-list">${act.map(a => `<li><span class="num">${esc(fmtStamp(a.at))}</span> <b>${esc(a.userName || '—')}</b> ${esc({ create: 'created', update: 'changed', delete: 'deleted', restore: 'restored' }[a.action] || a.action)} ${esc(a.label || a.coll)}</li>`).join('')}</ul>` : '<p class="hint">No changes recorded yet.</p>'}</section>`;
  return h + '</div>';
}

/* ----- Users & Invitations ----- */
function projLabel(p) { return `${p.code ? p.code + ' · ' : ''}${p.name}${p.archived ? ' (archived)' : ''}`; }
function projectChecks(all, sel, name) {
  if (!all.length) return '<p class="hint">There are no projects you can give access to yet.</p>';
  return `<div class="ua-tools"><input class="in sm" type="search" placeholder="Filter projects" data-ua-filter aria-label="Filter projects"><button type="button" class="btn sm ghost" data-ua-all="1">Select all</button><button type="button" class="btn sm ghost" data-ua-all="0">None</button></div>
    <div class="ua-list">${all.map(p => `<label class="chk block" data-ua-item="${esc(projLabel(p).toLowerCase())}"><input type="checkbox" name="${name}" value="${esc(p.id)}"${sel.includes(p.id) ? ' checked' : ''}> ${esc(projLabel(p))}</label>`).join('')}</div>`;
}
/* roles this person may give: never more permissions than they have; the owner role only by owners */
function assignableRoles(roles) { return roles.filter(r => r.protected ? canAll() : r.perms.every(can)); }
function roleOptions(roles, sel) { return assignableRoles(roles).map(r => `<option value="${r.id}"${r.id === sel ? ' selected' : ''}>${esc(r.name)}</option>`).join(''); }

function settingsUsers() {
  if (!WSD.admin) { setTimeout(() => refreshWSD(true), 0); return `<p class="${WSD.adminErr ? 'od' : 'note'}">${esc(WSD.adminErr || 'Loading users…')}</p>`; }
  setTimeout(() => refreshWSD(), 0);
  const A = WSD.admin, P = A.projects || [], pn = new Map(P.map(p => [p.id, p])), can2 = A.can, roles = A.roles || [], rn = new Map(roles.map(r => [r.id, r]));
  const members = A.members.filter(u => !u.owner);
  const nm = ids => ids.map(id => pn.get(id)).filter(Boolean);
  const people = S.people.slice().sort((a, b) => a.name.localeCompare(b.name));
  const mailNote = A.mail && A.mail.mode === 'outbox' ? '<p class="notice"><span><b>No email service is configured:</b> invitations are <b>not emailed</b>. After inviting someone, Flowlace shows the link for you to send personally. Password-reset emails can’t be sent either.</span></p>' : '';
  let h = `<div class="sgrid ws-grid">${mailNote ? `<div class="span2">${mailNote}</div>` : ''}`;
  if (can2.invite) {
    const def = (roles.find(r => r.presetKey === 'task_editor' && assignableRoles(roles).includes(r)) || assignableRoles(roles).find(r => !r.protected) || {}).id;
    h += `<section class="panelbox span2"><h2>Invite someone to ${esc(A.company.name)}</h2>
    <p class="note" style="margin:0 0 8px">They receive a link to choose their password; their email is their sign-in name. If the person already has a Flowlace account (in this or another company), they get the membership and projects directly, with their usual password.</p>
    <form data-dform="invite" class="ua-invite">
      <div class="fgrid">${fld('Email', '<input class="in" type="email" name="email" required maxlength="190" autocomplete="off">')}${fld('Name (optional)', '<input class="in" name="name" maxlength="120" autocomplete="off">')}
      ${fld('Role in this company', `<select class="in" name="roleId" data-inv-role>${roleOptions(roles, def)}</select>`)}</div>
      <div class="ua-pick" data-inv-projects><div class="lbl">Projects they can access</div>${projectChecks(P, [], 'pid')}</div>
      <p class="hint" data-inv-owner hidden>Company Owners see every project of the company.</p>
      <p class="err" id="inv-err" role="alert"></p>
      <div class="data-actions"><button class="btn primary">Send invitation</button></div>
    </form></section>`;
  }
  h += `<section class="panelbox span2"><h2>Members</h2><div class="twrap"><table class="tbl ua-tbl"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Projects</th><th>Person (assignee)</th><th>Last sign-in</th><th>Status</th><th class="act"><span class="sr">Actions</span></th></tr></thead><tbody>
    ${A.members.map(u => {
      const r = rn.get(u.roleId), roleEditable = can2.manage && !u.self && (u.owner ? canAll() : (r ? r.perms.every(can) : false));
      const status = u.status === 'active' ? '<span class="ok-t">Active</span>' : u.status === 'inactive' ? '<span class="od">Deactivated here</span>' : '<span class="od">Account disabled</span>';
      return `<tr data-uid="${u.id}"><td><b>${esc(u.name)}</b>${u.self ? ' <span class="muted">(you)</span>' : ''}</td><td class="mono">${esc(u.email)}</td>
      <td>${roleEditable ? `<select class="in sm" data-ua-role="${u.id}" aria-label="Role of ${esc(u.name)}">${roleOptions(roles, u.roleId)}</select>` : `<span class="chip ${u.owner ? 'c-a' : 'c-n'}">${esc(u.roleName)}</span>`}</td>
      <td>${u.owner ? '<span class="muted">All projects</span>' : (u.projects.length ? `<span title="${esc(nm(u.projects).map(projLabel).join('\n'))}">${plural(u.projects.length, 'project')}</span>` : '<span class="od">None</span>')}${can2.access && !u.owner ? ` <button class="btn sm ghost" data-dact="ua-user" data-id="${u.id}">Edit…</button>` : ''}</td>
      <td>${can2.manage ? `<select class="in sm" data-ua-person="${u.id}" aria-label="Person linked to ${esc(u.name)}"><option value="">— not linked —</option>${people.map(p => `<option value="${esc(p.id)}"${u.person && u.person.id === p.id ? ' selected' : ''}${p.userId && p.userId !== u.id ? ' disabled' : ''}>${esc(p.name)}</option>`).join('')}</select>` : esc(u.person ? u.person.name : '—')}</td>
      <td>${u.lastLoginAt ? esc(fmtStamp(u.lastLoginAt)) : '<span class="muted">Never</span>'}</td><td>${status}</td>
      <td class="act">${can2.manage && !u.self && (!u.owner || canAll()) ? (u.status === 'active' ? `<button class="btn sm ghost" data-dact="ua-deact" data-id="${u.id}">Deactivate</button>` : u.status === 'inactive' ? `<button class="btn sm ghost" data-dact="ua-react" data-id="${u.id}">Reactivate</button>` : '') : ''}</td></tr>`; }).join('')}
    </tbody></table></div><p class="hint">Deactivating someone here only affects this company: their account and other companies are untouched. A company always keeps at least one active Company Owner. The person linked to an account is the one their tasks are assigned to.</p></section>`;

  const inv = A.invitations || [];
  h += `<section class="panelbox span2"><h2>Pending invitations</h2>${inv.length ? `<div class="twrap"><table class="tbl ua-tbl"><thead><tr><th>Email</th><th>Role</th><th>Projects</th><th>Email status</th><th>Expires</th><th class="act"><span class="sr">Actions</span></th></tr></thead><tbody>
    ${inv.map(i => `<tr><td class="mono">${esc(i.email)}${i.name ? `<div class="hint">${esc(i.name)}</div>` : ''}</td><td>${esc((rn.get(i.roleId) || {}).name || '—')}</td><td>${plural(i.projects.length, 'project')}</td>
      <td>${i.status === 'expired' ? '<span class="od">Expired</span>' : i.status === 'sent' ? `<span class="ok-t">Sent</span> <span class="hint">${esc(fmtStamp(i.sentAt))}</span>` : `<span class="od">Not sent</span>${i.sendError ? `<div class="hint od">${esc(i.sendError)}</div>` : ''}`}</td>
      <td>${esc(fmtStamp(i.expiresAt))}</td><td class="act">${can2.invite ? `<button class="btn sm" data-dact="inv-resend" data-id="${i.id}">Resend</button> <button class="btn sm ghost" data-dact="inv-revoke" data-id="${i.id}">Revoke</button>` : ''}</td></tr>`).join('')}
    </tbody></table></div><p class="hint">Resending creates a new link; the previous one stops working.</p>` : '<p class="hint">No pending invitations.</p>'}</section>`;

  if (can2.access) h += `<section class="panelbox span2"><h2>Access by project</h2><div class="twrap"><table class="tbl ua-tbl"><thead><tr><th>Project</th><th>Members with access</th><th class="act"><span class="sr">Actions</span></th></tr></thead><tbody>
    ${P.map(p => { const who = members.filter(u => u.projects.includes(p.id)); return `<tr><td><b>${esc(projLabel(p))}</b></td><td>${who.length ? who.map(u => `<span class="chip ${u.status === 'active' ? 'c-n' : 'c-w'}">${esc(u.name)}</span>`).join(' ') : '<span class="muted">Only the Company Owners</span>'}</td><td class="act"><button class="btn sm" data-dact="ua-proj" data-id="${esc(p.id)}">Members…</button></td></tr>`; }).join('') || '<tr><td colspan="3" class="muted">No projects yet.</td></tr>'}
    </tbody></table></div></section>`;
  if (can2.invite) h += `<section class="panelbox"><h2>Email</h2><p class="note">Mode: <b>${A.mail.mode === 'smtp' ? 'SMTP (real emails)' : 'No email service (nothing is sent)'}</b>. The mail server is configured on the server, never here.</p>
    <form data-dform="mail-test" class="addrow"><input class="in" type="email" name="to" placeholder="${esc(SY.user.email)}" aria-label="Send a test email to"><button class="btn">Send test email</button></form></section>`;
  if (can('company.audit')) h += `<section class="panelbox"><h2>Security log</h2><p class="note">Invitations, roles, permissions, access changes and deactivations in this company.</p><div class="data-actions"><button class="btn" data-dact="ua-audit">Show the latest events</button></div></section>`;
  return h + '</div>';
}

/* Without an email service the inviter passes the link on personally. Shown once; it works once and expires. */
function showManualLink(url, email, title, text) {
  openModal(`<div class="m-head"><div><div class="eyebrow">${esc(title ? 'Link' : 'Not emailed')}</div><h2>${esc(title || 'Send this invitation link' + (email ? ` to ${email}` : ''))}</h2></div><button type="button" class="x" data-dact="manual-close" aria-label="Close">×</button></div>
    <p>${text || 'No email service is configured on the server, so Flowlace did not send anything. Copy the link and send it to the person yourself (a private message, not a public channel). It works once, expires in 7 days, and is shown only now — use <b>Resend</b> later to get a new one.'}</p>
    <input class="in mono" id="manual-link" readonly value="${esc(url)}" style="width:100%">
    <div class="m-actions"><button class="btn ghost" data-dact="manual-close">Close</button><button class="btn primary" data-dact="copy-link">Copy link</button></div>`, { focus: '#manual-link' });
}

function accessModal(kind, id) {
  const A = WSD.admin; if (!A) return;
  if (kind === 'user') {
    const u = A.members.find(x => x.id === +id); if (!u) return;
    openModal(`<form data-dform="ua-user" data-id="${u.id}"><div class="m-head"><div><div class="eyebrow">${esc(u.email)}</div><h2>Projects of ${esc(u.name)}</h2></div><button type="button" class="x" data-act="modal-close" aria-label="Close">×</button></div>
      <p class="note">${esc(u.name)} sees every task of the selected projects; what they can change depends on their role (${esc(u.roleName)}). Changes take effect immediately, also in an open browser.</p>
      ${projectChecks(A.projects, u.projects, 'pid')}<p class="err" id="ua-err" role="alert"></p>
      <div class="m-actions"><button type="button" class="btn ghost" data-act="modal-close">Cancel</button><button class="btn primary">Save access</button></div></form>`);
  } else {
    const p = A.projects.find(x => x.id === id); if (!p) return;
    const ms = A.members.filter(u => !u.owner);
    openModal(`<form data-dform="ua-proj" data-id="${esc(p.id)}"><div class="m-head"><div><div class="eyebrow">Access</div><h2>${esc(projLabel(p))}</h2></div><button type="button" class="x" data-act="modal-close" aria-label="Close">×</button></div>
      ${ms.length ? `<div class="ua-list">${ms.map(u => `<label class="chk block"><input type="checkbox" name="uid" value="${u.id}"${u.projects.includes(p.id) ? ' checked' : ''}> ${esc(u.name)} <span class="muted">${esc(u.roleName)}</span>${u.status === 'active' ? '' : ' <span class="od">(deactivated)</span>'}</label>`).join('')}</div>` : '<p class="hint">No members other than Company Owners yet.</p>'}
      <p class="hint">Company Owners always see every project.</p><p class="err" id="ua-err" role="alert"></p>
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
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.matches && t.matches('[data-inv-role]')) {
    const r = WSD.admin && WSD.admin.roles.find(x => x.id === +t.value), f = t.closest('form');
    f.querySelector('[data-inv-projects]').hidden = !!(r && r.protected); f.querySelector('[data-inv-owner]').hidden = !(r && r.protected);
  }
  if (t.matches && t.matches('[data-ua-role]')) {
    const u = WSD.admin.members.find(x => x.id === +t.dataset.uaRole), r = WSD.admin.roles.find(x => x.id === +t.value);
    if (!u || !r) return;
    if (r.protected && !await confirmBox(`Make ${esc(u.name)} a Company Owner?`, 'Company Owners have every permission in this company and see every project.', 'Make owner')) { t.value = u.roleId; return; }
    const res = await API.company.setRole(u.id, r.id);
    if (!res.ok) { toast(res.message, 'err'); t.value = u.roleId; return; }
    toast(`${u.name} is now ${r.name}`); refreshWSD(true);
  }
  if (t.matches && t.matches('[data-ua-person]')) {
    const res = await API.company.linkPerson(+t.dataset.uaPerson, t.value || null);
    if (!res.ok) toast(res.message, 'err'); else toast(t.value ? 'Person linked' : 'Person unlinked');
    refreshWSD(true);
  }
});

/* ----- Roles & Permissions (company roles; also used for the platform's default roles) ----- */
const RP = { scope: 'company', roles: null, err: null, sel: null, draft: null, q: '', loading: false, canEdit: false, tplDirty: false };
async function loadRoles(force) {
  if (RP.loading || (RP.roles && !force)) return;
  RP.loading = true;
  const r = await API.company.roles();
  RP.loading = false;
  if (!r.ok) { RP.err = r.message; render(); return; }
  RP.roles = r.roles; RP.canEdit = r.canEdit; RP.err = null;
  if (!RP.roles.some(x => x.id === RP.sel)) RP.sel = (RP.roles.find(x => !x.protected) || RP.roles[0]).id;
  RP.draft = null;
  if (ui.view === 'settings' && ui.stab === 'roles') render();
}
function rpRole() { return (RP.roles || []).find(r => r.id === RP.sel) || null; }
function rpDraft() {
  const r = rpRole(); if (!r) return null;
  if (!RP.draft || RP.draft.id !== r.id) RP.draft = { id: r.id, name: r.name, description: r.description || '', perms: new Set(r.perms) };
  return RP.draft;
}
function rpDirty() { const r = rpRole(), d = RP.draft; if (!r || !d || d.id !== r.id) return false; return d.description !== (r.description || '') || [...d.perms].sort().join() !== r.perms.slice().sort().join(); }
const REQUIRES = Object.fromEntries(PERMS.groups.flatMap(g => g.perms.map(p => [p.key, p.requires || []])));
const NEEDED_BY = k => Object.keys(REQUIRES).filter(x => REQUIRES[x].includes(k));
function permEditor(perms, opts) {
  const q = RP.q.trim().toLowerCase(), locked = opts.locked, mineOnly = !opts.all;
  return `<div class="rp-groups">${PERMS.groups.map(g => {
    const items = g.perms.filter(p => !q || (p.label + ' ' + (p.hint || '') + ' ' + g.label + ' ' + p.key).toLowerCase().includes(q));
    if (!items.length) return '';
    const allOn = g.perms.every(p => perms.has(p.key));
    return `<div class="rp-group"><h3><label><input type="checkbox" data-rp-group="${g.key}"${allOn ? ' checked' : ''}${locked ? ' disabled' : ''}> ${esc(g.label)}</label></h3>
      ${items.map(p => {
        const mineMissing = mineOnly && !can(p.key), req = (p.requires || []).map(k => PERM_LABEL[k]), by = NEEDED_BY(p.key).filter(k => perms.has(k)).map(k => PERM_LABEL[k]);
        return `<label class="rp-perm${req.length ? ' dep' : ''}"><input type="checkbox" data-rp-perm="${p.key}"${perms.has(p.key) ? ' checked' : ''}${locked || mineMissing ? ' disabled' : ''}>
          <span>${esc(p.label)}${p.hint ? `<span class="rp-hint">${esc(p.hint)}</span>` : ''}${req.length ? `<span class="rp-hint req">Requires: ${esc(req.join(', '))} (added automatically).</span>` : ''}${by.length ? `<span class="rp-hint req">Needed by: ${esc(by.join(', '))}.</span>` : ''}${mineMissing && !locked ? '<span class="rp-hint">You don’t have this permission, so you can’t grant it.</span>' : ''}</span></label>`; }).join('')}</div>`; }).join('')}</div>`;
}
function settingsRoles() {
  RP.scope = 'company';
  if (!RP.roles) { setTimeout(() => loadRoles(), 0); return `<p class="${RP.err ? 'od' : 'note'}">${esc(RP.err || 'Loading roles…')}</p>`; }
  const r = rpRole(), d = rpDraft(), edit = RP.canEdit, locked = !edit || r.protected || (!canAll() && !r.perms.every(can)), dirty = rpDirty();
  return `<div class="rp-wrap"><section class="panelbox rp-side"><h2>Roles of ${esc(SY.company ? SY.company.name : 'this company')}</h2>
    ${fld('Role', `<select class="in" data-rp-sel aria-label="Role">${RP.roles.map(x => `<option value="${x.id}"${x.id === r.id ? ' selected' : ''}>${esc(x.name)}${x.protected ? ' (protected)' : ''}</option>`).join('')}</select>`)}
    <div class="rp-meta">${plural(r.users, 'member')} use${r.users === 1 ? 's' : ''} this role${r.pendingInvitations ? ` · ${plural(r.pendingInvitations, 'pending invitation')}` : ''}${r.presetKey ? ' · predefined' : ' · custom'}</div>
    ${fld('Description', `<textarea class="in" rows="3" maxlength="500" data-rp-desc${locked ? ' disabled' : ''}>${esc(d.description)}</textarea>`)}
    ${r.protected ? '<p class="rp-note notice"><span><b>Protected role.</b> The Company Owner always has every permission and sees every project. It can’t be renamed, edited or deleted, and the last active owner can’t lose this role. Platform administration is never a company permission.</span></p>' : ''}
    ${!edit ? '<p class="rp-note muted">Your role can view roles but not change them (“Create, edit and delete roles” is needed).</p>' : ''}
    ${dirty ? '<p class="rp-dirty">Unsaved changes</p>' : ''}
    ${edit ? `<div class="rp-actions">
      <button class="btn primary" data-dact="rp-save"${locked || !dirty ? ' disabled' : ''}>Save changes</button>
      <button class="btn" data-dact="rp-saveas">Save as new role</button>
      <button class="btn ghost" data-dact="rp-rename"${locked ? ' disabled' : ''}>Rename role</button>
      <button class="btn ghost" data-dact="rp-delete"${locked ? ' disabled' : ''}>Delete role</button>
      ${r.presetKey && !r.protected ? `<button class="btn ghost" data-dact="rp-reset"${locked ? ' disabled' : ''}>Reset to default</button>` : ''}
    </div>` : ''}
    <p class="hint" style="margin-top:10px">Roles belong to this company only: changing one never affects other companies or the defaults for new companies. Changes apply to the next action of everyone using the role, also in open sessions. Seeing projects is decided by project access (Users & Invitations), not by permissions.</p>
  </section>
  <section class="panelbox"><h2>Permissions</h2>
    <input class="in" type="search" placeholder="Search permissions" value="${esc(RP.q)}" data-rp-q aria-label="Search permissions" style="max-width:320px;margin-bottom:10px">
    ${permEditor(d.perms, { locked })}
  </section></div>`;
}
function rpToggle(perms, key, on) {
  if (on) { const add = k => { perms.add(k); (REQUIRES[k] || []).forEach(add); }; add(key); }
  else { const rm = k => { perms.delete(k); NEEDED_BY(k).forEach(x => perms.has(x) && rm(x)); }; rm(key); }
}
document.addEventListener('change', e => {
  const t = e.target; if (!t.closest || !t.closest('.rp-wrap')) return;
  const tpl = RP.scope === 'platform' && ui.stab === 'platform';
  if (t.matches('[data-rp-sel]')) {
    if (tpl) { PT.sel = +t.value; render(); return; }
    if (rpDirty() && !confirm('Discard the unsaved changes of this role?')) { t.value = RP.sel; return; }
    RP.sel = +t.value; RP.draft = null; render(); return;
  }
  const d = tpl ? PT.cur() : rpDraft(); if (!d) return;
  if (t.matches('[data-rp-perm]')) { rpToggle(d.perms, t.dataset.rpPerm, t.checked); if (tpl) PT.dirty = true; render(); }
  if (t.matches('[data-rp-group]')) { const g = PERMS.groups.find(x => x.key === t.dataset.rpGroup); g.perms.forEach(p => (tpl || can(p.key)) && rpToggle(d.perms, p.key, t.checked)); if (tpl) PT.dirty = true; render(); }
});
document.addEventListener('input', e => {
  const t = e.target; if (!t.closest || !t.closest('.rp-wrap')) return;
  const tpl = RP.scope === 'platform' && ui.stab === 'platform';
  if (t.matches('[data-rp-q]')) { RP.q = t.value; const pos = t.selectionStart; render(); const n = document.querySelector('[data-rp-q]'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (x) { /* ignore */ } } }
  if (t.matches('[data-rp-desc]')) { const d = tpl ? PT.cur() : rpDraft(); if (d) { d.description = t.value; if (tpl) PT.dirty = true; } }
});
async function rpAct(act) {
  const r = rpRole(), d = rpDraft();
  const done = async (res, msg, sel) => { if (!res.ok) { toast(res.message, 'err'); return; } toast(msg); if (sel) RP.sel = sel; RP.draft = null; WSD.admin = null; await loadRoles(true); };
  if (act === 'rp-save') return done(await API.company.saveRole({ id: r.id, name: r.name, description: d.description, perms: [...d.perms] }), `“${r.name}” saved`);
  if (act === 'rp-saveas') {
    const name = await promptBox('Save as new role', 'Name of the new role', `${r.name} (copy)`); if (!name) return;
    const res = await API.company.saveRole({ name, description: d.description, perms: [...d.perms].filter(can) });
    return done(res, `Role “${name}” created`, res.id);
  }
  if (act === 'rp-rename') {
    const name = await promptBox('Rename role', 'New name', r.name); if (!name || name === r.name) return;
    return done(await API.company.saveRole({ id: r.id, name, description: d.description, perms: r.perms }), 'Role renamed');
  }
  if (act === 'rp-delete') {
    if (r.users) { await infoBox('This role is in use', `${plural(r.users, 'member')} use${r.users === 1 ? 's' : ''} “${esc(r.name)}”. Give them another role in Users & Invitations first, then delete it.`); return; }
    if (!await confirmBox(`Delete “${esc(r.name)}”?`, 'The role is removed from this company. This can’t be undone.', 'Delete role')) return;
    return done(await API.company.deleteRole(r.id), 'Role deleted', (RP.roles.find(x => x.id !== r.id && !x.protected) || RP.roles[0]).id);
  }
  if (act === 'rp-reset') {
    if (!await confirmBox(`Reset “${esc(r.name)}”?`, 'Its permissions and description go back to the platform defaults for this role. Members keep the role.', 'Reset to default')) return;
    return done(await API.company.resetRole(r.id), 'Role reset to its defaults');
  }
}
function promptBox(title, label, value) {
  return new Promise(res => {
    openModal(`<form data-pbox><div class="m-head"><div><h2>${esc(title)}</h2></div><button type="button" class="x" data-act="modal-close" aria-label="Close">×</button></div>${fld(label, `<input class="in" name="v" value="${esc(value || '')}" maxlength="80" required>`)}<div class="m-actions"><button type="button" class="btn ghost" data-act="modal-close">Cancel</button><button class="btn primary">OK</button></div></form>`, { focus: 'input[name=v]' });
    const f = document.querySelector('form[data-pbox]');
    f.addEventListener('submit', e => { e.preventDefault(); e.stopPropagation(); const v = f.elements.v.value.trim(); closeModal(true); res(v || null); }, { capture: true, once: true });
    const obs = setInterval(() => { if (!document.body.contains(f)) { clearInterval(obs); res(null); } }, 300);
  });
}

/* ----- Platform (Platform Owner only) ----- */
const PT = { sel: 0, tpl: null, dirty: false, cur() { return this.tpl && this.tpl[this.sel]; } };
function settingsPlatform() {
  if (!WSD.plat) { setTimeout(() => refreshWSD(true), 0); return `<p class="${WSD.platErr ? 'od' : 'note'}">${esc(WSD.platErr || 'Loading…')}</p>`; }
  setTimeout(() => refreshWSD(), 0);
  const L = WSD.plat, cur = SY.company ? SY.company.id : null;
  if (!PT.tpl || !PT.dirty) PT.tpl = L.roleTemplates.map(r => ({ ...r, perms: new Set(r.perms) }));
  const stat = s => ({ pending: '<span class="ok-t">Pending</span>', used: '<span class="muted">Used</span>', expired: '<span class="od">Expired</span>', revoked: '<span class="od">Revoked</span>' })[s] || s;
  let h = `<div class="sgrid ws-grid"><p class="notice span2"><span><b>Platform administration.</b> Only your account (Platform Owner) sees this tab. It is not a company role: no company administrator can see, grant or copy it.</span></p>
  <section class="panelbox span2"><h2>Companies</h2><div class="twrap"><table class="tbl ua-tbl"><thead><tr><th>Company</th><th>Owners</th><th>Members</th><th>Projects</th><th>Created</th><th>Status</th><th class="act"><span class="sr">Actions</span></th></tr></thead><tbody>
    ${L.companies.map(c => `<tr><td><b>${esc(c.name)}</b>${c.id === cur ? ' <span class="chip c-a">current</span>' : ''}</td><td class="mono">${esc(c.owners || '—')}</td><td>${c.members}</td><td>${c.projects}</td>
      <td>${esc(fmtStamp(c.createdAt))}${c.createdBy ? `<div class="hint">${esc(c.createdBy)}${c.fromCode ? ` · code #${c.fromCode}` : ''}</div>` : ''}</td>
      <td>${c.status === 'active' ? '<span class="ok-t">Active</span>' : `<span class="od">Suspended</span><div class="hint">${esc(fmtStamp(c.suspendedAt))}</div>`}</td>
      <td class="act">${c.id !== cur ? `<button class="btn sm" data-dact="pf-open" data-id="${c.id}">Open</button> ` : ''}${c.status === 'active' ? `<button class="btn sm ghost" data-dact="pf-suspend" data-id="${c.id}">Suspend</button>` : `<button class="btn sm ghost" data-dact="pf-reactivate" data-id="${c.id}">Reactivate</button>`}</td></tr>`).join('')}
  </tbody></table></div><p class="hint">Suspending a company blocks its members immediately (also open sessions) without deleting anything. You can still open it.</p></section>
  <section class="panelbox span2"><h2>Company creation codes</h2>
    <p class="note" style="margin:0 0 8px">Generate a link for someone to create their own company: they create an account (or sign in) and become its Company Owner. The link never gives platform access. Single use; you can revoke it while pending.</p>
    <form data-dform="pf-code" class="fgrid">${fld('Only for this email (optional)', '<input class="in" type="email" name="email" maxlength="190" autocomplete="off">')}${fld('Valid for (days)', '<input class="in" type="number" name="days" min="1" max="90" value="14">')}${fld('Note (optional)', '<input class="in" name="note" maxlength="200">')}<div class="fld"><span class="lb">&nbsp;</span><button class="btn primary">Generate link</button></div></form>
    ${L.codes.length ? `<div class="twrap" style="margin-top:10px"><table class="tbl ua-tbl"><thead><tr><th>#</th><th>For</th><th>Status</th><th>Created</th><th>Expires</th><th>Used by</th><th>Company</th><th class="act"><span class="sr">Actions</span></th></tr></thead><tbody>
      ${L.codes.map(k => `<tr><td>${k.id}</td><td>${esc(k.email || 'anyone with the link')}${k.note ? `<div class="hint">${esc(k.note)}</div>` : ''}</td><td>${stat(k.status)}</td><td>${esc(fmtStamp(k.createdAt))}<div class="hint">${esc(k.createdBy || '')}</div></td><td>${esc(fmtStamp(k.expiresAt))}</td>
        <td>${esc(k.usedBy || '—')}${k.usedAt ? `<div class="hint">${esc(fmtStamp(k.usedAt))}</div>` : ''}</td><td>${esc(k.companyName || '—')}</td><td class="act">${k.status === 'pending' ? `<button class="btn sm ghost" data-dact="pf-revoke" data-id="${k.id}">Revoke</button>` : ''}</td></tr>`).join('')}
    </tbody></table></div>` : '<p class="hint">No codes yet.</p>'}</section>
  <section class="panelbox span2"><h2>Defaults for new companies</h2>
    <p class="note">New companies get <b>independent copies</b> of these roles and of the default configuration. Changing the defaults never changes existing companies.</p>
    <div class="data-actions" style="margin-bottom:12px"><span>Configuration: ${L.configTemplate ? `<b>copy of a company</b> (${L.configTemplate.records} records, ${esc(fmtStamp(L.configTemplate.updatedAt))})` : '<b>built-in Flowlace defaults</b>'}</span>
      <button class="btn sm" data-dact="pf-cfg-save">Use ${esc(SY.company ? SY.company.name : 'this company')}’s settings</button>${L.configTemplate ? '<button class="btn sm ghost" data-dact="pf-cfg-clear">Back to built-in defaults</button>' : ''}</div>
    <p class="hint">“Settings” = phases & milestones, disciplines, professional roles, project teams, project defaults, appearance and the company workflow. Never projects, tasks, people or other real data.</p>
    ${platformRoleEditor()}
  </section></div>`;
  return h;
}
function platformRoleEditor() {
  const r = PT.cur() || PT.tpl[0]; if (!r) return '';
  if (!PT.cur()) PT.sel = 0;
  RP.scope = 'platform';
  return `<div class="rp-wrap" style="margin-top:12px"><div class="rp-side"><h3 style="margin:0 0 8px">Default roles</h3>
    ${fld('Role', `<select class="in" data-rp-sel>${PT.tpl.map((x, i) => `<option value="${i}"${i === PT.sel ? ' selected' : ''}>${esc(x.name)}${x.protected ? ' (protected)' : ''}</option>`).join('')}</select>`)}
    ${fld('Description', `<textarea class="in" rows="3" maxlength="500" data-rp-desc${r.protected ? ' disabled' : ''}>${esc(r.description || '')}</textarea>`)}
    ${PT.dirty ? '<p class="rp-dirty">Unsaved changes</p>' : ''}
    <div class="rp-actions"><button class="btn primary" data-dact="pt-save"${PT.dirty ? '' : ' disabled'}>Save defaults</button><button class="btn" data-dact="pt-add">Add role</button>${!r.protected ? '<button class="btn ghost" data-dact="pt-rename">Rename</button>' : ''}${!r.protected && !r.key ? '<button class="btn ghost" data-dact="pt-del">Remove</button>' : ''}${PT.dirty ? '<button class="btn ghost" data-dact="pt-undo">Discard</button>' : ''}</div></div>
    <div>${permEditor(r.perms, { locked: r.protected, all: true })}</div></div>`;
}
async function ptAct(act, id) {
  const L = WSD.plat;
  if (act === 'pf-open') { switchCompany(+id); return; }
  if (act === 'pf-suspend' || act === 'pf-reactivate') {
    const c = L.companies.find(x => x.id === +id);
    if (act === 'pf-suspend' && !await confirmBox(`Suspend ${esc(c.name)}?`, 'Its members lose access immediately (also open sessions). Nothing is deleted; you can reactivate it at any time.', 'Suspend')) return;
    const r = await API.platform.setCompanyStatus(+id, act === 'pf-suspend' ? 'suspended' : 'active');
    if (!r.ok) toast(r.message, 'err'); else toast(act === 'pf-suspend' ? 'Company suspended' : 'Company reactivated');
    refreshWSD(true); return;
  }
  if (act === 'pf-revoke') { if (!await confirmBox('Revoke this code?', 'The link stops working.', 'Revoke')) return; const r = await API.platform.revokeCode(+id); if (!r.ok) toast(r.message, 'err'); else toast('Code revoked'); refreshWSD(true); return; }
  if (act === 'pf-cfg-save') {
    if (!await confirmBox('Use these settings for new companies?', `New companies will start with a copy of the settings of ${esc(SY.company.name)} (catalogues, defaults, appearance and workflow — never projects, tasks or people). Existing companies don’t change.`, 'Use these settings')) return;
    const r = await API.platform.saveConfigTemplate(); if (!r.ok) toast(r.message, 'err'); else toast(`Default configuration saved (${r.records} records)`); refreshWSD(true); return;
  }
  if (act === 'pf-cfg-clear') { const r = await API.platform.clearConfigTemplate(); if (!r.ok) toast(r.message, 'err'); else toast('New companies will use the built-in defaults'); refreshWSD(true); return; }
  if (act === 'pt-save') {
    const r = await API.platform.saveRoleTemplates(PT.tpl.map(x => ({ key: x.key || null, name: x.name, description: x.description || '', perms: [...x.perms] })));
    if (!r.ok) { toast(r.message, 'err'); return; }
    PT.dirty = false; toast('Defaults for new companies saved'); refreshWSD(true); return;
  }
  if (act === 'pt-undo') { PT.dirty = false; PT.tpl = null; render(); return; }
  if (act === 'pt-add') { const n = await promptBox('Add a default role', 'Name', 'New role'); if (!n) return; PT.tpl.push({ key: null, name: n, description: '', protected: false, perms: new Set() }); PT.sel = PT.tpl.length - 1; PT.dirty = true; render(); return; }
  if (act === 'pt-rename') { const r = PT.cur(); const n = await promptBox('Rename default role', 'Name', r.name); if (!n) return; r.name = n; PT.dirty = true; render(); return; }
  if (act === 'pt-del') { PT.tpl.splice(PT.sel, 1); PT.sel = 0; PT.dirty = true; render(); }
}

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
  if (act.startsWith('rp-')) return rpAct(act);
  if (act.startsWith('pf-') || act.startsWith('pt-')) return ptAct(act, id);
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
      openModal(`<form data-dform="ws-rename"><div class="m-head"><div><h2>Rename company</h2></div><button type="button" class="x" data-act="modal-close" aria-label="Close">×</button></div>${fld('Name', `<input class="in" name="name" value="${esc(SY.ws ? SY.ws.name : '')}" maxlength="120" required>`)}<div class="m-actions"><button type="button" class="btn ghost" data-act="modal-close">Cancel</button><button class="btn primary">Rename</button></div></form>`, { focus: 'input[name=name]' });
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
      const u = WSD.admin && WSD.admin.members.find(x => x.id === +id); if (!u) return;
      const on = act === 'ua-react';
      if (!on && !await confirmBox(`Deactivate ${esc(u.name)} in ${esc(WSD.admin.company.name)}?`, `${esc(u.email)} loses access to this company immediately (also open sessions). Their account, password and other companies are not affected. Their project access is kept for a possible reactivation.`, 'Deactivate')) return;
      const r = await API.company.setStatus(u.id, on);
      if (!r.ok) { toast(r.message, 'err'); return; }
      toast(on ? `${u.name} can work in this company again` : `${u.name} was deactivated in this company`); refreshWSD(true); return;
    }
    case 'inv-resend': {
      const r = await API.company.resend(+id);
      if (!r.ok) toast(r.message, 'err'); else toast(r.mail && r.mail.mode === 'outbox' ? 'New invitation link created (not emailed). The previous link no longer works.' : 'New invitation sent. The previous link no longer works.');
      if (r.manualLink) showManualLink(r.manualLink); else refreshWSD(true);
      return;
    }
    case 'inv-revoke': {
      if (!await confirmBox('Revoke this invitation?', 'The link in the email stops working. You can invite the same address again later.', 'Revoke')) return;
      const r = await API.company.revoke(+id); if (!r.ok) toast(r.message, 'err'); else toast('Invitation revoked'); refreshWSD(true); return;
    }
    case 'ua-audit': {
      const r = await API.company.audit(); if (!r.ok) { toast(r.message, 'err'); return; }
      openModal(`<div class="m-head"><div><h2>Security log</h2></div><button type="button" class="x" data-act="modal-close" aria-label="Close">×</button></div><div class="twrap" style="max-height:60vh;overflow:auto"><table class="tbl"><thead><tr><th>When</th><th>Account</th><th>Event</th><th>Detail</th><th>IP</th></tr></thead><tbody>${r.log.map(x => `<tr><td>${esc(fmtStamp(x.at))}</td><td class="mono">${esc(x.email || '—')}</td><td>${esc(x.action)}</td><td>${esc(x.detail || '')}</td><td class="mono">${esc(x.ip || '')}</td></tr>`).join('')}</tbody></table></div>`);
      return;
    }
  }
}

async function wsForm(form) {
  const k = form.dataset.dform, F = form.elements;
  const checked = n => [...form.querySelectorAll(`input[name=${n}]:checked`)].map(c => c.value);
  if (k === 'resign') return submitResign(form);
  if (k === 'ws-rename') { const r = await API.company.rename(F.name.value.trim()); if (!r.ok) { toast(r.message, 'err'); return; } if (SY.ws) SY.ws.name = r.name; if (SY.company) SY.company.name = r.name; closeModal(true); toast('Company renamed'); companyBar(); refreshWSD(true); render(); return; }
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
    const email = F.email.value.trim(), roleId = +F.roleId.value, role = WSD.admin.roles.find(x => x.id === roleId), pids = role && role.protected ? [] : checked('pid');
    if (!email) { err.textContent = 'Enter an email address.'; return; }
    if (!pids.length && !(role && role.protected) && !await confirmBox('No projects selected', 'The person will be able to sign in but won’t see any project until you give access. Send the invitation anyway?', 'Send')) return;
    const btn = form.querySelector('button.primary'); btn.disabled = true; btn.textContent = 'Sending…';
    const r = await API.company.invite(email, F.name.value.trim(), roleId, pids);
    btn.disabled = false; btn.textContent = 'Send invitation';
    if (!r.ok) { err.textContent = r.message; refreshWSD(true); return; }
    if (r.existing) toast(r.membershipCreated ? `${email} already had a Flowlace account: added to this company as ${role.name}.` : r.added ? `${email}: ${plural(r.added, 'project')} added.` : `${email} already had access to those projects.`);
    else if (r.mail && r.mail.mode === 'outbox') toast(`Invitation for ${email} created — it was NOT emailed (no email service configured).`);
    else toast(`Invitation sent to ${email}`);
    form.reset();
    if (r.manualLink) showManualLink(r.manualLink, email); else refreshWSD(true);
    return;
  }
  if (k === 'ua-user' || k === 'ua-proj') {
    const r = k === 'ua-user' ? await API.company.setMemberAccess(+form.dataset.id, checked('pid')) : await API.company.setProjectAccess(form.dataset.id, checked('uid').map(Number));
    if (!r.ok) { document.getElementById('ua-err').textContent = r.message; return; }
    closeModal(true); toast('Access saved'); refreshWSD(true); return;
  }
  if (k === 'mail-test') {
    const r = await API.company.mailTest(F.to.value.trim());
    if (!r.ok) toast(r.message, 'err'); else toast(r.mail.mode === 'outbox' ? 'Test email saved in the development outbox (not sent).' : 'Test email sent. Check the inbox (and the spam folder).');
  }
  if (k === 'pf-code') {
    const r = await API.platform.createCode(F.email.value.trim(), +F.days.value || 14, F.note.value.trim());
    if (!r.ok) { toast(r.message, 'err'); return; }
    form.reset(); refreshWSD(true);
    showManualLink(r.link, null, `Company link #${r.id}`, `Send this link to the person who will create the company${F.email.value ? '' : ''}. It works once${r.mail && r.mail.ok ? ' (it was also emailed)' : ''}, and it is shown only now. It never gives access to the platform administration.`);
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
  if (!can('data.import')) { toast('Your role doesn’t allow importing data.', 'err'); return false; }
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
/* opening a Settings tab always shows fresh users / platform data */
document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-act=stab]'); if (t) { WSD.at = 0; if (t.dataset.v === 'roles') RP.roles = null; } }, true);
