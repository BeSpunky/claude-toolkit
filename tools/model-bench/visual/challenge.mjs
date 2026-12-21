#!/usr/bin/env node
// The challenger round: a new model or effort is judged by PAIRS, not by re-scoring the whole matrix.
//
// One plan (matrix.mjs) holds two cells, the incumbent's and the challenger's, and both made mocks THIS round for the
// same briefs: the judge never sees an incumbent mock from an earlier round. For each task, every challenger run is
// paired with one incumbent run, never the same incumbent run twice (a repeat would give its side away), both are
// blinded under fresh random labels, and which one sits on the left is a coin toss. The judge page (judge/index.html,
// pair mode, active when manifest.json has `pairs`) shows the two and takes a pick: A, B, or about the same.
//
// Writes <out-dir>/m/<label>/ (the blinded mocks, KEY_BRIDGE added) and <out-dir>/manifest.json:
//   { built, tasks: [{id,title,kind,viewport,prompt}], pairs: [{task, id, a, b}] }   — a, b are mock labels.
// Writes the key OUTSIDE <out-dir>: { <pairId>: { task, challengerSide: 'a'|'b', a: <run id>, b: <run id>,
//   challenger, incumbent } }. A mock that still names a model, effort, run id or the bench's paths
// is refused and reported, as bundle.mjs does (same scan, lib/blind.mjs).
//
// Usage: node tools/model-bench/visual/challenge.mjs <runs-dir> <tasks-dir> <out-dir> <key-file>
//          [--incumbent=opus-medium] [--finished=<file>]
//   <runs-dir> holds exactly two cells: the incumbent (--incumbent) and the challenger, the other one.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { randomInt } from 'node:crypto';
import { bridgeKeys } from './lib/key-bridge.mjs';
import { hasPage, newLabel, scanTells, shuffle } from './lib/blind.mjs';
import { flag, positionals, readFinished } from './lib/cli.mjs';

const [runsDir, tasksDir, outDir, keyFile] = positionals();
const incumbentCell = flag('incumbent', 'opus-medium');
if (!keyFile) {
  console.error('usage: challenge.mjs <runs-dir> <tasks-dir> <out-dir> <key-file> [--incumbent=opus-medium] [--finished=<file>]');
  process.exit(2);
}
if (!relative(resolve(outDir), resolve(keyFile)).startsWith('..')) { console.error('the key file must sit OUTSIDE the output folder: that folder is what the judge is served'); process.exit(2); }

const readJson = (f) => JSON.parse(readFileSync(f, 'utf8'));
const cellOf = (r) => `${r.model}-${r.effort}`;
const finished = readFinished();

// --- the round's runs: exactly the incumbent's cell and one challenger cell, or "challenger wins" would not mean one thing ---
const allRuns = readJson(join(runsDir, 'matrix.json')).filter((r) => !finished || finished.has(r.id));
const cells = [...new Set(allRuns.map(cellOf))];
if (!cells.includes(incumbentCell)) { console.error(`the runs dir holds no ${incumbentCell} cell (found ${cells.join(', ') || 'none'}); name the incumbent with --incumbent=<model-effort>`); process.exit(2); }
if (cells.length !== 2) { console.error(`the runs dir must hold exactly two cells, the incumbent and one challenger; found ${cells.join(', ')}`); process.exit(2); }
const challengerCell = cells.find((c) => c !== incumbentCell);
const byTask = Object.groupBy(allRuns, (r) => r.task);

const used = new Set(), usedPairs = new Set();
const mkdir = (d) => mkdirSync(d, { recursive: true });
if (existsSync(join(outDir, 'm'))) rmSync(join(outDir, 'm'), { recursive: true });
mkdir(join(outDir, 'm'));
const refused = [], missing = [], notes = [];
// A run is scanned BEFORE it is paired, so a refused run never costs its partner a pair, and only paired runs are copied.
const clean = (run) => { const tells = scanTells(join(run.runDir, 'workspace'), run); if (tells.length) refused.push({ run: run.id, tells }); return !tells.length; };
const publish = (run) => { const l = newLabel(used); cpSync(join(run.runDir, 'workspace'), join(outDir, 'm', l), { recursive: true }); return l; };

const manifest = { built: new Date().toISOString(), tasks: [], pairs: [] };
const key = {};
for (const [taskId, taskRuns] of Object.entries(byTask)) {
  const task = readJson(join(tasksDir, `${taskId}.json`));
  const usable = (cell) => taskRuns.filter((r) => cellOf(r) === cell && (hasPage(r) || (missing.push(r.id), false))).sort((x, y) => x.id.localeCompare(y.id));
  const mine = usable(challengerCell), theirs = usable(incumbentCell);
  if (!theirs.length || !mine.length) { notes.push(`${taskId}: no ${theirs.length ? challengerCell : incumbentCell} run with a page, task skipped`); continue; }
  manifest.tasks.push({ id: taskId, title: task.title ?? taskId, kind: task.kind_label ?? '', viewport: task.viewport ?? 'desktop', prompt: readFileSync(join(tasksDir, `${taskId}.prompt.md`), 'utf8') });
  // Each incumbent run sits in at most ONE pair: a mock shown twice in a task would tell the judge which side it is.
  // Pairing is random (the incumbent's runs are shuffled); challenger runs beyond the incumbent's are left unpaired.
  const pool = shuffle(theirs.filter(clean));
  mine.filter(clean).forEach((ch, i) => {
    const inc = pool[i];
    if (!inc) { notes.push(`${ch.id}: no unused ${incumbentCell} run left in ${taskId}, left unpaired`); return; }
    const [lc, li] = [publish(ch), publish(inc)];
    const challengerSide = randomInt(2) ? 'a' : 'b';
    const [a, b] = challengerSide === 'a' ? [lc, li] : [li, lc];
    const id = newLabel(usedPairs, 6);
    manifest.pairs.push({ task: taskId, id, a, b });
    key[id] = { task: taskId, challengerSide, a: challengerSide === 'a' ? ch.id : inc.id, b: challengerSide === 'a' ? inc.id : ch.id,
      challenger: ch.id, incumbent: inc.id };
  });
}
shuffle(manifest.pairs); // a task's pairs come in random order; the page groups by task
manifest.tasks.sort((x, y) => x.id.localeCompare(y.id));
for (const l of used) bridgeKeys(join(outDir, 'm', l, 'index.html'));
writeFileSync(join(outDir, 'manifest.json'), JSON.stringify(manifest));
mkdir(dirname(keyFile));
writeFileSync(keyFile, JSON.stringify(key, null, 1));

console.log(`${challengerCell} against ${incumbentCell}: ${manifest.pairs.length} pairs in ${manifest.tasks.length} tasks, ${used.size} mocks blinded`);
for (const n of notes) console.log(`note: ${n}`);
if (missing.length) console.log(`no index.html yet: ${missing.length} runs\n  ${missing.join(' ')}`);
if (refused.length) {
  console.log(`REFUSED (${refused.length}) — would unblind the judge:`);
  for (const r of refused) console.log(`  ${r.run}\n    ${r.tells.slice(0, 3).join('\n    ')}`);
  process.exitCode = 1;
}
