// `.bespunky/house.json` → `inferTargets`: which KINDS of target this project wants inferred by Nx plugins, as pure
// rules: no imports, so house.sh's preflight (`engine/house-probe.mts`, by Node's type stripping) refuses a bad value
// BEFORE anything is written, with the words the generators throw.
//
// One kind today: `test`. Lint is not one of them — it follows Nx's own switch (`useInferencePlugins`), which turns
// every inferred target off at once. A kind this payload does not know is left alone (a newer toolkit's).

export type InferredKind = 'test';

const KINDS: readonly InferredKind[] = ['test'];

/** What the settings say about each kind, or nothing where they say nothing. Throws a message. */
export function inferTargetsChoice(settings: Record<string, unknown>): Partial<Record<InferredKind, boolean>> {
  const declared = settings.inferTargets;
  if (declared === undefined) return {};
  const fail = (what: string, got: unknown): never => {
    throw new Error(
      `[house] .bespunky/house.json: ${what} — got ${JSON.stringify(got)}. Write "inferTargets": { "test": false } to state test ` +
        `targets explicitly, or remove "inferTargets" to let Nx's plugins infer them.`,
    );
  };
  if (!declared || typeof declared !== 'object' || Array.isArray(declared)) fail('"inferTargets" must be an object', declared);
  const choice: Partial<Record<InferredKind, boolean>> = {};
  for (const kind of KINDS) {
    const value = (declared as Record<string, unknown>)[kind];
    if (value === undefined) continue;
    if (typeof value !== 'boolean') fail(`"inferTargets.${kind}" must be true or false`, value);
    choice[kind] = value as boolean;
  }
  return choice;
}
