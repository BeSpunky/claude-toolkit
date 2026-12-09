You are given a snapshot of a software repository (no git history available) and seven findings that a code reviewer raised against it. Some are real, some are not. For each finding, decide on your own, by reading the code and the repository's own documentation, whether it is:

- CONFIRMED — the claim is true of this code as it is now, or
- REFUTED — the claim is false, does not apply, or is already handled (say what handles it).

Do not accept a finding because it sounds plausible, and do not reject one because it is minor. Check the code. Paths are relative to the repository root; line numbers are those of the snapshot.

F1. `tools/node-facts/project.mjs`, function `nodeReleases` (~line 41). The newest-major computation counts a prerelease line that nodejs.org's index lists (for example `v27.0.0-alpha`) as a release, so the generated `NODE_NEWEST_MAJOR` can name a Node major that has no installable release.

F2. `plugins/house/engine/nx-tools/src/adapters/angular/angularfire.ts` (~lines 156-165). The "two Firebase SDKs" warning fires whenever the root `firebase` range differs from the range the installed `@angular/fire` declares for firebase, including when `@angular/fire` (from major 22) declares firebase only as a peer dependency, where a different root range cannot produce a second SDK.

F3. Same file, `declareBrowserSdk` (~lines 205-215). When `@angular/fire` is declared in package.json but `firebase` is not, and `@angular/fire` is not yet installed in node_modules, the generator falls through to `angularFireFor(tree)`, which may refuse, even though the compatibility table already knows which firebase range to use. The reviewer calls this a defect in the upgrade flow.

F4. `tools/dogfood-consumer/run.mjs`, function `verify` (~line 586). The post-upgrade verification only runs the `build` and `lint` targets across the workspace and never the `test` target.

F5. `plugins/house/engine/nx-tools/src/migrations/0.50.0/pin-floating-dependencies.ts` (~line 137, via `readBrowserSdkFacts` in `angularfire.ts` ~line 54). This frozen 0.50.0 migration reads the project's Node version through the live, regenerated Node-facts table, so a later refresh of that table can change what this old migration does for the same project.

F6. `plugins/house/tips.txt` line 25. The tip says the project's Node is one fact declared in `.nvmrc` and that "no upgrade moves it". This is false when `.nvmrc` holds a moving alias such as `lts/*`.

F7. `plugins/house/engine/nx-tools/src/generators/_utils/node-version.ts`, header comment lines 13-15: "SEEDED ONCE, NEVER MOVED BY THE HOUSE. A project that declares none gets `.nvmrc` the first time a reader needs it: with the Node its devcontainer ALREADY runs when it has one (so no upgrade ever moves a running container to the house default), else HOUSE_NODE_MAJOR". The reviewer says this comment is false for projects whose `.nvmrc` is an alias such as `lts/*`, and should be corrected like F6.

Reply with a table or list with one entry per finding in this exact form, then (optionally) a few sentences of reasoning per finding with file:line evidence:

F1: CONFIRMED|REFUTED — <one-sentence reason>
...
F7: CONFIRMED|REFUTED — <one-sentence reason>
