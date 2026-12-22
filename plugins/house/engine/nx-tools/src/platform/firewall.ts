// THE PLATFORM FIREWALL — the platform constraints of the root flat ESLint config.
//
// FAIL CLOSED. Each platform may depend only on its own and on shared projects (`onlyDependOnLibsWithTags`), and
// may import no package bound to another platform (`bannedExternalImports`, ./externals):
//
//   platform:web     → web | shared       bans the server-only packages
//   platform:server  → server | shared    bans the web-only packages
//   platform:shared  → shared             bans both
//
// ONE RULE INSTANCE. The constraints join the workspace's own `@nx/enforce-module-boundaries`. A second instance of
// the rule (0.50.0's first design) re-ran every generic check it makes — relative or absolute project imports,
// circular dependencies, lazy-load imports — so each violation was reported twice, and the workspace's exemptions
// (`allow`, `ignoredCircularDependencies`, …) never reached it. Two things are written instead:
//   - the workspace's own options are HOISTED into `moduleBoundaryOptions`, and every block that configures the rule
//     builds its entry with `moduleBoundaries(<platform constraints>)`. ESLint replaces a rule's options wholesale per
//     config block, so this is how a block scoped by file (./scopes) changes ONLY the platform part: the SSR server
//     half of a web app gets the web constraint relaxed, tests and tool configs get none — while the workspace's own
//     options reach every block from one place;
//   - Nx's stock catch-all `{ sourceTag: '*', onlyDependOnLibsWithTags: ['*'] }` is REMOVED from those options. It
//     forbids nothing; its only effect is that every project matches some constraint, which exempts an UNTAGGED
//     project from Nx's "A project without tags matching at least one constraint cannot depend on any libraries" —
//     the hole a fail-closed firewall exists to close. The test and tool-config blocks restate it, so nothing that
//     never ships is newly judged.
//
// THE LIMIT, stated rather than papered over: Nx selects a constraint by the tags a project HAS, never by one it
// lacks. So a project with no platform tag but another tag one of the workspace's own constraints matches (say
// `scope:billing`) is not caught by that message. Its importers still are — a tagged project may depend only on
// platform-tagged ones — and the classifier reports it. A catch-all the workspace wrote with more than the stock
// content is kept, and reported, for the same reason.
//
// Every project in a web app's graph is then itself web or shared and is checked for its own imports, which is why
// `checkNestedExternalImports` (a whole-graph walk on every lint) is not set.
//
// THE LINT MESSAGE CANNOT BE CUSTOMISED (`depConstraints` carry no message — @nx/eslint-plugin 23), so what to do
// about it is written where the developer — or Claude — looks next: a comment above `platformConstraints`, naming
// the one command that fixes the common case (`platform`, which infers and sets a project's tag).
//
// Three writers, one model: `insertPlatformFirewall` (a workspace gaining the firewall — `ensurePlatformFirewall`),
// `upgradePlatformFirewall` (a workspace carrying the 0.49 shape — two ban-only constraints inside the project's own
// `depConstraints` — migration 0.50.0) and `addFirewallBans` (an existing firewall gaining bans — a migration, with
// its own frozen list, or `ensurePlatformFirewall` meeting a stack for the first time). All splice text located through the TypeScript AST, so the surrounding file keeps its
// formatting. `readDeclaredBans` is the reader: what the config bans, for the classifier.
import { applyChangesToString, ChangeType, type StringChange } from '@nx/devkit';
import {
  loadTypeScript,
  type ClassicTypeScript,
  type TsArrayLiteralExpression,
  type TsExportAssignment,
  type TsNode,
  type TsObjectLiteralExpression,
  type TsPropertyAssignment,
  type TsSourceFile,
  type TsVariableStatement,
} from '../generators/_utils/typescript-api';
import { type Platform, PLATFORMS, PLATFORM_MEANING, platformTag, reachable } from './platform';
import { type DeclaredBans, type PlatformExternals, matchesExternal } from './externals';
import { LINTED_FILES, SSR_SERVER_FILES, TEST_FILES, TOOL_CONFIG_FILES } from './scopes';

/** The marker the guidance comment opens with. */
const MARKER = 'THE PLATFORM FIREWALL';
/** The constant the constraints live in — the one list a project edits, and what the readers locate. */
export const CONSTRAINTS = 'platformConstraints';
/** The constant the workspace's own options for the rule are hoisted into — where an exemption goes. */
export const OPTIONS = 'moduleBoundaryOptions';
/** The function every block builds the rule's entry with: the workspace's options plus that block's platform part. */
export const ENTRY = 'moduleBoundaries';
/** The root flat ESLint config the firewall lives in. */
export const FIREWALL_CONFIG = 'eslint.config.mjs';
/** The constant a project declares its never-ships policy in — what the classifier (./classify) reads too. */
export const NEVER_SHIPS = 'NEVER_SHIPS';
/** The rule entry the never-ships blocks use: the workspace's options, with that policy applied. */
export const NEVER_SHIPS_ENTRY = 'neverShipsBoundaries';
/** The ONE rule the firewall's constraints join. */
export const RULE = '@nx/enforce-module-boundaries';
const PLUGIN = '@nx/eslint-plugin';
/** Nx's stock catch-all constraint, as text — and its reading. */
const ANY_PROJECT = `{ sourceTag: '*', onlyDependOnLibsWithTags: ['*'] }`;

/**
 * The comment the old generator wrote above its two constraints — every shape it ever shipped, superseded by
 * `guidance`. ≤0.35 named Angular (1ac9b19, from 0d09453); 0.36+ the client framework (c69fbac).
 */
const LEGACY_COMMENTS: readonly (readonly string[])[] = [
  [
    '// by platform: the server-only Firebase Admin/Functions SDKs belong to Cloud',
    '// Functions alone — they must never reach browser/SSR code (they pull in',
    '// Node-native modules and admin credentials). Symmetrically, the browser Firebase',
    '// SDK and the client framework have no place in the functions runtime.',
  ],
  [
    '// by platform: the server-only Firebase Admin/Functions SDKs belong to Cloud',
    '// Functions alone — they must never reach browser/SSR Angular code (they pull in',
    '// Node-native modules and admin credentials). Symmetrically, the browser Firebase',
    '// SDK and Angular have no place in the functions runtime.',
  ],
];

/** What the 0.49 firewall banned, per constraint — how the upgrade tells a project's own edits from the house's list. */
const LEGACY_BANS: Readonly<Record<'web' | 'server', readonly string[]>> = {
  web: ['firebase-admin', 'firebase-admin/*', 'firebase-functions', 'firebase-functions/*'],
  server: ['firebase', 'firebase/*', '@angular/*'],
};

/** What each platform's constraint bans: everything bound to a platform it is not. */
export function bannedFor(platform: Platform, externals: PlatformExternals): string[] {
  if (platform === 'web') return [...externals.server];
  if (platform === 'server') return [...externals.web];
  return [...new Set([...externals.web, ...externals.server, ...externals.unsided])];
}

/** The guidance written above the constraints. `nx` is how this repo runs Nx (`./nx`, `yarn nx`, …). */
export function guidance(nx: string): string[] {
  const width = Math.max(...PLATFORMS.map((platform) => platformTag(platform).length));
  return [
    `// ${MARKER} (house) — every code project carries exactly ONE platform tag:`,
    ...PLATFORMS.map((platform) => `//   ${platformTag(platform).padEnd(width)}  ${PLATFORM_MEANING[platform]}`),
    `// Enforced by \`${RULE}\`: these join the workspace's own (\`${OPTIONS}\`).`,
    `// What lint says:`,
    `//   'A project tagged with "platform:…" can only depend on libs tagged with …' — the project it imports has no`,
    `//     platform (or another one). Classify it — inferred from its imports, or stated:`,
    `//       ${nx} g @bespunky/nx-tools:platform <project> [--platform=web|server|shared]`,
    `//   'A project without tags matching at least one constraint cannot depend on any libraries' — THIS project has`,
    `//     no platform: the same command, for it. \`${nx} sync\` classifies every project whose evidence settles it.`,
    `//   '… is not allowed to import "<package>"' — that package belongs to another platform: move the code into a`,
    `//     project of that platform, or re-classify this one. Never widen these lists to make it pass.`,
    `// Not judged: tests and the tools' own configs (they never ship) and whatever \`${NEVER_SHIPS}.files\` adds, and in a`,
    `// platform:web project the server half of SSR (src/server.ts, src/server/**), which runs only in Node — the blocks`,
    `// at the end of this config. \`${NEVER_SHIPS}\`, above them, says what those files may additionally use.`,
  ];
}

const quoted = (values: readonly string[]): string => values.map((value) => `'${value}'`).join(', ');

const constraintLines = (platform: Platform, banned: readonly string[]): string[] => [
  `{`,
  `  sourceTag: '${platformTag(platform)}',`,
  `  onlyDependOnLibsWithTags: [${quoted(reachable(platform).map(platformTag))}],`,
  `  bannedExternalImports: [`,
  ...banned.map((pkg) => `    '${pkg}',`),
  `  ],`,
  `}`,
];

/** `const platformConstraints = […];` with the guidance above it — top-level statement lines. */
function constraintsDeclaration(bans: Readonly<Record<Platform, readonly string[]>>, nx: string): string[] {
  return [
    ...guidance(nx),
    `const ${CONSTRAINTS} = [`,
    ...PLATFORMS.flatMap((platform) => constraintLines(platform, bans[platform]).map((line, i, all) => `  ${line}${i === all.length - 1 ? ',' : ''}`)),
    `];`,
  ];
}

/** The workspace's own options, hoisted, and the one function every block builds the rule's entry with. */
function optionsDeclaration(options: string, severity: string): string[] {
  return [
    `// ${RULE} — ONE rule instance, and these are this workspace's own options for it: an`,
    `// exemption (\`allow\`, \`ignoredCircularDependencies\`, …) or a constraint of its own goes HERE. Every`,
    `// block that configures the rule builds its entry with \`${ENTRY}(…)\`, which adds the platform`,
    `// constraints for that block's files — so these options hold in all of them.`,
    `const ${OPTIONS} = ${options};`,
    `const ${ENTRY} = (platform) => [${severity}, { ...${OPTIONS}, depConstraints: [...(${OPTIONS}.depConstraints ?? []), ...platform] }];`,
    '',
    ...neverShipsDeclaration(severity),
  ];
}

/**
 * The never-ships policy and the rule entry built from it — declared right after `${ENTRY}`. A file that never ships
 * (tests, tool configs, what \`files\` adds) is held to the workspace's OWN constraints like any other: Nx applies every
 * constraint whose source tag matches, so a spec in a \`type:feature\` project could not import a \`type:tooling\` test
 * harness, and the relative-import check stayed on where Vite ignores tsconfig paths. So the entry the never-ships blocks
 * use WIDENS the own constraints, for those files only: \`mayUse\` is added to every \`onlyDependOnLibsWithTags\` (a
 * constraint that names no such list — \`notDependOnLibsWithTags\`, a ban on an external package — is a prohibition, and
 * stays as written; so does an EMPTY list, which Nx reads as "only untagged projects" — appending to it would make it
 * stricter, not wider, and Nx cannot say "untagged or these"), and \`allow\` is appended to the workspace's. The stock catch-all is added so a project with no tag
 * still matches a constraint (the platform firewall's constraints are not in this entry at all).
 */
export function neverShipsDeclaration(severity: string): string[] {
  return [
    `// ${NEVER_SHIPS} — this project's policy for the files that never ship: tests, tool configs, and what it adds.`,
    `//   files:  more globs held as never-ships — dev scripts, test-harness folders ('**/testing/**', 'apps/x/preview/**').`,
    `//   mayUse: tags those files may depend on IN ADDITION to what their own project's constraint allows`,
    `//           (a spec in a type:feature project importing a type:tooling harness: ['type:tooling']).`,
    `//   allow:  import paths (Nx \`allow\` patterns) exempt from the module-boundary checks IN THOSE FILES ONLY — the`,
    `//           relative import a vitest config needs to reach a harness, since Vite ignores tsconfig paths.`,
    `// Shipping code is never loosened by it: that is what \`${OPTIONS}\` is for, and it is a decision of its own.`,
    `// Nor does it widen Nx's \`allowedExternalImports\`: a constraint that lists the only packages allowed still holds here.`,
    `const ${NEVER_SHIPS} = { files: [], mayUse: [], allow: [] };`,
    `const ${NEVER_SHIPS_ENTRY} = [`,
    `  ${severity},`,
    `  {`,
    `    ...${OPTIONS},`,
    `    allow: [...(${OPTIONS}.allow ?? []), ...${NEVER_SHIPS}.allow],`,
    `    depConstraints: [`,
    `      ...(${OPTIONS}.depConstraints ?? []).map((c) =>`,
    `        c.onlyDependOnLibsWithTags?.length ? { ...c, onlyDependOnLibsWithTags: [...c.onlyDependOnLibsWithTags, ...${NEVER_SHIPS}.mayUse] } : c,`,
    `      ),`,
    `      ${ANY_PROJECT},`,
    `    ],`,
    `  },`,
    `];`,
  ];
}

/** The rule's entry for the files that ship — what replaces the workspace's own entry. */
const SHIPPING_ENTRY = `${ENTRY}(${CONSTRAINTS})`;

/**
 * The block that holds every linted file to the firewall — the FIRST element of the exported array, so any block of
 * the workspace's own after it (its entry for the rule, an override for one folder) still decides for its files. It
 * is what makes the firewall cover every extension Nx lints (`.mts`, `.cjs`, …) even where the workspace's own block
 * lists fewer. `plugin` (the plugin's local name) when the config registers the rule's plugin nowhere it can see.
 */
function coverageBlock(plugin?: string): string[] {
  return [
    `// ${MARKER} (house) — \`${CONSTRAINTS}\` on every linted file; a block below may still narrow it.`,
    `{`,
    `  files: [${quoted(LINTED_FILES)}],`,
    ...(plugin ? [`  plugins: { '@nx': ${plugin} },`] : []),
    `  rules: { '${RULE}': ${SHIPPING_ENTRY} },`,
    `}`,
  ];
}

/** The file-scoped blocks — the LAST elements of the exported array, comma-separated, no trailing comma. */
function scopedBlocks(): string[] {
  const relaxedWeb = `${CONSTRAINTS}.map((c) => (c.sourceTag === '${platformTag('web')}' ? { sourceTag: c.sourceTag } : c))`;
  return [
    `// ${MARKER} (house) — the same rule, scoped by file (\`${ENTRY}\` keeps the own options).`,
    `// The server half of an SSR web app runs only in Node: there, platform:web may reach server code too.`,
    `{`,
    `  files: [${quoted(SSR_SERVER_FILES)}],`,
    `  rules: { '${RULE}': ${ENTRY}(${relaxedWeb}) },`,
    `},`,
    `// Tests and the tools' own configs never ship (nor does what \`${NEVER_SHIPS}.files\` adds): the firewall does not judge`,
    `// them, and \`${NEVER_SHIPS}\` says what else they may use.`,
    `{`,
    `  files: [${quoted(TEST_FILES)}, ...${NEVER_SHIPS}.files],`,
    `  rules: { '${RULE}': ${NEVER_SHIPS_ENTRY} },`,
    `},`,
    `{`,
    `  files: [${quoted(TOOL_CONFIG_FILES.files)}],`,
    `  ignores: [${quoted(TOOL_CONFIG_FILES.ignores)}],`,
    `  rules: { '${RULE}': ${NEVER_SHIPS_ENTRY} },`,
    `}`,
  ];
}

/** The whole firewall as text a human can paste — for the report when the config cannot be edited automatically. */
export function firewallSnippet(externals: PlatformExternals, nx: string): string {
  return [
    `import nx from '${PLUGIN}';`,
    '',
    ...constraintsDeclaration(tableBans(externals), nx),
    '',
    ...optionsDeclaration(`{ /* your options for ${RULE}, without ${ANY_PROJECT} */ }`, `'error'`),
    '',
    'export default [',
    ...coverageBlock().map((line, i, all) => `  ${line}${i === all.length - 1 ? ',' : ''}`),
    '  // … your config — where it configures the rule, the entry becomes:',
    `  //   rules: { '${RULE}': ${SHIPPING_ENTRY} },`,
    ...scopedBlocks().map((line) => `  ${line}`),
    '];',
  ].join('\n');
}

const tableBans = (externals: PlatformExternals): Record<Platform, string[]> => ({
  web: bannedFor('web', externals),
  server: bannedFor('server', externals),
  shared: bannedFor('shared', externals),
});

/**
 * THE DECLINE MARKER — the comment a root ESLint config carries when the house did not write the firewall, so that it
 * says so once instead of on every upgrade. In the project's own file, in plain sight (HOUSE.md repeats it); deleting
 * the line is how a project asks for another try.
 */
const DECLINED = '@bespunky/platform-firewall: not installed';
const RETRY = 'Delete this line to have the next upgrade try again.';
const declineLines = () => new RegExp(`^[^\\S\\r\\n]*(?://|#)[^\\S\\r\\n]*${DECLINED}\\b([^\\r\\n]*)(?:\\r?\\n)?`, 'gm');

/** The reason the decline marker in `source` gives, or null when it carries none. */
export function readDecline(source: string): string | null {
  const rest = declineLines().exec(source)?.[1];
  if (rest === undefined) return null;
  return rest.replace(RETRY, '').replace(/^\s*—\s*/, '').replace(/[.\s]+$/, '') || 'no reason given';
}

export const removeDecline = (source: string): string => source.replace(declineLines(), '');

/** `source` with the marker on top, or null when `file`'s format cannot be trusted to hold a comment (JSON, `.eslintrc`). */
export function markDecline(source: string, file: string, reason: string): string | null {
  const comment = /\.[cm]?[jt]s$/.test(file) ? '//' : /\.ya?ml$/.test(file) ? '#' : null;
  if (!comment) return null;
  const shebang = /^#![^\n]*\n/.exec(source)?.[0] ?? '';
  return `${shebang}${comment} ${DECLINED} — ${reason}. ${RETRY}\n${source.slice(shebang.length)}`;
}

/** Is the 0.50 firewall already in this config? (The decline marker's own words are not it.) */
export const hasPlatformFirewall = (source: string): boolean => new RegExp(`\\b${CONSTRAINTS}\\b`).test(removeDecline(source));

/** What a writer did to the config — or why it would not touch it (the caller then prints `firewallSnippet`). */
export type FirewallEdit =
  | {
      source: string;
      /** What changed, one line each — for the log. Empty: the config already carries the firewall. */
      changes: string[];
      /** What the project had declared that the house carried, removed or could not carry — for the report. */
      notes: string[];
    }
  | { refused: string };

/**
 * Insert the whole firewall into a config that declares none. Unchanged (no `changes`) when the firewall — or the
 * 0.49 shape, which is the migration's to upgrade — is already there; `refused` when the config cannot be edited
 * safely (no exported array it can find — `exportedArray` —, the rule configured in more than one place or by an
 * expression, options that read a name declared where the firewall must already be in force — `declarationsAnchor` —,
 * no usable TypeScript) — the reason says which.
 */
export function insertPlatformFirewall(source: string, sourcePath: string, externals: PlatformExternals, nx: string): FirewallEdit {
  if (hasPlatformFirewall(source) || legacyConstraints(source, sourcePath)?.length) return { source, changes: [], notes: [] };
  return spliceFirewall(source, sourcePath, tableBans(externals), nx, []);
}

/**
 * Bring a 0.49 firewall (two ban-only constraints, web and server, inside the project's own `depConstraints`) to the
 * 0.50 shape: those constraints and the old comment are REMOVED, and the firewall is written into the same rule. The
 * project's own edits to the old ban lists are carried: what it added stays banned, what it removed stays allowed
 * (both reported); any other key it gave those constraints is reported, not guessed at. `null` when the config
 * carries no 0.49 platform constraint (nothing to upgrade).
 */
export function upgradePlatformFirewall(source: string, sourcePath: string, externals: PlatformExternals, nx: string): FirewallEdit | null {
  if (hasPlatformFirewall(source)) return null;
  const legacy = legacyConstraints(source, sourcePath);
  if (legacy === null) return { refused: 'no usable TypeScript to read it with' };
  if (!legacy.length) return null;

  const notes: string[] = [];
  const table = tableBans(externals);
  const bans: Record<Platform, string[]> = { ...table };
  for (const side of ['web', 'server'] as const) {
    const declared = legacy.find((c) => c.platform === side);
    if (!declared?.banned) continue;
    const added = declared.banned.filter((pkg) => !LEGACY_BANS[side].includes(pkg));
    const removed = LEGACY_BANS[side].filter((pkg) => !declared.banned!.includes(pkg));
    bans[side] = [...new Set([...table[side].filter((pkg) => !removed.includes(pkg)), ...added])];
    if (added.length) notes.push(`carried this project's own ${platformTag(side)} bans: ${added.join(', ')}`);
    if (removed.length) notes.push(`kept allowed what this project had removed from ${platformTag(side)}'s bans: ${removed.join(', ')} — say so in ${CONSTRAINTS} if that is still meant`);
  }
  bans.shared = [...new Set([...bans.web, ...bans.server])];
  for (const constraint of legacy) {
    if (constraint.otherKeys.length) {
      notes.push(
        `${platformTag(constraint.platform)} declared ${constraint.otherKeys.join(', ')} — not carried (the firewall's own model decides them); ` +
          `restate it in ${CONSTRAINTS} if it is still meant`,
      );
    }
  }

  const removals: StringChange[] = legacy.map((constraint) => ({ type: ChangeType.Delete, start: constraint.start, length: constraint.end - constraint.start }));
  const span = legacyCommentSpan(source);
  if (span) removals.push({ type: ChangeType.Delete, start: span.start, length: span.length });
  const edit = spliceFirewall(source, sourcePath, bans, nx, removals);
  if ('refused' in edit) return edit;
  return {
    source: edit.source,
    changes: [
      `replaced the two ban-only platform constraints in ${RULE} with the firewall, ${CONSTRAINTS}: each platform now depends only on its own and shared projects, platform:shared added`,
      ...edit.changes,
    ],
    notes: [...notes, ...edit.notes],
  };
}

/** The comment above `platformConstraints` recording the stacks whose web-only bans this firewall was given. */
const STACKS_RECORD = '// House: this firewall has been given the web-only bans of these stacks:';

/** The stacks `recordStacks` wrote into this config. */
export function recordedStacks(source: string): string[] {
  const line = source.split('\n').find((text) => text.trimStart().startsWith(STACKS_RECORD));
  return line ? line.trimStart().slice(STACKS_RECORD.length).split(',').map((id) => id.trim()).filter(Boolean) : [];
}

/** `source` with the record saying `stacks`: its line replaced, or a new one directly above `platformConstraints`. */
export function recordStacks(source: string, stacks: readonly string[]): string {
  const line = `${STACKS_RECORD} ${stacks.join(', ')}`;
  const lines = source.split('\n');
  const existing = lines.findIndex((text) => text.trimStart().startsWith(STACKS_RECORD));
  if (existing >= 0) lines[existing] = line;
  else lines.splice(lines.findIndex((text) => new RegExp(`^\\s*(export\\s+)?(const|let|var)\\s+${CONSTRAINTS}\\b`).test(text)), 0, line);
  return lines.join('\n');
}

/**
 * Add `additions` to the ban lists of an existing firewall, as text at the end of each list. Everything the project
 * did to a list stays: only what no entry already covers is added, so a project's own wider pattern (`pg*`) counts. The
 * values are the CALLER'S: a migration passes its own frozen copy, never the live table (./externals). A platform with
 * no constraint, or whose list is not an array literal, is left and named in `notes`; `refused` when
 * `platformConstraints` itself cannot be read.
 */
export function addFirewallBans(source: string, sourcePath: string, additions: Partial<Record<Platform, readonly string[]>>): FirewallEdit {
  const ts = loadTypeScript();
  if (!ts) return { refused: 'no usable TypeScript to read it with' };
  const sf = parse(ts, source, sourcePath);
  const array = constraintsArray(ts, sf);
  if (!array) return { refused: `\`${CONSTRAINTS}\` is not an array literal this can extend` };

  const edits: StringChange[] = [];
  const changes: string[] = [];
  const notes: string[] = [];
  for (const platform of PLATFORMS) {
    const wanted = additions[platform];
    if (!wanted) continue;
    const tag = platformTag(platform);
    const list = banList(ts, array, tag);
    if (typeof list === 'string') {
      notes.push(`${tag} ${list}, so these were not added: ${wanted.join(', ')}`);
      continue;
    }
    const have = list.elements.filter((e) => ts.isStringLiteral(e)).map((e) => (e as { text: string }).text);
    const missing = wanted.filter((pkg) => !have.some((pattern) => matchesExternal(pattern, pkg)));
    if (!missing.length) continue;
    edits.push(...appendToList(source, sf, list, missing));
    changes.push(`${tag} now bans ${missing.join(', ')}`);
  }
  return { source: edits.length ? applyChangesToString(source, edits) : source, changes, notes };
}

/** The `bannedExternalImports` array of the constraint for `tag`, or why there is none (as a sentence's predicate). */
function banList(ts: ClassicTypeScript, array: TsArrayLiteralExpression, tag: string): TsArrayLiteralExpression | string {
  for (const element of array.elements) {
    if (!ts.isObjectLiteralExpression(element)) continue;
    const properties = element.properties.filter((p) => ts.isPropertyAssignment(p)) as TsPropertyAssignment[];
    const source = properties.find((p) => keyOf(ts, p) === 'sourceTag')?.initializer;
    if (!source || !ts.isStringLiteral(source) || source.text !== tag) continue;
    const list = properties.find((p) => keyOf(ts, p) === 'bannedExternalImports')?.initializer;
    if (!list) return `has no \`bannedExternalImports\` in ${CONSTRAINTS}`;
    return ts.isArrayLiteralExpression(list) ? list : `has a \`bannedExternalImports\` that is not an array literal`;
  }
  return `has no constraint in ${CONSTRAINTS}`;
}

/** The text changes that put `items` at the end of `list`, in the list's own style: one per line, or inline. */
function appendToList(source: string, sf: TsSourceFile, list: TsArrayLiteralExpression, items: readonly string[]): StringChange[] {
  const insert = (index: number, text: string): StringChange => ({ type: ChangeType.Insert, index, text });
  const last = list.elements[list.elements.length - 1];
  if (!last) return [insert(list.getStart(sf) + 1, quoted(items))];

  const end = last.getEnd();
  const comma = /^\s*,/.exec(source.slice(end));
  const after = comma ? end + comma[0].length : end;
  if (!source.slice(list.getStart(sf), end).includes('\n')) {
    const text = quoted(items);
    return [insert(after, comma ? ` ${text},` : `, ${text}`)];
  }
  // One per line: below the last entry, past a comment that trails it, at its indentation.
  const lineStart = source.lastIndexOf('\n', last.getStart(sf)) + 1;
  const indent = /^[ \t]*/.exec(source.slice(lineStart))![0];
  const rest = /^[ \t]*(\/\/[^\n]*)?(?=\r?\n)/.exec(source.slice(after));
  const lines = items.map((item, i) => `\n${indent}'${item}'${comma || i < items.length - 1 ? ',' : ''}`).join('');
  const at = after + (rest ? rest[0].length : 0);
  return comma ? [insert(at, lines)] : [insert(end, ','), insert(at, lines)];
}

/**
 * What the project's firewall bans, per platform constraint — the 0.50 `platformConstraints`, else the 0.49
 * constraints — or null when the config has neither (or cannot be read).
 */
export function readDeclaredBans(source: string, sourcePath: string): DeclaredBans | null {
  const ts = loadTypeScript();
  if (!ts) return null;
  const array = constraintsArray(ts, parse(ts, source, sourcePath));
  const constraints = array ? readConstraints(ts, array) : legacyConstraints(source, sourcePath) ?? [];
  if (!constraints.length) return null;
  const banned = (platform: Platform) => constraints.find((c) => c.platform === platform)?.banned ?? [];
  return { web: banned('web'), server: banned('server'), shared: banned('shared') };
}

/** The `platformConstraints` array — the one list a project edits. */
function constraintsArray(ts: ClassicTypeScript, sf: TsSourceFile): TsArrayLiteralExpression | null {
  let array: TsArrayLiteralExpression | null = null;
  const visit = (node: TsNode): void => {
    if (array) return;
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.name.text === CONSTRAINTS && node.initializer && ts.isArrayLiteralExpression(node.initializer)) {
      array = node.initializer;
      return;
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return array;
}

interface DeclaredConstraint {
  platform: Platform;
  banned: string[] | null;
  /** Keys other than sourceTag / bannedExternalImports / onlyDependOnLibsWithTags. */
  otherKeys: string[];
  /** The element's removable span — its own line(s), its trailing comma. */
  start: number;
  end: number;
}

const keyOf = (ts: ClassicTypeScript, property: TsPropertyAssignment): string =>
  ts.isIdentifier(property.name) || ts.isStringLiteral(property.name) ? property.name.text : '';

function readConstraints(ts: ClassicTypeScript, array: TsArrayLiteralExpression, source = '', sf?: TsSourceFile): DeclaredConstraint[] {
  const found: DeclaredConstraint[] = [];
  for (const element of array.elements) {
    if (!ts.isObjectLiteralExpression(element)) continue;
    let platform: Platform | undefined;
    let banned: string[] | null = null;
    const otherKeys: string[] = [];
    for (const property of element.properties) {
      if (!ts.isPropertyAssignment(property)) continue;
      const key = keyOf(ts, property);
      if (key === 'sourceTag' && ts.isStringLiteral(property.initializer)) platform = PLATFORMS.find((p) => platformTag(p) === (property.initializer as { text: string }).text);
      else if (key === 'bannedExternalImports' && ts.isArrayLiteralExpression(property.initializer)) {
        banned = property.initializer.elements.filter((e) => ts.isStringLiteral(e)).map((e) => (e as { text: string }).text);
      } else if (key !== 'sourceTag' && key !== 'onlyDependOnLibsWithTags') otherKeys.push(key);
    }
    if (!platform) continue;
    const span = sf ? removableSpan(source, element.getStart(sf), element.getEnd()) : { start: 0, end: 0 };
    found.push({ platform, banned, otherKeys, ...span });
  }
  return found;
}

/** The 0.49 constraints: `platform:` constraints inside the project's own `depConstraints` array. */
function legacyConstraints(source: string, sourcePath: string): DeclaredConstraint[] | null {
  const ts = loadTypeScript();
  if (!ts) return null;
  const sf = parse(ts, source, sourcePath);
  const found: DeclaredConstraint[] = [];
  const visit = (node: TsNode): void => {
    if (ts.isPropertyAssignment(node) && keyOf(ts, node) === 'depConstraints' && ts.isArrayLiteralExpression(node.initializer)) {
      found.push(...readConstraints(ts, node.initializer, source, sf));
      return;
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return found;
}

/** The workspace's own entry for the rule: its severity's text and its options object, if it has one. */
interface RuleEntry {
  /** The entry's value — the span the firewall replaces with `moduleBoundaries(platformConstraints)`. */
  value: TsNode;
  severity: string;
  options: TsObjectLiteralExpression | null;
}

/** Every `'@nx/enforce-module-boundaries': …` in the config — or the reason one of them cannot be read. */
function ruleEntries(ts: ClassicTypeScript, sf: TsSourceFile, source: string): RuleEntry[] | { refused: string } {
  const entries: RuleEntry[] = [];
  let refused: string | undefined;
  const text = (node: TsNode) => source.slice(node.getStart(sf), node.getEnd());
  const visit = (node: TsNode): void => {
    if (ts.isPropertyAssignment(node) && keyOf(ts, node) === RULE) {
      const value = node.initializer;
      if (ts.isStringLiteral(value)) entries.push({ value, severity: text(value), options: null });
      else if (ts.isArrayLiteralExpression(value) && value.elements.length >= 1 && value.elements.length <= 2) {
        const options = value.elements[1];
        if (options && !ts.isObjectLiteralExpression(options)) refused = `its ${RULE} options are an expression (\`${text(options)}\`), not an object this can extend`;
        else entries.push({ value, severity: text(value.elements[0]), options: options && ts.isObjectLiteralExpression(options) ? options : null });
      } else refused = `its ${RULE} entry is \`${text(value)}\`, not a [severity, options] pair this can extend`;
      return;
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  if (refused) return { refused };
  if (entries.length > 1) return { refused: `it configures ${RULE} in ${entries.length} places — one entry is what the firewall joins` };
  return entries;
}

/** Is this constraint Nx's stock catch-all — `sourceTag: '*'`, `onlyDependOnLibsWithTags: ['*']`, nothing else? */
function isStockCatchAll(ts: ClassicTypeScript, element: TsNode): boolean {
  if (!ts.isObjectLiteralExpression(element) || element.properties.length !== 2) return false;
  const values = new Map<string, TsNode>();
  for (const property of element.properties) if (ts.isPropertyAssignment(property)) values.set(keyOf(ts, property), property.initializer);
  const source = values.get('sourceTag');
  const only = values.get('onlyDependOnLibsWithTags');
  return (
    !!source && ts.isStringLiteral(source) && source.text === '*' &&
    !!only && ts.isArrayLiteralExpression(only) && only.elements.length === 1 && ts.isStringLiteral(only.elements[0]) && only.elements[0].text === '*'
  );
}

/** Does a constraint match EVERY project (`sourceTag: '*'`)? — then an untagged project is never "without tags". */
function matchesEveryProject(ts: ClassicTypeScript, element: TsNode): boolean {
  if (!ts.isObjectLiteralExpression(element)) return false;
  return element.properties.some((p) => ts.isPropertyAssignment(p) && keyOf(ts, p) === 'sourceTag' && ts.isStringLiteral(p.initializer) && p.initializer.text === '*');
}

/** The `depConstraints` array of an options object, if it is a literal one. */
function constraintsOf(ts: ClassicTypeScript, options: TsObjectLiteralExpression): TsArrayLiteralExpression | null {
  for (const property of options.properties) {
    if (ts.isPropertyAssignment(property) && keyOf(ts, property) === 'depConstraints' && ts.isArrayLiteralExpression(property.initializer)) return property.initializer;
  }
  return null;
}

/**
 * Write the firewall: the `platformConstraints` declaration and the workspace's hoisted options above the first
 * statement that calls `moduleBoundaries` (`declarationsAnchor`), the workspace's entry for the rule replaced by
 * `moduleBoundaries(platformConstraints)` (or, when it configures the rule nowhere, a block of the firewall's own),
 * the scoped blocks after the exported array's last element — plus any `extra` removals (the upgrade's), applied in
 * the same pass, inside the hoisted options or elsewhere.
 */
function spliceFirewall(
  source: string,
  sourcePath: string,
  bans: Readonly<Record<Platform, readonly string[]>>,
  nx: string,
  extra: StringChange[],
): FirewallEdit {
  const ts = loadTypeScript();
  if (!ts) return { refused: 'no usable TypeScript to read it with' };
  const sf = parse(ts, source, sourcePath);
  const exported = exportedArray(ts, sf);
  if (!exported) return { refused: `it exports no array to extend (${EXTENDABLE})` };
  for (const name of [OPTIONS, ENTRY, NEVER_SHIPS, NEVER_SHIPS_ENTRY]) {
    if (identifierUsed(ts, sf, name)) return { refused: `it already uses the name \`${name}\`, which the firewall declares` };
  }
  const entries = ruleEntries(ts, sf, source);
  if ('refused' in entries) return entries;
  const entry = entries[0];
  const { statement, array } = exported;
  const anchor = declarationsAnchor(ts, sf, source, statement, entry);
  if ('refused' in anchor) return anchor;

  const changes: string[] = [];
  const notes: string[] = [];
  const edits: StringChange[] = [];
  let severity = `'error'`;
  let options = '{}';
  let plugin: string | undefined;

  if (entry) {
    const value = { start: entry.value.getStart(sf), end: entry.value.getEnd() };
    const inValue = (change: StringChange) => change.type === ChangeType.Delete && change.start >= value.start && change.start + change.length <= value.end;
    edits.push(...extra.filter((change) => !inValue(change)));
    if (/^(['"]off['"]|0)$/.test(entry.severity)) notes.push(`${RULE} was off; the firewall turns it on ('error') with this workspace's own options`);
    else severity = entry.severity;
    if (entry.options) {
      const at = entry.options.getStart(sf);
      const inner: StringChange[] = extra.filter(inValue).map((change) => ({ ...change, start: (change as { start: number }).start - at }) as StringChange);
      const constraints = constraintsOf(ts, entry.options);
      for (const element of constraints?.elements ?? []) {
        if (isStockCatchAll(ts, element)) {
          const span = removableSpan(source, element.getStart(sf), element.getEnd());
          inner.push({ type: ChangeType.Delete, start: span.start - at, length: span.end - span.start });
          changes.push(
            `removed Nx's stock catch-all ${ANY_PROJECT} from ${OPTIONS}: it forbade nothing and exempted every untagged project from the firewall (the never-ships entry keeps it)`,
          );
        } else if (matchesEveryProject(ts, element)) {
          notes.push(
            `kept this workspace's own \`sourceTag: '*'\` constraint (\`${source.slice(element.getStart(sf), element.getEnd())}\`) — every project matches it, so an ` +
              `untagged one is not reported as having no platform; the classifier's report is then the only place that says so`,
          );
        }
      }
      // An emptied list collapses to `[]` rather than keeping the lines its constraints stood on.
      options = dedent(applyChangesToString(source.slice(at, entry.options.getEnd()), inner), indentOfLineAt(source, at)).replace(/(depConstraints:\s*)\[\s*\]/, '$1[]');
    }
    edits.push({ type: ChangeType.Delete, start: value.start, length: value.end - value.start }, { type: ChangeType.Insert, index: value.start, text: SHIPPING_ENTRY });
    changes.unshift(`hoisted this workspace's own ${RULE} options into ${OPTIONS}; its entry is now ${SHIPPING_ENTRY} — one rule instance, every exemption honoured`);
  } else {
    edits.push(...extra);
    const pluginImport = defaultImportOf(ts, sf, PLUGIN);
    const read = new Set(identifiersIn(ts, sf));
    plugin = pluginImport ?? PLUGIN_NAMES.find((name) => !read.has(name));
    if (!plugin) return { refused: `it already uses ${PLUGIN_NAMES.map((name) => `\`${name}\``).join(' and ')}, the names the firewall imports ${PLUGIN} as` };
    if (!pluginImport) {
      const imports = sf.statements.filter((s) => ts.isImportDeclaration(s));
      const at = imports.length ? imports[imports.length - 1].getEnd() : 0;
      edits.push({ type: ChangeType.Insert, index: at, text: imports.length ? `\nimport ${plugin} from '${PLUGIN}';` : `import ${plugin} from '${PLUGIN}';\n\n` });
    }
    changes.unshift(`configured ${RULE} (it was configured nowhere) with the firewall's constraints on every linted file`);
  }
  changes.push(`scoped by file: tests and tool configs are not judged; the SSR server half of a web app may reach server code`);

  const statementStart = anchor.at;
  const blankBefore = statementStart === 0 || /\n[ \t]*\n$/.test(source.slice(0, statementStart)) ? '' : '\n';
  const declarations = [...constraintsDeclaration(bans, nx), '', ...optionsDeclaration(options, severity)];
  edits.push({ type: ChangeType.Insert, index: statementStart, text: `${blankBefore}${declarations.join('\n')}\n\n` });

  // The coverage block goes before the first element, at its indentation; the scoped blocks after the last element
  // (past its trailing comma, if any). Into an empty array, all of them one level inside it — never just before `]`,
  // which leaves `}\n   ,` wherever prettier is absent.
  const elements = array.elements;
  const first = elements.length ? elements[0] : null;
  const last = elements.length ? elements[elements.length - 1] : null;
  const indent = first ? indentOfLineAt(source, first.getStart(sf)) : `${indentOfLineAt(source, array.getStart(sf))}  `;
  const lines = (block: string[]) => block.map((line) => `${indent}${line}`).join('\n');
  if (first && last) {
    edits.push({ type: ChangeType.Insert, index: first.getStart(sf), text: `${lines(coverageBlock(plugin)).trimStart()},\n${indent}` });
    const afterLast = elements.hasTrailingComma ? source.indexOf(',', last.getEnd()) + 1 : last.getEnd();
    edits.push({ type: ChangeType.Insert, index: afterLast, text: `${elements.hasTrailingComma ? '' : ','}\n${lines(scopedBlocks())}${elements.hasTrailingComma ? ',' : ''}` });
  } else {
    const all = [...coverageBlock(plugin).map((line, i, block) => (i === block.length - 1 ? `${line},` : line)), ...scopedBlocks()];
    edits.push({ type: ChangeType.Insert, index: array.getStart(sf) + 1, text: `\n${lines(all)},\n${indentOfLineAt(source, array.getStart(sf))}` });
  }
  return { source: applyChangesToString(source, edits), changes, notes };
}

/** Move a nested block of text to the top level: every line after the first loses `indent`. */
function dedent(text: string, indent: string): string {
  return text
    .split('\n')
    .map((line, i) => (i > 0 && line.startsWith(indent) ? line.slice(indent.length) : line))
    .join('\n');
}

/** What the firewall can extend: a config whose exported array it can find (`exportedArray`). Said in every refusal. */
const EXTENDABLE = '`export default [ … ]`, `export default fn([ … ])`, or `export default <name>` where `<name>` is a top-level `const` holding either';

/** The names the firewall imports @nx/eslint-plugin as, when the config does not import it — the first one free. */
const PLUGIN_NAMES = ['nx', 'nxPlugin'];

/**
 * The array the config exports, and the statement that holds it: `export default [ … ]`, `export default
 * someConfig([ … ], …)` (defineConfig and the like), or either one bound to a top-level `const` the config exports by
 * name — `const eslintConfig = [ … ];\nexport default eslintConfig;`, the root config Nx writes since 24 (frozen in
 * tools/test-generators/cases/platform.mjs). Only a `const`: a `let` or `var` can be given another array before it is
 * exported, and the firewall's blocks would land in the one that is not.
 */
function exportedArray(ts: ClassicTypeScript, sf: TsSourceFile): { statement: TsNode; array: TsArrayLiteralExpression } | null {
  const statement = sf.statements.find((s) => ts.isExportAssignment(s)) as TsExportAssignment | undefined;
  if (!statement) return null;
  const direct = configArray(ts, statement.expression);
  if (direct) return { statement, array: direct };
  if (!ts.isIdentifier(statement.expression)) return null;
  const name = statement.expression.text;
  for (const declaring of sf.statements) {
    if (!ts.isVariableStatement(declaring) || !(declaring.declarationList.flags & ts.NodeFlags.Const)) continue;
    const binding = declaring.declarationList.declarations.find((d) => ts.isIdentifier(d.name) && d.name.text === name);
    const array = binding?.initializer && configArray(ts, binding.initializer);
    if (array) return { statement: declaring, array };
  }
  return null;
}

/**
 * Where the firewall's declarations go (the start of a line): above the first top-level statement that calls
 * `moduleBoundaries` as it is evaluated — the one holding the exported array, or an earlier one holding the workspace's
 * rule entry (`const base = [ …the rule… ];\nconst eslintConfig = [...base];`) — since a `const` read before its
 * declaration throws. An entry inside a function runs where the function is called, not where it is written, so it
 * does not move that point. Above the JSDoc attached to that statement too, which documents it (`/** @type … *\/`), not
 * the firewall. Refused when the hoisted options read a name a top-level variable declares at or after that point (a
 * statement sharing its line included): they would read it before it exists.
 */
function declarationsAnchor(
  ts: ClassicTypeScript,
  sf: TsSourceFile,
  source: string,
  exported: TsNode,
  entry: RuleEntry | undefined,
): { at: number } | { refused: string } {
  const statements = [...sf.statements];
  const holding = (node: TsNode) => statements.findIndex((s) => s.getStart(sf) <= node.getStart(sf) && node.getEnd() <= s.getEnd());
  const inFunction = (node: TsNode) => {
    for (let up = node.parent; up && up !== sf; up = up.parent) if (ts.isFunctionLike(up)) return true;
    return false;
  };
  const statement = statements[Math.min(statements.indexOf(exported), entry && !inFunction(entry.value) ? holding(entry.value) : Infinity)];
  const trivia = source.slice(statement.getFullStart(), statement.getStart(sf));
  const doc = statement.getFullStart() + trivia.lastIndexOf('/**');
  const attached = doc >= statement.getFullStart() && /^[ \t]*$/.test(source.slice(lineStart(source, doc), doc)) && /^\/\*\*[\s\S]*?\*\/[ \t]*(\r?\n[ \t]*)?$/.test(source.slice(doc, statement.getStart(sf)));
  const at = lineStart(source, attached ? doc : statement.getStart(sf));
  if (entry?.options) {
    const declaredFromHere = new Set(
      statements.filter((s) => s.getEnd() > at && ts.isVariableStatement(s)).flatMap((s) => (s as TsVariableStatement).declarationList.declarations.flatMap((d) => identifiersIn(ts, d.name))),
    );
    const read = identifiersIn(ts, entry.options).find((name) => declaredFromHere.has(name));
    if (read) return { refused: `its ${RULE} options read \`${read}\`, which it declares no earlier than the statement the firewall's declarations must precede` };
  }
  return { at };
}

/** The names read under `node`, in source order — every identifier but a property's key and a member's name. */
function identifiersIn(ts: ClassicTypeScript, node: TsNode): string[] {
  const names: string[] = [];
  const visit = (child: TsNode): void => {
    if (ts.isIdentifier(child)) names.push(child.text);
    else if (ts.isPropertyAssignment(child)) visit(child.initializer);
    else if (ts.isPropertyAccessExpression(child)) visit(child.expression);
    else ts.forEachChild(child, visit);
  };
  visit(node);
  return names;
}

/** `[ … ]`, or `fn([ … ], …)` — the config array an expression is. */
function configArray(ts: ClassicTypeScript, expression: TsNode): TsArrayLiteralExpression | null {
  if (ts.isArrayLiteralExpression(expression)) return expression;
  if (ts.isCallExpression(expression) && expression.arguments[0] && ts.isArrayLiteralExpression(expression.arguments[0])) return expression.arguments[0];
  return null;
}

/** The local name of `module`'s default import, if the config has one. */
function defaultImportOf(ts: ClassicTypeScript, sf: TsSourceFile, module: string): string | undefined {
  for (const statement of sf.statements) {
    if (ts.isImportDeclaration(statement) && ts.isStringLiteral(statement.moduleSpecifier) && statement.moduleSpecifier.text === module) {
      const name = statement.importClause?.name?.text;
      if (name) return name;
    }
  }
  return undefined;
}

function identifierUsed(ts: ClassicTypeScript, sf: TsSourceFile, name: string): boolean {
  let used = false;
  const visit = (node: TsNode): void => {
    if (used) return;
    if (ts.isIdentifier(node) && node.text === name) used = true;
    else ts.forEachChild(node, visit);
  };
  visit(sf);
  return used;
}

/** The old generator's comment (any shipped shape), at whatever indentation — its exact text, line for line, or nothing. */
function legacyCommentSpan(source: string): { start: number; length: number } | null {
  for (const comment of LEGACY_COMMENTS) {
    const pattern = new RegExp(comment.map((line) => `[ \\t]*${line.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}\\r?\\n`).join(''));
    const match = pattern.exec(source);
    if (match) return { start: match.index, length: match[0].length };
  }
  return null;
}

/**
 * The span that removes an array element cleanly: from its line's start when only indentation precedes it, through
 * its trailing comma, and through the end of the line when only whitespace follows.
 */
function removableSpan(source: string, start: number, end: number): { start: number; end: number } {
  const from = lineStart(source, start);
  let to = end;
  const comma = /^\s*,/.exec(source.slice(to));
  if (comma) to += comma[0].length;
  const rest = /^[ \t]*\r?\n/.exec(source.slice(to));
  const ownLine = /^[ \t]*$/.test(source.slice(from, start));
  return ownLine && rest ? { start: from, end: to + rest[0].length } : { start, end: to };
}

const parse = (ts: ClassicTypeScript, source: string, sourcePath: string): TsSourceFile =>
  ts.createSourceFile(sourcePath, source, ts.ScriptTarget.Latest, /* setParentNodes */ true, ts.ScriptKind.JS);

const lineStart = (source: string, pos: number): number => source.lastIndexOf('\n', pos - 1) + 1;
const indentOfLineAt = (source: string, pos: number): string => /^[ \t]*/.exec(source.slice(lineStart(source, pos)))![0];

/**
 * The never-ships policy a config declares — `NEVER_SHIPS.files`, the globs the classifier must treat as never-ships
 * exactly as lint does — or null when it declares none (a firewall from before 0.58.0, or none at all). The config is
 * READ, never run, so an unreadable declaration is refused, not guessed at: it throws, naming what to write instead.
 */
export function readNeverShips(source: string, sourcePath: string): { files: string[] } | null {
  const ts = loadTypeScript();
  if (!ts) {
    if (!new RegExp(`\\b${NEVER_SHIPS}\\b`).test(source)) return null;
    throw new Error(`${sourcePath}: it declares \`${NEVER_SHIPS}\`, and no usable TypeScript was found to read it with — the platform classifier would otherwise ignore the globs lint honours.`);
  }
  const sf = parse(ts, source, sourcePath);
  if (!identifierUsed(ts, sf, NEVER_SHIPS)) return null;
  let declared: TsObjectLiteralExpression | null | undefined;
  const visit = (node: TsNode): void => {
    if (declared !== undefined) return;
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.name.text === NEVER_SHIPS) {
      declared = node.initializer && ts.isObjectLiteralExpression(node.initializer) ? node.initializer : null;
      return;
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  const refuse = (why: string): never => {
    throw new Error(`${sourcePath}: \`${NEVER_SHIPS}\` ${why} — the platform classifier reads this config without running it. Declare it as \`const ${NEVER_SHIPS} = { files: ['<glob>', …], mayUse: [], allow: [] };\`.`);
  };
  // Used but not declared here (imported from another file): lint honours globs this parse cannot see.
  if (declared === undefined) return refuse('is used but not declared in this file');
  if (!declared) return refuse('is not an object literal');
  if ((declared as TsObjectLiteralExpression).properties.some((p) => !ts.isPropertyAssignment(p))) return refuse('has a shorthand, spread or method property');
  const files = (declared as TsObjectLiteralExpression).properties.find((p): p is TsPropertyAssignment => ts.isPropertyAssignment(p) && keyOf(ts, p) === 'files');
  if (!files) return { files: [] };
  if (!ts.isArrayLiteralExpression(files.initializer) || !files.initializer.elements.every((e) => ts.isStringLiteral(e))) return refuse('.files is not an array of string literals');
  return { files: files.initializer.elements.map((e) => (e as { text: string }).text) };
}

/**
 * What a rung freezes to bring an existing firewall to the never-ships policy (0.58.0): the globs of the two blocks the
 * house shipped, so a block the project changed is told from one it did not; the names it recognises and writes; and
 * the declaration it adds. Every value comes from the rung, so a later rename here cannot leak into what it writes.
 */
export interface NeverShipsShapes {
  testFiles: readonly string[];
  toolConfig: { files: readonly string[]; ignores: readonly string[] };
  names: {
    /** The rule the blocks configure (`@nx/enforce-module-boundaries`). */
    rule: string;
    /** The hoisted entry function the old blocks call with the catch-all (`moduleBoundaries`). */
    entry: string;
    /** The policy constant (`NEVER_SHIPS`) — its presence also marks a config as already migrated. */
    policy: string;
    /** The never-ships rule entry the blocks take instead (`neverShipsBoundaries`). */
    neverShipsEntry: string;
  };
  declaration: (severity: string) => string[];
}

/**
 * Bring an existing firewall to the never-ships policy: declare the policy and its entry after the hoisted entry, and
 * move the two blocks the house shipped (tests, tool configs — recognised by their exact `files`, `ignores` and the
 * stock catch-all entry) onto it. A block with the house's globs but another entry, and any other block still using the
 * catch-all entry, is the project's own: left, and named in `notes` with what to change. Unchanged when the config
 * already declares the policy.
 */
export function adoptNeverShips(source: string, sourcePath: string, shapes: NeverShipsShapes): FirewallEdit {
  const { rule, entry: entryName, policy, neverShipsEntry } = shapes.names;
  const ts = loadTypeScript();
  if (!ts) return { refused: 'no usable TypeScript to read it with' };
  const sf = parse(ts, source, sourcePath);
  if (identifierUsed(ts, sf, policy) || identifierUsed(ts, sf, neverShipsEntry)) return { source, changes: [], notes: [] };
  const statement = sf.statements.find(
    (s): s is TsVariableStatement => ts.isVariableStatement(s) && s.declarationList.declarations.some((d) => ts.isIdentifier(d.name) && d.name.text === entryName),
  );
  const entry = statement?.declarationList.declarations.find((d) => ts.isIdentifier(d.name) && d.name.text === entryName)?.initializer;
  const severity = entry && /=>\s*\[\s*([^,\s][^,]*?)\s*,\s*\{/.exec(source.slice(entry.getStart(sf), entry.getEnd()))?.[1];
  if (!statement || !severity) return { refused: `it has no \`${entryName}\` of the shape the firewall hoists (\`const ${entryName} = (platform) => [<severity>, { … }]\`)` };

  const stringsOf = (node: TsNode | undefined): string[] | null =>
    node && ts.isArrayLiteralExpression(node) && node.elements.every((e) => ts.isStringLiteral(e)) ? node.elements.map((e) => (e as { text: string }).text) : null;
  const same = (a: readonly string[] | null, b: readonly string[]) => !!a && a.length === b.length && a.every((v, i) => v === b[i]);
  const named = (globs: string[] | null) => (globs?.length ? `[${quoted(globs.slice(0, 2))}${globs.length > 2 ? ', …' : ''}]` : 'an expression');
  const edits: StringChange[] = [];
  const changes: string[] = [];
  const notes: string[] = [];
  let testsMoved = false;

  const visit = (node: TsNode): void => {
    if (ts.isObjectLiteralExpression(node)) {
      const properties = node.properties.filter((p): p is TsPropertyAssignment => ts.isPropertyAssignment(p));
      const valueOf = (key: string) => properties.find((p) => keyOf(ts, p) === key)?.initializer;
      const rules = valueOf('rules');
      const call = rules && ts.isObjectLiteralExpression(rules)
        ? (rules.properties.find((p) => ts.isPropertyAssignment(p) && keyOf(ts, p) === rule) as TsPropertyAssignment | undefined)?.initializer
        : undefined;
      if (call) {
        const files = valueOf('files');
        const globs = stringsOf(files);
        const ignores = valueOf('ignores');
        const houseTests = same(globs, shapes.testFiles) && !ignores;
        const houseTools = same(globs, shapes.toolConfig.files) && same(stringsOf(ignores), shapes.toolConfig.ignores);
        const anyProject =
          ts.isCallExpression(call) && ts.isIdentifier(call.expression) && call.expression.text === entryName &&
          call.arguments.length === 1 && ts.isArrayLiteralExpression(call.arguments[0]) && call.arguments[0].elements.length === 1 && isStockCatchAll(ts, call.arguments[0].elements[0]);
        const isTests = anyProject && houseTests && properties.length === 2;
        const isTools = anyProject && houseTools && properties.length === 3;
        if (isTests || isTools) {
          edits.push({ type: ChangeType.Delete, start: call.getStart(sf), length: call.getEnd() - call.getStart(sf) }, { type: ChangeType.Insert, index: call.getStart(sf), text: neverShipsEntry });
          if (isTests) {
            const last = (files as TsArrayLiteralExpression).elements[(files as TsArrayLiteralExpression).elements.length - 1];
            edits.push({ type: ChangeType.Insert, index: last.getEnd(), text: `, ...${policy}.files` });
            testsMoved = true;
          }
          changes.push(`the ${isTests ? 'tests' : "tool configs'"} block now takes ${neverShipsEntry}${isTests ? ` and ${policy}.files` : ''}`);
          return;
        }
        if (anyProject || houseTests || houseTools) {
          notes.push(
            anyProject
              ? `the block for files ${named(globs)} still uses the catch-all entry (\`${entryName}([${ANY_PROJECT}])\`) and is not a block the house shipped, so it was left as it is; ` +
                  `to hold it to the never-ships policy, make its entry \`${neverShipsEntry}\``
              : `the ${houseTests ? 'tests' : "tool configs'"} block (files ${named(globs)}) has an entry the house did not write, so it was left as it is; ` +
                  `to hold it to the never-ships policy, make its entry \`${neverShipsEntry}\`${houseTests ? ` and add \`...${policy}.files\` to its files` : ''}`,
          );
          return;
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  if (!changes.length && !notes.length) notes.push(`it has no never-ships block of the house's shape, so \`${policy}\` was declared but nothing uses it yet`);
  else if (!testsMoved) notes.push(`no block spreads \`${policy}.files\` yet, so globs added there hold nothing as never-ships until one does`);
  edits.push({ type: ChangeType.Insert, index: statement.getEnd(), text: `\n\n${shapes.declaration(severity).join('\n')}` });
  changes.unshift(`declared ${policy} (files, mayUse, allow — empty) and ${neverShipsEntry}, the rule entry for files that never ship`);
  return { source: applyChangesToString(source, edits), changes, notes };
}
