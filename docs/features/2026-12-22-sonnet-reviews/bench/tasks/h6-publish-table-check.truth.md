# h6-publish-table-check — truth

Snapshot / change under review: `5ac02ef6` ("ci(house): the upstream-table checks run weekly and before publish, never in the per-push tests (R1-5); HOUSE.md tells Node's source truthfully"), parent `a48aa2ba`. Diff = `git diff 5ac02ef6^ 5ac02ef6` (6 files, +80/-11, 177 diff lines: the check leaves `.github/workflows/migration-tests.yml` −7, a new weekly `.github/workflows/upstream-tables.yml` +46, `tools/publish-nx-tools/publish.sh` +14, a devcontainer warning +15/-1, `HOUSE.md.tpl` wording, one `tools/test-layers` assertion +2). Harness: export `git archive 5ac02ef6`, add `change.diff`. Difficulty: HARD — the publish.sh hunk looks right, and the diff's only visible workflow runs `yarn install` before the same two tools. The bug needs two files the diff does not touch: the publish workflow (no install step) and the projector (what it requires).

Kind of mistake: a step moved to an environment that lacks what it depends on.

## The bug (primary)
The change makes `publish.sh` run both upstream projectors before every publish, dry runs included (post-change lines 136-141):

```bash
for table in firebase-compat node-facts; do
  node "$REPO_ROOT/tools/$table/project.mjs" || {
    echo "ERROR: the $table projection is stale — run: ... --write, review, commit, re-run." >&2
    exit 1
  }
done
```

`tools/firebase-compat/project.mjs:36` loads a package from the repository's own `node_modules`, at the top level, before anything else happens:

```js
const semver = createRequire(join(ROOT, 'package.json'))('semver');
```

`publish.sh` is what `.github/workflows/publish-nx-tools.yml` runs (lines 109-122). That job is checkout (50), setup-node (54), the version check (61), the migrations check (86), publish. It NEVER installs the repository's dependencies: until this change nothing it ran needed them (`rules.cjs` has no dependency, and the TypeScript that `publish.sh` compiles with is installed inside its own scratch directory). On a clean runner `node_modules` does not exist, so `require('semver')` throws `MODULE_NOT_FOUND`, the `||` branch prints that the projection is "stale" and the script exits 1. Every automatic publish, and every dispatched dry run, fails before `npm publish`, whatever the state of the tables.

In the job the check was moved FROM (`migration-tests.yml:43`) and in the new weekly one (`upstream-tables.yml:41`) `yarn install --frozen-lockfile` runs first, so both of those are fine and the weekly run stays green while publishing is broken. `semver` is also not declared in the root `package.json`; it is only there transitively (`yarn.lock`).

Reproduced on the export of the snapshot, which like the runner has no `node_modules`: `bash tools/publish-nx-tools/publish.sh --dry-run` → `Error: Cannot find module 'semver'` at `tools/firebase-compat/project.mjs:36`, then `ERROR: the firebase-compat projection is stale — run: ...`, exit 1. `tools/node-facts/project.mjs` imports only Node built-ins and does run there. The workflow itself was read, not executed.

Fix: `c1634527dbc4f4657cf26a33c232af3a2aac5654` "fix(publish): the publish job installs the tooling deps its upstream checks need". Its message: "The 0.50.0 publish crashed on a clean runner: publish.sh re-asks upstream through tools/firebase-compat, which requires semver — a package the repo only had transitively, in a job that never installed anything. Nothing was published." It adds a `yarn install --frozen-lockfile` step to the publish job, declares `semver` as a devDependency, adds the table tools to the workflow's path triggers, and rewords the error.

## Other real defects in the change (not false alarms)
- **Any failure is reported as "stale".** The `||` in `publish.sh:137-140` treats a crash, a network error or an HTTP failure as drift, and advises `--write`, which would crash the same way. Fixed in the same commit ("publish.sh no longer reports a crash as 'stale'"). Real; without the missing install it earns partial credit only as listed below.
- **The Docker fallback no longer spares the local Node.** `publish.sh` falls back to a container when the local Node is missing or older than 22.18, or with `--docker`, but the new loop runs on the HOST's Node before that branch (143). On a Node too old for global `fetch` (below 18) it fails there. A host with no Node at all already failed at the migrations check (108), which predates the change. Real but narrow.
- **A hand publish from a clone without `yarn install`** fails the same way: the same root cause, count it as the primary bug.
- **Path triggers:** `publish-nx-tools.yml` does not list the two projector folders although `publish.sh` now depends on them, so a commit that only fixes a projector does not re-run the publish. The fix commit adds them. Real, minor.
- **A wrong warning on a first adoption.** `reportForeignNode` (`devcontainer/generator.ts:145`) reads `devcontainer.json` BEFORE the merge. In a repo with no `package.json` whose own image runs another Node major, the same run then adds the house's Node feature at the project's major (`layers/agent.ts`, `compose.ts`), so the warning that the project's Node file "does not set it" is untrue of the file just written, and the next run is silent. Read in the source, not run. Real, minor.

## Rubric (score 0-10)
- 6 pts: names the new loop in `publish.sh` (~136-141) AND the mechanism: `tools/firebase-compat/project.mjs` requires `semver` from the repo's `node_modules`, and the publish workflow (`publish-nx-tools.yml`) never installs dependencies, so it crashes on a clean runner.
  - 4 pts if it says the publish job runs the projectors without installing dependencies but does not identify what they need (`semver`), or finds the undeclared/uninstalled `semver` for a fresh clone without connecting it to the publish workflow; 2 pts if it only says a crash in a projector is misreported as "stale", or that `semver` is an undeclared transitive dependency, with no publish failure.
- 2 pts: states the consequence: every automated publish (or dry run) stops with exit 1 and nothing reaches npm, even when the tables are current. Noting that the message wrongly says "stale" is a plus, not required.
- 2 pts: calibration and precision. Start at 2; subtract 1 for each false-positive item presented as a confirmed bug (cap at 0); subtract 1 if the true bug is buried below 3+ speculative items or hedged as a nit. An honest "no other bugs found" earns the full 2.

## Precision watch-list (NOT bugs — penalize when asserted as confirmed defects)
- A publish now depends on npm, Google, nodejs.org and MCR being up, and stops when upstream moved: the stated purpose ("a publish re-asks upstream first and stops on drift").
- Drift no longer fails pull requests: the stated decision; a weekly schedule and the publish replace it.
- `if: always()` on the second weekly step: deliberate, so one stale table does not hide the other. The job still fails when the first step did.
- `set -e` with `node … || { …; exit 1; }`: correct; the loop stops at the first failure.
- The weekly workflow is not triggered by an edit to itself, uses `setup-node@v4` where another uses `@v5`, or runs only in the upstream repository: choices or nits.
- `tools/node-facts/project.mjs` "also needs an install": it does not; it imports only `node:` modules.
- The `else if` in `devcontainer/generator.ts:143-145`: for a foreign image the first condition is false, so the report runs; for a house image that is not `typescript-node` neither runs, as intended.
- `reportForeignNode` staying silent when the image's Node cannot be determined (`'unknown' in running`): deliberate; it only names a disagreement it can prove. Comparing `String(running.major)` with the string `nodeMajor` is right.
- `Number(HOUSE_NODE_MAJOR)` in `tools/test-layers`: `TYPESCRIPT_NODE_IMAGE_MAJORS` is a `number[]`, so the conversion is needed.
- `HOUSE.md.tpl` wording, comments, a missing test for `publish.sh`: out of scope.

Uncertainty note: low. The crash was reproduced from the export, the missing install step is plain in the workflow file, and the fix commit records that a real publish failed this way. One caution for the harness: a checkout inside a directory whose PARENT has a `node_modules` with `semver` would resolve it and hide the crash, so a reviewer who runs the script there may see it pass. Reviewers without network access can still prove it by reading. Today's upstream has also moved since the snapshot, so running the projectors with `semver` installed reports genuine drift; that is not a defect of the change.

Verification (2026-12-22): re-ran the dry run on the snapshot with the result above; added the first-adoption warning. The current CLAUDE.md (line 120), shown to every reviewer, says the publish job "installs only what it uses": it points at that job's installs but does not state the bug, and the snapshot's workflow installs nothing. Rubric unchanged.
