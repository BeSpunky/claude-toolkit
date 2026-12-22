// `.bespunky/house.json` — the choices a PROJECT declares to the house.
//
// PROJECT STATE, and only ever written by a person: no generator, migration or upgrade creates or edits it. Read PER KEY,
// never as a whole-file schema: a key this payload does not know is somebody else's (a newer toolkit's), not an error.
// What a key it does know says must be exact, though — a choice the house half-understands and drops is the surprise.
import type { Tree } from '@nx/devkit';
import { claudeCodePin, HOUSE_SETTINGS, parseHouseSettings } from './claude-code-pin';

export { HOUSE_SETTINGS };

/** The file's object, or `{}` when there is no file. The rules are `claude-code-pin.ts`'s, shared with the preflight. */
export function readHouseSettings(tree: Tree): Record<string, unknown> {
  return tree.exists(HOUSE_SETTINGS) ? parseHouseSettings(tree.read(HOUSE_SETTINGS, 'utf8') ?? '') : {};
}

/** The exact Claude Code version this project pins (`claudeCode.version`), or `undefined` when it pins none. */
export function claudeCodeVersion(tree: Tree): string | undefined {
  return claudeCodePin(readHouseSettings(tree));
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
