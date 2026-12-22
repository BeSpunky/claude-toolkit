// A THREE-WAY LINE MERGE, the text half of what ./house-targets does for targets: base (what the house last wrote),
// ours (what it writes today), theirs (the file on disk). Pure — no Tree, no files. Owned rather than a dependency: the
// shared files are a few hundred lines, and a consumer's toolkit install stays free of one more pinned package.
// It never produces conflict markers: a conflict is returned as data, and the caller decides what to say.

/** `base[from, to)` replaced by `lines`. An insertion has `from === to`. */
interface Change {
  readonly from: number;
  readonly to: number;
  readonly lines: readonly string[];
}

/** One place both sides changed differently. `theirsFrom` is the 1-based line of the project's file it starts at. */
export interface Conflict {
  readonly theirsFrom: number;
  readonly theirs: readonly string[];
  readonly ours: readonly string[];
}

export interface Merge {
  /** The merged lines — meaningful only when `conflicts` is empty. */
  readonly lines: string[];
  readonly conflicts: Conflict[];
}

/** How many lines of `a` and `b` a longest common subsequence keeps — and the table it was read from. */
function commonTable(a: readonly string[], b: readonly string[]): Int32Array[] {
  const table = Array.from({ length: a.length + 1 }, () => new Int32Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      table[i][j] = a[i] === b[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }
  return table;
}

export function commonLines(a: readonly string[], b: readonly string[]): number {
  return commonTable(a, b)[0][0];
}

/** The changes that turn `base` into `other`, in order, each as large as it can be. */
function changes(base: readonly string[], other: readonly string[]): Change[] {
  const table = commonTable(base, other);
  const out: Change[] = [];
  let i = 0;
  let j = 0;
  let open: { from: number; start: number } | null = null;
  const close = () => {
    if (open) out.push({ from: open.from, to: i, lines: other.slice(open.start, j) });
    open = null;
  };
  while (i < base.length || j < other.length) {
    if (i < base.length && j < other.length && base[i] === other[j]) {
      close();
      i++;
      j++;
      continue;
    }
    open ??= { from: i, start: j };
    if (j >= other.length || (i < base.length && table[i + 1][j] >= table[i][j + 1])) i++;
    else j++;
  }
  close();
  return out;
}

/** `base[from, to)` with `list` (all inside it) applied. */
function apply(base: readonly string[], from: number, to: number, list: readonly Change[]): string[] {
  const out: string[] = [];
  let at = from;
  for (const change of list) {
    out.push(...base.slice(at, change.from), ...change.lines);
    at = change.to;
  }
  return [...out, ...base.slice(at, to)];
}

const same = (a: readonly string[], b: readonly string[]): boolean => a.length === b.length && a.every((line, i) => line === b[i]);

/** Merge as git does: changes that overlap OR touch in the base are one place, which both sides must agree on. */
export function merge3(base: readonly string[], ours: readonly string[], theirs: readonly string[]): Merge {
  const tagged = [
    ...changes(base, ours).map((change) => ({ side: 'ours' as const, change })),
    ...changes(base, theirs).map((change) => ({ side: 'theirs' as const, change })),
  ].sort((a, b) => a.change.from - b.change.from || a.change.to - b.change.to);

  const lines: string[] = [];
  const conflicts: Conflict[] = [];
  let at = 0;
  let theirsShift = 0; // how far the project's line numbers have drifted from the base's
  for (let i = 0; i < tagged.length; ) {
    const from = tagged[i].change.from;
    let to = tagged[i].change.to;
    let next = i + 1;
    while (next < tagged.length && tagged[next].change.from <= to) to = Math.max(to, tagged[next++].change.to);
    const group = tagged.slice(i, next);
    const side = (name: 'ours' | 'theirs') => group.filter((t) => t.side === name).map((t) => t.change);
    const mine = side('theirs');
    const house = side('ours');
    const theirsText = apply(base, from, to, mine);
    const oursText = apply(base, from, to, house);
    lines.push(...base.slice(at, from));
    if (house.length === 0) lines.push(...theirsText);
    else if (mine.length === 0 || same(oursText, theirsText)) lines.push(...oursText);
    else conflicts.push({ theirsFrom: from + theirsShift + 1, theirs: theirsText, ours: oursText });
    theirsShift += theirsText.length - (to - from);
    at = to;
    i = next;
  }
  lines.push(...base.slice(at));
  return { lines, conflicts };
}
