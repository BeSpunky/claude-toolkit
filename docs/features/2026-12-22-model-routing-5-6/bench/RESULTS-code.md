# Code tests on Opus 5.6 and Sonnet 5.6 (2026-12-22)

96 runs: the 8 phase-b tasks × {sonnet, opus} × {low, medium, high} × 2. Every run used the 5.6 model and the effort requested; none reached a real repository or an answer key. Quality is script-scored or blind-graded, 0–1. Full table: `table-code.md`. The 5.5 figures are phase-b's (2026-12-09): the same tasks and rubrics, but other graders.

| | Sonnet low | Sonnet medium | Sonnet high | Opus low | Opus medium | Opus high |
|---|---|---|---|---|---|---|
| Mean quality, 5.6 | 0.89 | 0.90 | 0.89 | 0.93 | 0.92 | 0.90 |
| Mean quality, 5.5 | – | 0.78 | 0.83 | – | 0.91 | 0.89 |
| Harder review, 5.6 | 0.70 | 0.90 | 0.90 | 0.90 | 0.90 | 0.90 |
| Harder review, 5.5 | – | 0.20 | 0.55 | – | 0.90 | 0.85 |
| Verification (mean of two), 5.6 | 0.97 | 0.97 | 0.93 | 0.97 | 0.97 | 0.93 |
| API list price per run | $0.36 | $0.38 | $0.51 | $0.69 | $0.79 | $0.89 |
| Mean seconds per run | 42 | 45 | 80 | 51 | 60 | 75 |

## Findings

1. **Sonnet 5.6 closed the gap that kept reviews on Opus.** On the harder review, Sonnet 5.5 medium scored 0.20; Sonnet 5.6 medium found the bug both times, as Opus did.
2. **More effort bought nothing measurable** for either model. High is never better than medium beyond noise, at 13% (Opus) and 33% (Sonnet) more per run.
3. **Low effort held up on Opus and slipped once on Sonnet.** One of Sonnet low's two harder reviews mentioned the bug only in passing, after saying there were no other defects. Low saves little here: 7% on Sonnet, 13% on Opus.
4. **Opus 5.6 is level with Opus 5.5 on these tasks.** They were already near the ceiling.

## Limits

- **The tests have saturated.** Five of the eight no longer separate anything, so "equal" here means "equal on short, clear tasks". They cannot show how much better Opus is on harder work.
- The review finding rests on **one hard bug**, twice per cell.
- Harder review scores top out at 0.90 because the rubric docks a point that every answer earned and that is probably right (old git echoes the unknown option instead of failing). It affects all cells alike.
- Tokens are not compared with 5.5: each agent now starts with more context than in phase-b.
- List price is not plan quota, which is still unmeasured.
- `measure.mjs` overstated run times on this Claude Code version (a leading context entry carries an older timestamp). Fixed; the seconds above are the corrected ones.
