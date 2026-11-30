/* ---------- web: sign-in, invitation, password recovery and first installation screens ----------
   Replace the desktop start screen (folders and workspaces). Shown in #ms-start before the application loads.
   Links arrive as ?invite=TOKEN, ?reset=TOKEN or ?company=CODE (create a company); the token is removed from the address
   bar at once. */
const START = { step: 'login', token: null, email: '', name: '', err: '', msg: '', busy: false, info: null, devLink: null };
const startRoot = () => document.getElementById('ms-start');

function showStart(step, extra) {
  Object.assign(START, { step, err: '', msg: '', busy: false, devLink: null }, extra || {});
  document.body.classList.add('ms-start-open');
  startRoot().hidden = false;
  renderStart();
}
function hideStart() { startRoot().hidden = true; document.body.classList.remove('ms-start-open'); }

function renderStart() {
  const s = START.step;
  const head = `<div class="st-brand"><img class="logo lg-light" src="${LOGO_LIGHT}" alt=""><img class="logo lg-dark" src="${LOGO_DARK}" alt=""><div><div class="st-name">Flowlace</div><div class="st-sub">Projects, deliverables, tasks and resources</div></div></div>`;
  const err = START.err ? `<p class="st-err" role="alert">${esc(START.err)}</p>` : '';
  const msg = START.msg ? `<p class="st-msg" role="status">${esc(START.msg)}</p>` : '';
  const dev = START.devLink ? `<p class="st-ok"><b>Development mode:</b> the email was saved to the outbox instead of being sent. <a href="${esc(START.devLink)}">Open the link</a></p>` : '';
  const pw = (name, label, ac) => `<label class="st-l">${label}<input class="in" type="password" name="${name}" autocomplete="${ac}" required minlength="10" maxlength="200"></label>`;
  let body = '';
  if (s === 'login') {
    body = `<form class="st-form au-form" data-sform="login" novalidate><h1>Sign in</h1>${err}${msg}
      <label class="st-l">Email<input class="in" type="email" name="email" value="${esc(START.email)}" autocomplete="username" required maxlength="190"></label>
      <label class="st-l">Password<input class="in" type="password" name="password" autocomplete="current-password" required maxlength="200"></label>
      <div class="st-actions"><button class="btn primary">Sign in</button><button type="button" class="btn ghost" data-sact="forgot">Forgot your password?</button></div>
      <p class="hint">Access is by invitation only. If you need an account, ask the administrator to invite you.</p></form>`;
  } else if (s === 'forgot') {
    body = `<form class="st-form au-form" data-sform="forgot" novalidate><h1>Reset your password</h1>${err}${msg}${dev}
      <p>Enter the email address of your account. We’ll send you a link to choose a new password.</p>
      <label class="st-l">Email<input class="in" type="email" name="email" value="${esc(START.email)}" autocomplete="username" required maxlength="190"></label>
      <div class="st-actions"><button class="btn primary">Send the link</button><button type="button" class="btn ghost" data-sact="login">‹ Back to sign in</button></div></form>`;
  } else if (s === 'reset') {
    body = START.info ? `<form class="st-form au-form" data-sform="reset" novalidate><h1>Choose a new password</h1>${err}
      <p>For <b>${esc(START.info.email)}</b>. Use at least 10 characters. Every device signed in to this account will need the new password.</p>
      ${pw('password', 'New password', 'new-password')}${pw('password2', 'Repeat the new password', 'new-password')}
      <div class="st-actions"><button class="btn primary">Save the new password</button></div></form>`
      : `<div class="st-form au-form"><h1>Reset your password</h1>${err || '<p>Checking the link…</p>'}<div class="st-actions"><button class="btn" data-sact="forgot">Ask for a new link</button><button class="btn ghost" data-sact="login">Sign in</button></div></div>`;
  } else if (s === 'invite') {
    body = START.info ? `<form class="st-form au-form" data-sform="invite" novalidate><div class="st-kind">Invitation · ${esc(START.info.workspace || '')}</div><h1>Activate your account</h1>${err}
      <p>Your sign-in name is <b>${esc(START.info.email)}</b>. Choose your password (at least 10 characters). Flowlace never sends passwords by email.</p>
      <label class="st-l">Your name<input class="in" name="name" value="${esc(START.info.name || '')}" autocomplete="name" required maxlength="120"></label>
      ${pw('password', 'Password', 'new-password')}${pw('password2', 'Repeat the password', 'new-password')}
      <div class="st-actions"><button class="btn primary">Activate and sign in</button></div></form>`
      : `<div class="st-form au-form"><h1>Invitation</h1>${err || '<p>Checking the invitation…</p>'}<div class="st-actions"><button class="btn ghost" data-sact="login">Go to sign in</button></div></div>`;
  } else if (s === 'install') {
    body = `<form class="st-form au-form" data-sform="install" novalidate><div class="st-kind">First installation</div><h1>Create the Master account</h1>${err}${msg}
      <p>Only works while no Master exists and an installation key is set in <span class="mono">config.php</span>. Remove the key afterwards.</p>
      <label class="st-l">Installation key<input class="in mono" type="password" name="key" required autocomplete="off"></label>
      <label class="st-l">Name<input class="in" name="name" required maxlength="120" autocomplete="name"></label>
      <label class="st-l">Email<input class="in" type="email" name="email" required maxlength="190" autocomplete="username"></label>
      ${pw('password', 'Password', 'new-password')}${pw('password2', 'Repeat the password', 'new-password')}
      <div class="st-actions"><button class="btn primary">Create the Master account</button><button type="button" class="btn ghost" data-sact="login">Sign in instead</button></div></form>`;
  } else if (s === 'company') {
    const I = START.info, me = I && I.signedIn;
    body = !I ? `<div class="st-form au-form"><h1>Create your company</h1>${err || '<p>Checking the link…</p>'}<div class="st-actions"><button class="btn ghost" data-sact="login">Go to sign in</button></div></div>`
      : `<form class="st-form au-form" data-sform="company" novalidate><div class="st-kind">Company link${I.email ? ' · for ' + esc(I.email) : ''}</div><h1>Create your company</h1>${err}
      <p>You’ll be the <b>Company Owner</b>: the company gets its own projects, workflows, settings, users and roles. The link works once.</p>
      <label class="st-l">Company name<input class="in" name="companyName" required maxlength="120" autocomplete="organization"></label>
      ${me ? `<p class="hint">Signed in as <b>${esc(me.name)}</b> (${esc(me.email)}). The company will be added to this account. <button type="button" class="btn sm ghost" data-sact="code-other">Use another account</button></p>`
        : `<label class="st-l">Your name<input class="in" name="name" required maxlength="120" autocomplete="name"></label>
      <label class="st-l">Email (your sign-in name)<input class="in" type="email" name="email" value="${esc(I.email || '')}" ${I.email ? 'readonly' : ''} required maxlength="190" autocomplete="username"></label>
      ${pw('password', 'Password', 'new-password')}${pw('password2', 'Repeat the password', 'new-password')}
      <p class="hint">Already have a Flowlace account? <button type="button" class="btn sm ghost" data-sact="code-signin">Sign in first</button></p>`}
      <div class="st-actions"><button class="btn primary">Create the company</button></div></form>`;
  } else if (s === 'no-company') {
    const cs = (START.info && START.info.companies) || [];
    body = `<div class="st-form au-form"><h1>No company available</h1>
      <p>You are signed in${START.info && START.info.user ? ` as <b>${esc(START.info.user.name)}</b>` : ''}, but you don’t have an active membership in any company right now (it may have been deactivated, or the company suspended).</p>
      ${cs.length ? `<p>Your companies:</p><ul>${cs.map(c => `<li><button class="btn sm" data-sact="pick-company" data-id="${c.id}">${esc(c.name)}</button> ${esc(c.role)}</li>`).join('')}</ul>` : ''}
      <p class="hint">Ask a company administrator for an invitation, or open a company link if you received one.</p>
      <div class="st-actions"><button class="btn ghost" data-sact="sign-out">Sign out</button></div></div>`;
  } else if (s === 'error') {
    body = `<div class="st-problem"><h1>Flowlace can’t start</h1><p>${esc(START.err || 'The server did not answer.')}</p><div class="st-actions"><button class="btn primary" data-sact="retry">Try again</button></div></div>`;
  }
  startRoot().innerHTML = `<div class="st-wrap au-wrap">${head}<div class="st-body${START.busy ? ' busy' : ''}">${body}</div><p class="st-foot">Flowlace Web · ${esc(location.host)}</p></div>`;
  const f = startRoot().querySelector('input:not([type=hidden]):not([value]), input[value=""]') || startRoot().querySelector('input');
  if (f && !START.busy) setTimeout(() => { try { f.focus(); } catch (e) { /* ignore */ } }, 0);
}

function startBusy(on) { START.busy = on; const b = startRoot().querySelector('.st-body'); if (b) b.classList.toggle('busy', on); }

async function startAct(a) {
  const act = a.dataset.sact;
  if (act === 'forgot' || act === 'login') { const em = startRoot().querySelector('input[name=email]'); if (em && em.value) START.email = em.value.trim(); showStart(act); return; }
  if (act === 'retry') { location.reload(); return; }
  if (act === 'sign-out') { await API.account.signOut(); location.replace(location.pathname); return; }
  if (act === 'pick-company') { const r = await API.account.switchCompany(+a.dataset.id); if (r.ok) location.reload(); else { START.err = r.message; renderStart(); } return; }
  if (act === 'code-signin') { sessionStorageSafe('flw-code', START.token); showStart('login', { msg: 'Sign in, then the company form opens again.' }); return; }
  if (act === 'code-other') { sessionStorageSafe('flw-code', START.token); await API.account.signOut(); location.replace(location.pathname + '?company=' + encodeURIComponent(START.token)); return; }
}

async function startForm(form) {
  const k = form.dataset.sform, F = form.elements;
  const same = () => { if (F.password.value !== F.password2.value) { START.err = 'The two passwords are different.'; renderStart(); return false; } if (F.password.value.length < 10) { START.err = 'Use at least 10 characters.'; renderStart(); return false; } return true; };
  START.err = ''; START.msg = '';
  if (k === 'login') {
    START.email = F.email.value.trim();
    if (!START.email || !F.password.value) { START.err = 'Enter your email and password.'; renderStart(); return; }
    startBusy(true);
    const r = await API.auth.login(START.email, F.password.value);
    startBusy(false);
    if (!r.ok) { START.err = r.message || 'Sign-in failed.'; renderStart(); return; }
    const code = sessionStorageSafe('flw-code');
    if (code) { sessionStorageSafe('flw-code', null); location.replace(location.pathname + '?company=' + encodeURIComponent(code)); return; }
    bootWeb(r);
    return;
  }
  if (k === 'forgot') {
    START.email = F.email.value.trim();
    startBusy(true); const r = await API.auth.forgot(START.email); startBusy(false);
    if (!r.ok) { START.err = r.message; renderStart(); return; }
    START.msg = r.message; START.devLink = r.devLink || null; renderStart(); return;
  }
  if (k === 'reset') {
    if (!same()) return;
    startBusy(true); const r = await API.auth.reset(START.token, F.password.value); startBusy(false);
    if (!r.ok) { START.err = r.message; renderStart(); return; }
    showStart('login', { email: r.email, msg: 'Your password was changed. Sign in with the new password.' }); return;
  }
  if (k === 'invite') {
    if (!F.name.value.trim()) { START.err = 'Enter your name.'; renderStart(); return; }
    if (!same()) return;
    startBusy(true); const r = await API.auth.inviteAccept(START.token, F.name.value.trim(), F.password.value); startBusy(false);
    if (!r.ok) { START.err = r.message; renderStart(); return; }
    sessionStorageSafe('ms-toast', 'Welcome to Flowlace. Your account is active.');
    location.replace(location.pathname);
    return;
  }
  if (k === 'company') {
    const d = { token: START.token, companyName: F.companyName.value.trim() };
    if (!d.companyName) { START.err = 'Enter the name of your company.'; renderStart(); return; }
    if (F.password) { if (!F.name.value.trim()) { START.err = 'Enter your name.'; renderStart(); return; } if (!same()) return; Object.assign(d, { name: F.name.value.trim(), email: F.email.value.trim(), password: F.password.value }); }
    startBusy(true); const r = await API.auth.codeRedeem(d); startBusy(false);
    if (!r.ok) { START.err = r.message; renderStart(); return; }
    sessionStorageSafe('ms-toast', `Your company “${d.companyName}” is ready. You are its Company Owner.`);
    location.replace(location.pathname);                 // a full reload into the new company
    return;
  }
  if (k === 'install') {
    if (!same()) return;
    startBusy(true); const r = await API.auth.install({ key: F.key.value, name: F.name.value.trim(), email: F.email.value.trim(), password: F.password.value }); startBusy(false);
    if (!r.ok) { START.err = r.message; renderStart(); return; }
    showStart('login', { email: F.email.value.trim(), msg: r.message });
  }
}

/* Links from emails: read the token, remove it from the address bar and history, then check it with the server. */
async function startFromLink() {
  const q = new URLSearchParams(location.search);
  if (q.has('install')) { history.replaceState(null, '', location.pathname); showStart('install'); return true; }
  const kind = q.has('invite') ? 'invite' : q.has('reset') ? 'reset' : q.has('company') ? 'company' : null;
  if (!kind) return false;
  const token = q.get(kind) || '';
  history.replaceState(null, '', location.pathname);
  showStart(kind, { token, info: null });
  if (kind === 'company') await API.auth.me();                     // reads the session's security token if signed in
  const r = kind === 'invite' ? await API.auth.inviteCheck(token) : kind === 'company' ? await API.auth.codeCheck(token) : await API.auth.resetCheck(token);
  if (r.ok) START.info = r; else START.err = r.message || 'This link is not valid.';
  renderStart();
  return true;
}

function sessionStorageSafe(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { return null; } return null; }

document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('#ms-start [data-sact]'); if (a && !START.busy) { e.preventDefault(); startAct(a); } });
document.addEventListener('submit', e => { const f = e.target.closest && e.target.closest('#ms-start form[data-sform]'); if (f) { e.preventDefault(); e.stopPropagation(); if (!START.busy) startForm(f); } }, true);
