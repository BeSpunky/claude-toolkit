// `.bespunky/house.json` — the choices a PROJECT declares to the house.
//
// PROJECT STATE, and only ever written by a person's decision: no migration or upgrade creates or edits it, and the one
// generator that does is a command a person runs to make that decision (`explicit-test-targets`). Read PER KEY,
// never as a whole-file schema: a key this payload does not know is somebody else's (a newer toolkit's), not an error.
// What a key it does know says must be exact, though — a choice the house half-understands and drops is the surprise.
import type { Tree } from '@nx/devkit';
import { claudeCodePin, HOUSE_SETTINGS, parseHouseSettings } from './claude-code-pin';
import { type InferredKind, inferTargetsChoice } from './infer-targets-setting';
import { updateJsonInPlace } from './json-edits';

export { HOUSE_SETTINGS };

/** The file's object, or `{}` when there is no file. The rules are `claude-code-pin.ts`'s, shared with the preflight. */
export function readHouseSettings(tree: Tree): Record<string, unknown> {
  return tree.exists(HOUSE_SETTINGS) ? parseHouseSettings(tree.read(HOUSE_SETTINGS, 'utf8') ?? '') : {};
}

/** The exact Claude Code version this project pins (`claudeCode.version`), or `undefined` when it pins none. */
export function claudeCodeVersion(tree: Tree): string | undefined {
  return claudeCodePin(readHouseSettings(tree));
}

/** Whether this project wants `kind` targets inferred (`inferTargets.<kind>`), or `undefined` when it says nothing. */
export function inferredKindChoice(tree: Tree, kind: InferredKind): boolean | undefined {
  return inferTargetsChoice(readHouseSettings(tree))[kind];
}

/** Record that choice, keeping everything else the file says. Returns whether it wrote. */
export function chooseInferredKind(tree: Tree, kind: InferredKind, infer: boolean): boolean {
  if (inferredKindChoice(tree, kind) === infer) return false;
  if (!tree.exists(HOUSE_SETTINGS)) {
    tree.write(HOUSE_SETTINGS, `${JSON.stringify({ inferTargets: { [kind]: infer } }, null, 2)}\n`);
    return true;
  }
  return updateJsonInPlace<{ inferTargets?: Record<string, boolean> }>(tree, HOUSE_SETTINGS, (settings) => {
    settings.inferTargets = { ...settings.inferTargets, [kind]: infer };
  });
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
