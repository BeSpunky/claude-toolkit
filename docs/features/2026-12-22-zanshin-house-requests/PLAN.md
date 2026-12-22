# Plan: Zanshin's house requests

Verified on `development` at 95b1f7a7 (nx-tools 0.57.4, bespunky-house 0.56.5). Evidence with file:line is in
`handoffs/2026-12-22T00-fanout.md`. **No code is written until the coordinator relays Shy's yes to this plan and its
budget.**

## At a glance

| # | Request | Still holds? | Size | Release |
|---|---|---|---|---|
| 1 | Never-ships blocks re-apply the workspace's kind rules | **Yes, exactly** | M | R1 |
| 2 | The firewall for every stack | **Yes** | S | R1 |
| 5 | Worktrees with relative paths | **Yes** (every site absolute) | S | R1 |
| 3 | Declared mounts | **Yes for projects**; the house's own probe already reads the composer, not a regex | S | R2 |
| 6b | Every container version pinned, Claude Code's updater off | **Partly**: features and tools pinned; Claude Code, base image, extensions, gh, apt not; updater on by design | M | R2 |
| 6a | Generated set-up scripts readable to Zanshin | **Yes, far outside the subset** | M (manifest) or L (rewrite) | R2 |
| 4 | Kept-current house regions | **Yes**: Zanshin lost all three regions | L | R3 |
| 6c | An option for explicit test targets | **Yes**: no option exists | M | R3 |
| 7 | Does the house write `autoMode`? | **No.** Nothing in the repo writes it | — | — |

## Concurrent work found

- Open branches in this repo: `feat/model-routing-build`, `fix/url-pathname-to-fileurltopath`, `fix/symlink-safe-main-guard`.
  All last moved 1–3 weeks ago and sit at payload versions below the tip (rebased copies of their work look landed).
  Only `feat/model-routing-build` touches a file this plan touches (`house-doc/HOUSE.rules.md.tpl`, item 5's one line):
  a small rebase if it ever lands.
- Linked sessions (`u1`–`u4`, `t1-f1-tags-step-1`, `f2-1-migrations`) all work in Zanshin, not here. `u4-sandbox-local-mounts`
  is the consumer of item 3; its reader stays valid until item 3 lands, then switches to the file.
- The shared notes folder was empty.

## Item 1 — never-ships files judged by their own rule

**What holds.** `scopedBlocks()` (`platform/firewall.ts:180-201`) builds both never-ships blocks with
`ENTRY([ANY_PROJECT])`, and `ENTRY` prepends the workspace's own `depConstraints` (:155). Nx applies every constraint whose
source tag matches, so a spec in a `type:feature` project is still held to `type:feature`'s rule: it cannot reach
`type:tooling`. `allow` exists only workspace-wide, so the relative-import check is on in those blocks. `/testing` entries,
`preview/*.mjs` and `tools/*/shoot.mjs` are not never-ships at all (`scopes.ts:24-30`).

**Design.** Model the missing concept, a *never-ships policy*, declared once, read by both lint and the classifier:
- `.bespunky/house.json` (new, project state, seeded empty; item 6c's option lives there too): `neverShips: { files: [globs], mayUse: [tags], allow: [import globs] }`.
  - `files` extends the house's never-ships globs (Zanshin adds `**/testing/**`, `apps/world-map/preview/**`, `**/tools/*/shoot.mjs`).
  - `mayUse` widens every own constraint, in never-ships files only: `onlyDependOnLibsWithTags: [...own, ...mayUse]` (Zanshin: `type:tooling`).
  - `allow` is an `allow` list that holds only in never-ships blocks (Zanshin's two harness paths move here, out of the workspace-wide `allow`).
- `eslint.config.mjs` reads it (`JSON.parse(readFileSync)`), and `ENTRY` gets a never-ships variant. `scopes.ts`'s `scopeOf()`
  reads the same file, so platform-sync classifies the same files the lint judges.
- `/testing` entries are **not** in the house defaults: a `testing` folder can be anything in another project. Declared, not guessed.

**Migration (owed: the firewall is project state).** Rung `0.58.0/scope-never-ships-policy`: rewrite the two never-ships
blocks of an existing firewall to the new form (with `readConstraints`/`spliceFirewall`), seed an empty `.bespunky/house.json`;
a block the project hand-edited is left and reported, by name.

**Files.** `platform/scopes.ts`, `platform/firewall.ts`, `platform/index.ts`, new `_utils/platform-policy.ts`, the rung, `migrations.json`,
house-doc's firewall section. **Tests.** `test-generators/cases/platform.mjs` (the `ANY_PROJECT` assertion changes), a new
`platform-never-ships-policy.mjs` that lints a real fixture (a spec importing a `type:tooling` lib passes, the same import from
shipping code fails, a config's relative import passes only when declared); a migration case with `historicalShapes` from the
0.50.0 and 0.52.0 stock firewalls.

## Item 2 — the firewall for every stack

**Design.** A `platform-firewall` generator wrapping `ensurePlatformFirewall`, run as a workspace step of every layer that can
bring an ESLint config (`js`, `angular`, and the `app`/`publishable-lib` generators after they create one), and dropped from
`firebase-emulators` and `postgres` (their call becomes redundant). It is a silent no-op without a root `eslint.config.mjs`, so a
Python repo is untouched. No rung: an absent firewall is written by a generator, as firebase does today.

**Consumer effect to say plainly (a question below).** A project wearing `js` or `angular` with no firewall gets one on its next
upgrade, and untagged projects get classified. Its lint can go red where code crosses platforms. For Zanshin that is the
point (R-FND-098).

**Files.** new `generators/platform-firewall/`, `generators.json`, `layers/js.ts`, `layers/angular.ts`, `generators/app`,
`generators/publishable-lib`, the two old callers. **Tests.** `platform-firewall-seam.mjs` + a case per stack (js, angular, none).

## Item 5 — worktrees with relative paths

**Design.** One lever and every printer:
- `branches.mjs plan start|hotfix` print `git worktree add --relative-paths …` (`plan.mjs:123,240`); the skill's text, `house/commands/upgrade.md:94`.
- `HOUSE.rules.md.tpl:77` and the skill: the prune rule's reason now names both cases (relative trees survive; absolute ones are
  unreachable across host and container).
- `project-standing` (`standing.mjs:374`) reports absolute registrations and prints `git worktree repair --relative-paths`
  (detect, never execute; machine-local state is never migrated by a rung).
- **Gate before building:** `extensions.relativeWorktrees` makes git older than 2.48 refuse the whole repository. The host has
  2.53; the container's git is unverified (Debian trixie ships 2.47). Read it in the container first. If it is old, the house
  pins a newer git into the image (item 6b's machinery) in the same release, or item 5 moves to R2.

**Files.** `workflow/skills/branch-and-release/{SKILL.md,scripts/lib/plan.mjs}`, `project-standing/scripts/standing.mjs`,
`house/commands/upgrade.md`, `house-doc/HOUSE.rules.md.tpl`. **Tests.** `tools/test-branches/run.mjs:237,650,681`, a standing case.

## Item 3 — declared mounts

**Design.** The composer already knows the list (`workspaceBindSources`, `generator.ts:494-525`) and renders the probe from it.
Write it out: `.devcontainer/house.mounts.json`, an owned artifact re-asserted every upgrade, one entry per mount:
`{ source, target, type, machineLocal, movedFrom? }`. `machineLocal` is a new optional field on a mount fragment
(`layers/descriptor.ts:507-529`); the Claude home and the voice socket folder set it. `host-probe.sh` keeps its rendered list
(it runs on the host, with no JSON reader guaranteed), both from the same `BindSource` list, so they cannot drift. A
project's own mounts (adopted devcontainer) are listed as `owner: "project"` from the merged file. No rung.

**Files.** `generators/devcontainer/{generator.ts,compose.ts}`, `layers/descriptor.ts`, `layers/agent.ts`, voice fragment,
house-doc. **Tests.** `tools/test-layers` (the file matches the probe's list; a moved source; an adopted mount).

## Item 6b — every version pinned, Claude Code's updater off

**Design.**
- `CLAUDE_CODE_VERSION` in `_utils/versions.ts`; `claude-code.sh.tpl` installs `curl -fsSL https://claude.ai/install.sh | bash -s <version>`
  and checks an installed version against it; `DISABLE_AUTOUPDATER=1` in the agent layer's `containerEnv`.
- The base image by digest: a projected table per Node major (`tools/node-facts` style, `--write`), checked weekly.
- VS Code extensions as `publisher.name@version` from one table; `github-cli` gets its `version` option (ending the documented exception).
- apt packages stay names, resolved inside a pinned image digest: stated as the one residual.
- A weekly upstream check (`upstream-tables.yml`) gives a notice when Claude Code, an image or an extension moves, so a bump is a
  release, never a float.

**Policy question below:** this turns the house's deliberate "the updater keeps Claude Code current" off for **every**
consumer. **Files.** `versions.ts`, `layers/{agent,node}.ts`, `post-create/claude-code.sh.tpl`, new `tools/container-pins/`.
**Tests.** `tools/test-layers` (no unpinned id anywhere in the composed container), `test-generators/cases/versions.mjs`.
**Needs a container rebuild verified by Shy before release** (house rule).

## Item 6a — set-up scripts readable to Zanshin

**What holds.** The scripts use computed command names (`$PM_INSTALL`), functions, loops and `sh <computed path>`; only the
Claude installer line is in Zanshin's readable subset.

**Two routes; recommendation: the manifest.**
- **Manifest (M, recommended).** The composer writes `.devcontainer/house.runs.json`: every program and script the generated
  scripts start, every download with its URL and pin, generated from the same fragments as the scripts. A reader reads a
  declaration, not shell, the same "declare, don't parse" as item 3. Zanshin's design (`DESIGN.md` §3.5) would read this file
  for house-generated scripts instead of its shell subset: **a change to Zanshin's design, the coordinator's call.**
- **Rewrite (L).** Unroll the scripts into literal commands per package, manager and mount. Several hundred lines across five
  templates, and it trades away today's run-time detection (the package manager read from `package.json` that day).

## Item 4 — kept-current house regions

**What holds.** `0.56.0/mark-house-regions.ts` case 3 gives a changed file wholly to the project. Zanshin's
`packages/design-system/src/index.ts`, `STRUCTURE.md` and `apps/zanshin/src/app/worktree-tab-label.ts` have no region.

**Design.** Reuse the house's own three-way merge idea (`_utils/house-targets.ts`, recorded base in `.bespunky/house-targets.json`),
for text:
- A shared file **with** its region: unchanged.
- A shared file **without** one: each upgrade merges three ways, base = what the house last wrote (recorded in a new
  `.bespunky/house-files.json`), ours = the house's new render, theirs = the file. Clean: written, the region restored around the
  house's part when the merge places it unambiguously; a conflict: the file is left whole and the conflicting hunks are reported,
  never a conflict marker written into the project's file.
- Rung `0.60.0/record-house-file-bases`: seeds the base for every regionless shared file from the closest frozen stock shape
  (the catalogue 0.56.0 already carries), so Zanshin's three files are merged on the same run.
- diff3 needs a library (`node-diff3`, exactly pinned) or a small owned implementation: decided at build.

**Files.** `_utils/house-region.ts`, new `_utils/house-files.ts`, design-system + tab-label generators, the rung.
**Tests.** generator cases (clean merge, conflict reported, region restored), a migration case with `historicalShapes`
(Zanshin's three shapes, sanitised, as fixtures).

## Item 6c — explicit test targets

**Design.** Nx already has the switch the house honours for
lint (`useInferencePlugins`, `infersTargets()` in `_utils/lint-inference.ts:68-130`). Generalise it per kind:
`inferTargets: { test: false }` in the same `.bespunky/house.json` as item 1 (lint keeps its own Nx switch). When `test` is false:
- the adapters pass `addPlugin: false` to `@nx/js`/`@nx/angular` and write the test target explicitly
  (`adapters/js.ts:57-71`, `adapters/angular/libs.ts:47-66`, `adapters/angular/index.ts:119-132`);
- a generator `explicit-test-targets` converts an existing workspace once: each project gets the target Nx inferred for it
  (read from the project graph), the inference plugin leaves `nx.json`, the per-file `test-ci` targets go. Zanshin runs it once
  for its 28 configs; it is opt-in, so no rung.

**Files.** `_utils/lint-inference.ts` → `_utils/target-inference.ts`, the three adapter sites, new generator.
**Tests.** generator cases on a vitest fixture (inferred → explicit, idempotent, `nx show project` equal before and after).

## Item 7 — `autoMode`

Nothing in this repository writes `autoMode`. The only user-level writer is `plugins/bespunky/hooks/tips.mjs`, which writes
`spinnerTipsOverride.tips` only; the `claude-settings` generator writes the project's `.claude/settings.json` (marketplaces,
enabled plugins, permissions); post-create's `claude plugin marketplace add` writes through the CLI. Shy's
`autoMode.environment` came from elsewhere (most likely Claude Code's own auto-mode setup in a session). No house item.

## Releases

Each release: build on its own work branch off this one, sanity review, then the dogfood (`house.sh upgrade --local .` in a
worktree with its whole diff read, and `tools/dogfood-consumer/run.mjs`), a "Land it" question to Shy here, and a separate yes
before promotion to `main` (CI publishes nx-tools on that push).

| Release | Items | Payload | Why together |
|---|---|---|---|
| **R1** | 1, 2, 5 | nx-tools 0.58.0, house 0.57.0, workflow minor | Zanshin's F2 lint step and R-FND-098 wait on 1 and 2; 5 is small and touches no payload code |
| **R2** | 3, 6b, 6a | nx-tools 0.59.0, house minor | all container: one rebuild for Shy to verify |
| **R3** | 4, 6c | nx-tools 0.60.0, house minor | the two larger designs, needed only for wave 2 |

## Budget

| | Agents | Agent-hours | Wall-clock |
|---|---|---|---|
| R1 | 3 builders (strong·medium) + sanity review ~6 (top·medium) | ~10 | ~1 day |
| R2 | 3 builders + review ~6 | ~11 | ~1 day + Shy's rebuild |
| R3 | 2 builders + review ~6 | ~11 | ~1 day |
| **Total** | **~27** | **~32** | **~3 working days**, plus Shy's gates |

The dogfood (~45 min each) and integration are mine, not counted as agents.

## Questions for Shy (through the coordinator)

1. **Item 6b:** turn Claude Code's own updater off, and pin its version, for **every** house project (today's house deliberately
   leaves it on)? Or as an opt-in Zanshin declares?
2. **Item 6a:** the manifest route (a change to Zanshin's safeguard design) or the script rewrite?
3. **Item 2:** projects with no firewall get one on their next upgrade, and their lint may go red: fine as the default?
4. **Item 5:** confirm the gate: if the container's git is older than 2.48, item 5 waits for R2's pinned git.

## Answers so far

- **Q2 (6a), the coordinator's call 72 (2026-12-22):** the manifest. "It is the same 'declare, don't parse' rule as item 3."
  Zanshin's safeguard-recognition design will read `.devcontainer/house.runs.json` for the house-generated scripts; the
  coordinator records that change on Zanshin's side.
- **Q4 (5), call 72:** the gate stands. Zanshin's container runs git 2.56 and its host 2.53, so item 5 is not held for Zanshin.
  The gate stays for other consumers.
- **Shy, relayed by the coordinator (2026-12-22):**
  - the budget: "Yes, build it (Recommended)" — all three releases, ~27 agents;
  - Q1 (6b): "Only projects that ask" — the pin with the updater off is OPT-IN, the default stays as today; his concern is the
    toolkit having "to constantly keep up with Claude updates", so the weekly upstream check gives a notice that makes a bump a
    one-line release;
  - Q3 (2): "Every project" — the firewall is written for every project with a code checker, at its next upgrade.

## Amendments at build time

- **Item 1's policy lives IN `eslint.config.mjs`, not in `.bespunky/house.json`.** A lint-time read of a JSON file is an input
  Nx's lint cache does not know, so a policy change would be served from a stale cache. A hoisted `NEVER_SHIPS` constant beside
  the workspace's own `OPTIONS` (same pattern, same file, project state) has none of that, and the classifier already parses the
  config. `.bespunky/house.json` is then only item 6c's (read at generate time).

## Item 6b — Shy's added requirement (2026-12-22, relayed by the coordinator)

> "My answer stands: but I'll add that everything around that concept should be transparented to the user. Nothing should be
> hidden. No surprises. No, this isn't working and I can't understand why situations."

**Redesign of 6b around it** (replaces the 6b design above where they differ):
- **The project owns the version, not the toolkit.** Opt-in is one readable line, `.bespunky/house.json`:
  `"claudeCode": { "version": "<x.y.z>" }`. No line = today's behaviour (latest, self-updating). The toolkit carries no Claude
  Code version at all, so it never has to "keep up": a bump is a one-line edit in the project and a rebuild. (This answers
  Shy's earlier concern more directly than a toolkit pin with a weekly notice.)
- **Visible opt-in.** When the line exists, the generated `HOUSE.md` says plainly: Claude Code is pinned at x.y.z, its own
  updater is off (`DISABLE_AUTOUPDATER=1`, set only then), why, and the one step that moves it.
- **Visible staleness.** The house's `SessionStart` hook (detect-only, throttled to once a day) compares the pin, the installed
  `claude --version` and the newest published version, and says, at the start of the session:
  newer exists → "pinned at X, Y is out: change `.bespunky/house.json` and rebuild"; installed ≠ pin → "the container still
  runs Z, rebuild to get X"; could not check → says it could not check (never silent).
- **No silent failure.** post-create installs exactly the pin and checks the result; a failed install or a mismatch prints a
  message naming the pin as the cause and how to move it, and fails the step visibly. Residual stated in HOUSE.md: a plugin or
  feature that needs a newer Claude Code than the pin fails in Claude Code's own words; the session notice keeps the pin in view.
- **The upgrade report** says when the pin was set, moved or removed (compared with what the last stamp recorded).
- **Size:** 6b grows from M to M+ — one more builder (the hook and the report), ~+3 agent-hours. R2 becomes 4 builders;
  the whole build ~28 agents, ~35 agent-hours. Told to the coordinator before R2 starts.
- **Call 74 (coordinator, 2026-12-22):** approved — the project owns the Claude Code version (one line in `.bespunky/house.json`), the toolkit carries none; the extra builder approved (~28 agents, ~35 agent-hours). R2 after R1.
- **Call 77 (coordinator, 2026-12-22), on the R1 review's six decisions:** (1) keep the skip-with-warning, add no dependency on
  the project's behalf; under Shy's "nothing hidden" the warning names the missing package and the one command that adds it.
  (2) a once-only marker, yes, and the marker itself visible, recorded in the project's own files (its ESLint config, shown in
  `HOUSE.md`), never a hidden file. (3) as is. (4) report absolute worktrees only on a detected host/container split.
  (5) document the `allowedExternalImports` limit. (6) as is, provided the consumer run lints a real project with the real
  `@nx/eslint-plugin` and shows the firewall biting there.


## Correction at build time (6b)

A rebuild alone does not move the pin: the version is written into the generated post-create by the upgrade. To move or remove it: edit `.bespunky/house.json`, run the house upgrade, then rebuild. Post-create says so, and fails last, when the file and the script disagree.

## Queued for the release after R3 (coordinator, 2026-12-22)

The generated dev engine (`tools/dev`, from the `dev` generator) fails two standard lint rules once a workspace lints its tools: `no-control-regex` (the regex in `dev.mjs` that strips terminal colours) and `@typescript-eslint/no-empty-function` (a default no-op callback, likely in `claimStack`'s options in `lib/stacks.mjs`). Zanshin turned both off for that folder; fix them in the generator's templates so the exception can go. Not in R3.

## Queued for the release after R3: test runs clean up after themselves (coordinator, 2026-12-22)

On 2026-12-22 the host's /tmp hit the user's quota (usrquota), and commands in several sessions lost output. The coordinator removed 469 leftover `/tmp/nx-native-file-cache-<hash>` copies (10.3 GB, all Nx 23.1.0, the version this repo's tests pin). Also seen: about 1,500 `standing-test-*` folders and 35 `tmp-<n>-*` installs (2.5 GB). Make the generator, migration, layer, standing and dogfood runs remove what they create, on failure too. Point Nx's native file cache inside each throwaway workspace if Nx allows it (check `NX_NATIVE_FILE_CACHE_DIRECTORY` in Nx's docs), so it goes with the workspace.
