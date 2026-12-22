// `.bespunky/house.json` → `inferTargets`: which KINDS of target this project wants inferred by Nx plugins, as pure
// rules: no imports, so house.sh's preflight (`engine/house-probe.mts`, by Node's type stripping) refuses a bad value
// BEFORE anything is written, with the words the generators throw.
//
// One kind today: `test`. Lint is not one of them — it follows Nx's own switch (`useInferencePlugins`), which turns
// every inferred target off at once, so `inferTargets.lint` is refused rather than silently ignored. Another kind this
// payload does not know is left alone (a newer toolkit's).

export type InferredKind = 'test';

const KINDS: readonly InferredKind[] = ['test'];

/** What the settings say about each kind, or nothing where they say nothing. Throws a message. */
export function inferTargetsChoice(settings: Record<string, unknown>): Partial<Record<InferredKind, boolean>> {
  const declared = settings.inferTargets;
  if (declared === undefined) return {};
  const fail = (what: string, got: unknown): never => {
    throw new Error(
      `[house] .bespunky/house.json: ${what} — got ${JSON.stringify(got)}. To state test targets explicitly, run ` +
        `\`nx g @bespunky/nx-tools:explicit-test-targets\` (it converts the existing projects and writes ` +
        `"inferTargets": { "test": false } for you); to let Nx's plugins infer them, remove "inferTargets".`,
    );
  };
  if (!declared || typeof declared !== 'object' || Array.isArray(declared)) return fail('"inferTargets" must be an object', declared);
  const kinds = declared as Record<string, unknown>;
  if (kinds.lint !== undefined) {
    throw new Error("[house] .bespunky/house.json: lint follows Nx's `useInferencePlugins`; remove `inferTargets.lint`.");
  }
  const choice: Partial<Record<InferredKind, boolean>> = {};
  for (const kind of KINDS) {
    const value = kinds[kind];
    if (value === undefined) continue;
    if (typeof value !== 'boolean') return fail(`"inferTargets.${kind}" must be true or false`, value);
    choice[kind] = value;
  }
  return choice;
}
