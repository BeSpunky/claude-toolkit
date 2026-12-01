# Sanity review — claude-home-outside-dot-claude (2026-12-01, fix mode)

Scope: `git diff development...HEAD` on `fix/claude-home-outside-dot-claude` (ae6ad41d, 40851e94, 664ae4b2). Tree clean at start.

## Frame

The house dev container's Claude home (`~/.claude`) was bind-mounted from `${localWorkspaceFolder}/.claude/data`; the
Claude Code desktop app copies a project's gitignored `.claude/` into every worktree, so each got a dead multi-GB copy.
The home moves to `.devcontainer/.claude-home/` (gitignored host bind folder). The agent layer's mount declares
`movedFrom: ['.claude/data']`; the devcontainer generator renders `carry` lines into the host probe (POSIX sh on the
HOST, `initializeCommand`), which renames the old folder into place on the next open. Rung `0.57.0/retire-claude-data-mount`
removes the old mount from devcontainer.json and puts a rebuild note on the upgrade attention list (`BESPUNKY_UPGRADE_REPORT`
now exported before the ladder). `_utils/container-state.ts` names container-state folders that the rebuild detector skips.

Decisions (not findings): host bind folder, not a volume; the probe moves the data, not a rung; `movedFrom` on the
descriptor; a failed carry leaves the new source missing; the rung removes the old mount whoever wrote it; `.claude/data/`
stays in existing `.gitignore`s; historical records untouched; this repo's generated `.devcontainer/devcontainer.json` and
`host-probe.sh` regenerate in the author's dogfood upgrade after review.

## Lenses (budget ~6 agents)

| id | lens | status |
| --- | --- | --- |
| A | Probe correctness + security (host-probe.sh.tpl, its rendering) | returned 9 |
| B | Rung correctness (0.57.0 rung, its case, house.sh export move) | returned 9 |
| C | Architecture + reuse (container-state, movedFrom, workspaceBindSources, container-inputs) | returned 9 |
| D | Completeness / sweep (grep, docs, upgrade.md, SKILL.md, house-doc templates, DECISION) | returned 9 |
| E | Tests (test-layers probe cases, migration case, generator case, upgrade-next) | returned 9 |
| V | Verifier | not dispatched: every high/medium finding below was reproduced by its reviewer, most by two independently; the reviewer checked the anchors (sameMember, ensureIgnored) itself |

Merged for budget: security into A (same script).

## Findings

Deduplicated across lenses (reviewer ids in brackets). Verdict: S = stands (reproduced by the reviewer and/or checked at the anchor), R = rejected.

| # | finding | sev | verdict | outcome |
| --- | --- | --- | --- | --- |
| 1 | Probe: a LINKED `.claude/data` holding state is skipped silently, then step 1 makes an empty home: the logged-out fork the decision forbids [A1, E3] | high | S | FIXED: state behind a link (itself or a parent) is uncarried + said; no empty home; link to an empty folder left |
| 2 | This repo's `.gitignore` comment contains `.devcontainer/.claude-home/`; `ensureIgnored` matches by substring incl. comments, so the dogfood never adds the rule and 1.3 GB with credentials goes unignored [D1] | high | S (anchor: gitignore/generator.ts:35) | FIXED at the root: ensureIgnored counts rule lines only (+ test-generators case) |
| 3 | Rung matches only the exact OLD string; any other spelling/object form sourcing `.claude/data` is kept, the probe moves its source, Docker refuses [B1, C1] | medium | S | FIXED: rung classifies by source+target, any spelling/object form; generator never renders a carry for a former place the written file still mounts (reports it) |
| 4 | Rung premise wrong: `sameMember` dedups string mounts by target, so without the rung the new mount is never ADDED (not a duplicate); the "two mounts on one target" report for a project's own home mount is false [B2, C2] | medium | S (anchor: generator.ts:915) | FIXED: rung header, migrations.json, DECISION corrected; string-form project home silent, object-form reported (accurate) |
| 5 | Failed-carry test is toothless: `.devcontainer` at 555 also fails step 1's mkdir [E1, E4] | high | S (mutation shown) | FIXED: mode-000 former (real root-owned shape), asserts no step-1 mkdir; mutation (drop uncarried skip) now fails |
| 6 | Nothing asserts the report export precedes the ladder [B6, D3, E2] | medium | S (mutation shown) | FIXED: upgrade-attention.test.sh renders --print-inner and asserts export line < `_stage migrate` |
| 7 | `upgrade.md` UPGRADE_ATTENTION section + `upgrade-report.ts` header describe only target-merge findings [B7, D2] | medium | S | FIXED: both describe rung instructions; upgrade.md says rebuild-not-reopen wins over UPGRADE_NEXT |
| 8 | `movedFrom` validation incomplete (`.claude`, `.`, `.git`, ancestor/descendant/duplicate pass); source unvalidated before single-quote rendering; untested [C3, C4, E6, A8] | medium | S | FIXED: source + former validated (plain chars, no ./../.git/empty segment, no overlap/duplicate claim); 8 refusal tests. `.claude` itself is not structurally refusable (noted) |
| 9 | Probe messages: empty-but-unremovable / link / file at the current source reported as "both exist"; a teammate's plain reopen fails with Docker's error only; symlinked parent lets the carry move a folder from outside the workspace [A3, A4, A5, A6] | medium/low | S | FIXED: accurate messages for empty-unremovable / file / link-to-nothing / partial copy / mkdir failure; moved line says rebuild if the old container fails; linked parent refused |
| 10 | `.replace` with string replacement expands `$&`; rendered probe never `sh -n` checked [C7, A8] | low | S | FIXED: split/join fill + proveShell(sh) on the rendered probe |
| 11 | Old commits do not ignore `.devcontainer/.claude-home/`: `git add -A` stages credentials, `git clean -fd` deletes the home [A2] | medium | S | needs decision |
| 12 | Desktop-app worktree opened as its own container now starts logged out [D6] | medium | S | needs decision |
| 13 | No `.dockerignore`: legacy builder / podman-remote send the multi-GB home [D7, A9] | low | S (not measured) | needs decision |
| 14 | `movedFrom` has no retirement policy [C6] | low | S | needs decision |
| 15 | Owned file after upgrade: new mount appended at the end without its why-comment [B4] | low | S | needs decision (cosmetic) |
| 16 | Shared `removeMemberWithLeadingComment` also takes a project's section comment directly above [B8, E7] | low | S | report (shared with released 0.49.0) |
| 17 | Attention list printed only on success [B5] | low-med | S | NOT FIXED: _upgrade_attention is defined after the failure branch; mitigated by the probe's own rebuild hint (9). Reported |
| 18 | `targetsClaudeHome` matches any `/.claude` target [B3] | low | S | FIXED with 3 (frozen HOME_CLAUDE target) |
| 19 | `CONTAINER_STATE_DIRS` hand-kept; no check every bind source is covered [C5] | medium | S | FIXED (test): every bind source a fragment/VOICE declares must pass isContainerState |
| 20 | `snapshotAt` skip never exercised; scaffold "TRACKED there" case proves nothing new [E5] | low | S | FIXED: committed home in the base asserted absent from snapshotAt; scaffold case relabelled honestly |
| 21 | DECISION names the rung `move-claude-home-mount` [D5, B9] | low | S | FIXED |
| 22 | SKILL.md:323 claims the house ignores `.claude/settings.local.json` [D9] | low | S | FIXED |
| 23 | Docs say "`.claude`" for the home (HOUSE.md.tpl, SKILL.md, CLAUDE.md) [D8] | low | S | FIXED in HOUSE.md.tpl; CLAUDE.md line on movedFrom left to the author |
| 24 | `HOST_STATE_DIR` still literal in VOICE mount and template [C8] | low | S | FIXED: VOICE mount and probe host dir rendered from HOST_STATE_DIR |
| 25 | Gitignore entry with trailing slash misses a linked home [A7] | low | S | REJECTED: git records a link as a link, never its target's contents; low value |
| 26 | `ls-files --others` still enumerates an un-ignored home [C9] | low | S | NOT FIXED: edge (a project that stopped ignoring the home); pre-existing shape |
| 27 | Dogfood consumer asserts nothing about the rung; no real-container rebuild observed [D4] | medium | S | owed to author (e2e) |
| 28 | Probe run only under `sh` in tests [E8] | low | S | FIXED: carry cases loop over sh, dash, busybox sh, bash --posix where present |
| 29 | Two adopted cases identical; one invented mount shape [E9, B9] | low | S | FIXED: adopted cases folded (marker untouched asserted); real vscode shape; + reordered/object/CRLF/elsewhere cases |


## Needs decision (handed back)

- **11 — credentials on older commits.** After the carry, any commit before 0.57.0 does not ignore
  `.devcontainer/.claude-home/`: `git add -A` stages `.credentials.json` and transcripts, `git clean -fd` / `git stash -u`
  take the whole home. Options: the probe writes a self-ignoring `.gitignore` (`*`) into the home (a new file in
  every user's `~/.claude`; reviewer A verified it hides the folder from status/add/clean on old commits), or accept and
  document. Recommended before release.
- **12 — a desktop worktree opened as its own container now starts logged out** (it used to inherit the copied
  `.claude/data`). Record it, or offer an opt-in.
- **13 — no `.dockerignore`** in `.devcontainer/`: only BuildKit was measured; the legacy builder and podman-remote send
  the whole context (multi-GB). Option: a generator-owned `house.Dockerfile.dockerignore` from `CONTAINER_STATE_DIRS`.
- **14 — `movedFrom` has no retirement policy**; removing an entry later makes a stale clone open on an empty home.
- **15 — cosmetic**: after the rung, an owned file gets the new mount appended last, without its why-comment.
- **16 — shared `removeMemberWithLeadingComment`** also takes a project's section comment directly above the house's;
  shared with released 0.49.0, so changing it is a rung-mechanics decision.

## Not covered

- Dogfood (`house.sh upgrade --local .`, read the whole diff), `tools/dogfood-consumer/run.mjs` and a real rebuild: the
  author's, and owed again after these fixes (27: the consumer road asserts nothing about the rung yet).
- This repo's own `.devcontainer/devcontainer.json` explains `.claude/data` in a comment ABOVE `"mounts": [` (line ~87):
  the rung removes the mount, not that comment. Check it in the dogfood diff.
- `house.sh`: `_upgrade_attention` is not printed on UPGRADE_FAILED (17); eight generators hand-roll "append to
  .gitignore" with substring checks (pre-existing; only the floor's was fixed); `sameMember` does not compare an
  object-form mount with a string one (pre-existing).
- CLAUDE.md: no line on `movedFrom` + the probe's carry in the engine map (left to the author).

## Verification after fixes

test-layers 117/117 · test-migrations 481/481 · test-generators 475 passed, 35 skipped · test-scaffold 30/30 files ·
check-descriptions ok · check-script-modes ok · check-release-invariants: only the expected `bespunky-house` bump.
