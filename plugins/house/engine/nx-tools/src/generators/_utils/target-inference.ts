// WHETHER A HOUSE PROJECT'S TARGETS ARE INFERRED OR STATED — asked once, for every writer of a target.
//
// Two switches, in this order:
//   - Nx's own (`useInferencePlugins: false`, NX_ADD_PLUGINS=false): the workspace infers nothing;
//   - the house's, per KIND (`.bespunky/house.json` → `inferTargets.<kind>`), for a project that wants one kind
//     stated in its own project files and the rest inferred. Lint has none: it follows Nx's switch alone.
import { type Tree, readJson } from '@nx/devkit';
import { inferredKindChoice } from './house-settings';
import type { InferredKind } from './infer-targets-setting';

/** Whether this workspace infers targets from plugins — all of them, or, given a `kind`, that kind. */
export function infersTargets(tree: Tree, kind?: InferredKind): boolean {
  if (process.env.NX_ADD_PLUGINS === 'false') return false;
  const nx = tree.exists('nx.json') ? readJson<{ useInferencePlugins?: boolean }>(tree, 'nx.json') : undefined;
  if (nx?.useInferencePlugins === false) return false;
  return kind === undefined || inferredKindChoice(tree, kind) !== false;
}
