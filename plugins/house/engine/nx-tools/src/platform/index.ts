// The platform boundary's public surface — see ./platform (the concept), ./externals (which packages are bound to
// one platform), ./imports (how imports are read), ./scopes (which files are judged, and as what), ./classify
// (inference), ./firewall (the ESLint rule).
import { type Tree, logger } from '@nx/devkit';
import { type Platform, setProjectPlatform, platformTag } from './platform';
import { type Classification, classifyWorkspace, violations } from './classify';
import { type PlatformExternals, tableExternals, withDeclared } from './externals';
import { workspaceStacks } from '../adapters/workspace';
import { FIREWALL_CONFIG, addFirewallBans, firewallSnippet, hasPlatformFirewall, insertPlatformFirewall, readDeclaredBans, recordStacks, recordedStacks } from './firewall';
import { PLATFORM_SYNC, registerPlatformSync } from './sync';
import { ESLINT_CONFIGS } from '../generators/_utils/lint-inference';
import { nxInvocation } from '../generators/_utils/nx-host';
import { reportToUpgrade } from '../generators/_utils/upgrade-report';
import { declaredSpec } from '../generators/_utils/dependencies';

export * from './platform';
export { matchesExternal, isNodeBuiltin, type PlatformExternals, type DeclaredBans } from './externals';
export { classifyWorkspace, holdsCode, isCodeProject, violations, type Classification, type Violation } from './classify';
export {
  addFirewallBans,
  upgradePlatformFirewall,
  readDeclaredBans,
  readNeverShips,
  adoptNeverShips,
  type NeverShipsShapes,
  hasPlatformFirewall,
  firewallSnippet,
  bannedFor,
  guidance,
  RULE as PLATFORM_RULE,
  type FirewallEdit,
} from './firewall';
export { scopeOf, type FileScope } from './scopes';
export { registerPlatformSync, PLATFORM_SYNC } from './sync';

export { FIREWALL_CONFIG };

/**
 * The platform-bound packages as THIS workspace declares them: the table (./externals), plus whatever the project's
 * own firewall bans — so the classifier never calls a project `shared` that the config's own lists then fail.
 */
export function platformExternals(tree: Tree): PlatformExternals {
  // Each stack names its own framework (Angular: `@angular/*`), whatever capabilities the workspace wears.
  const table = tableExternals(workspaceStacks(tree).flatMap((stack) => stack.webOnlyImports));
  if (!tree.exists(FIREWALL_CONFIG)) return table;
  return withDeclared(table, readDeclaredBans(tree.read(FIREWALL_CONFIG, 'utf8') ?? '', FIREWALL_CONFIG));
}

/** The one-line command that classifies a project, as this repo runs Nx. */
export const platformCommand = (nx: string, project: string, platform?: Platform | string): string =>
  `${nx} g @bespunky/nx-tools:platform ${project}${platform ? ` --platform=${platform}` : ''}`;

export interface ClassifyReport {
  tagged: Array<{ project: string; platform: Platform }>;
  /** Code projects left without a platform: mixed, or nothing binds them to one — each reported with the command. */
  unresolved: string[];
}

/**
 * Give this workspace the platform firewall — the Nx floor's step (generators/platform-firewall) on every run, and a
 * backstop in each capability that brings a second platform (Firebase's Cloud Functions, a database driver that must
 * never reach a browser bundle). Best-effort, and safe on every run:
 *   - no root ESLint config: nothing to write into, so nothing happens — lint is what enforces the firewall;
 *   - a root ESLint config under another name: the firewall has a single home, so none is written, and the log says so
 *     (silent once that config carries a firewall of its own);
 *   - a config that does not use @nx/eslint-plugin, in a workspace that does not declare it: none is written (its import
 *     could not resolve), and the log says what to declare;
 *   - a config it cannot edit safely: left alone, the reason put on the upgrade's attention list and a snippet to paste
 *     logged;
 *   - the firewall arriving: it comes over projects nobody classified, so they are classified in the same act
 *     (evidence only, every inference reported, what nothing settles left for a human; when there were any, one line
 *     on the upgrade's attention list says so — lint holds them to it from now on), and the sync generator that
 *     classifies the projects created later on `nx sync` is registered (generators/platform-sync);
 *   - an EXISTING firewall is project state, whichever capability brought it: never re-written here, so a second
 *     capability asking is a no-op. It only gains what a stack it has not met yet bans (`ensureStackBans`), and its sync
 *     generator stays registered — the house's key, which the firewall's own guidance names, and which a firewall pasted
 *     by hand (what a refusal asks for) never got. (The 0.49 shape is migration 0.50.0's to upgrade.)
 *
 * @param who the generator asking — for the log.
 */
export function ensurePlatformFirewall(tree: Tree, who: string): void {
  const nx = nxInvocation(tree).command;
  if (!tree.exists(FIREWALL_CONFIG)) {
    const other = ESLINT_CONFIGS.find((file) => tree.exists(file));
    // One the project added by hand (what this warning asks for) is its own, and silences it.
    if (other && !hasPlatformFirewall(tree.read(other, 'utf8') ?? '')) {
      logger.warn(
        `[${who}] No platform firewall: it is written only into ${FIREWALL_CONFIG}, and this workspace's ESLint config is ${other}, so nothing keeps server code out of a browser bundle. ` +
          `Add it there by hand, then classify every project (${platformCommand(nx, '<project>')}):\n` +
          firewallSnippet(platformExternals(tree), nx),
      );
    }
    return;
  }
  if (hasPlatformFirewall(tree.read(FIREWALL_CONFIG, 'utf8') ?? '')) {
    ensureStackBans(tree, who);
    if (registerPlatformSync(tree)) logger.info(`[${who}] nx.json: registered ${PLATFORM_SYNC} as a global sync generator — \`${nx} sync\`, which the firewall's guidance names, classifies new projects.`);
    return;
  }
  const source = tree.read(FIREWALL_CONFIG, 'utf8') ?? '';
  // The firewall is a rule of @nx/eslint-plugin: written into a config that neither uses the plugin nor has it declared,
  // its import cannot resolve and ESLint cannot load the config at all — worse than no firewall.
  if (!/['"]@nx\/eslint-plugin['"]/.test(source) && declaredSpec(tree, '@nx/eslint-plugin') === undefined) {
    logger.warn(
      `[${who}] No platform firewall: ${FIREWALL_CONFIG} does not use @nx/eslint-plugin and the workspace does not declare it, so the firewall's rule could not load. ` +
        `Declare @nx/eslint-plugin at the workspace's Nx version (a devDependency), and the next upgrade writes the firewall.`,
    );
    return;
  }
  const externals = platformExternals(tree);
  const edit = insertPlatformFirewall(source, FIREWALL_CONFIG, externals, nx);
  if ('refused' in edit) {
    reportToUpgrade(
      who,
      `Did not insert the platform firewall into ${FIREWALL_CONFIG}: ${edit.refused}. Nothing keeps server code out of a browser bundle ` +
        `until it is added by hand (the snippet follows in the log), then every project classified (${platformCommand(nx, '<project>')}).`,
    );
    logger.warn(firewallSnippet(externals, nx));
    return;
  }
  if (!edit.changes.length) return;
  tree.write(FIREWALL_CONFIG, withStacksRecorded(edit.source, tree));
  for (const change of edit.changes) logger.info(`[${who}] ${FIREWALL_CONFIG}: ${change}.`);
  for (const note of edit.notes) logger.warn(`[${who}] ${FIREWALL_CONFIG}: ${note}.`);
  registerPlatformSync(tree);
  const report = classifyUntaggedProjects(tree, { who, nx, externals });
  if (report.tagged.length || report.unresolved.length) {
    reportToUpgrade(
      who,
      `${FIREWALL_CONFIG} gained the platform firewall: lint now holds every code project to one platform tag. ` +
        (report.tagged.length ? `Classified from their evidence: ${report.tagged.map((t) => `${t.project} → ${platformTag(t.platform)}`).join(', ')}. ` : '') +
        (report.unresolved.length ? `Left without one (lint fails every tagged project that imports them): ${report.unresolved.join(', ')} — ${platformCommand(nx, '<project>', '<web|server|shared>')}. ` : '') +
        `Each reason is in the log above.`,
    );
  }
}

/** The stacks this workspace wears that ban anything: a stack with an empty list has nothing to give a firewall. */
const banningStacks = (tree: Tree) => workspaceStacks(tree).filter((stack) => stack.webOnlyImports.length);

/** A new firewall holds every worn stack's bans already (`platformExternals`), so it starts out having met them. */
function withStacksRecorded(source: string, tree: Tree): string {
  const stacks = banningStacks(tree).map((stack) => stack.id);
  return stacks.length ? recordStacks(source, stacks) : source;
}

/**
 * An existing firewall meeting a stack it has not been given: what that stack bans is added to the two constraints that
 * ban web-only packages, additively, once. The record is what makes it once: a project that removes one of those bans
 * afterwards has decided, and a later upgrade must not put it back. A firewall from before the record cannot say, so
 * on its first run a ban it removed comes back, reported, and then stays removed.
 *
 * WHAT THIS IS NOT: a way to move a stack's LIST. Once met, a stack is never read here again, so a change to its
 * `webOnlyImports` owes a rung like any change to the table (tools/test-generators, platform-firewall-seam).
 */
function ensureStackBans(tree: Tree, who: string): void {
  const source = tree.read(FIREWALL_CONFIG, 'utf8') ?? '';
  const recorded = recordedStacks(source);
  const met = banningStacks(tree).filter((stack) => !recorded.includes(stack.id));
  if (!met.length) return;
  const bans = [...new Set(met.flatMap((stack) => stack.webOnlyImports))];
  const edit = addFirewallBans(source, FIREWALL_CONFIG, { server: bans, shared: bans });
  const stacks = met.map((stack) => stack.id).join(', ');
  if ('refused' in edit) {
    logger.warn(`[${who}] ${FIREWALL_CONFIG} was left as it is: ${edit.refused}. For ${stacks}, ban these from platform:server and platform:shared by hand: ${bans.join(', ')}.`);
    return;
  }
  tree.write(FIREWALL_CONFIG, recordStacks(edit.source, [...recorded, ...met.map((stack) => stack.id)]));
  for (const change of edit.changes) logger.info(`[${who}] ${FIREWALL_CONFIG}: ${change}, for ${stacks}. If you removed one on purpose, remove it again: it stays removed from here on.`);
  for (const note of edit.notes) logger.warn(`[${who}] ${FIREWALL_CONFIG}: ${note}.`);
}

/** Why a project was left without a platform, as one sentence. */
export function unresolvedReason(entry: Classification): string {
  if (entry.platform === null) return `it mixes web and server code — ${entry.evidence.join('; ')}`;
  return entry.evidence.length
    ? `its evidence does not settle a platform — ${entry.evidence.join('; ')}`
    : `nothing in it binds it to a platform — and that is the absence of evidence, not proof it runs anywhere`;
}

/**
 * Classify every code project that carries no `platform:` tag — the act that makes a firewall arriving over existing
 * projects truthful. Tags each one the evidence (or, for an application, its stack) settles, and REPORTS: every
 * inference with its reason, every project it could not place with the command that states its platform, every
 * application import lint will flag, and every existing dependency the firewall fails on — with what to do. Tooling
 * (no code a product runs — ./classify) is left untagged.
 */
export function classifyUntaggedProjects(tree: Tree, options: { who: string; nx: string; externals: PlatformExternals }): ClassifyReport {
  const { who, nx, externals } = options;
  const classified = classifyWorkspace(tree, externals);
  const report: ClassifyReport = { tagged: [], unresolved: [] };
  const wrong = (project: string) => platformCommand(nx, project, '<web|server|shared>');
  for (const entry of [...classified.values()].sort((a, b) => a.project.localeCompare(b.project))) {
    if (entry.declared || entry.basis === 'tooling') continue;
    if (!entry.platform) {
      report.unresolved.push(entry.project);
      logger.warn(
        `[${who}] Left \`${entry.project}\` without a platform: ${unresolvedReason(entry)}. Until it has one, lint fails every ` +
          `tagged project that imports it. ${entry.platform === null ? 'Split it, or state its platform' : 'State it'}: ${wrong(entry.project)}`,
      );
      continue;
    }
    try {
      setProjectPlatform(tree, entry.project, entry.platform);
    } catch (error) {
      report.unresolved.push(entry.project);
      logger.warn(`[${who}] Could not tag \`${entry.project}\` ${platformTag(entry.platform)}: ${(error as Error).message} Add the tag where the project is defined.`);
      continue;
    }
    report.tagged.push({ project: entry.project, platform: entry.platform });
    logger.info(`[${who}] Classified \`${entry.project}\` ${platformTag(entry.platform)} — ${entry.evidence.join('; ')}. Wrong? ${wrong(entry.project)}`);
    if (entry.conflicts.length) {
      logger.warn(
        `[${who}] \`${entry.project}\` runs as ${platformTag(entry.platform)}, but ${entry.conflicts.join('; ')} — lint reports these. Move that code ` +
          `into a project of its platform (an SSR app's server code belongs in src/server.ts or src/server/**, which the firewall treats as server code).`,
      );
    }
  }
  for (const leak of violations(classified)) {
    const target = leak.dependencyPlatform ? platformTag(leak.dependencyPlatform) : 'no platform';
    logger.warn(
      `[${who}] \`${leak.project}\` (${platformTag(leak.platform)}) imports \`${leak.dependency}\` (${target}) — the platform firewall ` +
        `fails lint there. ${leak.dependencyPlatform ? `Move what ${leak.project} needs into a ${leak.platform === 'shared' ? 'shared' : `${leak.platform} or shared`} library, or re-classify one of them` : `Classify ${leak.dependency}`} ` +
        `(${wrong(leak.dependencyPlatform ? '<project>' : leak.dependency)}).`,
    );
  }
  return report;
}
