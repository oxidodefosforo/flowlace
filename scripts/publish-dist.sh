#!/bin/sh
# Publishes the built site (dist/) to the "web-dist" branch, which the server installs from with git (no Node there).
# Usage: sh scripts/publish-dist.sh   (after npm test; never contains config.php or storage data)
set -e
ROOT=$(cd "$(dirname "$0")/.." && pwd)
node "$ROOT/scripts/build.js"
W=$(mktemp -d)
git -C "$ROOT" worktree add --detach "$W" >/dev/null
cd "$W"
git checkout --orphan web-dist-tmp >/dev/null 2>&1
git rm -rqf . >/dev/null 2>&1 || true
cp -r "$ROOT/dist/public_html" "$ROOT/dist/flowlace_private" .
find flowlace_private/storage -mindepth 1 ! -name .htaccess -exec rm -rf {} + 2>/dev/null || true
rm -f flowlace_private/config.php
cp "$ROOT/scripts/hostinger/installer.php" install.php
mkdir -p sites && cp "$ROOT"/deploy/sites/* sites/ 2>/dev/null || true
printf 'Flowlace Web %s — built files (generated from the "web" branch by scripts/publish-dist.sh).\nInstall/update on the server:  php install.php <public_dir> <private_dir>\n' "$(cat flowlace_private/VERSION)" > README.txt
git add -A
git -c user.name="Juan" -c user.email="juan.jugo94@gmail.com" commit -qm "Flowlace Web $(cat flowlace_private/VERSION) build from web@$(git -C "$ROOT" rev-parse --short HEAD)"
git push -f origin HEAD:web-dist
cd "$ROOT"; git worktree remove --force "$W"; git branch -D web-dist-tmp >/dev/null 2>&1 || true
