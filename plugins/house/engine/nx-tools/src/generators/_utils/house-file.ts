// A SHARED FILE — one the house and the project both write (./house-region): the design system's barrel and
// STRUCTURE.md, an Angular app's worktree-tab-label.ts.
//
// With its house region, the region is rewritten and nothing else (syncHouseRegions). WITHOUT it — the project removed
// the markers, or had changed the file before there were any — the house used to stop maintaining the file for good.
// Now it merges three ways, the text half of what ./house-targets does for targets:
//
//   base    what the house last wrote, IN ITS REGION SHAPE (markers included), one plain file per shared file:
//           `.bespunky/house-files/<workspace-relative path>.base`, committed beside the project
//   theirs  the file on disk
//   ours    that base with the body of each house region replaced by today's render of it
//
// ONLY WHAT THE HOUSE CHANGES INSIDE ITS REGIONS PROPAGATES, so a file without its region receives exactly what one with
// it would, never more: the text a render has outside its regions (a STRUCTURE.md's stub heading, a tab label's seeded
// badge) is the project's from birth. The markers are only how the spans are found; the merge compares without them.
//
// A clean merge is written, with the region markers put back when the house's part survives whole and exactly once (so
// the next upgrade is a plain region rewrite again). A conflict leaves the file exactly as it is — never a conflict
// marker in a project's file — and keeps the house's side beside the base, as `<path>.pending`. Neither suffix is code to
// any tool: no linter or compiler glob reaches them, and no formatter has a parser for them. That file is also the
// acknowledgement: the conflict is put on the upgrade's attention list once per new house version, not on every run,
// and HOUSE.md lists every file that has one (behindHouseFiles), so nothing goes silent. The base moves whenever the
// house's version is applied (seeded, region rewritten, or merged), and stays put on a conflict. A regionless file
// with no base has nothing to merge from and is left alone: deleting its base file is how a project says "mine".
import { type Tree, logger } from '@nx/devkit';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { type Conflict, commonLines, merge3 } from './diff3';
import {
  DAMAGED_REGION,
  type RegionSync,
  findRegion,
  inLineEndingsOf,
  markerLine,
  regionNames,
  regionText,
  replaceRegion,
  syncHouseRegions,
} from './house-region';
import { reportToUpgrade } from './upgrade-report';

export const HOUSE_FILES_DIR = '.bespunky/house-files';

/** Where the house's last version of the shared file `path` is recorded. */
export const houseFileBase = (path: string): string => `${HOUSE_FILES_DIR}/${path}.base`;
/** Where the house's side waits while `path` could not take it. */
export const houseFilePending = (path: string): string => `${HOUSE_FILES_DIR}/${path}.pending`;

const inLf = (text: string): string => text.replace(/\r\n/g, '\n');

/** The house's last version of `path`, or undefined where none is recorded. */
export function recordedHouseFile(tree: Tree, path: string): string | undefined {
  const text = tree.read(houseFileBase(path), 'utf8');
  return text === null ? undefined : inLf(text);
}

/** `text` is now what the house last wrote into `path`, and nothing of the house's is waiting on it. */
export function recordHouseFile(tree: Tree, path: string, text: string): void {
  const base = inLf(text);
  if (recordedHouseFile(tree, path) !== base) tree.write(houseFileBase(path), base);
  clearPending(tree, path);
}

function clearPending(tree: Tree, path: string): void {
  if (tree.exists(houseFilePending(path))) tree.delete(houseFilePending(path));
}

/** The shared files that are behind the house: a change of its is waiting, and the file and its base are still there. */
export function behindHouseFiles(tree: Tree): string[] {
  const behind: string[] = [];
  const walk = (dir: string): void => {
    for (const child of tree.children(dir)) {
      const at = `${dir}/${child}`;
      if (!tree.isFile(at)) walk(at);
      else if (at.endsWith('.pending')) {
        const path = at.slice(HOUSE_FILES_DIR.length + 1, -'.pending'.length);
        if (tree.exists(path) && tree.exists(houseFileBase(path))) behind.push(path);
      }
    }
  };
  if (tree.exists(HOUSE_FILES_DIR)) walk(HOUSE_FILES_DIR);
  return behind.sort();
}

export type HouseFileSync = RegionSync | 'merged' | 'conflict';

const TAG = 'house-files';

/** Bring the shared file `path` up to `rendered` — the file as the house would write it today, regions included. */
export async function syncHouseFile(tree: Tree, path: string, rendered: string): Promise<HouseFileSync> {
  const outcome = syncHouseRegions(tree, path, rendered);
  if (outcome === 'damaged') {
    reportToUpgrade(TAG, DAMAGED_REGION(path, regionNames(rendered), houseFileBase(path)));
    return outcome;
  }
  if (outcome !== 'unowned') {
    recordHouseFile(tree, path, rendered);
    return outcome;
  }
  const base = recordedHouseFile(tree, path);
  if (base === undefined) {
    clearPending(tree, path);
    return outcome;
  }
  return mergeHouseFile(tree, path, base, inLf(rendered));
}

async function mergeHouseFile(tree: Tree, path: string, base: string, rendered: string): Promise<HouseFileSync> {
  const disk = tree.read(path, 'utf8') ?? '';
  const theirs = toLines(disk);
  const names = regionNames(rendered);
  const known = names.filter((name) => findRegion(base, name) !== null);
  if (known.length === 0) {
    return refused(tree, path, base, `${houseFileBase(path)} has lost its region markers, so what the house changed cannot be told; restore it from git`);
  }
  const house = known.reduce((text, name) => replaceRegion(text, name, regionText(rendered, name)!)!, base);

  // What earlier runs left on disk may have been through the workspace's prettier, so the two house texts are compared
  // as written and as formatted, and the pair whose base is nearer the file is the one merged.
  const pairs = [{ base, ours: house }];
  const format = await workspaceFormatter(tree, path);
  if (format) {
    try {
      pairs.push({ base: await format(base), ours: await format(house) });
    } catch {
      // A text this prettier cannot parse: the pair as written still stands.
    }
  }
  const distance = (text: string) => {
    const lines = toLines(withoutMarkers(text, names));
    return lines.length + theirs.length - 2 * commonLines(lines, theirs);
  };
  const best = pairs.reduce((a, b) => (distance(b.base) < distance(a.base) ? b : a));

  // A region the file still holds as one block is simply swapped, whatever the project wrote against its edges (an
  // export appended right after it); only a region it edited inside needs the three-way merge.
  const spliced = spliceRegions(best.base, best.ours, theirs, known);
  const merged = spliced
    ? { lines: spliced, conflicts: [] }
    : merge3(toLines(withoutMarkers(best.base, names)), toLines(withoutMarkers(best.ours, names)), theirs);
  if (merged.conflicts.length) return refused(tree, path, house, describe(merged.conflicts));
  const twice = newDuplicateExports(path, merged.lines, theirs);
  if (twice.length) return refused(tree, path, house, `merged, it would export ${quoted(twice)} twice (yours and the house's)`);
  const missing = undeclaredSeeds(path, merged.lines, theirs, rendered);
  if (missing.length) {
    return refused(
      tree,
      path,
      house,
      `merged, it would use ${quoted(missing)}, which the house only seeds outside its region and your file does not ` +
        'declare (declare your own, and it merges)',
    );
  }

  const lines = withMarkers(merged.lines, best.ours, names);
  // A region that ends in a blank line does not give the file one it did not have.
  while (theirs[theirs.length - 1] !== '' && lines[lines.length - 1] === '') lines.pop();
  const joined = lines.join('\n');
  const next = inLineEndingsOf(disk, endsWithNewline(disk) ? `${joined}\n` : joined);
  // With its markers back the file is rewritten by region from now on, and that records the render whole.
  const restored = names.every((name) => markerLine(next, name, 'start'));
  recordHouseFile(tree, path, restored ? rendered : house);
  if (next === disk) return 'current';
  tree.write(path, next);
  // With the markers set aside, a file that reads as before had nothing of the house's to take: say only that.
  const onlyMarkers = withoutMarkers(next, names) === withoutMarkers(disk, names);
  const what = onlyMarkers
    ? `${restored ? 'its' : 'some of its'} region markers are back; nothing else changed.`
    : 'it had no house region, so the house\'s changes were merged into your file — review the diff.';
  const after = restored
    ? `${onlyMarkers ? '' : 'The house\'s part is whole, so its region markers are back: '}From now on only what is between them is rewritten.`
    : 'Its region markers stay out (the house\'s part is no longer one whole block — you changed lines inside it), ' +
      'so every later upgrade merges again. To return to plain region rewrites, put ' +
      `${names.map((n) => `\`@bespunky/${n}:start\`/\`:end\``).join(', ')} comment lines around the house's part ` +
      'yourself, or take its lines as the house writes them.';
  reportToUpgrade(TAG, `${path}: ${what} ${after}`);
  return 'merged';
}

const quoted = (names: readonly string[]): string => names.map((n) => `\`${n}\``).join(', ');

/** Leave `path` alone and keep `house` beside its base. Loud when that version is new; afterwards HOUSE.md says it. */
function refused(tree: Tree, path: string, house: string, why: string): HouseFileSync {
  const pending = houseFilePending(path);
  if (inLf(tree.read(pending, 'utf8') ?? '') === house) {
    logger.info(`[${TAG}] ${path}: still behind the house (listed in HOUSE.md).`);
    return 'conflict';
  }
  tree.write(pending, house);
  reportToUpgrade(
    TAG,
    `${path}: NOT updated and left exactly as it is — ${why}. To catch up, apply what \`git diff --no-index ` +
      `${houseFileBase(path)} ${pending}\` shows (a change made the same way merges cleanly next time), or delete the ` +
      `file and re-run the upgrade to take the house's whole. To keep yours and hear no more, delete ${houseFileBase(path)}. ` +
      'Said once per new house version; HOUSE.md lists it until then.',
  );
  return 'conflict';
}

const SHOWN = 3;
const QUOTED_LINES = 8;

/** The conflicting places in plain words, on one line: each side's lines whole (` ⏎ ` between them), so the report
 * itself says what the house now writes there — nothing else on disk holds it. */
function describe(conflicts: readonly Conflict[]): string {
  const quote = (lines: readonly string[]): string => {
    const shown = lines.map((line) => line.trim()).filter(Boolean);
    if (shown.length === 0) return 'nothing';
    const cut = shown.length > QUOTED_LINES ? ` ⏎ … (${shown.length - QUOTED_LINES} more lines)` : '';
    return `"${shown.slice(0, QUOTED_LINES).join(' ⏎ ')}"${cut}`;
  };
  const places = conflicts
    .slice(0, SHOWN)
    .map((c, i) => `(${i + 1}) at your line ${c.theirsFrom}: you have ${quote(c.theirs)}; the house now writes ${quote(c.ours)}`);
  const more = conflicts.length > SHOWN ? `, and ${conflicts.length - SHOWN} more` : '';
  return `you and the house changed the same lines in ${conflicts.length} place(s): ${places.join('; ')}${more}`;
}

/** The lines of `text`. A final newline ends the last line rather than opening an empty one, so a file that lacks it
 * differs from the house's text by that convention only, never by a change at its end the merge would trip over. */
const toLines = (text: string): string[] => {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  return lines.length > 1 && lines[lines.length - 1] === '' ? lines.slice(0, -1) : lines;
};

const endsWithNewline = (text: string): boolean => text.endsWith('\n');

/** `text` without the marker lines of `names`. */
function withoutMarkers(text: string, names: readonly string[]): string {
  const lines = toLines(text);
  return lines.filter((line) => !names.some((name) => markerLine(line, name, 'start') || markerLine(line, name, 'end'))).join('\n');
}

/** The lines between `name`'s markers in `text`, and where they sit — or null. */
function regionBody(text: string, name: string): { from: number; to: number; lines: string[] } | null {
  const lines = toLines(text);
  const start = lines.findIndex((line) => markerLine(line, name, 'start'));
  const end = lines.findIndex((line, i) => i > start && markerLine(line, name, 'end'));
  return start < 0 || end < 0 ? null : { from: start, to: end, lines: lines.slice(start + 1, end) };
}

/** Every index `block` starts at in `lines`. */
const occurrences = (lines: readonly string[], block: readonly string[]): number[] =>
  lines.flatMap((_, i) => (block.every((line, j) => lines[i + j] === line) ? [i] : []));

/**
 * `theirs` with each region the house changed swapped for its new body — or null where one of them is not there as one
 * block exactly once.
 */
function spliceRegions(base: string, ours: string, theirs: readonly string[], names: readonly string[]): string[] | null {
  let lines = [...theirs];
  for (const name of names) {
    const was = regionBody(base, name)!.lines;
    const now = regionBody(ours, name)!.lines;
    if (was.length === now.length && was.every((line, i) => line === now[i])) continue;
    const at = was.length ? occurrences(lines, was) : [];
    if (at.length !== 1) return null;
    lines = [...lines.slice(0, at[0]), ...now, ...lines.slice(at[0] + was.length)];
  }
  return lines;
}

/**
 * `merged` with each region's marker lines put back where the house's part sits unambiguously: every line between
 * `ours`'s markers, unchanged, as one block found exactly once. Anything else is left unmarked.
 */
function withMarkers(merged: readonly string[], ours: string, names: readonly string[]): string[] {
  const house = toLines(ours);
  let lines = [...merged];
  for (const name of names) {
    const region = regionBody(ours, name);
    if (!region || region.lines.length === 0) continue;
    const at = occurrences(lines, region.lines);
    if (at.length !== 1) continue;
    lines = [...lines.slice(0, at[0]), house[region.from], ...region.lines, house[region.to], ...lines.slice(at[0] + region.lines.length)];
  }
  return lines;
}

/** Names a merged module exports more than once that the project's file did not — a clean text merge that won't compile. */
function newDuplicateExports(path: string, merged: readonly string[], theirs: readonly string[]): string[] {
  if (!/\.[cm]?tsx?$/.test(path)) return [];
  const duplicates = (lines: readonly string[]): string[] => {
    const code = lines.join('\n').replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ');
    const listed = [...code.matchAll(/^export\s*(?:type\s*)?\{([^}]*)\}/gm)].flatMap((m) =>
      m[1]
        .split(',')
        .map((entry) => entry.trim().replace(/^type\s+/, '').split(/\s+as\s+/).pop()!.trim())
        .filter(Boolean),
    );
    const declared = [
      ...code.matchAll(
        // Not functions, interfaces, enums or namespaces: overloads and declaration merging repeat those legally.
        /^export\s+(?:declare\s+)?(?:abstract\s+)?(?:const|let|var|class|type)\s+([A-Za-z_$][\w$]*)/gm,
      ),
    ].map((m) => m[1]);
    const names = [...listed, ...declared];
    return [...new Set(names.filter((name, i) => names.indexOf(name) !== i))];
  };
  const before = duplicates(theirs);
  return duplicates(merged).filter((name) => !before.includes(name));
}

/** Names `rendered` declares outside its regions that the merged module uses, never declares, and theirs never used. */
function undeclaredSeeds(path: string, merged: readonly string[], theirs: readonly string[], rendered: string): string[] {
  if (!/\.[cm]?tsx?$/.test(path)) return [];
  const code = (text: string): string => text.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ');
  const outside = regionNames(rendered).reduce((text, name) => replaceRegion(text, name, '')!, rendered);
  const seeds = [...code(outside).matchAll(/^(?:export\s+)?(?:async\s+)?(?:function|const|let|var|class)\s+([A-Za-z_$][\w$]*)/gm)].map((m) => m[1]);
  const [after, before] = [code(merged.join('\n')), code(theirs.join('\n'))];
  return seeds.filter((name) => {
    const word = `(?<![\\w$.])${name.replace(/\$/g, '\\$')}(?![\\w$])`;
    const declares = new RegExp(`(?:function|const|let|var|class)\\s+${word}|import\\b[^;]*?${word}`);
    return new RegExp(word).test(after) && !new RegExp(word).test(before) && !declares.test(after);
  });
}

/** The prettier the WORKSPACE resolves, under the file's own config — or null where there is none. */
async function workspaceFormatter(tree: Tree, path: string): Promise<((text: string) => Promise<string>) | null> {
  interface Prettier {
    format(source: string, options: Record<string, unknown>): string | Promise<string>;
    resolveConfig(path: string): Record<string, unknown> | null | Promise<Record<string, unknown> | null>;
  }
  let prettier: Prettier;
  try {
    prettier = createRequire(join(tree.root, 'package.json'))('prettier') as Prettier;
  } catch {
    return null;
  }
  const filepath = join(tree.root, path);
  let config: Record<string, unknown> = {};
  try {
    config = (await prettier.resolveConfig(filepath)) ?? {};
  } catch {
    // An unreadable config: prettier's defaults are the next best guess at what is on disk.
  }
  return async (text) => prettier.format(text, { ...config, filepath });
}
