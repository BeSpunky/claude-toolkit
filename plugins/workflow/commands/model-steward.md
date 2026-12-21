---
description: Refresh the toolkit's model routing — research what changed in models and efforts, measure only with your approved budget, propose the edit to the model-routing skill, and hand it back for approval.
argument-hint: "[path to the claude-toolkit checkout]"
allowed-tools: Bash, Read, Edit, Write, Agent, WebSearch, WebFetch
disable-model-invocation: true
---

The user ran `/bespunky-workflow:model-steward $ARGUMENTS`, which authorises this **review** and nothing past it:
never land, publish or release without their explicit say-so. You orchestrate; agents do the research. Every agent
you launch is routed by `bespunky-workflow:model-routing` — read it first (Part 1 rules, Part 2 mapping).

1. **Find the claude-toolkit checkout.** Use `$ARGUMENTS` if given. Otherwise look for the marketplace's local
   source (`claude plugin marketplace list`, or `~/.claude/plugins/known_marketplaces.json`) with `claude-toolkit`
   as a directory source. Otherwise ask the user for the path.
2. **Open the effort there.** Follow `bespunky-workflow:branch-and-release` (a worktree off the integration line)
   and `bespunky-workflow:feature-package` (a new dated package, slug `model-routing`; read any earlier one first —
   it says what was already tried).
3. **Research what changed** — models and efforts — from public, fact-checked sources (vendor docs, release notes).
   Compare against Part 2's `Models known` and each tier's notes. Distil findings into the package; cite sources.
4. **Measure only with the user's confirmation of the budget.** State the estimated runs and cost first. Use the
   bench in `tools/model-bench/` (`matrix.mjs`, `prepare.mjs`, `measure.mjs`, `score.mjs`). For visual mocks use the
   challenger round in `docs/features/2026-12-09-model-routing/bench/visual/CHALLENGER.md`. Skip when the research
   shows nothing that needs measuring.
5. **Propose the edit** to `plugins/workflow/skills/model-routing/SKILL.md`: Part 2 and its `Last reviewed … ·
   Models known …` line (keep its shape — the session check parses it); Part 1 only with new evidence.
6. **Prepare the release, don't perform it:** `nx release version --projects=bespunky-workflow --specifier=<patch|minor>`
   once the user approves the edit.
7. **Verify before you hand back:** `node tools/test-model-routing-check/run.mjs` (it parses the real
   `Last reviewed … · Models known …` line, which the session check depends on), `node tools/check-descriptions/check.mjs`
   and `node tools/check-release-invariants/check.mjs`.
8. **Hand back for approval** with the diff, the evidence and the cost. Land and publish only when told.
