---
effort: emulator-stop-hang
summary: Stopping the emulators sometimes hung for 150 s and left the stack listed as running; the launcher dropped its own stop half-way, and dev stop reported before the stack was free. Both fixed at the source.
---

# The emulator stop that hung for 150 s

Follows `2026-11-25-scaffold-suite-reliable`, section 'emulator-reset "stack left running"', which saw this once, did not
find it, and made the test print the stop's output. That print is what CI run 51070055269 (attempt 1, on `f1403ae6`) gave us:
`evidence/ci-run-51070055269-attempt1-failed.log`.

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

## 3. Found on the way: the same 150 s on every stop, where nothing reaps

In a container whose PID 1 reaps nothing, the exited keeper stays a zombie and answers `kill -0`: the script waited on it for the
full limit every time, and past that `tail --pid` would have followed the log for ever. The engine has had the rule "a zombie is gone"
since `d440e1e7`; the script now has it too, and ends its own `tail`.

## Evidence

| | before | after |
|---|---|---|
| 30 launchers side by side for 50 s | 6 hangs in 436 stops | 0 in 508 |
| the handler made to take 1 s | hangs to the limit, every time | stops in 3 s |
| PID namespace whose PID 1 reaps nothing | waits to the limit, every time | stops in 3 s |

New checks, each run against `f1403ae6`'s engine, where it fails: `emulators-stop.test.sh` cases 11 (the signal sent as a nap
begins, the handler slower than the nap) and 12 (no reaper); `dev-engine.checks.mjs`, "on its way out", for a live and a
finishing stack.

No timeout was raised and nothing is retried.

## Release

Nothing to migrate: `tools/emulators.sh` and `tools/dev` are owned templates, rewritten by every upgrade. Nothing is versioned
or released here; that is Shy's call.
