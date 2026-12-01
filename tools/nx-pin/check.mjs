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
// ONE FINDING FAILS: the pin no longer installs. Both packages a floor is laid with must still serve it, undeprecated
// (`create-nx-workspace@<pin>` for a node host, `nx@<pin>` for `nx init`): npm has pulled Nx releases before (20.9.0
// and 21.5.0, among those compromised in 2025), and every `new` fails, or warns, on that day. Only a payload release
// with a moved pin repairs it.
//
// ONE ONLY INFORMS, and never fails, since nothing shipped is wrong: a newer Nx. Moving the pin is a release decision, and
// the consumer dogfood is what verifies it — it creates every preset on the new Nx, which a check here cannot.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const VERSIONS = join(ROOT, 'plugins/house/engine/nx-tools/src/generators/_utils/versions.ts');
const { isGreater, parseVersion } = createRequire(import.meta.url)('../check-release-invariants/rules.cjs');

/** The packages a floor is laid with, each by the version this pins. */
export const FLOOR_PACKAGES = ['create-nx-workspace', 'nx'];

/** The pin, as versions.ts states it. */
export function pinnedNx(source) {
  const pin = /export const NX_VERSION = '([^']+)'/.exec(source)?.[1];
  if (!pin) throw new Error(`no \`export const NX_VERSION = '<version>'\` in ${VERSIONS}: its shape moved, so this check reads nothing`);
  return pin;
}

/**
 * What the registry says about the pin. `manifests` maps each package to its abbreviated npm document
 * (`dist-tags`, `versions[v].deprecated`). Faults fail the run; notices only inform.
 */
export function judge(pin, manifests) {
  const faults = [];
  for (const name of FLOOR_PACKAGES) {
    const served = manifests[name]?.versions?.[pin];
    if (!served) faults.push(`${name}@${pin} is not on the registry`);
    else if (served.deprecated) faults.push(`${name}@${pin} is deprecated: ${served.deprecated}`);
  }
  const notices = [];
  const latest = manifests.nx?.['dist-tags']?.latest;
  if (latest === undefined) notices.push('Could not read Nx\'s latest release from the registry.');
  else if (isGreater(latest, pin)) {
    const major = parseVersion(latest).core[0] > parseVersion(pin).core[0];
    notices.push(
      `Nx ${latest} is out${major ? ', a new MAJOR,' : ''} and the house lays every floor on ${pin}. Moving the pin is a payload release: ` +
        'NX_VERSION in versions.ts, `node tools/test-layers/run.mjs --write`, then `node tools/dogfood-consumer/run.mjs`, which creates every preset on it.',
    );
  }
  return { faults, notices, latest };
}

/** Thrown when the registry could not be asked: no finding about the pin, and no pass either. */
class CouldNotTell extends Error {}

async function manifest(name) {
  let response;
  try {
    // The abbreviated document: dist-tags and each version's `deprecated`, without the full packument's megabytes.
    response = await fetch(`https://registry.npmjs.org/${name}`, {
      headers: { Accept: 'application/vnd.npm.install-v1+json' },
      signal: AbortSignal.timeout(60_000),
    });
  } catch (error) {
    throw new CouldNotTell(`could not reach the registry for ${name}: ${error.message}`);
  }
  if (!response.ok) throw new CouldNotTell(`the registry answered ${response.status} for ${name}`);
  return response.json();
}

async function main() {
  const pin = pinnedNx(readFileSync(VERSIONS, 'utf8'));
  let manifests;
  try {
    manifests = Object.fromEntries(await Promise.all(FLOOR_PACKAGES.map(async (name) => [name, await manifest(name)])));
  } catch (error) {
    if (!(error instanceof CouldNotTell)) throw error;
    console.error(`COULD NOT TELL: ${error.message}. That is the network or the registry, not the pin. Run it again.`);
    process.exit(2);
  }
  const { faults, notices, latest } = judge(pin, manifests);
  for (const line of notices) console.log(process.env.GITHUB_ACTIONS ? `::notice::${line}` : `NOTICE: ${line}`);
  if (faults.length) {
    console.error(
      `NX ${pin}: every house floor is laid with it, so \`new\` (and an upgrade of a repo with no nx.json) fails or warns on these. ` +
        `A payload release that moves NX_VERSION (versions.ts), with \`node tools/test-layers/run.mjs --write\` and the consumer dogfood, is the only repair:\n  ${faults.join('\n  ')}`,
    );
    process.exit(1);
  }
  console.log(`ok: Nx ${pin} is served, undeprecated, as ${FLOOR_PACKAGES.join(' and ')} (latest ${latest ?? 'unread'})`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
