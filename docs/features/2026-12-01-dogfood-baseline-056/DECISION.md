---
effort: dogfood-baseline-056
summary: The consumer dogfood's upgrade road passes again against the published (≥ 0.56) baseline consumers actually have, without weakening any seed's promise.
---

# The consumer dogfood against a ≥ 0.56 baseline

## The ask (from the 0.57.0 release session, 2026-12-01)

> `tools/dogfood-consumer/run.mjs` (the consumer dogfood every payload release must pass) fails against the baseline
> consumers actually have today, independent of any change under test. Make its upgrade road pass again against a
> published ≥ 0.56 baseline, without weakening what each seed protects.

Observed with `node tools/dogfood-consumer/run.mjs --released=main --only=consumer` (main pins nx-tools 0.56.1, the
newest on npm):

1. seed `customised-shared-files` refuses the baseline: `worktree-tab-label.ts has no '#ffffff' to tokenise`.
2. `survives: brand-lib` fails: the library made with `nx g @nx/angular:library` is not tagged `platform:web`; the
   released consumer's `nx sync` printed "There are no sync generators to run".
3. `--released` defaults to `development`, whose nx-tools version may be bumped but unpublished (0.56.2 on
   2026-12-01), which fails the released `new` outright.

## Finding: `brand-lib` was a real product bug, not a seed assumption (2026-12-01)

Reproduced with `--released=main --only=seed --keep` (main = 0.56.1, Nx resolved by `yarn create nx-workspace`:
24.1.0). The released consumer's `nx.json` has no `sync` key and its `eslint.config.mjs` carries no firewall at all.
The `new` log says why, once, mid-run:

> [firebase-emulators] Did not insert the platform firewall into eslint.config.mjs: it has no `export default [ … ]`
> (or `export default fn([ … ])`) to extend.

Nx 24 writes the root config as `const eslintConfig = [ … ];\nexport default eslintConfig;`. The firewall's writer
(`platform/firewall.ts` → `exportedArray`) only knew the array as the export's own expression, so it refused, and
with it went the `platform-sync` registration and the classification of every project. So EVERY house project created
on Nx 24 with a layer that brings the firewall (firebase, postgres on a host with a root ESLint config) has none —
and the `new` roads of the dogfood passed anyway, because nothing asked.

The seed's assertion was right: an Angular + Firebase consumer's hand-made Angular library must end up `platform:web`.

**Fix (payload):** `exportedArray` follows an exported name to the top-level binding holding the array (or
`fn([ … ])`), and the firewall's declarations go above that binding — the array calls
`moduleBoundaries(platformConstraints)` as it is evaluated, so they cannot sit between it and the export. A generator
case freezes the exact config Nx 24.1.0 writes; red without the fix, green with it.

**The migrations question — nothing to migrate, deliberately.** The projects missing the firewall are healed by the
generators that already ensure it on every upgrade (`firebase-emulators`, `postgres` → `ensurePlatformFirewall`):
absent, it is inserted, the sync generator registered and the projects classified in the same act — the designed
"firewall arriving" path, not legacy healing. No shape on disk changes meaning; a rung would repeat the generator.

**And the dogfood now asks:** a Firebase `new` and the upgraded consumer each record "the platform firewall in
eslint.config.mjs, its sync generator registered", so a refusal logged and carried past can never pass silently again.

## The other two

- `customised-shared-files`: from 0.56.0 the tab label carries a house region and the project's half is
  `badgeStyle()` below it, so a ≥ 0.56 consumer has no inline `'#ffffff'`. The seed now tokenises the badge's text
  colour where the file it was given puts it — a table of the shapes a released tab label has had (0.56+ `badgeStyle`,
  pre-0.56 inline), newest first, refusing by name when none matches. `survives` is unchanged: one question of every
  baseline.
- `--released`: the default is now the newest commit on the production line (the branch model's last stage, its
  remote copy when there is one) whose nx-tools version the registry has; an explicit ref whose version is not
  published is refused before anything runs, saying so.
