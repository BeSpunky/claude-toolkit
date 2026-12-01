// 0.57.0 — the dev container's Claude home leaves `.claude/`: the house's `.claude/data` mount goes from devcontainer.json.
//
// WHY. The Claude Code desktop app copies a project's gitignored `.claude/` contents into every worktree it creates, so
// with the home at `.claude/data` every worktree got a full copy of it (4.7 GB each in one project, about 66 GB on one
// laptop), which nothing ever read. The agent layer now mounts `.devcontainer/.claude-home` at ~/.claude. The devcontainer
// merge only ADDS members, so without this rung the new mount would join the old one on the same target, and Docker
// refuses a duplicate mount point: the container would not start.
//
// WHAT IT TAKES: that mount and the `//` lines above it, WHOEVER wrote it. It is superseded by the home the agent layer
// now mounts at the same target, so nothing can depend on it (the 0.43.0 / 0.49.0 precedent). A mount at ~/.claude with
// any OTHER source is the project's design: kept, and reported, since it collides with the house's.
//
// WHAT IT CANNOT MOVE: the folder. It is machine-local and gitignored, so it exists only in the checkout a container
// mounts, on each machine, and this rung runs once, in the upgrade's own fresh worktree, which has none of it. The host
// probe carries `.claude/data` to `.devcontainer/.claude-home` on the next container open, wherever it is (the mount's
// `movedFrom` in the agent layer). So what a human must hear is about that open, and it goes on the upgrade's attention
// list: it must be a REBUILD. A plain reopen runs the new probe, which moves the folder, and then starts the old
// container, whose mount still names `.claude/data`: Docker refuses ("bind source path does not exist").
//
// Values are FROZEN here, as every rung's are: the paths below are what 0.56 wrote and where 0.57 puts the home.
import { type Tree, logger } from '@nx/devkit';
import { findNodeAtLocation, getNodeValue } from 'jsonc-parser';
import { removeMemberWithLeadingComment } from '../../generators/_utils/jsonc-remove-member';
import { parseJsoncStrict } from '../../generators/_utils/jsonc-strict';
import { reportToUpgrade } from '../../generators/_utils/upgrade-report';
import { isPresent } from '../../layers/registry';

const WHO = '0.57.0 retire-claude-data-mount';
const TAG = `[${WHO}]`;
const DEVCONTAINER = '.devcontainer/devcontainer.json';
/** The mount the house wrote through 0.56 (the target followed the image's user). */
const OLD = /^source=\$\{localWorkspaceFolder\}\/\.claude\/data\/?,target=[^,]+\/\.claude\/?,type=bind(,consistency=cached)?$/;
/** The mount the house writes from 0.57 — present on a re-run, never reported. */
const NEW = /(?:^|,)source=\$\{localWorkspaceFolder\}\/\.devcontainer\/\.claude-home\/?(?:,|$)/;
/** Any mount whose target is a home's `.claude` — string or object form. */
const targetsClaudeHome = (mount: unknown): boolean => {
  const target = typeof mount === 'string' ? /(?:^|,)target=([^,]+)/.exec(mount)?.[1] : (mount as { target?: unknown } | null)?.target;
  return typeof target === 'string' && /\/\.claude\/?$/.test(target);
};

export default async function retireClaudeDataMount(tree: Tree): Promise<void> {
  if (!tree.exists(DEVCONTAINER) || !isPresent(tree, 'agent')) return;
  const text = tree.read(DEVCONTAINER, 'utf8') ?? '';
  const root = parseJsoncStrict(text);
  const mounts = root && findNodeAtLocation(root, ['mounts']);
  if (!root || !mounts?.children) {
    if (!root && text.includes('.claude/data')) {
      reportToUpgrade(WHO, `Left in place: ${DEVCONTAINER} could not be parsed as JSONC. Remove its ".claude/data" mount by hand — the house now mounts .devcontainer/.claude-home at ~/.claude, and two mounts on one target stop the container from starting.`);
    }
    return;
  }
  for (const other of mounts.children) {
    const value = getNodeValue(other);
    if (targetsClaudeHome(value) && !(typeof value === 'string' && (OLD.test(value) || NEW.test(value)))) {
      reportToUpgrade(
        WHO,
        `Left in place: the mount ${JSON.stringify(value)} in ${DEVCONTAINER} is the project's own (not the .claude/data one the house wrote). ` +
          'The house mounts .devcontainer/.claude-home at ~/.claude too, and Docker refuses two mounts on one target: keep one of them.',
      );
    }
  }
  const index = mounts.children.findIndex((item) => typeof item.value === 'string' && OLD.test(item.value));
  if (index === -1) return;
  const member = mounts.children[index].value as string;
  // Cut as TEXT (the member, its comma, the house's `//` lines above it): jsonc's own removal also took the comment of
  // the NEXT mount with it, which may be the project's.
  const next = removeMemberWithLeadingComment(text, mounts.children[index]);
  const after = parseJsoncStrict(next);
  if (!after || findNodeAtLocation(after, ['mounts'])?.children?.length !== mounts.children.length - 1) {
    reportToUpgrade(WHO, `Left in place: removing "${member}" from ${DEVCONTAINER} would not leave the file intact. Remove it by hand — two mounts on ~/.claude stop the container from starting.`);
    return;
  }
  tree.write(DEVCONTAINER, next);
  logger.info(`${TAG} removed the mount "${member}" from ${DEVCONTAINER}.`);
  reportToUpgrade(
    WHO,
    "Claude Code's home in the dev container moved from .claude/data to .devcontainer/.claude-home (the desktop app copies " +
      '.claude/ into every worktree it creates, so each worktree carried a full copy of the old home). REBUILD the container ' +
      'to take it, not a plain reopen: on that open the host probe moves .claude/data to .devcontainer/.claude-home, in each ' +
      'checkout and on each machine that has one, so logins, plugins and transcripts come along. A plain reopen runs the ' +
      'same probe and then starts the old container, whose mount still names .claude/data, and Docker refuses it ("bind ' +
      'source path does not exist"): rebuild then. Until the rebuild, the running container keeps working. Worktrees made ' +
      'before this keep their own copy at .claude/worktrees/*/.claude/data, which nothing reads unless that worktree was ' +
      'opened as a container of its own: delete those copies by hand.',
  );
}
