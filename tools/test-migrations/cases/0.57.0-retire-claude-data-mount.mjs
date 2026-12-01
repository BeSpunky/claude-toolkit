// 0.57.0 — the house's `.claude/data` → ~/.claude mount goes (the Claude home moved to `.devcontainer/.claude-home`); a
// project's own ~/.claude mount stays, reported; the rebuild note reaches the upgrade's attention list.
//
// The shapes it meets: an OWNED devcontainer as 0.56 rendered it (the mount, its house comment above, a project mount
// after it), the same with the mount LAST, an adopted one whose mount the house added and recorded, an adopted one with
// the identical mount and no record (pre-0.41, or hand-copied), an older image user (`/home/vscode`, no `consistency`),
// a ~/.claude mount with the project's own source (string and object form), a workspace without the agent layer, and an
// unparseable file. The folder itself is never this rung's: the host probe carries it (tools/test-layers covers that).
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const DC = '.devcontainer/devcontainer.json';
const MARKER = '.devcontainer/.bespunky-devcontainer.json';
const OLD = 'source=${localWorkspaceFolder}/.claude/data,target=/home/node/.claude,type=bind,consistency=cached';
const marker = (owned, houseAdded) =>
  JSON.stringify({ generator: '@bespunky/nx-tools:devcontainer', owned, layers: ['nx', 'agent'], ...(owned ? {} : { adopted: { skipped: [], houseAdded } }) });

const OWNED = `{
  "name": "shop",
  "mounts": [
    // Claude Code's state, persisted across container rebuilds (the target follows the image's user).
    "${OLD}",
    // The user's config home (XDG), persisted across container rebuilds.
    "source=\${localWorkspaceFolderBasename}-config,target=/home/node/.config,type=volume",
    // ours
    "source=mydata,target=/data,type=volume"
  ]
}
`;
const OWNED_AFTER = `{
  "name": "shop",
  "mounts": [
    // The user's config home (XDG), persisted across container rebuilds.
    "source=\${localWorkspaceFolderBasename}-config,target=/home/node/.config,type=volume",
    // ours
    "source=mydata,target=/data,type=volume"
  ]
}
`;
const LAST = `{\n  "mounts": [\n    "source=mydata,target=/data,type=volume",\n    "${OLD}"\n  ]\n}\n`;
const THEIRS = `{\n  "mounts": [\n    "source=\${localEnv:HOME}/.claude,target=/home/node/.claude,type=bind"\n  ]\n}\n`;
const THEIRS_OBJECT = `{\n  "mounts": [\n    { "source": "claude-home", "target": "/home/node/.claude", "type": "volume" }\n  ]\n}\n`;
const MOVED = `{\n  "mounts": [\n    "source=\${localWorkspaceFolder}/.devcontainer/.claude-home,target=/home/node/.claude,type=bind,consistency=cached"\n  ]\n}\n`;

const owned = (text) => (tree) => {
  tree.write(DC, text);
  tree.write(MARKER, marker(true));
};
const unchanged = (text, why) => (tree, t) => t.ok(tree.read(DC, 'utf8') === text, `${why}:\n${tree.read(DC, 'utf8')}`);
const said = (lines, pattern) => lines.some((line) => pattern.test(line));

let reportDir;

export default {
  name: '0.57.0 · retire-claude-data-mount',
  ladder: ['0.57.0/retire-claude-data-mount'],
  cases: [
    {
      name: 'owned: the mount and its house comment go; neighbours and their comments byte-identical; rebuild said',
      setup: owned(OWNED),
      expect: (tree, t, lines) => {
        t.ok(tree.read(DC, 'utf8') === OWNED_AFTER, `unexpected file:\n${tree.read(DC, 'utf8')}`);
        t.ok(said(lines, /^\[warn\] \[0\.57\.0 retire-claude-data-mount\] .*REBUILD the container.*not a plain reopen/), `the rebuild note is not said: ${lines.join(' | ')}`);
        t.ok(said(lines, /\.claude\/worktrees\/\*\/\.claude\/data/), 'the old worktree copies are not named');
      },
    },
    {
      name: 'the rebuild note goes on the upgrade attention list (BESPUNKY_UPGRADE_REPORT), once',
      setup: (tree) => {
        reportDir = mkdtempSync(join(tmpdir(), 'retire-claude-data-'));
        process.env.BESPUNKY_UPGRADE_REPORT = join(reportDir, 'report');
        owned(OWNED)(tree);
      },
      expect: (tree, t) => {
        const report = readFileSync(process.env.BESPUNKY_UPGRADE_REPORT, 'utf8').trim().split('\n');
        delete process.env.BESPUNKY_UPGRADE_REPORT;
        rmSync(reportDir, { recursive: true, force: true });
        t.equal(report.length, 1, 'lines on the attention list (the idempotence re-run must add none)');
        t.ok(/^\[0\.57\.0 retire-claude-data-mount\] .*REBUILD/.test(report[0]), `unexpected attention line: ${report[0]}`);
      },
    },
    {
      name: 'owned, the mount LAST in the array: removed, the trailing comma before it too',
      setup: owned(LAST),
      expect: (tree, t) =>
        t.ok(tree.read(DC, 'utf8').replace(/\s+/g, '') === '{"mounts":["source=mydata,target=/data,type=volume"]}', `unexpected file:\n${tree.read(DC, 'utf8')}`),
    },
    {
      name: 'adopted, the house ADDED it and recorded it: removed',
      setup: (tree) => {
        tree.write(DC, LAST);
        tree.write(MARKER, marker(false, [{ path: ['mounts'], member: OLD }]));
      },
      expect: (tree, t) => t.hasNot(DC, '.claude/data'),
    },
    {
      name: 'adopted, the same mount with NO record (pre-0.41, or copied by hand): superseded — removed too',
      setup: (tree) => {
        tree.write(DC, LAST);
        tree.write(MARKER, marker(false, []));
      },
      expect: (tree, t) => t.hasNot(DC, '.claude/data'),
    },
    {
      name: 'an older image user and no consistency field: still the house mount — removed',
      setup: owned(`{\n  "mounts": ["source=\${localWorkspaceFolder}/.claude/data,target=/home/vscode/.claude,type=bind"]\n}\n`),
      expect: (tree, t) => t.hasNot(DC, '.claude/data'),
    },
    {
      name: "a ~/.claude mount with the project's OWN source: kept, and the collision with the house's reported",
      setup: owned(THEIRS),
      expect: (tree, t, lines) => {
        unchanged(THEIRS, "a project's own mount was edited")(tree, t);
        t.ok(said(lines, /^\[warn\] .*Left in place: the mount .*localEnv:HOME.*two mounts on one target/), `the collision is not reported: ${lines.join(' | ')}`);
      },
    },
    {
      name: "the same in object form: kept, reported",
      setup: owned(THEIRS_OBJECT),
      expect: (tree, t, lines) => {
        unchanged(THEIRS_OBJECT, "a project's own object mount was edited")(tree, t);
        t.ok(said(lines, /^\[warn\] .*Left in place: the mount \{"source":"claude-home"/), `the object-form collision is not reported: ${lines.join(' | ')}`);
      },
    },
    {
      name: 'already on the new home (a re-run after the generator): untouched, nothing said',
      setup: owned(MOVED),
      expect: (tree, t, lines) => {
        unchanged(MOVED, 'the new home mount was touched')(tree, t);
        t.ok(!said(lines, /retire-claude-data-mount/), `a project already on the new home was reported: ${lines.join(' | ')}`);
      },
    },
    {
      name: 'no agent layer (no house devcontainer marker, a project-only devcontainer): untouched',
      setup: (tree) => tree.write(DC, LAST),
      expect: unchanged(LAST, 'the file was changed without the agent layer'),
    },
    {
      name: 'unparseable devcontainer.json: left exactly as it is, reported',
      setup: (tree) => {
        tree.write(DC, `{\n  "mounts": ["${OLD}",\n`);
        tree.write(MARKER, marker(true));
      },
      expect: (tree, t, lines) => {
        unchanged(`{\n  "mounts": ["${OLD}",\n`, 'a file that does not parse was edited')(tree, t);
        t.ok(said(lines, /^\[warn\] .*could not be parsed/), 'the unparseable file is not reported');
      },
    },
  ],
};
