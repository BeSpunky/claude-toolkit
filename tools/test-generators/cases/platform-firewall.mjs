// THE PLATFORM FIREWALL IS THE FLOOR'S — every project with a code checker gets it, not only those wearing firebase or
// postgres (generators/platform-firewall, the `nx` layer's workspace step). The seam itself is platform-firewall-seam.mjs;
// these cases are the step: each stack's workspace through it, and the workspace it must leave alone.
import { requireFromRepo } from '../../test-support/payload.mjs';
import { angularApp, angularWorkspace, workspace } from '../workspaces.mjs';

const { writeJson, getProjects, updateJson } = requireFromRepo('@nx/devkit');

const ESLINT = `import nx from '@nx/eslint-plugin';

export default [
  ...nx.configs['flat/base'],
  {
    files: ['**/*.ts'],
    rules: {
      '@nx/enforce-module-boundaries': ['error', { depConstraints: [{ sourceTag: '*', onlyDependOnLibsWithTags: ['*'] }] }],
    },
  },
];
`;
const step = (tree, ctx) => ctx.load('generators/platform-firewall/generator').default(tree);
const tags = (tree, name) => getProjects(tree).get(name)?.tags ?? [];
const jsLib = (tree, root, text) => {
  writeJson(tree, `${root}/project.json`, { name: root.split('/').pop(), root, sourceRoot: `${root}/src`, projectType: 'library', tags: [], targets: { build: { executor: '@nx/js:tsc' } } });
  tree.write(`${root}/src/index.ts`, text);
};
const hasFirewall = (tree) => /platformConstraints/.test(tree.read('eslint.config.mjs', 'utf8') ?? '');

export default {
  name: 'platform firewall · the floor step, for every stack',
  cases: [
    {
      name: 'a js workspace with an ESLint config gets the firewall, and its library is classified from its imports',
      setup: () => {
        const tree = workspace();
        updateJson(tree, 'package.json', (json) => ({ ...json, devDependencies: { ...json.devDependencies, '@nx/js': '23.1.0' } }));
        tree.write('eslint.config.mjs', ESLINT);
        jsLib(tree, 'packages/server-kit', "import { initializeApp } from 'firebase-admin/app';\nexport const app = initializeApp();\n");
        return tree;
      },
      run: step,
      expect: (tree, t, ctx) => {
        t.ok(hasFirewall(tree), 'the config carries the firewall');
        t.equal(tags(tree, 'server-kit'), ['platform:server'], 'classified from its evidence');
        t.ok(!tree.read('eslint.config.mjs', 'utf8').includes('@angular/*'), 'no Angular ban: this workspace does not wear it');
        t.ok(ctx.logs.some((l) => l.includes('[platform-firewall]') && l.includes('eslint.config.mjs')), 'the log says what was written');
      },
    },
    {
      name: 'an Angular workspace gets the firewall, its app is web, and the Angular packages are banned from server code',
      setup: () => {
        const tree = angularWorkspace();
        tree.write('eslint.config.mjs', ESLINT);
        angularApp(tree, 'apps/shop');
        tree.write('apps/shop/src/main.ts', "import { bootstrapApplication } from '@angular/platform-browser';\nexport const boot = bootstrapApplication;\n");
        return tree;
      },
      run: step,
      expect: (tree, t) => {
        t.ok(hasFirewall(tree), 'the config carries the firewall');
        t.equal(tags(tree, 'shop'), ['platform:web'], 'the app takes its stack\'s platform');
        t.ok(tree.read('eslint.config.mjs', 'utf8').includes('@angular/*'), 'the Angular ban is in');
      },
    },
    {
      name: 'a workspace with no ESLint config is left untouched, and nothing is said',
      setup: () => {
        const tree = workspace();
        jsLib(tree, 'packages/kit', 'export const x = 1;\n');
        return tree;
      },
      run: step,
      expect: (tree, t, ctx) => {
        t.ok(!tree.exists('eslint.config.mjs'), 'no config written');
        t.equal(tags(tree, 'kit'), [], 'nothing classified');
        t.ok(!ctx.logs.some((l) => l.includes('platform')), 'silent');
      },
    },
  ],
};
