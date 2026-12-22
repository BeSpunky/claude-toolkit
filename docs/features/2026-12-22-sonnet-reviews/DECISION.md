---
effort: sonnet-reviews
summary: Find out on several hard real bugs whether Sonnet 5.6 reviews code as well as Opus 5.6, which would let lens reviews move to the cheaper model
---

The user: "run the harder review test for Sonnet 5.6".

**Why.** Lens reviews are 28% of agent tokens and run on top · medium. On the one hard review bug we had, Sonnet 5.6 matched Opus at about half the list price (`docs/features/2026-12-22-model-routing-5-6/bench/RESULTS-code.md`). One bug can't carry the move, because nothing after a review catches a bug it missed.

**Set before any run**
- **Bugs:** real ones from this repo's history. A commit introduced each one, a later commit fixed it, and finding it takes code outside the diff. They are chosen without trying any model on them.
- **Cells:** Sonnet · medium and Opus · medium, 4 runs each per bug.
- **Measure:** whether the primary bug was found and reported as a bug (graded blind), then the rubric score and false alarms.
- **Bar for moving reviews to Sonnet:** it finds at least as many bugs as Opus, give or take one run in ten; there is no bug that Opus finds in most runs and Sonnet misses in most; and it raises no more false alarms. Anything less and reviews stay on Opus.
