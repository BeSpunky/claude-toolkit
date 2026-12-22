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
