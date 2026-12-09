You are working in a snapshot of a software repository (no git history). A feature has been specified and its tests are already in the repository, but the implementation has been removed. Implement it so that the test suite passes.

Test command (run from the repository root; offline, takes about a second, needs only `node`):

    node tools/test-standing/run.mjs

Do not edit anything under `tools/test-standing/` (the tests are the specification and are checked for tampering). Implement the change in the standing engine, `plugins/workflow/skills/project-standing/scripts/standing.mjs`, in the style of the surrounding code. Keep the other existing tests passing.

What to build. The standing engine reports, for each feature package under `docs/features/`, its slug, status and state. Add a new field `about` to every package in the `--json` output: one short plain-text line saying what the package is about.

- Source, in order of precedence: the `summary` in `DECISION.md`'s frontmatter (this applies to a DECISION.md even before it carries a closing status); else a `summary` or `about` in `BRIEF.md`'s frontmatter; else the first prose sentence of `BRIEF.md` after its first heading.
- Frontmatter values may continue over several more-indented lines: block scalars (`>-` folded, `|` literal) and plain scalars that wrap. The frontmatter reader must fold such a value into one line; this also applies to the existing `summary` field.
- The text must be plain: markdown inline syntax (links, code spans, bold/italic) reduced to its text, whitespace collapsed to single spaces.
- For the first-prose-sentence fallback, skip headings, quotes, tables, list items, fenced code and metadata-only lines (such as `**Slug:** x · **Opened:** y` or `*Opened 2026-01-05.*`); take the first paragraph of real prose, and end at its first sentence end.
- Cap the line at 140 characters, cutting at a word boundary and ending with an ellipsis character when cut.
- When nothing says what the package is about, `about` is `null`.
- The `--tsv` output is unchanged and must stay free of this free text; free text is for display only.

When done, reply with a short summary of what you changed and the final test output.
