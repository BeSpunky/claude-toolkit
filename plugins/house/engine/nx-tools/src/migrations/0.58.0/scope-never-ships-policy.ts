// 0.58.0 — an existing platform firewall learns the never-ships policy: `NEVER_SHIPS` and its own rule entry.
//
// WHY A RUNG. The firewall in eslint.config.mjs is project state: `ensurePlatformFirewall` writes it once and never
// again. Up to 0.57 its two never-ships blocks (tests, tool configs) used `moduleBoundaries([<catch-all>])`, which
// ADDS a catch-all to the workspace's own constraints without lifting them: a spec in a `type:feature` project could
// not import a `type:tooling` test harness, a vitest config could not reach a harness by the relative path Vite needs,
// and the only escape was a workspace-wide `allow`, which loosens shipping code too. Those blocks now take
// `neverShipsBoundaries`, built from a policy the project declares beside its own options (`NEVER_SHIPS`: `files`,
// `mayUse`, `allow` — all empty here, so nothing changes until a project fills them).
//
// ONLY ONE SHAPE EXISTS. Every release carrying `platformConstraints` (0.50.0 on) wrote the same two blocks, so the
// frozen shapes below are those; a project on the 0.49 shape gets the live shape from 0.50.0/close-the-platform-firewall,
// finds the policy there already, and this rung has nothing to do.
//
// A block the project changed (other globs, other options) is NOT the house's: it is left as it is and named, with the
// one-line change that adopts the policy. The declaration is still written, so that change is possible.
//
// THE VALUES ARE FROZEN, per the migrations rule: the globs of the two blocks and the text of the declaration are what
// 0.58.0 writes, whatever ./platform/scopes and `neverShipsDeclaration` become.
import { type Tree, logger } from '@nx/devkit';
import { FIREWALL_CONFIG, adoptNeverShips, hasPlatformFirewall } from '../../platform';

const WHO = '0.58.0/scope-never-ships-policy';

const EXT = '{ts,tsx,cts,mts,js,jsx,cjs,mjs}';
const TEST_FILES = [`**/*.{spec,test}.${EXT}`, `**/test-setup.${EXT}`, '**/{e2e,__tests__,__mocks__}/**'];
const TOOL_CONFIG = { files: [`**/*.config.${EXT}`], ignores: ['**/src/**'] };

const declaration = (severity: string): string[] => [
  `// NEVER_SHIPS — this project's policy for the files that never ship: tests, tool configs, and what it adds.`,
  `//   files:  more globs held as never-ships — dev scripts, test-harness folders ('**/testing/**', 'apps/x/preview/**').`,
  `//   mayUse: tags those files may depend on IN ADDITION to what their own project's constraint allows`,
  `//           (a spec in a type:feature project importing a type:tooling harness: ['type:tooling']).`,
  `//   allow:  import paths (Nx \`allow\` patterns) exempt from the module-boundary checks IN THOSE FILES ONLY — the`,
  `//           relative import a vitest config needs to reach a harness, since Vite ignores tsconfig paths.`,
  `// Shipping code is never loosened by it: that is what \`moduleBoundaryOptions\` is for, and it is a decision of its own.`,
  `const NEVER_SHIPS = { files: [], mayUse: [], allow: [] };`,
  `const neverShipsBoundaries = [`,
  `  ${severity},`,
  `  {`,
  `    ...moduleBoundaryOptions,`,
  `    allow: [...(moduleBoundaryOptions.allow ?? []), ...NEVER_SHIPS.allow],`,
  `    depConstraints: [`,
  `      ...(moduleBoundaryOptions.depConstraints ?? []).map((c) =>`,
  `        c.onlyDependOnLibsWithTags ? { ...c, onlyDependOnLibsWithTags: [...c.onlyDependOnLibsWithTags, ...NEVER_SHIPS.mayUse] } : c,`,
  `      ),`,
  `      { sourceTag: '*', onlyDependOnLibsWithTags: ['*'] },`,
  `    ],`,
  `  },`,
  `];`,
];

export default async function scopeNeverShipsPolicy(tree: Tree): Promise<void> {
  if (!tree.exists(FIREWALL_CONFIG)) return;
  const source = tree.read(FIREWALL_CONFIG, 'utf8') ?? '';
  if (!hasPlatformFirewall(source)) return;

  const edit = adoptNeverShips(source, FIREWALL_CONFIG, { testFiles: TEST_FILES, toolConfig: TOOL_CONFIG, declaration });
  if ('refused' in edit) {
    logger.warn(
      `[${WHO}] ${FIREWALL_CONFIG} was left as it is: ${edit.refused}. Tests and tool configs are still held to the workspace's own constraints; ` +
        `to declare what they may use, add a \`NEVER_SHIPS\` policy by hand (see HOUSE.md → the platform firewall).`,
    );
    return;
  }
  for (const note of edit.notes) logger.warn(`[${WHO}] ${FIREWALL_CONFIG}: ${note}.`);
  if (!edit.changes.length) return;

  tree.write(FIREWALL_CONFIG, edit.source);
  for (const change of edit.changes) logger.info(`[${WHO}] ${FIREWALL_CONFIG}: ${change}.`);
}
