# Agent model & effort routing — DRAFT v1 (2026-12-09)

> The single source of truth for which model and effort an agent gets. Skills and agents point here and never name a model themselves. When models change, only **Part 2** changes; Part 1 changes only when new evidence says the logic is wrong.
>
> Status: draft for the user's approval. Evidence lives in this package: `research/models-and-effort.md` (public, fact-checked), `research/taxonomy.md` (1,036 real runs), `bench/pilot/` and `bench/phase-b/` (138 local runs, blind-graded).

## Part 1 — The logic (model-agnostic)

### Three rules that always hold

1. **Every agent launch names BOTH a tier and an effort.** A session's effort does not carry over to an agent on a different model, and Claude Code's own default is `medium`. *(VERIFIED, models-and-effort.md §2, §6.)*
2. **Start at `medium`.** On 8 of 9 tasks, medium matched high and xhigh within noise on every model, at about 0.5–0.7× the tokens; xhigh cost up to 6×. The ninth is the case rule 3 covers. *(phase-b/RESULTS.md, finding 1.)* Never `max`: two public sources put it at or below xhigh on agentic coding. *(models-and-effort.md §2.)*
3. **To buy quality, go up a tier before going up in effort.** The only task where effort helped (a review that needs reading beyond the diff) was solved at `medium` by the top tier, which used under half the tokens of the strong tier at `xhigh` (0.30M vs 0.83M, scores 0.90 vs 0.95). *(phase-b table.md, k1-review-medium.)*

### Tiers

| Tier | What it is for |
|---|---|
| **top** | Judgment: deciding what is true, what is wrong, what to build. Quality gates. |
| **strong** | Capable execution of well-scoped work: analysis, implementation of a settled plan, research. |
| **fast** | Mechanical lookups where a miss is cheap and caught downstream. |

### Task kinds → tier and effort

Kinds come from what 1,036 real agent runs were asked to do (taxonomy.md). "Evidence" says how sure each line is.

| Kind (share of real tokens) | How to recognise it | Tier · effort | Evidence |
|---|---|---|---|
| **Lens review** (28%) | "review this diff / change through lens X" | **top · medium** | Local: on a bug needing context beyond the diff, strong·medium missed it once and half-found it once (0.20), top·medium found it both times (0.90). On diff-local bugs every cell scored ~1.0. |
| **Read-only analysis** (22%) | "explain / analyse / answer from code and docs", no edits | **strong · medium** | Local: 0.95, within noise of top (0.93–0.97); fast tier 0.82. |
| **Implementation of a settled plan** (13%) | a plan exists; "implement / apply / build X as specified" | **strong · medium** | Local: every cell passed the tests; blind code grades 0.65–0.80 with no tier or effort ordering. **Long runs untested** (real p90 is 194 turns). |
| **Adversarial verification** (9%) | "verify / refute these findings" | **top · medium** | Local: top·medium 0.86 and 1.00 on the two ledgers; strong·medium 0.79–0.93; strong needed xhigh (6× tokens) to reach 0.93. It is the quality gate, so top. |
| **Review orchestration** (8%) | an agent that fans out reviewers and decides | **top · medium** | Public only: Anthropic measured a top-tier medium lead with strong workers at about ⅓ less cost for the same score. Untested locally. |
| **Spec / doc authoring** (8%) | "write / update the spec, doc, README" | **strong · medium** | Untested locally; default rule. |
| **Visual / UX mocks** (5%) | "mock / design this screen" | **top · medium** | Untested locally; taste is judgment work. Revisit with evidence. |
| **Conformance / triage check** (3%) | "check X follows rule Y / triage these" | **top · medium** | Untested locally; same shape as verification. |
| **Locate / explore** (3%) | "find where X lives / map the code" | **strong · medium** | Local: strong·medium scored 1.00 on 0.46M tokens; fast·low 0.88 on 0.54M. Fast only pays if its quota weight is lower — unmeasured. |
| **Web / docs research** (0.2%) | "find out from the web / docs" | **strong · medium** | Untested locally; default rule. |
| **Anything else** | — | **strong · medium** | Default. |

### When a result comes back weak

Re-run **one tier up at medium**, not the same tier at higher effort (rule 3). If the top tier at medium fails, raise effort to `high` once.

### Out of scope

The main session's model and effort are the user's choice. This file governs agents the session launches.

## Part 2 — Today's mapping (the steward updates this)

| Tier | Model | Notes |
|---|---|---|
| top | **Opus 5.5** (`opus`) | Fable 5.2 at medium was within noise of it on every local task, often with fewer tokens, but it draws on a separate weekly Fable cap and "uses limits faster" with no published multiplier. Candidate for top once its quota weight is measured. |
| strong | **Sonnet 5.5** (`sonnet`) | |
| fast | **Haiku 5.5** (`haiku`) | No kind is routed here yet: it was not cheaper in tokens, and its quota weight is unmeasured. |

Efforts in use: `medium` everywhere, `high` only as the one-time retry. `xhigh` and `max` are not used.

## Open questions — what the steward measures next

1. **Quota weight per model and effort.** Needs a window where nothing else draws on the plan; the 2026-12-09 attempt was confounded by parallel agents. Decides whether *fast* gets work and whether *top* should be Fable.
2. **Long autonomous runs** (100+ turns) — implementation and doc authoring, the long tail of real spend.
3. **The untested kinds**: review orchestration, doc authoring, mocks, conformance, web research.
4. **More repeats.** n = 2 per cell; findings that held across tasks are firm, single-task differences are direction only.
