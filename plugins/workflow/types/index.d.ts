// bespunky-workflow — the standing pane's state contract.
//
// The /standing pane (hooks/standing.tsx) is a VIEW over the project-standing engine
// (skills/project-standing/scripts/standing.mjs --json). The engine is the single source of
// truth for what a feature package is and which state it is in; the pane only folds one run of
// it into ONE session value and draws that, beside the band that offers it when the skill runs. Declared here, in the plugin's contract, because
// `$.state` values are typed by the owner's `PluginState` entry and anyone may read them.

/** A feature package's closing status, from its DECISION.md (`in-flight` when it has none). */
export type StandingStatus = 'in-flight' | 'concluded' | 'abandoned' | 'superseded'

/**
 * Which group a package is drawn in: `live` (in flight and touched within the stale window, or
 * checked out in a worktree), `dormant` (in flight, untouched past it), `concluded` (closed).
 */
export type StandingState = 'live' | 'dormant' | 'concluded'

/** One feature package, as the engine derived it. Names are validated at the source. */
export type StandingPackage = {
  /** The package folder under docs/features/: `<YYYY-MM-DD>-<slug>`. */
  dir: string
  date: string
  slug: string
  status: StandingStatus
  state: StandingState
  /** Newest activity in the package (commit or uncommitted edit), seconds since the epoch. */
  lastActivity: number
  /** A worktree has a branch named for this slug checked out. */
  hasWorktree: boolean
  /**
   * Where the newest copy was found, when not in the session's checkout: that worktree's project
   * dir, relative to the session's when inside it, else absolute. Charset-validated at the source.
   */
  worktree?: string
  /** That `worktree` is a checkout git no longer tracks (see `StandingOrphan`). */
  orphaned?: boolean
  /** The newest copy is only on this unlanded branch, checked out nowhere readable. Charset-validated at the source. */
  branch?: string
  /** That `branch` is remote-tracking, with no local branch of the name. */
  remote?: boolean
  /** That `branch` is checked out in a worktree not read from here, so `git worktree add` refuses it without `--force`. */
  checkedOutElsewhere?: boolean
  /** The newest baton, relative to the package: `handoffs/<name>`, else a handoff filed at the package's root. */
  baton?: string
  /**
   * What the package is about, in one plain line (DECISION.md's summary, else BRIEF.md's summary or
   * first sentence); null when neither says. Free text: for display only, never a prompt.
   */
  about: string | null
  /** DECISION.md frontmatter of a closed package. Free text: for display only, never a prompt. */
  summary?: string
  concluded?: string
  tags?: string[]
  /** When a closed package closed (its `concluded:` date, else when DECISION.md last moved), seconds since the epoch. */
  closedAt?: number
}

/** A directory under `.claude/worktrees/` that git does not list as a worktree here. Left exactly as it is. */
export type StandingOrphan = {
  /** Named as `worktree` is. */
  path: string
  /**
   * `registered-elsewhere`: registered under a path this environment cannot see.
   * `unregistered`: the registration is gone; its files may hold uncommitted work.
   * `no-git-link`: no `.git`; what a removed worktree left behind.
   */
  reason: 'registered-elsewhere' | 'unregistered' | 'no-git-link'
  branch?: string
}

/** What `standing.mjs --json` prints. `repo` is null outside a git repository. */
export type Standing = {
  version: 1
  staleDays: number
  /** When it was derived, seconds since the epoch. */
  now: number
  repo: { lastCommit: number; commitAgeDays: number; hasFeatures: boolean; hasRecentDoc: boolean } | null
  packages: StandingPackage[]
  orphans: StandingOrphan[]
  /**
   * Worktrees registered by ABSOLUTE path (git's default; `--relative-paths` records a relative one), named as `worktree` is —
   * listed only when a host/container split is detected: at least one of them records a path this machine cannot reach.
   * Empty when they all resolve here.
   * Unreachable from a machine that sees the repository elsewhere, and what a prune there drops. The fix is
   * `git worktree repair --relative-paths` on the machine that made them (elsewhere it repairs only a tree named by its path
   * there); it sets `extensions.relativeWorktrees`, so every git that opens the repo must then be >= 2.48. Detected, never
   * run. A registration whose tree is gone from under this checkout is git's `prunable`, not listed here.
   */
  absoluteWorktrees: string[]
}

/**
 * What the pane shows.
 *
 * - `empty`  nothing to show (no engine, not a repo, no docs/features/); `why` says which.
 * - `ready`  one run of the engine.
 */
export type StandingView = { phase: 'empty'; why: string } | { phase: 'ready'; standing: Standing }

/**
 * The pane on offer (hooks/standing.tsx): the project-standing skill ran and the pane is not up.
 * `null` once it was answered, the pane opened, or the next prompt came.
 */
export type StandingOffer = {
  /** The engine's counts in one line. */
  headline: string
}

/** One move the merge gate offers: a button that queues `prompt` as the person's own. */
export type MergeGateMove = {
  /** Stable per move, for the button's key: `land`, `land-promote`, `push`, `promote`. */
  id: 'land' | 'land-promote' | 'push' | 'promote'
  label: string
  hotkey: string
  /** Built only from names the engine and git vouched for; never from Claude's free text. */
  prompt: string
}

/**
 * The merge gate (hooks/merge-gate.tsx): what Claude proposed, folded with the engine's and git's facts into
 * the moves the person can press. `null` when no proposal is standing.
 */
export type MergeGate = {
  /** What the moves act on: `feat/x → development · 3 commits`. */
  headline: string
  /** Claude's one line on what is ready. Free text: drawn, never a prompt. */
  note: string
  /** First is the main action. */
  moves: MergeGateMove[]
}

declare module 'claude-code' {
  interface PluginState {
    'bespunky-workflow': {
      standing: StandingView
      /** The pane lists the most recent concluded packages instead of one summary line. */
      showConcluded: boolean
      /** The band offering the pane, until the person answers it. */
      standingOffer: StandingOffer | null
      /** The standing proposal to land or promote, until the person answers it. */
      mergeGate: MergeGate | null
    }
  }
}
