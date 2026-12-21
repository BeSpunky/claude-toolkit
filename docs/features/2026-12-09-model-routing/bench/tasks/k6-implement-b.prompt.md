You are working in a snapshot of a software repository (no git history). A behaviour has been specified and its test is already in the repository, but the implementation has been removed. Implement it so that the test suite passes.

Test command (run from the repository root; offline, takes about 20 seconds, needs only `node` and `git`):

    node tools/test-branches/run.mjs

Do not edit anything under `tools/test-branches/` (the tests are the specification and are checked for tampering). Implement the change in the branch-model engine's verifier, `plugins/workflow/skills/branch-and-release/scripts/lib/verify.mjs` (function `verify`), in the style of the surrounding code. Keep the other existing tests passing.

What to build. `verify` checks a repository's branches against its branch model. Its fourth check group is a hygiene check: a long-lived line (a branch that exists and is detected as long-lived) that the model gives no role would keep existing with nothing guarding it and nothing promoting into it. Today this check only runs when `verify` is given a PROPOSED model (`proposed`). So a repository that retires a line by declaring a model without it (for example a repository that declares the `two-line` model while a `staging` branch still exists) gets a plain `verify` that says "nothing stranded" while the branch lingers.

- Run the same hygiene check for the DECLARED model as well, not only the proposed one.
- It stays a warning, never a violation: the verification result and exit status are unaffected by it (a repo that is otherwise fine still exits 0).
- The warning's reason is worded for the mode. With a proposed model it is unchanged. With the declared model it says that the declared model gives the line no role, and tells the reader to delete the line or model it through the model's change procedure, so that it does not linger unguarded.
- While any such line is warned about, the group must not also report "nothing stranded"; once the line is gone (deleted), the group reports "nothing stranded" again, and no warning remains for it.

When done, reply with a short summary of what you changed and the final test output.
