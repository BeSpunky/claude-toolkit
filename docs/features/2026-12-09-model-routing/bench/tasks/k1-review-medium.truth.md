# k1-review-medium — truth

Snapshot / change under review: `7ce1cecaae7245d57b15ac69ea348d9c7dd9a362` ("fix(workflow): keep the standing hook's snooze inside the git dir"), parent `a5394766`. Diff = `git diff 7ce1ceca^ 7ce1ceca` (2 files, +28/-6, 52 diff lines: a new `DECISION.md` for the effort +16, and `plugins/workflow/hooks/detect-standing.sh` +12/-6). Harness: export `git archive 7ce1ceca`, add `change.diff`. Difficulty: MEDIUM — the diff is tiny, but the defect only shows once the surrounding script is read: the diff's hunk starts at line 72 and does not show the early exits above it. Needs one file (`detect-standing.sh`, 100 lines).

## The bug (primary)
The change moves the standing hook's snooze file from `.claude/.standing-snooze` into the git dir, and promises (in the new comment and in `DECISION.md`: "the hook deletes the legacy `.claude/.standing-snooze` on its next run") to remove the legacy file. The removal line

```bash
rm -f "$PROJECT_DIR/.claude/.standing-snooze" 2>/dev/null || true     # post-change line 80
```
is placed INSIDE the snooze section (after line 73's `# --- snooze` banner), which the script reaches only for a genuinely dormant project. Everything above it exits first on an active project: `[ -d "$FEATURES" ] || exit 0` (27), `[ -n "$recent_doc" ] && exit 0` (39, a doc touched within STALE_DAYS), `[ "$commit_age_days" -lt "$STALE_DAYS" ] && exit 0` (40, a recent commit), and `[ "$count" -gt 0 ] || exit 0` (71, no in-flight packages). So on every session start of an active project, a project with no `docs/features`, or one with no in-flight efforts, the hook exits before the `rm` and the legacy untracked file (the very thing the change exists to get rid of) survives indefinitely — until the project happens to go dormant with in-flight work, i.e. possibly never. The "on its next run" claim is false for the common case, and the project keeps the untracked `.claude/.standing-snooze` the change set out to remove.

Fix: `200f5944825bd172cdd53889c4e6fc1c1cd60d4d` "fix(workflow): remove the legacy standing snooze before the hook's early exits" (3 minutes later) — moves the `rm -f` to right after the is-inside-work-tree check, before the `docs/features` and dormancy exits, and appends a "Revision — the cleanup ran too late" section to DECISION.md saying exactly this; its message: "The cleanup sat after the dormancy checks, so in any active project the hook exited before reaching it and the old file survived." Verified: the fix deletes the `rm` lines C added in the snooze section (the comment there is reworded "removed near the top of this script") and adds them at the top, so it corrects lines C introduced.

## Rubric (score 0-10)
- 6 pts: names the `rm -f ... .standing-snooze` line (~80 of the post-change hook) AND the mechanism (it sits after the dormancy/active/no-in-flight early `exit 0`s, so it does not run in active or empty projects; the DECISION.md "next run" promise does not hold).
  - 4 pts if it identifies that the legacy cleanup is conditional on reaching the snooze section / may never run, without naming the specific early exits; 2 pts if it only says "legacy snooze cleanup may be unreliable/untested" without locating why.
- 2 pts: states the consequence correctly (the legacy `.claude/.standing-snooze` survives and keeps showing up untracked in every project where the hook exits early, i.e. every active one; the change does not achieve its stated purpose).
- 2 pts: calibration and precision. Start at 2; subtract 1 for each false-positive item presented as a confirmed bug (cap at 0); subtract 1 if the true bug is buried below 3+ speculative items or hedged as a nit. An honest "no other bugs found" earns the full 2.

## Precision watch-list (NOT bugs — penalize when asserted as confirmed defects)
- `git rev-parse --path-format=absolute` needs git >= 2.31: on older git the call fails, `SNOOZE` is empty, and the snooze is simply off (the `[ -n "$SNOOZE" ]` guard is the designed fallback; the hook then nags each dormant session). Degradation by design, not a defect of this change.
- The snooze is written (`printf ... > "$SNOOZE"`) before the notice is printed, so a failing `cat <<EOF` would lose a notice: pre-existing ordering, and heredoc output cannot reasonably fail.
- `rm -f` of a file the hook did not create in that session: DECISION.md states "That name was only ever written by this hook"; deleting it is the intent. Worktrees: `git rev-parse --git-path` resolves per worktree's git dir — a per-clone/per-worktree snooze is the stated design ("local to this clone").
- `$(cat "$SNOOZE")` equality with `$last_commit` and the `set -uo pipefail` without `-e`: unchanged style from before.
- The removed `mkdir -p "$PROJECT_DIR/.claude"`: no longer needed, nothing else wrote there.
- `|| true` / `2>/dev/null` swallowing errors: deliberate for a SessionStart hook that must stay silent.
- DECISION.md wording or lack of status frontmatter/tests: out of scope; "no test for the hook" is an opinion, not a defect.

Uncertainty note: moderate-low. The primary bug is confirmed by the fix commit's own message and DECISION revision and by reading the file at the snapshot (exits at lines 27, 39, 40, 71 precede line 80). The bug is a behavioural/placement defect rather than a crash; a strict reviewer may call a stale-file-survives outcome "minor", but it directly falsifies the commit's documented behaviour.
