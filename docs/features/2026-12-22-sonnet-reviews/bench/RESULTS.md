# Harder reviews: Sonnet 5.6 against Opus 5.6 (2026-12-22)

48 runs: 6 real bugs from this repo's history × {sonnet, opus} at medium × 4. Each bug was reproduced by someone other than the agent that picked it. Answers were graded blind, one grader per bug. Every run used the model and effort requested, and none reached a real repository or an answer key.

| Bug | Sonnet found | Opus found |
|---|---|---|
| h1 a data refresh makes new Firebase projects fail | 4 of 4 | 4 of 4 |
| h2 two migrations registered in the wrong order | 4 of 4 | 4 of 4 |
| h3 `firebase:reset` ignores the new data folder | **2 of 4, 1 half** | 4 of 4 |
| h4 the wrong shutdown writes over another server's data | **3 of 4** | 4 of 4 |
| h5 a health check says ok where listening fails | 4 of 4 | 4 of 4 |
| h6 a new check needs a package CI never installs | 4 of 4 | 4 of 4 |
| **Total** | **21.5 of 24** | **24 of 24** |

| Per run | Sonnet | Opus |
|---|---|---|
| Mean score of 10 | 9.29 | 10.00 |
| Other real defects reported, in total | 65 | 78 |
| False alarms, in total | 1 | 0 |
| API list price | $0.48 | $0.96 |
| Mean seconds | 51 | 60 |

## Against the bar set beforehand

- **Finds as many, give or take one run in ten: missed, narrowly.** 2.5 of 24 fewer, where 2.4 was allowed.
- **No bug that Opus usually finds and Sonnet usually misses: met.** On h3 Sonnet found it in half its runs.
- **No more false alarms: missed by one.** 1 against 0, which is noise on its own.

So lens reviews stay on top · medium.

## What it shows

1. **Sonnet slipped on the two changes with the most going wrong.** h3 and h4 each hold many other real defects. Its two full misses reported only real ones and never mentioned the main bug; the half-find listed it last, as possibly intentional.
2. **Where a change has one main bug, the two are level.** 16 of 16 each on h1, h2, h5 and h6.
3. **Two Sonnet reviews cost about one Opus review.** Whether two together catch what one misses was not tested. Pairing these runs after the fact would be a guess about independence, on two bugs.

## Limits

- **The gap is not statistically established.** 21 full finds of 24 against 24 of 24 gives p = 0.23 (Fisher). The bar decides, because a missed bug has nothing behind it and the saving is only money.
- Four of the six bugs separated nothing, although they were picked as hard. Opus is at the ceiling, so its real lead could be larger.
- One reviewer per change with a general brief. The real sanity review sends several, one per lens.
- All six bugs come from this repo. The live CLAUDE.md hints faintly at h1 and h6, equally for both models.
- One grader looked up public Nx source to check two extra defects in h2. It changed no primary grade.
- List price is not plan quota, which is still unmeasured.
