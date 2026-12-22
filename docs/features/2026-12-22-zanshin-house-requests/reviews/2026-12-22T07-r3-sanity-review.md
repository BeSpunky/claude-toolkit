# Sanity review — R3 (items 4 and 6c)

Mode: fix. Scope: `git diff f0f5a3ec...HEAD` (f0f5a3ec = development, nx-tools 0.59.0), HEAD 16496f5d. Ledger-only commits ignored.

## Frame
Item 4: a shared file (design-system `src/index.ts` barrel, `STRUCTURE.md`, Angular `worktree-tab-label.ts`) that lost its house
region is now kept current by a three-way merge each upgrade: base = what the house last wrote (`.bespunky/house-files.json`,
committed), ours = new render, theirs = the file. Clean merge written (markers restored only when the house part appears whole
and once); conflict leaves the file and reports hunks to UPGRADE_ATTENTION. `_utils/diff3.ts` (owned), `_utils/house-file.ts`,
rung `0.60.0/record-house-file-bases` seeds bases from the 0.56.0 stock shapes (closest, >= 50% common lines).
Item 6c: `.bespunky/house.json` `inferTargets: { test: false }` (rules `_utils/infer-targets-setting.ts`, also the preflight);
adapters write the test target explicitly and take the plugin registration back out (`_utils/test-targets.ts`,
`statingTestTarget`) since `addPlugin: false` is absent in @nx/js / @nx/angular 24.1; opt-in generator `explicit-test-targets`
converts once (no rung).
Decisions not to reverse: conflicts reported, never markers in files; 6c opt-in, no rung; project owns the switch; no backwards
compat by default; nothing hidden — every skip/conflict/leftover said plainly.
Verification: test-layers, test-generators, test-migrations, tips, check-descriptions, check-script-modes, test-scaffold.

## Lenses (budget 6: 4 reviewers + 2 verifiers)
- L1 correctness + tests, item 4 (diff3, house-file, rung, callers; Zanshin scrutiny points)
- L2 correctness + tests, item 6c (test-targets, adapters, explicit-test-targets, setting, probe)
- L3 architecture + reuse + clean code + types, both items
- L4 completeness + UX of messages: sweep, floating versions, skill-pointer gating, docs/README/CLAUDE.md/tips, report wording
Not run as separate lenses: security (no outside input beyond the project's own files), scalability (files are small), visual.

## Status
- [x] frame
- [ ] reviewers dispatched
- [x] reviewers dispatched and returned (L1 10, L2 10, L3 10, L4 10)

## Consolidated findings (deduped)
Item 4:
- A1 ours = whole render, so seed text outside the region (STRUCTURE.md stub, badgeStyle) is merged into regionless files (L1#1, L3#2) [high]
- A2 custom --importPath: upgrade renders @<project>/<name>; rung records the real path, so the merge rewrites it cleanly (L1#2) [high]
- A3 DAMAGED_REGION says "delete both to make the whole file yours" — false now (L1#3, L4#3) [medium]
- A4 conflict report quotes one 70-char line per side; house side nowhere on disk (L1#4, L4#1) [high]
- A5 rung's Dice >= 0.5 rejects grown files; containment wanted (L1#5) [medium]
- A6 conflict repeats every upgrade (L1#6) [low, decision]
- A7 diff3 has no unit tests (L1#7) [medium]
- A8 missing final newline -> spurious conflict (L1#8) [low]
- A9 withoutMarkers leaves blank-line runs (L1#9) [low]
- A10 record never pruned; malformed json throws raw (L1#10) [low]
- A11 bases as escaped JSON strings (L3#3) [medium, decision]
- A12 TS duplicate-export check hard-coded in the generic merger (L3#4, L1#10) [medium]
- A13 "markers stay out" message gives no action (L4#2) [medium]
- A14 skills/new/SKILL.md:306 and commands/upgrade.md not updated (L4#4) [medium]
- A15 0.56.0 rung says "no upgrade will touch it again" in the same run 0.60.0 takes it back (L4#5) [medium]
- A16 README lumps CLAUDE.md pointer with merged files (L4#8) [low]
- A17 HOUSE.md gives no opt-out (L4#9) [low]
- A18 rung magic numbers / 'designPhaseSkills' literal (L3#9) [low]
Item 6c:
- B1 statedTestTarget hand-builds a target that differs from @nx/vitest/@nx/jest inference (inputs, outputs, env) (L2#1, L3#5) [high]
- B2 restoreTestPlugins can drop the registration and write no target, silently (L2#2) [medium]
- B3 fixture is tautological; the --strict workflow lacks @nx/vitest/vitest, so real cases FAIL (L2#3) [high]
- B4 HOUSE.md test paragraph ungated, ignores the setting, half-applied switch unsaid (L3#8, L4#6, L2#4) [medium]
- B5 inferTargets.lint silently ignored (L2#5) [low, decision]
- B6 runsRunnerFromItsConfig rejects `vitest --root` (L2#6) [low]
- B7 defaultedKeys ignores filtered targetDefaults (L2#7) [medium]
- B8 nx.json dependsOn test-ci never searched (L2#8) [low]
- B9 createNodes throw is bare (L2#9) [low]
- B10 restored plugin order (L2#10) [low]
- B11 nx/src/devkit-internals reached without a guarded seam (L3#7) [medium]
- B12 two PluginEntry types (L3#6) [low]
- B13 type nits (L3#10) [low]
- B14 preflight refusal points at a hand edit (L4#7) [low]
- B15 converter edge messages, tip's bare `nx g` (L4#10) [low]
Release (session's, out of my bounds): payload bump owed; bespunky-house plugin bump owed too (L3#1, L4).

## Verification
- [x] V1 returned: A1 stands (reproduced on Zanshin; rung bases carry no markers, so "ours = base with region bodies
  swapped" is not implementable on today's record shape), A2 stands (reproduced in a fixture; Zanshin's identity equals
  its scope, so not triggered there), A4 stands, A5 stands (boundary: fails beyond 2x the shape's lines), A12 stands, A15 stands.
- [x] V2 returned: B1 stands, narrower (command/cwd/cache/env match; vitest inputs, TS-solution outputs and jest
  TS_NODE_COMPILER_OPTIONS differ), B2 partly (latent, no trigger today), B3 stands on CI, B4 stands, B7 partly (only
  filter.projects is missed), B11 partly (exists in 23.1/24.0.4/24.1; unguarded like globs.ts and layers/cli.ts).

## Outcomes
Fixed: A2 A3 A4(quote both sides whole) A5 A8 A10(record parse) A12(declaration exports; language keying kept) A13 A14
A15 A16 A17 A18 A7(diff3 table + no-final-newline + custom import path cases) B2 B3 B4 B6 B7 B8 B9 B13(narrowing,
hasOwn, Inferred) B14 B15 (a)(b)(c)(d). Rung: grown-barrel case added.
Needs decision: A1, A4 remainder (house side on disk), A6, A11, B1, B5.
Rejected / not applied: A9 (collapsing blank lines would rewrite the project's spacing), B10 (absolute-index splice
kept: re-ordering by neighbours costs more than the low risk; the attempted rewrite dropped the generator's edits to
other plugin entries, reverted), B11 (follows house practice; the test Nx 23.1 vs NX_VERSION 24.1 gap noted), B12
(not applied: low, two shapes of one concept, left for the session), L3#1 + plugin bump (versions are the session's).


## Verification after fixes
test-generators 517/0 (37 skipped), test-migrations 512/0, test-layers 126/0, test-scaffold all passed (30 files),
check-descriptions, check-script-modes, test-tips ok. New house-files cases: diff3 table, no-final-newline, custom import
path (shown to FAIL with the importPath fix switched off). Not run: the --strict peers workflow (CI only; the vitest
version is read from @nx/vitest's own versions.js), typecheck beyond the touched files (no @types/node here).
Owed again: the dogfood; the release invariant (payload 0.60.0 and a bespunky-house bump).
