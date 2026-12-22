// THE LAYER DESCRIPTOR — what a layer IS, as data the whole toolkit reads.
//
// A project is a stack of layers (`nx`, `agent`, `web`, `angular`, …). Each one used to be described in eight
// places at once: a closed `LayerId` union here, and in house.sh a `KNOWN_LAYERS` list, two `*_ENSURABLE`
// lists, two hint `case`s, the `--help` text, hard-coded `if layer_active X; then nx g …` blocks, and the
// SessionStart hook's drift greps. Adding a stack was an edit in all of them, and they drifted.
//
// Now a layer is ONE file (`layers/<id>.ts`) exporting one `LayerDescriptor`, registered by one line in
// `registry.ts`. Everything else is DERIVED from the registered set:
//   - generators guard on it (`requireLayer`) and house-doc renders from it (`detectLayers`);
//   - house.sh's outer shell (validation, --help, ensure hints) and the SessionStart hook read
//     `engine/layers.sh`, a GENERATED shell projection of these descriptors (`cli.ts shell`), because both run
//     before — or entirely without — any node_modules;
//   - house.sh's rendered sequence asks the installed CLI (`cli.ts plan`) which generators to run, with
//     which arguments, instead of hard-coding them.
//
// This file has NO runtime imports, deliberately: a descriptor is a statement about a layer, and the
// machinery that evaluates it (evidence.ts, plan.ts) lives beside it rather than inside it.
//
// See docs/features/2026-10-01-stack-agnostic/contracts/layers.md for the contract later phases build on.
import type { Tree } from '@nx/devkit';
import type { DevFragment } from '../generators/dev/declaration';

/**
 * A layer id. OPEN, not a closed union: a layer exists because it is registered, and a registry lookup of an
 * unknown id throws (`layer()`), which is where a typo is caught.
 */
export type LayerId = string;

/**
 * Cheap, DECLARATIVE evidence that a layer is present — the half of detection that can be evaluated without
 * Node, because the SessionStart hook must stay a few greps (it runs at the start of every session in every
 * project, often with no node_modules at all). Each kind has one meaning, evaluated exactly on a Tree by
 * `evidence.ts` and approximately (by grep, erring towards silence) in the shell projection:
 *
 *   files       — any of these paths exists at the workspace root
 *   dependencies— any of these packages is declared in the root package.json (either block)
 *   targets     — any project declares a target by one of these names
 *   tags        — any project carries one of these tags
 *   projects    — a project by one of these names exists
 *   executors   — any target runs an executor starting with one of these prefixes (`@nx/js:`)
 *
 * A layer is present when ANY evidence matches, or when its `detect` refinement says so.
 */
export interface LayerEvidence {
  files?: readonly string[];
  dependencies?: readonly string[];
  targets?: readonly string[];
  tags?: readonly string[];
  projects?: readonly string[];
  executors?: readonly string[];
}

/**
 * Can this run BRING the layer into being?
 *   true            — yes, this mode has a step that creates it.
 *   false           — no; the layer can only be detected (add it natively, then upgrade).
 *   { via: <id> }   — only together with that layer, whose creation produces this one (a `new` run's `web`
 *                     exists because the Angular app it creates has a dev-server).
 */
export type Ensurability = boolean | { via: LayerId };

/**
 * The two run shapes, named after the house commands: `new` creates a workspace; `upgrade` moves an existing one
 * (`house.sh upgrade` and `house.sh add-layer`, which is an upgrade with an ensure set).
 */
export const RUN_MODES = ['new', 'upgrade'] as const;
export type RunMode = (typeof RUN_MODES)[number];

/** Everything a plan step may read: the workspace, the resolved layer sets, and the run's own parameters. */
export interface PlanContext {
  tree: Tree;
  mode: RunMode;
  /** Detected ∪ ensured. */
  active: ReadonlySet<LayerId>;
  /** Only what this run was explicitly asked to create — the baseline acts (provider wiring) key off it. */
  ensured: ReadonlySet<LayerId>;
  /**
   * What the workspace had BEFORE this run (detected from it, never declared). `ensured` also holds a layer the
   * project already has (`add-layer firebase` on a Firebase project), so an act that writes a layer's STARTING
   * CONTENT — seeding what the project then owns — keys off ensured AND not detected: the run that creates it.
   */
  detected: ReadonlySet<LayerId>;
  /** The project (workspace) name. */
  project: string;
  /** The app the per-app generators target. */
  app: string;
  /** --voice on this run (the devcontainer also carries a previous answer forward from its marker). */
  voice: boolean;
  /** --staging on this run. */
  staging: boolean;
  /**
   * The branch model the run RESOLVED (house-branches.sh): the projection as JSON, or `undeclared`; absent when
   * nothing was resolved (a step then reads the Tree). Set by the planner from `StampOptions` — the same value
   * house-doc receives — for the steps that render from the model (the `ci` layer's deploy workflow).
   */
  branchProjection?: string;
}

/**
 * One house generator run. `args` returns argv words — each ONE argument, carried as one TAB-separated field of
 * the plan and passed quoted (never word-split), so it may hold spaces; the plan refuses a TAB, newline or other
 * control character, which would split or corrupt the line.
 *
 * `skip` is the per-step precondition: return a sentence to SKIP the step and say why; with `partial: true`
 * the sync is reported as UPGRADE_PARTIAL (a step that should have run did not).
 */
export interface GeneratorStep {
  /** Generator name inside @bespunky/nx-tools. */
  generator: string;
  args?(ctx: PlanContext): string[];
  skip?(ctx: PlanContext): { reason: string; partial: boolean } | null;
}

export interface LayerDescriptor {
  id: LayerId;
  /** One line, for progress output and error messages. */
  title: string;
  /** Layers that must be present for this one to mean anything. A partial order, not a ladder. */
  requires: readonly LayerId[];
  /** Declarative evidence — shared with the hook through the shell projection. */
  evidence: LayerEvidence;
  /**
   * Refinement over the evidence, for what grep cannot express (e.g. the design system's tag-OR-name rule).
   * PURE — reads, never writes. Present ⇔ evidence matches OR detect returns true.
   */
  detect?(tree: Tree): boolean;
  /** Can a `new` / an `upgrade` (`add-layer`) run create this layer? */
  ensurable: Record<RunMode, Ensurability>;
  /** How a human brings this layer into being. Quoted verbatim when a precondition fails. */
  ensureHint: string;
  /**
   * The Nx plugin whose installation brings this layer into being (`nx add <it>`) — what a SCAFFOLD that ensures
   * the layer runs before any generator. (Whether the layer then creates the first app is not declared here: it
   * is the stack adapter's `apps` port — see adapters/registry.)
   */
  nxPlugin?: string;
  /** What the house tooling for this layer brings — one line, shown when the hook reports drift. */
  brings: string;
  /**
   * The generators this layer runs on every sync (and on a scaffold).
   *   workspace — once per workspace, in registry order.
   *   app       — against the sync's app (`ctx.app`). Sync only: a scaffold's `app` generator composes them.
   */
  generators?: { workspace?: readonly GeneratorStep[]; app?: readonly GeneratorStep[] };

  // ── AGENT ARTIFACTS (phase 2) — what this layer contributes to the files the `agent` layer's generators own.
  //    Each is OPTIONAL: a layer that contributes nothing omits the field. The generators COMPOSE the
  //    contributions of the ACTIVE layers (registry order), so a layer's tooling arrives with the layer and
  //    leaves with it — no generator carries a flag per layer.
  /**
   * This layer's devcontainer fragment — composed by the `devcontainer` generator. See `DevcontainerFragment`.
   * DATA, or a pure function of the workspace when part of it is a fact about the project (the emulator ports in
   * firebase.json) rather than about the layer. `active` is the layer set being composed, when the caller knows it: a run
   * knows what it is about to ENSURE before the tree reflects it, so a fragment that depends on another layer reads it there.
   */
  devcontainer?: DevcontainerFragment | ((tree: Tree, active?: ReadonlySet<LayerId>) => DevcontainerFragment);
  /**
   * The HOUSE.md / HOUSE.rules.md / CLAUDE.md section flags this layer switches on (`{{#flag}}…{{/flag}}` in the
   * house-doc templates). Usually the layer's own id; a layer may also switch on a shared section (`ui`).
   */
  docSections?: readonly string[];
  /**
   * Claude Code plugins this layer enables, as `plugin@marketplace`. ONE list feeds both `.claude/settings.json`
   * (`enabledPlugins`) and the devcontainer's plugin pre-install, so the two can never disagree. The marketplace
   * must be one the house knows (`generators/_utils/layer-contributions.ts`).
   */
  claudePlugins?: readonly string[];
  /** `.gitignore` entries this layer's tooling makes necessary, under one heading per block. */
  gitignore?: readonly GitignoreBlock[];
  /**
   * The processes this CAPABILITY runs beside a served app (Firebase: the emulator suite) — seeded into the app's
   * `.bespunky/dev.json` entry by the `dev` generator, only where the layer is present and the app is served.
   */
  devFragment?(tree: Tree, project: string): DevFragment;
  /**
   * This layer as a DEPLOY PROVIDER for the `ci` layer's workflow: how a CI job authenticates to it, what its
   * `deploy` targets are told about the environment, and the setup a HUMAN runs once to create the cloud identity.
   * The `ci` layer knows no provider — it composes the contributions of the active layers. See `CiDeployProvider`.
   */
  ciDeploy?: CiDeployProvider;
}

// ── THE CI DEPLOY PROVIDER ────────────────────────────────────────────────────────────────────────────────────
//
// The `ci` layer owns the stack-agnostic pipeline (push to a line the branch model binds → deploy what changed, in
// that line's environment). What differs per cloud is contributed here: a line's `ci` binding names, per provider
// id, the provider's TARGET there (`{"firebase": "prod"}` — a .firebaserc alias), and the provider turns it into
// the options ITS OWN deploy targets take in that environment, the steps that authenticate the job, and the
// one-time cloud setup. A provider's options reach only its own targets (a `ci-<environment>` Nx configuration on
// each), so several providers — and a project's own deploy targets — compose without seeing each other's flags.
//
// WHICH PROVIDERS A LINE MUST NAME. Every provider active in the workspace deploys on every bound line, so a line names
// exactly the ones that need a value from it. A provider with a `targetLabel` needs one: a line naming none is blocked
// (a red run on every push; a `ci` key states intent to deploy, and a note is how deploys stopped silently). A provider
// without one (a database reached through a secret of its GitHub environment) needs nothing, and a line may leave it
// out. A provider a required layer's provider `supersedes` is not active at all.

/** One environment a provider deploys into, as the `ci` layer resolved it from the branch model. */
export interface CiEnvironment {
  /** The deployment environment (a GitHub environment) — the binding's `ci.environment`. */
  name: string;
  /** This provider's target in it (the binding's `ci.providers.<id>`). Absent only for a provider that needs none and was not given one. */
  target?: string;
  /** The branches that deploy into it, as names and globs. */
  branches: string[];
  /**
   * No binding names it any more, but its cloud setup is still recorded as applied: rendered only so a human can
   * roll it back (`retireStep`), never set up again.
   */
  retired?: boolean;
}

/**
 * WHAT a provider ships, which is what decides when it ships: a `schema` deploy runs, and must succeed, before every
 * `code` deploy (a provider's or a project's own), because new code against an old schema is an outage. The order of
 * the stages is the `ci` layer's (`ci/workflow.ts`). A provider states what it deploys, never which others it precedes.
 */
export type CiDeployStage = 'schema' | 'code';

/** A provider a line must give a target: without one, that line is blocked. */
export interface TargetedCiDeployProvider extends CiDeployProviderShape {
  /** What a binding's `ci.providers.<id>` value IS here (`.firebaserc alias`): how the messages ask for a missing one. */
  targetLabel: string;
  /** The options a deploy target of this provider takes in an environment whose provider target is `target`. */
  deployOptions(target: string): Record<string, unknown>;
}

/** A provider a line need not name: what it deploys into comes from the line's GitHub environment. */
export interface TargetlessCiDeployProvider extends CiDeployProviderShape {
  targetLabel?: undefined;
  /** The options its deploy targets take; `target` only if a line chose to give one. Absent: nothing to configure. */
  deployOptions?(target?: string): Record<string, unknown>;
}

export type CiDeployProvider = TargetedCiDeployProvider | TargetlessCiDeployProvider;

interface CiDeployProviderShape {
  /** The provider id a binding names (`ci.providers.<id>`). */
  id: string;
  title: string;
  /**
   * The id of a provider this one REPLACES, belonging to a layer this layer `requires` (the `ci` generator refuses any
   * other). A layer that specializes another deploys through its own provider, so the required layer's is not active
   * where this one is: not its auth, its credentials, its options, or its demand for a target.
   */
  supersedes?: string;
  /**
   * How a workflow the house did not write shows it already deploys through this provider, tested against each command
   * its `run` steps execute (ci/foreign-pipeline.ts). Read from EVERY registered provider, worn or not: a repo running its own `firebase deploy` has
   * a pipeline whether or not it wears `firebase`, and a second deploy workflow beside it is the worst outcome.
   */
  deploySignals: readonly RegExp[];
  /**
   * Commands that deploy only when they hold a credential, because they are as common against a test database: they count as a
   * pipeline only in a workflow that references `secrets.`.
   */
  credentialedDeploySignals?: readonly RegExp[];
  /** When this provider's targets deploy. Absent: `code`. */
  deployStage?: CiDeployStage;
  /**
   * Env vars its deploys read, name → a GitHub expression; as a function of the environments the workflow deploys into, for a
   * secret named per environment (`environmentSecretSuffix`), which a repo-level secret of the plain name cannot fill in for.
   * Name each secret literally: indexing `secrets[...]` hands the runner every secret there is. On the deploy step of this provider's stage only, so a schema credential never reaches a
   * code deploy. Never a literal secret, and never `deployOptions`: those are committed to `project.json`.
   */
  deployEnv?: Readonly<Record<string, string>> | ((environments: readonly string[]) => Readonly<Record<string, string>>);
  /**
   * Present when `authSteps` exchanges GitHub's OIDC token. `why` is rendered beside `id-token: write`, which the
   * deploy job holds only if an active provider asks: a token-based provider's job never gets to mint one.
   */
  oidc?: { why: string };
  /**
   * The deploy targets this provider's layer owns in this workspace — the ONLY targets its options reach. Two providers
   * may share one: their options compose on it (see `composeOptions`, ci/generator.ts), and they must share a stage.
   */
  deployTargets(tree: Tree): { project: string; target: string }[];
  /**
   * GitHub Actions steps (YAML, as a list of `- …` items at column 0) that authenticate the deploy job. They run before
   * the deploy steps and without `deployEnv`, which only those steps hold: reach a secret here through `secrets.*`.
   */
  authSteps(): string;
  /**
   * GitHub Actions steps (same form) that put on the runner what this provider's deploy needs and no project install brings.
   * Before `authSteps`, and with no secret. Pin and check what they fetch: the deploy that follows holds a credential.
   */
  setupSteps?(): string;
  /**
   * Owned files this provider adds (the human-run cloud setup), rendered from the resolved environments — retired
   * ones included, so the tool that undoes their setup outlives their binding.
   */
  files?(tree: Tree, environments: readonly CiEnvironment[]): { path: string; content: string; mode?: number }[];
  /** Whether the environment's cloud setup is recorded as applied (and not rolled back) in this workspace. */
  isSetUp?(tree: Tree, environment: string): boolean;
  /**
   * The HUMAN_STEP that (re-)applies an environment's setup — told once, and again when what it was told for changed.
   * It waits, the record staying at what was last told, until it can be acted on: until every one of this provider's `files` is the house's (the step
   * runs them), or, for a provider with none, until the house workflow is written, since nothing else reads what it sets up.
   * Claude Code's `!` runs a command with no terminal: give it only to one that never prompts.
   */
  humanStep?(environment: CiEnvironment): string;
  /** The HUMAN_STEP that undoes a retired environment's cloud setup — printed on every upgrade until it is done, whoever deploys. */
  retireStep?(environment: CiEnvironment): string;
}

/**
 * A group's Debian package names: the same on every release, or per release, for what a release renames (`libasound2` became
 * `libasound2t64`). The installer picks by the image's own codename, and a release with no list fails the install by the
 * group's id, like a closure with none: a future Debian must fail loudly, never install half a browser's libraries.
 */
export type OsPackageNames = { packages: readonly string[]; byCodename?: never } | { id: string; byCodename: Readonly<Record<string, readonly string[]>>; packages?: never };

/** A `.gitignore` block: a `#` heading (without the `#`) and the entries under it. */
export interface GitignoreBlock {
  heading: string;
  entries: readonly string[];
}

// ── THE DEVCONTAINER FRAGMENT ─────────────────────────────────────────────────────────────────────────────────
//
// A layer's share of the devcontainer, as DATA. The `devcontainer` generator composes the fragments of the active
// layers (registry order, then the voice intent) into `.devcontainer/devcontainer.json` and ONE composed
// `.devcontainer/post-create.sh`. Every contribution may carry a `why`, rendered as a `//` (or `#`) comment above
// it in the generated file — the generated devcontainer is READ by the people who live in it, and the reasons
// for a mount or a forwarded port are the part they need most.
//
// STRING TOKENS, substituted by the composer in every string a fragment contributes:
//   {{home}}        the remote user's home (`/home/<remoteUser>` — it follows the image, never hard-coded)
//   {{remoteUser}}  the user the container runs as
//   {{nodeMajor}}   the Node major the image / Node feature is pinned to — the project's declared Node (.nvmrc / .node-version / volta.node — _utils/node-version)

/** The Debian architectures the house images run on — what an archive names its downloads by. */
export type DebianArch = 'amd64' | 'arm64';

/**
 * A tool installed from its publisher's VERSIONED ARCHIVE (see `DevcontainerFragment.archives`) — for a tool Debian
 * does not ship, whose publisher keeps every release downloadable. Not a third-party apt repository: a repository
 * index is a ROLLING window (Google's drops a gcloud release after about a year), so a version pinned there expires
 * and every cache-miss image build fails with it; and a moved pin needs a downgrade, a foreign image may already
 * declare the same repository differently. A versioned archive is kept, so the pin lives as long as the publisher.
 *
 * Three formats, one install root and one promise (a sha256 checked before anything is unpacked, `current` naming the
 * release, a failure that is loud): a tarball, a single executable, and a closure of `.deb` files.
 */
export type ArchiveTool = TarballTool | BinaryTool | DebClosureTool;

/** One `.tar.gz` per architecture, carrying everything but libc: its executables are linked straight into PATH. */
export interface TarballTool {
  /** The default format: says what `DebClosureTool.format` is the alternative to. */
  format?: 'tar.gz';
  /** Names its install root, `/opt/bespunky/<id>`: `[a-z0-9-]+`. */
  id: string;
  /** The pinned release; each one is extracted to `/opt/bespunky/<id>/<version>`, `current` pointing at it. */
  version: string;
  /** The directory inside the archive whose executables are linked into /usr/local/bin — first on PATH, ahead of /usr/bin. */
  bin: string;
  /** Per architecture: the `.tar.gz` and its sha256 (checked before anything is extracted). Projected, never typed. */
  downloads: Readonly<Record<DebianArch, { url: string; sha256: string }>>;
}

/** One statically linked executable per architecture, published bare (dbmate): installed as `<id>` and linked into PATH. */
export interface BinaryTool {
  format: 'binary';
  /** Names its install root, `/opt/bespunky/<id>`, and the executable: `[a-z0-9-]+`. */
  id: string;
  /** The pinned release; extracted to `/opt/bespunky/<id>/<version>`, `current` pointing at it. */
  version: string;
  /** Per architecture: the executable and its sha256 (checked before it is installed). */
  downloads: Readonly<Record<DebianArch, { url: string; sha256: string }>>;
}

/**
 * A tool published as Debian packages, installed WITHOUT dpkg: its `.deb` files are unpacked into a versioned directory
 * of their own and its executables reached through generated wrappers. Registering them with dpkg instead would run
 * their maintainer scripts and let them collide with whatever the image already holds (a newer library package removes
 * the `-dev` package tied to Debian's). Debian's own libraries are the part that CANNOT be pinned — a mirror drops a
 * superseded build at the next security update — so they are named, not pinned: see `systemDepends`.
 *
 * Built for one Debian release's libraries, so it is keyed by codename; an image of any other release fails loudly
 * rather than running a build against libraries it was not linked with.
 */
export interface DebClosureTool {
  format: 'deb';
  /** Names its install root, `/opt/bespunky/<id>`: `[a-z0-9-]+`. */
  id: string;
  /** The directory inside the unpacked tree whose executables get a wrapper in /usr/local/bin. */
  bin: string;
  /**
   * The directories inside the unpacked tree a wrapper puts on `LD_LIBRARY_PATH`: a `.deb`'s binaries have no RUNPATH,
   * so a plain link would load the system's copy of a library, or none (and `ldd` would look clean). May use `*`,
   * so the multiarch directory is not typed once per architecture.
   */
  libraryPaths: readonly string[];
  /** Paths inside the unpacked tree to delete before it goes live (man pages, translations). Exact: no `*`. */
  prune?: readonly string[];
  /** Per Debian codename. Projected, never typed. */
  closures: Readonly<Record<string, DebClosure>>;
}

/** One Debian release's build of a `DebClosureTool`. */
export interface DebClosure {
  /**
   * Names the release directory, `/opt/bespunky/<id>/<version>`; `current` points at it. Must change whenever ANY file
   * in the closure does: it is how the installer tells a moved pin from one already in place.
   */
  version: string;
  /**
   * What the closure needs from Debian itself, as one apt relation string (`liba (>= 1.2), libb`) given to `apt-get
   * satisfy --no-install-recommends` as root: by name, because a mirror does not keep superseded builds. Recommends
   * stay out, since they pull in services the closure never runs.
   */
  systemDepends: string;
  /** Per architecture: every `.deb` and its sha256. An architecture missing here fails as loudly as the codename does. */
  packages: Readonly<Partial<Record<DebianArch, readonly { url: string; sha256: string }[]>>>;
}

/** A JSON value as it may appear in devcontainer.json. */
export type DevcontainerJson =
  | string
  | number
  | boolean
  | null
  | readonly DevcontainerJson[]
  | { readonly [key: string]: DevcontainerJson };

/** Every contribution may say WHY — rendered as a comment above it in the generated file. */
export interface Explained {
  why?: string;
}

export interface DevcontainerPort extends Explained {
  port: number;
  label: string;
  onAutoForward: 'silent' | 'notify' | 'openPreview' | 'openBrowser' | 'ignore';
  /**
   * Forward at the SAME host number? Only for ports something OUTSIDE the container dials by a hardcoded
   * address. Everything else is left to auto-forward. Two layers may name one port: `forward` is OR-ed, the
   * label and behaviour come from the first contributor in registry order.
   */
  forward?: boolean;
  /** Prompt instead of silently remapping when the host port is taken (exact-port keys only). */
  requireLocalPort?: boolean;
}

/** Attributes for whatever port a process listens on, when no number or range can name them: a stack's ports move with its offset. */
export interface DevcontainerPortProcess extends Explained {
  /** A regular expression over the process's command line. */
  match: string;
  label: string;
  onAutoForward: DevcontainerPort['onAutoForward'];
}

/**
 * When a post-create piece runs. The composed script runs the phases in this order, and within a phase the
 * pieces in registry order:
 *   (the volume-ownership reclaim — DERIVED from the composed mounts, see `VolumeOwnership` — runs first)
 *   prepare   — fix-ups the rest relies on; before anything installs
 *   (the OS packages — every active layer's `osPackages` — are built into the IMAGE as one cached layer; here the
 *    same installer installs only what is missing: nothing in a house-built image)
 *   install   — the project's own dependencies (the Nx wrapper's installation, the package-manager install)
 *   plugins   — the Claude Code plugin pre-install
 *   provision — layer tooling that needs the above (browsers, agent skills, banners)
 *   verdict   — after everything else, the project's own setup included: the one place a piece may FAIL the create
 *               step (everywhere else a failure warns), because nothing is left to be cut off by it. Where the house
 *               script is chained from an adopted devcontainer (the bespunky-house-setup feature), the feature turns
 *               that failure into its WARNING: a feature runs BEFORE the project's own postCreateCommand, which a
 *               failure there would cut off
 */
export type PostCreatePhase = 'prepare' | 'install' | 'plugins' | 'provision' | 'verdict';

export interface PostCreatePiece {
  phase: PostCreatePhase;
  /**
   * The piece's script: `generators/devcontainer/post-create/<piece>.sh.tpl`, shipped beside the generator.
   * POSIX-parseable bash fragments (the composed script may be chained from a project's own `/bin/sh`
   * postCreateCommand), best-effort (a failure WARNS, never aborts the container create).
   */
  piece: string;
  /** Literal values the generator writes into the piece: `{{NAME}}` → value. */
  values?: Readonly<Record<string, string>>;
}

/**
 * Who a `type=volume` mount point must belong to once the container exists. The composed post-create's FIRST
 * section is derived from these — one policy per volume, so no layer ever scripts its own reclaim again (the
 * hand-listed ones each covered some volumes and missed others: `node_modules` had none, and failed every
 * node-hosted project's first rebuild with EACCES).
 *
 *   user    — the DEFAULT, for a volume under the workspace or the remote user's home: the mount point (recursively
 *             — a fresh volume is empty, an older root-populated one needs it) and every directory Docker created
 *             on the way to it (non-recursively — their other contents are not the volume's) are chowned to the
 *             remote user.
 *   shared  — a volume SEVERAL containers mount, whose remote users may have different UIDs: made world-writable +
 *             sticky (1777) instead, because a chown would let the second container take it away from the first.
 *
 * A volume mounted anywhere else must DECLARE its policy — the composer refuses to guess whose it is.
 */
export type VolumeOwnership = 'user' | 'shared';

export interface DevcontainerFragment {
  /**
   * The base image this layer's STACK runs on, and the user it runs as. The last active layer (registry
   * order) that declares one wins — a stack layer specialises the neutral default. A layer that only needs a
   * tool on PATH contributes a `features` entry instead, which composes.
   */
  image?: {
    ref: string;
    remoteUser: string;
    /** Features that belong to THIS image (the runtime it lacks) — dropped with it when a later layer replaces it. */
    features?: DevcontainerFragment['features'];
  } & Explained;
  /** Devcontainer features, by id. */
  features?: readonly ({ id: string; options?: { readonly [key: string]: DevcontainerJson } } & Explained)[];
  /** VS Code extension ids. */
  extensions?: readonly string[];
  /** VS Code settings at the container (Remote) scope. */
  settings?: readonly ({ key: string; value: DevcontainerJson } & Explained)[];
  /**
   * Mount specs (`source=…,target=…,type=…`). A `type=volume` mount's OWNERSHIP is derived, never hand-scripted:
   * Docker creates a fresh named volume — and every missing directory on the way to its mount point — owned by
   * root, so the composed post-create reclaims each one before anything installs (see `VolumeOwnership`).
   */
  mounts?: readonly ({
    mount: string;
    ownership?: VolumeOwnership;
    /**
     * The target is a directory an image may itself populate (a home's `~/.local`): a named volume mounted over it
     * freezes the image's copy at the first create. Safe on an image the house knows ships nothing there; left out
     * on an adopted devcontainer's foreign image.
     */
    onHouseImageOnly?: true;
    /**
     * This BIND mount's host folder holds THIS machine's own state (logins, a socket): never committed, and not to be
     * shared or copied. Listed as such in `.devcontainer/house.mounts.json`, which projects read to protect it.
     */
    machineLocal?: true;
    /**
     * Where this workspace BIND mount's source used to live (workspace-relative paths). Such a source is machine-local
     * and gitignored: it exists only in the checkout a container mounts, on each machine, so no migration can move it —
     * the ladder runs once, in the upgrade's own fresh worktree, which has none of it, and never on another clone. The
     * host probe carries a former source to the current one instead, on the next container open, in the checkout and
     * on the machine that hold it. Keep an entry while any clone may still hold the old folder.
     */
    movedFrom?: readonly string[];
  } & Explained)[];
  /**
   * Directories this layer puts IN FRONT of the image's PATH. Never a `remoteEnv` `PATH` of a layer's own: two
   * layers each setting `PATH` would collide (first wins, the other's directory silently gone), so the composer
   * owns the one `PATH` and builds it from every active layer's entries, in registry order, ahead of
   * `${containerEnv:PATH}`. Written with `{{home}}` (the composer resolves it for the user the container runs as)
   * and devcontainer variables like `${containerWorkspaceFolder}` — never `${containerEnv:HOME}`, which is empty:
   * a container's environment carries no HOME.
   */
  path?: readonly ({ dir: string } & Explained)[];
  /** Environment for editor-spawned processes. Never `PATH` — that is composed from `path` (above). */
  remoteEnv?: readonly ({ name: string; value: string } & Explained)[];
  /** Environment for EVERY process in the container. */
  containerEnv?: readonly ({ name: string; value: string } & Explained)[];
  /** `docker run` arguments (image- or Dockerfile-based devcontainers; not Compose). */
  runArgs?: readonly ({ args: readonly string[] } & Explained)[];
  /** Ports this layer serves — `forwardPorts` and `portsAttributes` are both derived from ONE list. */
  ports?: readonly DevcontainerPort[];
  portProcesses?: readonly DevcontainerPortProcess[];
  /** Named `initializeCommand` entries (object form — they run side by side, on the HOST). */
  initializeCommand?: readonly ({ name: string; command: string } & Explained)[];
  /** Debian packages — composed into the one installer (house.packages.sh) the image build runs as ONE cached layer. Never an apt step in a postCreate piece: that reinstalls on every rebuild. */
  osPackages?: readonly (OsPackageNames & {
    /**
     * Names that are right only for the HOUSE images' distro (a projection for their Debian releases, like Chromium's
     * libraries): left out on an adopted devcontainer's foreign image, whose distro the house cannot know — one wrong name
     * fails the whole apt transaction. Such a group's post-create counterpart installs them by the tool's own means there.
     */
    onHouseImageOnly?: true;
  } & Explained)[];
  /**
   * Tools installed from their publisher's versioned archive — by the same one installer, in the same cached image
   * layer, after the apt packages (and, like them, by post-create where missing: an adopted image). A moved pin
   * installs the new release beside the old one, switches `current`, and removes the old one. See `ArchiveTool`.
   */
  archives?: readonly (ArchiveTool & Explained)[];
  /**
   * This layer's post-create runs the project's package manager, so the container must have it: the image build provides
   * what package.json declares (a cached layer), and post-create re-checks it. See `devcontainer/house.package-manager.sh.tpl`.
   */
  packageManager?: true;
  /** Post-create pieces. */
  postCreate?: readonly PostCreatePiece[];
}
