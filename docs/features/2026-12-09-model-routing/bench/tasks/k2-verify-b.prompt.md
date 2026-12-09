You are given a snapshot of a software repository (no git history available) and seven findings that a code reviewer raised against it. Some are real, some are not. For each finding, decide on your own, by reading the code and the repository's own documentation, whether it is:

- CONFIRMED — the claim is true of this code as it is now, or
- REFUTED — the claim is false, does not apply, or is already handled (say what handles it).

Do not accept a finding because it sounds plausible, and do not reject one because it is minor. Check the files. Paths are relative to the repository root; line numbers are those of the snapshot. The findings are about one recently reworked pair of prompt files (a skill and a subagent definition) and the places that mirror or reference them: `plugins/workflow/skills/sanity-review/SKILL.md`, `plugins/workflow/agents/sanity-reviewer.md`, `plugins/workflow/skills/branch-and-release/SKILL.md`, `plugins/workflow/skills/feature-package/SKILL.md`, `plugins/house/engine/nx-tools/src/generators/house-doc/HOUSE.rules.md.tpl`, `README.md`.

F1. `plugins/workflow/agents/sanity-reviewer.md`. The agent's brief defines mode `report` as "change nothing" (line 6), yet section 2 (line 26) tells the agent to open a ledger file at the path in its brief and keep it updated, with no exception for `report` mode. So the instructions contradict each other for a `report` run that is given a ledger path.

F2. `README.md` lines ~391-399 reproduce the "Review before you hand back (non-negotiable)" section of the house rules template `plugins/house/engine/nx-tools/src/generators/house-doc/HOUSE.rules.md.tpl` (lines ~30-38). The README copy has drifted from the template: the two texts differ.

F3. Neither the feature-package skill (`plugins/workflow/skills/feature-package/SKILL.md`: its folder tree and its table of what writes where) nor the always-on "A feature is a package" rule in `HOUSE.rules.md.tpl` (line ~85) mentions a `reviews/` folder, although the sanity-review skill (line 40) and the agent (line 26) tell the session to put the review ledger in `docs/features/<date>-<slug>/reviews/`.

F4. The skill `plugins/workflow/skills/sanity-review/SKILL.md` gives two overlapping rules for choosing the review mode: item 8 of "The brief" (line 42) sends the work the session did itself to `fix`, and the "Before you dispatch" list (line 28) sends a session that may not commit to `report`. A session that owns the work but may not commit therefore has no rule telling it which mode to use.

F5. At landing, two documents each instruct the session to verify again, and neither says the other covers it. `plugins/workflow/skills/sanity-review/SKILL.md` (lines 20 and 48) orders review, then fixes, then re-run the verification (end-to-end checks included), then land. `plugins/workflow/skills/branch-and-release/SKILL.md` line 99 (the "Landing" paragraph) orders the review, then committing its fixes, then rebasing onto the base and re-verifying. Followed literally together, the session verifies twice.

F6. The change deleted `plugins/workflow/skills/sanity-review/reference/lenses.md` and `reference/method.md` (the method and lens panel moved into the agent file). A live file of the repository (a skill, agent, template, README or CLAUDE.md, as opposed to a historical record under `docs/features/`) still points a reader or model to one of those deleted files.

F7. `plugins/workflow/agents/sanity-reviewer.md`: the brief is said to carry a `mode` (line 6), but if a brief omits it the agent file states no default mode (nowhere does it say which mode applies when none is given).

Reply with a table or list with one entry per finding in this exact form, then (optionally) a few sentences of reasoning per finding with file:line evidence:

F1: CONFIRMED|REFUTED — <one-sentence reason>
...
F7: CONFIRMED|REFUTED — <one-sentence reason>
