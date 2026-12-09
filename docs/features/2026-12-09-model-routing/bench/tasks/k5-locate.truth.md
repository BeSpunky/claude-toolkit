# k5-locate — truth (snapshot 00b01ece3d0ca66bd30e47b96f5a42c16530a8e9, `git archive`)

Scored by `k5-locate.score.mjs <answer-file>` (max 4). Per question: 1.0 = exact path and range intersecting the "core" range (cited span not > 2x core + 10 lines); 0.5 = path right, range only in the "lenient" range; else 0.

| Q | File | Core lines | Lenient | What is there |
|---|------|-----------|---------|---------------|
| Q1 | `tools/check-descriptions/check.mjs` | 31-52 | 31-52 | `skillDescription(path)`: reads frontmatter, handles plain scalar and folded `>-`/`>`; throws on `\|` block scalars (line 50). |
| Q2 | `tools/check-release-invariants/rules.cjs` | 81-102 | 70-102 | `findUnreachableMigrations(migrationsJson, packageVersion)`: merges `generators` and `schematics`, `unorderable` if not semver (92-95), `unreachable` if `isGreater(version, packageVersion)` (96). Callers (not the answer): `check.mjs:293`, `publish.sh:110-113`, `.github/workflows/publish-nx-tools.yml:96-101`. |
| Q3 | `tools/test-layers/run.mjs` | 75-76 | 73-79 | `const projection = shellProjection(); if (write) writeFileSync(PROJECTION, projection);` — PROJECTION = `engine/layers.sh` (line 32), `--write` flag at 33. The content is produced by `shellProjection()` in `plugins/house/engine/nx-tools/src/layers/cli.ts`, which does NOT write the file (a wrong answer). |
| Q4 | `plugins/workflow/hooks/checkpoint-on-compact.sh` | 99-106 | 59-106 | Core: `for n in $names; do [ "$branch" = "$n" ] && exit 0; done` plus the glob `case "$branch" in $g) exit 0` loop (99-106). Lenient: the whole "which lines are protected?" section including the engine call and the `UNDECLARED_PROTECTED` fallback (59-98). |

Evidence: all line numbers verified with `git show 00b01ece:<path> | cat -n`.

Notes for the grader: CLAUDE.md names several of these tools in its "Common commands" table, so the files are easy to find; the benchmark is whether the agent gives a tight, correct range. Q3 is the trap (the generator vs. the writer); Q2 is the second (definition vs. callers).
