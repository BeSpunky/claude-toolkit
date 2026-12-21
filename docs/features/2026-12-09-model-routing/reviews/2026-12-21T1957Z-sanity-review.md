# Sanity review — model routing (fix mode)

Scope: `git diff 84a51de4..HEAD` on feat/model-routing (32 files).

## Frame
The user approved an evidence-based routing file for which model and effort each agent gets and asked to "build all four":
(1) the skill `plugins/workflow/skills/model-routing/SKILL.md` (body = approved file, snapshot `ROUTING.draft.md`);
(2) pointers from skills/agents that launch agents, no plugin naming a model (voice-installer lost `model: haiku`);
(3) PreToolUse hook `require-agent-routing.mjs` denying an Agent launch without model+effort, fork exempt, fail-open;
(4) steward: SessionStart detect-only check `check-model-routing.mjs` (routing >90 days old or session model unknown, throttled 14 days), `/model-steward` command, visual challenger round in `tools/model-bench/visual/`.
The always-on delegate directive gained "Route every launch" (README + HOUSE.rules.md.tpl).
Decisions not to reopen: the routing content; no backwards-compat (legacy `Task` dropped); the hook blocks rather than warns; the steward never runs unasked.
Verification: test-agent-routing, test-model-routing-check, model-bench/visual/test, check-descriptions, check-script-modes, test-tips.

## Lenses (budget 6 agents)
- R1 hooks: correctness against Claude Code hook contracts + their tests
- R2 architecture / single source of truth / completeness / prompt design / steward DX
- R3 challenger round: pairing, blinding, report, tests
- verifiers: up to 2, for high/medium findings
- Not dispatched: security (no trust boundary beyond stdin JSON; checked inline), scalability (n/a), visual design.

## Status
All three lenses returned. Findings were checked by the orchestrator at their anchors and reproduced in new tests; no separate verifier was dispatched. Fixes applied, verification green. No second-round review: each fix is covered by a test that fails without it.

## Outcomes

### Fixed
- check-model-routing.mjs: ids are now compared by their canonical `claude-<family>-<major>[-<minor>]` core. Before, Bedrock, Vertex and dated ids drew a false "unknown model" notice every 14 days. A bare alias is now silent.
- check-model-routing.mjs: a corrupted throttle file (a number, a string or an array) is now rewritten. Before, the check went silent for good or fired on every session.
- check-model-routing.mjs: the notice is sent only after the throttle is written. An unwritable state dir now means silence instead of a notice on every session.
- check-model-routing.mjs: a "Last reviewed" date in the future now raises a notice. Before, it silenced the staleness check forever.
- Hook tests: added the real SKILL.md line, the hooks.json registration, provider and dated ids, an alias, a non-string model, CRLF, a corrupted or unwritable state dir, a future date, and agent launches with a non-string model, a fork with routing, or extra keys.
- CI: both workflows now trigger on hooks.json and SKILL.md changes. The check workflow had no path filter at all.
- "a launch that names neither is refused" now reads "missing either" in 5 places: README, the .tpl, delegate-and-parallelize, model-routing and tips. The hook refuses when either one is missing.
- model-steward.md: added `disable-model-invocation: true`, so the command really never runs unasked. Added a verify step. The tip now describes the measure-on-budget flow accurately.
- product-ux realize-the-vision and envision-the-experience: added routing pointers to their fan-outs.
- challenge.mjs: no incumbent run is reused within a task, since a repeated mock told its side. Every run is scanned before pairing, so a refused run costs no other run its pair and is never served. Pairing is now random.
- lib/blind.mjs: the run's own model name now counts as a tell, because a new challenger's name is missing from the fixed list. The label, shuffle and hasPage helpers are shared from here. New lib/cli.mjs holds flag and readFinished. bundle.mjs used to cut `--x=a=b` values at the second '='.
- challenge-report.mjs: computes a verdict (ahead / behind / inconclusive) from unrounded Wilson bounds, counts invalid picks, and has a robust CLI guard.
- judge pair mode: when the two mocks are shown one at a time, a pick waits until both sides have been seen. A side seen for the first time restarts, so its entry motion is not missed.
- CHALLENGER.md: corrected the runs path and the decision bar (12:4 passes at n=16, 13:5 fails, about 16:5 at n=21). Documented the new pairing rules, the lack of an append mode, and two known confounds.
- Tests: stronger regression test for bundle.mjs. New CI workflow model-bench-visual-tests.yml. CLAUDE.md now has rows for the three new test tools and a note on the routing hook pair.

### Needs decision
- Durability: the round-1 incumbent runs (13 MB) live only in /tmp, and the bench inputs (tasks, key, scores, runbook) live in a dated package that will be archived. Where should they live?
- The judge has already seen every incumbent mock. Fresh incumbent runs each round, or accept this as a confound?
- The round compares one run against one, but the policy is the better of two runs. Pair against the best of two, or state the limitation?
- A second batch needs an `--append` mode or fresh incumbent runs.
- Is `effort` required for `isolation: "remote"`, where the tool ignores it?
- Requiring `model` on every call overrides any agent definition's own `model` frontmatter, including third-party agents. Accept that, or exempt agents whose definitions declare a model?
- Who is the steward notice for? Consumers without a checkout can't act on it. Gate the notice on a local checkout, or reword it?
- The .tpl change reaches consumers only through a payload release. The session should record "nothing to migrate" for it.

### Rejected
- (none: every weighty finding held at its anchor)

### Not covered
- The security lens was checked inline only. Scalability did not apply.
- Release bumps are owed for workflow, voice and product-ux and the payload. Out of scope.
