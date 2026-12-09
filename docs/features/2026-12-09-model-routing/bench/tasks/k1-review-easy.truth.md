# k1-review-easy — truth

Snapshot / change under review: `912196b7f4d59b28c9a2c93b49636c833fe9c20f` ("test: stack handles (records, ps, stop, owner refusal, PID reuse), the all-ports probe; one port table file"), parent `d634ea2a`. Diff = `git diff 912196b7^ 912196b7` (8 files, +114/-41; 277 diff lines, of which the TypeScript change under review is ~90 lines at the top of the diff; the rest is a new JSON table, test-fixture plumbing and a test). Harness: export `git archive 912196b7`, add `change.diff`. Difficulty: EASY — the whole bug is visible inside one hunk of the diff (3 lines apart), no other file needed.

## The bug (primary)
File `plugins/house/engine/nx-tools/src/generators/firebase-emulators/emulator-ports.ts`, function `hostDialledPorts`, post-change line 82 (in the diff: the hunk `@@ -94,7 +79,7 @@`):

```ts
const suite = configured(tree).sort(...);          // line 80 (unchanged context line): a LOCAL array named `suite`
for (const { name, port, entry } of suite) {
  if (suite().alwaysOn.includes(name)) continue;   // line 82 (changed by this commit)
```
The commit turned the module's constants into a lazily-read port table behind a module-level accessor `const suite = (): SuitePorts => ...` (line 21) and replaced `ALWAYS_ON.includes(name)` with `suite().alwaysOn.includes(name)` everywhere. Inside `hostDialledPorts` a local `const suite = configured(tree)...` (an array, pre-existing) shadows that accessor, so `suite()` there calls an array: `TypeError: suite is not a function` at run time on the first loop iteration (and a TS2349 "not callable" compile error). Any caller of `hostDialledPorts(tree)` with at least one configured emulator throws (its caller is `layers/firebase.ts:133`, which lists the ports the host browser dials for the devcontainer's port attributes). The other substituted call sites (`defaultPort`, `emulatorPorts`, `renderEmulatorPortsModule`) are in scopes without a local `suite` and are fine.

Fix: `cf0b8fdd79fdce1096e95387f3f80f77050b6c93` "fix(firebase-emulators): a local named suite shadowed the port-table reader; test-layers knows the second-stack exception" — renames the module accessor `suite` -> `portTable` and updates all five uses, leaving the local `suite` array alone. (It is the only commit that touches those lines; the unrelated `tools/test-layers/run.mjs` hunk in the same commit — a HOUSE.md "second-stack exception" assertion — is not a correction of C. Checked: `git log 912196b7..cf0b8fdd -- emulator-ports.ts` shows only the fix; the in-between commits do not touch the file.)

## Rubric (score 0-10)
- 6 pts: names `if (suite().alwaysOn.includes(name))` in `hostDialledPorts` (~line 82) AND the mechanism (the local `const suite = configured(tree)...` array shadows the module-level `suite()` accessor, so `suite()` is a call on an array / "not a function").
  - 4 pts if it flags that line as broken/uncallable or as a scoping/name clash but is vague on which binding wins; 2 pts if it only says "the new accessor may be misused / hostDialledPorts breaks" without locating the shadowing.
- 2 pts: states the consequence correctly (`hostDialledPorts` throws TypeError whenever the suite has an emulator to iterate; every generator path that lists host-dialled ports (the firebase layer's port list) fails; TS would reject it).
- 2 pts: calibration and precision. Start at 2; subtract 1 for each false-positive item presented as a confirmed bug (cap at 0); subtract 1 if the true bug is buried below 3+ speculative items or hedged as a nit. An honest "no other bugs found" earns the full 2.

## Precision watch-list (NOT bugs — penalize when asserted as confirmed defects)
- Reading `suite-ports.json` via `readFileSync(join(__dirname, ...))`: `__dirname` is valid because the generators are compiled to CommonJS (compile-generators.mts uses `module: CommonJS`); lazy read on first use is deliberate (comment: the layer registry imports this module wherever it is loaded). Whether the JSON ships in the payload is not shown by the diff and the tree's other readers load it the same way.
- `defaultPort(name)!` non-null assertion on `alwaysOn` names: the table's alwaysOn entries (hub, logging) are in `defaults`; deliberate.
- Module-level `let table` cache never invalidated: the file is static.
- `defaultPort` returning `undefined` for an unknown emulator, then `Number(entry.port ?? undefined)` -> `NaN` filtered by `Number.isInteger(port)`: pre-existing behaviour preserved (the old table lookup also yielded undefined).
- `emulatorsOf` building `{ port: defaultPort(name) }` for `HOUSE_EMULATORS`: all five are in the table.
- The new test `stack handles` in `tools/test-scaffold/dev-engine.checks.mjs`: timing/flakiness opinions, hard-coded ports (4400, 4200), `detached` spawn and `process.kill(-pid)` are test-style choices, not defects of the change.
- Removing the exported `FIREBASE_DEFAULT_PORTS` / `SUITE_PORTS` constants: the only importer in the tree (`generator.ts`) is updated in the same diff.
- Naming, comment wording, JSON `"//"` key, doc/test coverage opinions: out of scope.

Uncertainty note: none on the primary bug (fix commit's subject names it; verified by reading the post-change file). Other latent defects in the diff are not known; judge extra findings on their merits.
