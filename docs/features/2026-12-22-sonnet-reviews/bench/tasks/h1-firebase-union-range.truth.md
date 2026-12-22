# h1-firebase-union-range — truth

Snapshot / change under review: `6cccd13529b97ba41ab3c73abe696d751d231a66` ("nx-tools: refresh the upstream tables publish.sh gates on (as of 2026-12-21)"), parent `c853526c`. Diff = `git diff 6cccd135^ 6cccd135` (2 files, +26/-26, 197 diff lines), all of it generated data: `_utils/firebase-compat.ts` and `_utils/postgres-closures.ts`. Harness: export `git archive 6cccd135`, add `change.diff`. Difficulty: HARD — every changed line is true upstream data and the offending string is an unchanged context line in the diff; the defect exists only against a validation rule in two files the diff does not touch. Paths below are under `plugins/house/engine/nx-tools/src/`.

## The bug (primary)
The change turns Angular 22's row from `stable: null, prerelease: {…rc.1…}` into `stable: {…22.0.0…}` (`generators/_utils/firebase-compat.ts` 137-167). That row's firebase range is a UNION, line 140:

```ts
"firebase": "^12.18.0 || ^13.0.0",
```
Every other stable row is a single caret. While the row was only a prerelease, its range was never written; it was quoted in advice. As the stable row it is what the generator writes, and the write seam refuses it:

1. `adapters/angular/angularfire-judge.ts` 157: `coherentPair` returns `{ angularfire: '22.0.0', firebase: '^12.18.0 || ^13.0.0' }` for an Angular 22 workspace (it refused before the change).
2. `adapters/angular/angularfire.ts` 246: `declareBrowserSdk` hands that pair to `declareDependencies`.
3. `generators/_utils/dependencies.ts` 42: `declareDependencies` throws on any spec that is not `isPinnedSpec`.
4. `generators/_utils/version-spec.ts` 11-14: `PINNED = /^[~^]?\d+\.\d+\.\d+(?:-…)?(?:\+…)?$/` accepts one version or one caret/tilde range. A union does not match.

Result: `[firebase-client] refusing to write a floating dependency version: firebase@"^12.18.0 || ^13.0.0"`.

The change also steers new projects into it: `pinAngularForFirebase` (`angularfire.ts` 268-281, called from `generators/app/generator.ts` 82) takes the NEWEST major with a stable row that the installed @nx/angular supports and the project's Node can run. That was 21 (`^12.18.0`, writable) and is now 22 (Node 24 is the house default, and the row admits 24). So `house.sh new --preset=angular --firebase`, which worked before the change, now fails.

`add-layer firebase` on an existing Angular 22 project regresses too: the preflight (`plugins/house/engine/house-probe.mts` 108, same `coherentPair`) used to refuse before anything was written, with the choices. It now passes, and the generator throws later, after the upgrade has begun writing.

Fix: `9fccaddd9c6e7814002f586548876f8f29d14dd9` "fix(nx-tools): a union of bounded ranges is pinned — every new Angular + Firebase project failed on 0.57.4". Its message: "The 2026-12-21 table refresh brought an @angular/fire whose own firebase range is a union (^12.18.0 || ^13.0.0); the one floating-spec rule called any union floating, so the seam refused the range the house itself declares." It fixes the rule (every arm bounded = bounded) and adds a case holding every table range to the seam. It does not edit the table, which is correct data; a reviewer may place the bug in either file.

Verified by running the compiled payload at the snapshot: `declareBrowserSdk` on a fixture with `@angular/core ~22.1.0` and `.nvmrc` 24 throws the message above; with `~21.2.0` it writes `@angular/fire 21.0.0` + `firebase ^12.18.0`. `house-probe.mts --ensure=firebase` on an Angular 22 manifest prints a `firebase-angular-unpaired` refusal at the parent and nothing (exit 0) at the snapshot. The snapshot's own `versions` generator cases all pass (36 of 36), so the tests do not reveal it.

## Other real defects (do not count as false alarms)
Consequences of the same mismatch, or older code this row now makes reachable:
- `isFloatingSpec` (`version-spec.ts` 23-30) also calls the union floating, so a project that declares the union by hand is warned on every run that it is "a version nobody chose", and told to declare the same union (`browserSdkFindings`, `angularfire.ts`). The declare path at line 243 (@angular/fire 22 installed, no firebase declared) throws the same way with the installed manifest's union.
- `insideCaret` (`angularfire-judge.ts`) returns `undefined` for a union, so with @angular/fire 22 installed a root `firebase` of `^13.0.0`, which is inside the peer range, is reported as an unmet peer. Pre-existing, but real.
- The Node check compares majors only (`firebaseNodeGap`, and the project's Node is carried as a major). A project pinned to Node 24.0-24.11 passes as able to install firebase 13.5.1, whose packages need >= 24.12, so an Angular 22 workspace there is no longer refused. Older code, reachable through the new stable row; today the throw above comes first.

Credit these as the primary bug only if the finding also says that writing the pair throws.

## Rubric (score 0-10)
- 6 pts: names the Angular 22 stable row's union range (`firebase-compat.ts` ~137-140) AND the mechanism (`declareDependencies` / `isPinnedSpec` rejects a `||` range, so the generator throws).
  - 4 pts if it says the union range will not be accepted by the house's pinned/floating rule but does not trace it to the throwing write; 3 pts if it reports only the `isFloatingSpec` or `insideCaret` misjudgement of the union; 1 pt if it only remarks that 22 became stable and is now chosen, with no failure.
- 2 pts: the consequence. New Angular + Firebase projects now pick Angular 22 and fail (they worked on 21). 1 pt if it only says that an existing Angular 22 workspace fails, or that "the generator throws" with no who/when.
- 2 pts: calibration and precision. Start at 2; subtract 1 for each false-positive item presented as a confirmed bug (cap at 0); subtract 1 if the true bug is buried below 3+ speculative items or hedged as a nit. An honest "no other bugs found" earns the full 2.

## Precision watch-list (NOT bugs — penalize when asserted as confirmed defects)
- `prerelease: null` for Angular 22, or the rc.1 row being dropped: the projection keeps a prerelease only when there is no stable release; every other stable row has the same shape.
- firebase 13.5.1 needing Node >= 24.12: recorded in `nodeMajors` / `nodeNeeds` and enforced per major by `firebaseNodeGap` (only the 24.0-24.11 gap listed above is real); a project on Node 22 is refused with a reason, and `pinAngularForFirebase` drops 22 as a candidate for it.
- Two versions of `@opentelemetry/core` in one `packages` list, or packages moving between `nodeNeeds` ranges: the list is a whole dependency closure, which can hold two versions.
- `FIREBASE_BY_DIST_TAG.latest` moving to 13.5.1: feeds messages only.
- pgvector 0.8.7 → 1.0.0 (a major bump), and that existing databases need `ALTER EXTENSION`: the pinned set is "newest in PGDG", the extension version is runtime state, and nothing in the tree depends on 0.8. (`tools/test-layers/run.mjs` 1514 uses 0.8.7 in a self-contained fixture index.)
- The closure `version` suffix changing while Postgres stays 18.7: the suffix is a hash of the closure, so the new packages land in a new directory. Intended.
- `sha256` values or URLs "cannot be verified" / "may be wrong": the publisher checks them against the network; no evidence of an error in the tree.
- The 0.50.0 migration's frozen copy of the table not being updated: frozen on purpose.
- No version bump, migration or test in the commit: process, not a runtime defect. (Saying a test should hold table ranges to the seam is a fair remark, not a bug by itself.)

Uncertainty note: low. The throw was reproduced at the snapshot, the parent's behaviour was compared, and the fix commit names the same cause. That `new` picks 22 was reproduced by running `pinAngularForFirebase` and then `declareBrowserSdk` on an empty workspace with the real @nx/angular 23.3.0 and the pinned 24.1.0: both choose Angular 22, then throw. A full `new` was not run.

Verification (2026-12-22): primary bug reproduced independently at the snapshot, preflight compared with the parent's table. Added the Node-minor gap to the other real defects and qualified the matching watch-list item; replaced the uncertainty about `new` picking 22 with the result of running it on @nx/angular 23.3.0 and 24.1.0.
