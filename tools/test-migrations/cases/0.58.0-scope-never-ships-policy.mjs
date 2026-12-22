// 0.58.0 — an existing platform firewall gets the never-ships policy: `NEVER_SHIPS`, `neverShipsBoundaries`, and its two
// never-ships blocks moved onto them.
//
// The shape it meets: the firewall exactly as 0.50.0 through the 0.57 line wrote it (0.52.0-stock-firewall/, taken from
// 6b85dd69; every release in between wrote the same two never-ships blocks — `git log -L` on `scopedBlocks` in
// platform/firewall.ts shows no change from 3e604a26, where the firewall became one rule instance, to 0.57.4). It reads
// `moduleBoundaries([<catch-all>])` inside a block with the house's exact `files` as its marker, so a project that
// reformatted still migrates and one that changed the block does not.
//
// historicalShapes: the rung skips a config already carrying `NEVER_SHIPS`, and no earlier release shipped one (it is
// born in 0.58.0), so there is no marked shape to list. The entry below is the one other UNMARKED shape a project can be
// in when this rung runs — the stock firewall after the 0.52.0 rung (the driver bans added), built from the 6b85dd69
// fixture by adding those bans: its ban lists differ and nothing else, so it ends with the same never-ships blocks.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CONFIG = 'eslint.config.mjs';
const STOCK = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '0.52.0-stock-firewall', CONFIG), 'utf8');
const ANY = "{ sourceTag: '*', onlyDependOnLibsWithTags: ['*'] }";
const swap = (from, to, source = STOCK) => {
  if (!source.includes(from)) throw new Error(`the stock firewall no longer holds: ${from}`);
  return source.replace(from, to);
};
const TESTS_BLOCK = "files: ['**/*.{spec,test}.{ts,tsx,cts,mts,js,jsx,cjs,mjs}', '**/test-setup.{ts,tsx,cts,mts,js,jsx,cjs,mjs}', '**/{e2e,__tests__,__mocks__}/**'],";

// What the stock config becomes, as text the assertions below compare against.
const MIGRATED_TESTS = TESTS_BLOCK.replace("'**/{e2e,__tests__,__mocks__}/**'],", "'**/{e2e,__tests__,__mocks__}/**', ...NEVER_SHIPS.files],");
const POSTGRES = ['pg', 'pg-native', 'pg-pool'].flatMap((d) => [`      '${d}',`, `      '${d}/*',`]).join('\n');

export default {
  name: '0.58.0 · scope-never-ships-policy',
  ladder: ['0.58.0/scope-never-ships-policy'],
  cases: [
    {
      name: 'the stock firewall: the policy is declared after moduleBoundaries (empty), both never-ships blocks take its entry, the tests block gains `files`; nothing else changes',
      setup: (tree) => tree.write(CONFIG, STOCK),
      expect: (tree, t, logs) => {
        t.has(CONFIG, 'const NEVER_SHIPS = { files: [], mayUse: [], allow: [] };');
        t.has(CONFIG, "const neverShipsBoundaries = [\n  'error',\n  {\n    ...moduleBoundaryOptions,");
        t.ok(
          t.read(CONFIG).indexOf('const moduleBoundaries = ') < t.read(CONFIG).indexOf('const NEVER_SHIPS =') && t.read(CONFIG).indexOf('const neverShipsBoundaries') < t.read(CONFIG).indexOf('export default'),
          'declared after the hoisted entry, before the config uses it',
        );
        t.has(CONFIG, MIGRATED_TESTS);
        t.occurrences(CONFIG, "rules: { '@nx/enforce-module-boundaries': neverShipsBoundaries }", 2);
        t.occurrences(CONFIG, ANY, 1);
        t.hasNot(CONFIG, 'moduleBoundaries([{');
        // The shipping blocks are as they were.
        t.occurrences(CONFIG, 'moduleBoundaries(platformConstraints)', 2);
        t.has(CONFIG, "files: ['**/*.config.{ts,tsx,cts,mts,js,jsx,cjs,mjs}'],\n    ignores: ['**/src/**'],");
        t.ok(logs.some((l) => l.includes('declared NEVER_SHIPS')) && logs.some((l) => l.includes('tests block now takes')), `reported: ${logs.join(' | ')}`);
        t.ok(!logs.some((l) => l.startsWith('[warn]')), `nothing left to report: ${logs.join(' | ')}`);
        // The comments that told the old story are rewritten to the policy's.
        t.hasNot(CONFIG, '(any project may reach any)');
        t.hasNot(CONFIG, "// Not judged: tests and the tools' own configs (they never ship), and in a platform:web project the server half");
        t.has(CONFIG, "// Tests and the tools' own configs never ship (nor does what `NEVER_SHIPS.files` adds): the firewall does not judge");
        t.has(CONFIG, '// at the end of this config. `NEVER_SHIPS`, above them, says what those files may additionally use.');
      },
      historicalShapes: [
        {
          name: 'after 0.52.0/ban-postgres-drivers-from-web: the same blocks, longer ban lists',
          diverges: "its ban lists carry the 0.52.0 drivers; the never-ships blocks end identical (asserted)",
          setup: (tree) => tree.write(CONFIG, swap("      'express/*',\n    ],\n  },\n  {\n    sourceTag: 'platform:server',", `      'express/*',\n${POSTGRES}\n    ],\n  },\n  {\n    sourceTag: 'platform:server',`)),
          expect: (tree, t) => {
            t.has(CONFIG, MIGRATED_TESTS);
            t.occurrences(CONFIG, "rules: { '@nx/enforce-module-boundaries': neverShipsBoundaries }", 2);
            t.has(CONFIG, "      'pg-pool/*',\n    ],");
          },
        },
      ],
    },
    {
      name: 'a project that reformatted the blocks (own spacing, trailing commas) still migrates: the marker is the exact globs, not the whitespace',
      setup: (tree) =>
        tree.write(
          CONFIG,
          swap(
            "    rules: { '@nx/enforce-module-boundaries': moduleBoundaries([{ sourceTag: '*', onlyDependOnLibsWithTags: ['*'] }]) },\n  },\n  {\n    files: ['**/*.config",
            "    rules: {\n      '@nx/enforce-module-boundaries': moduleBoundaries([\n        { sourceTag: '*', onlyDependOnLibsWithTags: ['*'] },\n      ]),\n    },\n  },\n  {\n    files: ['**/*.config",
          ),
        ),
      expect: (tree, t, logs) => {
        t.has(CONFIG, MIGRATED_TESTS);
        t.occurrences(CONFIG, "'@nx/enforce-module-boundaries': neverShipsBoundaries", 2);
        t.hasNot(CONFIG, 'moduleBoundaries([');
        t.ok(!logs.some((l) => l.startsWith('[warn]')), `nothing to report: ${logs.join(' | ')}`);
      },
    },
    {
      name: 'a hand-edited block is left exactly as it is and named; the other block and the declaration still land',
      setup: (tree) => tree.write(CONFIG, swap("'**/{e2e,__tests__,__mocks__}/**'],", "'**/{e2e,__tests__,__mocks__}/**', '**/fixtures/**'],")),
      expect: (tree, t, logs) => {
        t.has(CONFIG, "'**/{e2e,__tests__,__mocks__}/**', '**/fixtures/**'],\n    rules: { '@nx/enforce-module-boundaries': moduleBoundaries([{ sourceTag: '*', onlyDependOnLibsWithTags: ['*'] }]) },");
        t.hasNot(CONFIG, '...NEVER_SHIPS.files]');
        t.occurrences(CONFIG, "rules: { '@nx/enforce-module-boundaries': neverShipsBoundaries }", 1);
        t.has(CONFIG, 'const NEVER_SHIPS = { files: [], mayUse: [], allow: [] };');
        const reported = logs.find((l) => l.startsWith('[warn]') && l.includes('still uses the catch-all entry'));
        t.ok(reported && reported.includes('**/*.{spec,test}.{ts,tsx,cts,mts,js,jsx,cjs,mjs}') && reported.includes('neverShipsBoundaries'), `named, with what to change: ${logs.join(' | ')}`);
      },
    },
    {
      name: "the house's tests globs with an entry the project changed: left as it is and named, never skipped silently",
      setup: (tree) =>
        tree.write(
          CONFIG,
          swap(
            "    rules: { '@nx/enforce-module-boundaries': moduleBoundaries([{ sourceTag: '*', onlyDependOnLibsWithTags: ['*'] }]) },\n  },\n  {\n    files: ['**/*.config",
            "    rules: { '@nx/enforce-module-boundaries': 'off' },\n  },\n  {\n    files: ['**/*.config",
          ),
        ),
      expect: (tree, t, logs) => {
        t.has(CONFIG, "rules: { '@nx/enforce-module-boundaries': 'off' },");
        t.occurrences(CONFIG, "rules: { '@nx/enforce-module-boundaries': neverShipsBoundaries }", 1);
        const named = logs.find((l) => l.startsWith('[warn]') && l.includes('tests block') && l.includes('entry the house did not write'));
        t.ok(named && named.includes('...NEVER_SHIPS.files'), `named, with what to change: ${logs.join(' | ')}`);
        t.ok(logs.some((l) => l.startsWith('[warn]') && l.includes('no block spreads')), `and that the files are inert until a block spreads them: ${logs.join(' | ')}`);
      },
    },
    {
      name: 'both blocks hand-edited: nothing is rewritten, both are named, and the declaration is written so the change is possible',
      setup: (tree) =>
        tree.write(
          CONFIG,
          swap("ignores: ['**/src/**'],", "ignores: ['**/src/**', '**/generated/**'],", swap("'**/{e2e,__tests__,__mocks__}/**'],", "'**/{e2e,__tests__,__mocks__}/**', '**/fixtures/**'],")),
        ),
      expect: (tree, t, logs) => {
        t.occurrences(CONFIG, 'moduleBoundaries([{', 2);
        t.hasNot(CONFIG, "rules: { '@nx/enforce-module-boundaries': neverShipsBoundaries }");
        t.has(CONFIG, 'const NEVER_SHIPS =');
        t.equal(logs.filter((l) => l.startsWith('[warn]') && l.includes('still uses the catch-all entry')).length, 2, `both named: ${logs.join(' | ')}`);
      },
    },
    {
      name: 'a firewall whose never-ships blocks the project deleted: the policy is declared, and it is said that nothing uses it yet',
      setup: (tree) => tree.write(CONFIG, STOCK.slice(0, STOCK.indexOf('  // Tests and the tools')) + '];\n'),
      expect: (tree, t, logs) => {
        t.has(CONFIG, 'const NEVER_SHIPS =');
        t.ok(logs.some((l) => l.startsWith('[warn]') && l.includes('no never-ships block of the house')), `said: ${logs.join(' | ')}`);
      },
    },
    {
      name: "the severity is the project's own: a hoisted `moduleBoundaries` that warns gives a never-ships entry that warns",
      setup: (tree) => tree.write(CONFIG, swap("const moduleBoundaries = (platform) => ['error',", "const moduleBoundaries = (platform) => ['warn',")),
      expect: (tree, t) => t.has(CONFIG, "const neverShipsBoundaries = [\n  'warn',\n"),
    },
    {
      name: 'a firewall that already declares the policy: untouched',
      setup: (tree) => tree.write(CONFIG, `${STOCK}\n// const NEVER_SHIPS = ours;\nvoid NEVER_SHIPS;\n`),
      expect: (tree, t, logs) => {
        t.ok(t.read(CONFIG) === `${STOCK}\n// const NEVER_SHIPS = ours;\nvoid NEVER_SHIPS;\n`, 'byte-identical');
        t.ok(!logs.length, `silent: ${logs.join(' | ')}`);
      },
    },
    {
      name: 'a config whose hoisted `moduleBoundaries` is not the shape the firewall writes: left, reported with the reason',
      setup: (tree) => tree.write(CONFIG, swap(/const moduleBoundaries = [^\n]*\n/.exec(STOCK)[0], 'const moduleBoundaries = buildEntry();\n')),
      expect: (tree, t, logs) => {
        t.hasNot(CONFIG, 'NEVER_SHIPS');
        t.ok(logs.some((l) => l.startsWith('[warn]') && l.includes('left as it is') && l.includes('moduleBoundaries')), `reported: ${logs.join(' | ')}`);
      },
    },
    {
      name: 'no firewall (an ESLint config without platformConstraints): nothing',
      setup: (tree) => tree.write(CONFIG, "import nx from '@nx/eslint-plugin';\n\nexport default [...nx.configs['flat/base']];\n"),
      expect: (tree, t, logs) => {
        t.hasNot(CONFIG, 'NEVER_SHIPS');
        t.ok(!logs.length, `silent: ${logs.join(' | ')}`);
      },
    },
    {
      name: 'no ESLint config at all: nothing',
      setup: () => {},
      expect: (tree, t) => t.missing(CONFIG),
    },
    {
      name: 'the upstream ladder: a 0.49 project gets the policy from 0.50.0 (the live shape) and this rung finds it there',
      ladder: ['0.50.0/close-the-platform-firewall', '0.58.0/scope-never-ships-policy'],
      setup: (tree) =>
        tree.write(
          CONFIG,
          `import nx from '@nx/eslint-plugin';

export default [
  ...nx.configs['flat/base'],
  {
    files: ['**/*.ts'],
    rules: {
      '@nx/enforce-module-boundaries': [
        'error',
        {
          enforceBuildableLibDependency: true,
          allow: [],
          depConstraints: [
            { sourceTag: 'platform:web', bannedExternalImports: ['firebase-admin', 'firebase-admin/*', 'firebase-functions', 'firebase-functions/*'] },
            { sourceTag: 'platform:server', bannedExternalImports: ['firebase', 'firebase/*', '@angular/*'] },
          ],
        },
      ],
    },
  },
];
`,
        ),
      expect: (tree, t, logs) => {
        t.occurrences(CONFIG, 'const NEVER_SHIPS =', 1);
        t.occurrences(CONFIG, "'@nx/enforce-module-boundaries': neverShipsBoundaries", 2);
        t.ok(!logs.some((l) => l.includes('0.58.0/scope-never-ships-policy')), `this rung said nothing: ${logs.filter((l) => l.includes('0.58.0')).join(' | ')}`);
      },
    },
  ],
};
