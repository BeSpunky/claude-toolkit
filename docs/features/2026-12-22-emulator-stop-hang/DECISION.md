---
effort: emulator-stop-hang
status: concluded
concluded: 2026-12-23
summary: Stopping the emulators sometimes hung for 150 s and left the stack listed as running; the launcher dropped its own stop half-way, and dev stop reported before the stack was free. Both fixed at the source.
tags: [nx-tools, house, dev-engine, firebase, emulators, bash, ci]
---

# The emulator stop that hung for 150 s

Follows `2026-11-25-scaffold-suite-reliable`, section 'emulator-reset "stack left running"', which saw this once, did not
find it, and made the test print the stop's output. That print is what CI run 51070055269 (attempt 1, on `f1403ae6`) gave us:
`evidence/ci-run-51070055269-attempt1-failed.txt` (`.txt`, since the repo ignores `*.log`).

**The product was at fault, not the test.** A developer could hit all three faults below.

## 1. Why the stop hung: bash dropped the rest of the stop handler

`emulators.sh` did the whole stop in its TERM/INT/HUP trap (`request_stop`). The script spends nearly all its time in
`nap`, a `read -t 0.5`. Bash runs a trap *inside* the `read` it interrupted, with that read's timeout still counting; the
first `$(…)` the handler makes past the timeout jumps out of the `read`, and the rest of the handler never runs, silently
(seen on bash 5.2.37 and 5.3.9; in the source, `zread` → `check_signals` → `check_read_timeout` → `longjmp`).

`request_stop` set `STOPPING=1`, then ran `date` and `stat`, and only then told the keeper. Cut off in between, the script
believed it had asked and the keeper had heard nothing (`status: running`, no `emulators.stop` file, no "stopping" line:
`evidence/hang-before-fix-snapshot.txt`). It gave up at `STOP_TIMEOUT + 30` = 150 s; the keeper then saw it gone, and saved
at once. Cut one step earlier, `STOP_SINCE` stayed 0 and it gave up immediately ("after 1797947129s").

Not only a loaded-CI fault: the window is the handler's own run time out of each 0.5 s.

**Fix:** the trap only sets a variable; the loop does the work after the nap, as the keeper already did. The rule is written
at `nap`. `plugins/voice/scripts/listen.sh` had met the same bash behaviour and avoided `read -t`; the only other timed read
in the repo (`mock-harness/serve.sh`) has no trap.

## 2. Why it was still listed: `dev stop` reported on free ports, not on the stack

A stack is alive while its lock is held (`lib/stacks.mjs`), and `ps`, a claim and `emulator-data.sh reset` go by that. `dev
stop` waited for the lock only for a stack that was already FINISHING when asked (`84dee0cf`). For a live one it returned once
the claimer was gone, the work had written its result and the ports were free, while the keeper still held the lock for the
moment it takes to release the stack. Normally the script outwaits the keeper, so this showed only once fault 1 made it leave first.

**Fix:** every stop waits for the lock. Work that has written its result is waited for, not signalled (the FINISHING road used
to send it a SIGTERM during its release). An abandoned or failed export is also reported only once the lock is free.

Two consequences, from the review. *Who holds it* is now read from the lock itself (`/proc/<pid>/fdinfo`), not from who has the file open: a
`ps`, a second stop or a start waiting its turn opens it to ask, and was sent the SIGTERM meant for the stack. And a daemon that a served
command left holding the lock is now ended by an ordinary stop, by name; before, the stop said stopped and `ps` then listed the stack ORPHANED.

## 3. Found on the way: the same 150 s on every stop, where nothing reaps

In a container whose PID 1 reaps nothing, the exited keeper stays a zombie and answers `kill -0`: the script waited on it for the
full limit every time, and past that `tail --pid` would have followed the log for ever. The engine has had the rule "a zombie is gone"
since `d440e1e7`; the script now has it too, and ends its own `tail` (only then: any other tail may still be behind, and is waited for). The review's
sweep found the same bare `kill -0` in `shared-browser` and `worktree-domains` (a few seconds and a needless SIGKILL per stop) and in
`house.sh`'s upgrade lock (a killed upgrade would block the next until the container restarts); same rule there.

## Evidence

| | before | after |
|---|---|---|
| 30 launchers side by side for 50 s | 6 hangs in 436 stops | 0 in 512, on the final code |
| the handler made to take 1 s | hangs to the limit, every time | stops in 3 s |
| PID namespace whose PID 1 reaps nothing | waits to the limit, every time | stops in 3 s |

New checks, each run against `f1403ae6`'s engine, where it fails: `emulators-stop.test.sh` cases 11 (the signal sent
inside a nap, the handler slower than the nap) and 12 (no reaper); `dev-engine.checks.mjs`, "on its way out", for a live stack (`ps` still
lists it) and a finishing one (its work was signalled), a process that only has the lock file open, and a daemon left behind. Case 11 first
waited for a nap to *begin*, and in review passed on the old code 5 times in 29 and failed on the fixed code under load; the probe it has
now failed 16 of 16 on the old code and passed 8 of 8 on the fixed code under the same load.

No timeout was raised and nothing is retried.

## Release

Prepared on this branch at Shy's request: `@bespunky/nx-tools` 0.60.2 and `bespunky-house` 0.59.2, above 0.60.1 / 0.59.1, which
`ci-human-steps` landed first. Nothing to migrate: `tools/emulators.sh`, `tools/dev`, `shared-browser` and `worktree-domains`
are owned templates, rewritten by every upgrade. Landing and publishing are Shy's call.

## Final verification (on the reviewed code)

All 30 scaffold files, the layer, generator and migration tests pass; the stress run above. The real Supabase tripwire on a
laptop: 155 passed, 5 failed, all from that machine (no `psql`; and the case about a tree under `/tmp` ran under `~/.cache`,
because `/tmp` was at its quota). The real Postgres tripwire refuses to run there (no closure for that Ubuntu). CI covers both.

## Release verification (rebased on `8d4ab42a`)

- **Consumer dogfood:** 189 passed, 0 failed, 6 skipped (real database boots: no closure for this Ubuntu). Baseline: the released 0.60.0.
- **This repo's own upgrade**, on the build before the last rebase: `UPGRADE_OK`, whole diff read, nothing unexpected. It lands only
  once npm has 0.60.2.
- **A real firebase-tools 15.32.1 suite** (auth, functions, ui; no Java here, so no firestore or storage), same build, through
  `nx run firebase:emulators`: 4 of 4 `dev stop`s took about 2 s, exported, and left nothing listed.
- **Suites:** all 30 scaffold files; generators 533 passed (38 skipped); migrations 518; layers 126. Release invariants and the publish dry run pass.
- The dry run first refused a stale Firebase table: npm had moved `re2js` 2.12.0 to 2.13.0. Refreshed, with no version or Node
  requirement changed; the generator, migration and layer tests and a new Firebase app (24 passed) were rerun on it.
