// THE CLAUDE CODE PIN — `.bespunky/house.json` → claudeCode.version. Project state, opt-in, and nothing about it hidden:
// HOUSE.md says which state the project is in, the upgrade says when it changed, and un-pinning takes back exactly what
// pinning added to devcontainer.json (the merge only ever adds, so without that the updater would stay off for good).
import { requireFromRepo } from '../../test-support/payload.mjs';

const { createTreeWithEmptyWorkspace } = requireFromRepo('@nx/devkit/testing');
const { parse } = requireFromRepo('jsonc-parser');

const LAYERS = 'nx,agent';
const repo = () => {
  const tree = createTreeWithEmptyWorkspace();
  tree.write('.nvmrc', '22\n');
  return tree;
};
const pin = (tree, version) => tree.write('.bespunky/house.json', JSON.stringify({ claudeCode: { version }, inferTargets: { test: false } }));
const sync = async (tree, ctx) => {
  await ctx.load('generators/claude-settings/generator').default(tree, { layers: LAYERS });
  await ctx.load('generators/devcontainer/generator').default(tree, { name: 'shop', layers: LAYERS });
  await ctx.load('generators/house-doc/generator').default(tree, { layers: LAYERS, nxToolsVersion: '9.9.9', pluginVersion: '1.0.0' });
};
const env = (tree) => parse(tree.read('.devcontainer/devcontainer.json', 'utf8')).containerEnv;
const stamp = (tree) => /claude-code=(\S+)/.exec(tree.read('HOUSE.md', 'utf8'))?.[1];

export default {
  name: 'claude code pin · declared by the project, visible everywhere',
  cases: [
    {
      name: 'unpinned: HOUSE.md says it keeps itself current and how to pin it',
      setup: repo,
      run: sync,
      expect: (tree, t, ctx) => {
        t.has('HOUSE.md', 'Claude Code keeps itself current');
        t.has('HOUSE.md', '.bespunky/house.json');
        t.ok(stamp(tree) === 'unpinned', `stamp ${stamp(tree)}`);
        t.ok(!('DISABLE_AUTOUPDATER' in env(tree)), 'updater env without a pin');
        t.ok(!ctx.logs.some((line) => /Claude Code/.test(line)), `said: ${ctx.logs.join(' | ')}`);
        t.ok(!tree.exists('.bespunky/house.json'), 'the house wrote the project’s settings file');
      },
    },
    {
      name: 'pinned: HOUSE.md says version, updater, why and how to move it; the upgrade says it was set',
      setup: () => {
        const tree = repo();
        pin(tree, '2.1.89');
        return tree;
      },
      run: sync,
      expect: (tree, t, ctx) => {
        for (const said of ['Claude Code is pinned at 2.1.89', 'DISABLE_AUTOUPDATER=1', 'claudeCode.version', 'then rebuild the container']) t.has('HOUSE.md', said);
        t.ok(!tree.read('HOUSE.md', 'utf8').includes('keeps itself current ('), 'both states rendered');
        t.ok(stamp(tree) === '2.1.89', `stamp ${stamp(tree)}`);
        t.ok(env(tree).DISABLE_AUTOUPDATER === '1', 'no updater env');
        t.ok(ctx.logs.some((line) => /now pinned at 2\.1\.89/.test(line)), `not said: ${ctx.logs.join(' | ')}`);
      },
    },
    {
      name: 'moved, then removed: each is said, and removing takes the env back',
      once: 'a sequence of syncs; the second run of the sequence would pin again',
      setup: repo,
      run: async (tree, ctx) => {
        pin(tree, '2.1.89');
        await sync(tree, ctx);
        pin(tree, '2.2.0');
        await sync(tree, ctx);
        tree.delete('.bespunky/house.json');
        await sync(tree, ctx);
      },
      expect: (tree, t, ctx) => {
        t.ok(ctx.logs.some((line) => /moved from 2\.1\.89 to 2\.2\.0/.test(line)), `move not said: ${ctx.logs.join(' | ')}`);
        t.ok(ctx.logs.some((line) => /no longer pinned \(it was 2\.2\.0\)/.test(line)), 'removal not said');
        t.ok(!('DISABLE_AUTOUPDATER' in env(tree)) && !('FORCE_AUTOUPDATE_PLUGINS' in env(tree)), `env left: ${JSON.stringify(env(tree))}`);
        t.ok(env(tree).CLAUDE_CONFIG_DIR, 'the rest of containerEnv went too');
        t.ok(stamp(tree) === 'unpinned', `stamp ${stamp(tree)}`);
      },
    },
    {
      name: 'a DISABLE_AUTOUPDATER the project set itself is never removed, and HOUSE.md says the updater is off',
      once: 'a sequence of syncs',
      setup: () => {
        const tree = repo();
        tree.write('.devcontainer/devcontainer.json', JSON.stringify({ image: 'x', containerEnv: { DISABLE_AUTOUPDATER: '1' } }, null, 2));
        return tree;
      },
      run: async (tree, ctx) => {
        pin(tree, '2.1.89');
        await sync(tree, ctx);
        tree.delete('.bespunky/house.json');
        await sync(tree, ctx);
      },
      expect: (tree, t) => {
        t.ok(env(tree).DISABLE_AUTOUPDATER === '1', 'the project’s own value was removed');
        t.ok(!('FORCE_AUTOUPDATE_PLUGINS' in env(tree)), 'the house’s addition stayed');
        t.has('HOUSE.md', 'sets `DISABLE_AUTOUPDATER=1` itself');
      },
    },
    {
      name: 'an adopted devcontainer that keeps the updater on is reported, not overwritten',
      setup: () => {
        const tree = repo();
        tree.write('.devcontainer/devcontainer.json', JSON.stringify({ image: 'x', containerEnv: { DISABLE_AUTOUPDATER: '0' } }, null, 2));
        pin(tree, '2.1.89');
        return tree;
      },
      run: sync,
      expect: (tree, t, ctx) => {
        t.ok(env(tree).DISABLE_AUTOUPDATER === '0', 'overwritten');
        t.ok(ctx.logs.some((line) => /containerEnv\.DISABLE_AUTOUPDATER="0"/.test(line)), `not said: ${ctx.logs.join(' | ')}`);
      },
    },
    {
      name: 'adopted and pinned: the house script beside theirs installs the pin, judges it last, and names a command that exists',
      setup: () => {
        const tree = repo();
        tree.write('.devcontainer/devcontainer.json', JSON.stringify({ image: 'x', postCreateCommand: 'echo theirs' }, null, 2));
        pin(tree, '2.1.89');
        return tree;
      },
      run: sync,
      expect: (tree, t) => {
        const script = tree.read('.devcontainer/post-create.bespunky.sh', 'utf8') ?? '';
        const at = (text) => script.indexOf(text);
        t.ok(at('Claude Code, PINNED at 2.1.89') > 0 && !script.includes('Claude Code, installed ONCE'), 'the pinned piece replaces the floating one');
        t.ok(at('echo "[post-create] done"') > 0 && at('Did this container end up on the pinned Claude Code?') > at('echo "[post-create] done"'), 'the verdict runs after the footer');
        t.ok(!/\{\{\w+\}\}/.test(script), `an unfilled token: ${script.match(/\{\{\w+\}\}/)}`);
        t.ok(/run \\`(house\.sh upgrade \.|\/bespunky-house:upgrade)\\`/.test(script), 'the verdict names no upgrade command');
        const runs = JSON.parse(tree.read('.devcontainer/house.runs.json', 'utf8'));
        const beside = runs.scripts.find((entry) => entry.path === '.devcontainer/post-create.bespunky.sh');
        t.ok(beside?.programs.includes('~/.local/bin/claude') && beside.downloads.some((d) => d.pin === '2.1.89'), `house.runs.json: ${JSON.stringify(beside)}`);
      },
    },
    {
      name: 'the reader: per key — unknown keys are fine, a half-understood pin is refused',
      setup: repo,
      run: async () => {},
      expect: (tree, t, ctx) => {
        const { claudeCodeVersion } = ctx.load('generators/_utils/house-settings');
        const read = (content) => {
          tree.write('.bespunky/house.json', content);
          try {
            return claudeCodeVersion(tree) ?? 'none';
          } catch (error) {
            return error.message;
          }
        };
        t.ok(claudeCodeVersion(tree) === undefined, 'no file');
        t.ok(read('{"inferTargets":{"test":false}}') === 'none', 'another key alone');
        t.ok(read('{"claudeCode":{"version":"2.1.89"},"x":1}') === '2.1.89', 'the pin');
        for (const bad of ['{"claudeCode":{}}', '{"claudeCode":"2.1.89"}', '{"claudeCode":{"version":"stable"}}', '{ // c\n}', '[]']) {
          t.ok(read(bad).includes('.bespunky/house.json'), `accepted ${bad}: ${read(bad)}`);
        }
      },
    },
  ],
};
