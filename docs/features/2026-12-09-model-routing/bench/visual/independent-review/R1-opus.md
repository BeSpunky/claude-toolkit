# R1 — Independent analysis of the visual-mock scoring

Scripts: `/tmp/claude-1000/s/169094180541/scratchpad/review-bundle/out/R1-work/` (`a1.py` … `a6.py`, `load.py`).

## Method in brief

- Unit of analysis = **one mock** (294). A hidden duplicate's two showings are averaged into one mock score, so 28 mocks don't count twice.
- Tasks differ a lot in difficulty (task means from 2.93 to 4.37), so cells are compared on **task-centred** scores (mock score minus its task's mean). The design is fully balanced (every cell has 3 runs × 7 tasks), so the raw and centred rankings agree.
- Uncertainty: bootstrap of runs within task; paired cell-vs-cell **permutation tests** (labels shuffled within task); per-task win/loss counts; leave-one-task-out ranking; sensitivity runs dropping the fatigue-affected task.
- Also looked at P(score ≥ 4) ("a usable starting point"), P(score ≤ 2) ("a wasted run"), expected best of 2 or 3 runs, worst task per cell, cost (output tokens, wall time, turns), tags, test-retest on the hidden duplicates, and display order.

## Main table (mock means; centred = vs task mean)

| cell | mean | centred [95% CI] | P(≥4) | P(≤2) | worst task | median output tokens | median wall time |
|---|---|---|---|---|---|---|---|
| M2-max | 4.05 | +0.72 [+0.49,+0.96] | .67 | .00 | 3.0 | 309k | 49 min |
| M2-xhigh | 3.90 | +0.58 [+0.44,+0.77] | .71 | .00 | 3.0 | 237k | 37 min |
| **M2-medium** | 3.83 | +0.51 [+0.30,+0.75] | .67 | .05 | 2.7 | **46k** | **7 min** |
| M4-xhigh | 3.81 | +0.49 [+0.30,+0.68] | .71 | .00 | 3.3 | 242k | 44 min |
| M4-max | 3.81 | +0.49 [+0.25,+0.68] | .67 | .05 | 3.0 | 377k | 67 min |
| M4-high | 3.76 | +0.44 [+0.25,+0.63] | .67 | .00 | 3.3 | 99k | 20 min |
| M1-xhigh | 3.69 | +0.37 [+0.11,+0.63] | .62 | .10 | 2.5 | 238k | 30 min |
| M2-high | 3.67 | +0.34 [+0.06,+0.65] | .48 | .05 | 3.0 | 84k | 13 min |
| M1-high | 3.19 | −0.13 | .33 | .29 | 2.0 | 76k | 10 min |
| M4-medium | 3.10 | −0.23 | .29 | .19 | 2.0 | 26k | 5 min |
| M1-medium | 2.90 | −0.42 | .24 | .33 | 1.7 | 33k | 4 min |
| M3-medium | 2.33 | −0.99 | .14 | .57 | 1.3 | 35k | 3 min |
| M3-high | 2.31 | −1.01 | .05 | .62 | 1.0 | 55k | 4 min |
| M3-xhigh | 2.17 | −1.16 | .10 | .67 | 1.0 | 117k | 9 min |

(The CIs only resample runs within a task; they don't cover "a different set of tasks", so they are optimistic.)

Model main effects (centred): M2 +0.54, M4 +0.30, M1 −0.06, M3 −1.05.

## Recommendation

**Default: M2 at `medium`.**

- It sits in the top group that can't be told apart statistically: M2-medium, -high, -xhigh, -max, M4-high, -xhigh, -max, and M1-xhigh are all within about 0.4 of each other, and cell-to-cell noise is around ±0.25.
- It gets there at the **lowest cost in that group by a wide margin**: about 1/2 the output tokens of M4-high, 1/5 of any xhigh, 1/7 of M2-max, with a median of 7 minutes against 20–67.
- Head to head:
  - vs M4-high: +0.07, 4 wins / 3 losses over the tasks, p≈0.79. Tied.
  - vs M2-max: −0.21, 2 wins / 5 losses, p≈0.33. Not resolved.
  - vs M4-medium: +0.74, 6 wins / 0 losses, p<0.001. A real difference.
- M2 is also the most robust model: 2% of its mocks overall scored ≤2.

**When something else is better:**

1. **Quality matters more than wait and spend → M2-max.** It has the highest point estimate (4.05), never scored a task below 3, and is the top cell in every leave-one-task-out ranking. Its advantage over M2-medium is small (+0.2) and **not statistically established**, at about 7× the tokens and time. A cheaper way to buy the same quality: **2–3 M2-medium runs, keep the best.** Expected best of 2 is 4.21 and best of 3 is 4.43, against 4.05 for a single M2-max run, at around a third to a half of the tokens and with a parallel wait of minutes. This is the strongest practical lever in the data, because run-to-run variation (SD ≈ 0.48 within a cell) is as large as most cell differences.
2. **Icon / precise vector illustration (crane-icon) → M4 at high or above.** This is the one task type where M4 beats M2 by a margin that survives a test: +0.67 at high+, p≈0.015. One task, so this is moderate confidence. Data-clarity work (ship-rhythm) leans M4 / M1-xhigh too, but only by about 0.1–0.2, which is noise.
3. **Atmospheric / glow / 3D / "look" pieces (soft-light, rose-home, light-axis) → M2.** Its leads there are the largest: +1.12 (p≈0.006), +0.75 (p≈0.03) and +0.54 (p≈0.12). soft-light is the fatigue-affected task, though (below).
4. **If M2 is unavailable → M4 at `high`.** Not medium: M4 gains +0.67 from medium to high (0/6 tasks worse, p≈0.001), and nothing measurable from high to xhigh or max.
5. **If only M1 → it needs `xhigh`.** M1 medium→xhigh gives +0.79 (6 wins / 1 loss, p≈0.003).
6. **Never M3** at any effort for this judge. Its mean is −1.0, 57–67% of its mocks score ≤2, and more effort makes it no better, possibly worse.

## Insights (with confidence)

1. **Model choice matters far more than effort.** The spread between models is about 1.6 points (M3 to M2). Within the strong models, effort beyond each model's "knee" adds nearly nothing. *High confidence.*
2. **Effort has a model-specific knee, not a general "more is better".** M2 is already at its plateau at medium. M4's knee is at high. M1 keeps rising up to xhigh, the highest it was run at. M3 has none. The apparent pooled "max is best" (+0.61) is **an artefact**: only M2 and M4, the two best models, were run at max. *High confidence for M1/M4/M3; moderate for "M2 flat", since M2-max is +0.2 over medium without significance.*
3. **Run-to-run variance is large; best-of-n beats effort per token.** Within-cell SD is 0.48 on a 1–5 scale. Picking the best of 2–3 cheap runs beats one expensive run in expected score. *Moderate-high.* This assumes the judge can glance at a few candidates, which they evidently can (median scoring time about 24 s).
4. **The judge is highly consistent.** On the hidden duplicates, 22 of 28 got exactly the same score, all 28 were within 1 point, and the mean drift was 0.00. Differences of about 0.5 between cells are therefore about the mocks, not judge noise. *High confidence.*
5. **The strong models' edge is in craft and beauty, not correctness.** Among tagged showings, M2 and M4 carry +U (beautiful) 0.85/0.87, +D (crafted details) 0.62/0.51 and +M/+J (motion) at high rates. M3 is tagged U (ugly) 0.82 and D (flawed detail) 0.68. `B` (doesn't work) is almost never used (2 showings). So failures are aesthetic and detail-level, not broken pages. For M2/M4, more effort mainly raises +D (crafted details, 0.32→0.64) and lowers D (0.41→0.14); +U, +M and +T barely move. Effort buys polish of details, not a better concept: `I` (original idea) and `W` (wow) are flat across effort. *Moderate.* The tag vocabulary changed during scoring, and U and +U often appear together on one mock, so the tags read as "parts were ugly / parts were beautiful".
6. **Model fit depends on the kind of task.** M2 leads on atmosphere/glow/3D/mobile-look; M4 on the icon; data viz is a wash. *Moderate for the icon and soft-light, low for the rest* (one task per kind, 12 runs per model per task).
7. **Display order is confounded with effort but doesn't seem to bias scores.** Slow (high-effort) runs were shown later: max mocks were in the second half of their task 40 of 42 times. But within a cell and task, score residual versus position is r = −0.14, so later showing did not inflate scores. The effort results aren't an order artefact. *Moderate.* A contrast effect, judging against what came just before, can't be ruled out.
8. **Fatigue.** soft-light was scored in about 6.6 s median per mock, 40 of 46 untagged. crane-icon was also fast (16.8 s), largely untagged early on, and scored late. Dropping soft-light shrinks M2's lead (M2-max +0.57 = M4-max +0.57; M2-medium +0.37 vs M4-high +0.45), but no conclusion above flips. *High confidence that the recommendation is robust to this.*
9. **Process behaviour (curiosity).** M2 wrote scratch check scripts in about half its runs (it ran its code to verify it); M4 and M3 almost never did. Within M2 this made no difference to the score (+0.54 either way). A handful of runs at high or max effort touched paths outside their folder (system library dirs, `~/.cache`, `~/.local/bin`); none of this tracks quality. *Informational.*

## What this data cannot tell

- **Generalisation beyond 7 briefs and one judge.** Each task kind is n=1. The task-level CIs are not real "new task" uncertainty, and per-kind advice rests on one brief each.
- **Real cost.** There are no prices and no plan weights, so "cheaper" here means tokens and wall time only. M2's tokens may cost more or less per unit than M4's.
- **M1 and M3 at max** were never run, so M1's curve may keep rising; its xhigh is already competitive.
- **Whether the mocks lead to good final products.** The score is "would I start from this", judged on a first look of about 24 s median, not after iterating.
- **Scoring chronology.** `at` looks like a last-saved time. Some showings of one task carry timestamps days apart (e.g. light-axis pos 0 vs the rest), so the true scoring order, and with it fatigue effects within a task, can't be reconstructed exactly.
- **Tags are incomplete and inconsistent**: added mid-way, missing in fatigued tasks, mixed polarity on one mock. They are corroboration, not measurement.
- **Statistical power for fine choices.** Distinguishing M2-medium from M2-max or from M4-high (true differences of about 0.2 or less) would need several times more runs.
- **Interactive / iterative use.** Every run was one shot with no rendering ("working blind"). Models that benefit from seeing their output, or from feedback rounds, aren't measured.
