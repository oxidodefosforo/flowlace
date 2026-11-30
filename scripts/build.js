'use strict';
/* Builds Flowlace Web into dist/ (Node is only needed here, on your computer — the published site is static files + PHP):
     dist/public_html/       → upload into public_html (index.html, app.js, app.css, shared.js, api.js, fonts/, api/index.php, .htaccess)
     dist/flowlace_private/  → upload NEXT TO public_html, never inside it (PHP code, migrations, CLI tools, config example)
   Run: node scripts/build.js */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const FE = path.join(ROOT, 'frontend');
const OUT = path.join(ROOT, 'dist');
const PUB = path.join(OUT, 'public_html');
const PRIV = path.join(OUT, 'flowlace_private');
const pkg = require(path.join(ROOT, 'package.json'));
const CSP = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'; object-src 'none'";

const list = (dir, ext) => fs.readdirSync(dir).filter(f => f.endsWith(ext)).sort();
const read = f => fs.readFileSync(f, 'utf8');
function copyDir(src, dst, skip) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    if (skip && skip(e.name)) continue;
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    if (e.isDirectory()) copyDir(s, d, skip); else fs.copyFileSync(s, d);
  }
}

function build() {
  // keep dist/flowlace_private/storage (local test data) between builds; everything else is rebuilt
  fs.rmSync(PUB, { recursive: true, force: true });
  for (const d of ['src', 'bin', 'migrations']) fs.rmSync(path.join(PRIV, d), { recursive: true, force: true });
  fs.mkdirSync(path.join(PUB, 'fonts'), { recursive: true });

  const css = list(path.join(FE, 'styles'), '.css').map(f => `/* ${f} */\n` + read(path.join(FE, 'styles', f))).join('\n');
  fs.writeFileSync(path.join(PUB, 'app.css'), css);
  const permsJson = JSON.parse(read(path.join(ROOT, 'server', 'src', 'permissions.json')));   // one source for server and browser
  fs.writeFileSync(path.join(PUB, 'shared.js'), ['canonical.js', 'schema.js'].map(f => read(path.join(FE, 'shared', f))).join('\n') +
    `\n/* company permissions catalogue and change rules (server/src/permissions.json) */\nwindow.FLW_PERMS = ${JSON.stringify(permsJson)};\n`);
  fs.copyFileSync(path.join(FE, 'web', 'api.js'), path.join(PUB, 'api.js'));

  const appFiles = list(path.join(FE, 'app'), '.js');
  const webFiles = list(path.join(FE, 'web'), '.js').filter(f => /^w\d/.test(f));
  const js = "(function(){\n'use strict';\n" +
    appFiles.map(f => `/* ===== app/${f} ===== */\n` + read(path.join(FE, 'app', f))).join('\n') +
    webFiles.map(f => `/* ===== web/${f} ===== */\n` + read(path.join(FE, 'web', f))).join('\n') + '\n})();\n';
  try { new vm.Script(js, { filename: 'app.js' }); }
  catch (e) { console.error('app.js does not compile:\n' + (e.stack || e.message)); process.exit(1); }
  fs.writeFileSync(path.join(PUB, 'app.js'), js);
  for (const f of fs.readdirSync(path.join(FE, 'fonts'))) fs.copyFileSync(path.join(FE, 'fonts', f), path.join(PUB, 'fonts', f));

  const v = encodeURIComponent(pkg.version);
  fs.writeFileSync(path.join(PUB, 'index.html'), `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="referrer" content="no-referrer">
<meta name="robots" content="noindex">
<title>Flowlace</title>
<link rel="stylesheet" href="fonts/fonts.css?v=${v}">
<link rel="stylesheet" href="app.css?v=${v}">
</head>
<body data-version="${pkg.version}">
${read(path.join(FE, 'body.html'))}<script src="api.js?v=${v}"></script>
<script src="shared.js?v=${v}"></script>
<script src="app.js?v=${v}"></script>
</body>
</html>
`);
  copyDir(path.join(ROOT, 'public'), PUB);

  // private part (never config.php, never local storage)
  fs.mkdirSync(PRIV, { recursive: true });
  for (const d of ['src', 'bin', 'migrations']) copyDir(path.join(ROOT, 'server', d), path.join(PRIV, d));
  fs.copyFileSync(path.join(ROOT, 'server', 'config.example.php'), path.join(PRIV, 'config.example.php'));
  fs.copyFileSync(path.join(ROOT, 'server', '.htaccess'), path.join(PRIV, '.htaccess'));
  fs.mkdirSync(path.join(PRIV, 'storage'), { recursive: true });
  fs.writeFileSync(path.join(PRIV, 'storage', '.htaccess'), 'Require all denied\n');
  fs.writeFileSync(path.join(PRIV, 'VERSION'), pkg.version + '\n');
  console.log(`built Flowlace Web ${pkg.version}: ${appFiles.length} UI modules + ${webFiles.length} web modules, ${Math.round(js.length / 1024)} KB → dist/public_html + dist/flowlace_private`);
}

build();
module.exports = { build };
