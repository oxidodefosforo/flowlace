'use strict';
/* Makes dist/flowlace-web-<version>.zip with the two folders to upload (after `node scripts/build.js`):
     public_html/        → contents go INTO the site's public_html
     flowlace_private/   → goes NEXT TO public_html (never inside)
   Never contains config.php or storage data. Needs the `zip` command (Linux/macOS) or PowerShell (Windows). */
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const v = require(path.join(ROOT, 'package.json')).version;
const out = path.join(DIST, `flowlace-web-${v}.zip`);
const stage = path.join(DIST, '.package');
fs.rmSync(stage, { recursive: true, force: true }); fs.rmSync(out, { force: true });
fs.mkdirSync(stage, { recursive: true });
fs.cpSync(path.join(DIST, 'public_html'), path.join(stage, 'public_html'), { recursive: true });
fs.cpSync(path.join(DIST, 'flowlace_private'), path.join(stage, 'flowlace_private'), { recursive: true, filter: s => !/flowlace_private[\\/](storage[\\/].+|config\.php)$/.test(s) || /storage[\\/]\.htaccess$/.test(s) });
if (process.platform === 'win32') execFileSync('powershell', ['-NoProfile', '-Command', `Compress-Archive -Path '${stage}\\*' -DestinationPath '${out}'`], { stdio: 'inherit' });
else execFileSync('zip', ['-qr', out, 'public_html', 'flowlace_private'], { cwd: stage, stdio: 'inherit' });
fs.rmSync(stage, { recursive: true, force: true });
console.log('package: ' + path.relative(ROOT, out));
