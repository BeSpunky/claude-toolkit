# Pilot results — 2026-12-09

10 runs: 5 ground-truth tasks × {Sonnet 5.5 high, Opus 5.5 high}, one repeat each. Subagents of a main session, model and effort passed per call. Raw data: `measure.json`. Blind grading: `GRADES.md` (Opus 5.5 high, answers anonymised as X/Y; unblinded with `grading-key.json` after grading).

## Harness checks

- **Per-call model and effort are honoured.** All 10 runs show the requested model and effort on every turn in their transcripts.
- **No contamination.** No run read outside its own history-free workspace, ran git against the real repo, used the web, or launched agents.
- **The k6 test file was not touched** (sha256 unchanged in both runs).
- **Quota cannot be measured per cell at this scale.** The plan meter is whole percentage points: the whole pilot (~11M tokens) moved it 78% → 79%. A per-cell weight would need batches of ~100M tokens each, so phase B needs another method (see below).

## Scores (unblinded)

| Task (kind) | Sonnet 5.5 high | Opus 5.5 high | Ground truth |
|---|---|---|---|
| k5 locate (K5) | 4/4 | 4/4 | script |
| k2 verify (K2) | 4/7 | 6/7 | repo's own verifier ledger (F3's verdict not executed) |
| k4 analysis (K4) | 10/10 | 10/10 | rubric from CLAUDE.md + house.sh |
| k6 implement (K6) | tests 10/10 · diff 7/10 | tests 10/10 · diff 8/10 | tests + blind diff review |
| k1 review (K1) | 2/10, missed the bug | 2/10, missed the bug | the bug a later commit fixed |

## Cost (tokens include cache reads; output is <3% of each)

| Task | Sonnet total · turns · time | Opus total · turns · time |
|---|---|---|
| k5 | 0.42M · 7 · 22s | 0.70M · 11 · 25s |
| k2 | 1.83M · 20 · 138s | 1.04M · 13 · 91s |
| k4 | 1.64M · 18 · 93s | 0.94M · 13 · 72s |
| k6 | 0.45M · 7 · 68s | 0.60M · 9 · 78s |
| k1 | 1.64M · 17 · 305s | 1.74M · 17 · 388s |

## What the pilot says — n=1 per cell, so direction only, not evidence for the routing file

1. **Sonnet is not automatically cheaper per task.** On analysis and verification it took ~40% more turns and ~1.7× the tokens of Opus. A routing decision needs cost per *task*, under a quota weight per *token*, and the second is unknown.
2. **Easy kinds don't separate the models** (locate, analysis, implementation all tie or nearly). Verification separated them (6/7 vs 4/7).
3. **The k1 review task doesn't discriminate** — both missed the bug, so it measures nothing between cells. Phase B needs review tasks of graded difficulty.
4. **One task per kind is too thin.** Phase B needs 2–3 tasks per kind and 3 repeats to see past noise.

## Phase B, re-priced from measured cost

- Runs averaged ~1.1M tokens. ~110 runs plus grading ≈ 130M tokens. The pilot's 11M moved the meter by under one point, which puts phase B around 1–2% of a week. This is an estimate, not a measurement.
- **Quota weight per model:** the integer meter can't resolve it. Two options: (a) take Anthropic's published API price ratio between models as the weight, stated as an assumption; (b) measure it once, coarsely, with a dedicated ~100M-token single-model block right after a weekly reset.
