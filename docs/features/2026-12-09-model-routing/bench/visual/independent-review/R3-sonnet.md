# R3 — independent analysis of the visual benchmark

## Recommendation
**Default: M2 at medium.** Mean 3.81 (n=21 mocks), 67% scored ≥4, only 5% scored ≤2. It is statistically indistinguishable from every higher cell of M2 and M4, and it costs about 8 min and ~53k output tokens per run, against 62 min and 365k for M2-max.
- **Escalate to M2 max** when a first mock is weak or the task is high-stakes and you want the best shot: mean 4.05, 8 of 21 scores were 5 (the most of any cell), and no scores ≤2. The gain over M2-medium is +0.23 (90% CI −0.19 to +0.62, task-clustered bootstrap). That is not proven, so treat max as an option, not a requirement.
- **Second choice: M4 at high.** Mean 3.76, no scores ≤2 and the lowest spread (sd 0.61). It is the safest floor. M4 xhigh and M4 max add nothing over it (+0.04 and −0.05, CIs span ±0.4), at 2 to 4 times the time.
- **Do not use M4 at medium** (3.10; −0.71 against M2-medium, CI −1.33 to −0.19). This is the only clear model-by-effort interaction.
- **Do not use M3 at any effort** (2.19–2.33; 57–67% of its scores were ≤2; effort changes nothing). Lowest on every task.
- **M1 needs effort** (medium 2.90 → xhigh 3.71, +0.80, CI +0.24 to +1.38). Even at xhigh it only matches M2-medium, at about 6 times the time, so there is no reason to pick it.
- **Exception — crane-icon-style tasks** (a single iconic mark): M2-medium scored 2.67 on it, while M4 xhigh and M4 max scored 4.0. Only 3 runs per cell, so this is a lead, not a finding.

## Insights
1. **Effort buys little once a model is capable (confidence: medium-high).**
   - M2: 3.81 / 3.62 / 3.90 / 4.05 for medium / high / xhigh / max. It is non-monotonic, and every difference has a CI that includes 0.
   - M4: the jump from medium to high is real (+0.66). Past high it is flat.
   - M1 is the only model that benefits across the whole range.
   - Effort mostly shows up as fewer failures and a few more 5s, not a better typical mock.
   - Pooled by effort, max (3.93) looks best, but only the two models that ran at max went into that pooled mean. That is a composition effect, not an effort effect.
2. **Model choice matters more than effort, and the ranking is stable across tasks (high).** M2 ≈ M4 > M1 >> M3. M3 is last on 6 of 7 tasks. M2 beats M4 at the same effort only at medium. At max, M4 − M2 = −0.24 (CI −0.90 to +0.38).
3. **The judge is reliable and is mostly judging the task (high on reliability, medium on the rest).**
   - The 28 hidden repeats agree: 22 identical, all within 1 point, r = 0.89.
   - Task difficulty dominates. Means run from coupon-drag 4.31 to cloud-plane, crane-icon, ship-rhythm and soft-light at about 2.95–2.98.
   - On the hard tasks even the good cells land around 3–4. Do not read the 3.x as "bad model".
4. **Tags tell a consistent story (medium).**
   - M2 and M4 are praised for beauty (+U), smooth motion (+J, +M) and clarity (+T). M3 is called ugly (U 81%) with flawed details.
   - M1 gets mixed tags: it is both +U and U/D.
   - Tags are sparse for rose-home (52% untagged) and soft-light (86% untagged), because of fatigue and because the tag set grew. They support direction only, not rates.
5. **Cost is not proportional to quality (high).** Mean time per attempt, from medium up: M2 8 min, 16 min, 37 min, 62 min. M4 is 6, 20, 46 and 75 min. Max uses 25–36 turns. Retries were rare (6 runs with more than one attempt, none unfinished). Outside-folder access: no findings in the sampled records, and I did not analyse it beyond that.

## What this data cannot tell
- One judge, 7 tasks, 21 mocks per cell. Cell differences under about 0.5 are noise. The bootstrap is clustered by task, and intervals are wide.
- Model names are unknown, and so are prices and plan weights, so "cost" here is only time and tokens. A cheap-but-slow model could change the ranking.
- Order confound: later positions score higher (r = 0.17; up to 0.38 on some tasks). Slower runs, which are the higher-effort ones, are shown later. The judge may be drifting, or fatigue/contrast effects may exist. Overall score by scoring time (first vs last third) is flat (3.18 vs 3.20), so the bias looks small, but it is not separable from the effort effect.
- Blind scoring with the question "would I start from this?" captures taste, not correctness or maintainability. There is no test of whether a 4 turns into a good real build.
- Mocks were made blind, with no rendering. Results do not transfer to workflows where the agent can see its own output, where effort may matter differently.
- M3 and M1 have no max cell, so the "max is best" claim covers only M2 and M4.
- Scripts are in /tmp/claude-1000/s/169094180541/scratchpad/review-bundle/out/R3-work/ (a.py, b.py).
