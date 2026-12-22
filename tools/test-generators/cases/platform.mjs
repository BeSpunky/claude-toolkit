// THE PLATFORM BOUNDARY — every project classified, the ESLint firewall fail-closed (src/platform).
//
// Three promises, each a place an untagged project used to slip through:
//   1. the firewall a workspace gains (firebase-emulators) bounds each platform's DEPENDENCIES, not only its imports,
//      and classifies the projects that were there before it (evidence only, reported);
//   2. every project the house creates is born classified — publishable-lib (the stack's platform, or --platform),
//      the app generator (the stack's);
//   3. `platform <project>` — the command the firewall's guidance names — infers, states, and refuses a mixed project.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { requireFromRepo } from '../../test-support/payload.mjs';
import { workspace, angularWorkspace, SCOPE } from '../workspaces.mjs';

const { writeJson, updateJson, getProjects } = requireFromRepo('@nx/devkit');

const ESLINT = `import nx from '@nx/eslint-plugin';

export default [
  ...nx.configs['flat/base'],
  {
    files: ['**/*.ts'],
    rules: {
      '@nx/enforce-module-boundaries': [
        'error',
        {
          depConstraints: [
            {
              sourceTag: '*',
              onlyDependOnLibsWithTags: ['*'],
            },
          ],
        },
      ],
    },
  },
];
`;

// The root config `create-nx-workspace` writes with Nx 24 (24.1.0, verbatim from a `new --preset=angular --firebase`):
// the array bound to a name, exported by it. Until 0.57.1 the firewall's writer knew only `export default [ … ]` and
// refused this one, so every house project created on Nx 24 had no firewall, no sync generator, and nothing classified.
const ESLINT_NX24 = `import nx from "@nx/eslint-plugin";

const eslintConfig = [
    ...nx.configs["flat/base"],
    ...nx.configs["flat/typescript"],
    ...nx.configs["flat/javascript"],
    {
        ignores: [
            "**/dist",
            "**/out-tsc"
        ]
    },
    {
        files: [
            "**/*.ts",
            "**/*.tsx",
            "**/*.js",
            "**/*.jsx"
        ],
        rules: {
            "@nx/enforce-module-boundaries": [
                "error",
                {
                    enforceBuildableLibDependency: true,
                    allow: [
                        "^.*/eslint(\\\\.base)?\\\\.config\\\\.[cm]?[jt]s$"
                    ],
                    depConstraints: [
                        {
                            sourceTag: "*",
                            onlyDependOnLibsWithTags: [
                                "*"
                            ]
                        }
                    ]
                }
            ]
        }
    },
    {
        files: [
            "**/*.ts",
            "**/*.tsx",
            "**/*.cts",
            "**/*.mts",
            "**/*.js",
            "**/*.jsx",
            "**/*.cjs",
            "**/*.mjs"
        ],
        // Override or add rules here
        rules: {}
    }
];

export default eslintConfig;
`;

// The first thing ESLint does with a root config is EVALUATE it. A declaration placed after its first use still parses
// (the harness checks that much) and throws on load — and then every lint in the workspace is dead, while the generator
// reported success. So the firewall's output is LOADED here, against a stub @nx/eslint-plugin, and what it exports
// summarised: the blocks that configure the rule, in order.
const RULE = '@nx/enforce-module-boundaries';
async function loadBlocks(source) {
  const dir = mkdtempSync(join(tmpdir(), 'firewall-load-'));
  try {
    const plugin = join(dir, 'node_modules/@nx/eslint-plugin');
    mkdirSync(plugin, { recursive: true });
    writeFileSync(join(plugin, 'package.json'), JSON.stringify({ name: '@nx/eslint-plugin', type: 'module', main: 'index.js' }));
    writeFileSync(join(plugin, 'index.js'), 'export default { configs: new Proxy({}, { get: () => [] }) };\n');
    writeFileSync(join(dir, 'eslint.config.mjs'), source);
    return (await import(pathToFileURL(join(dir, 'eslint.config.mjs')).href)).default;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

async function loaded(source) {
  {
    const blocks = await loadBlocks(source);
    const ruled = (Array.isArray(blocks) ? blocks : []).filter((block) => block?.rules?.[RULE]);
    const web = (block) => block.rules[RULE][1].depConstraints.some((c) => c.sourceTag === 'platform:web' && c.onlyDependOnLibsWithTags);
    return {
      array: Array.isArray(blocks),
      coverageFirst: Array.isArray(blocks) && !!blocks[0]?.rules?.[RULE] && web(blocks[0]),
      scopedLast: Array.isArray(blocks) && !!blocks.at(-1)?.ignores && !!blocks.at(-1)?.rules?.[RULE],
      firewalled: ruled.filter(web).length,
    };
  }
}

// The shapes the writer meets beyond the stock ones, each either extended into a config that LOADS — `firewalled`: how
// many blocks hold the whole platform constraints (the coverage block, and the workspace's own entry when it has one)
// — or refused by a reason that names the problem. Refused, the config is left as it was and a human is handed the snippet.
const WRITER_SHAPES = [
  {
    name: 'the rule configured in a piece the exported binding spreads: declared above that piece',
    source: `import nx from '@nx/eslint-plugin';

const baseConfig = [
  ...nx.configs['flat/base'],
  {
    files: ['**/*.ts'],
    rules: {
      '@nx/enforce-module-boundaries': ['error', { depConstraints: [{ sourceTag: '*', onlyDependOnLibsWithTags: ['*'] }] }],
    },
  },
];

const eslintConfig = [...baseConfig, { ignores: ['dist'] }];

export default eslintConfig;
`,
    firewalled: 2,
    shape: (out) => out.indexOf('const platformConstraints') < out.indexOf('const baseConfig'),
  },
  {
    name: 'a call bound to a documented const, the rule configured nowhere: the plugin imported, the JSDoc kept on its binding',
    source: `const config = (...blocks) => blocks.flat();

/** @type {import('eslint').Linter.Config[]} */
const eslintConfig = config([
  { files: ['**/*.ts'] },
]);

export default eslintConfig;
`,
    firewalled: 1,
    shape: (out) => out.startsWith("import nx from '@nx/eslint-plugin';") && out.includes("/** @type {import('eslint').Linter.Config[]} */\nconst eslintConfig = config([") && out.includes("plugins: { '@nx': nx }"),
  },
  {
    name: 'a JSDoc sharing a line with the statement before it: the declarations go below that statement, whose name the options read',
    source: `import nx from '@nx/eslint-plugin';

const allowList = ['^x$']; /** @type {any} */
export default [...nx.configs['flat/base'], { files: ['**/*.ts'], rules: { '@nx/enforce-module-boundaries': ['error', { allow: allowList, depConstraints: [] }] } }];
`,
    firewalled: 2,
    shape: (out) => out.indexOf("const allowList = ['^x$'];") < out.indexOf('const moduleBoundaryOptions'),
  },
  {
    name: 'the rule configured inside a function the export calls: it runs there, so the declarations go above the export',
    source: `import nx from '@nx/eslint-plugin';

function rules() {
  return { '@nx/enforce-module-boundaries': ['error', { allow: allowed(), depConstraints: [] }] };
}
function allowed() {
  return LIST;
}
const LIST = ['^x$'];

export default [...nx.configs['flat/base'], { files: ['**/*.ts'], rules: rules() }];
`,
    firewalled: 2,
    shape: (out) => out.indexOf('const LIST') < out.indexOf('const platformConstraints'),
  },
  {
    name: 'a name taken only as an object key is not taken: the plugin imported as the first free name',
    source: `const nx = { configs: {} };

export default [{ settings: { nxPlugin: true } }];
`,
    firewalled: 1,
    shape: (out) => out.startsWith("import nxPlugin from '@nx/eslint-plugin';") && out.includes("plugins: { '@nx': nxPlugin }"),
  },
  {
    name: 'options that read a destructured name declared beside the binding: refused, the name said',
    source: `import nx from '@nx/eslint-plugin';

const { allow } = { allow: ['^x$'] }, eslintConfig = [...nx.configs['flat/base'], { files: ['**/*.ts'], rules: { '@nx/enforce-module-boundaries': ['error', { allow, depConstraints: [] }] } }];

export default eslintConfig;
`,
    refused: /read `allow`/,
  },
  {
    name: 'a `let` binding, which can be given another array before it is exported: refused',
    source: `import nx from '@nx/eslint-plugin';

let eslintConfig = [];
eslintConfig = [...nx.configs['flat/base'], { files: ['**/*.ts'], rules: { '@nx/enforce-module-boundaries': ['error', { depConstraints: [] }] } }];

export default eslintConfig;
`,
    refused: /top-level `const`/,
  },
  {
    name: 'options that read a name declared beside the binding: refused, the name said',
    source: `import nx from '@nx/eslint-plugin';

const allowList = ['^x$'], eslintConfig = [...nx.configs['flat/base'], { files: ['**/*.ts'], rules: { '@nx/enforce-module-boundaries': ['error', { allow: allowList, depConstraints: [] }] } }];

export default eslintConfig;
`,
    refused: /read `allowList`/,
  },
  {
    name: 'an exported name it cannot follow (an import): refused, saying what it can extend',
    source: `import config from './base.mjs';

export default config;
`,
    refused: /exports no array to extend \(`export default \[ … \]`/,
  },
  {
    name: 'both names it would import the plugin as already taken: refused, not a duplicate declaration',
    source: `import nx from './nx.mjs';
import nxPlugin from './nx-plugin.mjs';

export default [{ ignores: ['dist'] }];
`,
    refused: /already uses `nx` and `nxPlugin`/,
  },
];

const lib = (tree, root, files = {}, json = {}) => {
  writeJson(tree, `${root}/project.json`, { name: root.split('/').pop(), root, projectType: 'library', ...json });
  for (const [file, text] of Object.entries(files)) tree.write(`${root}/${file}`, text);
};
const tags = (tree, name) => getProjects(tree).get(name)?.tags ?? [];
const platform = (ctx) => ctx.load('generators/platform/generator').default;
/** Path aliases for libraries at packages/<name>, so imports between them resolve. */
const aliases = (tree, names) =>
  updateJson(tree, 'tsconfig.base.json', (json) => {
    json.compilerOptions ??= {};
    json.compilerOptions.paths = { ...json.compilerOptions.paths, ...Object.fromEntries(names.map((n) => [`@${SCOPE}/${n}`, [`packages/${n}/src/index.ts`]])) };
    return json;
  });


export default {
  name: 'platform · the boundary every project sits behind',
  cases: [
    {
      name: 'firebase-emulators writes the fail-closed firewall and classifies the projects already there',
      setup: () => {
        const tree = workspace();
        tree.write('eslint.config.mjs', ESLINT);
        lib(tree, 'packages/brand', { 'src/index.ts': "import { getAuth } from 'firebase-admin/auth';\n" });
        lib(tree, 'packages/util', { 'src/index.ts': 'export const x = 1;\n' });
        return tree;
      },
      run: async (tree, ctx) => {
        await ctx.load('generators/firebase-emulators/generator').default(tree, { workspaceName: SCOPE });
      },
      expect: (tree, t, ctx) => {
        t.has('eslint.config.mjs', "onlyDependOnLibsWithTags: ['platform:web', 'platform:shared']");
        t.has('eslint.config.mjs', "onlyDependOnLibsWithTags: ['platform:server', 'platform:shared']");
        t.has('eslint.config.mjs', "sourceTag: 'platform:shared'");
        t.has('eslint.config.mjs', 'THE PLATFORM FIREWALL');
        t.has('eslint.config.mjs', 'g @bespunky/nx-tools:platform <project>');
        t.occurrences('eslint.config.mjs', "sourceTag: 'platform:web'", 1);
        // ONE rule instance: the workspace's own options hoisted (the stock catch-all gone), its entry and every
        // scoped block built by `moduleBoundaries`, no second registration of the plugin.
        t.has('eslint.config.mjs', 'const platformConstraints = [');
        t.has('eslint.config.mjs', 'const moduleBoundaryOptions = {\n  depConstraints: [],\n};');
        t.has('eslint.config.mjs', "const moduleBoundaries = (platform) => ['error', { ...moduleBoundaryOptions, depConstraints: [...(moduleBoundaryOptions.depConstraints ?? []), ...platform] }];");
        t.occurrences('eslint.config.mjs', "'@nx/enforce-module-boundaries': moduleBoundaries(platformConstraints)", 2);
        t.hasNot('eslint.config.mjs', 'platform/enforce-module-boundaries');
        t.hasNot('eslint.config.mjs', 'plugins:');
        t.has('eslint.config.mjs', "export default [\n  // THE PLATFORM FIREWALL (house) — `platformConstraints` on every linted file");
        t.has('eslint.config.mjs', "files: ['**/src/server.ts', '**/src/server/**']");
        // Never-ships files take their OWN entry, built from the project's declared policy (empty here), never a bare
        // catch-all added to the own constraints (0.58.0): the catch-all lives once, inside that entry.
        t.has('eslint.config.mjs', 'const NEVER_SHIPS = { files: [], mayUse: [], allow: [] };');
        t.occurrences('eslint.config.mjs', "'@nx/enforce-module-boundaries': neverShipsBoundaries", 2);
        t.has('eslint.config.mjs', "'**/{e2e,__tests__,__mocks__}/**', ...NEVER_SHIPS.files],");
        t.occurrences('eslint.config.mjs', "{ sourceTag: '*', onlyDependOnLibsWithTags: ['*'] }", 1);
        t.hasNot('eslint.config.mjs', 'moduleBoundaries([{');
        t.has('eslint.config.mjs', "'@google-cloud/*'");
        t.has('eslint.config.mjs', "'@firebase/*'");
        t.ok(ctx.logs.some((line) => line.includes("removed Nx's stock catch-all")), `the catch-all's removal reported:\n${ctx.logs.join('\n')}`);
        t.ok(tags(tree, 'brand').includes('platform:server'), `brand (firebase-admin): ${tags(tree, 'brand')}`);
        t.equal(tags(tree, 'util'), [], 'util (no evidence) is NOT defaulted to shared');
        t.ok(ctx.logs.some((line) => line.includes('Left `util` without a platform') && line.includes('--platform=')), `util reported:\n${ctx.logs.join('\n')}`);
        t.ok(tags(tree, 'functions').includes('platform:server'), `functions: ${tags(tree, 'functions')}`);
        t.ok(ctx.logs.some((line) => line.includes('Classified `brand` platform:server')), `reported:\n${ctx.logs.join('\n')}`);
        t.equal(t.json('nx.json')?.sync?.globalGenerators, ['@bespunky/nx-tools:platform-sync'], 'the sync generator, global (never before a task: S2-7)');
        t.equal(t.json('nx.json')?.targetDefaults?.lint?.syncGenerators, undefined, 'not attached to lint');
      },
    },
    {
      name: 'the workspace root as a shell (the verdaccio holder): never tagged, never mentioned — root-level tooling is not its code',
      setup: () => {
        const tree = workspace();
        tree.write('eslint.config.mjs', ESLINT);
        writeJson(tree, 'project.json', { name: 'shell', root: '.', targets: { 'local-registry': { executor: '@nx/js:verdaccio' } } });
        tree.write('tools/script.mjs', "import x from 'firebase-admin';\n"); // tooling at the root is not the root's code
        lib(tree, 'packages/util', { 'src/index.ts': "export { initializeApp } from 'firebase/app';\n" });
        return tree;
      },
      run: async (tree, ctx) => {
        await ctx.load('generators/firebase-emulators/generator').default(tree, { workspaceName: SCOPE });
      },
      expect: (tree, t, ctx) => {
        t.equal(tags(tree, 'shell').filter((tag) => tag.startsWith('platform:')), [], 'the shell stays untagged');
        t.ok(!ctx.logs.some((line) => line.includes('`shell`')), `and unmentioned: ${ctx.logs.filter((l) => l.includes('shell'))}`);
        t.ok(tags(tree, 'util').includes('platform:web'), 'a real library is still classified');
      },
    },
    {
      name: 'the workspace root with a build target is a code project: classified like any other',
      setup: () => {
        const tree = workspace();
        tree.write('eslint.config.mjs', ESLINT);
        writeJson(tree, 'project.json', { name: 'solo', root: '.', targets: { build: { executor: 'nx:run-commands', options: { command: 'tsc' } } } });
        tree.write('src/main.ts', 'export const main = 1;\n');
        return tree;
      },
      run: async (tree, ctx) => {
        await ctx.load('generators/firebase-emulators/generator').default(tree, { workspaceName: SCOPE });
      },
      expect: (tree, t) => t.ok(tags(tree, 'solo').some((tag) => tag.startsWith('platform:')), `tagged: ${tags(tree, 'solo')}`),
    },
    {
      name: 'platform <project>: inferred from its imports, with the reason; a package.json project tagged in its nx block',
      setup: () => {
        const tree = workspace({ layout: 'packages', link: 'workspaces-npm' });
        writeJson(tree, 'packages/server-kit/package.json', { name: `@${SCOPE}/server-kit`, version: '0.0.0', nx: { name: 'server-kit' } });
        tree.write('packages/server-kit/src/index.ts', "export * from 'firebase-functions/v2';\n");
        return tree;
      },
      run: async (tree, ctx) => platform(ctx)(tree, { project: 'server-kit' }),
      expect: (tree, t, ctx) => {
        t.equal(t.json('packages/server-kit/package.json')?.nx?.tags, ['platform:server'], 'the nx block');
        t.missing('packages/server-kit/project.json');
        t.ok(ctx.logs.some((line) => /is now platform:server .*firebase-functions\/v2/.test(line)), `reason:\n${ctx.logs.join('\n')}`);
      },
    },
    {
      name: 'platform <project> --platform=web: stated, replacing the project\'s other platform tag',
      setup: () => {
        const tree = workspace();
        lib(tree, 'packages/kit', {}, { tags: ['scope:x', 'platform:shared'] });
        return tree;
      },
      run: async (tree, ctx) => platform(ctx)(tree, { project: 'kit', platform: 'web' }),
      expect: (tree, t) => t.equal(tags(tree, 'kit'), ['scope:x', 'platform:web'], 'one platform tag'),
    },
    {
      name: 'platform <project> on a project mixing web and server: refused, with the evidence and the command',
      once: 'the operation throws by design',
      setup: () => {
        const tree = workspace();
        lib(tree, 'packages/mixed', { 'src/index.ts': "import 'firebase/app';\nimport 'firebase-admin';\n" });
        return tree;
      },
      run: async (tree, ctx) => {
        try {
          await platform(ctx)(tree, { project: 'mixed' });
        } catch (error) {
          ctx.error = error.message;
        }
      },
      expect: (tree, t, ctx) => {
        t.ok(/mixes web and server .*firebase\/app.*firebase-admin.*--platform=<web\|server\|shared>/s.test(ctx.error ?? ''), `refusal: ${ctx.error}`);
        t.equal(tags(tree, 'mixed'), [], 'left untagged');
      },
    },
    {
      name: 'publishable-lib --stack=js: born platform:shared (the stack\'s); --platform=server states another',
      needs: ['@nx/js'],
      once: 'it CREATES libraries',
      setup: () => {
        const tree = workspace();
        updateJson(tree, 'package.json', (json) => ({ ...json, devDependencies: { ...json.devDependencies, '@nx/js': '23.1.0' } }));
        return tree;
      },
      run: async (tree, ctx) => {
        const create = ctx.load('generators/publishable-lib/generator').default;
        await create(tree, { name: 'kit', stack: 'js', skipFormat: true });
        await create(tree, { name: 'admin', stack: 'js', platform: 'server', tags: 'scope:ops', skipFormat: true });
        try {
          await create(tree, { name: 'clash', stack: 'js', platform: 'server', tags: 'platform:web', skipFormat: true });
        } catch (error) {
          ctx.error = error.message;
        }
      },
      expect: (tree, t, ctx) => {
        t.ok(tags(tree, 'kit').includes('platform:shared'), `kit: ${tags(tree, 'kit')}`);
        t.ok(tags(tree, 'admin').includes('platform:server') && tags(tree, 'admin').includes('scope:ops'), `admin: ${tags(tree, 'admin')}`);
        t.ok((ctx.error ?? '').includes('contradicts'), `a contradiction is refused: ${ctx.error}`);
      },
    },
    {
      name: 'the app generator and an Angular library: born platform:web',
      needs: ['@nx/angular', '@nx/js'],
      once: 'it CREATES an app and a library',
      setup: () => angularWorkspace({ layout: 'apps-libs', link: 'paths' }),
      run: async (tree, ctx) => {
        await ctx.load('generators/app/generator').default(tree, { name: 'shop', skipFormat: true });
        await ctx.load('generators/publishable-lib/generator').default(tree, { name: 'widgets', skipFormat: true });
      },
      expect: (tree, t) => {
        t.ok(tags(tree, 'shop').includes('platform:web'), `shop: ${tags(tree, 'shop')}`);
        t.ok(tags(tree, 'widgets').includes('platform:web'), `widgets: ${tags(tree, 'widgets')}`);
      },
    },

    {
      name: 'the classifier reads imports the way lint does — a comment, a string, a template literal and a spec are no evidence',
      setup: () => {
        const tree = workspace();
        tree.write('eslint.config.mjs', ESLINT);
        aliases(tree, ['comment', 'string', 'template', 'spec', 'required', 'builtin', 'typeonly']);
        lib(tree, 'packages/comment', { 'src/index.ts': "// never import from 'firebase-admin' here\nexport const b = 1;\n" });
        lib(tree, 'packages/string', { 'src/index.ts': "export const s = `import x from 'firebase'`;\n" });
        lib(tree, 'packages/template', { 'src/index.ts': 'export const d = () => import(`firebase-admin`);\n' });
        lib(tree, 'packages/spec', { 'src/index.ts': 'export const c = 1;\n', 'src/index.spec.ts': "import { initializeApp } from 'firebase-admin/app';\n", 'jest.config.ts': "import { readFileSync } from 'fs';\nexport default {};\n" });
        lib(tree, 'packages/required', { 'src/index.js': "const admin = require('firebase-admin');\nmodule.exports = admin;\n" });
        lib(tree, 'packages/builtin', { 'src/index.ts': "import { readFileSync } from 'node:fs';\nexport const r = readFileSync;\n" });
        lib(tree, 'packages/typeonly', { 'src/index.ts': "import type { App } from 'firebase-admin/app';\nexport type X = App;\n" });
        return tree;
      },
      run: async (tree, ctx) => {
        await ctx.load('generators/firebase-emulators/generator').default(tree, { workspaceName: SCOPE });
      },
      expect: (tree, t, ctx) => {
        for (const name of ['comment', 'string', 'template', 'spec']) t.equal(tags(tree, name), [], `${name}: no evidence, left untagged`);
        t.ok(tags(tree, 'required').includes('platform:server'), `require() is an import (Nx visits it): ${tags(tree, 'required')}`);
        t.ok(tags(tree, 'builtin').includes('platform:server'), `a Node built-in is server evidence: ${tags(tree, 'builtin')}`);
        t.ok(tags(tree, 'typeonly').includes('platform:server'), `a type-only import counts (Nx has no exemption): ${tags(tree, 'typeonly')}`);
        t.ok(ctx.logs.some((line) => line.includes('Left `spec` without a platform')), `reported:\n${ctx.logs.join('\n')}`);
      },
    },
    {
      name: 'an application takes its stack\'s platform: SSR server code is in scope, a server import elsewhere is reported',
      setup: () => {
        const tree = workspace();
        tree.write('eslint.config.mjs', ESLINT);
        writeJson(tree, 'apps/web/project.json', { name: 'web', root: 'apps/web', projectType: 'application', targets: { build: { executor: '@angular/build:application' } } });
        tree.write('apps/web/src/server.ts', "import { getAuth } from 'firebase-admin/auth';\nimport express from 'express';\n");
        tree.write('apps/web/src/app/leak.ts', "import { getFirestore } from 'firebase-admin/firestore';\n");
        return tree;
      },
      run: async (tree, ctx) => {
        await ctx.load('generators/firebase-emulators/generator').default(tree, { workspaceName: SCOPE });
      },
      expect: (tree, t, ctx) => {
        t.ok(tags(tree, 'web').includes('platform:web'), `web: ${tags(tree, 'web')}`);
        const warning = ctx.logs.find((line) => line.includes('`web` runs as platform:web')) ?? '';
        t.ok(warning.includes('apps/web/src/app/leak.ts imports firebase-admin/firestore'), `the leak is reported:\n${ctx.logs.join('\n')}`);
        t.ok(!warning.includes('apps/web/src/server.ts'), `SSR server code is not: ${warning}`);
      },
    },
    {
      name: 'the classifier honours the config\'s own bans: a package the project bans for web is server evidence',
      setup: () => {
        const tree = workspace();
        tree.write('eslint.config.mjs', ESLINT);
        lib(tree, 'packages/db', { 'src/index.ts': "import { Client } from 'acme-private-client';\nexport const p = Client;\n" });
        return tree;
      },
      run: async (tree, ctx) => {
        await ctx.load('generators/firebase-emulators/generator').default(tree, { workspaceName: SCOPE });
        tree.write('eslint.config.mjs', tree.read('eslint.config.mjs', 'utf8').replace("bannedExternalImports: [\n      'firebase-admin',", "bannedExternalImports: [\n      'acme-private-client',\n      'firebase-admin',"));
        await platform(ctx)(tree, { project: 'db' });
      },
      expect: (tree, t) => t.ok(tags(tree, 'db').includes('platform:server'), `db (a package the table does not know, banned for web by the config): ${tags(tree, 'db')}`),
    },
    {
      name: 'platform <project> with no evidence, or on tooling: refused — shared is stated, never inferred',
      once: 'the operation throws by design',
      setup: () => {
        const tree = workspace();
        lib(tree, 'packages/plain', { 'src/index.ts': 'export const x = 1;\n' });
        writeJson(tree, 'tools/scripts/project.json', { name: 'scripts', root: 'tools/scripts', tags: ['tooling'] });
        tree.write('tools/scripts/run.mjs', "import fs from 'node:fs';\n");
        return tree;
      },
      run: async (tree, ctx) => {
        for (const project of ['plain', 'scripts']) {
          try {
            await platform(ctx)(tree, { project });
          } catch (error) {
            (ctx.errors ??= {})[project] = error.message;
          }
        }
      },
      expect: (tree, t, ctx) => {
        t.ok(/Cannot infer `plain`.*absence of evidence.*--platform=/s.test(ctx.errors?.plain ?? ''), `plain: ${ctx.errors?.plain}`);
        t.ok(/`scripts` is tooling/.test(ctx.errors?.scripts ?? ''), `scripts: ${ctx.errors?.scripts}`);
        t.equal(tags(tree, 'plain'), [], 'left untagged');
      },
    },
    {
      name: 'platform-sync: a project created later is tagged on `nx sync` when the evidence settles it; nothing without a firewall',
      setup: () => {
        const tree = workspace();
        tree.write('eslint.config.mjs', ESLINT);
        return tree;
      },
      run: async (tree, ctx) => {
        await ctx.load('generators/firebase-emulators/generator').default(tree, { workspaceName: SCOPE });
        lib(tree, 'packages/late', { 'src/index.ts': "import { getAuth } from 'firebase/auth';\n" });
        lib(tree, 'packages/blank', { 'src/index.ts': 'export const x = 1;\n' });
        ctx.result = await ctx.load('generators/platform-sync/generator').default(tree);
        const bare = workspace();
        lib(bare, 'packages/late', { 'src/index.ts': "import { getAuth } from 'firebase/auth';\n" });
        ctx.bare = await ctx.load('generators/platform-sync/generator').default(bare);
        ctx.bareTags = tags(bare, 'late');
      },
      expect: (tree, t, ctx) => {
        t.ok(tags(tree, 'late').includes('platform:web'), `late: ${tags(tree, 'late')}`);
        t.equal(tags(tree, 'blank'), [], 'an evidence-free project is left for a human');
        t.ok((ctx.result?.outOfSyncMessage ?? '').includes('late → platform:web'), `out of sync: ${ctx.result?.outOfSyncMessage}`);
        t.equal([ctx.bare, ctx.bareTags], [undefined, []], 'no firewall, no classification');
      },
    },
    {
      name: 'the firewall\'s writer: Nx 24\'s root config (the array bound to a name, exported by it) gains the firewall, declared above the binding',
      setup: () => {
        const tree = workspace();
        tree.write('eslint.config.mjs', ESLINT_NX24);
        lib(tree, 'packages/brand', { 'src/index.ts': "import { getAuth } from 'firebase/auth';\n" });
        return tree;
      },
      run: async (tree, ctx) => {
        await ctx.load('generators/firebase-emulators/generator').default(tree, { workspaceName: SCOPE });
      },
      expect: async (tree, t, ctx) => {
        const out = t.read('eslint.config.mjs');
        t.ok(!ctx.logs.some((line) => line.includes('Did not insert the platform firewall')), `not refused:\n${ctx.logs.join('\n')}`);
        t.equal(await loaded(out), { array: true, coverageFirst: true, scopedLast: true, firewalled: 2 }, `it loads, the firewall in force:\n${out}`);
        t.has('eslint.config.mjs', 'THE PLATFORM FIREWALL');
        // Declared above the binding: the array calls moduleBoundaries(platformConstraints) as it is evaluated.
        t.ok(/const platformConstraints = \[[\s\S]*\];\n\n[\s\S]*const moduleBoundaries = [^\n]*\n\n[\s\S]*const neverShipsBoundaries = [\s\S]*?\];\n\nconst eslintConfig = \[\n {4}\/\/ THE PLATFORM FIREWALL/.test(out), `declared before the binding, coverage block first:\n${out}`);
        t.ok(out.trimEnd().endsWith('export default eslintConfig;'), `the export stays as Nx wrote it:\n${out}`);
        t.occurrences('eslint.config.mjs', 'moduleBoundaries(platformConstraints)', 2);
        t.has('eslint.config.mjs', 'enforceBuildableLibDependency: true');
        t.hasNot('eslint.config.mjs', 'sourceTag: "*"'); // Nx's stock catch-all, hoisted out with the options
        t.ok(ctx.logs.some((line) => line.includes("removed Nx's stock catch-all")), `the catch-all's removal reported:\n${ctx.logs.join('\n')}`);
        t.ok(tags(tree, 'brand').includes('platform:web'), `brand (firebase/auth), classified as the firewall arrives: ${tags(tree, 'brand')}`);
        t.equal(t.json('nx.json')?.sync?.globalGenerators, ['@bespunky/nx-tools:platform-sync'], 'the sync generator registered with it');
      },
    },
    {
      name: 'the firewall\'s writer: every config it extends still LOADS, the firewall in force; what it cannot extend safely is refused by name',
      setup: () => workspace(),
      run: (tree, ctx) => {
        const fw = ctx.load('platform/firewall');
        const table = ctx.load('platform/externals').tableExternals([]);
        ctx.written = WRITER_SHAPES.map((shape) => fw.insertPlatformFirewall(shape.source, 'eslint.config.mjs', table, 'yarn nx'));
      },
      expect: async (tree, t, ctx) => {
        for (const [i, shape] of WRITER_SHAPES.entries()) {
          const edit = ctx.written[i];
          if (shape.refused) {
            t.ok('refused' in edit && shape.refused.test(edit.refused), `${shape.name}: ${edit.refused ?? `written:\n${edit.source}`}`);
            continue;
          }
          if ('refused' in edit) { t.ok(false, `${shape.name}: refused — ${edit.refused}`); continue; }
          let result;
          try { result = await loaded(edit.source); } catch (error) { result = `does not load: ${error.message}`; }
          t.equal(result, { array: true, coverageFirst: true, scopedLast: true, firewalled: shape.firewalled }, `${shape.name}:\n${edit.source}`);
          t.ok(shape.shape(edit.source), `${shape.name} — its shape:\n${edit.source}`);
        }
      },
    },
    {
      name: 'never-ships files: the policy a project declares widens ITS constraints for those files only — mayUse, allow, files; shipping code is untouched',
      setup: () => workspace(),
      run: async (tree, ctx) => {
        const fw = ctx.load('platform/firewall');
        const table = ctx.load('platform/externals').tableExternals([]);
        const own = `import nx from '@nx/eslint-plugin';

export default [
  ...nx.configs['flat/base'],
  {
    files: ['**/*.ts'],
    rules: {
      '@nx/enforce-module-boundaries': [
        'error',
        {
          allow: ['^shipping-escape$'],
          depConstraints: [
            { sourceTag: 'type:feature', onlyDependOnLibsWithTags: ['type:feature', 'type:util'] },
            { sourceTag: 'type:util', onlyDependOnLibsWithTags: ['type:util'], bannedExternalImports: ['left-pad'] },
            { sourceTag: 'type:app', notDependOnLibsWithTags: ['type:ui'] },
            { sourceTag: 'type:leaf', onlyDependOnLibsWithTags: [] },
          ],
        },
      ],
    },
  },
];
`;
        const written = fw.insertPlatformFirewall(own, 'eslint.config.mjs', table, 'yarn nx');
        const declared = `const NEVER_SHIPS = { files: ['**/testing/**'], mayUse: ['type:tooling'], allow: ['../../harness/**'] };`;
        const filled = written.source.replace('const NEVER_SHIPS = { files: [], mayUse: [], allow: [] };', declared);
        ctx.empty = await loadBlocks(written.source);
        ctx.filled = await loadBlocks(filled);
        ctx.refused = 'refused' in written ? written.refused : null;
        ctx.source = filled;
        ctx.read = fw.readNeverShips;
        ctx.readEmpty = fw.readNeverShips(written.source, 'eslint.config.mjs');
        ctx.readFilled = fw.readNeverShips(filled, 'eslint.config.mjs');
        ctx.readNone = fw.readNeverShips(own, 'eslint.config.mjs');
        const bad = (text) => {
          try { return fw.readNeverShips(text, 'eslint.config.mjs'); } catch (error) { return error.message; }
        };
        ctx.readComputed = bad(`const NEVER_SHIPS = build();\n`);
        ctx.readSpread = bad(`const NEVER_SHIPS = { files: [...EXTRA] };\n`);
        ctx.readImported = bad(`import { NEVER_SHIPS } from './policy.mjs';\nexport default [{ files: [...NEVER_SHIPS.files] }];\n`);
        ctx.readShorthand = bad(`const files = ['x/**'];\nconst NEVER_SHIPS = { files, mayUse: [], allow: [] };\n`);
        const scopes = ctx.load('platform/scopes');
        ctx.scopes = [scopes.scopeOf('apps/x/preview/a.mjs'), scopes.scopeOf('apps/x/preview/a.mjs', ['apps/x/preview/**']), scopes.scopeOf('a/b.spec.ts', ['x/**'])];
      },
      expect: (tree, t, ctx) => {
        t.ok(!ctx.refused, `written: ${ctx.refused}`);
        const entry = (block) => Object.fromEntries(block.rules[RULE][1].depConstraints.filter((c) => c.sourceTag !== '*').map((c) => [c.sourceTag, c]));
        const tests = (blocks) => blocks.find((b) => b.files?.some((f) => f.includes('__tests__')));
        const tools = (blocks) => blocks.at(-1);
        const ssr = (blocks) => blocks.find((b) => b.files?.includes('**/src/server.ts'));

        // Empty policy: nothing changes for anyone — the never-ships blocks equal the own constraints (plus the catch-all).
        for (const block of [tests(ctx.empty), tools(ctx.empty)]) {
          t.equal(entry(block)['type:feature'].onlyDependOnLibsWithTags, ['type:feature', 'type:util'], 'empty policy: the own constraint, as it was');
          t.equal(block.rules[RULE][1].allow, ['^shipping-escape$'], 'empty policy: only the workspace-wide allow');
          t.ok(block.rules[RULE][1].depConstraints.some((c) => c.sourceTag === '*'), 'a project with no tag still matches a constraint');
        }

        // Declared: widened in the never-ships blocks (the tests block, the one `files` extends, and the tool configs).
        const declaredFiles = ctx.filled.find((b) => b.files?.includes('**/testing/**'));
        t.ok(declaredFiles && declaredFiles === tests(ctx.filled), '`files` joins the tests block, which is never-ships');
        for (const block of [tests(ctx.filled), tools(ctx.filled)]) {
          const own = entry(block);
          t.equal(own['type:feature'].onlyDependOnLibsWithTags, ['type:feature', 'type:util', 'type:tooling'], 'mayUse added to an onlyDependOnLibsWithTags');
          t.equal(own['type:util'].onlyDependOnLibsWithTags, ['type:util', 'type:tooling'], 'every such constraint');
          t.equal(own['type:util'].bannedExternalImports, ['left-pad'], 'a ban on an external package is a prohibition: kept');
          t.equal(own['type:app'], { sourceTag: 'type:app', notDependOnLibsWithTags: ['type:ui'] }, 'a constraint that only forbids is not widened');
          t.equal(own['type:leaf'].onlyDependOnLibsWithTags, [], 'an EMPTY list (Nx: only untagged projects) is left as it is — appending would make it stricter');
          t.equal(block.rules[RULE][1].allow, ['^shipping-escape$', '../../harness/**'], 'allow: the workspace-wide, then the never-ships one');
        }
        // Shipping code: the coverage block, the workspace's own entry, the SSR half — none of it moved.
        for (const block of [ctx.filled[0], ssr(ctx.filled), ctx.filled.find((b) => b.files?.includes('**/*.ts') && b !== ctx.filled[0])].filter(Boolean)) {
          t.equal(entry(block)['type:feature'].onlyDependOnLibsWithTags, ['type:feature', 'type:util'], 'shipping code is not widened');
          t.equal(block.rules[RULE][1].allow, ['^shipping-escape$'], 'and gets no never-ships allow');
        }

        // The reader the classifier uses.
        t.equal(ctx.readEmpty, { files: [] }, 'declared, empty');
        t.equal(ctx.readFilled, { files: ['**/testing/**'] }, 'declared files');
        t.equal(ctx.readNone, null, 'no declaration: null');
        t.ok(/NEVER_SHIPS.*not an object literal.*without running it/s.test(ctx.readComputed), `refused clearly: ${ctx.readComputed}`);
        t.ok(/NEVER_SHIPS.*\.files is not an array of string literals/.test(ctx.readSpread), `refused clearly: ${ctx.readSpread}`);
        t.ok(/NEVER_SHIPS.*used but not declared in this file/.test(ctx.readImported), `an imported policy is refused, not read as empty: ${ctx.readImported}`);
        t.ok(/NEVER_SHIPS.*shorthand, spread or method property/.test(ctx.readShorthand), `a shorthand property is refused, not read as empty: ${ctx.readShorthand}`);
        t.equal(ctx.scopes, ['ships', 'never-ships', 'never-ships'], 'scopeOf: declared globs are never-ships, the house\'s still are');
      },
    },
    {
      name: 'never-ships files: 0.58.0 moves a stock firewall onto the policy, and the migrated config LOADS with the same blocks a fresh one has',
      setup: () => {
        const tree = workspace();
        tree.write('eslint.config.mjs', readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../../test-migrations/cases/0.52.0-stock-firewall/eslint.config.mjs'), 'utf8'));
        return tree;
      },
      run: async (tree, ctx) => {
        await ctx.load('migrations/0.58.0/scope-never-ships-policy').default(tree);
        ctx.blocks = await loadBlocks(tree.read('eslint.config.mjs', 'utf8'));
        ctx.summary = await loaded(tree.read('eslint.config.mjs', 'utf8'));
      },
      expect: (tree, t, ctx) => {
        t.equal(ctx.summary, { array: true, coverageFirst: true, scopedLast: true, firewalled: 2 }, 'loads, the firewall in force');
        const never = [ctx.blocks.find((b) => b.files?.some((f) => f.includes('__tests__'))), ctx.blocks.at(-1)];
        for (const block of never) t.equal(block.rules[RULE][1].depConstraints, [{ sourceTag: '*', onlyDependOnLibsWithTags: ['*'] }], 'the catch-all, once');
      },
    },
    {
      name: 'never-ships files: the classifier treats a declared glob as lint does — its imports are no evidence of where the product runs',
      setup: () => {
        const tree = workspace();
        lib(tree, 'packages/seeded', { 'src/index.ts': 'export const x = 1;\n', 'src/testing/seed.ts': "import { getAuth } from 'firebase-admin/auth';\n" });
        lib(tree, 'packages/plain', { 'src/index.ts': 'export const x = 1;\n', 'src/testing/seed.ts': "import { getAuth } from 'firebase-admin/auth';\n" });
        return tree;
      },
      run: (tree, ctx) => {
        const fw = ctx.load('platform/firewall');
        const table = ctx.load('platform/externals').tableExternals([]);
        const source = (policy) =>
          fw.insertPlatformFirewall(ESLINT, 'eslint.config.mjs', table, 'yarn nx').source.replace('const NEVER_SHIPS = { files: [], mayUse: [], allow: [] };', policy);
        const platformOf = (name) => ctx.load('platform/classify').classifyWorkspace(tree, table).get(name)?.platform;
        tree.write('eslint.config.mjs', source('const NEVER_SHIPS = { files: [], mayUse: [], allow: [] };'));
        ctx.before = platformOf('seeded');
        tree.write('eslint.config.mjs', source("const NEVER_SHIPS = { files: ['**/testing/**'], mayUse: [], allow: [] };"));
        ctx.after = platformOf('seeded');
      },
      expect: (tree, t, ctx) => {
        t.equal(ctx.before, 'server', 'a /testing folder that is not declared is the project\'s code: firebase-admin makes it server');
        t.ok(ctx.after !== 'server', `declared never-ships, the same import is no evidence: ${ctx.after}`);
      },
    },
    {
      name: 'the firewall\'s writer: an old-shaped config elsewhere in the house (defineConfig), parsed back',
      setup: () => {
        const tree = workspace();
        // The plugin the firewall imports is declared, as in any workspace Nx's lint generator set up.
        updateJson(tree, 'package.json', (pkg) => ({ ...pkg, devDependencies: { ...pkg.devDependencies, '@nx/eslint-plugin': '23.1.0' } }));
        tree.write('eslint.config.mjs', "import { defineConfig } from 'eslint/config';\n\nexport default defineConfig([\n  { files: ['**/*.ts'] },\n]);\n");
        return tree;
      },
      run: async (tree, ctx) => {
        await ctx.load('generators/firebase-emulators/generator').default(tree, { workspaceName: SCOPE });
      },
      expect: (tree, t) => {
        const out = t.read('eslint.config.mjs');
        t.ok(out.includes("import nx from '@nx/eslint-plugin';"), `the plugin import is added:\n${out}`);
        t.ok(/const platformConstraints = \[[\s\S]*\];\n\n[\s\S]*const moduleBoundaryOptions = \{\};\nconst moduleBoundaries = [^\n]*\n\n[\s\S]*const neverShipsBoundaries = [\s\S]*?\];\n\nexport default defineConfig\(\[/.test(out), `declared before the export:\n${out}`);
        // The rule was configured nowhere: the firewall's own block configures it, registering the plugin it imported.
        t.ok(/defineConfig\(\[\n  \/\/ THE PLATFORM FIREWALL[^\n]*\n  \{\n    files: \[[^\n]*\],\n    plugins: \{ '@nx': nx \},\n    rules: \{ '@nx\/enforce-module-boundaries': moduleBoundaries\(platformConstraints\) \},\n  \},\n  \{ files: \['\*\*\/\*\.ts'\] \},\n  \/\/ THE PLATFORM FIREWALL/.test(out), `the coverage block first, the scoped ones appended:\n${out}`);
      },
    },
  ],
};
