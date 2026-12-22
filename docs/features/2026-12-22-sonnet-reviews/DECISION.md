---
effort: sonnet-reviews
status: concluded
concluded: 2026-12-22
summary: Lens reviews stay on Opus; on six harder real bugs Sonnet 5.6 found 21.5 of 24 and Opus 5.6 all 24, just short of the bar set beforehand
tags: [model-routing, benchmark, code-review, sonnet-5-6, opus-5-6]
---

The user: "run the harder review test for Sonnet 5.6".

**Why.** Lens reviews are 28% of agent tokens and run on top · medium. On the one hard review bug we had, Sonnet 5.6 matched Opus at about half the list price (`docs/features/2026-12-22-model-routing-5-6/bench/RESULTS-code.md`). One bug can't carry the move, because nothing after a review catches a bug it missed.

**Set before any run**
- **Bugs:** real ones from this repo's history. A commit introduced each one, a later commit fixed it, and finding it takes code outside the diff. They are chosen without trying any model on them.
- **Cells:** Sonnet · medium and Opus · medium, 4 runs each per bug.
- **Measure:** whether the primary bug was found and reported as a bug (graded blind), then the rubric score and false alarms.
- **Bar for moving reviews to Sonnet:** it finds at least as many bugs as Opus, give or take one run in ten; there is no bug that Opus finds in most runs and Sonnet misses in most; and it raises no more false alarms. Anything less and reviews stay on Opus.

## Outcome

Sonnet missed the bar narrowly, so the routing line does not change (`bench/RESULTS.md`). The user: "Approve and land".

Next question, now in the skill: whether two Sonnet reviews, at about the price of one Opus review, catch as much. Two live bugs the reviewers found in the CI deploy set-up went to a task of their own.
