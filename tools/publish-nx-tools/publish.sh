#!/usr/bin/env bash
# Publish @bespunky/nx-tools to npm.
#
# The house Nx generators (scaffolding + reusable-tool extraction) live as TypeScript in the toolkit
# (plugins/house/engine/nx-tools). Nx can't run raw TS from node_modules, so a published
# package must ship COMPILED JS — this script compiles (reusing compile-generators.mts, the same
# transpile the scaffold uses) and publishes.
#
# WHERE IT RUNS. Docker was never the requirement — a modern NODE is. Docker existed here only to supply
# one, back when the host's Node was too old. So: if the local Node is new enough, this runs natively (no
# daemon, no image pull, no mounts, and your ~/.npmrc is simply already there); otherwise it falls back to
# the typescript-node image exactly as before. "New enough" = Node 22.18+, the first release where
# compile-generators.mts's type-stripping runs unflagged. Both paths execute the SAME command sequence
# (rendered once, below), so they cannot drift.
#
# You run this; it needs your npm credentials.
#
# 2FA: if the npm account requires an OTP for writes, pass --otp <code>. Prefer an npm AUTOMATION token in
# ~/.npmrc — a 30s TOTP code can expire during the staging + compile, and the native path (being faster
# than the Docker one) narrows but does not close that window.
#
# Usage:
#   tools/publish-nx-tools/publish.sh [--dry-run] [--otp <code>] [--docker]
#
# Bump the version in engine/nx-tools/package.json before a real publish.
set -euo pipefail

# Args: --dry-run (validate only), --otp <code> / --otp=<code> (2FA one-time password).
# If the npm account has "require 2FA for write actions" on, a real publish needs an OTP — BUT the
# publish runs after ~15s of staging/compile, so a 30s TOTP code can expire mid-run. The robust fix
# is an npm AUTOMATION token (or a granular token that bypasses 2FA) in ~/.npmrc: then no --otp is
# needed and this script publishes unattended.
DRY=""
OTP=""
FORCE_DOCKER=0
while [ "$#" -gt 0 ]; do
  case "$1" in
    --dry-run) DRY="--dry-run"; shift;;
    --otp)     OTP="--otp=$2"; shift 2;;
    --otp=*)   OTP="$1"; shift;;
    --docker)  FORCE_DOCKER=1; shift;;  # escape hatch: use the image even if the local Node would do
    *) echo "ERROR: unknown argument: $1" >&2; exit 2;;
  esac
done

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
ASSETS_DIR="$REPO_ROOT/plugins/house/engine"
[ -d "$ASSETS_DIR/nx-tools" ] || { echo "ERROR: nx-tools not found at $ASSETS_DIR/nx-tools" >&2; exit 1; }

NPMRC="$HOME/.npmrc"
if [ ! -f "$NPMRC" ] && [ -z "$DRY" ]; then
  echo "ERROR: ~/.npmrc not found — npm publish needs auth. Run 'npm login' (or set a token) first," >&2
  echo "       or use --dry-run to validate the package without publishing." >&2
  exit 1
fi

# --- is the local Node new enough to skip Docker entirely? ---
# The bar is compile-generators.mts: it is TypeScript run directly by node, which needs type-stripping
# ON BY DEFAULT — Node 22.18+ (it was flagged/experimental before that). Anything older, or no local
# node/npm at all, falls back to the image.
local_node_ok() {
  command -v node >/dev/null && command -v npm >/dev/null || return 1

  local major minor
  major="$(node -p 'process.versions.node.split(".")[0]')" || return 1
  minor="$(node -p 'process.versions.node.split(".")[1]')" || return 1

  [ "$major" -gt 22 ] || { [ "$major" -eq 22 ] && [ "$minor" -ge 18 ]; }
}

# The command sequence — rendered ONCE and run by whichever path we take, so the two can never drift:
#  1. copy nx-tools to a scratch dir, 2. install typescript (compile-generators resolves it from cwd),
#  3. compile .ts -> .js (removes .ts), 4. npm publish (the `files` allowlist ships only JS + json).
# $1 = the dir holding compile-generators.mts + nx-tools; $2 = the scratch dir to build in.
render_steps() {
  cat <<EOF
set -e
rm -rf '$2' && cp -r '$1/nx-tools' '$2'
cd '$2'
# Pin to TypeScript 5.x: compile-generators.mts uses the classic compiler API (ts.transpileModule /
# ts.ModuleKind), which the native-port TypeScript 7.x package no longer exposes from its main entry
# (an unpinned 'typescript' now resolves to 7.x → 'Cannot read properties of undefined (ModuleKind)').
npm install --no-save --no-audit --no-fund --silent 'typescript@^5'
node '$1/compile-generators.mts' '$2'
echo '--- package contents (npm pack --dry-run) ---'
npm publish $DRY $OTP
EOF
}

# --- the migrations invariant: max(version in migrations.json) <= version in package.json ---------------------
# `nx migrate` collects a migration only when its version is > the version the project is on AND <= the
# TARGET, and the target is the published package version. So a migration keyed above the package version is
# unreachable from every project, forever — and nothing about that failure is visible: the sync collects
# nothing, runs nothing, reports success, and stamps the project as current.
#
# This is not hypothetical. The migrations refactor registered four migrations at 0.24.x, left package.json
# at 0.23.0, and every review of the change read as green: the file was valid, the paths resolved, the
# tarball shipped it. Worse, 0.23.0 was already on npm, so CI's "publish only when the version is new" guard
# correctly did nothing, and the whole release would have silently shipped as a no-op. Check it here, where
# a publish can still be stopped, rather than discovering it from a project that never migrated.
if [ -f "$ASSETS_DIR/nx-tools/migrations.json" ]; then
  # The rule itself lives in tools/check-release-invariants/rules.cjs — ONE implementation, called from here,
  # from the publish workflow, and from the invariants checker. It used to be inlined here and re-inlined in
  # the workflow, with a comment asking maintainers to keep the copies in sync; they had already diverged
  # (both inline copies read only `generators`, so a `schematics`-keyed migration above the ceiling was
  # invisible to the two checks that gate npm). This still runs on the HOST, before the Docker branch below,
  # so the repo-relative require always resolves.
  node -e "
    const fs=require('fs');
    const {findUnreachableMigrations}=require('$REPO_ROOT/tools/check-release-invariants/rules.cjs');
    const pkg=require('$ASSETS_DIR/nx-tools/package.json');
    const mig=JSON.parse(fs.readFileSync('$ASSETS_DIR/nx-tools/migrations.json','utf8'));
    const {unreachable,unorderable}=findUnreachableMigrations(mig,pkg.version);
    if(unorderable.length){
      console.error('ERROR: migrations have versions that cannot be ordered — reachability cannot be shown.');
      for(const m of unorderable) console.error('       '+m.name+' @ '+JSON.stringify(m.version));
      process.exit(1);
    }
    if(unreachable.length){
      console.error('ERROR: migrations are registered ABOVE the package version — they can never be collected.');
      console.error('       package.json version : '+pkg.version);
      for(const m of unreachable) console.error('       unreachable migration: '+m.name+' @ '+m.version);
      console.error('       Bump engine/nx-tools/package.json to at least '+unreachable[unreachable.length-1].version+' and re-run.');
      process.exit(1);
    }
  " || exit 1
fi

# --- the upstream tables are current -----------------------------------------------------------------------------
# What the payload KNOWS about upstream (generators/_utils/firebase-compat.ts: Angular → @angular/fire → firebase,
# firebase-tools' peers, Cloud Functions' runtimes, gcloud's archive; node-facts.ts: Node's LTS lines and the
# typescript-node images that exist; postgres-closures.ts: every pinned Postgres .deb and its sha256; versions.ts' dbmate pins, each file against its sha256) is a projection frozen into every project that installs this version. Publishing
# a stale one ships stale advice to every consumer for as long as they stay on it — so a publish re-asks upstream
# first and stops on drift. (The per-push test job deliberately does NOT: an upstream release would turn every
# unrelated PR red. A weekly schedule raises the alarm instead — .github/workflows/upstream-tables.yml.)
# Exit 2 from a check is COULD NOT TELL (the network or a registry, not upstream having moved): stop, but say to re-run.
could_not_tell() {
  echo "ERROR: the $1 upstream check could not reach upstream — that is the network, not a finding. Run the publish again." >&2
  exit 1
}
for table in firebase-compat node-facts postgres-debs; do
  status=0; node "$REPO_ROOT/tools/$table/project.mjs" || status=$?
  [ "$status" -eq 2 ] && could_not_tell "$table"
  [ "$status" -eq 0 ] || {
    echo "ERROR: the $table upstream check did not pass — its own message above says why (drift → run it with --write," >&2
    echo "       review, commit, re-run; a crash → fix the cause, e.g. run \`yarn install\` if a module is missing)." >&2
    exit 1
  }
done
# No table behind this one: the pinned Supabase CLI still downloads and matches. A newer release, or the native runtime leaving alpha, is said and stops nothing.
status=0; node "$REPO_ROOT/tools/supabase-cli/check.mjs" || status=$?
[ "$status" -eq 2 ] && could_not_tell supabase-cli
[ "$status" -eq 0 ] || {
  echo "ERROR: the Supabase CLI pin is broken — its own message above says what to move." >&2
  exit 1
}
# Nor this one: the Nx every house floor is laid with is still served. A newer Nx is said and stops nothing.
status=0; node "$REPO_ROOT/tools/nx-pin/check.mjs" || status=$?
[ "$status" -eq 2 ] && could_not_tell nx-pin
[ "$status" -eq 0 ] || {
  echo "ERROR: the Nx pin is broken — its own message above says what to move." >&2
  exit 1
}

if [ "$FORCE_DOCKER" = "0" ] && local_node_ok; then
  echo "Node $(node -v) is new enough — publishing locally (no Docker)."
  bash -c "$(render_steps "$ASSETS_DIR" "$(mktemp -d)")"
else
  if [ "$FORCE_DOCKER" = "1" ]; then
    echo "--docker: using the container even though the local Node may suffice."
  else
    echo "Local Node is missing or older than 22.18 — falling back to Docker."
  fi

  command -v docker >/dev/null || { echo "ERROR: docker not found" >&2; exit 1; }
  docker info >/dev/null 2>&1   || { echo "ERROR: docker daemon not accessible" >&2; exit 1; }

  # The same image every launcher runs on, never the newest on MCR: see container-engine.sh.
  # shellcheck source=../../plugins/house/engine/container-engine.sh
  . "$ASSETS_DIR/container-engine.sh"
  MAJOR="$(base_image_node_major)"
  IMAGE="$(base_image_for_major "$MAJOR")"
  echo "Base image: $IMAGE"

  NPMRC_MOUNT=()
  [ -f "$NPMRC" ] && NPMRC_MOUNT=(-v "$NPMRC":"$CONTAINER_HOME"/.npmrc:ro)

  container_run_program \
    -v "$ASSETS_DIR":/assets:ro \
    "${NPMRC_MOUNT[@]}" \
    "$IMAGE" \
    bash -lc "$(render_steps /assets /tmp/pub)"
fi

VERSION="$(node -e "console.log(require('$ASSETS_DIR/nx-tools/package.json').version)" 2>/dev/null || echo '?')"
echo "PUBLISH_${DRY:+DRYRUN_}OK @bespunky/nx-tools@$VERSION"
