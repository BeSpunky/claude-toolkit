---
effort: model-routing
status: concluded
concluded: 2026-12-21
summary: Every launched agent now names a model and effort from one approved, evidence-based routing skill (bespunky-workflow:model-routing), enforced by a hook and kept current by a steward that re-measures on request
tags: [model-routing, effort, agents, hooks, benchmark, visual-bench, steward]
---

## 2026-12-14 — effort rules rewritten from the replay

The controlled replay (`bench/replay/RESULTS.md`) tested the draft's five effort-raising signals. Asked "Apply the replay's suggested changes to the routing draft?", the user answered: "Yes, apply them". ROUTING.draft.md is now v2:
- kept: a failed fix → `high` (one level, not xhigh); an open modelling problem → `xhigh` with a question-the-model step and a review;
- dropped: "depends on existing systems / many constraints → xhigh" and "design others build on → high or xhigh" — effort bought plan completeness, not the missed judgment; ask or mock first instead.

## 2026-12-21 — routing file approved

After the visual bench (`bench/visual/RESULTS.md`, confirmed by three blinded independent analyses in `bench/visual/independent-review/SYNTHESIS.md`), the visual line became "top · medium; when the mock matters, two top · medium in parallel, the user picks one". The user's choice was "Two mediums, pick one". Asked to approve the whole plan, the user answered: "approved". ROUTING.draft.md is marked approved. Per BRIEF.md's order, what follows is the skill whose body is this file, pointers from agent-launching skills, the enforcement hook, and the steward. Their concrete design goes to the user before anything is built.

## 2026-12-21 — concluded: built and landed

The user approved the routing file ("approved") and asked to "build all four". Shipped in bespunky-workflow 0.16.0:
- **The `model-routing` skill.** Its body is the approved file. `ROUTING.draft.md` stays as the frozen snapshot.
- **Pointers** from every skill and agent that launches agents. No plugin names a model any more: voice-installer lost `model: haiku`.
- **A `PreToolUse` guard** that refuses an `Agent` launch missing a model or an effort. A fork is exempt, and the guard fails open on its own errors.
- **The steward:**
  - a detect-only `SessionStart` check, which offers `/model-steward` when the routing is over 90 days old or the session runs an unlisted model;
  - the `/model-steward` command;
  - the visual challenger round, in which fresh challenger and incumbent mocks are judged in A-or-B pairs, minutes instead of hours.

The always-on delegate directive gained "Route every launch" (nx-tools 0.57.3, nothing to migrate).

Visual mocks route to top · medium. When a mock matters: "Two mediums, pick one". This was decided after 294 mocks were blind-scored by the user and three blinded independent analyses agreed (`bench/visual/`).

Roads not taken:
- Max effort for "right first time" mocks. Its lead was not established, and two mediums matched it at about ¼ the tokens.
- Scoring the challenger against round-1 mocks. The judge would recognise them.
- Keeping the legacy `Task` tool name in the guard. That was unrequested compatibility.

Open after landing:
- The hooks have not been observed in a live session yet; the user confirms after updating plugins.
- This repo's own pending 0.57.0 house upgrade (the Claude home mount move, which needs a container rebuild) is left for its own effort.
- Quota weight per model is still unmeasured.
