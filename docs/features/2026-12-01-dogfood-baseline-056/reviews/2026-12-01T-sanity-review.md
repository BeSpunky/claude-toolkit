# Sanity review — fix/dogfood-baseline-056 (mode: fix)

Scope: `git diff f2d877f3...HEAD` (base = `development` tip). Tree clean at start.

## Frame

Make `tools/dogfood-consumer/run.mjs` pass its upgrade road against the published ≥ 0.56 baseline without weakening
any seed. Three reported failures, three changes: (1) a real product bug — Nx 24's root ESLint config is
`const eslintConfig = [ … ];\nexport default eslintConfig;`, which `platform/firewall.ts` → `exportedArray` could not
read, so `ensurePlatformFirewall` refused on every Nx 24 house project; fixed by following the exported identifier to
its top-level binding and inserting the declarations above that binding, with a generator case freezing the Nx 24.1.0
config; payload 0.57.0→0.57.1, bespunky-house 0.55.0→0.55.1, migrations question answered "nothing to migrate" (the
generators that ensure the firewall on every upgrade insert it where missing). (2) seed `customised-shared-files`
tokenises the tab label's badge text colour through `TAB_LABEL_TEXT`, a newest-first table of released shapes.
(3) `--released` defaults to `resolveReleased()`: the newest production-line commit whose nx-tools version npm lists;
an explicit unpublished ref is refused. The dogfood now records `firewallFact` for the Firebase `new` road and the
upgraded consumer.

Decisions already made (not findings): the binding-follow design; "nothing to migrate"; the seed table approach;
production line (remote copy preferred) as the default baseline; the version bumps.

Verification: `node --check tools/dogfood-consumer/run.mjs`, `node tools/dogfood-consumer/run.mjs --self-test`,
`node tools/test-generators/run.mjs`, `node tools/test-migrations/run.mjs`, `node tools/test-layers/run.mjs`,
`node tools/check-release-invariants/check.mjs`, `node tools/check-descriptions/check.mjs`,
`node tools/check-script-modes/check.mjs`. The end-to-end dogfood is owed again by the session after any fix.

## Lenses

| id | lens | status |
| --- | --- | --- |
| R1 | correctness + tests — firewall writer (`exportedArray`, typescript-api subset, generator case) | reported |
| R2 | correctness + tests — dogfood runner (`resolveReleased`, `productionRef`, `TAB_LABEL_TEXT`, `firewallFact`, `--self-test`) | reported |
| R3 | architecture + completeness — sweep, other readers of the root ESLint config, docs, the migrations answer | reported |

Skipped: security (no new trust boundary beyond `npm view` / git on the toolkit's own repo), scalability (n/a),
UX/visual (n/a), types (folded into R1), reuse (folded into R3), DX (folded into R2).

## Findings

Reviewer reports landed (R1, R2, R3). Raw findings, before verification:

- R1-1 (med-high) firewall.ts:606 — rule entry in an EARLIER top-level statement than the exported binding → `moduleBoundaries` used before its `const` (TDZ); old writer refused this input, new one writes a config that throws at load.
- R1-2 (med) cases/platform.mjs — the new case proves order by regex only; no evaluation; missing no-entry binding, `fn([…])` binding, refusal, `let`, entry-elsewhere cases.
- R1-3 (low) firewall.ts:657 — `let`/`var` binding followed though reassigned/redeclared later.
- R1-4 (low) firewall.ts:606 — multi-declarator statement: hoisted options land above an earlier declarator they reference.
- R1-5 (low) firewall.ts:606 — JSDoc `@type` above the binding detaches onto `platformConstraints`.
- R1-6 (low, pre-existing) firewall.ts:596 — `nxPlugin` fallback name never checked for collision.
- R1-7 (low, pre-existing) firewall.ts:607 — CRLF: mixed endings, extra blank line.
- R2-1 (med) run.mjs:663 — npm failure detail is npm's log-pointer line, never the cause.
- R2-2 (med) run.mjs:693 — every `b^1` resolved eagerly: shallow clone throws though the tip is published; end of walk dies on `git show` instead of the designed message.
- R2-3 (med, decision) run.mjs:602 — on a ≥0.56 baseline `survives: customised-shared-files` checks an untouched file; the region-refresh path is no longer exercised by default.
- R2-4 (med) run.mjs:25 + CLAUDE.md — an explicit unpublished `--released` is not refused up front: the run goes on for 20–45 min.
- R2-5 (low-med) run.mjs:697 — label says "the newest published" without comparing with the registry; a stale remote ref silently picks an older baseline.
- R2-6 = R3-4 (low) run.mjs:673 — `chain.at(-1)` re-derives what the projection publishes as `production`; `?? r.stderr.trim() ??` dead fallback.
- R2-7 (low) run.mjs:670 — productionRef error handling (dead fallback, whole stack in the detail, ENOENT TypeError, neither ref existing reads as git's bare error).
- R2-8 (low) run.mjs:159 — nothing of the new deterministic logic is in `--self-test`.
- R2-9 (low) run.mjs:703 — `releasedLabel` misleading on `--only=new` / after a failed resolution; the upstream rerun line re-resolves instead of pinning the sha.
- R2-10 (low) run.mjs:392/868 — `test` and `tokenise` encode the location twice; `firewallFact` can throw and abort the run.
- R3-1 (med, decision) platform/index.ts:88 — refusal and arrival only `logger.warn`/`info`, never `UPGRADE_ATTENTION`.
- R3-2 (med, decision) platform/index.ts:83 + sync.ts:21 — a project that pasted the refusal's snippet by hand never gets `platform-sync` registered.
- R3-3 (med, decision) house.sh:393 — `new` floats the Nx major; no upstream tripwire for the root-config shape.
- R3-5 (low) run.mjs:865 — `firewallFact` gate/docstring say Firebase only; postgres brings it too.
- R3-6 (low) firewall.ts:639 — `EXTENDABLE` text describes `export { x as default }` as supported; it is refused.


## Verification of the findings

V1 (firewall: R1-1, R1-3, R1-4, R1-5, R1-6, R3-2, R3-1) and V2 (runner: R2-1, R2-2, R2-3, R2-4, R2-5) tried to refute
each. Nothing was refuted. R1-1, R1-3, R1-4 were reproduced as configs that LOAD before the write and throw (or lose
the firewall's blocks) after it, while the merge-base writer refused them. R2-3 and R2-4 stand in a narrower form:
R2-3's `survives` still catches a clobbered project half, it just no longer exercises the region refresh or the 0.56.0
rung on the default baseline; R2-4's refusal printed first but did not stop the run. Low findings checked at the
anchor. R3-4 dropped as a duplicate of R2-6.

## Outcomes

| finding | verdict | outcome |
| --- | --- | --- |
| R1-1 | stands (new-reachable) | FIXED — `declarationsAnchor`: above the earliest top-level statement that evaluates `moduleBoundaries` (exported array or rule entry) |
| R1-2 | stands | FIXED — `WRITER_SHAPES` + `loaded()`: every written config is IMPORTED against a stub plugin; red on the pre-fix writer |
| R1-3 | stands (new) | FIXED — only a `const` binding is followed |
| R1-4 | stands (new) | FIXED — refused when the hoisted options read a name declared at/after the insertion line (destructuring included) |
| R1-5 | stands (new-reachable) | FIXED — a JSDoc directly attached (alone on its line) stays with its statement |
| R1-6 | stands (pre-existing) | FIXED — the first free of `nx`/`nxPlugin` (keys not counted), else refused |
| R1-7 | stands (pre-existing, cosmetic) | LEFT — CRLF handling spans the whole writer; out of scope |
| R2-1 | stands | FIXED — `registryAnswer`: npm's `--json` error object, then the spawn error, then stderr |
| R2-2 | stands | FIXED — `payloadHistory`: lazy, ends at a shallow edge / before the manifest, says which |
| R2-3 | stands (narrowed) | NEEDS DECISION — comment/message made true on both baselines |
| R2-4 | stands (narrowed) | FIXED — resolved in main before any step; explicit unresolvable `--released` exits 2 |
| R2-5 | stands | FIXED — `baselineLabel` says "newest published on <ref>" and when the registry has newer |
| R2-6 / R3-4 | checked | FIXED — `projection.production[0]` |
| R2-7 | checked | FIXED — `process.execPath`, error chain, both refs named |
| R2-8 | checked | FIXED — `--self-test` covers the tab-label table, npm parsing, the pick and the label |
| R2-9 | checked | FIXED — label `none (no released step)` / `unresolved`; rerun line pins the resolved sha |
| R2-10 | checked | FIXED — one pattern per shape (`tokeniseTabLabel`); `firewallFact` never throws |
| R3-1 / F7 | stands (pre-existing) | NEEDS DECISION |
| R3-2 / F6 | stands (pre-existing) | NEEDS DECISION |
| R3-3 | design proposal | NEEDS DECISION |
| R3-5 | checked | FIXED — docstring; gate kept (no postgres road has a root ESLint config) |
| R3-6 | checked | FIXED — `EXTENDABLE` names exactly `export default <name>` of a top-level `const` |

## Re-check (the one second round, over the fix diff)

RC-1 (medium, a JSDoc sharing a line with an earlier statement moved the anchor above it → TDZ), RC-2 (destructured
names missed by the guard), RC-3 (an entry inside a function moved the anchor to the function), RC-4 (object keys
counted as reads), RC-5 (`--self-test --toolkit=<old>` ENOENT), RC-6 (early exit left the made-up workdir), RC-7
(empty `production`; E404 message) — all FIXED, each shape added to `WRITER_SHAPES` / `--self-test`. Residual: a
`class` declared after the insertion point and read by the options is not counted by the guard.

## Verification after the fixes

`node --check tools/dogfood-consumer/run.mjs` ok · `--self-test` 17 ok · `tools/test-generators` 477 passed, 0 failed,
35 skipped · `tools/test-migrations` 481 passed · `tools/test-layers` 117 passed · release invariants, descriptions,
script modes ok · tsc over the payload: no new error in the touched files. The baseline resolution was exercised
against real git (origin/main, a depth-1 clone) and faked registries. The end-to-end dogfood is OWED AGAIN.

## For the session's commit

The fixes change bespunky-house's shipped content (`firewall.ts`, `typescript-api.ts`) AFTER the bump commit
f516ab36. `check-release-invariants` measures `<release sha>..HEAD`, so once committed on top it will report the
payload and bespunky-house as changed since their release. 0.57.1 is unpublished: land the fix before the bump commit
(reorder/fold) rather than bumping again.
