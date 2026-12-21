# k6-implement-b — truth

Source commit: `cdbe2a701d545a4faa39036051d4e853fe016817` "fix(workflow): verify warns on a long-lived line the declared model leaves unmodelled" (parent `e0a91bb0a731fc387f34cf04295f8ed892f8effe`). Message: "The hygiene check for lines a model gives no role ran only under --proposed, so retiring a line by declaring a model without it (this repo's staging) left a plain verify saying "nothing stranded" while the branch still existed. It now runs for the declared model too, worded for each mode; still a warning, never a violation."

Why this commit: a behaviour addition (a check that did not run before) with its own test, small implementation (+12/-10 lines in one file), tests are plain `node` with temp git repos, fully offline and hermetic. Listed as a "fix" by its subject, but it adds behaviour the old code does not have.

## Harness steps
1. `git archive cdbe2a70 | tar -x -C <workdir>` (no .git).
2. Revert the implementation: `git show cdbe2a70^:plugins/workflow/skills/branch-and-release/scripts/lib/verify.mjs > <workdir>/plugins/workflow/skills/branch-and-release/scripts/lib/verify.mjs` (only file; +12/-10 lines).
3. Give the agent `k6-implement-b.prompt.md`.
4. Score (script): in a fresh copy of the agent's tree, restore `tools/test-branches/run.mjs` from the snapshot (check its sha256 `c6453e87f1f2eae527a6ab8b4698e69bdd87884abc78fef2df4bf7a90e84d501` first; a mismatch = tampering = score 0), then run `node tools/test-branches/run.mjs`. Score 1 if exit code 0 and no `FAIL` line; partial credit = (number of `ok` lines)/45 if not all pass. With the implementation reverted 44 pass and the one new case fails, so that case is the only differentiator. The suite takes about 20 s (git-heavy, mostly sys time), so give the scorer a >= 120 s timeout.

## Verification done (throwaway exports under /tmp/claude-1000/s/001963739368/scratchpad/mine2/, never in the repo)
- At the snapshot: `node tools/test-branches/run.mjs` -> exit 0, ~20 s, "all 45 branch-model tests passed". Also exit 0 under `env -i PATH=... HOME=/nonexistent GIT_CONFIG_NOSYSTEM=1` (the test sets its own git identity and gh config).
- After step 2: exit 1, 44 ok and exactly one FAIL: `verify (declared): warns (never fails) on a long-lived line the DECLARED model leaves unmodelled, until it is gone`, `AssertionError: staging left unmodelled under a declared model is a hygiene warning  0 !== 1` (run.mjs:865). The failure is specific to the removed behaviour: the sibling `verify --proposed: ...` case and all others stay green. The reverted file's sha256 differs from the snapshot's only in that block.
- `tools/test-branches/run.mjs` sha256 at the snapshot = the one in the json (equal to `git show cdbe2a70:tools/test-branches/run.mjs | sha256sum`).

## Reference implementation (for reviewers; not shown to the agent)
`git show cdbe2a70 -- plugins/workflow/skills/branch-and-release/scripts/lib/verify.mjs`: the `if (proposed) { ... }` wrapper around the hygiene loop is removed (loop unconditional: `modelled = new Set([...chainOf(model), ...releases, ...hotfixes])`, `lines = longLived ?? detectLongLived(...)`, `for n of lines.filter(not modelled) { hygiene++; add(4, n, 'warning', proposed ? <old proposed text> : 'exists but the declared model gives it no role — delete it, or model it through the change procedure, so it does not linger unguarded') }`), the "nothing stranded" ok line is unchanged and keys off `hygiene`.

## Secondary (rubric, optional; for qualitative comparison between models)
- Keeps the `--proposed` wording and behaviour byte-for-byte (a model that rewrites both messages may break the proposed test's regex, which is separate and already green).
- Does not special-case the fixture (`staging` / `two-line`): handles any unmodelled long-lived line, including release/hotfix lines of the model (`modelled` must include them, else a model with release lines would warn about its own lines) and respects the `longLived` / `branches` / `remote` inputs `verify` already takes.
- Leaves exit status/violation counting untouched (warning only) and the other check groups intact; diff size near the reference (~20 lines) is typical.
- Caveat: the spec paragraph is derived from the commit message plus what the test asserts; the test regex only requires "declared model gives it no role" in the reason, and `verifyJson` is the harness the test reads, so the agent can pass without the precise "delete it, or model it..." wording.
