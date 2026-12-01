---
effort: pin-nx
status: concluded
concluded: 2026-12-02
summary: Every house floor (create-nx-workspace, both nx inits) is laid on a pinned Nx, NX_VERSION 24.1.0, instead of whatever is newest; nx init needed NX_USE_LOCAL=true to honour it; a weekly check fails when npm stops serving the pin and notices a newer Nx. Chosen by the user over a narrower ESLint-config tripwire. nx-tools 0.57.2, bespunky-house 0.56.0.
tags: [house, nx, pin, floor, upstream-check, nx-init, release-gate]
---

# Pin the Nx a house floor is laid with

## Why this effort exists

On 2026-12-01 the consumer dogfood found that every house project created on Nx 24 with Firebase or Postgres had
no platform firewall: Nx 24 writes its root ESLint config as `const eslintConfig = [ … ]; export default eslintConfig;`,
which the firewall writer refused, and the refusal was a log line (fixed in nx-tools 0.57.1,
`docs/features/2026-12-01-dogfood-baseline-056/`). That effort left a follow-up: "the Nx major floats in `new`
(`yarn create nx-workspace`, no pin), so the next reshape of Nx's root config will again be found only by a release
dogfood", and proposed a weekly tripwire: a real `create-nx-workspace` at latest, the firewall inserted and loaded.

## The road not taken: a tripwire for the ESLint config

That tripwire was the brief this session started from. Before anything was written, the user asked:

> Also, is the proposed solution the optimal one? Nx can change more than eslint, that's one evidence for narrow
> thought process. That firewall related change, is it going to be changed often enough to justify a weekly scan?
> Second evidence

Both points hold, and they say the tripwire treats an instance where the class is the problem:

- **The cause is the float, not the config.** `new` created projects on whatever Nx was newest that day (`yarn create
  nx-workspace`, `npx nx@latest init`) — the one version in a house project that broke the house's own "nothing
  floats" rule. So the generators met Nx output nobody had run them on, and the ESLint config is only one of the files
  they edit: tsconfig, project.json, nx.json, an Angular app's files are exposed the same way.
- **A one-file weekly scan is the wrong clock.** Nx's root ESLint config has changed shape about twice in its life; a
  weekly job for it would pass nearly every week and still miss the next reshape anywhere else.

The user chose **"Pin + notice"**.

## What was decided

1. **`NX_VERSION` in `generators/_utils/versions.ts`** (24.1.0 — the Nx the 0.57.1 release dogfood created every preset
   on), projected into `engine/layers.sh` as `HOUSE_NX_VERSION`, the channel house.sh already reads the registry
   through. house.sh lays every floor on it: `npx --yes create-nx-workspace@<pin>` and both `npx --yes nx@<pin> init`s;
   each `nx add` matches the installed Nx on its own. `NX_CHANNEL=<tag|version>` still overrides it for one run (the
   Nx-lag rule). A newer Nx now reaches a new project only when the pin moves, and moving it is a release the consumer
   dogfood verifies across every preset — every generator, not one file.
2. **`npx` for the create, always.** yarn 1 cannot run `yarn create <pkg>@<version>`. Verified before switching:
   `npx --yes create-nx-workspace@24.1.0` and `yarn create nx-workspace` (latest = 24.1.0) built identical workspaces —
   the same files, package.json (its `packageManager: yarn@1.22.22` included), nx.json and yarn.lock.
3. **A weekly notice, not an alarm, for a newer Nx** — the trigger becomes "Nx released", not the calendar.
4. **Nothing to migrate.** A project's own Nx is project state, moved by `nx migrate`; the pin decides only the Nx a
   floor is *laid* with. Moving it is still a release, of `bespunky-house` (house.sh and layers.sh reach consumers through
   it) and of the payload (versions.ts holds it).
5. **Kept on purpose:** the `npx nx@latest init` recovery hint in house.sh's NX_RUNTIME_BLOCK (advice for an existing
   wrapper project, whose Nx is its own); the generated firebase-compat/angularfire comments saying create-nx-workspace
   installs Nx's newest TypeScript (still true of Nx's own TypeScript); `NPM_CONFIG_PREFIX` in container-engine.sh, until
   runner-image-e2e observes the Docker fallback without it. The `generator-fixtures-with-peers` CI job stays on the repo's
   own Nx (23.1.0), because its framework peers must match the repo's installed `@nx/devkit`; so the per-push generator
   tests run on another Nx major than every new project, a gap the consumer dogfood closes before each release.

## Found in the sanity review (2026-12-01)

- **`nx@<pin> init` was not the pinned init.** Nx's init handler (`init-v2.js` `initHandler`, Nx 23 and 24) installs
  `nx@latest` into a temp dir and runs *that* init unless `NX_USE_LOCAL=true`; it fell back to the pinned code only when
  the re-run failed. While latest equals the pin nothing can tell, so every check that ran passed. Both inits now run
  with `NX_USE_LOCAL=true` inline (observed: `NX_USE_LOCAL=true npx nx@24.0.4 init` writes `installation.version`
  24.0.4 and fetches nothing). The knob is undocumented, so the consumer dogfood now checks the Nx each `new` laid,
  which is what will notice the day it stops working, provided the pin then lags Nx's latest.
- The review's ledger: `reviews/2026-12-01T-sanity-review.md`.

## The review's open items, decided (2026-12-02)

- **The node-host `nx init`** (an upgrade of a `package.json` repo with no nx.json) is rendered by the tests but run by no
  dogfood road. Observed by hand instead, through house.sh, on a bare `package.json` repo: `UPGRADE_OK`, Nx 24.1.0.
  Not made a road: its floor is one command the render test pins, and a road costs every dogfood minutes.
- **`NX_USE_LOCAL` has an observer only while the pin lags Nx's latest.** Observed through house.sh on both hosts with
  `NX_CHANNEL=24.0.7` (older than latest): the node host installed nx 24.0.7, the wrapper `new` wrote
  `installation.version` 24.0.7. Accepted: the day it lags, the weekly notice says so and the next dogfood checks it.
- **The concluded `dogfood-baseline-056` record** still lists this as a follow-up. Left as written (a concluded record
  is not rewritten); this package names it as its origin.
- **The Angular tripwire's override stays `NX_VERSION`** — one script, one exact version — beside house.sh's
  `NX_CHANNEL`, which also takes a dist-tag.
- **Reported, not fixed:** the main guard that compares paths without resolving symlinks also lives in shipped files of
  other plugins (voice's hooks and MCP server, workflow's `standing.mjs`, the payload's shared-browser runtime); each
  fix owes its own plugin's release.

## Verification (2026-12-02)

- `node tools/dogfood-consumer/run.mjs --only=consumer,new-agent,new-node,new-angular,new-angular-firebase` → PASS,
  95/95 in 7m31s: the released consumer upgraded with this tree (second upgrade a no-op; build, lint, test), then a
  real `new --local` for agent, node, angular and angular + firebase, each "laid on the pinned Nx 24.1.0", the Firebase
  one with its platform firewall. Not run: the postgres and supabase roads, whose floors are the agent and node ones.
- `bash tools/test-angular-ts-solution/run.sh` → ok on Nx 24.1.0 (before the review; the review changed its header only).
- `node tools/nx-pin/check.mjs` → ok for create-nx-workspace, nx, @nx/workspace, @nx/devkit and @nx/angular at 24.1.0.
- test-layers 118 passed; test-scaffold all files; check-runner-image test PASS; release invariants hold (payload
  0.57.2, bespunky-house 0.56.0).
- The self-upgrade (`house.sh upgrade --local .`): the stamp and the `@bespunky/nx-tools` pin moved to 0.57.2, as this
  release owes. The rest of its diff was the 0.57.0 Claude-home move this repo has not taken yet (a container rebuild);
  not this effort's, so not committed, as the last release did.
