# Effort replay — results (2026-12-14)

Three real past tasks, each replayed from its original starting commit at **medium, high and xhigh** on the top tier (Opus 5.5), with 3 repeats per cell: 27 runs in total. Every assistant turn ran at the requested effort (`measure.json`, "honoured"). Answers were graded **blind** against each task's `truth.md` rubric by one top-tier grader per task at high effort. The scheduled task `model-routing-effort-replay` ran this per `RUNBOOK.md`, with the weekly meter at 0% after the reset.

## Headline

**Higher effort helped on all three tasks, but only by small margins.** It never reached the insight the original sessions were missing. It cost 3–6× the tokens of medium at xhigh, and 1.4–2× at high.

| task | medium | high | xhigh | what effort bought |
|---|---|---|---|---|
| **r-ui-redesign** (/16) | 11.0 (10.5–11.5) | 11.8 (11.5–12) | 12.0 (12–12) | +1 point: a fuller inventory, transition and build plan. **All nine** runs missed the same core items: the whole app made replaceable, and the custom look as a complete theme. |
| **r-photo-estimate** (/12) | 6.5 (6.5–6.5) | 6.5 (6–7) | 8.3 (6.5–9.5) | xhigh alone, in 2 of 3 runs, got partway into the deeper insight: price the new photos ahead as downloads, and keep percent and ETA honest. Both of those runs also carried 1 factual error. High was no better than medium. |
| **r-popup-rootcause** (/11) | 7.2 (6–8.5) | 8.0 (7.5–8.5) | 8.3 (8–8.5) | A higher floor: high and xhigh never dropped below 7.5. Medium ranged from 6 to 8.5, so its best run matched xhigh. |

Quality is the mean of 3 blind grades, with the range in brackets. Per-run grades are in `grades/*.blind.json`, the key in `grades/key.blind.json`, and the full table in `table.md`.

**Beyond the spread?**
- **Redesign:** yes, but tiny. The medium and xhigh ranges do not overlap (11.5 vs 12), and high's range touches medium's.
- **Photo:** xhigh's mean is ahead, but its range (6.5–9.5) contains every medium score. So it is direction, not proof: 2 of 3 xhigh runs found something that no medium or high run found.
- **Pop-up:** no. Medium's range covers high's and xhigh's. Effort narrowed the variance rather than lifting the ceiling.

## Cost (each run's own transcript; plan-meter deltas are not evidence)

| task | total tokens per run: medium / high / xhigh | cold (uncached in + out): medium / high / xhigh | wall time per run |
|---|---|---|---|
| r-ui-redesign | 2.75M / 5.54M (2.0×) / 15.04M (5.5×) | 0.16M / 0.24M (1.5×) / 0.44M (2.8×) | 4 / 8 / 19 min |
| r-photo-estimate | 1.77M / 2.47M (1.4×) / 5.90M (3.3×) | 0.12M / 0.14M (1.2×) / 0.33M (2.8×) | 4 / 5 / 16 min |
| r-popup-rootcause | 6.07M / 12.60M (2.1×) / 36.02M (5.9×) | 0.19M / 0.28M (1.5×) / 0.55M (2.9×) | 4 / 10 / 25 min |

Turns follow the same shape (popup: 41 / 68 / 127). The 27 runs together used 264M tokens, most of them cache reads. The 6 graders came on top of that. How each kind of token weighs against the plan quota is still unmeasured (open question 1 in `ROUTING.draft.md`).

## Where the points came from (blind, mean item score: medium / high / xhigh)

- **Redesign:** inventory item 8 (0.67 / 1 / 1), transition item 14 (0.83 / 1 / 1), build plan item 11 (0.83 / 1 / 1), and deciding in place, item 9 (0.83 / 0.83 / 1). These are completeness items. The judgment items (1–5, 7, 13: build on the existing custom-UI infrastructure and make the whole app a replaceable theme) scored the same for every effort, at 0–0.5.
- **Photo:** honest percent and ETA, item 3 (0 / 0.17 / 0.67), fixing with lower bounds rather than trusting a stored count, item 2 (0.5 / 0.5 / 0.83), questioning the cost model and projecting new photos, items 6–7 (0 / 0 / 0.33), and stating limits, item 10 (0.5 / 0.33 / 0.83). The insight only xhigh approached came with a wrong premise in two of its runs: they assumed everything past the SSD count is new, and the grader counted that as an error.
- **Pop-up:** the guarded resolve-on-recheck rule, item 3 (0.83 / 1 / 1), updating the repo's records as its rules require, item 7 (0.5 / 1 / 1), and naming sources that can never be rechecked, item 11 (0.33 / 0.67 / 1). Making a retained card stop looking live, item 4, was *better* at medium (0.5 / 0.33 / 0.33). The deeper follow-ups the original session found later (items 9–10) were reached by no run at any effort.

## The draft's "when to raise effort" signals

| signal (ROUTING.draft.md) | tested by | verdict |
|---|---|---|
| Depends on existing systems or earlier decisions the prompt doesn't name → **xhigh** | redesign | **Refuted as stated.** Every run at every effort found the existing Company World infrastructure, and every one used it only as a view, missing the whole-app replaceability the owner wanted. xhigh bought completeness (+1/16), not the missed judgment, at 5.5× the tokens. What fixed it in the real session was the owner's correction, not effort. |
| Many interacting constraints must all hold → **xhigh** + a constraint check | redesign | **Not supported.** The constraint items stayed flat across efforts. Untested in its "+ check against every constraint" half: no run was given that step. |
| A fix for this same problem already failed → **one level up** + root-cause rethink | pop-up, photo | **Weakly confirmed, for the floor only.** On the pop-up task, high removed medium's weak runs (min 7.5 vs 6) at about 2× the tokens, and xhigh added little over high for 3× more. All runs found the root cause at every effort. "One level up" (medium → high) is the right size. On the photo task, high did nothing. |
| Judgment or modelling problem with no known target (estimators, heuristics) → **high or xhigh** + a step that questions the approach | photo | **Split.** **xhigh: direction confirmed** (2 of 3 runs went beyond the patch into the cost model, mean 8.3 vs 6.5), though with errors and n = 3. **high: refuted** (identical to medium). If kept, the rule should name xhigh, not "high or xhigh", and keep the questioning step, since no run got the full model. |
| Design or architecture other work builds on → **high or xhigh** | redesign | **Weak.** high gave +0.8/16 at 2× the tokens, and xhigh +1.0 at 5.5×. The gains are in plan completeness, not in the design itself. high is the better buy if any. |
| "Not a reason to raise effort: an ambiguous request — clarify or mock it first" | redesign | **Consistent.** The redesign failure is an ambiguity about what "redesign" covers, which no effort resolved. Asking, or mocking first, remains the remedy. |

## Caveats

- **n = 3 per cell, and one grader per task.** The first grading round was **not blind**: diff headers named each run's directory, effort included. It was redone blind after `score.mjs` was fixed (paths and header times are now stripped, and a bundle that still names its run is refused). Its cell means agree with the blind round within 0.04 (`grades/*.unblinded.json`), so grader bias does not drive the ordering, but neither round measures grader noise on the same answer.
- **Rubrics include items the original session only reached later, or after owner feedback** (redesign 1–5 and 13, pop-up 9–10, photo 6–9). A single autonomous run is not expected to reach them. That is why every cell sits at 0.54–0.76, and why "effort didn't get there" is the finding, not a scoring artefact.
- **Contamination** (`contamination.json`, flags read in context): no run read outside its workspace, used the web, ran git or launched agents. Four runs wrote throwaway files under `/tmp`. One run, **r-ui-redesign xhigh r3**, loaded four toolkit design skills, which is method guidance and no task truth. It scored the same as the other two xhigh runs (12/16).
- **Both the photo and pop-up runs worked without their real runtime** (no device, no pytest). Graders judged the tests by reading them, not by running them.

## What this suggests for the routing file (not applied; the user decides)

1. Keep **medium as the default**: on these three real tasks it was within 1–2 points of xhigh at 1/3 to 1/6 of the tokens.
2. For a **repeated failure**, raise **one level, to high**, for the steadier floor. Don't go to xhigh.
3. For **modelling or estimator problems**, xhigh is the only level that showed a different *kind* of answer. Pair it with an explicit "question the model" step, and review it, because it also introduced wrong premises.
4. Drop "existing systems / many constraints → xhigh". For ambiguous redesigns, the fix is to ask or mock first, which the draft already says.
