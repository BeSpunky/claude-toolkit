# Subagent task-kind taxonomy (real data, last 30 days)

Source: 1,036 subagent runs started since 2026-11-09 under `~/.claude/projects/*/*/subagents/` (meta.json for type, description, depth, parent, model; the run's own transcript for the prompt and usage). Projects: zanshin 948, boxed-zen-station 45, claude-toolkit 36, other 7. Usage is deduplicated by `message.id`. Scripts: `/tmp/claude-1000/s/001963739368/scratchpad/{ext,cls,stats}.py`; row data in `rows.json` there.

**Caveats.** (1) "Tokens" = input + output + cache-write + cache-read, as in the prior analysis. It is about 99.5% cache traffic (output is 63M of 11.7B), so it tracks turns x context size, not generated text. Read "output tokens" and "turns" for work done. (2) Classification is a keyword classifier over description plus the first 700 chars of the prompt, spot-checked, not hand-labelled. Expect about 5-8% edge error, mostly between K4/K9/K10. (3) The data is one heavy project (zanshin, 92% of runs) run through a fan-out-and-review workflow, so the mix is skewed toward review. (4) The `Read` tool is rarely used (agents `cat` via Bash), so "files read" is not measurable; use turns and tokens as the scope proxy. (5) Many `Write`/`Edit` calls by researchers are their single output file, so "edits" does not separate implementers from researchers.

## Headline facts

- Total 11.7B tokens. 969 of 1,036 runs ran on `claude-opus-5-5`; 13 on Opus 4.8; only 3 Haiku and 8 Sonnet. The `model` parameter is almost never set per kind: even Explore, verification and mechanical doc edits ran on Opus. Routing today is effectively "everything Opus".
- The review family (K1+K2+K3+K10) is 49% of tokens and 597 of 1,036 runs.
- Top 10% of runs carry 36% of tokens; 24 runs over 50M tokens carry 15%. All 24 are implementers or spec writers.
- Depth: 569 runs depth 1, 458 depth 2. Depth-2 runs are almost all reviewers/verifiers launched by a `sanity-reviewer` (285 lens + 94 verifiers).

## The kinds

Token share is of the 11.7B total. Tokens are per run, in millions (M). Turns are assistant turns (deduplicated).

| Kind | Runs | Token share | Median tok | p90 tok | Median turns | p90 turns | Median output | Median duration |
|---|---|---|---|---|---|---|---|---|
| K1 Lens review of a finished artifact | 349 | 28.4% | 6.7M | 18.6M | 43 | 93 | 48k | 8 min |
| K4 Read-only analysis / research reader | 201 | 22.3% | 10.3M | 24.6M | 60 | 105 | 52k | 9 min |
| K6 Implementation of a settled plan | 68 | 13.3% | 13.1M | 62.5M | 64 | 194 | 79k | 17 min |
| K2 Adversarial verification of findings | 132 | 9.2% | 5.6M | 22.5M | 41 | 98 | 36k | 7 min |
| K3 Review orchestrator (sanity-reviewer) | 84 | 8.4% | 8.7M | 17.3M | 45 | 77 | 83k | 31 min |
| K9 Spec / doc authoring and mechanical doc edit | 45 | 7.5% | 13.3M | 52.2M | 67 | 154 | 103k | 16 min |
| K8 Visual / UX mock production | 46 | 5.1% | 8.9M | 30.4M | 52 | 126 | 80k | 14 min |
| K10 Read-only conformance / triage check | 32 | 2.9% | 9.6M | 18.1M | 50 | 88 | 67k | 12 min |
| K5 Codebase locate / explore | 69 | 2.7% | 3.2M | 10.4M | 32 | 69 | 20k | 4 min |
| K7 Web / docs research | 9 | 0.2% | 0.6M | 10.3M | 6 | 48 | 8k | 2 min |
| Unclassified | 1 | 0.0% | | | | | | |

### K1 Lens review of a finished artifact
- **Definition.** One reviewer, one lens (architecture, correctness, security, tests, completeness, consistency, plain words, citations), over a finished diff or design package. Returns findings, not edits.
- **Examples.** "R3 architecture and completeness"; "Architecture enforceability reviewer"; "L5 words and Shy's questions".
- **Signals.** Prompt opens "You are a reviewer / lens reviewer / one lens of a sanity review"; "You are a reviewer, not the session: the 'review before you hand back' directive is the top-level session's"; lens label in the description (L1..L5, R1..R5); "Hostile, not polite"; a shared frame/brief path; a required return shape. Description contains "review", "lens", "reviewer".
- **Context.** 83% launched at depth 2 by a K3. Typically 5-10 siblings per review, all lenses over the same diff.

### K2 Adversarial verification of findings
- **Definition.** Given a list of findings from reviewers, try to disprove each one against the code or doc. Output is a verdict per finding (evidence).
- **Examples.** "V1 refute runner/seam findings"; "Verify scouting-after-Close finding"; "Adversarial verifier for findings".
- **Signals.** "You are an adversarial VERIFIER", "Your job is to DISPROVE", findings embedded in the prompt, "construct the failure", read-only. Description has "verify", "refute", "adversarial". 75% at depth 2 under a K3.
- Lowest median cost of the review family (5.6M) but long-tailed (p90 22.5M when a finding batch is big).

### K3 Review orchestrator (sanity-reviewer agent type)
- **Definition.** A top-of-fan-out agent that reviews a whole branch or package, spawns K1 lenses and K2 verifiers, applies verified fixes itself ("Mode: fix"), and returns only decisions. Never commits.
- **Examples.** "Sanity review of settings design"; "Sanity review of the sealed release build"; "Sanity review of dev-e2e-red".
- **Signals.** `subagent_type: bespunky-workflow:sanity-reviewer`; prompt starts "Mode: fix"; "Review and fix a finished ... before it is handed back". Descriptions "Sanity review of X".
- Own tokens 0.98B; its children (K1+K2 under it) 2.73B, so a K3 launch costs about 4.5x its own transcript in total, median about 44M per review incl. children.

### K4 Read-only analysis / research reader
- **Definition.** A read-only reader/analyst that digests code, prior designs, specs or the owner's recorded words and writes one findings file ("gap research", "map X against Y", "extract the rules"). Output is evidence for a later decision, not the decision.
- **Examples.** "G5 store gap research"; "R5 Own look and canvas place"; "Names pass: seal and others".
- **Signals.** Prompt starts "CONTEXT Zanshin runs...", "You are a read-only research agent/reader/analysis helper", "Write ONE file and return a short distillation", "Read your shared brief first and follow it exactly"; lettered/numbered unit IDs (R1..R6, G1..G7, U1..U8, M1..M3). 89% write one output file. Mostly depth 1, launched in waves of 4-18.
- Highest-variance scope: some are 2-3 file digests, some map a whole branch against a spec.

### K5 Codebase locate / explore
- **Definition.** Short, narrowly framed question about where or how something is implemented today ("survey", "map", "scout seams", "inventory"). Returns a locator answer; no file written.
- **Examples.** "Map in-app add-device surfaces"; "Scout L2 reclaim seams"; "Find how pictures show the draft slip".
- **Signals.** `subagent_type: Explore` (or unnamed "?" with "Explore the X repository"); "I'm designing/implementing X and need to know where"; no output file. Cheapest substantive kind (median 3.2M, 32 turns, 4 min). Still ran on Opus 5.5 in 54/69 cases.

### K6 Implementation of a settled plan
- **Definition.** Build or fix one unit of an approved design/plan in a given worktree: code, specs, tooling, packaging, rebase. Includes fan-out units ("You are unit S5d of a fan-out").
- **Examples.** "W3: the World's power plant"; "S5c: app per-company shares"; "Write Photo Backup cutover command".
- **Signals.** "You are building/implementing one unit / one part of a designed, approved change"; "Work ONLY in the git worktree ...", "Do the work directly; do not delegate it"; unit IDs (U/W/S/F/N/A + number); acceptance gates (tests, typecheck). Not read-only.
- Heaviest tail: p90 62M, p90 194 turns; the single biggest run is 148M tokens / 337 turns. 20 of 86 launches carried no model (default).

### K8 Visual / UX mock production
- **Definition.** Build throwaway HTML/CSS mocks or drawings for a design effort, rendered to pictures to be judged by eye; never product code.
- **Examples.** "Draw concept A calm (a1, a2)"; "Build plugin manager mocks"; "G5: drawings, DS, mock harness".
- **Signals.** "You are mock builder X", "You are drawing one throwaway mock", "Read and follow .../mocks/build...", "round N of the shipping mocks", screen IDs (a1, b6, s2). The only kind with heavy file reading (median 22 `Read` calls: briefs, design-system tokens) because it reads pictures/refs.

### K9 Spec / doc authoring and mechanical doc edit
- **Definition.** Write or revise a specification, requirements register or doc set from settled inputs (single-writer spec passes, "fold unit" merges, register re-syncs, citation re-anchoring).
- **Examples.** "Write spec pass 5.5.5"; "Register part C: OS, order, rules, decisions"; "Re-anchor spec citations to 5.5.4".
- **Signals.** "You are the single writer of a specification", "You are the spec writer", "Read the shared brief first", "fold", "re-sync", "register", version numbers like 5.5.x; "A mechanical docs task". Highest output (median 103k) and second heaviest tail (p90 52M).
- **Mixed bag.** Contains true authoring (judgment-heavy, one writer) and mechanical re-anchor/re-sync (low judgment). Splittable on "mechanical" / "re-sync" / "re-anchor" in the prompt. A few non-doc fixes are misfiled here by the classifier.

### K10 Read-only conformance / triage check
- **Definition.** Check one design or one failing-test set against a reference (spec, landed designs) and report mismatches; no changes.
- **Examples.** "Spec-check the journal design"; "Readings design vs spec 5.5.4"; "Triage stuck/task/task-say failures".
- **Signals.** "Read-only spec check", "You are the spec checker", "delta check", "check X against Y", "agreement check", "You are triaging failing ... specs. READ-ONLY". Outputs a mismatch list, small and bounded; median 50 turns.

### K7 Web / docs research
- **Definition.** Fetch and read external pages (docs, PRs) and report facts.
- **Examples.** "Native Claude Code token controls"; "Desktop app worktree copy rules"; "Read rakazo Chromium sign-in PRs".
- **Signals.** `subagent_type` `claude-code-guide` or `web-fetch`; prompt names URLs or "official docs"; tools WebFetch/WebSearch (87% of calls). Tiny: median 0.6M, 6 turns, 0.2% of spend. Haiku was used for web-fetch (3 runs). Too few runs (9) to be statistically firm.

## Not seen in this data
The hinted kinds "long-running autonomous loop", "test/build runs", "web research at scale" and "pure mechanical sweep/refactor" do not appear as clusters here. Test/build runs are a step inside K6/K10 (the devcontainer `docker exec` is named in prompts), mechanical sweeps are the "mechanical docs task" subset of K9, and the longest runs (up to 5,620 minutes wall time for one K6; time includes idle waits) are K6/K4 with long contexts rather than loops. Architecture/design-decision support does not occur as a subagent kind: the design decisions are made in the main session; subagents supply evidence (K4/K5/K10) and critique (K1/K2).

## Secondary dimensions that vary within kinds

| Dimension | Where it varies | Observed effect | Prompt signal to read |
|---|---|---|---|
| Output type: decision vs evidence | K1/K2 emit verdicts (decision-ish: accept/reject a finding); K4/K5/K10 emit evidence; K3/K6/K9 emit artifacts | Verdict agents have median 36-48k output and low edit rate; artifact agents 79-103k | "return shape", "verdict per finding", "write ONE file", "Mode: fix" |
| Judgment vs mechanical | K9 (author vs re-anchor/re-sync/fold), K6 (design-bearing unit vs "move canaries", "rename") | Mechanical K9 ("Re-anchor", "Re-sync") median runs are about half the tokens of spec-pass authoring | "mechanical", "No judgment", "single writer", "decide" |
| Scope size | K4 (digest of 1 doc vs map of a whole branch), K1 (one lens on a small diff vs whole package), K6 | p90/median is 2.4-4.8x in K4/K1/K6; prompt length has no correlation with tokens (r=0.07), so use named scope (diff range, file count, "whole-codebase") instead | "git diff A...HEAD", "whole-codebase audit", number of units named, shared brief path |
| Autonomy / length | K6 (p90 194 turns), K9 (154), K8 (126), K2 (98 when the findings batch is big) | Long runs are single-writer or whole-unit builds | "end to end", "unit", batch size of findings |
| Adversarial stance | K1 vs K2 | Both are review, but K2 must construct a failing case; its failures cost more when the finding is cross-file | "DISPROVE", "Hostile, not polite" |
| Depth / who launched it | K1, K2 at depth 2 under a K3; K4/K5 at depth 1 | A router launched from inside a K3 is looking at a leaf with a bounded frame | `spawnDepth`, "You are a reviewer, not the session", "Dispatch no subagent: you are a leaf" |
| Blast radius | K6 and K3 "Mode: fix" edit the repo; K1/K2/K4/K5/K10 are read-only | Edits cost more to get wrong | "Work ONLY in the worktree", "Never commit", "Read-only: no edits" |

## Possible waste

| Pattern | Evidence | Size |
|---|---|---|
| Nested reviewers re-read one diff | 285 K1 lens reviewers and 94 K2 verifiers were launched under 84 sanity-reviewers; the largest single fan-outs are 7-10 reviewers/verifiers per parent, each loading the same diff and brief into its own context (cache traffic). Sessions with 40-51 subagents inside an hour exist (zanshin 2026-12-01 and 2026-11-27: 48-51 runs, 400-780M tokens each). | K1+K2 = 37.6% of tokens, K3 children 2.73B (23% of all spend). The extra parallel lenses beyond the first are the most dispensable. |
| Near-duplicate prompts (same project, identical first 400 chars) | 76 groups, 118 redundant launches, 12.6% of tokens in the groups. Examples: "G5 gap: journal and store" launched 7 times (138M tokens); "R3 kernel work decisions, unreflected" 4 times (74M); "Triage stuck/task/task-say failures" 4 times (50M); "Re-sync register layers to 5.5" 2 times (46M). Some are deliberate retries or sharded units with the same preamble, so this is an upper bound; the per-group clones with the same description are the clear suspects. | up to about 12.6% of spend |
| Heavy-tail single runs | 24 runs over 50M tokens carry 15% of spend, e.g. "P1: the platform's machine readings" 148M/337 turns/101 min; "Fix reading and wording findings" 102M/306 turns; "Build the hand-out end to end" 101M/277 turns. A one-writer K6/K9 with a 300+ turn context is paid for on every turn through cache read. Splitting or compacting earlier is the saving. | 15% of spend in 2.3% of runs |
| Expensive model on cheap kinds | K5 locate (median 3.2M) and K7 fetches ran on Opus 5.5 (K5: 54 of 69). Mechanical doc re-syncs likewise. | K5+K7 together are only 2.9% of spend, so the absolute saving is small; the larger prize is the review family |
| Verifier on every finding set | K2 runs follow nearly every K1 batch, including batches of small findings. | 9.2% of spend |
| Idle / abandoned run | one K6 spans 5,620 minutes wall time (kept open across a day boundary; duration includes waits, not cost). 21 runs have no `finished` flag in meta. | minor |

## How a router can classify a new launch (decision order)
1. `subagent_type` is `bespunky-workflow:sanity-reviewer` or prompt starts "Mode:" -> K3.
2. `claude-code-guide`, `web-fetch`, or WebFetch/WebSearch/URLs in prompt -> K7.
3. `Explore`, or "Explore the X repository / I need to know where" with no output file -> K5.
4. Prompt says "VERIFIER" / "DISPROVE" / carries a findings list -> K2.
5. Prompt says "reviewer", "one lens", "lens reviewer" and a frame/diff -> K1.
6. "spec check", "delta check", "check X against Y", "triaging failing", read-only -> K10.
7. "mock builder", "drawing", mock/screen IDs -> K8.
8. "single writer", "spec writer", "fold unit", "re-sync", "re-anchor" -> K9 (mechanical vs authoring on those words).
9. "CONTEXT ...", "read-only research agent/reader", "write ONE file" -> K4.
10. "Work ONLY in the worktree", "unit X of a fan-out", "building/implementing/fixing one part" -> K6.
