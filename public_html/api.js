/* Flowlace Web — connection to the PHP server (replaces the desktop app's window.flowlace bridge).
   Every call goes to api/index.php?r=<route> on the same site, with the session cookie, a custom header and the
   session's CSRF token. Nothing here decides permissions: the server checks every request. */
(function () {
  'use strict';
  const BASE = 'api/index.php?r=';
  const listeners = {};
  let csrf = null, me = null, conn = { state: 'connecting' };

  function emit(ev, p) { (listeners[ev] || []).forEach(f => { try { f(p); } catch (e) { console.error(e); } }); }
  function setConn(state, error) {
    if (conn.state === state && (state !== 'offline' || conn.error === error)) return;
    conn = { state, error: error || null, since: state === 'offline' ? (conn.state === 'offline' ? conn.since : Date.now()) : null };
    emit('connection', conn);
  }

  async function call(route, opt = {}, retried = false) {
    const method = opt.method || (opt.body !== undefined ? 'POST' : 'GET');
    const q = opt.query ? '&' + new URLSearchParams(opt.query).toString() : '';
    const headers = { 'X-Flowlace': '1' };
    if (method === 'POST') { headers['Content-Type'] = 'application/json'; if (csrf) headers['X-CSRF-Token'] = csrf; }
    let res;
    try {
      res = await fetch(BASE + route + q, { method, headers, credentials: 'same-origin', cache: 'no-store', body: method === 'POST' ? JSON.stringify(opt.body === undefined ? {} : opt.body) : undefined });
    } catch (e) {
      if (me) setConn('offline', 'The server can’t be reached. Check the internet connection.');
      return { ok: false, kind: 'offline', message: 'The server can’t be reached. Check the internet connection; nothing was saved yet.' };
    }
    let data;
    try { data = await res.json(); }
    catch (e) { data = { ok: false, kind: res.status >= 500 ? 'unavailable' : 'error', message: `Unexpected answer from the server (HTTP ${res.status}). Nothing was saved.` }; }
    if (!data || typeof data !== 'object') data = { ok: false, kind: 'error', message: 'Unexpected answer from the server.' };
    // the page's security token can be stale after signing in again in another tab: refresh it once and retry
    if (res.status === 403 && data.kind === 'csrf' && !retried) { const m = await call('me'); if (m.ok) return call(route, opt, true); }
    if (res.status === 401 && data.kind === 'auth') { if (me && !opt.noAuthEvent) setConn('auth', data.message); }
    else if (res.status === 503 && data.kind === 'maintenance') { emit('maintenance', { on: true, message: data.message }); }
    else if (me && res.status < 500 && conn.state !== 'connected') setConn('connected');
    if (data.csrf) csrf = data.csrf;
    if (data.user && data.ok) me = data.user;
    return data;
  }
  const post = (route, body) => call(route, { method: 'POST', body: body || {} });

  /* unsaved changes kept in this browser only as a safety net (the server stays the source of truth) */
  const pendKey = () => me ? `flowlace-web:pending:${location.pathname}:${me.id}` : null;
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); return true; } catch (e) { return false; } }

  window.flowlace = {
    web: true,
    get user() { return me; },
    on(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); },
    emit,
    setConn,
    connection: () => conn,
    exportUrl: () => BASE + 'export',

    auth: {
      me: () => call('me', { noAuthEvent: true }),
      login: (email, password) => post('login', { email, password }),
      forgot: email => post('password/forgot', { email }),
      resetCheck: token => call('password/check', { query: { token } }),
      reset: (token, password) => post('password/reset', { token, password }),
      inviteCheck: token => call('invite/check', { query: { token } }),
      inviteAccept: (token, name, password) => post('invite/accept', { token, name, password }),
      install: d => post('install', d),
      codeCheck: token => call('code/check', { query: { token } }),
      codeRedeem: d => post('code/redeem', d)
    },
    data: {
      snapshot: () => call('snapshot'),
      changes: since => call('changes', { query: { since: String(since || 0) } }),
      commit: batch => post('commit', batch),
      getUserState: () => call('me/state'),
      setUserState: data => post('me/state', { data }),
      activity: (limit = 30) => call('activity', { query: { limit: String(limit) } }),
      savePending: obj => { const k = pendKey(); if (k) lsSet(k, obj ? JSON.stringify(obj) : null); return Promise.resolve({ ok: true }); },
      loadPending: () => { const k = pendKey(); let d = null; try { d = k ? JSON.parse(lsGet(k) || 'null') : null; } catch (e) { d = null; } return Promise.resolve({ ok: true, data: d }); }
    },
    workspace: {
      info: () => call('me'),
      testConnection: async () => { const t0 = Date.now(); const r = await call('me'); return r.ok ? { ok: true, ms: Date.now() - t0, user: r.user, https: location.protocol === 'https:' } : r; },
      signIn: async (email, password) => {
        const before = me && me.id;
        const r = await post('login', { email, password });
        if (r.ok) { setConn('connected'); if (before && r.user.id !== before) location.reload(); }
        return r;
      },
      reload: () => location.reload()
    },
    account: {
      changePassword: (current, password) => post('me/password', { current, password }),
      profile: name => post('me/profile', { name }),
      switchCompany: companyId => post('me/company', { companyId }),
      signOut: async () => { const r = await post('logout'); me = null; csrf = null; return r; }
    },
    company: {
      overview: () => call('company/overview'),
      invite: (email, name, roleId, projectIds) => post('company/invite', { email, name, roleId, projectIds }),
      resend: id => post('company/invite/resend', { id }),
      revoke: id => post('company/invite/revoke', { id }),
      setRole: (userId, roleId) => post('company/member/role', { userId, roleId }),
      setStatus: (userId, active) => post('company/member/status', { userId, active }),
      setMemberAccess: (userId, projectIds) => post('company/member/access', { userId, projectIds }),
      setProjectAccess: (projectId, userIds) => post('company/project/access', { projectId, userIds }),
      linkPerson: (userId, personId) => post('company/member/person', { userId, personId }),
      rename: name => post('company/rename', { name }),
      audit: () => call('company/audit'),
      mailTest: to => post('company/mail-test', { to }),
      roles: () => call('company/roles'),
      saveRole: role => post('company/roles/save', role),
      deleteRole: id => post('company/roles/delete', { id }),
      resetRole: id => post('company/roles/reset', { id })
    },
    platform: {
      overview: () => call('platform/overview'),
      setCompanyStatus: (companyId, status) => post('platform/company/status', { companyId, status }),
      createCode: (email, days, note) => post('platform/codes/create', { email, days, note }),
      revokeCode: id => post('platform/codes/revoke', { id }),
      saveRoleTemplates: templates => post('platform/templates/roles', { templates }),
      saveConfigTemplate: () => post('platform/templates/config', {}),
      clearConfigTemplate: () => post('platform/templates/config/clear', {}),
      setAccountActive: (userId, active) => post('platform/account/active', { userId, active })
    }
  };
})();
