# R2: independent analysis of the visual-mock scores

Scripts: `/tmp/claude-1000/s/169094180541/scratchpad/review-bundle/out/R2-work/` (`load.py`, `a1.py`–`a4.py`, pure Python, seeded).
Unit of analysis: the mock (294); a mock shown twice gets the mean of its two scores. All cell means are balanced over the 7 tasks (3 runs each, n = 21 per cell).

## Recommendation

**Default: M2 at medium effort.** It scores 3.83, is statistically tied with every more expensive cell, and costs about 8 minutes and 53k output tokens per mock.

**M2 at max is the best cell on the point estimate (4.05) but the gain over M2-medium is not established**: +0.21, 95% CI −0.19 to +0.62, permutation p = 0.32, at 8× the wall time (65 min mean, up to 2 h 47 min) and 7× the output tokens.

When a different choice is better:

| Condition | Choice | Evidence | Confidence |
|---|---|---|---|
| One mock, no time limit, wanting the highest chance of "keep as is" | M2-max | most 5s (8 of 21 vs 4 for M2-medium), top cell in 6 of 7 leave-one-task-out rankings, 51% bootstrap chance of being the true best cell | low-medium |
| The M2-medium mock came out below 4 | re-roll M2-medium first; escalate only if it fails again | after a sub-4 first draft, expected final score is 3.98 with a medium re-roll, 4.03 escalating to M2-max; the re-roll costs 1/3 of the time | medium |
| Icon / static illustration (the crane icon) | M4 at xhigh (or max) | M4 at high+ 3.78 vs M2 at high+ 3.11 (p = 0.013, uncorrected, one task); M4-xhigh and M4-max both scored 4,4,4 where no M2 cell exceeded 3.33 | low (one task) |
| M2 not available | M4 at high | 3.76; xhigh and max add nothing for M4 (+0.05 each) at 2–4× the time | medium-high |
| Only M1 available | xhigh only | 3.69 at xhigh vs 2.90 at medium | medium-high |
| Never | M3 at any effort; M4 or M1 at medium | see insights 1 and 2 | high |

## The numbers

| Cell | Mean | ≥4 | ≤2 | 5s | Mean time | Output tokens | Time vs M2-medium |
|---|---|---|---|---|---|---|---|
| M1-medium | 2.90 | 24% | 33% | 1 | 4.7 min | 37k | 0.6× |
| M1-high | 3.19 | 33% | 29% | 3 | 10.5 min | 84k | 1.3× |
| M1-xhigh | 3.69 | 62% | 10% | 4 | 29 min | 230k | 3.7× |
| **M2-medium** | **3.83** | 67% | 5% | 4 | 8 min | 53k | 1× |
| M2-high | 3.67 | 48% | 5% | 5 | 16 min | 103k | 2.0× |
| M2-xhigh | 3.90 | 71% | 0% | 4 | 37 min | 234k | 4.6× |
| M2-max | 4.05 | 67% | 0% | 8 | 65 min | 382k | 8.0× |
| M3-medium | 2.33 | 14% | 57% | 0 | 3 min | 40k | 0.4× |
| M3-high | 2.31 | 5% | 62% | 0 | 4.4 min | 60k | 0.6× |
| M3-xhigh | 2.17 | 10% | 67% | 0 | 12 min | 158k | 1.5× |
| M4-medium | 3.10 | 29% | 19% | 1 | 5.6 min | 33k | 0.7× |
| M4-high | 3.76 | 67% | 0% | 2 | 21 min | 120k | 2.6× |
| M4-xhigh | 3.81 | 71% | 0% | 2 | 46 min | 250k | 5.7× |
| M4-max | 3.81 | 67% | 5% | 4 | 86 min | 460k | 10.7× |

Costs include retries (6 runs had two attempts). Prices are unknown, so cost is given as time and tokens only.

Key contrasts (difference of task-balanced means; CI from a bootstrap over tasks and runs; p from permuting runs within task):

| Contrast | Diff | 95% CI | p | Tasks won/tied/lost |
|---|---|---|---|---|
| M2-max − M2-medium | +0.21 | −0.19, +0.62 | 0.32 | 5/0/2 |
| M2-xhigh − M2-medium | +0.07 | −0.29, +0.45 | 0.77 | 2/4/1 |
| M2-medium − M2-high | +0.17 | −0.31, +0.67 | 0.54 | 3/2/2 |
| M2-medium − M4-medium | +0.74 | +0.21, +1.33 | 0.001 | 6/1/0 |
| M2-medium − M4-high | +0.07 | −0.38, +0.52 | 0.79 | 4/0/3 |
| M2-max − M4-max | +0.24 | −0.38, +0.95 | 0.42 | 3/2/2 |
| M4-high − M4-medium | +0.67 | +0.29, +1.10 | 0.001 | 6/1/0 |
| M4-max − M4-high | +0.05 | −0.38, +0.43 | 1.0 | 3/2/2 |
| M1-xhigh − M1-medium | +0.79 | +0.19, +1.38 | 0.002 | 6/0/1 |
| M2-medium − M1-xhigh | +0.14 | −0.48, +0.86 | 0.63 | 3/1/3 |
| M1-medium − M3-medium | +0.57 | −0.05, +1.19 | 0.03 | 4/1/2 |

No multiple-comparison correction was applied; treat any p above about 0.01 as suggestive.

## Insights

1. **The model matters more than the effort, and M3 is unusable for this judge.** Model means on the three shared efforts: M2 3.80, M4 3.56, M1 3.26, M3 2.27. M3 gets ≤2 on 62% of mocks, never a 5, zero "Wow" tags, and "Ugly" on 82% of tagged showings. More effort does not help M3 (2.33 → 2.31 → 2.17). Confidence: high.

2. **Effort pays differently per model: each model has a threshold, then a plateau.**
   - M2 is already at its plateau at medium (3.83 / 3.67 / 3.90 / 4.05).
   - M4 jumps from medium to high (3.10 → 3.76, p = 0.001), then is flat (3.81, 3.81).
   - M1 climbs all the way (2.90 → 3.19 → 3.69) and only reaches the top group at xhigh.
   - M3 is flat at the bottom.
   So "medium" is safe only on M2. Confidence: high for the M4 and M1 jumps, medium for the M2 plateau (it cannot rule out a real gain of up to about 0.6 from max).

3. **The top group is a seven-way tie this data cannot split.** M2 (all four efforts), M4 (high, xhigh, max) and M1-xhigh sit between 3.67 and 4.05; all pairwise CIs span zero. Bootstrap probability of being the true best: M2-max 51%, M2-xhigh 14%, M4-max 13%, M1-xhigh 8%, M2-medium 6%. Within that tie, cost differs 8–11×. Confidence: high that the tie is real at this sample size.

4. **A weak mock is mostly a hard brief, not bad luck, so escalating buys little.** Run-to-run SD within a cell and task is 0.61; between-cell differences explain 54–86% of score variance within a task. Low scores cluster by task: no M2 cell exceeds 3.5 on ship-rhythm or 3.33 on crane-icon. After a sub-4 M2-medium draft (33% of the time), the expected final score is 3.98 re-rolling medium, 4.01 escalating to xhigh, 4.03 to max, 4.03 switching to M4-high. Confidence: medium (3 runs per cell per task).

5. **Models have task profiles.** M2 leads on glow, 3D and atmosphere-of-light briefs (soft-light 4.21 vs M4 3.08; light-axis 4.04 vs 3.50; rose-home 4.33 vs 3.58). M4 leads on the icon (3.78 vs 3.11 at high+) and is level or slightly ahead on cloud-plane, coupon-drag and ship-rhythm. Dropping soft-light makes M4-max tie M2-max (3.94 each). Confidence: low-medium; each profile rests on one task.

6. **The judge is consistent.** Of 28 hidden duplicates, 22 got the identical score and 6 moved by one point; none moved by two. Implied noise SD of a single score is about 0.33, well under the run-to-run SD of 0.61. The noise in this benchmark is generation variance, not judging. Confidence: high (though 28 pairs, and 4 from the fatigued task).

7. **Later-shown mocks were scored slightly lower, which works against high effort.** Within the same cell and task, score falls 0.12 per 10 positions (permutation p = 0.004). Max runs were shown at mean position 34, medium at 16–21. Applying the slope moves M2-max to 4.18 and M4-max to 3.97, and leaves M2-medium at 3.81. The slope is uneven across tasks (negative in four, flat or positive in three), and position is tangled with scoring session, so this is a sensitivity bound, not a correction. Confidence: medium that the drift exists, low on its size.

8. **Spending more inside a cell does not buy quality.** Within a cell and task, score correlates 0.09 with output tokens and 0.11 with seconds. The four longest runs (2.4–3.1 h) scored 2, 5, 3, 5. Confidence: medium-high.

9. **Tags agree with scores and say what separates the models.** Quality tags add 0.8–1.5 points task-adjusted; fault tags subtract 0.7–1.5; "Generic" is neutral (0.00). "Wow" (mean score 4.68) goes to M2 23%, M4 16%, M1 15%, M3 0% of tagged showings. M4's distinguishing fault is "Ugly" at 60% of tagged showings against 38% for M2, despite similar "Beautiful" rates (87% vs 85%): M4 mocks are more often mixed. Higher effort mainly removes "Flawed detail": M2 39% → 19%, M4 42% → 10% from medium to max. Confidence: medium (tags were optional and the set changed mid-scoring).

10. **Self-checking style differs by model and did not predict score.** M2 wrote scratch check files in about half its runs at every effort (42 of 84); M4 in 6 of 84; M3 in none. Within model and task, using scratch checks correlates −0.03 with score. Eleven `path` findings (reads of system folders such as `/usr/bin`, `~/.cache`) occur in 7 runs, all at xhigh or max. The data does not show whether any run rendered the page against the rules. Confidence: medium on the pattern, none on rule compliance.

## Fatigue check

soft-light was scored at a median 5.5 s per mock with 40 of 46 showings untagged; rose-home had 24 untagged, coupon-drag 9. soft-light still discriminates strongly (cell means from 1.00 to 4.67) and its 4 duplicates agree (three identical, one +1). Excluding every untagged showing keeps the order: M2-max 4.05, M4-max 3.94, M4-high 3.83, M4-xhigh 3.83, M2-xhigh 3.76, M1-xhigh 3.69, M2-medium 3.62. In that subset M2-medium drops to 0.2 below M4-high, because soft-light is M2's best task and M4-medium's worst. So the M2-medium default leans partly on the fatigued task; the M2-over-M4 gap at high effort does too.

## What this data cannot tell

- **Price or plan cost.** Only time and token counts are known. If M2 costs much more per token than M4 or M1, the default could change; M4-high and M1-xhigh are the alternatives at 2.6× and 3.7× the time.
- **Differences under about 0.5 points between cells.** With 21 mocks per cell and 7 tasks, CIs are about ±0.4 to ±0.6. Whether M2-max truly beats M2-medium needs roughly 4–5× more runs of those two cells.
- **Other task kinds.** Seven briefs, each kind represented once. Every per-kind statement rests on one brief.
- **Other judges.** One person's taste, on their own projects.
- **Iteration.** Every mock was a one-shot from an empty folder, built blind. Nothing here measures how the models respond to feedback on a draft, or work with a browser available, which is how a real mock is usually refined.
- **Whether "max" helps M1 or M3**: not run.
- **Order effects cleanly.** Position, generation time, effort and scoring session are entangled; scoring ran over about 6.5 days in separate sessions.
- **Tag rates across tasks.** Quality tags, `X`/`+X`, `O` and `G` first appear at different times, so their absence early on means nothing.
