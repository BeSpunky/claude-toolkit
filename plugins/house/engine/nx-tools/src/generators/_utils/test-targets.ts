// A TEST TARGET, STATED — what a project that turned test inference off (./target-inference) declares instead.
//
// TWO WRITERS, one derivation (./inferred-test-targets): `explicit-test-targets` converts a workspace's inferred
// targets, and the stack adapters keep a NEW project explicit (./stating-test-target). This module is what both, and
// the generators that read a stated target, share.
//
// NX'S PRECEDENCE is inferred < nx.json `targetDefaults` < the project's own. A stated target therefore leaves out
// whatever a target default supplies (`withoutDefaults`), or it would override the workspace's own default.
import { createRequire } from 'node:module';
import { type TargetConfiguration, type Tree, readJson } from '@nx/devkit';

/** The plugins that infer nothing but tests, with the option naming their target. */
export const TEST_ONLY_PLUGINS: Readonly<Record<string, { nameOption: string }>> = {
  '@nx/vitest': { nameOption: 'testTargetName' },
  '@nx/jest/plugin': { nameOption: 'targetName' },
};

export type PluginEntry = string | { plugin: string; options?: Record<string, unknown>; include?: string[]; exclude?: string[] };

export const pluginOf = (entry: PluginEntry): string => (typeof entry === 'string' ? entry : entry.plugin);

export const isTestOnlyPlugin = (entry: PluginEntry): boolean => Object.prototype.hasOwnProperty.call(TEST_ONLY_PLUGINS, pluginOf(entry));

export const pluginEntries = (tree: Tree): PluginEntry[] =>
  tree.exists('nx.json') ? (readJson<{ plugins?: PluginEntry[] }>(tree, 'nx.json').plugins ?? []) : [];

/** Nx's own modules, resolved through @nx/devkit — the copy Nx itself loads (see ./globs). */
export function nxInternals(): {
  mergeTargetConfigurations: (target: TargetConfiguration, base?: TargetConfiguration) => TargetConfiguration;
  readTargetDefaultsForTarget: (
    name: string,
    defaults: unknown,
    executor?: string,
    opts?: { projectName?: string; projectNode?: { data: { root: string; tags?: string[] } } },
  ) => TargetConfiguration | null;
} {
  return createRequire(require.resolve('@nx/devkit/package.json'))('nx/src/devkit-internals');
}

/** The project a target belongs to — what a `targetDefaults` entry's `filter.projects` is matched against. */
export interface TargetOwner {
  readonly name: string;
  readonly root: string;
  readonly tags?: string[];
}

/** The keys nx.json `targetDefaults` supplies to `owner`'s command target of this name — top-level, and inside `options`. */
export function defaultedKeys(tree: Tree, targetName: string, owner: TargetOwner): { keys: string[]; options: string[] } {
  const defaults = tree.exists('nx.json') ? readJson<{ targetDefaults?: unknown }>(tree, 'nx.json').targetDefaults : undefined;
  const found = nxInternals().readTargetDefaultsForTarget(targetName, defaults, 'nx:run-commands', {
    projectName: owner.name,
    projectNode: { data: { root: owner.root, tags: owner.tags ?? [] } },
  });
  // A default for another executor never merges with a command target.
  if (!found || (found.executor && found.executor !== 'nx:run-commands')) return { keys: [], options: [] };
  return {
    keys: Object.keys(found).filter((key) => key !== 'options' && key !== 'configurations'),
    options: Object.keys(found.options ?? {}),
  };
}

/** `target` without what a target default of its name already says for `owner`. */
export function withoutDefaults(tree: Tree, targetName: string, target: TargetConfiguration, owner: TargetOwner): TargetConfiguration {
  const supplied = defaultedKeys(tree, targetName, owner);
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
  // As the converter writes an inferred one, too: a plugin inferring with `cwd` at the workspace root adds `--root`.
  return typeof command === 'string' && /^(?:vitest(?: run)?|jest)(?: --root (?:'[^']*'|"[^"]*"|\S+))?$/.test(command);
}
