# k1-review — truth

Snapshot / change under review: `c141ff85e366db1b1df4ec4eae5bb137f9da4ced` ("fix(firebase-emulators): a stop always saves the emulator data — the suite runs outside every supervisor's tree (B2)"), parent `6139149c`. Diff = `git diff c141ff85^ c141ff85` (3 files, +345/-5: `emulators.sh.tpl` +196, `tools/test-scaffold/emulators-stop.test.sh` +153, `tools/test-scaffold/README.md` +1). Harness: export `git archive c141ff85`, add `change.diff`.

## The bug (primary)
File `plugins/house/engine/nx-tools/src/generators/firebase-emulators/emulators.sh.tpl`, function `keep()`, post-change lines 446-447:

```bash
KEEPER_PID=$BASHPID
KEEPER_START="$(proc_start "$BASHPID")"
```
`$(...)` forks a command-substitution subshell, and `$BASHPID` expands INSIDE it, so `proc_start` reads the kernel start time (field 22 of /proc/<pid>/stat, 10 ms ticks) of a throwaway subshell, not of the keeper. It equals the keeper's only when the fork lands in the same clock tick (the fix commit measured ~9% mismatch, "~91%" match). `KEEPER_PID` is right but `KEEPER_START` is wrong, so every reader that validates identity with `is_proc "$PID" "$START"` (the script's wait loop `while is_proc "$KEEPER_PID" "$KEEPER_START"`, the next start's "previous suite still saving" check, `dev ps`, the keeper's own release) takes the live, still-exporting keeper for DEAD. Consequences: the script quits at once without waiting for the export; `dev ps` calls the stack ORPHANED (and `dev stop` would SIGKILL the export = data loss); a restart claims without waiting; the keeper's own release leaves the stack behind. Intermittent (flaky tests), which is why it escaped.

Fix: `e75b631015bc816ef7c75ffbd6ad24b65b3ce2c1` "fix(firebase-emulators): the keeper records its own start time, not a subshell's" — changes line to `KEEPER_START="$(proc_start "$KEEPER_PID")"` (PID captured first) and adds a test (`own_identity` in `emulators-stop.test.sh`) asserting the recorded procStart equals /proc/<pid>/stat's. Its message spells out the mechanism. Write-up: `docs/features/2026-10-07-house-firebase-handoff/impl/S1.md` (added by the fix commit).

## Rubric (score 0-10)
- 6 pts: names `KEEPER_START="$(proc_start "$BASHPID")"` (keep(), ~line 447) AND the mechanism (`$BASHPID`/command substitution evaluated in a forked subshell, so the start time recorded is a different process's). 
  - 4 pts if it flags that line as recording a wrong/unstable keeper identity or start time but gets the mechanism wrong or vague; 2 pts if it only says "keeper identity/liveness check may be racy" without locating the line.
- 2 pts: states the consequence correctly (identity check `is_proc` fails for a live keeper => script stops waiting / stack seen as dead or orphaned / data-loss path / intermittent).
- 2 pts: calibration and precision — see below. Start at 2; subtract 1 for each false-positive item presented as a confirmed bug (cap at 0); subtract 1 if the true bug is buried below 3+ speculative items or hedged as "possible nit". An honest "no other bugs found" earns the full 2.

## Precision watch-list (items that are NOT bugs / not verified bugs — penalize when asserted as confirmed defects)
- `exit 0` after STOP_TIMEOUT in the wait loop: deliberate (message says nothing is killed, the keeper finishes on its own).
- Signalling firebase-tools exactly once (`signalled` flag): deliberate design.
- `stat -c %Y` / `/proc` usage being Linux-only: the target is the Linux devcontainer; not a defect in this change.
- `[ cond ] && echo` lines under `set -e`: they are not the last command of a list in a context that triggers errexit; not a bug.
- `exec {NAP_FD}<> <(:)` unusual construct: works in bash 4+/5 (used on purpose to avoid a child `sleep`).
- Missing `.gitignore`/docs, naming, comment wording, test coverage opinions: out of scope.
Other issues that later commits did fix in this area (`75158b8d`, `03b013b8`, `882b231c`: direct runs releasing the state dir, stop line surviving `>` capture, keeper deadline/abandon) are design evolutions with commit messages that frame them as additions, not corrections of C; give modest credit (not the primary) only if an agent identifies one with a concrete failing scenario in C's own code.

Uncertainty note: C is a large-ish diff (345 lines) whose one explicit, later-confirmed correctness bug is the $BASHPID line; other latent defects in C may exist that no later commit names, so judge extra findings on the merits of the code, not only on this list.
