// A NEW PROJECT, born with its test target stated — where this workspace states them (./target-inference).
//
// @nx/vitest's configuration generator registers its plugin whatever it is asked (no `addPlugin` option on the @nx/js
// and @nx/angular generators that call it reaches that), so the registration is taken back out. What it would have
// inferred is still asked of the plugin itself (./inferred-test-targets) — which reads files on disk, with the runner
// installed, and neither is true while the generator runs on the Tree. So it is stated in the generator's own
// after-install callback, from the registration that was taken out. A registration is only gone for good once the target
// it stood for is stated: where that fails, it is put back, and the project's tests keep running by inference.
import { type GeneratorCallback, type Tree, formatFiles, getProjects, logger, visitNotIgnoredFiles } from '@nx/devkit';
import { FsTree, flushChanges } from 'nx/src/generators/tree';
import { matchesGlob } from './globs';
import { inferredTests, statedTarget } from './inferred-test-targets';
import { sameJson, updateJsonInPlace } from './json-edits';
import { updateProjectConfigInPlace } from './project-files';
import { infersTargets } from './target-inference';
import { type PluginEntry, type TargetOwner, TEST_ONLY_PLUGINS, isTestOnlyPlugin, pluginEntries, pluginOf } from './test-targets';

const WHO = '[house]';

/** The test plugin that would infer for a runner config the generator wrote, where it registered none itself. */
const BY_CONFIG = [
  { plugin: '@nx/vitest', configs: ['vitest.config', 'vite.config'] },
  { plugin: '@nx/jest/plugin', configs: ['jest.config'] },
];
const EXTENSIONS = ['mts', 'ts', 'cts', 'mjs', 'js', 'cjs'];

/**
 * Run the generator that creates the project at `directory` so that, where this workspace states its test targets,
 * the project is born with an explicit one and no test plugin is registered for it. Where targets are inferred,
 * just runs it. The callback returned includes the generator's own: run it, after the Tree is written.
 */
export async function statingTestTarget(
  tree: Tree,
  directory: string,
  generate: () => Promise<GeneratorCallback | void>,
): Promise<GeneratorCallback | void> {
  if (infersTargets(tree, 'test')) return generate();
  const before = pluginEntries(tree);
  const install = await generate();
  const registered = pluginEntries(tree).filter(
    (entry) => isTestOnlyPlugin(entry) && !before.some((old) => sameJson(old, entry)),
  );
  const root = directory.replace(/^\.\/|\/+$/g, '');
  const found = [...getProjects(tree)].find(([, candidate]) => candidate.root === root);
  if (!found) {
    unstated(root, 'no project was created at that root', registered);
    return install;
  }
  restoreTestPlugins(tree, before);
  const [name, project] = found;
  // An explicit target of the generator's own (an executor such as @angular/build:unit-test) is already what is wanted.
  if (project.targets?.test) return install;
  const entries = registered.length
    ? registered
    : BY_CONFIG.filter(({ configs }) => configs.some((config) => EXTENSIONS.some((ext) => tree.exists(`${root}/${config}.${ext}`))))
        .slice(0, 1)
        .map(({ plugin }) => ({ plugin, options: { [TEST_ONLY_PLUGINS[plugin].nameOption]: 'test' } }));
  if (!entries.length) {
    unstated(root, `no ${BY_CONFIG.flatMap(({ configs }) => configs).join('/')} config was generated there`, registered);
    return install;
  }
  const owner: TargetOwner = { name, root, tags: project.tags };
  return async () => {
    try {
      await install?.();
    } catch (error) {
      keepRegistered(tree.root, registered);
      throw error;
    }
    try {
      await stateFromPlugin(tree.root, owner, entries);
    } catch (error) {
      // The project is already written; failing the whole run now would leave it half reported.
      keepRegistered(tree.root, registered);
      unstated(owner.root, (error as Error).message.replace(`${WHO} `, '').replace(/\.?\s*Nothing was changed\./, ''), registered);
    }
  };
}

/** Ask `entries` what they infer for the project now on disk, and write it into its project file as `test`. */
async function stateFromPlugin(workspaceRoot: string, owner: TargetOwner, entries: PluginEntry[]): Promise<void> {
  const disk = new FsTree(workspaceRoot, false);
  // Listed from the folder itself: Nx indexed the workspace's files before this project was written.
  const files: string[] = [];
  visitNotIgnoredFiles(disk, owner.root, (file) => files.push(file));
  const inferred = (await inferredTests(disk, entries, WHO, (pattern) => files.filter((file) => matchesGlob(file, pattern)))).get(owner.root);
  const testName = entries.map((entry) => (typeof entry === 'string' ? undefined : entry.options?.[TEST_ONLY_PLUGINS[pluginOf(entry)].nameOption]))[0];
  const target = inferred?.tests[(testName as string | undefined) ?? 'test'];
  if (!target) throw new Error(`${entries.map(pluginOf).join(' and ')} infers no test target there`);
  updateProjectConfigInPlace(disk, owner.root, (config) => {
    config.targets = { ...config.targets, test: statedTarget(disk, owner, 'test', target, undefined) };
  });
  await formatFiles(disk);
  flushChanges(workspaceRoot, disk.listChanges());
}

/** Say that no target was stated, and what runs the project's tests instead. `kept` is the registration left for that. */
function unstated(root: string, why: string, kept: PluginEntry[]): void {
  const instead = kept.length
    ? `so no test target is stated for it. The ${kept.map(pluginOf).join(' and ')} registration is LEFT in nx.json, so its ` +
      'tests run by inference although this workspace states test targets ("inferTargets": { "test": false }). Add a ' +
      '`test` target to its project file by hand, then remove that registration.'
    : 'so no test target is stated for it and none is inferred (this workspace states test targets: "inferTargets": ' +
      '{ "test": false }). Add a `test` target to its project file by hand.';
  logger.warn(`[house] ${root}: ${why}, ${instead}`);
}

/** Write back to disk the registrations the generator made, which were taken out of its Tree. */
function keepRegistered(workspaceRoot: string, registered: PluginEntry[]): void {
  if (!registered.length) return;
  const disk = new FsTree(workspaceRoot, false);
  // Over the same plugin and file set, the generator's entry replaces the one it modified.
  const scope = (entry: PluginEntry): unknown =>
    typeof entry === 'string' ? [entry] : [entry.plugin, entry.include, entry.exclude];
  updateJsonInPlace<{ plugins?: PluginEntry[] }>(disk, 'nx.json', (nxJson) => {
    const others = (nxJson.plugins ?? []).filter((entry) => !registered.some((kept) => sameJson(scope(entry), scope(kept))));
    nxJson.plugins = [...others, ...registered];
  });
  flushChanges(workspaceRoot, disk.listChanges());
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
