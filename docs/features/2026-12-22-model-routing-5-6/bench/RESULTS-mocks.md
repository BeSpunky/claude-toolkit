# Mock round: Opus 5.6 against Opus 5.5, both at medium (2026-12-22)

21 blind pairs over the 7 visual briefs. New side: fresh Opus 5.6 runs. Old side: the round-1 Opus 5.5 mocks, because the `opus` alias no longer launches 5.5. The user picked the better of each pair.

**Result: 14 wins, 6 losses, 1 tie for Opus 5.6** (70% of decided pairs; 95% interval 48–85%). That is just short of the runbook's bar, so by the numbers it is "probably better", not proven.

| Brief | New : old | Brief | New : old |
|---|---|---|---|
| Clouds and a plane | 3 : 0 | Couple's home screen | 3 : 0 |
| How this product ships | 3 : 0 | Light that emits the logo | 2 : 0, 1 tie |
| Paper-crane icon | 2 : 1 | Names on a light beam | 1 : 2 |
| **Love coupons you drag** | **0 : 3** | | |

- **Cheaper as well:** 38k against 53k output tokens a mock, and 5.3 against 8.0 minutes.
- **The one clear loss is the coupons**, the only brief built around dragging an object. Three pairs, so a lead, not a finding.
- **The product-ships brief moved.** In round 1 no model did well on it; here the new mocks won all three.

Limits: the user had scored the old mocks days earlier and may have recognised some. One judge, 21 pairs. All 21 new mocks rendered without errors (`craft-mocks.json`).

Nothing is being chosen here: `opus` already launches 5.6. The round shows the switch did not make mocks worse overall, and that medium still holds.
