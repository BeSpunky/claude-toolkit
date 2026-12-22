# Sanity review: emulator-stop-hang

Mode `fix`. Scope `f1403ae6...HEAD` (7fbac5a5).

**Frame.** `dev stop` of a Firebase suite hung 150 s and then called stopped a stack that was still listed. Three causes and fixes are in
`../DECISION.md`. Binding: root cause, no raised timeouts, no retries, no unrequested compatibility, no release or landing.

**Lenses.** R1 correctness and concurrency, with architecture and clean code. R2 tests and completeness. V adversarial verification of
what weighs. The orchestrator reads the same code and checks the low findings.

## Findings

No separate verifier ran: the weighty findings came with measured reproductions, and the orchestrator re-proved each code one with a check that fails on the old code, or by hand.

| # | Finding | Severity | Verdict | Outcome |
|---|---|---|---|---|
| 1 | `lockHolders` counts whoever has the lock file open, so a stop could SIGTERM a `ps`, another stop or a waiting start; every stop now reached it | high | stands | fixed in `lib/stacks.mjs` (shared flock in fdinfo), new check |
| 2 | Case 11 passed on the unfixed code 5 of 29 times and failed on the fixed code under load | high | stands | fixed: signal inside a confirmed nap |
| 3 | The drain ended any `tail` after 2 s, losing the end of the log when it was behind | medium | stands (reproduced with GNU tail) | fixed: only for a zombie keeper |
| 4 | The lock wait was silent for up to 240 s | medium | stands | fixed: progress every 5 s, holders named |
| 5 | An ordinary stop now ends a daemon left holding the lock, without saying so | medium | stands | named, tested, recorded in DECISION; the behaviour is the user's to confirm |
| 6 | The CI log was ignored by git (`*.log`) | medium | stands | renamed to `.txt` |
| 7 | DECISION claimed more for case 11 than was true | medium | stands | corrected |
| 8 | Bare `kill -0` takes a zombie for alive in shared-browser, worktree-domains and house.sh's upgrade lock | medium/low | stands | fixed (one line each) |
| 9 | Waits of `dev stop` add up (240 + 180 + 240 s) | medium | rejected | each bounds a different thing; one shared budget would cut a save short |
| 10 | Output in the 0.5 s after a Ctrl+C is not shown again | low | rejected | the log keeps it; a fork per pass is not worth it |
| 11 | Release invariants fail without a bump | low | known | the user's release call |

## Verification after the fixes

30 of 30 `tools/test-scaffold/*.test.sh`, test-layers, test-generators, test-migrations and script modes pass. The new checks fail on f1403ae6's
three templates. Owed again: the 30-launcher stress run. Not covered: aarch64, a real ubuntu-26.04 runner, a real firebase-tools.
