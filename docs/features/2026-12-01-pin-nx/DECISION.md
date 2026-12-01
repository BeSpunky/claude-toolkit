---
effort: pin-nx
summary: A house floor (create-nx-workspace, nx init) is laid on a pinned Nx instead of whatever is newest, and a weekly check says when a newer Nx is out.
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
