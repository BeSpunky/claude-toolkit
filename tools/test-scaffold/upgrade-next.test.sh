#!/usr/bin/env bash
# house.sh's UPGRADE_NEXT reporter — "what does this run still need from the human?"
#
# WHAT THIS GUARDS. An upgrade writes things Claude Code only reads when a session starts (.claude/settings.json,
# .mcp.json, the hooks of plugins it just enabled) and things a container only reads when it is CREATED
# (everything under .devcontainer/). Neither can take effect mid-session, so the run has to SAY which boundary
# it needs. When that report regresses it does not fail loudly — it reports `none`, the run looks clean, and
# the human carries on in a session where the new settings silently are not in effect. That is the whole
# reason this reporter exists, so it gets a test.
#
# Two directions matter equally and are both covered below:
#   - UNDER-reporting is the dangerous one (a needed rebuild reported as `none`).
#   - OVER-reporting is the corrosive one (`restart-session` on every run trains everyone to ignore the line).
#
# HOW IT REACHES THE CODE. The reporter ships as a function inside house.sh, at the end of a run that
# would otherwise require a real install, a migration ladder and a pile of generators to reach. So this
# extracts the marked block and evaluates it directly against real git repositories — the shipped text of the
# reporter, exercised on real `git diff` output, without the rest of the scaffolder. Its wiring into the run
# sequence stays covered by reading house.sh (the call site passes $TARGET and $UPGRADE_BASE).
#
# The extraction FAILS LOUDLY when it finds nothing. An empty extraction would eval cleanly and every case
# below would pass while testing literally nothing — the same silent-success shape the reporter guards.
set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
HOUSE_SH="$ROOT/plugins/house/engine/house.sh"

[ -f "$HOUSE_SH" ] || { echo "FATAL: house.sh not found at $HOUSE_SH" >&2; exit 2; }

block="$(awk '/^# --->8--- UPGRADE_NEXT$/{f=1;next} /^# ---8<--- UPGRADE_NEXT$/{exit} f{print}' "$HOUSE_SH")"
if [ -z "$block" ]; then
  echo "FATAL: could not extract the UPGRADE_NEXT block from house.sh." >&2
  echo "       Its markers moved or were removed. Refusing to run: an empty extraction would make every" >&2
  echo "       case below pass while testing nothing." >&2
  exit 2
fi
# Prove the extracted text is actually the reporter, not some other block between stray markers.
for needle in _upgrade_next rebuild-container restart-session UPGRADE_RELOAD; do
  case "$block" in
    *"$needle"*) ;;
    *) echo "FATAL: extracted block does not mention '$needle' — wrong block captured." >&2; exit 2 ;;
  esac
done
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
printf '%s\n' "$block" > "$TMP/reporter.sh"
export GIT_AUTHOR_NAME=t GIT_AUTHOR_EMAIL=t@t GIT_COMMITTER_NAME=t GIT_COMMITTER_EMAIL=t@t

FAILED=0
ok() { if [ "$2" = 1 ]; then printf '  ok   %-52s\n' "$1"; else printf '  FAIL %-52s (%s)\n' "$1" "${3:-}"; FAILED=1; fi }

# A repo at a known base, into which each case then writes. Returns the base sha on stdout.
fixture() {   # fixture <name> -> repo path on stdout (base sha written to <repo>/.base)
  local repo="$TMP/$1"
  mkdir -p "$repo"
  git -C "$repo" init -q -b main
  printf 'placeholder\n' > "$repo/README.md"
  mkdir -p "$repo/.devcontainer" "$repo/.claude"
  printf '{}\n' > "$repo/.devcontainer/devcontainer.json"
  printf '{}\n' > "$repo/.claude/settings.json"
  printf 'house\n' > "$repo/HOUSE.md"
  git -C "$repo" add -A >/dev/null 2>&1
  git -C "$repo" commit -qm base
  git -C "$repo" rev-parse HEAD > "$repo/.base"
  printf '.base\n' > "$repo/.git/info/exclude"
  printf '%s' "$repo"
}

# INVOKE UNDER THE SHELL OPTIONS HOUSE_SH.SH ACTUALLY SHIPS WITH — `set -euo pipefail`.
#
# This is not pedantry. The first version of this test called the reporter from a plain shell, and therefore
# passed a reporter that KILLED THE SCAFFOLDER OUTRIGHT whenever no guidance file had changed: `grep` exits 1
# when it matches nothing, an assignment takes its command substitution's status, and `set -e` does the rest —
# after every generator had run, printing no UPGRADE_NEXT, no UPGRADE_OK and no error at all. A real upgrade run twice
# is what found it (the first run changed HOUSE.md and passed; the second did not). Testing a fragment under
# looser options than it ships with is testing a different program.
#
# A SEPARATE PROCESS, not a subshell — and that distinction is the whole test.
#
# `out="$(set -e; …)" || DIED=1` looks equivalent and is worthless: putting the substitution on the left of
# `||` makes it a status-TESTED context, and bash suppresses errexit throughout such a context — including
# inside the subshell. So the obvious harness silently disables the very option it means to exercise, and
# passes the broken reporter exactly like the no-`set -e` version did. `bash -c` gives the reporter its own
# process, where errexit is live and untested; only the outer shell tests the resulting exit code.
DIED=0
invoke() {   # invoke <repo> <base> [container verdict] -> sets UPGRADE_NEXT, UPGRADE_RELOAD, DIED
  local out=""
  DIED=0
  out="$(bash -c '
    set -euo pipefail
    . "$1"
    _upgrade_next "$2" "$3" "$4"
    printf "%s\n%s" "$UPGRADE_NEXT" "$UPGRADE_RELOAD"
  ' _ "$TMP/reporter.sh" "$1" "$2" "${3-}")" || DIED=1
  UPGRADE_NEXT="$(printf '%s' "$out" | sed -n '1p')"
  UPGRADE_RELOAD="$(printf '%s' "$out" | sed -n '2p')"
}

check() {   # check <label> <repo> <expected-next> [expected-reload] [container verdict]
  local label="$1" repo="$2" want="$3" want_reload="${4-}"
  invoke "$repo" "$(cat "$repo/.base")" "${5-}"
  ok "$label — survives set -e" "$([ "$DIED" = 0 ] && echo 1 || echo 0)" "the reporter exited non-zero"
  ok "$label" "$([ "$UPGRADE_NEXT" = "$want" ] && echo 1 || echo 0)" "got '$UPGRADE_NEXT', wanted '$want'"
  if [ -n "$want_reload" ]; then
    ok "$label — reload names $want_reload" "$([ "$UPGRADE_RELOAD" = "$want_reload" ] && echo 1 || echo 0)" "got '$UPGRADE_RELOAD'"
  fi
}

echo "UPGRADE_NEXT reporter"

# ── nothing that crosses a boundary ──────────────────────────────────────────────────────────────
r="$(fixture untouched)"
check "an untouched tree needs nothing" "$r" none

r="$(fixture ordinary)"
printf 'changed\n' > "$r/README.md"
check "an ordinary source change needs nothing" "$r" none

# ── the restart boundary ─────────────────────────────────────────────────────────────────────────
r="$(fixture settings)"
printf '{"enabledPlugins":{"x":true}}\n' > "$r/.claude/settings.json"
check "a modified .claude/settings.json wants a restart" "$r" restart-session

r="$(fixture mcp-new)"
printf '{"mcpServers":{}}\n' > "$r/.mcp.json"
check "a NEWLY CREATED .mcp.json wants a restart" "$r" restart-session

# The untracked half is the one a plain `git diff` misses, and a first retrofit creates most of these
# files rather than editing them — so this is the common case, not an edge one.
r="$(fixture settings-untracked)"
rm -rf "$r/.claude" && mkdir -p "$r/.claude"
git -C "$r" rm -q --cached .claude/settings.json >/dev/null 2>&1
git -C "$r" commit -qm "drop settings" >/dev/null 2>&1
git -C "$r" rev-parse HEAD > "$r/.base"
printf '{}\n' > "$r/.claude/settings.json"
check "an UNTRACKED .claude/settings.json wants a restart" "$r" restart-session

# ── the rebuild boundary, and its precedence ─────────────────────────────────────────────────────
r="$(fixture devcontainer)"
printf '{"image":"x"}\n' > "$r/.devcontainer/devcontainer.json"
check "a changed .devcontainer/ wants a rebuild" "$r" rebuild-container

r="$(fixture devcontainer-extra)"
printf 'echo hi\n' > "$r/.devcontainer/post-create.sh"
check "any NEW file under .devcontainer/ wants a rebuild" "$r" rebuild-container

# A rebuild IS a new session and its post-create reinstalls the plugins, so reporting both would be two
# boundaries where one will do — the precise thing this reporter exists to collapse.
r="$(fixture both)"
printf '{"image":"x"}\n' > "$r/.devcontainer/devcontainer.json"
printf '{"enabledPlugins":{"x":true}}\n' > "$r/.claude/settings.json"
check "a rebuild SUBSUMES a restart (never both)" "$r" rebuild-container

# ── the container verdict: a rebuild is decided by what the container is BUILT FROM ─────────────────
# The program compares the content under .devcontainer/ (nx-tools generators/devcontainer/container-inputs.ts) and
# hands its verdict over. `same` means every change there is a record or a comment — S2-8: `add-layer ci` moved only
# the ownership marker's layer list and the post-create header, and was told to rebuild a container nothing changed.
r="$(fixture verdict-same)"
printf '{"layers":["agent","ci"]}\n' > "$r/.devcontainer/.bespunky-devcontainer.json"
printf '# layers: agent, ci\necho hi\n' > "$r/.devcontainer/post-create.sh"
check "records/comments only (verdict same) are NOT a rebuild" "$r" none "" same

r="$(fixture verdict-same-settings)"
printf '{"layers":["agent","ci"]}\n' > "$r/.devcontainer/.bespunky-devcontainer.json"
printf '{"enabledPlugins":{"x":true}}\n' > "$r/.claude/settings.json"
check "…and the restart boundary still stands behind them" "$r" restart-session "" same

r="$(fixture verdict-changed)"
printf '{"image":"x"}\n' > "$r/.devcontainer/devcontainer.json"
check "a verdict of changed rebuilds" "$r" rebuild-container "" changed

# NO VERDICT (an older payload, a comparison that failed) must keep the old, safe answer — every case above the
# verdict block runs without one and still expects a rebuild for any .devcontainer/ change.
r="$(fixture verdict-garbage)"
printf '{"image":"x"}\n' > "$r/.devcontainer/devcontainer.json"
check "an unreadable verdict falls back to rebuild" "$r" rebuild-container "" "Error: boom"

# ── near misses that must NOT trip it ────────────────────────────────────────────────────────────
r="$(fixture settings-local)"
printf '{}\n' > "$r/.claude/settings.local.json"
check "a machine-local settings file is not a boundary" "$r" none

# THE ONE THAT WOULD POISON THE WHOLE LINE. The house devcontainer bind-mounts a workspace folder onto
# `/home/node/.claude` — `.devcontainer/.claude-home` since 0.57.0, `.claude/data` before it, and still in a clone
# whose container has not been opened since — so the plugin cache, the installed-plugin manifest and Claude's auth
# all sit INSIDE the project being upgraded, and `/bespunky-house:upgrade` step 1 writes there itself
# (`claude plugin update`) before the upgrade even starts. If the detection ever widened from
# `^\.claude/settings\.json$` to `^\.claude/`, every upgrade would report `restart-session` earned by nothing
# but its own bookkeeping, and the verdict would become noise nobody reads. Untracked AND tracked, because
# `.claude/data/` being gitignored must not be the only thing standing between us and that.
r="$(fixture claude-runtime-state)"
mkdir -p "$r/.claude/data/plugins/cache/claude-toolkit/bespunky-house/0.33.0"
printf '{"version":2}\n' > "$r/.claude/data/plugins/installed_plugins.json"
check "plugin-cache churn under .claude/data/ is NOT a boundary" "$r" none

r="$(fixture claude-runtime-tracked)"
mkdir -p "$r/.claude/data"
printf '{"version":2}\n' > "$r/.claude/data/installed_plugins.json"
git -C "$r" add -A >/dev/null 2>&1 && git -C "$r" commit -qm "track runtime state"
git -C "$r" rev-parse HEAD > "$r/.base"
printf '{"version":3}\n' > "$r/.claude/data/installed_plugins.json"
check "…even when the project TRACKS .claude/data/" "$r" none

# The same churn in the NEW home, which lives under `.devcontainer/` — the rebuild prefix. Two halves keep it from
# reading as a rebuild: .gitignore (the agent layer's line), and the container verdict, which skips the Claude home by
# name (container-inputs.ts). Without a verdict an unignored home over-reports a rebuild, the recoverable direction.
r="$(fixture claude-home-ignored)"
printf '.devcontainer/.claude-home/\n' >> "$r/.gitignore"
git -C "$r" add .gitignore >/dev/null 2>&1 && git -C "$r" commit -qm "ignore the claude home"
git -C "$r" rev-parse HEAD > "$r/.base"
mkdir -p "$r/.devcontainer/.claude-home/plugins"
printf '{"version":2}\n' > "$r/.devcontainer/.claude-home/plugins/installed_plugins.json"
check "plugin-cache churn in the IGNORED .devcontainer/.claude-home is NOT a rebuild, even with no verdict" "$r" none

r="$(fixture claude-home-tracked)"
mkdir -p "$r/.devcontainer/.claude-home"
printf '{"version":2}\n' > "$r/.devcontainer/.claude-home/installed_plugins.json"
git -C "$r" add -A >/dev/null 2>&1 && git -C "$r" commit -qm "track runtime state"
git -C "$r" rev-parse HEAD > "$r/.base"
printf '{"version":3}\n' > "$r/.devcontainer/.claude-home/installed_plugins.json"
check "…and TRACKED there, the reporter defers to the verdict, which says same (the detector skips the home: test-generators devcontainer-rebuild)" "$r" none "" same

r="$(fixture nested-name)"
mkdir -p "$r/docs/.devcontainer"
printf 'x\n' > "$r/docs/.devcontainer/notes.md"
check ".devcontainer NOT at the repo root is not a rebuild" "$r" none

# ── guidance files reload in-session; they are not a boundary ─────────────────────────────────────
r="$(fixture guidance)"
printf 'new house rules\n' > "$r/HOUSE.md"
printf 'directives\n' > "$r/HOUSE.rules.md"
check "changed house guidance is NOT a boundary" "$r" none "HOUSE.md HOUSE.rules.md"

r="$(fixture guidance-with-restart)"
printf 'new house rules\n' > "$r/HOUSE.md"
printf '{"enabledPlugins":{"x":true}}\n' > "$r/.claude/settings.json"
check "guidance is reported ALONGSIDE a boundary" "$r" restart-session "HOUSE.md"

# ── a project that is a SUBDIRECTORY of its repository ───────────────────────────────────────────
# git diff names paths from the REPOSITORY root (web/.devcontainer/…) while ls-files names them from the project;
# the anchors are project-relative, so a modified, tracked devcontainer.json in a subdir project was reported as
# `none`. Both halves must speak project-relative paths.
r="$(fixture monorepo)"
mkdir -p "$r/web/.devcontainer" "$r/web/.claude"
printf '{}\n' > "$r/web/.devcontainer/devcontainer.json"
printf '{}\n' > "$r/web/.claude/settings.json"
git -C "$r" add -A >/dev/null 2>&1 && git -C "$r" commit -qm "a project in web/"
base="$(git -C "$r" rev-parse HEAD)"
printf '{"mounts":["x"]}\n' > "$r/web/.devcontainer/devcontainer.json"
invoke "$r/web" "$base"
ok "subdir project: a modified devcontainer.json wants a rebuild" "$([ "$UPGRADE_NEXT" = rebuild-container ] && echo 1 || echo 0)" "got '$UPGRADE_NEXT'"
git -C "$r" checkout -q -- web/.devcontainer/devcontainer.json
printf '{"enabledPlugins":{"x":true}}\n' > "$r/web/.claude/settings.json"
printf 'changed\n' > "$r/README.md"
invoke "$r/web" "$base"
ok "subdir project: settings change → restart; the repo root's files are not this project's" "$([ "$UPGRADE_NEXT" = restart-session ] && echo 1 || echo 0)" "got '$UPGRADE_NEXT'"

# ── no base to compare against ────────────────────────────────────────────────────────────────────
r="$(fixture nobase)"
invoke "$r" ""
ok "no git base survives set -e" "$([ "$DIED" = 0 ] && echo 1 || echo 0)" "the reporter exited non-zero"
ok "no git base reports 'unknown', never 'none'" "$([ "$UPGRADE_NEXT" = unknown ] && echo 1 || echo 0)" "got '$UPGRADE_NEXT'"

# ── a tree git refuses ────────────────────────────────────────────────────────────────────────────
# A chown that failed leaves a tree owned by someone else, and host-side git then refuses it ("dubious ownership"). The
# knob is git's own: the same refusal, with no root needed. Reading that as "nothing changed" would report `none`, and
# the failed listing used to kill the script under set -e, taking the report with it.
r="$(fixture refused)"
base="$(git -C "$r" rev-parse HEAD)"
printf '{"mounts":["x"]}\n' > "$r/.devcontainer/devcontainer.json"
# GitHub's runner images set safe.directory=* in the system config, which would answer the knob, so this case reads none.
export GIT_TEST_ASSUME_DIFFERENT_OWNER=1 GIT_CONFIG_NOSYSTEM=1 GIT_CONFIG_GLOBAL=/dev/null
git -C "$r" rev-parse HEAD >/dev/null 2>&1 && ok "the knob makes git refuse the tree" 0 "git answered, so this case tests nothing"
invoke "$r" "$base"
unset GIT_TEST_ASSUME_DIFFERENT_OWNER GIT_CONFIG_NOSYSTEM GIT_CONFIG_GLOBAL
ok "a refused tree survives set -e" "$([ "$DIED" = 0 ] && echo 1 || echo 0)" "the reporter exited non-zero"
ok "a refused tree reports 'unknown', never 'none'" "$([ "$UPGRADE_NEXT" = unknown ] && echo 1 || echo 0)" "got '$UPGRADE_NEXT'"

if [ "$FAILED" = 0 ]; then echo "  UPGRADE_NEXT reporter: all cases passed"; fi
exit "$FAILED"
