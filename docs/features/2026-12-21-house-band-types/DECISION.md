---
effort: house-band-types
status: concluded
concluded: 2026-12-21
summary: House, voice and workflow mods and their tests match Claude Code's current mod types; every plugin passes strict validation and every mod test passes
tags: [mods, types, claude-code, ci, release-invariants]
---

The user asked: "fix the house plugin's band mod type errors", then "Fix all, then land".

The cause was drift in Claude Code's mod API types (seen on 2.1.353):
- AbovePrompt render props gained a required `isCollapsed`.
- The engine wraps a site's content in a box of its own.
- `CommandRunInput` and `prompt.submit` gained fields.
- Pane `placement` gained `'full'` and `'widget'`.

The fixes are fixtures and typing only, with no behaviour change:
- The brand frame takes `placement` from the engine's own type (`RenderPropsOf['Pane']['placement']`) instead of restating or loosening it, so the next widening needs no edit.

Road not taken: widening `placement` to `string`. A builder proposed it; it throws away the type the engine already states.
