# Challenger round — runbook (for the model steward)

**Use it when** a new model, or a new effort setting, might replace the incumbent for visual / UX mocks. Don't re-score the matrix. The challenger makes mocks for the same 7 briefs. For each brief the judge sees *pairs*, challenger against incumbent, and picks the better one. The incumbent's mocks are the first round's runs, whose 1–5 scores are already known. Judge time: about 21 pairs, minutes rather than hours.

Today's incumbent is **Opus · medium** (the routing line: top · medium, two in parallel when it matters). The first round is `RESULTS.md`, with `DESIGN.md` for the page and protocol.

## What you need from the first round

| | |
|---|---|
| its runs dir | the folder of `matrix.json` + `<run>/workspace/index.html` (the first round ran in the session scratchpad's `bench/visual/runs`, which is not durable; wherever it now lives). **If it is gone, the incumbent's mocks are gone: this runbook can't pair against them** — stop and tell the user; the fallback is generating fresh incumbent runs through the same steps and re-scoring them, which is the long road. |
| its key | `bench/visual/key/visual-key.json` (label → run id) |
| its scores | `bench/visual/scores.jsonl` |
| the tasks dir | `bench/tasks/` (`v-*.json`, `v-*.prompt.md`, `v-RULES.md`) |

## Steps

Paths below: `$R1` = first round's runs dir, `$CH` = new challenger runs dir, `$SITE` = output site, `$KEY` = pair key. **`$KEY` lives outside `$SITE`** (the script refuses otherwise); `$SITE` is what the judge is served.

1. **The plan: only the challenger's cell.** `plan-challenger.json`:
   ```json
   { "repeats": 3, "groups": [ { "tasks": ["v-soft-light","v-cloud-plane","v-light-axis","v-rose-home","v-coupon-drag","v-ship-rhythm","v-crane-icon"],
                                 "cells": ["<model>:<effort>"] } ] }
   ```
   One cell. `challenge.mjs` refuses a runs dir with two. Three repeats, to match the incumbent's three runs per task.
2. **Generate the runs.**
   `node tools/model-bench/matrix.mjs plan-challenger.json <tasks-dir> $CH`
   It prepares an empty workspace and `prompt.md` per run (21 runs) and writes `$CH/matrix.json`. Launch each run as a subagent **with the challenger's model and effort named explicitly**, at most 9 at once, with the description `bench:<task>:<model>:<effort>:r<n>` (e.g. `bench:v-light-axis:fable:max:r2`) — the key `measure.mjs` reads back. Same rules as the first round: no browser, workspace only (`DESIGN.md`, *The run protocol*). Keep the fan-out ledger in the package's `handoffs/`.
3. **Measure what actually ran, and check for contamination.**
   `node tools/model-bench/measure.mjs <session-subagents-dir> --json` → the model and effort recorded on every turn (it must be the challenger's, not the requested one), tokens and time: the challenger's **cost per mock**.
   `node tools/model-bench/contamination.mjs <session-subagents-dir> $CH` → any run that left its folder or used a browser. Decide about flagged runs before pairing (drop them from `$CH/matrix.json` or pass `--finished=<file>` listing the ones to keep).
4. **Pair and blind.**
   ```
   node tools/model-bench/visual/challenge.mjs $CH <tasks-dir> $SITE $KEY \
     --round1-runs=$R1 --round1-key=<visual-key.json> --round1-scores=<scores.jsonl> [--incumbent=opus-medium]
   ```
   It pairs each challenger run with one incumbent run, at random and never the same incumbent run twice (a mock shown twice would give its side away; a challenger run left without one is reported `left unpaired`), blinds both under random labels, flips left and right at random, scans every run before pairing (exit 1 and `REFUSED` if any mock names a model — the fixed list or the run's own model name —, an effort, its run id or the bench's paths; a refused run costs no other run its pair — fix or drop it and re-run), adds the key bridge, and writes `$SITE/manifest.json` and `$KEY`. An incumbent run without a first-round score or page is left out with a `note:`.
5. **Publish the judge** with the database rule for the new collection. The page is `tools/model-bench/visual/judge/index.html` copied to `$SITE/index.html`. It declares its rules **at publish time**, and the first round's rules only cover `scores`. The picks need:
   ```json
   { "path": "picks", "read": "view", "write": "owner" }
   ```
   beside the existing `{ "path": "scores", "read": "view", "write": "owner" }`. Without it saving a pick fails with "Not saved". Publish from files (`publish_files`) so the mocks don't pass through the model, and open the page once yourself before giving the user the link. Pair mode switches on by itself, because the manifest has `pairs`; the home page then says "Which is better?". (Publishing is the user's call: ask first.)
6. **The user judges.** Keys: **1** A is better · **2** about the same · **3** B is better · **Space** switch A / B (when they don't fit side by side) · **R** replay · **P** phone / desktop · **Z** undo · **← →** step · **?** the brief. Mocks sit side by side when each fits at ≥ 60% scale, otherwise one at a time; then a pick waits until both sides have been shown, and a side shown for the first time restarts, so its entry motion is seen. Phone briefs usually fit, desktop ones on a wide window only. Each pick saves to `picks/<pairId>` as `{pairId, task, a, b, pick: 'a'|'b'|'same', ms, at}`.
7. **Read the picks and report.** Read the `picks` collection of the artifact (`db_list`), save it as `picks.jsonl` (one row per line), then:
   `node tools/model-bench/visual/challenge-report.mjs picks.jsonl $KEY [--json=out.json]`
   It prints, per task and overall: challenger wins / ties / losses / unjudged, the win rate (wins ÷ (wins + losses), ties left out) with a Wilson 95% interval, the incumbent's first-round score on the mocks it was paired with, and the overall verdict of the interval (`ahead`, `behind`, `inconclusive`), computed from unrounded bounds. Put it, the cost per mock from step 3 and the contamination result in a `CHALLENGER-<cell>-<date>.md` beside this file.
8. **Tidy.** `$SITE` and `$CH` are evidence, not conclusions: bin them unless the user says keep. Keep `$KEY` and `picks.jsonl` with the result note: without the key the picks mean nothing.

## When does the challenger replace the incumbent?

**The user decides.** The numbers only inform. A sensible default bar, all of which must hold:

- **It wins clearly more pairs than it loses**: the report's overall verdict is **`ahead`** (the lower end of the Wilson interval above 50%; at these sample sizes that already means a win rate above 70%). Read the verdict, not a hand rule: the bar moves with n. At 16 decisive pairs 12:4 just passes (lower end 0.505), at 18 pairs 13:5 does not (0.491), at 21 pairs it takes about 16:5. Ties are fine but don't count for it.
- **No task where it clearly loses** (a task with ≥ 2 losses and no wins is a flag to read, not an automatic no).
- **Its cost per mock is known** (step 3), and it is worth paying. A win at 7× the tokens (Opus max in the first round) is a different decision from a win at the incumbent's cost.
- The run set was clean (contamination checked, every run on the model and effort it claims).

Fewer than ~20 judged pairs, or an interval that straddles 50%: **inconclusive**, so the incumbent stays. More pairs need fresh runs on both sides, since each incumbent run sits in one pair only: there is no append mode yet, and a second `challenge.mjs` run rewrites `$SITE` and `$KEY` (give it a new `$KEY` and `$SITE`, and merge the two reports by hand). This is open, not solved.

## Limits worth knowing

- One judge, one sitting per round; the first round measured the judge's own repeat noise at about ±0.33 on a 1–5 score. Pair mode has no hidden duplicates, so it has no noise floor of its own, only the interval.
- 21 pairs is a small sample on purpose. Interval width is shown, never hidden.
- **The judge has seen every incumbent mock before**: they scored all of them in the first round. Recognising one tells its side, and familiarity can pull a pick either way. Fresh incumbent runs per round remove it, at the cost of generating them. Open, for the user to decide.
- **One run against one run.** The routing line for mocks that matter is the better of two incumbent runs; this round compares single runs, so it measures the challenger against the incumbent's typical run, not against that policy.
- The incumbent's scores are context for the reader of the report. The judge never sees them and they play no part in the win count.
- When the incumbent itself changes (a challenger is adopted), the first round stops being its record: the new incumbent's mocks are the challenger's runs, and they have **no 1–5 scores**. `challenge.mjs` leaves an unscored incumbent run out (`note:`), so before the next challenger either score the new incumbent's runs on the first round's page (`bundle.mjs --append` + `scores`) or accept that the next round needs that small extra step. This is open, not solved.

## Tests

`node tools/model-bench/visual/test/run.mjs` (Node only): the key bridge, the pairing and blinding, the report's numbers, and that `bundle.mjs` still blinds and bridges.
