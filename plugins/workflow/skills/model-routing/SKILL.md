---
name: model-routing
description: >-
  Which model and effort every agent you launch gets: the single source of truth, evidence-based, for Agent tool calls, Workflow agent() calls, and any skill or agent definition that dispatches work. Use BEFORE every agent launch, background, parallel or not, to pick a tier and an effort from the kind of task, and whenever a hook refuses an agent launch for naming no model or effort. Also use when writing or editing a skill, command or agent that launches agents (point here, never name a model), when a delegated result comes back weak and you are deciding how to re-run it, and when asked whether an agent should use more effort or a bigger model. Kinds covered: lens review, read-only analysis, implementing a settled plan, adversarial verification, review orchestration, spec and doc authoring, visual and UX mocks, conformance checks, locating code, web research. The main session's own model is the user's choice; this governs only the agents it launches.
---

# Model routing

Every agent launch names **both** a model and an effort, taken from this file. Skills, commands and agent definitions never name a model themselves: they point here, so that when models change only this file changes.

**How to apply it:** find the task's kind in *Part 1*, read its tier and effort, then map the tier to today's model in *Part 2*. Pass them as the Agent tool's `model` and `effort` (or a Workflow `agent()`'s options). A `fork` runs on your own model by design and needs neither. A launch missing either is refused by the plugin's hook, with a pointer back here.

Evidence citations are relative to `docs/features/2026-12-09-model-routing/` in the claude-toolkit repository, or, where marked *5.6*, to `docs/features/2026-12-22-model-routing-5-6/`; *sonnet-reviews* means `docs/features/2026-12-22-sonnet-reviews/`. The first round measured Opus 5.5 and Sonnet 5.5; the *5.6* round re-measured both tiers on their successors. Approved by the user on 2026-12-21, and the 5.6 update and the harder-review result on 2026-12-22.

## Part 1 — The logic (model-agnostic)

### Three rules that always hold

1. **Every agent launch names BOTH a tier and an effort.** A session's effort does not carry over to an agent on a different model, and Claude Code's own default is `medium`. *(VERIFIED, models-and-effort.md §2, §6.)*
2. **`medium` is the default for routine, well-scoped work, and specific conditions raise it** (see *When to raise effort*). On short, clear tasks medium matched high and xhigh at about 0.5–0.7× the tokens *(phase-b/RESULTS.md)* — and on three real past tasks replayed from their original commit, medium came within 1–2 rubric points of xhigh at ⅓–⅙ of the tokens *(replay/RESULTS.md)*. Effort bought completeness and a steadier floor, not missed judgment. Never `max`: two public sources put it at or below xhigh on agentic coding, and in the history it did not rescue ambiguous work *(models-and-effort.md §2; effort-history.md case H)*.
3. **To buy quality, go up a tier before going up in effort.** The only task where effort helped (a review that needs reading beyond the diff) was solved at `medium` by the top tier, which used under half the tokens of the strong tier at `xhigh` (0.30M vs 0.83M, scores 0.90 vs 0.95). *(phase-b table.md, k1-review-medium.)* On the 5.6 models both tiers solved that task at `medium`, and `high` never beat `medium` on any of eight tasks at 13–33% more cost *(5.6: bench/RESULTS-code.md)*.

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
| **Lens review** (28%) | "review this diff / change through lens X" | **top · medium** | Local: on a bug needing context beyond the diff, strong·medium missed it once and half-found it once (0.20), top·medium found it both times (0.90). On diff-local bugs every cell scored ~1.0. *5.6:* on six harder real bugs, four runs each, top·medium found 24 of 24 and strong·medium 21.5, at half the list price *(sonnet-reviews: bench/RESULTS.md)*. Strong slipped only on the two changes that held many defects at once, reporting the others and missing the main one. The gap is short of proof, but nothing downstream catches a missed bug, so the line stays. |
| **Read-only analysis** (22%) | "explain / analyse / answer from code and docs", no edits | **strong · medium** | Local: 0.95, within noise of top (0.93–0.97); fast tier 0.82. |
| **Implementation of a settled plan** (13%) | a plan exists; "implement / apply / build X as specified" | **strong · medium** | Local: every cell passed the tests; blind code grades 0.65–0.80 with no tier or effort ordering. **Long runs untested** (real p90 is 194 turns). |
| **Adversarial verification** (9%) | "verify / refute these findings" | **top · medium** | Local: top·medium 0.86 and 1.00 on the two ledgers; strong·medium 0.79–0.93; strong needed xhigh (6× tokens) to reach 0.93. *5.6:* both tiers 0.97 at medium. It is the quality gate, so top. |
| **Review orchestration** (8%) | an agent that fans out reviewers and decides | **top · medium** | Public only: Anthropic measured a top-tier medium lead with strong workers at about ⅓ less cost for the same score. Untested locally. |
| **Spec / doc authoring** (8%) | "write / update the spec, doc, README" | **strong · medium** | Untested locally; default rule. |
| **Visual / UX mocks** (5%) | "mock / design this screen" | **top · medium**; when the mock matters, **two top · medium in parallel, the user picks one** | Visual bench: 294 mocks blind-scored by the user, confirmed by three blinded independent analyses *(bench/visual/RESULTS.md, independent-review/SYNTHESIS.md)*. top·medium sits in the top group at the lowest cost; max's lead (+0.2) is not established at ~8× the time. Runs vary more than efforts do, so the better of two mediums (4.21, 38% keep-as-is) matches or beats one max (4.05, 38%) at ~¼ the tokens. Thresholds per model: top good from medium, Fable from high, strong only at xhigh, fast never. Lead, one task: icons may suit Fable at high+. *5.6:* the user preferred Opus 5.6 to 5.5 in 14 of 21 blind pairs (6 losses, 1 tie), at ~¼ fewer tokens; it lost all three pairs on the drag-interaction brief *(5.6: bench/RESULTS-mocks.md)*. The two-mediums and max figures are from 5.5. |
| **Conformance / triage check** (3%) | "check X follows rule Y / triage these" | **top · medium** | Untested locally; same shape as verification. |
| **Locate / explore** (3%) | "find where X lives / map the code" | **strong · medium** | Local: strong·medium scored 1.00 on 0.46M tokens; fast·low 0.88 on 0.54M. Fast only pays if its quota weight is lower — unmeasured. |
| **Web / docs research** (0.2%) | "find out from the web / docs" | **strong · medium** | Untested locally; default rule. |
| **Anything else** | — | **strong · medium** | Default. |

### When to raise effort

Tested 2026-12-14 by a controlled replay: three real tasks from the user's history at medium, high and xhigh on the top tier, 3 repeats each, blind-graded *(bench/replay/RESULTS.md)*. Only two conditions survived:

| Signal in the task | Effort | Backed by |
|---|---|---|
| A fix for this same problem already failed ("still", "again", "regression") | **high** (one level up, not xhigh), and require a root-cause rethink instead of another patch | Replay, pop-up task: high removed medium's weak runs (floor 7.5 vs 6 of 11) at ~2× the tokens; xhigh added 0.3 more at ~3× high's cost. History case C. |
| A modelling problem with no known target (estimators, heuristics, policies) | **xhigh**, with an explicit step that questions the model, and a review of the result | Replay, photo estimator: only xhigh went beyond the patch into the cost model (2 of 3 runs; mean 8.3 vs 6.5 of 12), at ~3× the tokens; high was identical to medium. Both of those xhigh runs also carried a wrong premise, hence the review. n = 3: direction, not proof. |

**Not reasons to raise effort** — keep `medium`:
- **The answer depends on existing systems or earlier decisions, or many constraints must all hold** (e.g. "redesign"). Refuted by the replay: on the redesign, every run at every effort found the existing infrastructure and missed the same core requirement; xhigh bought +1 of 16 points of plan completeness at 5.5× the tokens. The miss is ambiguity about scope — **ask or mock first**.
- **Design or architecture others build on.** Replay: +0.8 (high) / +1.0 (xhigh) of 16, all in plan completeness. Use a review pass instead.
- Repetitive procedures, executing a complete written brief, or an ambiguous request — clarify or mock it first (history cases F, G, H).

### When a result comes back weak

Re-run **one tier up at medium**, not the same tier at higher effort (rule 3). If the top tier at medium fails, raise effort to `high` once.

### Out of scope

The main session's model and effort are the user's choice. This file governs agents the session launches.

## Part 2 — Today's mapping (the steward updates this)

Last reviewed: 2026-12-22 · Models known: claude-fable-5-2, claude-opus-5-6, claude-sonnet-5-6, claude-haiku-5-5, claude-opus-5-5, claude-sonnet-5-5

*(The line above is read by the session check, which offers a steward run when it is older than 90 days or when a session runs a model it does not list. Keep its shape when you update it.)*

| Tier | Model | Notes |
|---|---|---|
| top | **Opus 5.6** (`opus`) | Level with Opus 5.5 on the code tests; its mocks were preferred 14 to 6 (short of proof). Fable 5.2 at medium was within noise of Opus 5.5 on every local task, often with fewer tokens, but it draws on a separate weekly Fable cap and "uses limits faster" with no published multiplier. Candidate for top once its quota weight is measured. |
| strong | **Sonnet 5.6** (`sonnet`) | Mean 0.90 on the code tests at medium (Sonnet 5.5: 0.78; Opus 5.6: 0.92) at about half Opus's list price. On harder reviews it found 21.5 of 24 bugs to Opus's 24. Low effort saved 7% and played one review bug down, so it is not used. |
| fast | **Haiku 5.5** (`haiku`) | No kind is routed here yet: it was not cheaper in tokens, and its quota weight is unmeasured. |

Efforts in use: `medium` by default; `high` after a failed fix; `xhigh` for open modelling problems; `max` never.

## Open questions — what the steward measures next

1. **Do two strong · medium reviews catch what one top · medium does?** They cost about the same, so this only pays if quota weighs them differently or the pair finds more. One strong review is not enough: tested 2026-12-22 on six harder bugs, it missed the bar set beforehand *(sonnet-reviews: bench/RESULTS.md)*. Test on changes that hold many defects at once, the only place the tiers separated. Reviews are 28% of real tokens.
2. **Quota weight per model and effort.** Needs a window where nothing else draws on the plan; the 2026-12-09 attempt was confounded by parallel agents. Decides whether *fast* gets work and whether *top* should be Fable.
3. **Long autonomous runs** (100+ turns) — implementation and doc authoring, the long tail of real spend.
4. **The untested kinds**: review orchestration, doc authoring, conformance, web research. (Mocks: tested 2026-12-21, `bench/visual/`.)
5. **Controlled replay of the effort signals:** real tasks from the history (custom-UI redesign from its 11 Nov state, the photo-backup estimator, the pop-up root cause) at medium vs. xhigh from the same commit, blind-scored on constraints met and whether the work survives. **Done 2026-12-14 (`bench/replay/RESULTS.md`), applied in v2.** Still open from it: whether a forced "check against every stated constraint" step (no effort raise) closes the redesign miss; grader noise on the same answer (one grader per task).
6. **More repeats.** n = 2 per cell; findings that held across tasks are firm, single-task differences are direction only.
