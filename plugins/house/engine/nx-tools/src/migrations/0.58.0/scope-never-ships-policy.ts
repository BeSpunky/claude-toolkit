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
// The two comments that told the old story ("the firewall does not judge them (any project may reach any)", and the
// guidance's "Not judged:" lines) are rewritten to the 0.58.0 text when they are found as the house wrote them.
//
// THE VALUES ARE FROZEN, per the migrations rule: the globs of the two blocks, every name the rung recognises or writes,
// the comments and the text of the declaration are what 0.58.0 writes, whatever ./platform becomes. `adoptNeverShips`
// is the pure mechanics, and takes all of them as parameters.
import { type Tree, logger } from '@nx/devkit';
import { adoptNeverShips, hasPlatformFirewall } from '../../platform';
import { reportToUpgrade } from '../../generators/_utils/upgrade-report';

const WHO = '0.58.0/scope-never-ships-policy';
const CONFIG = 'eslint.config.mjs';
const NAMES = { rule: '@nx/enforce-module-boundaries', entry: 'moduleBoundaries', policy: 'NEVER_SHIPS', neverShipsEntry: 'neverShipsBoundaries' };

/** The comments 0.50.0–0.57.x wrote, and what 0.58.0 writes in their place (each line matched trimmed, indent kept). */
const COMMENTS: ReadonlyArray<{ was: readonly string[]; now: readonly string[] }> = [
  {
    was: [
      `// Not judged: tests and the tools' own configs (they never ship), and in a platform:web project the server half`,
      `// of SSR (src/server.ts, src/server/**), which runs only in Node — the blocks at the end of this config.`,
    ],
    now: [
      `// Not judged: tests and the tools' own configs (they never ship) and whatever \`NEVER_SHIPS.files\` adds, and in a`,
      `// platform:web project the server half of SSR (src/server.ts, src/server/**), which runs only in Node — the blocks`,
      `// at the end of this config. \`NEVER_SHIPS\`, above them, says what those files may additionally use.`,
    ],
  },
  {
    was: [`// Tests and the tools' own configs never ship: the firewall does not judge them (any project may reach any).`],
    now: [
      `// Tests and the tools' own configs never ship (nor does what \`NEVER_SHIPS.files\` adds): the firewall does not judge`,
      `// them, and \`NEVER_SHIPS\` says what else they may use.`,
    ],
  },
];

/** Replace each frozen comment run found verbatim (trimmed, consecutive lines); returns the text and what was not found. */
function rewriteComments(source: string): { source: string; missing: string[] } {
  const lines = source.split('\n');
  const missing: string[] = [];
  for (const { was, now } of COMMENTS) {
    const at = lines.findIndex((_, i) => was.every((line, k) => lines[i + k]?.trim() === line));
    if (at < 0) {
      missing.push(was[0]);
      continue;
    }
    const indent = /^[ \t]*/.exec(lines[at])![0];
    lines.splice(at, was.length, ...now.map((line) => indent + line));
  }
  return { source: lines.join('\n'), missing };
}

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
  `// Nor does it widen Nx's \`allowedExternalImports\`: a constraint that lists the only packages allowed still holds here.`,
  `const NEVER_SHIPS = { files: [], mayUse: [], allow: [] };`,
  `const neverShipsBoundaries = [`,
  `  ${severity},`,
  `  {`,
  `    ...moduleBoundaryOptions,`,
  `    allow: [...(moduleBoundaryOptions.allow ?? []), ...NEVER_SHIPS.allow],`,
  `    depConstraints: [`,
  `      ...(moduleBoundaryOptions.depConstraints ?? []).map((c) =>`,
  `        c.onlyDependOnLibsWithTags?.length ? { ...c, onlyDependOnLibsWithTags: [...c.onlyDependOnLibsWithTags, ...NEVER_SHIPS.mayUse] } : c,`,
  `      ),`,
  `      { sourceTag: '*', onlyDependOnLibsWithTags: ['*'] },`,
  `    ],`,
  `  },`,
  `];`,
];

export default async function scopeNeverShipsPolicy(tree: Tree): Promise<void> {
  if (!tree.exists(CONFIG)) return;
  const source = tree.read(CONFIG, 'utf8') ?? '';
  if (!hasPlatformFirewall(source)) return;

  const edit = adoptNeverShips(source, CONFIG, { testFiles: TEST_FILES, toolConfig: TOOL_CONFIG, names: NAMES, declaration });
  if ('refused' in edit) {
    reportToUpgrade(
      WHO,
      `${CONFIG} was left as it is: ${edit.refused}. Tests and tool configs are still held to the workspace's own constraints; ` +
        `to declare what they may use, add a \`NEVER_SHIPS\` policy by hand (see HOUSE.md → the platform firewall).`,
    );
    return;
  }
  for (const note of edit.notes) reportToUpgrade(WHO, `${CONFIG}: ${note}.`);
  if (!edit.changes.length) return;

  const comments = rewriteComments(edit.source);
  tree.write(CONFIG, comments.source);
  for (const change of edit.changes) logger.info(`[${WHO}] ${CONFIG}: ${change}.`);
  if (comments.missing.length < COMMENTS.length) logger.info(`[${WHO}] ${CONFIG}: rewrote the firewall's comments about tests and tool configs to say what NEVER_SHIPS does.`);
  for (const line of comments.missing) logger.warn(`[${WHO}] ${CONFIG}: the comment "${line}" was not found as the house wrote it, so it was left; if your config still says tests are not judged, it is out of date.`);
}
