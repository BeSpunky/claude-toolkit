// A TEST TARGET, STATED — what a project that turned test inference off (./target-inference) declares instead.
//
// TWO WRITERS. `explicit-test-targets` converts a workspace's inferred targets, taking each one from the plugin that
// infers it. The stack adapters keep a NEW project explicit (`statingTestTarget`): @nx/vitest's configuration
// generator registers its plugin whatever it is asked (no `addPlugin` option on the @nx/js and @nx/angular
// generators that call it reaches that), and the files it writes exist only in the Tree, where no plugin can read
// them — so the registration is taken back out and the target is stated from what the generator wrote.
//
// NX'S PRECEDENCE is inferred < nx.json `targetDefaults` < the project's own. A stated target therefore leaves out
// whatever a target default supplies (`withoutDefaults`), or it would override the workspace's own default.
import { createRequire } from 'node:module';
import { type TargetConfiguration, type Tree, getProjects, readJson } from '@nx/devkit';
import { updateJsonInPlace, sameJson } from './json-edits';
import { updateProjectConfigInPlace } from './project-files';
import { infersTargets } from './target-inference';

/** The plugins that infer nothing but tests, with the option naming their target. */
export const TEST_ONLY_PLUGINS: Readonly<Record<string, { nameOption: string }>> = {
  '@nx/vitest': { nameOption: 'testTargetName' },
  '@nx/jest/plugin': { nameOption: 'targetName' },
};

export type PluginEntry = string | { plugin: string; options?: Record<string, unknown>; include?: string[]; exclude?: string[] };

export const pluginOf = (entry: PluginEntry): string => (typeof entry === 'string' ? entry : entry.plugin);

export const isTestOnlyPlugin = (entry: PluginEntry): boolean => Object.hasOwn(TEST_ONLY_PLUGINS, pluginOf(entry));

export const pluginEntries = (tree: Tree): PluginEntry[] =>
  tree.exists('nx.json') ? (readJson<{ plugins?: PluginEntry[] }>(tree, 'nx.json').plugins ?? []) : [];

/** Nx's own modules, resolved through @nx/devkit — the copy Nx itself loads (see ./globs). */
export function nxInternals(): {
  mergeTargetConfigurations: (target: TargetConfiguration, base?: TargetConfiguration) => TargetConfiguration;
  readTargetDefaultsForTarget: (name: string, defaults: unknown, executor?: string) => TargetConfiguration | null;
} {
  return createRequire(require.resolve('@nx/devkit/package.json'))('nx/src/devkit-internals');
}

/** The keys nx.json `targetDefaults` supplies to a command target of this name — top-level, and inside `options`. */
export function defaultedKeys(tree: Tree, targetName: string): { keys: string[]; options: string[] } {
  const defaults = tree.exists('nx.json') ? readJson<{ targetDefaults?: unknown }>(tree, 'nx.json').targetDefaults : undefined;
  const found = nxInternals().readTargetDefaultsForTarget(targetName, defaults, 'nx:run-commands');
  // A default for another executor never merges with a command target.
  if (!found || (found.executor && found.executor !== 'nx:run-commands')) return { keys: [], options: [] };
  return {
    keys: Object.keys(found).filter((key) => key !== 'options' && key !== 'configurations'),
    options: Object.keys(found.options ?? {}),
  };
}

/** `target` without what a target default of its name already says. */
export function withoutDefaults(tree: Tree, targetName: string, target: TargetConfiguration): TargetConfiguration {
  const supplied = defaultedKeys(tree, targetName);
  const next: Record<string, unknown> = { ...target };
  for (const key of supplied.keys) delete next[key];
  if (next.options) {
    const options = { ...(next.options as Record<string, unknown>) };
    for (const key of supplied.options) delete options[key];
    if (Object.keys(options).length) next.options = options;
    else delete next.options;
  }
  return next as TargetConfiguration;
}

/**
 * Whether a target only runs a runner on the config file in the project's root — so it behaves as the inferred one
 * does: it reads that config, and finds every spec under the project.
 */
export function runsRunnerFromItsConfig(target: TargetConfiguration | undefined): boolean {
  if (!target || (target.executor && target.executor !== 'nx:run-commands')) return false;
  const command = (target as { command?: unknown }).command ?? (target.options as { command?: unknown } | undefined)?.command;
  return typeof command === 'string' && /^(?:vitest(?: run)?|jest)$/.test(command);
}

const RUNNERS = [
  { runner: 'vitest', command: 'vitest', configs: ['vitest.config', 'vite.config'] },
  { runner: 'jest', command: 'jest', configs: ['jest.config'] },
] as const;
const EXTENSIONS = ['mts', 'ts', 'cts', 'mjs', 'js', 'cjs'];

/** The target a newly generated project at `root` states, from the runner config it was given; none without one. */
function statedTestTarget(tree: Tree, root: string): TargetConfiguration | undefined {
  const found = RUNNERS.find(({ configs }) => configs.some((config) => EXTENSIONS.some((ext) => tree.exists(`${root}/${config}.${ext}`))));
  if (!found) return undefined;
  const namedInputs = readJson<{ namedInputs?: Record<string, unknown> }>(tree, 'nx.json').namedInputs ?? {};
  return {
    command: found.command,
    options: { cwd: root },
    cache: true,
    inputs: ['default', 'production' in namedInputs ? '^production' : '^default', { externalDependencies: [found.runner] }, { env: 'CI' }],
    outputs: ['{workspaceRoot}/coverage/{projectRoot}'],
  } as TargetConfiguration;
}

/**
 * Run the generator that creates the project at `directory` so that, where this workspace states its test targets,
 * the project is born with an explicit one and no test plugin is registered for it. Where targets are inferred,
 * just runs it.
 */
export async function statingTestTarget<T>(tree: Tree, directory: string, generate: () => Promise<T>): Promise<T> {
  if (infersTargets(tree, 'test')) return generate();
  const before = pluginEntries(tree);
  const result = await generate();
  restoreTestPlugins(tree, before);
  const root = directory.replace(/^\.\/|\/+$/g, '');
  const project = [...getProjects(tree).values()].find((candidate) => candidate.root === root);
  // An explicit target of the generator's own (an executor such as @angular/build:unit-test) is already what is wanted.
  if (!project || project.targets?.test) return result;
  const target = statedTestTarget(tree, root);
  if (target) {
    updateProjectConfigInPlace(tree, root, (config) => {
      config.targets = { ...config.targets, test: withoutDefaults(tree, 'test', target) };
    });
  }
  return result;
}

/** Put the test plugins' registrations back to what they were; every other plugin keeps what the generator did. */
function restoreTestPlugins(tree: Tree, before: PluginEntry[]): void {
  const after = pluginEntries(tree);
  if (sameJson(before.filter(isTestOnlyPlugin), after.filter(isTestOnlyPlugin))) return;
  const next = after.filter((entry) => !isTestOnlyPlugin(entry));
  before.forEach((entry, index) => {
    if (isTestOnlyPlugin(entry)) next.splice(Math.min(index, next.length), 0, entry);
  });
  updateJsonInPlace<{ plugins?: PluginEntry[] }>(tree, 'nx.json', (nxJson) => {
    nxJson.plugins = next;
  });
}
