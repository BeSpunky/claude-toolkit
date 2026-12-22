// WHAT AN INFERRED TEST TARGET IS, asked of the plugin that infers it, and the target a project states in its place —
// the one derivation behind both writers of a stated target: the `explicit-test-targets` conversion, and the project
// the house creates where targets are stated (./stating-test-target).
//
// The plugin's own `createNodes` is called with its nx.json options over the files its include/exclude admit. Not the
// project graph: the graph's targets already have `targetDefaults` and the project's own configuration merged into them,
// and writing those back would freeze every workspace default into every project file. What is stated is the plugin's
// target (its inputs, outputs and env) under the project's own keys, merged by Nx's own `mergeTargetConfigurations` —
// minus what a target default supplies, which keeps applying. The plugin's `metadata` (descriptions for Nx Console and
// help) is not written: it changes nothing that runs.
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { type TargetConfiguration, type Tree, glob, readNxJson } from '@nx/devkit';
import { pluginEntryMatches } from './globs';
import {
  type PluginEntry,
  type TargetOwner,
  TEST_ONLY_PLUGINS,
  defaultedKeys,
  nxInternals,
  pluginOf,
  withoutDefaults,
} from './test-targets';

type Targets = Record<string, TargetConfiguration>;

/** What the test plugins infer for one project root. */
export interface Inferred {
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

function loadPlugin(tree: Tree, name: string, who: string): CreateNodes {
  let loaded: { createNodesV2?: CreateNodes; createNodes?: CreateNodes };
  try {
    const require = createRequire(join(tree.root, 'package.json'));
    loaded = require(require.resolve(name, { paths: [tree.root] }));
  } catch (error) {
    throw new Error(`${who} Could not load ${name}, which nx.json registers: ${(error as Error).message}. Install the workspace's dependencies, then run this again.`);
  }
  const createNodes = loaded.createNodesV2 ?? loaded.createNodes;
  if (!createNodes) throw new Error(`${who} ${name} exports no createNodes, so what it infers cannot be read. Nothing was changed.`);
  return createNodes;
}

/**
 * Every test target `entries` (test-only plugin registrations) infer, by project root. `find` is where a plugin's config
 * files are looked for: the whole workspace unless the caller knows better (a project written this very run, which Nx's
 * cached file index has not seen).
 */
export async function inferredTests(
  tree: Tree,
  entries: PluginEntry[],
  who: string,
  find: (pattern: string) => string[] = (pattern) => glob(tree, [pattern]),
): Promise<Map<string, Inferred>> {
  const roots = new Map<string, Inferred>();
  const context = { nxJsonConfiguration: readNxJson(tree) ?? {}, workspaceRoot: tree.root };
  for (const entry of entries) {
    const name = pluginOf(entry);
    const { options = {}, include, exclude } = typeof entry === 'string' ? {} : entry;
    const testName = (options[TEST_ONLY_PLUGINS[name].nameOption] as string | undefined) ?? 'test';
    const ciName = options.ciTargetName as string | undefined;
    const [pattern, createNodes] = loadPlugin(tree, name, who);
    const files = find(pattern).filter((file) => pluginEntryMatches(file, include, exclude)).sort();
    let results: Awaited<ReturnType<CreateNodes[1]>>;
    // From the workspace root, as Nx runs a plugin: @nx/vitest resolves the specs it splits against the working directory.
    const cwd = process.cwd();
    try {
      if (files.length) process.chdir(tree.root);
      results = await createNodes(files, { ...options }, context);
    } catch (error) {
      throw new Error(`${who} ${name} could not read ${files.join(', ') || 'its files'}: ${(error as Error).message}. Nothing was changed.`);
    } finally {
      process.chdir(cwd);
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
              `${who} ${name} infers a "${targetName}" target for ${root}, which is not a test target this knows, so its ` +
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
export function statedTarget(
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
