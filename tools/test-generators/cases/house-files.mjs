// A SHARED FILE WITHOUT ITS HOUSE REGION — merged three ways against what the house last wrote (.bespunky/house-files/<path>.base).
//
// Until 0.60.0 such a file was the project's for good and no house change reached it again. These give the generator
// (or, for a project coming from before, the rung and then the generator) a regionless file and assert: a clean merge
// keeps both sides' changes and puts the markers back; a conflict leaves the file byte for byte and says where; a file
// with its region behaves as before; and the three shapes a real project reported in.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PAYLOAD, requireFromRepo, REPO } from '../../test-support/payload.mjs';
import { workspace, angularApp, RESOLVED } from '../workspaces.mjs';

const { addProjectConfiguration, updateJson } = requireFromRepo('@nx/devkit');
const DS = `${RESOLVED.hybrid.libsDir}/design-system`;
const BARREL = `${DS}/src/index.ts`;
const baseOf = (path) => `.bespunky/house-files/${path}.base`;
const pendingOf = (path) => `.bespunky/house-files/${path}.pending`;
const TAB = 'apps/shop/src/app/worktree-tab-label.ts';
const template = (path) => readFileSync(join(PAYLOAD, 'src', path), 'utf8');
const REAL = (file) => readFileSync(join(REPO, 'tools/test-migrations/fixtures/0.60.0-regionless', file), 'utf8');

const neutralDesignSystem = () => {
  const tree = workspace();
  addProjectConfiguration(tree, 'design-system', { root: DS, projectType: 'library', tags: ['type:design-system'] });
  tree.write(`${DS}/package.json`, JSON.stringify({ name: '@acme/design-system' }));
  return tree;
};
const SEEDED = () => template('generators/design-system/neutral/src/index.ts.tpl').replaceAll('{{importPath}}', '@acme/design-system');
const unmarked = (text) => text.split('\n').filter((line) => !/@bespunky\/[\w-]+:(start|end)/.test(line)).join('\n');
const record = (tree, path, base) => tree.write(baseOf(path), base);
const houseDoc = (ctx) => ctx.load('generators/house-doc/generator').default;
// The house as it was "last time": its region also exported a name it has since retired.
const EARLIER = () => SEEDED().replace(/^export \{ setMode/m, "export { legacy } from './lib/legacy';\nexport { setMode");
const theirEdit = (text) => text.replace('export { legacy }', 'export { legacy as old }');
const OURS = "\n// Ours.\nexport { DsMotion } from './lib/ds-motion';\n";

const designSystem = async (tree, ctx) => {
  await ctx.load('generators/design-system/generator').default(tree, { skipFormat: true });
};

export default {
  name: 'house files · a shared file without its region merges three ways',
  cases: [
    {
      name: 'a clean merge: the house’s change and the project’s export both land, and the markers are back',
      setup: () => {
        const tree = neutralDesignSystem();
        const base = EARLIER();
        record(tree, BARREL, base);
        tree.write(BARREL, unmarked(base) + OURS);
        return tree;
      },
      run: designSystem,
      expect: (tree, t) => {
        const after = t.read(BARREL);
        t.equal(after, SEEDED() + OURS, "today's house text, its region marked again, and the project's export after it");
        t.ok(t.read(baseOf(BARREL)) === SEEDED(), 'the base moved to today’s render');
        t.missing(pendingOf(BARREL));
      },
    },
    {
      name: 'only the markers had gone: the report says they are back and nothing else changed',
      setup: () => {
        const tree = neutralDesignSystem();
        record(tree, BARREL, SEEDED());
        tree.write(BARREL, unmarked(SEEDED()) + OURS);
        return tree;
      },
      run: designSystem,
      expect: (tree, t, ctx) => {
        t.equal(t.read(BARREL), SEEDED() + OURS, 'the markers are back');
        const said = ctx.logs.join('\n');
        t.ok(said.includes('its region markers are back; nothing else changed'), `the report: ${said}`);
        t.ok(!said.includes('changes were merged'), `claims a merge: ${said}`);
      },
    },
    {
      name: 'the house changes the region’s last line, the project appended right after it: merges clean',
      setup: () => {
        const tree = neutralDesignSystem();
        const base = SEEDED().replace('resolvedMode, ', '');
        record(tree, BARREL, base);
        tree.write(BARREL, `${unmarked(base).replace(/\n$/, '')}\nexport { DsMotion } from './lib/ds-motion';\n`);
        return tree;
      },
      run: designSystem,
      expect: (tree, t) => {
        t.equal(t.read(BARREL), `${SEEDED()}export { DsMotion } from './lib/ds-motion';\n`, 'swapped in place, marked, the append kept');
        t.missing(pendingOf(BARREL));
      },
    },
    {
      name: 'a conflict: the file is left byte for byte, the base stays, and the places are named',
      setup: () => {
        const tree = neutralDesignSystem();
        const base = EARLIER();
        record(tree, BARREL, base);
        tree.write(BARREL, theirEdit(unmarked(base)) + OURS);
        return tree;
      },
      run: designSystem,
      expect: (tree, t, ctx) => {
        const after = t.read(BARREL);
        t.ok(after === theirEdit(unmarked(EARLIER())) + OURS, `untouched:\n${after}`);
        t.ok(!/^(<<<<<<<|=======|>>>>>>>)/m.test(after), 'no conflict marker');
        t.ok(t.read(baseOf(BARREL)) === EARLIER(), 'the base stays');
        t.equal(t.read(pendingOf(BARREL)), SEEDED(), 'the house’s side waits beside the base');
        const said = ctx.logs.find((line) => line.includes(BARREL) && line.includes('NOT updated'));
        t.ok(said && /at your line \d+: you have "export \{ legacy as old/.test(said), `says where:\n${ctx.logs.join('\n')}`);
      },
    },
    {
      name: 'a merge that would export a name twice is a conflict',
      setup: () => {
        const tree = neutralDesignSystem();
        const base = SEEDED().replace(/export \{ DsMode[^\n]*\n|export \{[^}]*resolvedMode[^}]*\}[^\n]*\n/, '');
        record(tree, BARREL, base);
        tree.write(BARREL, `${unmarked(SEEDED()).match(/^export \{[^}]*resolvedMode[^\n]*$/m)[0]}\n${unmarked(base)}`);
        return tree;
      },
      run: designSystem,
      expect: (tree, t, ctx) => {
        t.ok(ctx.logs.some((line) => line.includes('twice')), `refused as a duplicate export:\n${ctx.logs.join('\n')}`);
      },
    },
    {
      name: 'the merge itself (diff3): what merges, what conflicts, and where it says the conflict is',
      setup: () => workspace(),
      run: async () => {},
      expect: (tree, t, ctx) => {
        const { merge3 } = ctx.load('generators/_utils/diff3');
        const m = (base, ours, theirs) => merge3(base.split(''), ours.split(''), theirs.split(''));
        const clean = (base, ours, theirs, want, what) => {
          const r = m(base, ours, theirs);
          t.ok(r.conflicts.length === 0 && r.lines.join('') === want, `${what}: ${JSON.stringify(r)}`);
        };
        clean('abc', 'abc', 'abc', 'abc', 'nothing changed');
        clean('abc', 'aXc', 'abc', 'aXc', 'only the house changed');
        clean('abc', 'abc', 'aXc', 'aXc', 'only the project changed');
        clean('abcde', 'Xbcde', 'abcdY', 'XbcdY', 'both, far apart');
        clean('abc', 'aXc', 'aXc', 'aXc', 'both, the same change');
        clean('', 'X', '', 'X', 'an empty base the house fills');
        const touching = m('abcd', 'aXcd', 'abYd');
        t.ok(touching.conflicts.length === 1, `adjacent changes are one place, as git has it: ${JSON.stringify(touching)}`);
        const placed = m('abcdef', 'abcdeX', 'PQabcdeY');
        t.ok(placed.conflicts.length === 1 && placed.conflicts[0].theirsFrom === 8, `the place is named in the project's numbering: ${JSON.stringify(placed)}`);
      },
    },
    {
      name: 'a file that ends without a newline merges as one that has it, and keeps its own ending',
      setup: () => {
        const tree = neutralDesignSystem();
        const base = EARLIER();
        record(tree, BARREL, base);
        tree.write(BARREL, (unmarked(base) + OURS).replace(/\n$/, ''));
        return tree;
      },
      run: designSystem,
      expect: (tree, t) => t.equal(t.read(BARREL), (SEEDED() + OURS).replace(/\n$/, ''), 'merged, still without a final newline'),
    },
    {
      name: 'a design system linked under its own import path keeps that path in what the house renders',
      setup: () => {
        const tree = neutralDesignSystem();
        tree.write(`${DS}/package.json`, JSON.stringify({ name: '@custom/ui' }));
        updateJson(tree, 'tsconfig.base.json', (json) => ({
          ...json,
          compilerOptions: { ...json.compilerOptions, paths: { ...json.compilerOptions?.paths, '@custom/ui': [`${DS}/src/index.ts`] } },
        }));
        const base = EARLIER().replaceAll('@acme/design-system', '@custom/ui');
        record(tree, BARREL, base);
        tree.write(BARREL, unmarked(base) + OURS);
        return tree;
      },
      run: designSystem,
      expect: (tree, t) => {
        const after = t.read(BARREL);
        t.ok(!after.includes('@acme/design-system'), `no path the workspace does not link:\n${after}`);
      },
    },
    {
      name: 'a file with its region: rewritten between the markers only, and recorded',
      setup: () => {
        const tree = neutralDesignSystem();
        tree.write(BARREL, SEEDED().replace('resolvedMode, ', '') + OURS);
        return tree;
      },
      run: designSystem,
      expect: (tree, t) => {
        t.equal(t.read(BARREL), SEEDED() + OURS, 'the region is restored and the rest kept');
        t.ok(t.read(baseOf(BARREL)) === SEEDED(), 'the render is recorded');
      },
    },
    {
      name: 'a regionless file with no recorded base is left alone, and stays unrecorded',
      setup: () => {
        const tree = neutralDesignSystem();
        tree.write(BARREL, OURS);
        return tree;
      },
      run: designSystem,
      expect: (tree, t) => {
        t.equal(t.read(BARREL), OURS, 'untouched');
        t.missing(baseOf(BARREL));
      },
    },
    {
      name: 'a conflict is said once per new house version, and HOUSE.md lists the file until it is caught up',
      once: 'it walks the upgrades itself',
      setup: () => {
        const tree = neutralDesignSystem();
        record(tree, BARREL, EARLIER());
        tree.write(BARREL, theirEdit(unmarked(EARLIER())));
        return tree;
      },
      run: async (tree, ctx) => {
        const { syncHouseFile } = ctx.load('generators/_utils/house-file');
        await designSystem(tree, ctx);
        await designSystem(tree, ctx); // the same house version again
        await syncHouseFile(tree, BARREL, SEEDED().replace('MODE_ATTRIBUTE, ', 'MODE_ATTRIBUTE, MODES, ')); // a new one
        await houseDoc(ctx)(tree, {});
        tree.write('behind', tree.read('HOUSE.md', 'utf8'));
        // Caught up by hand: the project's line is the house's.
        tree.write(BARREL, unmarked(SEEDED()));
        await designSystem(tree, ctx);
        await houseDoc(ctx)(tree, {});
      },
      expect: (tree, t, ctx) => {
        const lines = (needle) => ctx.logs.filter((line) => line.includes(BARREL) && line.includes(needle)).length;
        t.equal([lines('NOT updated'), lines('still behind')], [2, 1], 'loud once per new house version, quiet otherwise');
        t.has('behind', `git diff --no-index ${baseOf(BARREL)} ${pendingOf(BARREL)}`);
        t.missing(pendingOf(BARREL));
        t.ok(!t.read('HOUSE.md').includes('Behind the house'), 'no longer listed');
      },
    },
    {
      name: 'only what the house changes inside its regions propagates: text a render has outside them never arrives',
      setup: () => {
        const tree = neutralDesignSystem();
        const base = EARLIER();
        record(tree, BARREL, base);
        tree.write(BARREL, unmarked(base) + OURS);
        return tree;
      },
      run: (tree, ctx) =>
        ctx
          .load('generators/_utils/house-file')
          .syncHouseFile(tree, BARREL, `${SEEDED().replace('// THE PUBLIC API', '// THE NEW PUBLIC API')}\n// Seeded below the region.\n`),
      expect: (tree, t) => {
        t.ok(!t.read(BARREL).includes('Seeded below the region'), `the seed was merged in:\n${t.read(BARREL)}`);
        t.ok(t.read(BARREL).includes('// THE PUBLIC API'), 'nor did the header, which is outside the region, move');
        t.ok(!t.read(BARREL).includes('legacy'), 'the region’s change did');
      },
    },
    {
      name: 'a merge that would use what the house only seeds outside its region is a conflict',
      setup: () => {
        const tree = workspace();
        record(tree, 'label.ts', '// @bespunky/label:start\nexport const paint = () => 1;\nexport const size = 1;\n// @bespunky/label:end\n');
        tree.write('label.ts', 'export const paint = () => 1;\nexport const size = 1;\nexport const mine = 2;\n');
        return tree;
      },
      once: 'the second run is the acknowledged conflict',
      run: (tree, ctx) =>
        ctx.load('generators/_utils/house-file').syncHouseFile(
          tree,
          'label.ts',
          '// @bespunky/label:start\nexport const paint = () => style();\nexport const size = 1;\n// @bespunky/label:end\n\nfunction style() {\n  return 1;\n}\n',
        ),
      expect: (tree, t, ctx) => {
        t.ok(!t.read('label.ts').includes('style()'), 'untouched');
        t.ok(ctx.logs.some((line) => line.includes('`style`') && line.includes('only seeds outside its region')), ctx.logs.join('\n'));
      },
    },
    {
      name: 'the reported project’s three files: the rung seeds them, the same run merges what merges',
      setup: () => {
        const tree = workspace({ layout: 'apps-libs' });
        updateJson(tree, 'package.json', (json) => ({ ...json, dependencies: { ...json.dependencies, '@angular/core': '~21.0.0' } }));
        angularApp(tree, 'apps/shop');
        tree.write('apps/shop/src/app/app.config.ts', "import { ApplicationConfig } from '@angular/core';\nexport const appConfig: ApplicationConfig = { providers: [] };\n");
        addProjectConfiguration(tree, 'design-system', { root: 'packages/design-system', projectType: 'library', tags: ['type:design-system'], targets: { build: { executor: '@nx/angular:package' } } });
        tree.write('packages/design-system/package.json', JSON.stringify({ name: '@acme/design-system' }));
        tree.write('packages/design-system/ng-package.json', '{ "lib": { "entryFile": "src/index.ts" } }');
        tree.write('packages/design-system/src/index.ts', REAL('index.ts'));
        tree.write('packages/design-system/STRUCTURE.md', REAL('STRUCTURE.md'));
        tree.write(TAB, REAL('tab.ts'));
        return tree;
      },
      run: async (tree, ctx) => {
        await ctx.load('migrations/0.60.0/record-house-file-bases').default(tree);
        await designSystem(tree, ctx);
        await ctx.load('generators/worktree-tab-label/generator').default(tree, { project: 'shop', workspaceName: 'acme' });
      },
      expect: (tree, t, ctx) => {
        const barrel = t.read('packages/design-system/src/index.ts');
        t.ok(barrel.includes('@bespunky/design-system-api:start') && barrel.includes("export { dsToken } from './lib/ds-token';"), `barrel merged and marked:\n${barrel}`);
        const doc = t.read('packages/design-system/STRUCTURE.md');
        t.ok(doc.includes('_mark.scss') && doc.includes("'color-control'"), 'the project’s edits to STRUCTURE.md survive');
        t.ok(!doc.includes("## This project's design system"), `the house's stub heading is not appended:\n${doc.slice(-400)}`);
        t.ok(doc.endsWith('\n') && !doc.endsWith('\n\n'), 'no blank line added at the end');
        const tab = t.read(TAB);
        t.ok(tab === REAL('tab.ts'), 'the tab label conflicts, so it is untouched');
        t.ok(ctx.logs.some((line) => line.includes(TAB) && line.includes('NOT updated')), 'and says so');
      },
    },
  ],
};
