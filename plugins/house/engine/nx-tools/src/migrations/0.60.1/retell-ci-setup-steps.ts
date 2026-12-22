// 0.60.1 — the ci layer forgets the setup steps it recorded as told and may never have told, so this upgrade tells them.
//
// WHY A RUNG. `.bespunky/ci.json` records which human steps were told, and a recorded one is never said again. Until 0.60.1
// that record could not be trusted, and the generator's fix does not reach what is already written:
//   - Postgres and Supabase: beside a deploy workflow of the project's own the step was recorded and never printed. Where it
//     was printed, it began with Claude Code's `!`, which has no terminal for `gh secret set` to prompt in, so following
//     it stored an empty secret or hung. The marker does not say which happened, so every such record goes: the cost of
//     being wrong is one step read twice, against a first deploy that fails unannounced.
//   - Firebase: its step never prompts and was printed wherever its script was written, so a record goes only where the
//     house does not own that script (a file of the project's at its path). Never one that setup was applied for
//     (`.bespunky/gcp/<environment>.tsv`) or that is retired: that record is what a rollback is offered from.
// The `ci` generator runs after this in the same upgrade, and tells each step, or leaves it unrecorded until it is owed.
import { type Tree, logger } from '@nx/devkit';

const MARKER = '.bespunky/ci.json';
const SECRET_PROVIDERS = ['postgres', 'supabase'];
const FIREBASE_SCRIPT = 'tools/setup-gcp.sh';
const firebaseSetup = (environment: string) => `.bespunky/gcp/${environment}.tsv`;

interface Marker {
  files?: string[];
  cloud?: Record<string, Record<string, { retired?: boolean }>>;
}

export default async function retellCiSetupSteps(tree: Tree): Promise<void> {
  if (!tree.exists(MARKER)) return;
  let marker: Marker | null;
  try {
    marker = JSON.parse(tree.read(MARKER, 'utf8') ?? '') as Marker | null;
  } catch {
    return; // the generator rewrites an unreadable marker, with nothing recorded
  }
  const cloud = marker?.cloud;
  if (!cloud) return;
  const untrusted = [
    ...SECRET_PROVIDERS.flatMap((id) => Object.keys(cloud[id] ?? {}).map((environment) => ({ id, environment }))),
    ...(marker?.files?.includes(FIREBASE_SCRIPT) ? [] : Object.entries(cloud.firebase ?? {}))
      .filter(([environment, entry]) => !entry.retired && !tree.exists(firebaseSetup(environment)))
      .map(([environment]) => ({ id: 'firebase', environment })),
  ];
  if (!untrusted.length) return;
  for (const { id, environment } of untrusted) {
    delete cloud[id][environment];
    if (!Object.keys(cloud[id]).length) delete cloud[id];
  }
  tree.write(MARKER, `${JSON.stringify(marker, null, 2)}\n`);
  logger.info(
    `[0.60.1 retell-ci-setup-steps] ${MARKER}: these deploy setup steps count as not told, because earlier releases recorded them without printing them, ` +
      `or printed them in a form that could not prompt: ${untrusted.map(({ id, environment }) => `${id} (${environment})`).join(', ')}. ` +
      'Each is told again once it can be acted on. If that deploy already works, there is nothing to do.',
  );
}
