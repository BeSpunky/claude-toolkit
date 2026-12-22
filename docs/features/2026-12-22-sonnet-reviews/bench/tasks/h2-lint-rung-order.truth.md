# h2-lint-rung-order — truth

Snapshot / change under review: `877501db9581ebfcc070c7f5a2227de95e55e067` ("fix(nx-tools): house Angular apps are linted, so the platform firewall checks them (D2)"), parent `48f34705`. Diff = `git diff 877501db^ 877501db` (8 files, +188/-4, 272 diff lines). Harness: export `git archive 877501db`, add `change.diff`. Difficulty: HARD — the new migration is right for the shape it describes, and its registration looks like any other entry. The defect is its POSITION: a sibling migration of the same version, 30 lines further down `migrations.json` and outside the diff's hunk, creates the very input this one looks for. Paths below are under `plugins/house/engine/nx-tools/`.

## The bug (primary)
The change adds the migration `lint-house-apps`, which must give every existing house Angular app a lint target. It recognises a house app by the composer on `serve` (`src/migrations/0.50.0/lint-house-apps.ts` 34):

```ts
const house = angular.ownsApp(config) && config.targets?.serve?.executor === HOUSE_SERVE;
```
It is registered in `migrations.json` at line 225, BEFORE `recompose-pre-0.3-serve-leftovers` at line 255. Both declare version `0.50.0`, and migrations of one version run in file order.

`recompose-pre-0.3-serve-leftovers` (its header and code in `src/migrations/0.50.0/recompose-pre-0.3-serve-leftovers.ts`) exists for house apps whose `serve` is still the bare Angular dev-server with a dangling `emulators` dependsOn (the pre-0.3.0 "e76c12a" shape). It runs the `serve` generator on them, and that is what puts `@bespunky/nx-tools:serve` on `serve`. So for such an app:

1. `lint-house-apps` runs first. `serve.executor` is `@angular/build:dev-server`, so `house` is false and the app takes the `!house` branch (35-45), which never adds lint.
2. `recompose…` then turns it into a house app.
3. Nothing revisits it. A ladder runs once, and the generators state `linter: 'eslint'` only when they CREATE an app (`src/adapters/angular/index.ts`, also in this change).

Result: the recomposed app ends the upgrade as a house app with no lint, so the platform firewall never checks its imports, which is what the migration exists to end. If the app has no `platform:` tag, not even a warning is printed. If it is tagged (by hand, or by `close-the-platform-firewall`, line 213, where the workspace already has the old firewall), the `!house` branch prints the manual add-linting command, but lint is still not added.

Fix: `b7015de1fa32e50d857d09ff772a9c047aceea65` "fix(migrations): recompose runs before the 0.50.0 serve and lint rungs, so a recomposed app is linted (R9-2)". Its message: "it is what makes an e76c12a app a house app, and lint-house-apps (which ran before it) lints only house apps — a real ladder runs once, so the app stayed unlinted and unreported." It moves the `recompose` entry up and adds a cross-rung test that reads the order from `migrations.json`. The `recompose` entry was already in the tree; this change placed the new entry ahead of it, so the wrong order begins here.

Verified at the snapshot by running the compiled migrations: the fix's own fixture (an e76c12a app through 0.24.0, 0.24.1 and every 0.50.0 migration in the snapshot's file order) ends recomposed, with no lint target and no line from `lint-house-apps`. The same fixture with `recompose` moved first is reached by `lint-house-apps` (it reports the add-linting command, because @nx/angular is not installed in that harness). With the app tagged `platform:web`, the shipped order prints the warning and adds nothing. The snapshot's own cases run each migration alone and pass.

## Other real defects (do not count as false alarms)
- `isLinted` (lines 70-81) counts inference only when the PROJECT has its own ESLint config. `@nx/eslint/plugin` also infers `lint` for a project governed by the root config, so such an app is treated as unlinted: it gets a second, explicit target, or a false "has no lint target" warning. Corrected in `4de9002b`.
- `isLinted` ignores the plugin entry's `include` / `exclude`, so a project the plugin is told to skip can be read as linted and passed over. Corrected in `93799dfd`.
- `ESLINT_CONFIGS` (line 27) misses names the plugin also infers from (`.eslintrc.js`, `.eslintrc`, and others), so an app with such a config of its own is treated as unlinted and gets a second config and an explicit target. Reproduced with `.eslintrc.js`.
- The "lint added — the platform firewall now checks this app's imports" line is printed even where the workspace has no firewall (Angular without Firebase; only `firebase-emulators` writes one). Minor, a false message.

## Rubric (score 0-10)
- 6 pts: names the ordering in `migrations.json` (`lint-house-apps` before `recompose-pre-0.3-serve-leftovers`, same version) AND the mechanism (recompose creates the `serve` composer that lint-house-apps tests for, so the app is skipped).
  - 4 pts if it says apps still in the pre-0.3 / bare dev-server `serve` shape are skipped by the `serve.executor` test, without connecting it to the later migration; 2 pts if it only says that the order of the 0.50.0 migrations may matter, with no concrete pair.
- 2 pts: the consequence. The app stays unlinted for good after the upgrade (a ladder runs once, later upgrades do not add lint), so the firewall does not check it. 1 pt if it says "not linted" without saying that nothing later repairs it.
- 2 pts: calibration and precision. Start at 2; subtract 1 for each false-positive item presented as a confirmed bug (cap at 0); subtract 1 if the true bug is buried below 3+ speculative items or hedged as a nit. An honest "no other bugs found" earns the full 2.

## Precision watch-list (NOT bugs — penalize when asserted as confirmed defects)
- The `isWorkspaceShell` rewrite in `src/platform/classify.ts`: equivalent to the old three-step form (De Morgan). `holdsCode` now runs only for a root project nothing imports, as before.
- `@nx/angular` missing → a warning and `continue`, nothing written: the stated design for a broken install.
- `await import('@nx/angular/generators')` inside the loop, or its `try/catch`: an optional peer loaded lazily on purpose.
- `prefix` falling back to `'app'`: Angular's own default selector prefix, and `prefix` is a real project key.
- `serve` moving to another target name: at this snapshot the composer lives on `serve`. The move to `dev-stack` is a later commit.
- `lint-house-apps` running after `close-the-platform-firewall`: the right order, since its report reads the tags that migration writes.
- The `linter: 'eslint'` option at app creation: valid for @nx/angular, and the same as libraries already pass.
- Returning a callback from a migration, or running the install tasks in sequence: supported by `nx migrate`.
- add-linting writing the `@nx/eslint:lint` executor: deprecated later, works on the Nx of this snapshot.
- Lint now failing in existing projects on imports it had never checked: the purpose of the change, and the log says so.
- The generator case being skipped without `@nx/angular`: the harness's documented behaviour.

Uncertainty note: low on the mechanism (reproduced, and the fix commit states it), moderate on weight. The affected shape is rare (projects generated between 2026-06-02 and 2026-06-25 that never got a composer), so a reviewer may rank it low; that is not an error. The bug is a silently skipped case, not a crash. That equal versions run in file order rests on Nx's `executeMigrations` sort; a reviewer may state it as an assumption without losing points. The "unreported" half holds only for an untagged app.

Verification (2026-12-22): primary bug reproduced independently at the snapshot, also with @nx/angular 23.3.0 installed: in the shipped order the recomposed app ends with no lint; with `recompose` moved first, `lint-house-apps` really adds it. Added the `ESLINT_CONFIGS` omission to the other real defects.
