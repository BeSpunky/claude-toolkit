# Challenger round — runbook (for the model steward)

**Use it when** a new model, or a new effort setting, might replace the incumbent for visual / UX mocks. Don't re-score the matrix. **Each round generates both sides fresh**: the challenger and the incumbent make mocks for the same 7 briefs in one plan, so the judge never meets an incumbent mock from an earlier round and a later round needs no append mode. For each brief the judge sees *pairs*, challenger against incumbent, and picks the better one. About 21 pairs, minutes rather than hours.

Today's incumbent is **Opus · medium** (the routing line: top · medium, two in parallel when it matters). The first round is `RESULTS.md`, with `DESIGN.md` for the page and protocol.

## When the new model takes over the incumbent's alias

A new version of the same model (Opus 5.5 → 5.6) moves the alias at once: `opus` launches the new one, the old one can no longer be launched, and a fresh incumbent is impossible. Then the old side is the incumbent's **kept** mocks. So every round keeps the mocks of the cell that is routed when it ends, in its package (`bench/incumbent-<model>/`), and the next round uses them if it must. The latest set is `docs/features/2026-12-22-model-routing-5-6/bench/incumbent-opus-5-6/`.

- Give the new runs rep numbers the old ones did not use (r4–r6), or `measure.mjs` mixes them up.
- `challenge.mjs` tells cells apart by run id, so build one runs dir with the two sides under different model names (e.g. `opus` for the kept side, `opus56` for the new one) and a `matrix.json` listing both.
- The judge may recognise old mocks; say so in the result.

## What you need

Only the tasks dir, `bench/tasks/` (`v-*.json`, `v-*.prompt.md`, `v-RULES.md`). Nothing from the first round: no runs, key or scores (except when the alias has moved, above).

## Steps

Paths below: `$RUNS` = this round's runs dir, `$SITE` = output site, `$KEY` = pair key. **`$KEY` lives outside `$SITE`** (the script refuses otherwise); `$SITE` is what the judge is served.

1. **One plan, both cells.** `plan-challenger.json`:
   ```json
   { "repeats": 3, "groups": [ { "tasks": ["v-soft-light","v-cloud-plane","v-light-axis","v-rose-home","v-coupon-drag","v-ship-rhythm","v-crane-icon"],
                                 "cells": ["opus:medium", "<model>:<effort>"] } ] }
   ```
   Exactly two cells: the incumbent and the challenger. `challenge.mjs` takes one runs dir holding both (simpler than two dirs: one plan, one `matrix.json`, one contamination pass) and refuses any other count. Three repeats each per task by default, so every challenger run has its own incumbent run.
   **Cost:** the incumbent's runs are part of the round's spend, roughly double a challenger-only round.
2. **Generate the runs.**
   `node tools/model-bench/matrix.mjs plan-challenger.json <tasks-dir> $RUNS`
   It prepares an empty workspace and `prompt.md` per run (42 runs) and writes `$RUNS/matrix.json`. Launch each run as a subagent **with that run's own model and effort named explicitly**, at most 9 at once, with the description `bench:<task>:<model>:<effort>:r<n>` (e.g. `bench:v-light-axis:fable:max:r2`) — the key `measure.mjs` reads back. Same rules as the first round: no browser, workspace only (`DESIGN.md`, *The run protocol*). Keep the fan-out ledger in the package's `handoffs/`.
3. **Measure what actually ran, and check for contamination.**
   `node tools/model-bench/measure.mjs <session-subagents-dir> --json` → the model and effort recorded on every turn (it must be the requested one, per cell), tokens and time: each cell's **cost per mock**.
   `node tools/model-bench/contamination.mjs <session-subagents-dir> $RUNS` → any run that left its folder or used a browser. Decide about flagged runs before pairing (drop them from `$RUNS/matrix.json` or pass `--finished=<file>` listing the ones to keep).
4. **Pair and blind.**
   ```
   node tools/model-bench/visual/challenge.mjs $RUNS <tasks-dir> $SITE $KEY [--incumbent=opus-medium]
   ```
   The incumbent is the `--incumbent` cell (default `opus-medium`); the other cell is the challenger. It pairs each challenger run with one incumbent run of the same task, at random and never the same incumbent run twice (a mock shown twice would give its side away; a challenger run left without one is reported `left unpaired`), blinds both under random labels, flips left and right at random, scans every run before pairing (exit 1 and `REFUSED` if any mock names a model — the fixed list or the run's own model name —, an effort, its run id or the bench's paths; a refused run costs no other run its pair — fix or drop it and re-run), adds the key bridge, and writes `$SITE/manifest.json` and `$KEY`. Exit 2 if the dir doesn't hold the incumbent's cell plus exactly one other.
5. **Publish the judge** with the database rule for the new collection. The page is `tools/model-bench/visual/judge/index.html` copied to `$SITE/index.html`. It declares its rules **at publish time**, and the first round's rules only cover `scores`. The picks need:
   ```json
   { "path": "picks", "read": "view", "write": "owner" }
   ```
   beside the existing `{ "path": "scores", "read": "view", "write": "owner" }`. Without it saving a pick fails with "Not saved". Publish from files (`publish_files`) so the mocks don't pass through the model, and open the page once yourself before giving the user the link. Pair mode switches on by itself, because the manifest has `pairs`; the home page then says "Which is better?". (Publishing is the user's call: ask first.)
6. **The user judges.** Keys: **1** A is better · **2** about the same · **3** B is better · **Space** switch A / B (when they don't fit side by side) · **R** replay · **P** phone / desktop · **Z** undo · **← →** step · **?** the brief. Mocks sit side by side when each fits at ≥ 60% scale, otherwise one at a time; then a pick waits until both sides have been shown, and a side shown for the first time restarts, so its entry motion is seen. Phone briefs usually fit, desktop ones on a wide window only. Each pick saves to `picks/<pairId>` as `{pairId, task, a, b, pick: 'a'|'b'|'same', ms, at}`.
7. **Read the picks and report.** Read the `picks` collection of the artifact (`db_list`), save it as `picks.jsonl` (one row per line), then:
   `node tools/model-bench/visual/challenge-report.mjs picks.jsonl $KEY [--json=out.json]`
   It prints, per task and overall: challenger wins / ties / losses / unjudged, the win rate (wins ÷ (wins + losses), ties left out) with a Wilson 95% interval, and the overall verdict of the interval (`ahead`, `behind`, `inconclusive`), computed from unrounded bounds. Put it, each cell's cost per mock from step 3 and the contamination result in a `CHALLENGER-<cell>-<date>.md` beside this file.
8. **Tidy.** `$SITE` and `$RUNS` are evidence, not conclusions: bin them unless the user says keep, except the mocks of the cell that is routed after the round, which are the next round's incumbent (see above). Keep `$KEY` and `picks.jsonl` with the result note: without the key the picks mean nothing.

## When does the challenger replace the incumbent?

**The user decides.** The numbers only inform. A sensible default bar, all of which must hold:

- **It wins clearly more pairs than it loses**: the report's overall verdict is **`ahead`** (the lower end of the Wilson interval above 50%; at these sample sizes that already means a win rate above 70%). Read the verdict, not a hand rule: the bar moves with n. At 16 decisive pairs 12:4 just passes (lower end 0.505), at 18 pairs 13:5 does not (0.491), at 21 pairs it takes about 16:5. Ties are fine but don't count for it.
- **No task where it clearly loses** (a task with ≥ 2 losses and no wins is a flag to read, not an automatic no).
- **Its cost per mock is known** (step 3, against the incumbent's), and it is worth paying. A win at 7× the tokens (Opus max in the first round) is a different decision from a win at the incumbent's cost.
- The run set was clean (contamination checked, every run on the model and effort it claims).

Fewer than ~20 judged pairs, or an interval that straddles 50%: **inconclusive**, so the incumbent stays. More pairs mean another round: a new plan, fresh runs on both sides, a new `$KEY` and `$SITE`, and the two reports merged by hand. Nothing is appended to an earlier round.

## Limits worth knowing

- One judge, one sitting per round; the first round measured the judge's own repeat noise at about ±0.33 on a 1–5 score. Pair mode has no hidden duplicates, so it has no noise floor of its own, only the interval.
- 21 pairs is a small sample on purpose. Interval width is shown, never hidden.
- **One against one, and what that means for the routing.** The routing's policy for mocks that matter is two runs in parallel and the user picks one. This round compares single runs of the two cells. That policy lifts both cells alike, so the comparison is fair for the routing decision; it measures the cells against each other, not the policy itself.
- Both sides are fresh each round, so the judge has not seen these mocks before, and the incumbent's mocks carry no scores of any kind into the report.

## Tests

`node tools/model-bench/visual/test/run.mjs` (Node only): the key bridge, the pairing and blinding from one two-cell runs dir, the report's numbers, and that `bundle.mjs` still blinds and bridges.
