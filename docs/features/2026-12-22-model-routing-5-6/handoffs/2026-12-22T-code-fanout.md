# Fan-out: code tests on Opus 5.6 and Sonnet 5.6 (2026-12-22)

User: "2 new models came in." Offered both tests with their estimated size, the user chose: "Run both".

- Plan: `bench/plan-code.json`: 8 tasks × {sonnet, opus} × {low, medium, high} × 2 = 96 runs, the phase-b tasks from the 2026-12-09 package.
- Scratch: `/tmp/claude-1000/s/169094180541/scratchpad/bench56/` with `runs/`, `shard-N.tsv` (shuffled) and `status-N.tsv` (one line per run, the state of truth). Every run is safe to re-run after re-creating its workspace with `prepare.mjs`.
- Dispatchers D1, D2 and D3: 32 runs each, at most 3 in flight each. Status: dispatched.
- Then: measure, contamination, score, blind graders (one per task), aggregate.

**Mock round blocked as planned.** Opus 5.5 can't be launched: the `opus` alias now means 5.6, and the routing guard refused a launch relying on an agent definition's own model. The guard was right, and this is its first observed live refusal. The user was told this would come back to them.
