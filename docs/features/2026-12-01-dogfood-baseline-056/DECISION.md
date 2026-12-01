---
effort: dogfood-baseline-056
summary: The consumer dogfood's upgrade road passes again against the published (≥ 0.56) baseline consumers actually have, without weakening any seed's promise.
---

# The consumer dogfood against a ≥ 0.56 baseline

## The ask (from the 0.57.0 release session, 2026-12-01)

> `tools/dogfood-consumer/run.mjs` (the consumer dogfood every payload release must pass) fails against the baseline
> consumers actually have today, independent of any change under test. Make its upgrade road pass again against a
> published ≥ 0.56 baseline, without weakening what each seed protects.

Observed with `node tools/dogfood-consumer/run.mjs --released=main --only=consumer` (main pins nx-tools 0.56.1, the
newest on npm):

1. seed `customised-shared-files` refuses the baseline: `worktree-tab-label.ts has no '#ffffff' to tokenise`.
2. `survives: brand-lib` fails: the library made with `nx g @nx/angular:library` is not tagged `platform:web`; the
   released consumer's `nx sync` printed "There are no sync generators to run".
3. `--released` defaults to `development`, whose nx-tools version may be bumped but unpublished (0.56.2 on
   2026-12-01), which fails the released `new` outright.
