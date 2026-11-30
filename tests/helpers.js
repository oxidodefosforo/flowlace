'use strict';
/* Test helpers: a fresh test database, PHP's built-in server on dist/public_html, and HTTP clients with their own
   cookies (one per user / device). Needs: PHP 8.1+ (pdo_mysql), MySQL/MariaDB, and the test database below.
   Environment (defaults suit a local MariaDB):
     FLW_TEST_DB=flowlace_test FLW_TEST_DB_USER=flowlace FLW_TEST_DB_PASS=devpass FLW_TEST_DB_HOST=127.0.0.1 */
const { spawn, execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const TMP = path.join(__dirname, '.tmp' + (process.env.FLW_TEST_TAG || ''));
const PORT = Number(process.env.FLW_TEST_PORT || 8091);
const BASE = `http://127.0.0.1:${PORT}/`;
const DB = { host: process.env.FLW_TEST_DB_HOST || '127.0.0.1', name: process.env.FLW_TEST_DB || 'flowlace_test', user: process.env.FLW_TEST_DB_USER || 'flowlace', pass: process.env.FLW_TEST_DB_PASS || 'devpass' };
const MASTER = { email: 'juan@example.test', name: 'Juan', password: 'master-password-1' };
const CONFIG = path.join(TMP, 'config.php');
const PRIV = path.join(ROOT, 'dist', 'flowlace_private');

function php(args, env) { return execFileSync('php', args, { cwd: ROOT, env: Object.assign({}, process.env, { FLOWLACE_CONFIG: CONFIG }, env || {}), encoding: 'utf8' }); }
function sql(q) { return php(['-r', `require '${PRIV}/src/bootstrap.php'; $r = Flowlace\\Db::q($argv[1])->fetchAll(); echo json_encode($r);`, q]); }
const sqlRows = q => JSON.parse(sql(q) || '[]');

let server = null;
async function start(opts = {}) {
  fs.rmSync(TMP, { recursive: true, force: true });
  fs.mkdirSync(path.join(TMP, 'storage'), { recursive: true });
  fs.writeFileSync(CONFIG, `<?php return [
    'app' => ['base_url' => '${BASE}', 'env' => 'development'],
    'db' => ['host' => '${DB.host}', 'port' => 3306, 'name' => '${DB.name}', 'user' => '${DB.user}', 'pass' => '${DB.pass}'],
    'mail' => ['transport' => 'outbox', 'from_email' => 'flowlace@example.test', 'from_name' => 'Flowlace test'],
    'security' => ['cookie_secure' => false],
    'paths' => ['storage' => '${path.join(TMP, 'storage')}'],
  ];`);
  // empty test database
  php(['-r', `require '${PRIV}/src/bootstrap.php'; $p = Flowlace\\Db::pdo(); $p->exec('SET FOREIGN_KEY_CHECKS=0'); foreach ($p->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN) as $t) $p->exec("DROP TABLE \`$t\`");`]);
  if (opts.beforeMigrate) opts.beforeMigrate();
  else {
    php([path.join(PRIV, 'bin', 'migrate.php')]);
    php([path.join(PRIV, 'bin', 'create-master.php'), `--email=${MASTER.email}`, `--name=${MASTER.name}`], { FLOWLACE_MASTER_PASSWORD: MASTER.password });
  }
  server = spawn('php', ['-S', `127.0.0.1:${PORT}`, '-t', path.join(ROOT, 'dist', 'public_html')], { env: Object.assign({}, process.env, { FLOWLACE_CONFIG: CONFIG }), stdio: ['ignore', 'ignore', 'pipe'] });
  for (let i = 0; i < 50; i++) { try { const r = await fetch(BASE + 'api/index.php?r=health'); if (r.ok) return; } catch (e) { /* not yet */ } await sleep(100); }
  throw new Error('PHP server did not start');
}
function stop() { if (server) server.kill(); server = null; }
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* One browser-like client: keeps its cookie and CSRF token. */
class Client {
  constructor() { this.cookie = ''; this.csrf = null; this.user = null; }
  async req(route, { method = 'GET', body, query, headers = {}, raw = false } = {}) {
    const h = Object.assign({ 'X-Flowlace': '1' }, headers);
    if (method === 'POST') { h['Content-Type'] = h['Content-Type'] || 'application/json'; if (this.csrf && !('X-CSRF-Token' in headers)) h['X-CSRF-Token'] = this.csrf; }
    for (const k of Object.keys(h)) if (h[k] === null) delete h[k];
    if (this.cookie) h.Cookie = this.cookie;
    const res = await fetch(BASE + 'api/index.php?r=' + route + (query ? '&' + new URLSearchParams(query) : ''), { method, headers: h, body: method === 'POST' ? (typeof body === 'string' ? body : JSON.stringify(body || {})) : undefined, redirect: 'manual' });
    const sc = res.headers.get('set-cookie');
    if (sc) { const m = sc.match(/flowlace_session=([^;]*)/); if (m) this.cookie = m[1] ? 'flowlace_session=' + m[1] : ''; }
    const text = await res.text();
    let data; try { data = JSON.parse(text); } catch (e) { data = { parseError: true, text }; }
    if (data && data.csrf) this.csrf = data.csrf;
    if (data && data.user && data.ok) this.user = data.user;
    return raw ? { status: res.status, data, headers: res.headers } : Object.assign({ _status: res.status }, data);
  }
  get(route, query) { return this.req(route, { query }); }
  post(route, body) { return this.req(route, { method: 'POST', body }); }
  login(email, password) { return this.post('login', { email, password }); }
  async commit(ops, extra) { return this.post('commit', Object.assign({ opId: 'op' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10), ops }, extra || {})); }
  async snapshot() { return this.get('snapshot'); }
}

/* The record as the server has it now (for building ops with the right base version). */
async function rec(client, coll, id) {
  const s = await client.snapshot();
  return s.records.find(r => r.coll === coll && r.id === id) || null;
}
function outbox() {
  const d = path.join(TMP, 'storage', 'outbox');
  if (!fs.existsSync(d)) return [];
  return fs.readdirSync(d).sort().map(f => {
    const raw = fs.readFileSync(path.join(d, f), 'utf8');
    const parts = raw.split(/\r\n\r\n/);
    let text = '';
    const m = raw.match(/Content-Type: text\/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n([A-Za-z0-9+/=\r\n]+)/);
    if (m) text = Buffer.from(m[1].replace(/\s+/g, ''), 'base64').toString('utf8');
    const to = (raw.match(/^To: <([^>]+)>/m) || [])[1];
    return { file: f, to, text, raw: parts[0] };
  });
}
function lastLinkTo(email, kind) {
  const m = outbox().filter(x => x.to === email).reverse().map(x => x.text.match(new RegExp(`\\?${kind}=([A-Za-z0-9_-]+)`))).find(Boolean);
  return m ? m[1] : null;
}

module.exports = { start, stop, Client, rec, outbox, lastLinkTo, sqlRows, sql, php, MASTER, BASE, TMP, sleep, CONFIG, PRIV };
