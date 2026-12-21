# Phase B results — 2026-12-09

128 runs: 9 ground-truth tasks × 6–10 model/effort cells × 2 repeats. Model and effort were honoured on every run; no run read outside its workspace. Quality is blind-graded or script-scored and normalised to 0–1. Full table: `table.md`, raw: `aggregate.json`.

**Cost is tokens per run from each run's own transcript.** The plan meter moved 79% → 86% (Fable 0% → 8%) during the run, but other agents were using the same quota in parallel. The user: "those measurements aren't accurate because there are other agents working right now." So the meter deltas are discarded and no quota weight per model is claimed.

## Findings — n=2 per cell: strong where consistent across tasks, direction only otherwise

1. **Medium effort matches high on nearly everything, at ~0.5–0.7× the tokens.** Locate, analysis, easy review, both implementations, and verification all score the same within noise at medium. High or xhigh added cost (xhigh up to 6×: Sonnet verify 1.18M → 6.95M) without a consistent gain.
2. **The one place effort bought quality: Sonnet on a review that needs reading beyond the diff.** Medium review: Sonnet medium 0.20 → high 0.55 → xhigh 0.95. Opus and Fable found the bug at medium (0.90).
3. **Fable at medium was top or tied on every task, often with the fewest tokens** (verify 1.00 at 0.98M; implement-b 0.80 at 0.25M). It counts against its own weekly cap as well as the overall limit.
4. **Opus medium ≈ Opus high** on every task, at lower cost.
5. **Haiku is adequate for locating code (0.88) and middling for verify (0.79–0.86) and analysis (0.82)**, and used about as many tokens as Sonnet medium — its advantage, if any, is a lower quota weight per token, which is unmeasured.
6. **Implementation didn't separate anything:** every cell passed the tests; blind diff grades 0.65–0.80 with no model or effort ordering. Fable high was the most expensive (1.90M, 458s) and lowest graded.
7. **Easy review didn't separate anything:** all 16 found the bug.

## Limits

- Tasks are short (5–40 turns) on a fresh context. Long autonomous runs (the real K6 p90 is 194 turns) were not tested.
- n=2: a single run flipping changes a cell by 0.5 of the spread shown.
- Quota weight per model and per effort remains unknown; measuring it needs a window where nothing else draws on the plan.
- Ground-truth doubts raised by graders: k1-review-medium's stated mechanism for old git is probably wrong (scored as a watch-list item either way); k1-review-easy's "compile error" is a run-time error under the shipped transpile-only build. Neither changes who found the primary bug.
