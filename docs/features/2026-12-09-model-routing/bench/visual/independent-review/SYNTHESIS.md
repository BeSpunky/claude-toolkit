# Independent review of the scoring — where the three agree (2026-12-21)

The user asked for agents to "review separately. And independently. Have them draw their own conclusions … Do not bias them in any way. I want to verify that the recommendations that come through are uniform."

**How:** three analysts were each given only the raw bundle: the briefs, the scores, the key, cost per attempt, outside-access and a facts-only README (`BUNDLE-README.md`). They got no analysis, no recommendation and no routing draft. The models were relabelled M1–M4 so that no analyst could favour a model by name, including its own maker's. Each analyst ran on a different model and alone. Unblinding: **M1 = Sonnet, M2 = Opus, M3 = Haiku, M4 = Fable.**

| | R1 (on Opus) | R2 (on Fable) | R3 (on Sonnet) |
|---|---|---|---|
| **Default for mocks** | Opus · medium | Opus · medium | Opus · medium |
| **Is max better?** | Not established (+0.2, p≈0.33) | Not established (+0.21, CI −0.19…+0.62) | Not established (+0.23, CI −0.19…+0.62) |
| **When quality matters most** | Best of 2–3 Opus·medium (best of 3: 4.43, against 4.05 for one max) | One shot with no time limit: Opus·max | High stakes: Opus·max |
| **After a weak medium mock** | (covered by best-of-N) | Re-roll medium first (expected 3.98, against 4.03 for max at 3× the time) | Escalate to Opus·max |
| **Icons / illustration** | Fable at high or above (+0.67, p≈0.015, one task) | Fable·xhigh (one task, low confidence) | Fable xhigh/max (3 runs, a lead only) |
| **If Opus is unavailable** | Fable·high, never Fable·medium | Fable·high, never Fable·medium | Fable·high |
| **Sonnet** | Needs xhigh | Never at medium; needs xhigh | Reaches the top only at xhigh, at ~6× the time |
| **Haiku** | Never | Never | Never |
| **Model vs effort** | Model matters far more; each model saturates at its own effort | Same: Opus flat from medium, Fable jumps at high, Sonnet needs xhigh | Same |
| **"Max is best"** | Artefact: only the two best models ran max | (implicit) | Composition effect |
| **Judge reliability** | Consistent (22/28 identical) | Consistent | Consistent (r = 0.89) |

## Uniform: all three, independently

1. **Opus at medium is the default** for visual / UX mocks: in the top group, and the cheapest member of it by far.
2. **Max's lead is not established** (about +0.2, with an interval that crosses zero), at about 8× the time.
3. **Effort helps only up to each model's own threshold:** medium for Opus, high for Fable, xhigh for Sonnet, never for Haiku. Above it, effort adds nothing measurable.
4. **Fable is the fallback, at high and never at medium.** Sonnet needs xhigh. **Haiku must not make mocks.**
5. **Icons may be Fable's kind of task**, though it rests on one task (crane-icon), so all three call it a lead.
6. **The judge is consistent**, so the differences come from the mocks, not from noisy scoring.

## Not uniform

- **How to buy extra quality.** R1: the best of 2–3 Opus·medium mocks, which beats one max on expected score at lower cost. R2: re-roll medium after a weak mock, and keep max for one-shot work with no time limit. R3: escalate to max. They agree that max is unproven; they differ on whether to use it at all.
- **Scoring order.** R3 saw later mocks scoring higher, confounded with effort. R2 saw them scoring slightly lower, so max may be underrated by about 0.1. R1 found no inflation. Together they say the effect is small and its direction unclear.
- **The tired task (soft-light).** R1: dropping it shrinks Opus·medium's lead but flips nothing. R2: the lead "leans partly" on it.

## Against the first analysis (`../RESULTS.md`)

The three agree with it on every main point: Opus·medium as default, max ahead but unproven, Fable from high, Sonnet only at xhigh, never Haiku. Two things they added:

- the **per-model effort threshold**, stated as a rule;
- the **icon lead for Fable**, which RESULTS mentioned only as a per-task row.

The best-of-two idea proposed to the user before this review was found independently by R1 (best of 2–3), and R2's re-roll finding points the same way.
