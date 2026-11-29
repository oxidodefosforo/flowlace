'use strict';
/* Local development server: PHP's built-in server on dist/public_html, using server/config.php (env 'development').
   Needs PHP 8.1+ with pdo_mysql and a local MySQL/MariaDB.  Run: npm run dev  →  http://localhost:8080 */
const { spawn } = require('child_process');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const port = process.env.PORT || '8080';
const env = Object.assign({}, process.env, { FLOWLACE_CONFIG: process.env.FLOWLACE_CONFIG || path.join(ROOT, 'server', 'config.php') });
const p = spawn('php', ['-S', `127.0.0.1:${port}`, '-t', path.join(ROOT, 'dist', 'public_html')], { stdio: 'inherit', env });
console.log(`Flowlace Web on http://localhost:${port}  (config: ${env.FLOWLACE_CONFIG})`);
p.on('exit', c => process.exit(c || 0));
