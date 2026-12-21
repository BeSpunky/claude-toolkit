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

## House-rules audit (the user: "Ensure you're working according to the Claude toolkit's House rules.")

Fixed:
- **Unasked backwards compatibility.** The hook also matched the legacy tool name `Task`, which no one asked for. It is now `Agent` only, in hooks.json and the tests.
- **A sweep miss.** The README voice row still said the installer runs on "Haiku". It now says the installer is routed.
- **The always-on half.** `delegate-and-parallelize`'s contract changed (route every launch), so the canonical directive text now carries the same rule, as CLAUDE.md requires. It changed in the README and in the house-doc `HOUSE.rules.md.tpl`.
  - That is an **nx-tools payload change**. The migrations question is answered: nothing to migrate, because house-doc is an owned template re-asserted on every upgrade.
  - Still owed before release: the payload bump, `house.sh upgrade --local .` in this worktree with the whole diff read, and `tools/dogfood-consumer/run.mjs`.

Not verifiable from here:
- A live Claude Code run of the hooks. The app's bundled CLI cannot sign in from a headless run inside the app. The hooks were checked against the recorded real launch inputs; the user confirms after a plugin reload.

Process gaps owned:
- `architecture-first` was not invoked before the build started; it has been run now.
- `branch-and-release` is invoked before the release steps.
- **C returned (done).** The challenger round:
  - New: `challenge.mjs` and `challenge-report.mjs`, plus `lib/key-bridge.mjs` and `lib/blind.mjs`, shared with `bundle.mjs`.
  - Pair mode in the judge page. Keys: 1 A better, 2 same, 3 B better; Space switches A/B. Picks save to `picks/<id>`.
  - `CHALLENGER.md` runbook. Its replace bar, a default for the user to decide, is a win rate ≥60% with the Wilson lower bound >50%.
  - Tests: 10/10 pass. Checked in a browser on a random port, then torn down.
- **Orchestrator:** the refactored bundle.mjs reproduces the live bundle exactly (`--append` into a copy: no diff, key unchanged). Closed the builder's leftover browser tab.
- **All units are accounted for; the fan-out is closed.** Remaining are the release steps: plugin and payload bumps, the dogfood, and the sanity review.

## The sanity review's open points, settled by the orchestrator (2026-12-21)

The review ledger is `reviews/2026-12-21T1957Z-sanity-review.md`. Its fixes are committed (0688d628). The open points:
1. Where the incumbent mocks live, 2. the judge recognising round-1 mocks, and 7. a second judging batch: **each challenger round generates fresh incumbent runs** (the routed cell, today Opus·medium) alongside the challenger's. That gives no recognition, no stored baseline to keep alive, and no append mode. **Unit E**, dispatched: rework `challenge.mjs`, the tests and the runbook for this.
3. One run against one, while the policy is the better of two: **stated as the limit, not changed.** One-vs-one compares the cells; the better-of-two policy lifts both alike.
4. Effort required even where a remote launch ignores it: accepted. Naming it is harmless.
5. A required model overrides an agent definition's own model: accepted. That is the rule, with routing as the one place models live.
6. Who the steward notice is for: the command asks for the toolkit checkout when there is no local marketplace source. Kept.
8. Releases: workflow, voice and product-ux bumps, plus the payload (nothing to migrate). Being done now.
- **E returned (done).** `challenge.mjs <runs-dir> <tasks-dir> <out-dir> <key-file> [--incumbent=opus-medium]` takes one runs dir with exactly two cells from one plan. Each incumbent run is used once per task; it no longer reads round-1 scores. 15/15 tests pass. The runbook covers the both-cells plan, the cost note and the one-vs-one limit.

## Release state (2026-12-21)

- Bumps:
  - bespunky-workflow 0.16.0
  - bespunky-voice 0.11.1
  - bespunky-product-ux 0.12.1
  - bespunky-house 0.56.2
  - @bespunky/nx-tools 0.57.3, with nothing to migrate (owned template)

  Release invariants hold.
- Dogfood:
  - The consumer run passed: 183 passed, 0 failed, 6 skipped.
  - The self-upgrade `--local` rendered the routing bullet in HOUSE.rules.md. Its other changes were this repo's own pending 0.57.0 upgrade (the Claude home mount move, which needs a container rebuild), reverted here as unrelated. That upgrade should be its own effort.
- All checks are green: the routing guard, the session check, the visual tests, descriptions, script modes and tips.
- Not verified here: the two hooks in a live Claude Code session. Headless runs can't sign in from inside the app. The user confirms after updating the plugins.
- Waiting on the user: the signal to land on development.
