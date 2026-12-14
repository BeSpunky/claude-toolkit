# Fan-out ledger — visual bench phase 1 (bench/visual/DESIGN.md)

Approved by the user 2026-12-14: "Build and run it". 294 runs = 7 tasks × 14 cells (fable/opus × medium/high/xhigh/max; sonnet/haiku × medium/high/xhigh) × 3 repeats.
Runs dir: /tmp/claude-1000/s/169094180541/scratchpad/bench/visual/runs (matrix.json there; re-creatable with tools/model-bench/matrix.mjs — safe to re-run, it wipes each workspace).
Dispatch: three orchestrator subagents (O-r1, O-r2, O-r3), one per repeat, each at most 3 runs at once (9 total), so ~300 completion notices stay out of the main context. Each orchestrator keeps its own status file /tmp/claude-1000/s/169094180541/scratchpad/bench/visual/status-rN.tsv (run id, status), the source of truth for this ledger.
Measure: node tools/model-bench/measure.mjs ~/.claude/projects/-home-shy-Projects-claude-toolkit/3ef6cb78-7d72-4442-90e8-a68d6d2b7350/subagents (nested runs land there too, as in phase B).

| unit | status |
|---|---|
| O-r1 (98 runs) | launched |
| O-r2 (98 runs) | launched |
| O-r3 (98 runs) | launched |
| judge page + bundler (main session) | building |

## 2026-12-14 ~19:00 UTC — judge page published (test), loop verified
Artifact "Mock judging": slug bc3461cb-fece-431c-9d58-9edfe6c53bbb, https://claude.ai/artifact/QEwQ5Ac9Kb4t2KgUCBRJSn — db declared (rules: scores read view, write owner). Published with 8 early mocks as a test; the full bundle replaces them.
Verified: bundle (blind labels, duplicates), craft (0 errors, 60 fps at concurrency 1; favicon served), page locally against a db stand-in (score, tags, keys from inside a mock, phone frame, undo, resume), and the real db by db_write/db_query/delete. Not verified: the page's own db calls on claude.ai (the browser pane is not signed in) — first thing to confirm when the user opens it.
