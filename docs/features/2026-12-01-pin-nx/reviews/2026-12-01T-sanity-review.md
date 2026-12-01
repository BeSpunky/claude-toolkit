# Sanity review — pin-nx (fix mode)

Scope: `git diff 7b33ecb2...HEAD` on `feat/pin-nx` (e2ed6b04, 05e531bf, b636f1cc, 36ab0ff9, de1ae291 + DECISION.md).
Tree at start: clean.

## Frame

A house project's Nx floor (`house.sh new` via create-nx-workspace; `nx init` on the wrapper host and on an upgrade of a
repo with no nx.json) used to install whatever Nx was newest that day; that float let Nx 24's reshaped root ESLint config
ship projects with no platform firewall. The change pins it: `NX_VERSION = '24.1.0'` in nx-tools `_utils/versions.ts`,
projected into `engine/layers.sh` as `HOUSE_NX_VERSION` by `layers/cli.ts shellProjection`; house.sh lays every floor on
`npx --yes create-nx-workspace@<pin>` / `npx --yes nx@<pin> init`; `NX_CHANNEL=<tag|version>` overrides per run and still
reaches `nx add` as `@<channel>`. `tools/nx-pin/check.mjs` (weekly in upstream-tables.yml and in publish.sh) fails when the
pin is no longer served/undeprecated and only NOTICES a newer Nx. The Angular TS-solution tripwire builds on the pin.

Decisions (not findings): pin + notice (user rejected an ESLint-only tripwire); npx always for the create; no migration
owed; version bumps deliberately not done (release-invariants failing for them is expected); `npx nx@latest init` recovery
hint in NX_RUNTIME_BLOCK, the "create-nx-workspace installs Nx's newest TypeScript" comments, and NPM_CONFIG_PREFIX in
container-engine.sh are deliberately kept; generator-fixtures-with-peers stays on the repo's Nx.

Verification commands: `node tools/test-layers/run.mjs`; `bash tools/test-scaffold/run.sh`; `bash tools/check-runner-image/test.sh`;
`node tools/nx-pin/check.mjs`; `node tools/check-descriptions/check.mjs`; `node tools/check-script-modes/check.mjs`.
Owed after the review: the consumer dogfood (`tools/dogfood-consumer/run.mjs --only=new-…`), not run here.

## Lenses (budget 5 agents)

- R1 Correctness + Tests — house.sh rendering (quoting, render-time execution), NX_SPEC/NX_TAG paths, check.mjs logic, the render/fallback test assertions.
- R2 Architecture + DX — the pin's home and bash projection, anything still floating at runtime, messages/help/CLAUDE.md rows, check.mjs vs sibling checks.
- R3 Completeness — repo-wide sweep for every description or invocation of an unpinned Nx (docs, skills, README, house-doc templates, tests, workflows, dogfood-consumer).
- Verifiers: up to 2, for high/medium findings.
- Not run: scalability (no data path), visual (no UI), types (one const), security merged into R1 (NX_CHANNEL reaches rendered shell).

## Status

- [x] R1, R2, R3 dispatched together and returned.
- [x] V1 verifier returned: medium findings (tests deny-list, check.mjs untested, main guard, json() outside CouldNotTell, dogfood blind to the Nx, recipe gaps).
- [x] F1 (NX_USE_LOCAL) verified by the orchestrator against nx@24.1.0 and nx@23.1.0 sources; `NX_USE_LOCAL=true npx nx@24.0.4 init` observed writing 24.0.4 with no fetch.
- [x] Fixes applied; full verification run (see Verification).

## Findings (deduplicated; verdict / outcome filled as they settle)

| id | lens | anchor | sev | claim | verdict | outcome |
| --- | --- | --- | --- | --- | --- | --- |
| F1 | correctness (R1#1, R2#1) | house.sh NX_INIT_BLOCKs | high | `npx nx@<pin> init` re-execs nx@latest's init unless NX_USE_LOCAL=true; pinned today only by accident | stands (source + experiment) | fixed: `NX_USE_LOCAL=true` inline on both inits (house.sh), reason in the outer comment; render test asserts it; dogfood checks the laid Nx |
| F2 | tests (R1#2) | render.test.sh `_floats` | medium | deny-list misses nx@next, bare `nx init`, `@latest`, an empty pin, `nx add …@latest`; not hermetic to NX_CHANNEL | stands partly (V1: positives catch a replaced or empty pin; an added float, `nx add …@latest`, non-hermetic NX_CHANNEL slip through) | fixed: allow-list `_off_spec` over every create/init/nx add, TS-solution + wrapper-upgrade + NX_CHANNEL version cases, refusal case; run.sh unsets NX_CHANNEL; mutation-tested (3 mutants caught) |
| F3 | tests (R1#3, R3#10) | tools/nx-pin/check.mjs | medium-low | judge/pinnedNx untested offline; NX_VERSION not asserted exact | stands (V1: a caret pin passes every per-push test, the weekly throws) | fixed: test-layers check (exact pin, pinnedNx, layerPlugins, judge branches); judge returns a fault for a non-exact pin; mutation-tested |
| F4 | correctness (R1#4) | check.mjs main guard | medium-low | symlinked path → prints nothing, exit 0 (siblings share it) | stands (V1 reproduced) | fixed: realpath guard in nx-pin, supabase-cli, postgres-debs/image-codenames, mod-brand/project.mjs; shipped copies in other plugins reported |
| F5 | correctness (R1#5) | check.mjs `response.json()` | low-medium | body/parse failure exits 1 (a pin fault) instead of 2 | stands (V1 reproduced) | fixed: manifest() reads through the shared `retrying` (body inside the attempt, retried), JSON parse failure is CouldNotTell |
| F6 | security (R1#6) | house.sh NX_CHANNEL | low | unvalidated, spliced unquoted into the rendered program | stands | fixed: NX_CHANNEL refused unless a tag or exact version, at its definition |
| F7 | correctness (R1#7, R2#7) | check.mjs FLOOR_PACKAGES | low | @nx/workspace, @nx/devkit, @nx/angular also installed at the pin, unchecked | stands | fixed: FLOOR_PACKAGES adds @nx/workspace, @nx/devkit; layer Nx plugins derived from layers.sh |
| F8 | tests (R1#8) | docker-fallback.test.sh native fakes | low | npx and yarn fakes exit alike; "first command is npx" unasserted | stands | fixed: npx fake records argv and exits 7, yarn exits 9; asserts the first command is create-nx-workspace@<pin> |
| F9 | correctness (R1#9) | house.sh local_node_ok | low | node-host create now needs npx; gate does not check it | stands | fixed: local_node_ok requires npx |
| F10 | architecture (R2#2) | layers.sh vs container-engine.sh base_image_node_major | medium | second bash channel for a versions.ts pin | rejected: the layers.sh projection is a decision made with the user | — |
| F11 | DX (R2#3, R3#11) | check.mjs, versions.ts, CLAUDE.md, upstream-tables.yml | low-medium | "a payload release" — the pin reaches consumers through the bespunky-house plugin; fault message omits the NX_CHANNEL workaround | stands (wording); the publish.sh gate half rejected: every upstream check gates publish by the established pattern | fixed: recipe/notice/fault say bespunky-house + payload release; fault names the NX_CHANNEL workaround |
| F12 | simplification (R2#4) | house.sh NX_TAG on `nx add` | low | redundant tag | rejected: NX_CHANNEL reaching `nx add` is a decision made with the user | — |
| F13 | completeness (R2#5) | DECISION.md | low | decisions recorded only in code/brief (no migration, fixtures on repo Nx, kept items) | stands | fixed: DECISION.md items 4-5 + review section (additive) |
| F14 | completeness (R2#6, R3#6) | cli.ts header → layers.sh, CLAUDE.md test-layers row, house.sh:96 | low | describe layers.sh as projected from the registry only | stands | fixed: cli.ts header (layers.sh regenerated), house.sh registry comment, CLAUDE.md test-layers row |
| F15 | DX (R2#8, R3#8) | house.sh:1107 echo, --help | low | calls any NX_CHANNEL a beta toolchain; prints on runs that lay no floor; help shows no version | stands | fixed: echo reworded (no 'beta', says 'any floor this run lays'); --help prints the pin |
| F16 | completeness (R3#2, R2#9) | recipe (check.mjs, versions.ts, CLAUDE.md:63/:142, run.sh header) | medium | pin-move recipe omits the Angular TS-solution tripwire; dogfood never runs `--preset=ts` or the node-host `nx init` | stands partly (V1: the workflow already triggers on layers.sh) | fixed: tripwire named in the recipe (versions.ts, check.mjs, CLAUDE.md paragraph + row, run.sh header). Node-host `nx init` dogfood road: needs decision |
| F17 | completeness (R3#1) | tools/dogfood-consumer/run.mjs | medium | dogfood never checks which Nx it laid; inherits NX_CHANNEL | stands (V1) | fixed: dogfood reads the pin from layers.sh, records 'laid on the pinned Nx' on every new road, drops a caller's NX_CHANNEL and says so |
| F18 | completeness (R3#3) | README:539, commands/upgrade.md:349, SKILL.md:224 | low | retrofit/upgrade floor descriptions omit the pin | stands | fixed: README:539, commands/upgrade.md:349, SKILL.md:224 name the pin |
| F19 | completeness (R3#4) | plugins/house/tips.txt | low | no tip for the pin / NX_CHANNEL | rejected: NX_CHANNEL predates the change and the pin is not a user-invoked capability (R2 agrees) | — |
| F20 | completeness (R3#5) | dogfood-baseline-056/DECISION.md:89 | low | concluded package's follow-up still reads open | stands | needs decision: an additive pointer on a concluded record |
| F21 | completeness (R3#7) | tools/test-scaffold/README.md:32 | low | render.test.sh row omits the new guard | stands | fixed: render and docker-fallback rows |
| F22 | DX (R3#9) | test-angular-ts-solution/run.sh | low | override is NX_VERSION there, NX_CHANNEL in house.sh; NX_VERSION is also Nx's own env var | stands | needs decision: renaming the tripwire's override is a contract change |
| F23 | CI cost (R2#9, R1 note) | angular-ts-solution.yml paths | nit | tripwire now runs on every layers.sh change | rejected: no narrower path filter exists for a one-line pin; a 5-15 min run on main/development pushes is the accepted cost | — |
| F24 | reuse (R2#7) | check.mjs CouldNotTell / notice printing | low | own CouldNotTell while a shared one exists | stands (V1) | fixed: imports CouldNotTell and the retried read from tools/postgres-debs/downloads.mjs (now exported, with headers) |

| X1 | tests (V1 extra) | tools/test-scaffold/own-repository.test.sh:50 | medium | `nx(@latest)? init` no longer matches `nx@<pin> init`; the wrapper placement guard passed vacuously | stands | fixed: `nx(@[^[:space:]]+)? init`, and no nx line found is now a failure |

## Not covered

- Lenses not run: scalability, visual, types (one const); security merged into R1.
- The same symlink-blind main guard in shipped content of other plugins (voice hooks/mcp, workflow standing.mjs, the house
  payload's shared-browser runtime.mjs.tpl): each fix owes that plugin's release; reported, not touched.
- No dogfood-consumer or Angular TS-solution tripwire run (out of bounds / slow); both owed again.

## Verification (after the fixes)

- `node tools/test-layers/run.mjs` → ok: 118 passed (the new Nx pin check included; layers.sh regenerated with --write).
- `bash tools/test-scaffold/run.sh` → all scaffolder tests passed (30 files).
- `bash tools/check-runner-image/test.sh` → PASS.
- `node tools/nx-pin/check.mjs` → ok (create-nx-workspace, nx, @nx/workspace, @nx/devkit, @nx/angular at 24.1.0); same result through a symlinked path.
- `node tools/check-descriptions/check.mjs`, `node tools/check-script-modes/check.mjs`, `node tools/test-mod-brand/run.mjs` → ok.
- `node tools/check-release-invariants/check.mjs` → only the two expected missing bumps (bespunky-house, @bespunky/nx-tools).
- Mutation checks: `nx add …@latest`, an init without NX_USE_LOCAL, an extra `nx@next init` each turn the render block red; a judge without the deprecation/exactness branches turns test-layers red.
- Owed again: `node tools/dogfood-consumer/run.mjs` (now also checks the laid Nx) and `bash tools/test-angular-ts-solution/run.sh`; neither run here.
