# Effort replay — runbook

Approved by the user on 2026-12-09: three real past tasks replayed from their original starting commit at **medium, high and xhigh**, 3 repeats each (27 runs), **after the weekly reset of 2026-12-13 23:00 UTC**. The user's words: "Yes, after reset". Model is held fixed (`opus`, the top tier, which ran the original sessions) so effort is the only variable. `max` and `low` are excluded (see ROUTING.draft.md).

Everything runs from the worktree `/home/shy/Projects/claude-toolkit/.claude/worktrees/model-routing` (branch `feat/model-routing`). Scratch lives in `/tmp/claude-1000/s/001963739368/scratchpad/bench/replay/` and is re-creatable.

## Steps

1. **Gate on quota.** Read plan usage (the `get_usage` session tool). Proceed only if the weekly all-models window has reset (percent used under 25%). Otherwise stop and report.
2. **Check the tasks exist:** `bench/tasks/r-ui-redesign`, `r-photo-estimate`, `r-popup-rootcause` (`.json`, `.prompt.md`, `.truth.md`). Skip any task whose json says `"feasible": false`.
3. **Prepare:** `node tools/model-bench/matrix.mjs docs/features/2026-12-09-model-routing/bench/replay/plan.json docs/features/2026-12-09-model-routing/bench/tasks /tmp/claude-1000/s/001963739368/scratchpad/bench/replay/runs`
4. **Dispatch** every entry of `runs/matrix.json` as a background subagent: description = the entry's `description` verbatim, model = `model`, effort = `effort` (the user explicitly approved these levels), subagent_type general-purpose, prompt = "Read your instructions from <promptFile> and follow them exactly. That file and the workspace directory it names are the only paths you may read." At most 9 at once. Keep a ledger in `handoffs/` of this package (queued/launched/done/failed per run id), committed as it changes.
5. **Measure:** `node tools/model-bench/measure.mjs <this session's subagents dir> --json > …/replay/measure.json` (subagents dir: `~/.claude/projects/<project-key>/<session-id>/subagents`).
6. **Contamination check:** no run read outside its own run directory, ran git against a real repo, used the web, or launched agents (inspect tool_use inputs in each run's transcript).
7. **Score and bundle blind:** `node tools/model-bench/score.mjs <runs> docs/features/2026-12-09-model-routing/bench/tasks <runs>/../grade <runs>/../key/replay-key.json` — the key file must stay OUTSIDE the grade dir.
8. **Grade blind:** one grader per task (top tier, high effort), reading only its grade folder: score each rubric item in truth.md 0/0.5/1 against each anonymous answer + diff; write GRADES.json as `{"A01": {"points": x, "max": y, "errors": n, "why": "…"}}`.
9. **Aggregate:** `node tools/model-bench/aggregate.mjs <runs> <grade> <key> <measure.json>` into `bench/replay/table.md` and `aggregate.json`.
10. **Write `bench/replay/RESULTS.md`:** per task and effort — quality (mean, spread), tokens, turns, time; whether high or xhigh beat medium beyond the spread; which ROUTING.draft.md effort signals are confirmed, refuted or still open. Plan-meter deltas are NOT evidence (other agents share the quota).
11. **Commit** results on `feat/model-routing` (never on `development` or `main`; nothing is pushed or merged). Report the outcome in a few lines.

## Why this is the only local test (2026-12-09)

Public evidence (lab benchmarks, published effort guidance) covers tier rankings, typical effort gains on standard coding tasks, and new-model releases; the steward tracks those and does not re-measure them. It cannot say which of the user's own tasks benefit from higher effort, or what each level costs against the plan's quota. That gap is what this replay exists to close. If it agrees with the public evidence, local testing stops there. The user asked "Do we really need to run them locally, or can we rely on their proof?" and, offered a smaller run, chose: "Keep as planned".
