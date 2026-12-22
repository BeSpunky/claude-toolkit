// House generator: give the workspace the platform firewall (src/platform).
//
// A FLOOR CONCERN, run on every sync as the `nx` layer's workspace step. The firewall — module-boundary lint rules
// that keep a server-only dependency out of a browser bundle and a web-only one out of Cloud Functions — used to come
// only with the capability that brings a second platform (firebase, postgres), so a plain js/angular/node project never
// had one. It is the house's default for EVERY project with a code checker: lint is what enforces it, so a root
// `eslint.config.mjs` is the whole condition. `ensurePlatformFirewall` owns that decision (and every refusal, report and
// classification); this is the one place the floor reaches it.
//
// Safe on every run: no root ESLint config → nothing happens and nothing is said (a Python repo is untouched); an
// existing firewall is project state, never re-written (it only gains the bans of a stack it has not met yet).
import { type Tree, formatFiles } from '@nx/devkit';
import { ensurePlatformFirewall } from '../../platform';

export default async function platformFirewallGenerator(tree: Tree): Promise<void> {
  ensurePlatformFirewall(tree, 'platform-firewall');
  await formatFiles(tree);
}
