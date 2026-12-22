// 0.60.0 — the first house-file bases: what the house last wrote into a shared file that has no house region, so the
// generators can merge into it again. The shapes it meets: every stock revision (frozen beside the 0.56.0 rung), the
// three files of the project that reported it (sanitised: stock barrel plus its own exports, a STRUCTURE.md with its
// own tokens and mixins, a tab label put on tokens), a file of the project's own that resembles nothing, a file with its
// region, and a workspace with neither.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { PAYLOAD, requireFromRepo } from '../../test-support/payload.mjs';

const { addProjectConfiguration } = requireFromRepo('@nx/devkit');
const HOUSE = join(PAYLOAD, 'src/migrations/0.56.0/house-regions');
const DS = 'packages/design-system';
const BARREL = `${DS}/src/index.ts`;
const DOC = `${DS}/STRUCTURE.md`;
const TAB = 'apps/shop/src/app/worktree-tab-label.ts';
const DIR = '.bespunky/house-files';
const baseOf = (path) => `${DIR}/${path}.base`;
const unmarked = (text) => text.split('\n').filter((line) => !/@bespunky\/[\w-]+:(start|end)/.test(line)).join('\n');
const VALUES = { importPath: '@acme/design-system', root: DS, name: 'design-system', specifier: 'design-system/styles', tokenPrefix: 'ds', prefix: 'bs', mainTreeSlug: 'acme', workspaceName: 'acme', designPhaseSkills: '' };
const fill = (text) => text.replace(/\{\{(\w+)\}\}/g, (m, token) => VALUES[token] ?? m);
const REAL = (file) => readFileSync(new URL(`../fixtures/0.60.0-regionless/${file}`, import.meta.url), 'utf8');

const designSystem = (tree) => {
  addProjectConfiguration(tree, 'design-system', { root: DS, projectType: 'library', tags: ['type:design-system'] });
  tree.write(`${DS}/package.json`, JSON.stringify({ name: '@acme/design-system' }));
};
const app = (tree) => addProjectConfiguration(tree, 'shop', { root: 'apps/shop', projectType: 'application' });
const workspaceWith = (files) => (tree) => {
  designSystem(tree);
  app(tree);
  tree.write('package.json', JSON.stringify({ name: 'acme' }));
  for (const [path, text] of Object.entries(files)) tree.write(path, text);
};
const marks = (text) => (text.match(/@bespunky\/[\w-]+:(start|end)/g) ?? []).length;

const stockCases = [
  ['angular-index', BARREL],
  ['neutral-index', BARREL],
  ['angular-structure', DOC],
  ['neutral-structure', DOC],
  ['tab-label', TAB],
].flatMap(([kind, path]) =>
  readdirSync(join(HOUSE, 'stock', kind))
    .sort()
    .map((file) => {
      const text = fill(readFileSync(join(HOUSE, 'stock', kind, file), 'utf8'));
      return {
        name: `stock ${kind} @${file.replace('.tpl', '')} → recorded as its own base, the file untouched`,
        setup: workspaceWith({ [path]: text }),
        expect: (tree, t) => {
          t.equal(t.read(path), text, 'the file is not touched');
          t.equal(marks(t.read(baseOf(path))), 2, 'its base is in region shape');
          t.equal(unmarked(t.read(baseOf(path))), text, 'and is otherwise what is there');
        },
      };
    }),
);

const THREE = { [BARREL]: REAL('index.ts'), [DOC]: REAL('STRUCTURE.md'), [TAB]: REAL('tab.ts') };
// The same three with their house regions, as 0.56.0 writes them — carrying a region is what the rung skips on.
const MARKED = {
  [BARREL]: fill(readFileSync(join(HOUSE, 'target/angular-index.tpl'), 'utf8')),
  [DOC]: fill(readFileSync(join(HOUSE, 'target/angular-structure.tpl'), 'utf8')),
  [TAB]: fill(readFileSync(join(HOUSE, 'target/tab-label.tpl'), 'utf8')),
};

export default {
  name: '0.60.0 · record-house-file-bases',
  ladder: ['0.60.0/record-house-file-bases'],
  cases: [
    ...stockCases,
    {
      name: 'the reported project’s three files each get a base; none is touched',
      setup: workspaceWith(THREE),
      expect: (tree, t, lines) => {
        for (const [path, text] of Object.entries(THREE)) {
          t.equal(t.read(path), text, `${path} is not touched`);
          const base = t.read(baseOf(path)) ?? '';
          t.equal(marks(base), 2, `${path} has a base in region shape`);
          t.ok(!/\{\{\w+\}\}/.test(base), 'no unrendered token');
          t.ok(!/Rewritten on every run|do not edit by hand/.test(base), 'the header 0.56.0 removed is not in the base');
        }
        t.ok(lines.some((line) => line.includes('wrote ') && line.includes(baseOf(TAB))), `says what it seeded:\n${lines.join('\n')}`);
      },
      historicalShapes: [
        {
          name: 'the 0.56.0 region shapes (8ec22591 onwards, marked by 0.56.0)',
          diverges: 'a file with its region needs no base from the rung: the generators record one as they rewrite it',
          setup: workspaceWith(MARKED),
          expect: (tree, t) => t.missing(DIR),
        },
      ],
    },
    {
      name: 'a file that resembles nothing the house wrote gets no base, and is reported',
      setup: workspaceWith({ [BARREL]: "export { Button } from './lib/button';\nexport { Card } from './lib/card';\n" }),
      expect: (tree, t, lines) => {
        t.missing(DIR);
        t.ok(lines.some((line) => line.includes(BARREL) && line.includes('resembles nothing')), `says why:\n${lines.join('\n')}`);
      },
    },
    {
      name: 'a stock barrel that grew long beside the house\'s lines still descends from it (the share is of the shape, not the file)',
      setup: workspaceWith({
        [BARREL]: fill(readFileSync(join(HOUSE, 'stock', 'angular-index', readdirSync(join(HOUSE, 'stock', 'angular-index')).sort()[0]), 'utf8')) +
          Array.from({ length: 80 }, (_, i) => `export { Thing${i} } from './lib/thing-${i}';`).join('\n') + '\n',
      }),
      expect: (tree, t) => t.ok(t.read(baseOf(BARREL)) !== null, 'a base is recorded'),
    },
    {
      name: 'a record that exists is never overwritten',
      setup: workspaceWith({ [BARREL]: REAL('index.ts'), [baseOf(BARREL)]: 'mine\n' }),
      expect: (tree, t) => t.equal(t.read(baseOf(BARREL)), 'mine\n', 'kept'),
    },
    {
      name: 'a workspace with no shared file writes nothing',
      setup: (tree) => app(tree),
      expect: (tree, t) => t.missing(DIR),
    },
  ],
};
