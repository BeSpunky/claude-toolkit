#!/usr/bin/env node
// The STALENESS ALARM for the Nx a house floor is laid with (NX_VERSION, generators/_utils/versions.ts). Nothing is
// projected from it, so there is no --write.
//
//   node tools/nx-pin/check.mjs     (the network; weekly, and before every payload publish)
//
// WHY A PIN NEEDS ONE. `new` used to create on whatever Nx was newest, so the house generators met Nx output nobody had
// run them on (Nx 24's root ESLint config shipped projects with no platform firewall: docs/features/2026-12-01-pin-nx/).
// Pinned, a newer Nx reaches a new project only when someone moves the pin, and this is what says it is time to.
//
// ONE FINDING FAILS: the pin no longer installs. Every package a floor installs at the pin must still serve it,
// undeprecated — `create-nx-workspace@<pin>` (a node host), `nx@<pin>` (`nx init`), what those two install beside it
// (`@nx/workspace`, and `@nx/devkit`, which house.sh pins to the installed Nx), and each layer's Nx plugin, which `nx add`
// installs at the same Nx (layers.sh `house_layer_nx_plugin`): npm has pulled Nx releases before (20.9.0 and 21.5.0,
// among those compromised in 2025), and every `new` fails, or warns, on that day. Only a release with a moved pin
// repairs it; until then `NX_CHANNEL=<a served version>` lays a floor on another Nx for one run.
//
// ONE ONLY INFORMS, and never fails, since nothing shipped is wrong: a newer Nx. Moving the pin is a release decision, and
// the consumer dogfood and the Angular TS-solution tripwire are what verify it — they create on the new Nx, which a check
// here cannot.
import { execFileSync } from 'node:child_process';
import { readFileSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CouldNotTell, retrying } from '../postgres-debs/downloads.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const VERSIONS = join(ROOT, 'plugins/house/engine/nx-tools/src/generators/_utils/versions.ts');
const LAYERS_SH = join(ROOT, 'plugins/house/engine/layers.sh');
const { isGreater, parseVersion } = createRequire(import.meta.url)('../check-release-invariants/rules.cjs');

/** What every floor installs at the pin, whatever its layers. */
export const FLOOR_PACKAGES = ['create-nx-workspace', 'nx', '@nx/workspace', '@nx/devkit'];

/** The Nx plugins a `new` adds for its layers, from the registry's own projection (one per line, none for most layers). */
export function layerPlugins(layersSh = LAYERS_SH) {
  const script = '. "$1"; for id in $(printf %s "$HOUSE_LAYERS" | tr , " "); do house_layer_nx_plugin "$id"; done';
  return execFileSync('bash', ['-c', script, '_', layersSh], { encoding: 'utf8' }).split('\n').filter(Boolean);
}

/** The pin, as versions.ts states it. */
export function pinnedNx(source) {
  const pin = /export const NX_VERSION = '([^']+)'/.exec(source)?.[1];
  if (!pin) throw new Error(`no \`export const NX_VERSION = '<version>'\` in ${VERSIONS}: its shape moved, so this check reads nothing`);
  return pin;
}

/** What a fault tells its reader to do: what to move, and what works until then. */
const REPAIR =
  'Move NX_VERSION (versions.ts), run `node tools/test-layers/run.mjs --write`, verify with `node tools/dogfood-consumer/run.mjs` and ' +
  '`bash tools/test-angular-ts-solution/run.sh`, and release bespunky-house and @bespunky/nx-tools. Until then, NX_CHANNEL=<a served version> lays a floor on it for one run.';

/**
 * What the registry says about the pin. `manifests` maps each package to its abbreviated npm document
 * (`dist-tags`, `versions[v].deprecated`). Faults fail the run; notices only inform.
 */
export function judge(pin, manifests, packages = FLOOR_PACKAGES) {
  // A range or a dist-tag is not a pin: house.sh would hand it to npx as it is, and every floor would float again.
  if (!parseVersion(pin)) return { faults: [`NX_VERSION is '${pin}', not an exact version: every floor would float with it`], notices: [], latest: undefined };
  const faults = [];
  for (const name of packages) {
    const served = manifests[name]?.versions?.[pin];
    if (!served) faults.push(`${name}@${pin} is not on the registry`);
    else if (served.deprecated) faults.push(`${name}@${pin} is deprecated: ${served.deprecated}`);
  }
  const notices = [];
  const latest = manifests.nx?.['dist-tags']?.latest;
  if (!parseVersion(latest)) notices.push('Could not read Nx\'s latest release from the registry.');
  else if (isGreater(latest, pin)) {
    const major = parseVersion(latest).core[0] > parseVersion(pin).core[0];
    notices.push(
      `Nx ${latest} is out${major ? ', a new MAJOR,' : ''} and the house lays every floor on ${pin}. Moving the pin is a release of ` +
        'bespunky-house (house.sh reads it through layers.sh) and @bespunky/nx-tools (versions.ts holds it): NX_VERSION, ' +
        '`node tools/test-layers/run.mjs --write`, then `node tools/dogfood-consumer/run.mjs` and `bash tools/test-angular-ts-solution/run.sh`, which create on it.',
    );
  }
  return { faults, notices, latest };
}

async function manifest(name) {
  // The abbreviated document: dist-tags and each version's `deprecated`, without the full packument's megabytes.
  const response = await retrying(`https://registry.npmjs.org/${name}`, { Accept: 'application/vnd.npm.install-v1+json' });
  if (!response.ok) throw new CouldNotTell(`the registry answered ${response.status} for ${name}`);
  try {
    return JSON.parse(response.body);
  } catch (error) {
    throw new CouldNotTell(`the registry's document for ${name} is not JSON: ${error.message}`);
  }
}

async function main() {
  const pin = pinnedNx(readFileSync(VERSIONS, 'utf8'));
  const packages = [...FLOOR_PACKAGES, ...layerPlugins()];
  let manifests;
  try {
    manifests = Object.fromEntries(await Promise.all(packages.map(async (name) => [name, await manifest(name)])));
  } catch (error) {
    if (!(error instanceof CouldNotTell)) throw error;
    console.error(`COULD NOT TELL: ${error.message}. That is the network or the registry, not the pin. Run it again.`);
    process.exit(2);
  }
  const { faults, notices, latest } = judge(pin, manifests, packages);
  for (const line of notices) console.log(process.env.GITHUB_ACTIONS ? `::notice::${line}` : `NOTICE: ${line}`);
  if (faults.length) {
    console.error(
      `NX ${pin}: every house floor is laid with it, so \`new\` (and an upgrade of a repo with no nx.json) fails or warns on these:\n  ${faults.join('\n  ')}\n${REPAIR}`,
    );
    process.exit(1);
  }
  console.log(`ok: Nx ${pin} is served, undeprecated, as ${packages.join(', ')} (latest ${latest ?? 'unread'})`);
}

// Compared by REAL path: run through a symlinked spelling of the repo, a plain comparison is false and the check would
// pass by doing nothing.
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) await main();
