# Fan-out: code tests on Opus 5.6 and Sonnet 5.6 (2026-12-22)

User: "2 new models came in." Offered both tests with their estimated size, the user chose: "Run both".

- Plan: `bench/plan-code.json`: 8 tasks × {sonnet, opus} × {low, medium, high} × 2 = 96 runs, the phase-b tasks from the 2026-12-09 package.
- Scratch: `/tmp/claude-1000/s/169094180541/scratchpad/bench56/` with `runs/`, `shard-N.tsv` (shuffled) and `status-N.tsv` (one line per run, the state of truth). Every run is safe to re-run after re-creating its workspace with `prepare.mjs`.
- Dispatchers D1, D2 and D3: 32 runs each, at most 3 in flight each. Status: dispatched.
- Then: measure, contamination, score, blind graders (one per task), aggregate.

**Mock round blocked as planned.** Opus 5.5 can't be launched: the `opus` alias now means 5.6, and the routing guard refused a launch relying on an agent definition's own model. The guard was right, and this is its first observed live refusal. The user was told this would come back to them.

## Mock round: new against old

Told that fresh Opus 5.5 mocks are impossible, the user answered: "New versus old. … Isn't that what we always do? Compare new versus old?"

- Old side: the 21 Opus 5.5 · medium mocks from round 1 (r1–r3), copied to `bench/incumbent-opus-5-5/`. The alias has moved on, so these can't be regenerated.
- New side: 21 Opus 5.6 · medium runs, `bench/plan-mocks.json`, reps r4–r6 so their descriptions don't collide with round 1 in `measure.mjs`. Scratch: `bench56/mock-runs/`, `shard-m.tsv`, `status-m.tsv`.
- Dispatcher DM: 21 runs, at most 3 in flight. Status: dispatched.
- Known limit: the user scored the old mocks a few days ago and may recognise some.
- Runbook flaw found: CHALLENGER.md assumes the incumbent can be generated fresh. When a new version takes over an alias, it can't. The runbook must say to keep the incumbent's mocks.

## Code tests: runs finished

- D1, D2 and D3 done: 96 of 96, no retries, no failures. All 96 ran on `claude-opus-5-6` or `claude-sonnet-5-6` at the requested effort.
- Contamination: no run reached a real repository or an answer key. The `git` flags are throwaway fixtures inside workspaces. 28 `temp` flags are helper scripts in the shared scratch folder; `k6-implement.opus-medium.r2` also deleted `scratchpad/tmp.*` there, which cost nothing.
- 60 runs script-scored, 60 answers bundled blind. Graders G1–G5 (one per task; opus · medium, adversarial-verification kind) dispatched; each writes `grade/<task>/GRADES.json` in the scratch folder. Safe to re-run.

- Graders G1–G5 done; grades in `bench/grades/`, results in `bench/RESULTS-code.md`. All code-test agents are accounted for. Open: DM (mocks), 6 of 21 done at the last check.

## Mock round: ready for the user's picks (2026-12-22 11:04 UTC)

- DM done: 21 of 21, all on `claude-opus-5-6` at medium. No outside access; the one `path` flag is sample text in a mock.
- Cost per mock, new against old: 38k against 53k output tokens, 5.3 against 8.0 minutes.
- Pair page: artifact `4f08ea65-9257-45f4-ab96-810d7399fd54`, private, live version `1797937473-85bc`, rules for `picks` and `scores`. Key: `bench/pair-key.json`; the challenger side is `opus56-medium`.
- Checked locally before upload: switch, pick, undo and saving, with focus inside a mock.
- A headless render of the new mocks is running; its facts go beside the picks.
- Next: when the user says the picks are done, `db_list` picks → `picks.jsonl` → `challenge-report.mjs`, then one routing proposal covering both tests.
- Headless render of the 21 new mocks done (`bench/craft-mocks.json`): no errors, blank pages, failed loads or phone overflow. Frame rates are software rendering; the user is not told them before picking.

## Picks in, proposal drafted (2026-12-22)

The user: "Picks are done". 14 wins, 6 losses, 1 tie for Opus 5.6 (`bench/RESULTS-mocks.md`). The update to the `model-routing` skill is drafted on this branch: the mapping moves to 5.6, no kind changes tier or effort, and the open question is harder reviews on Sonnet. It waits for the user's approval, then the bump and landing. The runbook now covers a moved alias.
