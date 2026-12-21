# Agent model & effort routing — v2, APPROVED 2026-12-21

> **Snapshot, never edited again.** The live copy is the `bespunky-workflow:model-routing` skill (`plugins/workflow/skills/model-routing/SKILL.md`); every later change happens there.

> The single source of truth for which model and effort an agent gets. Skills and agents point here and never name a model themselves. When models change, only **Part 2** changes; Part 1 changes only when new evidence says the logic is wrong.
>
> Status: approved by the user on 2026-12-21 ("approved"), including the visual-bench line. Next it becomes the body of the routing skill. Evidence lives in this package: `research/models-and-effort.md` (public, fact-checked), `research/taxonomy.md` (1,036 real runs), `bench/pilot/` and `bench/phase-b/` (138 local runs, blind-graded), `bench/replay/` (27 replays of three real past tasks at medium / high / xhigh, blind-graded; v2 applies its findings), `bench/visual/` (294 mocks blind-scored by the user, plus three blinded independent analyses).

## Part 1 — The logic (model-agnostic)

### Three rules that always hold

1. **Every agent launch names BOTH a tier and an effort.** A session's effort does not carry over to an agent on a different model, and Claude Code's own default is `medium`. *(VERIFIED, models-and-effort.md §2, §6.)*
2. **`medium` is the default for routine, well-scoped work, and specific conditions raise it** (see *When to raise effort*). On short, clear tasks medium matched high and xhigh at about 0.5–0.7× the tokens *(phase-b/RESULTS.md)* — and on three real past tasks replayed from their original commit, medium came within 1–2 rubric points of xhigh at ⅓–⅙ of the tokens *(replay/RESULTS.md)*. Effort bought completeness and a steadier floor, not missed judgment. Never `max`: two public sources put it at or below xhigh on agentic coding, and in the history it did not rescue ambiguous work *(models-and-effort.md §2; effort-history.md case H)*.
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
| **Visual / UX mocks** (5%) | "mock / design this screen" | **top · medium**; when the mock matters, **two top · medium in parallel, the user picks one** | Visual bench: 294 mocks blind-scored by the user, confirmed by three blinded independent analyses *(bench/visual/RESULTS.md, independent-review/SYNTHESIS.md)*. top·medium sits in the top group at the lowest cost; max's lead (+0.2) is not established at ~8× the time. Runs vary more than efforts do, so the better of two mediums (4.21, 38% keep-as-is) matches or beats one max (4.05, 38%) at ~¼ the tokens. Thresholds per model: top good from medium, Fable from high, strong only at xhigh, fast never. Lead, one task: icons may suit Fable at high+. |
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

| Tier | Model | Notes |
|---|---|---|
| top | **Opus 5.5** (`opus`) | Fable 5.2 at medium was within noise of it on every local task, often with fewer tokens, but it draws on a separate weekly Fable cap and "uses limits faster" with no published multiplier. Candidate for top once its quota weight is measured. |
| strong | **Sonnet 5.5** (`sonnet`) | |
| fast | **Haiku 5.5** (`haiku`) | No kind is routed here yet: it was not cheaper in tokens, and its quota weight is unmeasured. |

Efforts in use: `medium` by default; `high` after a failed fix; `xhigh` for open modelling problems; `max` never.

## Open questions — what the steward measures next

1. **Quota weight per model and effort.** Needs a window where nothing else draws on the plan; the 2026-12-09 attempt was confounded by parallel agents. Decides whether *fast* gets work and whether *top* should be Fable.
2. **Long autonomous runs** (100+ turns) — implementation and doc authoring, the long tail of real spend.
3. **The untested kinds**: review orchestration, doc authoring, conformance, web research. (Mocks: tested 2026-12-21, `bench/visual/`.)
4. **Controlled replay of the effort signals:** real tasks from the history (custom-UI redesign from its 11 Nov state, the photo-backup estimator, the pop-up root cause) at medium vs. xhigh from the same commit, blind-scored on constraints met and whether the work survives. **Done 2026-12-14 (`bench/replay/RESULTS.md`), applied in v2.** Still open from it: whether a forced "check against every stated constraint" step (no effort raise) closes the redesign miss; grader noise on the same answer (one grader per task).
5. **More repeats.** n = 2 per cell; findings that held across tasks are firm, single-task differences are direction only.
