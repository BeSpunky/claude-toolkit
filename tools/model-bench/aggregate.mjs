#!/usr/bin/env node
// Joins a bench's measurements, script scores and blind grades into one table per task × cell.
//
// Quality is normalised to 0–1 per run: script scores as score/max (implement tasks: tests pass AND the
// blind diff grade, as grade/10 when the tests pass, else 0), blind grades as score/10 or points/max.
// Cost columns separate what a cold agent pays (uncached input + output) from cache reads, because the
// two are not weighted alike against plan limits.
//
// Usage: node tools/model-bench/aggregate.mjs <runs-dir> <grade-dir> <key-file> <measure.json> [--json]

import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const [runsDir, gradeDir, keyFile, measureFile] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const asJson = process.argv.includes('--json');
const runs = JSON.parse(readFileSync(join(runsDir, 'matrix.json'), 'utf8'));
const script = JSON.parse(readFileSync(join(runsDir, 'script-scores.json'), 'utf8'));
const key = JSON.parse(readFileSync(keyFile, 'utf8'));
const measured = new Map(JSON.parse(readFileSync(measureFile, 'utf8')).map((m) => [m.run, m]));

const grades = {};
for (const [label, runId] of Object.entries(key)) {
  const [task, l] = label.split('/');
  const file = join(gradeDir, task, 'GRADES.json');
  if (!existsSync(file)) continue;
  const g = JSON.parse(readFileSync(file, 'utf8'))[l];
  if (g) grades[runId] = g;
}

function quality(run) {
  const s = script[run.id];
  const g = grades[run.id];
  if (s?.kind === 'K6') return s.testsPass ? (g ? g.score / 10 : null) : 0;
  if (s && s.max) return s.score / s.max;
  if (g?.points !== undefined) return g.points / g.max;
  if (g?.score !== undefined) return g.score / 10;
  return null;
}

const cells = new Map();
for (const run of runs) {
  const m = measured.get(run.description);
  const k = `${run.task}|${run.model}:${run.effort}`;
  if (!cells.has(k)) cells.set(k, { task: run.task, cell: `${run.model}:${run.effort}`, q: [], cold: [], total: [], turns: [], secs: [], extra: [] });
  const c = cells.get(k);
  const q = quality(run);
  if (q !== null) c.q.push(q);
  if (m) {
    c.cold.push(m.tokens.input + m.tokens.cacheWrite + m.tokens.output);
    c.total.push(m.total);
    c.turns.push(m.turns);
    c.secs.push(m.seconds);
  }
  if (grades[run.id]?.found !== undefined) c.extra.push(`found=${grades[run.id].found}`);
  if (script[run.id]?.kind === 'K6') c.extra.push(script[run.id].testsPass ? 'pass' : 'FAIL');
}

const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
const rows = [...cells.values()].map((c) => ({
  task: c.task, cell: c.cell, n: c.q.length,
  quality: mean(c.q), spread: c.q.length > 1 ? Math.max(...c.q) - Math.min(...c.q) : 0,
  coldM: mean(c.cold) / 1e6, totalM: mean(c.total) / 1e6, turns: mean(c.turns), secs: mean(c.secs), notes: c.extra.join(' '),
}));

if (asJson) console.log(JSON.stringify(rows, null, 1));
else {
  let task = null;
  for (const r of rows) {
    if (r.task !== task) { task = r.task; console.log(`\n### ${task}\n\n| cell | n | quality | spread | cold tok | total tok | turns | secs | notes |\n|---|---|---|---|---|---|---|---|---|`); }
    const f = (x, d = 2) => (x === null ? '—' : x.toFixed(d));
    console.log(`| ${r.cell} | ${r.n} | ${f(r.quality)} | ${f(r.spread)} | ${f(r.coldM)}M | ${f(r.totalM)}M | ${f(r.turns, 0)} | ${f(r.secs, 0)} | ${r.notes} |`);
  }
}
