---
effort: model-routing
summary: One evidence-based source of truth for which model and effort each agent gets, plus a steward that keeps it current
---

## 2026-12-14 — effort rules rewritten from the replay

The controlled replay (`bench/replay/RESULTS.md`) tested the draft's five effort-raising signals. Asked "Apply the replay's suggested changes to the routing draft?", the user answered: "Yes, apply them". ROUTING.draft.md is now v2:
- kept: a failed fix → `high` (one level, not xhigh); an open modelling problem → `xhigh` with a question-the-model step and a review;
- dropped: "depends on existing systems / many constraints → xhigh" and "design others build on → high or xhigh" — effort bought plan completeness, not the missed judgment; ask or mock first instead.

## 2026-12-21 — routing file approved

After the visual bench (`bench/visual/RESULTS.md`, confirmed by three blinded independent analyses in `bench/visual/independent-review/SYNTHESIS.md`), the visual line became "top · medium; when the mock matters, two top · medium in parallel, the user picks one". The user's choice was "Two mediums, pick one". Asked to approve the whole plan, the user answered: "approved". ROUTING.draft.md is marked approved. Per BRIEF.md's order, what follows is the skill whose body is this file, pointers from agent-launching skills, the enforcement hook, and the steward. Their concrete design goes to the user before anything is built.
