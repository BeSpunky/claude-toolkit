# Local test suite — design (U3)

Inputs: `taxonomy.md` (task kinds from 1,036 real runs) and `models-and-effort.md` (public evidence, its §8 gaps). The suite answers only what public evidence cannot.

## What it must answer

1. **Quality per task kind × model × effort** on this toolkit's real context (gap 2, 4, 7).
2. **Tokens, turns, wall time per cell** inside Claude Code (gap 3).
3. **Quota weight per cell** on the user's plan — the central unknown (gap 1, 11).
4. **Whether `model`/`effort` on an agent is honoured** on the installed Claude Code (gap 5, 6).
5. **Run-to-run variance**, so the routing file encodes only differences larger than noise (gap 12).

## Harness

- Headless `claude -p --model <m> --effort <e> --output-format json` runs, each in a throwaway worktree of a **pinned commit** of claude-toolkit (real CLAUDE.md, HOUSE.rules, skills — the real ~31k-token agent context).
- Per run, record: model actually used (from the transcript, not the flag), effort, tokens by type, turns, wall time, exit, output.
- Quota: read the plan's weekly-usage percentage before and after each **batch of one cell** (single runs move it too little to see). Coarse, but the only quota signal that exists.
- Grading: a **blind** grader (Opus 5.5, high) scores each output against a rubric written before any run, without knowing the cell. Objective checks (tests pass, file:line matches) are scored by script, not by a model.
- Durable: the harness is what the model steward reruns on every new model, so it lives as a tool (`tools/model-bench/`), not as scratch.

## Tasks — ground truth taken from repo history, never invented

| Kind (share of tokens) | Task | Ground truth | Score |
|---|---|---|---|
| K1 Lens review (28%) | Review the diff of a past commit that a later `fix:` commit corrected | The bug the fix names | Found it? False positives? |
| K4 Read-only analysis (22%) | Answer a design question about the engine from code + docs | Rubric from the feature package's `DECISION.md` | Rubric points |
| K6 Implementation (13%) | Re-implement a past change: tests kept, implementation removed, plan given | The commit's own tests | Tests pass + blind diff review |
| K2 Adversarial verify (9%) | Verify a list of findings from a past `reviews/` ledger | The ledger's final verdicts | Accuracy |
| K5 Locate (3%) | Find where N behaviours live | Known `file:line` | Exact match |

K3 (orchestrator) is a pattern, not a cell: it is tested by pairing (Opus or Fable leading Sonnet workers vs. alone), in the full run only. K8 (visual mocks) and K9 (doc authoring) are left out: no objective ground truth, and K9 runs largely as part of K6.

## Cells — pruned to realistic candidates

| Model | Efforts tried | On kinds |
|---|---|---|
| Haiku 5.5 | low, medium, high | K5, K2, K4 |
| Sonnet 5.5 | medium, high, xhigh | all |
| Opus 5.5 | medium, high, xhigh | all |
| Fable 5.2 | medium, high | all |

`max` is excluded: two independent sources show it at or below `xhigh` on agentic coding.

## Two phases — cost is measured before it is spent

**Phase A — pilot (~14 runs).**
- Frontmatter check: does `model`/`effort` on an agent apply? (4 runs)
- One task per kind at two cells: Sonnet high vs. Opus high (10 runs).
- Validates the harness and grader, and **measures real cost per run** to price phase B.
- Estimated at well under 1% of a week's usage, based on fresh-sandbox contexts. The pilot replaces this guess with a number.

**Phase B — full (~110 runs).** Every cell above, ×3 repeats, plus the K3 pairings. Rough estimate from the taxonomy's per-kind medians: ~5% of a week at the current pace. Priced exactly from phase A before it runs.

**Optional API arm.** The plan's monthly API credits can't be used in Claude Code but can pay for Messages API calls. That arm reproduces model capability but not Claude Code's harness or quota, so it can only cross-check item 1, not replace the suite.
