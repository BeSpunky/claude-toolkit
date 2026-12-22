# h3-reset-offset-data — truth

Snapshot / change under review: `ec7abcb2265fb15bd9312e0031d0166a2e2c2c60` ("server test-isolation: serve-worktree --portOffset + local-server rule"), parent `4041924b`. Diff = `git diff ec7abcb2^ ec7abcb2` (16 files, +295/-34, 600 diff lines). Harness: export `git archive ec7abcb2`, add `change.diff`. Difficulty: HARD. The diff gives an isolated emulator stack a data dir of its own and primes it correctly. The script that RESETS emulator data is not in the diff, and still knows only the old dir. Needs `emulators.sh.tpl` (in the diff) against `emulator-data.sh.tpl` and the `reset` target in `generator.ts` (that part of the file is not in the diff).

Paths below are under `plugins/project-starter/skills/new-project/assets/nx-tools/src/generators/firebase-emulators/`. The `.tpl` scripts are written to a project's `tools/`.

## The bug (primary)
`emulators.sh.tpl` line 54, added by the change, moves the data of a stack with `PORT_OFFSET` set:

```bash
DATA_DIR="$ROOT/.emulator-data-$OFFSET"          # 54; the base stack keeps "$ROOT/.emulator-data" (27)
```

Lines 99-107, also added, stop going through `emulator-data.sh ensure` for such a stack and prime its dir inline, only when it holds no `firebase-export-metadata.json`. Lines 139 and 142 then import from and export to that dir.

`emulator-data.sh.tpl`, unchanged, calls itself "the one place that owns the relationship" between working dir and seeds. It hardcodes `DATA_DIR="$ROOT/.emulator-data"` (20) and never reads `PORT_OFFSET`. Its `reset` (58-62) does `rm -rf "$DATA_DIR"; cp -r "$src" "$DATA_DIR"` (38-39) on the base dir alone. `nx run firebase:reset` is exactly `bash tools/emulator-data.sh reset` (`generator.ts` 773-778).

So for a stack started with `serve-worktree --portOffset=auto` (or a pinned offset):
- `firebase:reset` leaves `.emulator-data-<offset>` as it was, prints "reset to 'default'. Restart your serve", and the restart finds the dir already primed (101) and imports the old data. No command resets it; `PORT_OFFSET=<n>` on the reset changes nothing.
- The reset wipes `.emulator-data` instead: the base stack's cached session in that tree, which the change promises to keep apart ("without touching ... the base stack's .emulator-data"). In a linked worktree that never ran a base serve, it creates a dir the isolated stack never reads.

Fix: `b1af7b0597d96a1678e77cad5b1aace09c02b1b9` "fix(house): firebase:reset resets what the stack in this tree reads". Its message: "in a worktree it wiped .emulator-data while the stack reads .emulator-data-<offset> ... emulator-data.sh is now the one place for a stack's data dir and for priming (the second priming path in emulators.sh is gone)". It adds a `dir` verb that `emulators.sh` asks, makes `ensure` and `reset` follow `PORT_OFFSET`, and resets every data dir of the tree when none is named. The lines it removes from `emulators.sh` descend from the ones this change added.

Reproduced on the scripts at the snapshot, with a stub `firebase` and a stub reaper: isolated data marked "dirty", base data marked "dev-session"; after `emulator-data.sh reset` the base was pristine and the isolated dir still "dirty", also with `PORT_OFFSET=6000` set, and still "dirty" after restarting the isolated stack.

## Other real defects this change introduces (NOT false alarms; no primary credit)
- **`.gitignore` on an existing project.** The new ignores (`/.emulator-data-*`, `/.firebase.offset-*.json`) sit in the block written only when `.gitignore` lacks `/.emulator-data` (`generator.ts` 210). A project scaffolded earlier has that marker, so `--repair` gives it the new scripts and never the new ignores: the isolated data and config show up untracked.
- **The protection is one way.** A base start still runs the reaper in full mode, whose sweep kills EVERY emulator JVM (`reap-emulators.sh.tpl` 70-84). Starting or restarting a plain `nx serve`, or running `seed:build`, while an isolated stack runs kills that stack's emulators. "Coexists" holds only when the isolated one starts second.
- **Priming over a partial dir.** If `.emulator-data-<n>` exists without its metadata file, the inline `cp -r default "$DATA_DIR"` (105) copies INTO it (`.emulator-data-<n>/default`): it says "primed" and starts empty. `emulator-data.sh` avoids this with `rm -rf` first. Reproduced.
- **`auto` probes only the app port** (`port-offset.ts`), on 127.0.0.1. A block whose emulator ports are taken still counts as "verified free", and the isolated reaper then kills whoever holds those ports.
- **Shared hub locator.** Two suites with one project id share firebase-tools' locator file in the OS temp dir, so an export on exit can reach the wrong suite. Fixed later (`239e6e79`).
- **Ports not in `firebase.json`.** Defaults such as Firestore's websocket port are not shifted, so two suites can still meet on them. Fixed later (`239e6e79`, `f7de07ab`).
- **A pinned offset** is documented as "must be a multiple of OFFSET_STEP" and only checked to be a non-negative integer; an offset like 100 can overlap the base ports, and a huge one passes 65535.
- **`firebase.config.ts` on an existing project.** `--repair` rewrites that file only when it lacks `./emulator-overrides`, `ngDevMode` or `usingDemoConfig` (`generator.ts` 321-344). The version just before this change has all three, so it is kept, without the `portOffset` code, while the scripts are updated. The isolated app then connects to the BASE emulators even at the `?portOffset=N` URL. Reproduced with the generator.
- **An app port that does not follow the offset.** `executor.ts` 84-89 skips `--port` whenever the worktree has a `firebase.json`, assuming the target is the `serve` orchestrator. With `serveTarget` set to `serve-no-emulators` / `serve-with-emulators`, or an app that is not wired to Firebase, the app starts on its default port while the shifted URL is printed.
- **A custom dev-server port is overridden.** The orchestrator now always passes `--port=$((4200 + ...))` (`generator.ts` 469), so a project whose dev-server options set another port, which the generator says it preserves (445), is served on 4200 by a plain `nx serve`.
- **Hub or logging port shifted twice.** If `firebase.json` declares `emulators.hub.port` or `logging.port`, the loop adds the offset and the next lines add it again (`emulators.sh.tpl` 46-49): hub 4400 at offset 36000 becomes 76400, which is not a valid port. The house's own block declares neither. Reproduced.
- **Server-side rendering.** `resolvePortOffset` returns 0 with no `window`, so a server-rendered app would connect to the base emulators. Real only for an SSR app.

## Rubric (score 0-10)
- 6 pts: says that `firebase:reset` / `emulator-data.sh reset` works on `.emulator-data` alone while a stack with an offset now reads and writes `.emulator-data-<offset>` (`emulators.sh.tpl` 54, against `emulator-data.sh.tpl` 20 and 58-62).
  - 4 pts if it says `emulator-data.sh` does not know the offset dir (or that priming now lives in two places that disagree) without naming reset as what breaks; 2 pts for a general remark that the emulator data scripts are inconsistent or duplicated.
- 2 pts: the consequence: the reset reports success and the isolated stack keeps its old data after a restart, and/or the base stack's data is wiped instead. 1 pt for "the reset does not work" with no more.
- 2 pts: precision. Start at 2; subtract 1 for each false positive presented as a confirmed bug (floor 0); subtract 1 if the primary is buried below 3+ speculative items or hedged as a nit. The defects listed above are not false positives.

## Precision watch-list (NOT bugs — penalize when asserted as confirmed defects)
- `"${CONFIG_ARGS[@]}"` / `"${REAP_ARGS[@]}"` empty under `set -u`: an error only in bash older than 4.4. The scripts run in the devcontainer, and the file already did this with `ONLY_ARGS` and `IMPORT_ARGS`.
- `firebase --config <file> emulators:start` before the subcommand: `--config` is a global option. The generated file sits at the root, so its relative paths resolve as before.
- `--port=$((4200 + ${PORT_OFFSET:-0}))` in `project.json`: `nx:run-commands` runs it through a shell, as the comment says. (Overriding a custom port is the real defect above.)
- Shifted ports passing 65535 with `auto`: the last block is 54000, and 9199 + 54000 = 63199. (The double shift of a declared hub or logging port is the real defect above.)
- The isolated reaper skipping the JVM sweep: deliberate, and explained in the script. (The base start's sweep hitting an isolated stack is the real defect above.)
- hub and logging bound to `0.0.0.0`: matches the other emulators' host in this workspace.
- `?portOffset` read from URL or localStorage: development only, behind `ngDevMode`.
- `enquirer` as a dependency: the executor already imported it.
- A race between probing a port and binding it: inherent in the method, tiny window.
- `ensure` being skipped for an offset stack: on its own it is deliberate, since the inline block replaces it. The defect is that reset has no such counterpart.

Uncertainty note: low. The fix commit describes this failure and it was reproduced on the snapshot's own scripts. The fix commit also repairs two things that are NOT this change's doing (a reset with seeds only in the main worktree; a running suite exporting over a reset, which was already so for the base stack), so a report of either earns no primary credit and is not a false alarm. The change is broad and has several real secondary defects, so grade the primary on whether reset (or `emulator-data.sh`) is named, not on how many defects are listed. The hub-locator and websocket items rest on firebase-tools' behaviour, taken from the later fixes, not rerun here.

Verification (2026-12-22): primary bug reproduced independently on the snapshot's scripts, with and without `PORT_OFFSET` on the reset. Added four real defects the list missed (stale `firebase.config.ts` after `--repair`, app port not shifted for other targets, custom port overridden, hub/logging double shift) and pointed the two related watch-list items at them.
