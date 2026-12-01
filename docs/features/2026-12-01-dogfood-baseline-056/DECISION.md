---
effort: dogfood-baseline-056
status: concluded
concluded: 2026-12-01
summary: The consumer dogfood passes again against the newest published baseline (its new default), every seed's promise intact; its brand-lib seed exposed that no house project created on Nx 24 had a platform firewall (the writer could not read Nx 24's root config), fixed with the arrival reported on upgrade. nx-tools 0.57.1, bespunky-house 0.55.1.
tags: [dogfood, house, platform-firewall, eslint, nx-24, release-gate, seeds]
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

## Sanity review (2026-12-01) — ledger in `reviews/`

Its fixes, committed as `review: …`: the widened writer could write configs that THROW on load (a rule entry in an
earlier statement, a reassigned `let`, options reading a later name), so the declarations now go above the first
statement that evaluates `moduleBoundaries`, only a `const` binding is followed, and a written config is loaded against
a stub plugin in the tests; the dogfood's baseline resolution got cleaner errors, a lazy walk that ends at a shallow
clone, an explicit `--released` refused before any step (exit 2), and `--self-test` coverage.

Its open items, decided:

- **Taken — the firewall's arrival and refusal go on `UPGRADE_ATTENTION`.** 0.57.1 brings the firewall into every
  Nx 24 firebase/postgres project on its next upgrade, over projects nobody classified; what was classified and what
  was left (lint fails what imports those) lived only in the log. One line each now; nothing when every project was
  already tagged, as in `new`.
- **Taken — a firewall pasted by hand gets its sync generator.** The refusal told every Nx 24 project to paste the
  snippet by hand; such a firewall never got the `platform-sync` registration its own guidance names, so `nx sync`
  did nothing. Where the firewall exists, the registration is kept (the house's key in `nx.json`; no rung — the
  generators re-assert it on every upgrade).
- **Not taken — making the tab-label seed also prove the house region's refresh.** On a ≥ 0.56 baseline the regions
  are already current, so the upgrade rewrites nothing in them. The seed's promise is that the PROJECT's half
  survives, which it still proves; the refresh is the house-region generator cases' and the 0.56.0 rung's fixture
  case's. A pre-0.56 baseline (`--released=<a 0.55 ref>`) still walks the old road with the same seed.
- **A follow-up of its own — the Nx major floats in `new`** (`yarn create nx-workspace`, no pin), so the next reshape of
  Nx's root config will again be found only by a release dogfood. A weekly tripwire (a real `create-nx-workspace` at
  latest, then the firewall inserted and loaded) belongs beside the other upstream checks.

## Verification of what lands (after the review's fixes, at 49c1904c's parent b41c1f64, nx-tools 0.57.1)

- `node tools/dogfood-consumer/run.mjs --only=consumer,new-angular-firebase` (no `--released`): **PASS, 62/62**. The
  baseline resolved itself to `origin/main @ 6c9c9c7 (nx-tools 0.56.1, the newest published on origin/main)`. Every
  seed applied and survived — `brand-lib` classified `platform:web` by the firewall arriving on the upgrade, the
  tab label tokenised in `badgeStyle()` — the second upgrade was a no-op, and build, lint and test passed on the
  upgraded consumer and on a fresh `new --preset=angular --firebase`, both now asserted to carry the firewall. The
  upgrade's `UPGRADE_ATTENTION` carried: "eslint.config.mjs gained the platform firewall … Classified from their
  evidence: brand → platform:web".
- `house.sh upgrade --local --yes .` on this repo, in a throwaway worktree: `UPGRADE_OK`, `UPGRADE_NEXT:
  rebuild-container`. The whole diff: the 0.57.0 Claude-home changes already on `development` (that effort's), the
  stamp and the pin moving to 0.57.1 — nothing else (this repo wears no layer that brings the firewall). Not committed:
  it pins a version npm does not have until the publish.
- `tools/test-generators` 481 passed (the new cases red without their fixes), `tools/test-migrations` 481,
  `tools/test-layers` 117, `--self-test` 17; release invariants, description limits, script modes: ok.

Not observed: a real Postgres project gaining the firewall on upgrade (the postgres roads skip on this host, and a
node-host postgres project has no root ESLint config); the container is untouched by this change, so no rebuild.
