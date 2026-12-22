// `.bespunky/house.json` and its Claude Code pin, as pure text rules: no imports, so house.sh's preflight
// (`engine/house-probe.mts`, by Node's type stripping) refuses a bad pin BEFORE anything is written, with the same words
// the generators throw (`house-settings.ts`, the backstop). The SessionStart hook `plugins/house/hooks/check-claude-pin.mjs`
// keeps its own copy of the file name and the version shape — it ships in the plugin, this in the payload — and
// `tools/test-claude-pin-check` asserts the two agree.

export const HOUSE_SETTINGS = '.bespunky/house.json';

// Exact x.y.z only. It is also written literally into a shell script, which this shape makes safe.
export const EXACT_VERSION = /^\d+\.\d+\.\d+$/;

/** The file's object. Plain JSON — other readers (the hook, the post-create verdict's `node`) parse it too. Throws a message. */
export function parseHouseSettings(text: string): Record<string, unknown> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    throw new Error(`[house] ${HOUSE_SETTINGS} is not valid JSON (${(error as Error).message}). Fix the file (no comments, no trailing commas), then re-run.`);
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`[house] ${HOUSE_SETTINGS} must hold a JSON object. Fix the file, then re-run.`);
  }
  return parsed as Record<string, unknown>;
}

/** The exact Claude Code version the settings pin (`claudeCode.version`), or `undefined` when they pin none. Throws a message. */
export function claudeCodePin(settings: Record<string, unknown>): string | undefined {
  const claudeCode = settings.claudeCode;
  if (claudeCode === undefined) return undefined;
  const version = claudeCode && typeof claudeCode === 'object' ? (claudeCode as { version?: unknown }).version : undefined;
  if (typeof version !== 'string' || !EXACT_VERSION.test(version)) {
    throw new Error(
      `[house] ${HOUSE_SETTINGS}: "claudeCode.version" must be one exact version, like "2.1.89" — got ${JSON.stringify(version ?? claudeCode)}. ` +
        `No ranges, release channel names or "v" prefix. Fix it, or remove "claudeCode" to let Claude Code keep itself current.`,
    );
  }
  return version;
}
