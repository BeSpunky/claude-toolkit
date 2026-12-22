# Sanity review — R1 (items 1, 2, 5)

Mode: fix. Scope: `git diff development...HEAD` minus `docs/features/**` (30 files). Base HEAD 5ce88fe7.

## Frame
R1 of Zanshin's house requests. Item 1: never-ships files (tests, tool configs, declared extras) judged by a hoisted
`NEVER_SHIPS = { files, mayUse, allow }` in eslint.config.mjs; rung 0.58.0/scope-never-ships-policy moves existing firewalls.
Item 2: `platform-firewall` generator as an `nx` floor workspace step. Item 5: `git worktree add --relative-paths` gated on
git >= 2.48; project-standing reports absolute registrations (detect only). Decisions not to undo: "Every project"; policy in
eslint.config.mjs; no `/testing` default; the 2.48 gate; no compat shims.

## Lenses (budget 6: 3 reviewers + up to 3 verifiers)
- R-A correctness + tests: item 1 (firewall/scopes/classify, rung, cases)
- R-B architecture + completeness + DX: whole diff, item 2 placement, warning noise, sweep
- R-C correctness + tests: item 5 (branch-and-release, project-standing)
Not run: security (no trust boundary beyond git output parsing, folded into R-C), UX (folded into R-B/R-C), scalability.

## Status
- [ ] reviewers dispatched
- [x] reviewers dispatched and returned (R-A 10 findings, R-B 10, R-C 10)
- [ ] verifiers: V-A (R-A 1,2,3,4,7), V-B (R-B 1,2,3,4,5,6,7), V-C (R-C 1,2,3,4,8)

## Raw findings (distilled)
R-A: 1 `onlyDependOnLibsWithTags: []` + mayUse changes meaning (stricter) [dec]; 2 rung writes live names via adoptNeverShips (not frozen);
3 stale stock comment/guidance left by rung; 4 readNeverShips silently [] on import/shorthand/spread; 5 classifier honours files
even when no block spreads them; 6 house block recognition too strict (name:) / silent on edited entry; 7 stub-only tests;
8 allowedExternalImports not widened [dec]; 9 historicalShapes not from git; 10 config read on every classify. Nits: migrations.json
trailing newline; scopeOf default arg. R1 cases among skipped: none.
R-B: 1 firewall inserts `import nx from '@nx/eslint-plugin'` into any eslint.config.mjs (agent retrofits, wrapper host) → lint can't load [dec];
2 non-mjs config → snippet warning every upgrade; 3 refused insert → attention every upgrade, no decline record [dec];
4 nx floor vs node/js seam [dec]; 5 = R-A 2; 6 rung uses logger.warn not reportToUpgrade; 7 standing reports every harness worktree
permanently, repair's repo-wide lockout unstated [dec]; 8 2.48 gate duplicated in upgrade.md prose; 9 standing.tsx:160 resume
`git worktree add --force` unflagged; 10 docs sweep (CLAUDE.md:60, new/SKILL.md:85,141, migrations.json layer, tips.txt).
R-C: 1 bare `repair --relative-paths` is a no-op from the side that can't see the recorded path; 2 test only covers the visible case;
3 dangling registrations reported as repairable; 4 lockout cost unstated; 5 mixed case false negative; 6 null version → "git 0.0";
7 gate boundary untested; 8 = R-B 9; 9 truncation/double count; 10 whereOf without realpath.
- [x] verifiers returned. Stand: A1 A2 A3 A4 A7 A6(edited-entry half; `name:` half refuted), B1 B2 B3 B4 B6, B10 (CLAUDE.md, layer, tips; new/SKILL.md refuted), C1 C2 C3 C4 C6 B7; C8 stands but predates the diff.
- [ ] fixes
- [x] fixes: 1d8d7e93 (item 1 + firewall guard), 72609a38 (item 5 + docs sweep)

## Outcomes
Fixed: A1 (empty tag list kept), A2/B5 (rung names frozen via NeverShipsShapes.names), A3 (stale comments rewritten),
A4 (imported/shorthand/spread policy refused; no-TypeScript refuses when NEVER_SHIPS present), A5 (note when files inert),
A6 (edited-entry house block named), A9 (historicalShapes reason honest), B1 (no firewall where @nx/eslint-plugin is
neither used nor declared — warned), B2 (silent when the other-named config carries a firewall), B6 (rung → reportToUpgrade),
B10 (CLAUDE.md, migrations.json layer nx + newline, tip), C1/C4 (notice names trees, side, lockout), C3 (gone-here not
listed), C6 (unreadable version), C8 (resume hint), C10 (realpath). Tests added for A1, A4, A6, A3, B1, B2, C1-moved, C3.
Needs decision: B1 declare-vs-skip, B3 decline record, B4 floor vs node/js seam, B7 permanent notice for harness trees,
A8 allowedExternalImports, A7 real-lint test, B2 residual (warning still every upgrade until acted on).
Rejected: A6 `name:` half (house never shipped a named block; reporting it is the intent); B10 new/SKILL.md (L140 states the floor).
Not fixed (low): A10 config read per classify, C5 mixed registration, C7 gate boundary table, C9 line truncation, B8 gate prose in upgrade.md, scopeOf default arg.
Verification after fixes: generators 489/0/35skip, migrations 493/0, layers 118/0, branches 55/55, standing ok, workflow TSX 71/71,
descriptions ok, script-modes ok; release-invariants fails only on owed plugin bumps. Owed again: house.sh upgrade --local . + dogfood-consumer.
