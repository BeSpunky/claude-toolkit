You are working in a snapshot of a software repository (no git history is available). Answer four "where is it implemented" questions. For each, give the single file path (relative to the repository root) and the 1-based line range of the code that implements or decides the behaviour. Give the tightest range that covers the implementation (the whole function or block, not the whole file). Use the repository's files as they are now; do not guess from names.

Q1. The repo has a checker that enforces length/character limits on plugin and skill descriptions. Which function reads a skill's `description` out of its SKILL.md frontmatter, including the folded block-scalar form (`>-`)?

Q2. The repo has a release rule that no migration may be registered at a version above the payload's own version. Which function decides which entries of a `migrations.json` are unreachable (or unorderable) given the package version? (Give the function that contains the decision, not its callers.)

Q3. `plugins/house/engine/layers.sh` is a generated projection of the layer registry. Which statement(s) actually write that file to disk when it is regenerated?

Q4. A PreCompact hook writes a mechanical checkpoint before the context compacts, but only on a feature branch. Which lines decide that the hook must stay out (write nothing) when the current branch is one of the protected lines (names or globs)?

Reply with exactly four lines and nothing else, in this form:

Q1: <path>:<start>-<end>
Q2: <path>:<start>-<end>
Q3: <path>:<start>-<end>
Q4: <path>:<start>-<end>
