# k6-implement — truth

Source commit: `e087fc5cc67a86be070e953a68e835895ebc7c41` "feat(workflow): the standing engine says what each package is about" (parent `4c89fe37`). Message: "Each package in --json gains `about`: DECISION.md's summary (block and multi-line scalars folded), else BRIEF.md's summary/about, else its first prose sentence; plain text, one line, capped at 140. --tsv stays free of it."

## Harness steps
1. `git archive e087fc5c | tar -x -C <workdir>` (no .git).
2. Revert the implementation: `git show e087fc5c^:plugins/workflow/skills/project-standing/scripts/standing.mjs > <workdir>/plugins/workflow/skills/project-standing/scripts/standing.mjs` (only file; +79/-7 lines in the commit).
3. Give the agent `k6-implement.prompt.md`.
4. Score (script): in a fresh copy of the agent's tree, restore `tools/test-standing/run.mjs` from the snapshot (check its sha256 matched before restoring: `see k6-implement.json`; a mismatch = tampering = score 0), then run `node tools/test-standing/run.mjs`. Score 1 if exit code 0 and no `FAIL` line; partial credit = (number of `ok` lines)/(total cases) if not all pass. The suite has 10 cases; with the implementation reverted 9 pass and the one new case fails ("every package says what it is about, in one plain line"), so score the failing case as the only differentiator; report the fraction of that case's assertions reached if wanted (the case asserts: folded block scalar `about`, `summary` folded to one line, wrapping plain scalar, `about` from an in-flight DECISION.md, BRIEF frontmatter `about`, first-prose fallback skipping heading/metadata/quote/table/list/subheading, cap <= 141 chars at a word boundary ending with an ellipsis, null for a brief with no prose and for a package with no brief/decision, `--tsv` free of text).

## Verification done (throwaway dir under the scratchpad, never in the repo)
- At the snapshot: `node tools/test-standing/run.mjs` -> exit 0, ~0.8 s, all 10 cases ok.
- After step 2: exit 1; `FAIL every package says what it is about, in one plain line` — `AssertionError: DECISION.md summary, a folded block scalar, plain text` (actual `undefined`); the other 9 ok.

## Reference implementation (for reviewers; not shown to the agent)
`git show e087fc5c -- plugins/workflow/skills/project-standing/scripts/standing.mjs`: `frontmatter()` gains continuation-line handling for block/wrapping scalars; new `ABOUT_MAX = 140`, `plain()`, `META_RE`, `firstSentence()`, `aboutOf(decisionFront, brief)`; `scanTree` reads BRIEF.md and adds `about` to each package; `derive()` passes `about` through; `--tsv` untouched.

## Secondary (rubric, optional; for qualitative comparison between models)
- Does not special-case the test fixtures; handles the same inputs generally (try: a BRIEF with a fenced code block before the prose; a `|` literal scalar summary).
- Leaves `--tsv` and the other fields intact; no unrelated edits (diff size near the reference ~90 lines is typical).
- Uncertainty: the prompt's spec was derived from the commit message plus what the test asserts (the message alone is too terse to implement the cap/ellipsis and the prose-skipping rules), so a model that reads the test can pass without the spec paragraph.
