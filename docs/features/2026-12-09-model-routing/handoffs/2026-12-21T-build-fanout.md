# Fan-out: building the routing skill, pointers, hook and steward (2026-12-21)

User: "yes, build all four". The four pieces: the skill, pointers from agent launchers, the enforcement hook, and the steward with its session check.

Done inline before dispatch: `plugins/workflow/skills/model-routing/SKILL.md`. Its body is the approved file, plus a machine-read line in Part 2 (`Last reviewed: … · Models known: …`). ROUTING.draft.md is now a frozen snapshot that points to the skill.

Builders are routed by the approved file, "implementation of a settled plan" → strong · medium (sonnet, medium). Path boundaries: `plugins/workflow/hooks/hooks.json` and every release bump are reserved for the orchestrator.

| Unit | What | Files it owns | Re-run safe | Status |
|---|---|---|---|---|
| A | enforcement hook + tests + CI | `plugins/workflow/hooks/require-agent-routing.mjs`, `tools/test-agent-routing/`, `.github/workflows/agent-routing-tests.yml` | yes | dispatched |
| B | session check + steward command + tests + CI | `plugins/workflow/hooks/check-model-routing.mjs`, `plugins/workflow/commands/model-steward.md`, `tools/test-model-routing-check/`, `.github/workflows/model-routing-check-tests.yml` | yes | dispatched |
| C | challenger round (pair mode, scripts, runbook, tests) | `tools/model-bench/visual/` (judge page, new challenge scripts, shared key-bridge module), `docs/features/2026-12-09-model-routing/bench/visual/CHALLENGER.md` | yes | dispatched |
| D | pointers from agent-launching skills and agents | skill and agent markdown under `plugins/` (not A/B files) | yes | orchestrator, inline |

Results are stored inline below as they return.

- **B returned (done).** Files:
  - `plugins/workflow/hooks/check-model-routing.mjs`
  - `plugins/workflow/commands/model-steward.md`
  - `tools/test-model-routing-check/run.mjs` (11/11 pass)
  - `.github/workflows/model-routing-check-tests.yml`

  It needs a SessionStart entry: `node "${CLAUDE_PLUGIN_ROOT}/hooks/check-model-routing.mjs"`, matcher startup|resume. SessionStart input carries `model`, per code.claude.com/docs/en/hooks; ids can end in `[1m]`, which is stripped. If `model` is absent, only staleness is checked. It flagged 4 bench scripts with a shebang but no exec bit; the orchestrator made them executable.
- **A returned (done).** Files:
  - `plugins/workflow/hooks/require-agent-routing.mjs`
  - `tools/test-agent-routing/run.mjs` (12/12 pass)
  - `.github/workflows/agent-routing-tests.yml`

  The deny JSON was confirmed from code.claude.com/docs/en/hooks. The docs do not list `effort` in Agent's tool_input, so it was verified locally: this session's recorded Agent launches carry `effort`. Known limit: on a Claude Code without an effort parameter, the hook would refuse every non-fork launch.
- **Orchestrator:** hooks.json registers both hooks; checked by hand (deny on a bare launch; silent SessionStart for a known `[1m]` model). README catalogue, tree and namespaced list updated; tips added.
