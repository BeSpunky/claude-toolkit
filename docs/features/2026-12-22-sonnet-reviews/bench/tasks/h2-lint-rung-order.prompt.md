You are reviewing a change to a software repository. The repository tree in your working directory is the state AFTER the change was applied (no git history is available). The change itself is the unified diff in `change.diff` in the workspace root.

Review this change for correctness bugs. Read the diff, then check it against the surrounding code as needed. Report only real defects in the code the change introduces or modifies (a defect that would cause wrong behaviour at run time), not style, naming or documentation opinions.

For each bug you report give: the file and line (in the post-change tree), what goes wrong and under what conditions, and how you know it is a bug rather than a design choice. Order the findings by severity. If you find no bug, say so plainly. Do not pad the report with speculative or low-confidence items; say how confident you are in each.
