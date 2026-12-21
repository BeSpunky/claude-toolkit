#!/usr/bin/env node
// The challenger round: a new model or effort is judged by PAIRS, not by re-scoring the whole matrix.
//
// The challenger made mocks for the same briefs (matrix.mjs, a plan holding only its cell). For each task, every
// challenger run is paired with one run of the incumbent cell from the first round (rotating through the incumbent's
// runs), both are blinded under fresh random labels, and which one sits on the left is a coin toss. The judge page
// (judge/index.html, pair mode, active when manifest.json has `pairs`) shows the two and takes a pick: A, B, or about
// the same. The incumbent's mocks already have first-round scores; they ride in the key as context, never on the page.
//
// Writes <out-dir>/m/<label>/ (the blinded mocks, KEY_BRIDGE added) and <out-dir>/manifest.json:
//   { built, tasks: [{id,title,kind,viewport,prompt}], pairs: [{task, id, a, b}] }   — a, b are mock labels.
// Writes the key OUTSIDE <out-dir>: { <pairId>: { task, challengerSide: 'a'|'b', a: <run id>, b: <run id>,
//   challenger, incumbent, incumbentScore } }. A mock that still names a model, effort, run id or the bench's paths
// is refused and reported, as bundle.mjs does (same scan, lib/blind.mjs).
//
// Usage: node tools/model-bench/visual/challenge.mjs <challenger-runs-dir> <tasks-dir> <out-dir> <key-file>
//          --round1-runs=<dir> --round1-key=<visual-key.json> --round1-scores=<scores.jsonl>
//          [--incumbent=opus-medium] [--finished=<file>]
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { randomInt } from 'node:crypto';
import { bridgeKeys } from './lib/key-bridge.mjs';
import { scanTells } from './lib/blind.mjs';

const pos = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const flag = (n, d) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d;
const [chRunsDir, tasksDir, outDir, keyFile] = pos;
const [r1Runs, r1KeyFile, r1ScoresFile] = ['round1-runs', 'round1-key', 'round1-scores'].map((n) => flag(n));
const incumbentCell = flag('incumbent', 'opus-medium');
if (!keyFile || !r1Runs || !r1KeyFile || !r1ScoresFile) {
  console.error('usage: challenge.mjs <challenger-runs-dir> <tasks-dir> <out-dir> <key-file> --round1-runs=<dir> --round1-key=<file> --round1-scores=<file> [--incumbent=opus-medium] [--finished=<file>]');
  process.exit(2);
}
if (!relative(resolve(outDir), resolve(keyFile)).startsWith('..')) { console.error('the key file must sit OUTSIDE the output folder: that folder is what the judge is served'); process.exit(2); }

const readJson = (f) => JSON.parse(readFileSync(f, 'utf8'));
const cellOf = (r) => `${r.model}-${r.effort}`;
const finishedFile = flag('finished');
const finished = finishedFile && new Set(readFileSync(finishedFile, 'utf8').split('\n').map((l) => l.trim()).filter(Boolean));
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const rand = (alphabet, n, used) => { let s; do s = Array.from({ length: n }, () => alphabet[randomInt(alphabet.length)]).join(''); while (used.has(s)); used.add(s); return s; };
const LABEL = 'abcdefghjkmnpqrstuvwxyz23456789';
const hasPage = (run) => { const p = join(run.runDir, 'workspace', 'index.html'); return existsSync(p) && statSync(p).size > 0; };

// --- the challenger's runs: one cell only, or "challenger wins" would not mean one thing ---
const chRuns = readJson(join(chRunsDir, 'matrix.json')).filter((r) => !finished || finished.has(r.id));
const cells = [...new Set(chRuns.map(cellOf))];
if (cells.length !== 1) { console.error(`the challenger runs dir must hold exactly one cell; found ${cells.length ? cells.join(', ') : 'none'}`); process.exit(2); }
if (cells[0] === incumbentCell) { console.error(`the challenger cell is the incumbent (${incumbentCell}); a cell cannot challenge itself`); process.exit(2); }

// --- the incumbent's known first-round scores: a run's score is the mean of its showings ---
const r1Key = readJson(r1KeyFile);
const showings = {};
for (const l of readFileSync(r1ScoresFile, 'utf8').split('\n').filter(Boolean)) {
  const s = JSON.parse(l), run = r1Key[s.label];
  if (run && typeof s.score === 'number') (showings[run] ??= []).push(s.score);
}
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const incumbents = Object.groupBy(readJson(join(r1Runs, 'matrix.json')).filter((r) => cellOf(r) === incumbentCell), (r) => r.task);

const used = new Set(), usedPairs = new Set();
const mkdir = (d) => mkdirSync(d, { recursive: true });
if (existsSync(join(outDir, 'm'))) rmSync(join(outDir, 'm'), { recursive: true });
mkdir(join(outDir, 'm'));
const refused = [], missing = [], notes = [];
const labelOfRun = new Map(); // a run is blinded once, whichever pairs it sits in
function blind(run) {
  if (labelOfRun.has(run.id)) return labelOfRun.get(run.id);
  const ws = join(run.runDir, 'workspace');
  const tells = scanTells(ws, run.id);
  if (tells.length) { refused.push({ run: run.id, tells }); return null; }
  const l = rand(LABEL, 4, used);
  cpSync(ws, join(outDir, 'm', l), { recursive: true });
  labelOfRun.set(run.id, l);
  return l;
}

const manifest = { built: new Date().toISOString(), tasks: [], pairs: [] };
const key = {};
for (const [taskId, taskRuns] of Object.entries(Object.groupBy(chRuns, (r) => r.task))) {
  const task = readJson(join(tasksDir, `${taskId}.json`));
  const mine = taskRuns.filter((r) => (hasPage(r) || (missing.push(r.id), false))).sort((a, b) => a.id.localeCompare(b.id));
  const theirs = (incumbents[taskId] ?? []).filter((r) => {
    if (!showings[r.id]) { notes.push(`${r.id}: no first-round score, left out`); return false; }
    return hasPage(r) || (notes.push(`${r.id}: no page, left out`), false);
  }).sort((a, b) => a.id.localeCompare(b.id));
  if (!theirs.length) { notes.push(`${taskId}: no scored ${incumbentCell} run, task skipped`); continue; }
  manifest.tasks.push({ id: taskId, title: task.title ?? taskId, kind: task.kind_label ?? '', viewport: task.viewport ?? 'desktop', prompt: readFileSync(join(tasksDir, `${taskId}.prompt.md`), 'utf8') });
  mine.forEach((ch, i) => {
    const inc = theirs[i % theirs.length]; // rotate through the incumbent's runs
    const [lc, li] = [blind(ch), blind(inc)];
    if (!lc || !li) return;
    const challengerSide = randomInt(2) ? 'a' : 'b';
    const [a, b] = challengerSide === 'a' ? [lc, li] : [li, lc];
    const id = rand(LABEL, 6, usedPairs);
    manifest.pairs.push({ task: taskId, id, a, b });
    key[id] = { task: taskId, challengerSide, a: challengerSide === 'a' ? ch.id : inc.id, b: challengerSide === 'a' ? inc.id : ch.id,
      challenger: ch.id, incumbent: inc.id, incumbentScore: Math.round(mean(showings[inc.id]) * 100) / 100 };
  });
}
shuffle(manifest.pairs); // a task's pairs come in random order; the page groups by task
manifest.tasks.sort((x, y) => x.id.localeCompare(y.id));
for (const l of used) bridgeKeys(join(outDir, 'm', l, 'index.html'));
writeFileSync(join(outDir, 'manifest.json'), JSON.stringify(manifest));
mkdir(dirname(keyFile));
writeFileSync(keyFile, JSON.stringify(key, null, 1));

console.log(`${cells[0]} against ${incumbentCell}: ${manifest.pairs.length} pairs in ${manifest.tasks.length} tasks, ${labelOfRun.size} mocks blinded`);
for (const n of notes) console.log(`note: ${n}`);
if (missing.length) console.log(`no index.html yet: ${missing.length} challenger runs\n  ${missing.join(' ')}`);
if (refused.length) {
  console.log(`REFUSED (${refused.length}) — would unblind the judge:`);
  for (const r of refused) console.log(`  ${r.run}\n    ${r.tells.slice(0, 3).join('\n    ')}`);
  process.exitCode = 1;
}
