// THE DEV CONTAINER'S STATE INSIDE THE WORKSPACE — folders a container (or the host probe, on the host) writes on ONE
// machine. Bind-mounted, gitignored, never committed, and never something the container is BUILT from.
//
// One definition, because three readers must agree on it: the agent layer mounts the Claude home and ignores it, the
// devcontainer generator writes the probe's facts and ignores them, and the rebuild detector (`container-inputs.ts`)
// must never read either as an input — a Claude home holds gigabytes of transcripts.

/**
 * Claude Code's home in the dev container (`~/.claude`, `CLAUDE_CONFIG_DIR`): its logins, plugins and transcripts.
 * In `.devcontainer/`, NOT `.claude/`: `.claude/` is the project's Claude Code configuration, and the Claude Code desktop
 * app copies a project's gitignored `.claude/` contents into every worktree it creates — which gave every worktree its
 * own dead multi-gigabyte copy of the home while it lived at `.claude/data`.
 */
export const CLAUDE_HOME_SOURCE = '.devcontainer/.claude-home';

/** The host probe's machine facts: this host's audio-socket link (`pulse`) and `host.env`. */
export const HOST_STATE_DIR = '.devcontainer/.host';

/** Every such folder, for the readers that must skip them whole. */
export const CONTAINER_STATE_DIRS: readonly string[] = [CLAUDE_HOME_SOURCE, HOST_STATE_DIR];

/** Whether a workspace-relative path is one of them or inside one. */
export function isContainerState(path: string): boolean {
  return CONTAINER_STATE_DIRS.some((dir) => path === dir || path.startsWith(`${dir}/`));
}
