// STATED TEST TARGETS — `.bespunky/house.json` → inferTargets.test = false: the one-time conversion, and projects
// created afterwards.
//
// The conversion asks the registered plugin what it infers, over files on DISK. So its fixtures are real directories
// (an FsTree) holding a stand-in `@nx/vitest` shaped as the real one is (its `test` target, its `test-ci` parent and
// per-file parts) — which runs anywhere. The case against the real plugin needs it installed.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import Module, { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { REPO, requireFromRepo } from '../../test-support/payload.mjs';

const { FsTree, flushChanges } = requireFromRepo('nx/src/generators/tree');
const { mergeTargetConfigurations } = requireFromRepo('nx/src/devkit-internals');

const directories = [];
process.on('exit', () => directories.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

/** A workspace on disk holding `files` (objects are written as JSON). */
function onDisk(files) {
  const root = mkdtempSync(join(tmpdir(), 'bespunky-test-targets-'));
  directories.push(root);
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), typeof content === 'string' ? content : `${JSON.stringify(content, null, 2)}\n`);
  }
  return new FsTree(root, false);
}

const inferredFor = (root) => ({
  command: 'vitest',
  options: { cwd: root },
  cache: true,
  inputs: ['default', '^production', { externalDependencies: ['vitest'] }, { env: 'CI' }],
  outputs: ['{workspaceRoot}/coverage/{projectRoot}'],
});

// The stand-in plugin: one `test`, plus `test-ci` and a target per spec file, for every root with a vitest config.
const FAKE_VITEST = `
const { dirname, join } = require('node:path');
const { existsSync, readdirSync } = require('node:fs');
const inferredFor = ${inferredFor.toString()};
exports.createNodesV2 = ['**/{vite,vitest}.config.{js,ts,mjs,mts,cjs,cts}', async (files, options, context) =>
  files.map((file) => {
    const root = dirname(file);
    const at = join(context.workspaceRoot, root);
    if (!existsSync(join(at, 'project.json')) && !existsSync(join(at, 'package.json'))) return [file, { projects: {} }];
    const test = { ...inferredFor(root), metadata: { description: 'Run Vitest tests' } };
    const targets = { [options.testTargetName || 'test']: test };
    if (options.ciTargetName) {
      const parts = readdirSync(join(at, 'src')).filter((f) => f.endsWith('.spec.ts')).map((f) => options.ciTargetName + '--src/' + f);
      for (const part of parts) targets[part] = { command: 'vitest run ' + part };
      targets[options.ciTargetName] = { executor: 'nx:noop', dependsOn: parts };
    }
    return [file, { projects: { [root]: { root, targets } } }];
  })];
`;

// A plugin that fails as Nx's `createNodesFromFiles` does: an aggregate whose own message names nothing.
const FAILING_VITEST = `
exports.createNodesV2 = ['**/{vite,vitest}.config.{js,ts,mjs,mts,cjs,cts}', async () => {
  const error = new Error('Failed to create nodes');
  error.errors = ["Cannot find package 'vite'\\nDid you mean", 'second', 'third'].map((message) => ['a config', new Error(message)]);
  throw error;
}];
`;

const plain = { name: 'plain', targets: { build: { executor: 'x:y' } } };
const tuned = {
  name: 'tuned',
  targets: {
    test: { cache: false, dependsOn: ['typecheck'] },
    'test-ci': { dependsOn: ['...', 'proofs'] },
  },
};

const workspace = () =>
  onDisk({
    'package.json': { name: 'ws', private: true },
    'nx.json': {
      namedInputs: { production: ['default'] },
      targetDefaults: { 'test-ci--*/**': { options: { args: ['--coverage.enabled=false'] } }, build: { cache: true } },
      plugins: [
        { plugin: '@nx/eslint/plugin', options: { targetName: 'lint' } },
        { plugin: '@nx/vitest', options: { testTargetName: 'test', ciTargetName: 'test-ci' } },
        { plugin: '@nx/vite/plugin', options: { buildTargetName: 'build', testTargetName: 'test' } },
      ],
    },
    '.gitignore': 'node_modules\n',
    '.github/workflows/ci.yml': 'run: npx nx affected -t test-ci\n',
    'node_modules/@nx/vitest/package.json': { name: '@nx/vitest', main: 'index.js' },
    'node_modules/@nx/vitest/index.js': FAKE_VITEST,
    'packages/plain/project.json': plain,
    'packages/plain/vitest.config.mts': 'export default {};\n',
    'packages/plain/src/a.spec.ts': '',
    'packages/plain/src/b.spec.ts': '',
    'packages/tuned/project.json': tuned,
    'packages/tuned/vitest.config.mts': 'export default {};\n',
    'packages/tuned/src/c.spec.ts': '',
    'packages/scripted/package.json': { name: 'scripted', scripts: { test: 'node --test' } },
    'packages/scripted/project.json': { name: 'scripted' },
    'packages/scripted/vitest.config.mts': 'export default {};\n',
    'packages/scripted/src/d.spec.ts': '',
  });

const convert = (tree, ctx) => ctx.load('generators/explicit-test-targets/generator').default(tree);

/** A generator as @nx/vitest's configuration leaves a project: a config, and its plugin registered for it. */
const fakeCreate = (tree) => async () => {
  tree.write('packages/born/project.json', JSON.stringify({ name: 'born', sourceRoot: 'packages/born/src' }));
  tree.write('packages/born/vitest.config.mts', 'export default {};\n');
  const nx = JSON.parse(tree.read('nx.json', 'utf8'));
  if (!nx.plugins.some((p) => p.plugin === '@nx/vitest')) {
    nx.plugins.push({ plugin: '@nx/vitest', include: ['packages/born/**/*'], options: { testTargetName: 'test' } });
    tree.write('nx.json', `${JSON.stringify(nx, null, 2)}\n`);
  }
};

/** Create as Nx does: run the generator on the Tree, write it, then run the callback it returned. */
const create = async (tree, ctx, directory, generate) => {
  const after = await ctx.load('generators/_utils/stating-test-target').statingTestTarget(tree, directory, generate);
  flushChanges(tree.root, tree.listChanges());
  await after?.();
};
const written = (tree, path) => JSON.parse(readFileSync(join(tree.root, path), 'utf8'));

export default {
  name: 'explicit test targets · stated instead of inferred',
  cases: [
    {
      name: 'inferred → explicit: each project’s test target is what Nx merged before; test-ci and its parts go',
      setup: workspace,
      run: convert,
      expect: (tree, t, ctx) => {
        // Nx's own merge of (inferred) and (own) is what each project ran before; it must be what the file now states.
        t.equal(t.json('packages/plain/project.json').targets.test, inferredFor('packages/plain'), 'plain test target');
        t.equal(t.json('packages/tuned/project.json').targets.test, mergeTargetConfigurations(tuned.targets.test, inferredFor('packages/tuned')), 'tuned test target');
        t.equal(t.json('packages/plain/project.json').targets.build, plain.targets.build, 'another target changed');
        t.equal(Object.keys(t.json('packages/plain/project.json').targets), ['build', 'test'], 'no test-ci written');
        t.equal(t.json('packages/tuned/project.json').targets['test-ci'], { dependsOn: ['test', 'proofs'] }, 'own test-ci');
        t.equal(t.json('packages/scripted/project.json'), { name: 'scripted' }, 'a package.json script target was overridden');
        const nx = t.json('nx.json');
        t.equal(nx.plugins.map((p) => p.plugin), ['@nx/eslint/plugin', '@nx/vite/plugin'], 'plugins');
        t.equal(nx.plugins[1].options, { buildTargetName: 'build' }, 'vite options');
        t.equal(Object.keys(nx.targetDefaults), ['build'], 'target defaults');
        t.equal(t.json('.bespunky/house.json'), { inferTargets: { test: false } }, 'the choice');
        const said = ctx.logs.join('\n');
        for (const needle of ['plain: `test`', 'tuned: `test`', 'keeping what you had set (cache, dependsOn)', '2 file-by-file', 'package.json script', '.github/workflows/ci.yml']) {
          t.ok(said.includes(needle), `the report misses ${needle}: ${said}`);
        }
      },
    },
    {
      name: 'a target default keeps applying: what it supplies is not written over it',
      setup: () => {
        const tree = workspace();
        const nx = JSON.parse(tree.read('nx.json', 'utf8'));
        nx.targetDefaults.test = { inputs: ['mine'], options: { cwd: 'elsewhere' } };
        tree.write('nx.json', JSON.stringify(nx));
        return tree;
      },
      run: convert,
      expect: (tree, t) => {
        const { inputs: _inputs, options: _options, ...rest } = inferredFor('packages/plain');
        t.equal(t.json('packages/plain/project.json').targets.test, { command: rest.command, cache: rest.cache, outputs: rest.outputs }, 'defaulted keys written');
      },
    },
    {
      name: 'a plugin that cannot be loaded changes nothing and says so',
      setup: () =>
        onDisk({
          'package.json': { name: 'ws' },
          'nx.json': { plugins: ['@nx/jest/plugin'] },
          'node_modules/@nx/jest/package.json': { name: '@nx/jest' },
          'node_modules/@nx/jest/plugin.js': "throw new Error('broken install');\n",
        }),
      once: 'the generator throws',
      run: async (tree, ctx) => {
        await convert(tree, ctx).then(
          () => tree.write('did-not-throw', ''),
          (error) => tree.write('said', error.message),
        );
      },
      expect: (tree, t) => {
        t.has('said', 'Could not load @nx/jest/plugin');
        t.missing('.bespunky/house.json');
        t.has('nx.json', '@nx/jest/plugin');
      },
    },
    {
      name: 'a project created where tests are stated: an explicit test target and no plugin registration',
      setup: () => {
        const tree = workspace();
        tree.write('.bespunky/house.json', '{ "inferTargets": { "test": false } }\n');
        const nx = JSON.parse(tree.read('nx.json', 'utf8'));
        nx.plugins = [nx.plugins[0]];
        tree.write('nx.json', `${JSON.stringify(nx, null, 2)}\n`);
        return tree;
      },
      once: 'a project is created once; the callback writes to disk',
      run: (tree, ctx) => create(tree, ctx, 'packages/born', fakeCreate(tree)),
      expect: (tree, t) => {
        t.equal(written(tree, 'nx.json').plugins.map((p) => p.plugin), ['@nx/eslint/plugin'], 'plugins');
        // The plugin's own target: its command, inputs, outputs and cache.
        t.equal(written(tree, 'packages/born/project.json').targets.test, inferredFor('packages/born'), 'test target');
      },
    },
    {
      name: 'a plugin that cannot read the new project: its registration is left in nx.json, and its own error is told',
      setup: () => {
        const tree = workspace();
        tree.write('.bespunky/house.json', '{ "inferTargets": { "test": false } }\n');
        const nx = JSON.parse(tree.read('nx.json', 'utf8'));
        nx.plugins = [nx.plugins[0]];
        tree.write('nx.json', `${JSON.stringify(nx, null, 2)}\n`);
        writeFileSync(join(tree.root, 'node_modules/@nx/vitest/index.js'), FAILING_VITEST);
        return tree;
      },
      once: 'a project is created once; the callback writes to disk',
      run: (tree, ctx) => create(tree, ctx, 'packages/born', fakeCreate(tree)),
      expect: (tree, t, ctx) => {
        t.equal(written(tree, 'nx.json').plugins.map((p) => p.plugin), ['@nx/eslint/plugin', '@nx/vitest'], 'plugins');
        t.equal(written(tree, 'packages/born/project.json').targets, undefined, 'a target was written');
        const said = ctx.logs.join('\n');
        for (const needle of ["Failed to create nodes (Cannot find package 'vite'; second; and 1 more)", 'LEFT in nx.json']) {
          t.ok(said.includes(needle), `the warning misses ${needle}: ${said}`);
        }
      },
    },
    {
      // What a first library of a runner met: Nx fetched the plugin into a temporary folder on NODE_PATH, this process
      // resolved it there, and the install then put the real one in the workspace.
      name: 'the plugin is asked as installed now, not as this process resolved it before the install',
      setup: () => {
        const tree = workspace();
        tree.write('.bespunky/house.json', '{ "inferTargets": { "test": false } }\n');
        const nx = JSON.parse(tree.read('nx.json', 'utf8'));
        nx.plugins = [nx.plugins[0]];
        tree.write('nx.json', `${JSON.stringify(nx, null, 2)}\n`);
        rmSync(join(tree.root, 'node_modules'), { recursive: true });
        return tree;
      },
      once: 'a project is created once; the callback writes to disk',
      run: async (tree, ctx) => {
        const fetched = onDisk({
          'node_modules/@nx/vitest/package.json': { name: '@nx/vitest', main: 'index.js' },
          'node_modules/@nx/vitest/index.js': FAILING_VITEST,
        }).root;
        const nodePath = process.env.NODE_PATH;
        process.env.NODE_PATH = join(fetched, 'node_modules');
        Module._initPaths();
        try {
          createRequire(join(tree.root, 'package.json')).resolve('@nx/vitest', { paths: [tree.root] });
          await create(tree, ctx, 'packages/born', async () => {
            await fakeCreate(tree)();
            return () => {
              tree.write('node_modules/@nx/vitest/package.json', JSON.stringify({ name: '@nx/vitest', main: 'index.js' }));
              tree.write('node_modules/@nx/vitest/index.js', FAKE_VITEST);
              flushChanges(tree.root, tree.listChanges());
            };
          });
        } finally {
          if (nodePath === undefined) delete process.env.NODE_PATH;
          else process.env.NODE_PATH = nodePath;
          Module._initPaths();
        }
      },
      expect: (tree, t) => {
        t.equal(written(tree, 'packages/born/project.json').targets?.test, inferredFor('packages/born'), 'test target');
        t.equal(written(tree, 'nx.json').plugins.map((p) => p.plugin), ['@nx/eslint/plugin'], 'plugins');
      },
    },
    {
      name: 'where tests are inferred, creating is left exactly as the generator did it',
      setup: workspace,
      run: async (tree, ctx) => {
        await ctx.load('generators/_utils/stating-test-target').statingTestTarget(tree, 'packages/born', fakeCreate(tree));
      },
      expect: (tree, t) => {
        t.equal(t.json('packages/born/project.json').targets, undefined, 'a target was written');
      },
    },
    {
      name: 'a stated vitest command still takes passWithNoTests in its config',
      setup: () => {
        const tree = workspace();
        tree.write('packages/bare/project.json', JSON.stringify({ name: 'bare', targets: { test: { command: 'vitest', options: { cwd: 'packages/bare' } } } }));
        tree.write('packages/bare/vitest.config.mts', 'export default {\n  test: {\n    name: "bare",\n  },\n};\n');
        return tree;
      },
      run: (tree, ctx) => ctx.load('generators/_utils/pass-with-no-tests').passWithNoTests(tree, 'packages/bare'),
      expect: (tree, t) => t.has('packages/bare/vitest.config.mts', 'passWithNoTests: true'),
    },
    {
      name: 'inferTargets.lint is refused: lint follows Nx’s own switch',
      setup: () => onDisk({ '.bespunky/house.json': { inferTargets: { lint: false } } }),
      once: 'it only reads',
      run: (tree, ctx) => {
        try {
          ctx.load('generators/_utils/target-inference').infersTargets(tree, 'test');
        } catch (error) {
          tree.write('said', error.message);
        }
      },
      expect: (tree, t) => t.has('said', "lint follows Nx's `useInferencePlugins`; remove `inferTargets.lint`"),
    },
    {
      name: 'a malformed choice is refused with what to write',
      setup: () => onDisk({ '.bespunky/house.json': { inferTargets: { test: 'no' } } }),
      once: 'it only reads',
      run: (tree, ctx) => {
        try {
          ctx.load('generators/_utils/target-inference').infersTargets(tree, 'test');
        } catch (error) {
          tree.write('said', error.message);
        }
      },
      expect: (tree, t) => t.has('said', '"inferTargets.test" must be true or false'),
    },
    {
      name: 'the real @nx/js library generator, tests stated: no @nx/vitest registration left behind',
      needs: ['@nx/js', '@nx/vitest', '@nx/eslint'],
      setup: () => {
        const { createTreeWithEmptyWorkspace } = requireFromRepo('@nx/devkit/testing');
        const tree = createTreeWithEmptyWorkspace();
        tree.write('.bespunky/house.json', '{ "inferTargets": { "test": false } }\n');
        return tree;
      },
      once: 'a library is created once',
      run: (tree, ctx) =>
        ctx.load('adapters/js').js.libs.create(tree, { name: 'born', directory: 'packages/born', importPath: '@acme/born', publishable: false, platform: 'shared' }),
      expect: (tree, t) => {
        // The target itself is stated after the install (the case below runs that half against the real plugin).
        t.ok(!(t.json('nx.json').plugins ?? []).some((p) => (p.plugin ?? p) === '@nx/vitest'), 'the plugin is registered');
      },
    },
    {
      name: 'the real @nx/vitest plugin: a created project states exactly what it would have inferred',
      needs: ['@nx/vitest', 'vitest'],
      once: 'a project is created once; the callback writes to disk',
      setup: () => {
        const tree = onDisk({
          'package.json': { name: 'ws', private: true },
          'nx.json': { plugins: [] },
          '.bespunky/house.json': { inferTargets: { test: false } },
          '.gitignore': 'node_modules\n',
        });
        symlinkSync(join(REPO, 'node_modules'), join(tree.root, 'node_modules'));
        return tree;
      },
      run: async (tree, ctx) => {
        const options = { testTargetName: 'test' };
        await create(tree, ctx, 'packages/born', async () => {
          tree.write('packages/born/project.json', JSON.stringify({ name: 'born' }));
          tree.write('packages/born/vitest.config.mjs', 'export default { test: {} };\n');
          tree.write('packages/born/tsconfig.spec.json', '{}');
          tree.write('nx.json', JSON.stringify({ plugins: [{ plugin: '@nx/vitest', options }] }));
        });
        const plugin = requireFromRepo('@nx/vitest');
        const [, createNodes] = plugin.createNodesV2 ?? plugin.createNodes;
        const [[, result]] = await createNodes(['packages/born/vitest.config.mjs'], options, { nxJsonConfiguration: {}, workspaceRoot: tree.root });
        const { metadata: _metadata, ...inferred } = result.projects['packages/born'].targets.test;
        writeFileSync(join(tree.root, 'inferred.json'), JSON.stringify(inferred));
      },
      expect: (tree, t) => {
        t.equal(written(tree, 'packages/born/project.json').targets.test, written(tree, 'inferred.json'), 'the stated target');
      },
    },
    {
      name: 'the real @nx/vitest plugin: what it infers is what gets written',
      needs: ['@nx/vitest', 'vitest'],
      setup: () => {
        const tree = onDisk({
          'package.json': { name: 'ws', private: true },
          'nx.json': { plugins: [{ plugin: '@nx/vitest', options: { testTargetName: 'test', ciTargetName: 'test-ci' } }] },
          '.gitignore': 'node_modules\n',
          'packages/real/project.json': { name: 'real' },
          'packages/real/vitest.config.mjs': 'export default { test: {} };\n',
          'packages/real/src/a.spec.mjs': '',
        });
        symlinkSync(join(REPO, 'node_modules'), join(tree.root, 'node_modules'));
        return tree;
      },
      run: convert,
      expect: (tree, t) => {
        t.equal(t.json('packages/real/project.json').targets.test.command, 'vitest', 'command');
        t.equal(t.json('nx.json').plugins, [], 'plugins');
      },
    },
  ],
};
