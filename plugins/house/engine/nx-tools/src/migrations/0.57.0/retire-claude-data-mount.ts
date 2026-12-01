// 0.57.0 — the dev container's Claude home leaves `.claude/`: the house's `.claude/data` mount goes from devcontainer.json.
//
// WHY. The Claude Code desktop app copies a project's gitignored `.claude/` contents into every worktree it creates, so
// with the home at `.claude/data` every worktree got a full copy of it (4.7 GB each in one project, about 66 GB on one
// laptop), which nothing ever read. The agent layer now mounts `.devcontainer/.claude-home` at ~/.claude. The devcontainer
// merge treats two string mounts on one target as the same mount (`sameMember`), so it never ADDS the new one beside the
// old: without this rung the file would keep mounting `.claude/data`, the new home would never be mounted, and the
// house's move of the folder would have nowhere to land.
//
// WHAT IT TAKES: every mount of `${localWorkspaceFolder}/.claude/data` at a home's `.claude`, in any spelling (string,
// keys in any order, or object form) and the `//` lines above it, WHOEVER wrote it. It is superseded by the home the
// agent layer now mounts at the same target, so nothing can depend on it (the 0.43.0 / 0.49.0 precedent). A ~/.claude
// mount with any OTHER source is the project's design and stays: as a string, the merge keeps it as the home, exactly as
// before; as an object, the merge adds the house's string beside it, which Docker refuses, so that one is reported.
//
// WHAT IT CANNOT MOVE: the folder. It is machine-local and gitignored, so it exists only in the checkout a container
// mounts, on each machine, and this rung runs once, in the upgrade's own fresh worktree, which has none of it. The host
// probe carries `.claude/data` to `.devcontainer/.claude-home` on the next container open, wherever it is (the mount's
// `movedFrom` in the agent layer) — unless the devcontainer still mounts `.claude/data` somewhere, which the generator
// reports. So what a human must hear is about that open, and it goes on the upgrade's attention list: it must be a
// REBUILD. A plain reopen runs the new probe, which moves the folder, and then starts the old container, whose mount
// still names `.claude/data`: Docker refuses ("bind source path does not exist").
//
// Values are FROZEN here, as every rung's are: the paths below are what 0.56 wrote and where 0.57 puts the home.
import { type Tree, logger } from '@nx/devkit';
import { type Node, findNodeAtLocation, getNodeValue } from 'jsonc-parser';
import { removeMemberWithLeadingComment } from '../../generators/_utils/jsonc-remove-member';
import { parseJsoncStrict } from '../../generators/_utils/jsonc-strict';
import { reportToUpgrade } from '../../generators/_utils/upgrade-report';
import { isPresent } from '../../layers/registry';

const WHO = '0.57.0 retire-claude-data-mount';
const TAG = `[${WHO}]`;
const DEVCONTAINER = '.devcontainer/devcontainer.json';
/** The former home, as a mount source (a trailing slash allowed). */
const FORMER = /^\$\{localWorkspaceFolder\}\/\.claude\/data\/?$/;
/** A container user's home `.claude` (`/root/.claude`, `/home/<user>/.claude`) — where the house mounts the Claude home. */
const HOME_CLAUDE = /^\/(?:root|home\/[^/]+)\/\.claude\/?$/;

/** A mount's source and target, from its string form (`key=value`, any order) or its object form. */
function fieldsOf(mount: unknown): { source?: unknown; target?: unknown } {
  if (typeof mount === 'string') {
    const field = (key: string) => new RegExp(`(?:^|,)${key}=([^,]+)`).exec(mount)?.[1];
    return { source: field('source'), target: field('target') };
  }
  return mount && typeof mount === 'object' ? (mount as { source?: unknown; target?: unknown }) : {};
}
const atHome = (mount: unknown) => {
  const { target } = fieldsOf(mount);
  return typeof target === 'string' && HOME_CLAUDE.test(target);
};
const isFormerHome = (mount: unknown) => {
  const { source } = fieldsOf(mount);
  return atHome(mount) && typeof source === 'string' && FORMER.test(source);
};
const mountsOf = (text: string): Node[] | undefined => {
  const root = parseJsoncStrict(text);
  return root ? (findNodeAtLocation(root, ['mounts'])?.children ?? []) : undefined;
};

export default async function retireClaudeDataMount(tree: Tree): Promise<void> {
  if (!tree.exists(DEVCONTAINER) || !isPresent(tree, 'agent')) return;
  let text = tree.read(DEVCONTAINER, 'utf8') ?? '';
  let mounts = mountsOf(text);
  if (!mounts) {
    if (text.includes('.claude/data')) {
      reportToUpgrade(WHO, `Left in place: ${DEVCONTAINER} could not be parsed as JSONC. Remove its ".claude/data" mount by hand — the house now mounts .devcontainer/.claude-home at ~/.claude, and the host probe moves the folder there.`);
    }
    return;
  }
  for (const other of mounts) {
    const value = getNodeValue(other);
    if (typeof value !== 'string' && atHome(value) && !isFormerHome(value)) {
      reportToUpgrade(
        WHO,
        `Left in place: the mount ${JSON.stringify(value)} in ${DEVCONTAINER} is the project's own Claude home. The house ` +
          'adds its own (.devcontainer/.claude-home) at ~/.claude beside an object-form mount, and Docker refuses two ' +
          'mounts on one target: keep one of them.',
      );
    }
  }
  const removed: string[] = [];
  // One at a time, re-parsed after each cut: every offset after a removal has moved.
  for (let node = mounts.find((item) => isFormerHome(getNodeValue(item))); node; node = mounts.find((item) => isFormerHome(getNodeValue(item)))) {
    const member = JSON.stringify(getNodeValue(node));
    // Cut as TEXT (the member, its comma, the house's `//` lines above it): jsonc's own removal also took the comment of
    // the NEXT mount with it, which may be the project's.
    const next = removeMemberWithLeadingComment(text, node);
    const after = mountsOf(next);
    if (!after || after.length !== mounts.length - 1) {
      reportToUpgrade(WHO, `Left in place: removing ${member} from ${DEVCONTAINER} would not leave the file intact. Remove it by hand — the host probe moves .claude/data away on the next open, and that mount would then have no source.`);
      break;
    }
    text = next;
    mounts = after;
    removed.push(member);
  }
  if (!removed.length) return;
  tree.write(DEVCONTAINER, text);
  for (const member of removed) logger.info(`${TAG} removed the mount ${member} from ${DEVCONTAINER}.`);
  reportToUpgrade(
    WHO,
    "Claude Code's home in the dev container moved from .claude/data to .devcontainer/.claude-home (the desktop app " +
      'copies .claude/ into every worktree it creates). REBUILD the container, not a plain reopen: on that open the host ' +
      'probe moves .claude/data there, in each checkout and on each machine that has one, so logins, plugins and ' +
      'transcripts come along — and a container created before it still mounts .claude/data, which Docker then refuses ' +
      '("bind source path does not exist"). The desktop app\'s worktrees made before this hold dead copies at ' +
      '.claude/worktrees/*/.claude/data, unless one was opened as a container of its own: delete them by hand.',
  );
}
