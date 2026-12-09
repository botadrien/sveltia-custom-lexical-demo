#!/usr/bin/env bash
# Builds the vendored npm packages consumed via "file:vendor/*.tgz":
#  - vendor/sveltia-ui.tgz  : sveltia-ui fork  (branch SVELTIA_UI_REF)  — used by the
#    standalone TextEditor page
#  - vendor/sveltia-cms.tgz : sveltia-cms fork (branch SVELTIA_CMS_REF), built against the
#    sveltia-ui fork whose freshly built dist/ is overlaid into its node_modules/@sveltia/ui
#    (a git dependency only ships the files listed in the package.json "files" field, i.e. no
#    dist/)
# All paths are absolute (ROOT): a failed `cd` must not shift the rest of the script.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

CMS_REF="${SVELTIA_CMS_REF:-feat/register-lexical-node-on-editor-init}"
CMS_REPO="${SVELTIA_CMS_REPO:-https://github.com/botadrien/sveltia-cms.git}"
UI_REF="${SVELTIA_UI_REF:-feat/expose-lexical-editor}"
UI_REPO="${SVELTIA_UI_REPO:-https://github.com/botadrien/sveltia-ui.git}"

if command -v corepack >/dev/null 2>&1; then
  corepack enable
  PNPM="corepack pnpm"
else
  PNPM="npx pnpm@12"
fi

# The sveltia-ui fork is built in /tmp: svelte-package fails on some filesystem mounts
# (cpSync creates unreadable files there, EACCES)
UI_BUILD="$(mktemp -d /tmp/sveltia-ui-build.XXXXXX)"
trap 'rm -rf "$UI_BUILD"' EXIT

echo ">> clone $UI_REPO@$UI_REF"
git clone --depth 1 --branch "$UI_REF" "$UI_REPO" "$UI_BUILD"

echo ">> install + build of @sveltia/ui (output dist/)"
cd "$UI_BUILD"
$PNPM install --frozen-lockfile
$PNPM build

echo ">> npm pack @sveltia/ui"
rm -rf "$ROOT/vendor"
mkdir -p "$ROOT/vendor"
npm pack --pack-destination "$ROOT/vendor" >/dev/null
mv "$ROOT"/vendor/sveltia-ui-*.tgz "$ROOT/vendor/sveltia-ui.tgz"

echo ">> clone $CMS_REPO@$CMS_REF"
mkdir -p "$ROOT/vendor/src"
git clone --depth 1 --branch "$CMS_REF" "$CMS_REPO" "$ROOT/vendor/src/sveltia-cms"

echo ">> install the CMS + overlay the @sveltia/ui dist"
cd "$ROOT/vendor/src/sveltia-cms"
$PNPM install --frozen-lockfile
UI_REAL="$(readlink -f node_modules/@sveltia/ui)"
rm -rf "$UI_REAL/dist"
cp -r "$UI_BUILD/dist" "$UI_REAL/dist"

# Build workaround (unrelated to the feature): the declaration generation runs
# `tsc <file>` without a tsconfig; with TS 6 the default lib no longer contains
# `Disposable` (lexical types) → add --skipLibCheck to that command
sed -i 's/--emitDeclarationOnly --listEmittedFiles /--emitDeclarationOnly --listEmittedFiles --skipLibCheck /' scripts/vite/schema.js
$PNPM build

echo ">> npm pack @sveltia/cms"
cd "$ROOT/vendor/src/sveltia-cms/package"
npm pack --pack-destination "$ROOT/vendor" >/dev/null
cd "$ROOT"
mv "$ROOT"/vendor/sveltia-cms-*.tgz "$ROOT/vendor/sveltia-cms.tgz"
echo ">> OK: vendor/sveltia-ui.tgz + vendor/sveltia-cms.tgz"
