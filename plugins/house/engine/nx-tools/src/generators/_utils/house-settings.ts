// `.bespunky/house.json` — the choices a PROJECT declares to the house.
//
// PROJECT STATE, and only ever written by a person: no generator, migration or upgrade creates or edits it. Read PER KEY,
// never as a whole-file schema: a key this payload does not know is somebody else's (a newer toolkit's), not an error.
// What a key it does know says must be exact, though — a choice the house half-understands and drops is the surprise.
import type { Tree } from '@nx/devkit';

export const HOUSE_SETTINGS = '.bespunky/house.json';

/** The file's object, or `{}` when there is no file. Plain JSON — other readers (hooks, shell) parse it too. */
export function readHouseSettings(tree: Tree): Record<string, unknown> {
  if (!tree.exists(HOUSE_SETTINGS)) return {};
  let parsed: unknown;
  try {
    parsed = JSON.parse(tree.read(HOUSE_SETTINGS, 'utf8') ?? '');
  } catch (error) {
    throw new Error(`[house] ${HOUSE_SETTINGS} is not valid JSON (${(error as Error).message}). Fix the file (no comments, no trailing commas), then re-run.`);
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`[house] ${HOUSE_SETTINGS} must hold a JSON object. Fix the file, then re-run.`);
  }
  return parsed as Record<string, unknown>;
}

/** The exact Claude Code version this project pins (`claudeCode.version`), or `undefined` when it pins none. */
export function claudeCodeVersion(tree: Tree): string | undefined {
  const claudeCode = readHouseSettings(tree).claudeCode;
  if (claudeCode === undefined) return undefined;
  const version = (claudeCode as { version?: unknown } | null)?.version;
  // Exact x.y.z only. It is also written literally into a shell script, which this shape makes safe.
  if (typeof version !== 'string' || !/^\d+\.\d+\.\d+$/.test(version)) {
    throw new Error(
      `[house] ${HOUSE_SETTINGS}: "claudeCode.version" must be one exact version, like "2.1.89" — got ${JSON.stringify(version ?? claudeCode)}. ` +
        `No ranges, release channel names or "v" prefix. Fix it, or remove "claudeCode" to let Claude Code keep itself current.`,
    );
  }
  return version;
}

/**
 * The container environment a pin brings — ONLY while pinned. `DISABLE_AUTOUPDATER` stops the background updater (and,
 * with it, plugin auto-updates, which `FORCE_AUTOUPDATE_PLUGINS` keeps on: the pin is about Claude Code alone).
 * https://code.claude.com/docs/en/env-vars — not `DISABLE_UPDATES`, which would block the install of the pin itself.
 */
export const CLAUDE_CODE_PIN_ENV = [
  {
    name: 'DISABLE_AUTOUPDATER',
    value: '1',
    why: `Claude Code is pinned (${HOUSE_SETTINGS} → claudeCode.version): its own background updater is off.`,
  },
  { name: 'FORCE_AUTOUPDATE_PLUGINS', value: '1', why: 'Plugins keep updating themselves; DISABLE_AUTOUPDATER alone would stop them too.' },
] as const;
