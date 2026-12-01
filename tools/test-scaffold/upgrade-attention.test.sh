#!/usr/bin/env bash
# house.sh's UPGRADE_ATTENTION — what the rungs and generators need a human to look at, in the summary, not lost in
# the log.
#
# WHAT THIS GUARDS. A rung can leave something only a human can do (0.57.0: rebuild the container, not a plain
# reopen), and the house-targets merge replaces a project's value inside a house target (an edit both sides changed,
# a value with no record to judge it by, a deploy-contract value) or keeps a project's own target over the house's.
# Each always logged a warning — buried among hundreds of lines nobody reads once UPGRADE_OK prints. So each such line
# also lands in a report file in the upgrade lock (nx-tools _utils/upgrade-report.ts, named by
# BESPUNKY_UPGRADE_REPORT), and the outer summary prints it. A regression here is SILENT — the summary just stops
# saying it — so: the reporter, extracted and run (an empty extraction fails loudly), and its wires: the export,
# BEFORE the ladder in the rendered program, and the summary's call.
set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
HOUSE_SH="$ROOT/plugins/house/engine/house.sh"
[ -f "$HOUSE_SH" ] || { echo "FATAL: house.sh not found at $HOUSE_SH" >&2; exit 2; }

block="$(awk '/^# --->8--- UPGRADE_ATTENTION$/{f=1;next} /^# ---8<--- UPGRADE_ATTENTION$/{exit} f{print}' "$HOUSE_SH")"
case "$block" in
  *_upgrade_attention*UPGRADE_ATTENTION*) ;;
  *) echo "FATAL: could not extract the UPGRADE_ATTENTION block from house.sh — an empty extraction would test nothing." >&2; exit 2 ;;
esac
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
eval "$block"

FAILED=0
ok() { if [ "$2" = 1 ]; then printf '  ok   %s\n' "$1"; else printf '  FAIL %s (%s)\n' "$1" "${3:-}"; FAILED=1; fi }

mkdir -p "$TMP/lock"
out="$(_upgrade_attention "$TMP/lock")"
ok "no report file: silent" "$([ -z "$out" ] && echo 1 || echo 0)" "$out"
out="$(_upgrade_attention '')"
ok "no lock (a new project): silent" "$([ -z "$out" ] && echo 1 || echo 0)" "$out"

printf '%s\n' '[firebase-emulators] functions:deploy — runs: your {"command":"mine"} was replaced by the house'"'"'s new {"command":"x"}' \
  '[firebase-emulators] firebase:deploy: this project already defines a `deploy` target of its own, so it is KEPT' > "$TMP/lock/report"
out="$(_upgrade_attention "$TMP/lock")"
ok "a header line that counts them" "$(grep -qx 'UPGRADE_ATTENTION: 2 thing(s) .*' <<<"$out" && echo 1 || echo 0)" "$out"
ok "every line relayed, indented, verbatim" "$(grep -qF '  [firebase-emulators] functions:deploy — runs: your {"command":"mine"}' <<<"$out" && grep -qF '  [firebase-emulators] firebase:deploy: this project already defines' <<<"$out" && echo 1 || echo 0)" "$out"

# The wires: the rendered upgrade program names the file inside the lock BEFORE the ladder runs (a rung reports there as
# a generator does — exported only for the generators, a rung's line would reach the log alone), and the summary calls
# the reporter with the lock.
FIX="$TMP/project"
mkdir -p "$FIX/node_modules/.bin"
printf '{ "name": "fixture", "private": true }\n' > "$FIX/package.json"
printf '{}\n' > "$FIX/nx.json"
git -C "$FIX" init -q -b main
git -C "$FIX" -c user.name=t -c user.email=t@t commit -q --allow-empty -m init
prog="$(bash "$HOUSE_SH" upgrade --print-inner "$FIX" 2>/dev/null)"
export_at="$(grep -nF 'export BESPUNKY_UPGRADE_REPORT="$PWD/.bespunky-upgrade.lock/report"' <<<"$prog" | head -1 | cut -d: -f1)"
ladder_at="$(grep -nE '^_stage migrate$' <<<"$prog" | head -1 | cut -d: -f1)"
ok "the rendered upgrade exports BESPUNKY_UPGRADE_REPORT into the lock before the ladder" \
  "$([ -n "$export_at" ] && [ -n "$ladder_at" ] && [ "$export_at" -lt "$ladder_at" ] && echo 1 || echo 0)" "export at ${export_at:-none}, ladder at ${ladder_at:-none}"
ok "the upgrade summary calls the reporter with the lock" "$(grep -qE '^  _upgrade_attention "\$\{UPGRADE_LOCK:-\}"$' "$HOUSE_SH" && echo 1 || echo 0)"
ok "the generators' side names the same variable" \
  "$(grep -qF "UPGRADE_REPORT_ENV = 'BESPUNKY_UPGRADE_REPORT'" "$ROOT/plugins/house/engine/nx-tools/src/generators/_utils/upgrade-report.ts" && echo 1 || echo 0)"

exit "$FAILED"
