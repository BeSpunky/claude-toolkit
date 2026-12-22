// STATE EVERY TEST TARGET, ONCE — the conversion a person asks for when they turn test inference off.
//
// OPT-IN, so it is a generator and no migration: inferring is as supported as stating.
//
// WHAT AN INFERRED TARGET IS is asked of the plugin that infers it: its own `createNodes` is called with its nx.json
// options over the files its include/exclude admit. Not the project graph: the graph's targets already have
// `targetDefaults` and the project's own configuration merged into them, and writing those back would freeze every
// workspace default into every project file. What is written is the plugin's target under the project's own keys,
// merged by Nx's own `mergeTargetConfigurations` — minus what a target default supplies, which keeps applying. The
// plugin's `metadata` (descriptions for Nx Console and help) is not written: it changes nothing that runs.
//
// EVERYTHING IS COMPUTED BEFORE ANYTHING IS WRITTEN, so a plugin that cannot be loaded or read leaves the tree alone.
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { type ProjectConfiguration, type TargetConfiguration, type Tree, getProjects, glob, logger, readJson, readNxJson } from '@nx/devkit';
import { chooseInferredKind, HOUSE_SETTINGS, inferredKindChoice } from '../_utils/house-settings';
import { pluginEntryMatches } from '../_utils/globs';
import { sameJson, updateJsonInPlace } from '../_utils/json-edits';
import { projectDefinitionFile, updateProjectConfigInPlace } from '../_utils/project-files';
import {
  type PluginEntry,
  type TargetOwner,
  TEST_ONLY_PLUGINS,
  defaultedKeys,
  isTestOnlyPlugin,
  nxInternals,
  pluginEntries,
  pluginOf,
  withoutDefaults,
} from '../_utils/test-targets';

const WHO = '[explicit-test-targets]';

type Targets = Record<string, TargetConfiguration>;

/** What the test plugins infer for one project root. */
interface Inferred {
  /** The test targets, by name. */
  tests: Targets;
  /** The file-by-file targets, with the parent that gathers them, by the parent's name. */
  ci: Map<string, { tests: string; parts: number }>;
}

interface CreateNodesContext {
  nxJsonConfiguration: unknown;
  workspaceRoot: string;
}
type CreateNodes = [
  string,
  (files: string[], options: unknown, context: CreateNodesContext) => Promise<Array<[string, { projects?: Record<string, { targets?: Targets }> }]>>,
];

function loadPlugin(tree: Tree, name: string): CreateNodes {
  let loaded: { createNodesV2?: CreateNodes; createNodes?: CreateNodes };
  try {
    const require = createRequire(join(tree.root, 'package.json'));
    loaded = require(require.resolve(name, { paths: [tree.root] }));
  } catch (error) {
    throw new Error(`${WHO} Could not load ${name}, which nx.json registers: ${(error as Error).message}. Install the workspace's dependencies, then run this again.`);
  }
  const createNodes = loaded.createNodesV2 ?? loaded.createNodes;
  if (!createNodes) throw new Error(`${WHO} ${name} exports no createNodes, so what it infers cannot be read. Nothing was changed.`);
  return createNodes;
}

/** Every test target the registered test plugins infer, by project root. */
async function inferredTests(tree: Tree, entries: PluginEntry[]): Promise<Map<string, Inferred>> {
  const roots = new Map<string, Inferred>();
  const context = { nxJsonConfiguration: readNxJson(tree) ?? {}, workspaceRoot: tree.root };
  for (const entry of entries) {
    const name = pluginOf(entry);
    const { options = {}, include, exclude } = typeof entry === 'string' ? {} : entry;
    const testName = (options[TEST_ONLY_PLUGINS[name].nameOption] as string | undefined) ?? 'test';
    const ciName = options.ciTargetName as string | undefined;
    const [pattern, createNodes] = loadPlugin(tree, name);
    const files = glob(tree, [pattern]).filter((file) => pluginEntryMatches(file, include, exclude)).sort();
    let results: Awaited<ReturnType<CreateNodes[1]>>;
    try {
      results = await createNodes(files, { ...options }, context);
    } catch (error) {
      throw new Error(`${WHO} ${name} could not read ${files.join(', ') || 'its files'}: ${(error as Error).message}. Nothing was changed.`);
    }
    for (const [, result] of results) {
      for (const [root, { targets = {} }] of Object.entries(result.projects ?? {})) {
        const found: Inferred = roots.get(root) ?? { tests: {}, ci: new Map() };
        let parts = 0;
        for (const [targetName, target] of Object.entries(targets)) {
          if (targetName === testName) {
            const { metadata: _metadata, ...stated } = target;
            // A second config file (or registration) for the same project: the later one over the earlier, as Nx merges.
            found.tests[testName] = found.tests[testName] ? nxInternals().mergeTargetConfigurations(stated, found.tests[testName]) : stated;
          } else if (ciName && targetName.startsWith(`${ciName}--`)) parts += 1;
          else if (targetName !== ciName) {
            throw new Error(
              `${WHO} ${name} infers a "${targetName}" target for ${root}, which is not a test target this knows, so its ` +
                `registration cannot be removed without losing that target. Nothing was changed. State that project's ` +
                `targets by hand (\`nx show project <name> --json\` shows what is inferred), or leave test inference on.`,
            );
          }
        }
        if (ciName && ciName in targets) found.ci.set(ciName, { tests: testName, parts });
        roots.set(root, found);
      }
    }
  }
  return roots;
}

/** The project's own target over the inferred one, as Nx merges them, leaving to `targetDefaults` what they supply. */
function statedTarget(
  tree: Tree,
  owner: TargetOwner,
  targetName: string,
  inferred: TargetConfiguration,
  own: TargetConfiguration | undefined,
): TargetConfiguration {
  let base = withoutDefaults(tree, targetName, inferred, owner);
  if (!own) return base;
  // A target of the project's own that names an executor cannot sit beside the `command` shorthand.
  const { command, ...rest } = base as TargetConfiguration & { command?: string };
  if (own.executor && command) base = { ...rest, executor: 'nx:run-commands', options: { ...rest.options, command } };
  const merged = nxInternals().mergeTargetConfigurations(own, base) as unknown as Record<string, unknown>;
  // Where a default supplies a key, the project's own value stays as authored (a "..." in it spreads the default).
  const supplied = defaultedKeys(tree, targetName, owner);
  for (const key of supplied.keys) if (key in own) merged[key] = (own as unknown as Record<string, unknown>)[key];
  return merged as TargetConfiguration;
}

/** Whether package.json's scripts make this target, over anything a plugin infers. */
function scriptTarget(tree: Tree, root: string, targetName: string): boolean {
  const path = root === '.' ? 'package.json' : `${root}/package.json`;
  if (!tree.exists(path)) return false;
  const manifest = readJson<{ scripts?: Record<string, string>; nx?: { includedScripts?: string[]; targets?: Targets } }>(tree, path);
  if (!manifest.scripts?.[targetName] || manifest.nx?.targets?.[targetName]) return false;
  return manifest.nx?.includedScripts?.includes(targetName) ?? true;
}

const runsSomething = (target: TargetConfiguration): boolean =>
  !!(target.executor || (target as { command?: unknown }).command || (target.options as { command?: unknown } | undefined)?.command);

/** Write one project's targets, and say in plain words what changed. */
function convertProject(tree: Tree, root: string, name: string, project: ProjectConfiguration, inferred: Inferred): void {
  const said: string[] = [];
  const writes: Targets = {};
  for (const [targetName, target] of Object.entries(inferred.tests)) {
    const own = project.targets?.[targetName];
    if (scriptTarget(tree, root, targetName)) {
      said.push(`\`${targetName}\` is your package.json script, which already won over the plugin — left as it is`);
      continue;
    }
    const next = statedTarget(tree, { name, root, tags: project.tags }, targetName, target, own);
    if (own && sameJson(own, next)) {
      said.push(`\`${targetName}\` was already stated by you — left as it is`);
      continue;
    }
    writes[targetName] = next;
    const command = (next as { command?: string }).command ?? (next.options as { command?: string } | undefined)?.command;
    said.push(
      `\`${targetName}\` is now written in ${projectDefinitionFile(tree, root).path}${command ? ` (runs \`${command}\` in ${root})` : ''}` +
        (own ? `, keeping what you had set (${Object.keys(own).join(', ')})` : ''),
    );
  }
  for (const [ciName, { tests, parts }] of inferred.ci) {
    const own = project.targets?.[ciName];
    const gone = `\`${ciName}\` and its ${parts} file-by-file target(s) are gone`;
    if (!own) said.push(gone);
    else if (runsSomething(own)) said.push(`the file-by-file targets are gone; your own \`${ciName}\` runs its own command — left as it is`);
    else if (own.dependsOn?.includes('...')) {
      // "..." stood for the file-by-file targets: every spec. Without them, every spec is what the whole test target runs.
      writes[ciName] = { ...own, dependsOn: own.dependsOn.flatMap((dep) => (dep === '...' ? [tests] : [dep])) };
      said.push(`your \`${ciName}\` depended on the file-by-file targets; it now depends on \`${tests}\`, so it still runs every spec (in one run, not file by file)`);
    } else said.push(`the file-by-file targets are gone; your own \`${ciName}\` did not depend on them — left as it is`);
  }
  if (Object.keys(writes).length) {
    updateProjectConfigInPlace(tree, root, (config) => {
      config.targets = { ...config.targets, ...writes };
    });
  }
  if (said.length) logger.info(`${WHO} ${name}: ${said.join('; ')}.`);
}

/** Drop the registrations, and the target defaults only the file-by-file targets could use. */
function retireFromNxJson(tree: Tree, ciNames: string[]): void {
  if (!tree.exists('nx.json')) return;
  const declared = [...getProjects(tree).values()].flatMap((project) => Object.keys(project.targets ?? {}));
  const unused = (key: string) => ciNames.some((ci) => key.startsWith(`${ci}--`) || (key === ci && !declared.includes(ci)));
  const removed: string[] = [];
  updateJsonInPlace<{ plugins?: PluginEntry[]; targetDefaults?: Record<string, unknown> }>(tree, 'nx.json', (nxJson) => {
    const gone = (nxJson.plugins ?? []).filter(isTestOnlyPlugin);
    if (gone.length) {
      nxJson.plugins = nxJson.plugins!.filter((entry) => !isTestOnlyPlugin(entry));
      removed.push(`the ${[...new Set(gone.map(pluginOf))].join(' and ')} plugin registration`);
    }
    // @nx/vite/plugin stays for build and serve. From Nx 23 it infers no test, so a test name left on it says nothing.
    for (const entry of nxJson.plugins ?? []) {
      if (typeof entry !== 'string' && entry.plugin === '@nx/vite/plugin' && entry.options?.testTargetName !== undefined) {
        delete entry.options.testTargetName;
        removed.push('the unused testTargetName on @nx/vite/plugin');
      }
    }
    for (const key of Object.keys(nxJson.targetDefaults ?? {}).filter(unused)) {
      delete nxJson.targetDefaults![key];
      removed.push(`targetDefaults["${key}"], which only the file-by-file targets used`);
    }
  });
  if (removed.length) logger.info(`${WHO} nx.json: removed ${removed.join('; ')}.`);
  // A target default that still depends on a removed one is not removed (it is the workspace's own), but it now waits on nothing.
  const targetDefaults = readJson<{ targetDefaults?: Record<string, unknown> }>(tree, 'nx.json').targetDefaults ?? {};
  for (const [key, value] of Object.entries(targetDefaults)) {
    const dependsOn = JSON.stringify((Array.isArray(value) ? value : [value]).map((entry) => (entry as { dependsOn?: unknown })?.dependsOn));
    const stale = ciNames.filter((ci) => new RegExp(`"\\^?${ci.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:--[^"]*)?"`).test(dependsOn));
    if (stale.length) {
      logger.warn(
        `${WHO} nx.json: targetDefaults["${key}"] still depends on ${stale.map((ci) => `\`${ci}\``).join(', ')}, which most ` +
          `projects no longer have — point it at the test target instead.`,
      );
    }
  }
}

const UNSEARCHED = new Set(['node_modules', 'dist', 'docs', 'tmp', 'coverage', 'nx.json']);
const SEARCHED_DOT_FOLDERS = new Set(['.github', '.circleci', '.husky', '.gitlab-ci.yml']);
const TEXT = /\.(?:json|ya?ml|sh|[cm]?[jt]s)$|^(?:Dockerfile|Makefile)$/;

/** The files that still name a removed target — a pipeline calling it would now run nothing, and say nothing. */
function filesNaming(tree: Tree, targetName: string): string[] {
  const word = new RegExp(`(?<![\\w-])${targetName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w])`);
  const found: string[] = [];
  const walk = (dir: string): void => {
    for (const child of tree.children(dir)) {
      if (UNSEARCHED.has(child) || (child.startsWith('.') && !SEARCHED_DOT_FOLDERS.has(child))) continue;
      const path = dir ? `${dir}/${child}` : child;
      if (!tree.isFile(path)) walk(path);
      else if (TEXT.test(child) && word.test(tree.read(path, 'utf8') ?? '')) found.push(path);
    }
  };
  walk('');
  return found.sort();
}

export default async function explicitTestTargetsGenerator(tree: Tree): Promise<void> {
  const entries = pluginEntries(tree).filter(isTestOnlyPlugin);
  if (!entries.length && inferredKindChoice(tree, 'test') === false) {
    logger.info(`${WHO} Nothing to convert: no plugin infers tests here, and ${HOUSE_SETTINGS} already says test targets are stated.`);
    retireFromNxJson(tree, []);
    return;
  }
  if (!entries.length) {
    logger.info(`${WHO} No test plugin (${Object.keys(TEST_ONLY_PLUGINS).join(', ')}) is registered in nx.json, so no project had an inferred test target to state.`);
  }

  const roots = await inferredTests(tree, entries);
  const byRoot = new Map([...getProjects(tree)].map(([name, project]) => [project.root || '.', { name, project }]));
  const unknown = [...roots].filter(([root, found]) => !byRoot.has(root) && Object.keys(found.tests).length).map(([root]) => root);
  if (unknown.length) {
    throw new Error(`${WHO} Tests are inferred for ${unknown.join(', ')}, but no project is defined there that this can write to. Give each a project.json, then run this again. Nothing was changed.`);
  }

  for (const [root, inferred] of [...roots].sort(([a], [b]) => a.localeCompare(b))) {
    const at = byRoot.get(root);
    if (at) convertProject(tree, root, at.name, at.project, inferred);
  }
  const ciNames = [...new Set([...roots.values()].flatMap((found) => [...found.ci.keys()]))];
  retireFromNxJson(tree, ciNames);
  if (chooseInferredKind(tree, 'test', false)) {
    logger.info(`${WHO} ${HOUSE_SETTINGS}: inferTargets.test is false — projects the house creates from now on state their test target.`);
  }
  for (const ci of ciNames) {
    const naming = filesNaming(tree, ci);
    if (naming.length) {
      logger.warn(
        `${WHO} "${ci}" is still named in: ${naming.join(', ')}. Most projects no longer have that target, so a run of it skips them ` +
          `without failing — point those at the test target instead (it runs each project's specs in one run, so CI no ` +
          `longer spreads them file by file across agents).`,
      );
    }
  }
}
