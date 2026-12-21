# Visual bench — results (2026-12-21)

**Question:** which model and effort should make visual / UX mocks? Seven real mock briefs from the user's own projects, 14 cells (Fable, Opus at medium / high / xhigh / max; Sonnet, Haiku at medium / high / xhigh), 3 runs each: 294 mocks. The user scored every one blind, 1–5 ("would I take this as the starting point?"), with optional reason tags. 28 mocks were shown twice, hidden, to measure the judge's own consistency.

Numbers come from `tools/model-bench/visual/report.mjs` over `scores.jsonl`, `key/visual-key.json` and each run's own transcript (`measure.mjs`). The full tables are `report.md` beside this file.

## The answer

1. **Opus at medium is the value pick, and the routing draft's current line (top · medium) holds.** Its task-centred score is +0.51 against the best cell's +0.72. That is within the run-to-run noise. It costs about 53k output tokens and 8 minutes a mock.
2. **Opus at max made the most mocks the user would keep as they are: 8 of 21 scored 5, against 4 for Opus medium.** It was the best cell overall, at about 7× the output tokens and 8× the time of Opus medium (382k tokens, 65 minutes). The bootstrap puts Opus medium at or above it in 12% of resamples. So max is ahead, but not decisively.
3. **Fable needs at least high effort.** At medium it was poor (−0.23); at high and above it sits in the top group (+0.44 to +0.49) and stops improving. From high up it costs more than Opus at the same effort, and it needed 3 retries at max (its output hit the 128k-token cap).
4. **Sonnet only reaches the top group at xhigh (+0.37), at the same cost as Opus xhigh, which scores higher.** At medium and high it is below average. It is never the better buy for mocks.
5. **Haiku should not make mocks.** About −1 point at every effort; 39 of its 63 mocks scored 2 or lower.

## How sure

- **The judge is very consistent.** 22 of the 28 repeated mocks got the same score both times, and all 28 were within one point. One score's own spread is about ±0.33.
- **The models are less consistent than the judge.** The same cell on the same task varies by about ±0.48 between attempts, so any single mock is a noisy sample. Cell results rest on 21 runs each.
- **Scoring drift is negligible.** The same mock scored again later moved by +0.07 on average. Raw early-vs-late means looked like drift, but that came from the order: batches were appended as runs finished, so slow, high-effort cells sat late. Measured against the same cell's other runs, the halves differ by ±0.05 overall.
- **Tags are partial.** Two tasks were scored mostly without tags, because the user was tired by then: soft-light (6 of 46 tagged) and rose-home (22 of 46). Tag rates below come from tagged showings only.
- **Cleanliness.** No run used a browser or read outside material. Seven runs looked outside their folder for shader or tool binaries and found none. 48 wrote scratch check scripts to the system temp folder. Seven runs reported briefly writing scratch files outside their workspace, deleted in the same step.

## By task: where the cells differ

| Task | What it asks | Who led |
|---|---|---|
| soft-light | a light that emits the logo, at the centre of a city | Opus (3.5–4.7, three of four cells 4.3+). Every other cell: 1–3.7 |
| light-axis | 31 names on one lit beam, 3D orbit | Opus max (4.7). Sonnet: 2.5–2.7 |
| rose-home | a couple's home screen | Opus xhigh (4.7); most cells 3.3–4.3 |
| coupon-drag | drag a love coupon to a partner | Fable max (5.0). Everyone but Haiku: 4.3+ — the easiest task |
| crane-icon | a paper-crane app icon | Fable xhigh / max (4.0). Opus 2.7–3.3 — Fable's clearest win |
| cloud-plane | a living cloud and plane over a city | Fable high+ and Opus max (4.0). Sonnet medium/high and Haiku: 1–2 |
| ship-rhythm | a "how this product ships" data view | Nobody: 3.0–3.7 everywhere above Haiku. The brief, not the model, is the limit |

## What the tags say (share of tagged showings)

- **Beautiful (+U):** Fable 0.86–0.95 from high up, Opus 0.82–0.89, Sonnet xhigh 0.89, Haiku 0.14–0.25.
- **Ugly (U):** Opus xhigh / max is lowest (0.28–0.29). Fable from high up sits at 0.48–0.57. Haiku is at 0.75–0.86.
- **Wow (W):** Opus max is highest (0.29). Haiku never got one.
- **Flawed detail (D):** Haiku 0.57–0.75, Sonnet 0.53–0.64. Fable max and Opus max are lowest (0.10 and 0.19).
- **Doesn't work (B):** almost never given (Sonnet medium and Haiku xhigh once each).

## Proposal for the routing draft

Today's line: `Visual / UX mocks (5%) | "mock / design this screen" | top · medium | Untested locally; taste is judgment work. Revisit with evidence.`

Proposed, for the user's decision:

> `Visual / UX mocks (5%) | "mock / design this screen" | top · medium | Visual bench, 294 mocks blind-scored by the user: top·medium (+0.51) is within run noise of the best cell at ~⅐ of its tokens. For a one-shot "make it right first time" mock, top · max made the most keep-as-is mocks (8/21 vs 4/21) at ~7× the tokens. Strong tier needs xhigh to compete and never beat top; fast tier must not make mocks.`

This also needs one decision about the draft's rule "never `max`": the bench is the first local evidence of max helping. Either the visual line becomes a named exception, or the rule stands and mocks stay at medium.

## Not yet in

- **Craft facts** (errors, blank renders, frame rate per mock) are still running headless. They are reported beside the scores, never in place of them, and are added here when done.
- **Quota weight** is unmeasured, as in the rest of the draft. Tokens are not plan cost; Fable draws on a separate cap.
