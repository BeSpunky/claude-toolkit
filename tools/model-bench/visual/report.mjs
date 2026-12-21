#!/usr/bin/env node
// The visual bench's report: the judge's scores, unblinded, set against the judge's own noise and each cell's cost.
//
// A run's quality is the mean of its showings' scores (a hidden duplicate is a second showing of the same mock).
// Tasks differ in difficulty, so cells are compared on the TASK-CENTRED score: a run's quality minus its task's mean.
// Every comparison sits beside two noise floors measured here, not assumed:
//   judge noise — the same mock scored twice (hidden duplicates): how far one score moves on its own;
//   run noise   — the same cell on the same task three times: how far one model and effort moves between attempts.
// A cell's interval is a stratified bootstrap (its runs resampled within each task), and "P(≥ best)" is how often a
// resample puts it at or above the best cell's resample: a cell that is often level with the best is not beaten.
// With three runs per task, a plain bootstrap (three draws from three) understates the spread by a third of the
// variance; drawing n−1 per task (the Rao–Wu rescaled bootstrap) makes the resampled mean's variance unbiased.
// The best cell is picked after the fact, so its lead is flattered and P(≥ best) leans low for the others.
// Cost is what the run's own transcript recorded, summed over every attempt the cell needed (a retry is spend too).
// Tags are counted over tagged showings only, per task, because some tasks were scored without them.
//
// Usage: node tools/model-bench/visual/report.mjs <scores.jsonl> <key.json> <measure.json> <contamination.json>
//        [--craft=<craft.json>] [--json=<out.json>]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const [scoresFile, keyFile, measureFile, contamFile] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const opt = (n) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const craftFile = opt('craft'), jsonOut = opt('json');

const scores = readFileSync(scoresFile, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
const key = JSON.parse(readFileSync(keyFile, 'utf8'));
const measure = JSON.parse(readFileSync(measureFile, 'utf8'));
const contam = JSON.parse(readFileSync(contamFile, 'utf8'));
const craft = craftFile && existsSync(craftFile) ? JSON.parse(readFileSync(craftFile, 'utf8')) : null;

const MODELS = ['fable', 'opus', 'sonnet', 'haiku'];
const EFFORTS = ['medium', 'high', 'xhigh', 'max'];
const parseRun = (id) => { const [task, cell, rep] = id.split('.'); const [model, effort] = cell.split('-'); return { task, cell, model, effort, rep }; };
const mean = (a) => a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN;
const sd = (a) => { const m = mean(a); return a.length > 1 ? Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)) : 0; };
const r2 = (x) => Math.round(x * 100) / 100;
const cellOrder = (a, b) => MODELS.indexOf(a.split('-')[0]) - MODELS.indexOf(b.split('-')[0]) || EFFORTS.indexOf(a.split('-')[1]) - EFFORTS.indexOf(b.split('-')[1]);

// --- runs: showings → quality ---
const runs = new Map(); // run id → { ...parsed, showings: [] }
for (const s of scores) {
  const id = key[s.label];
  if (!id) throw new Error(`score for unknown label ${s.label}`);
  if (!runs.has(id)) runs.set(id, { id, ...parseRun(id), showings: [] });
  runs.get(id).showings.push(s);
}
const tasks = [...new Set([...runs.values()].map((r) => r.task))].sort();
const cells = [...new Set([...runs.values()].map((r) => r.cell))].sort(cellOrder);
const taskMean = {};
for (const t of tasks) taskMean[t] = mean([...runs.values()].filter((r) => r.task === t).map((r) => mean(r.showings.map((s) => s.score))));
for (const r of runs.values()) { r.q = mean(r.showings.map((s) => s.score)); r.c = r.q - taskMean[r.task]; }

// --- judge noise: hidden duplicates ---
const dupPairs = [...runs.values()].filter((r) => r.showings.length > 1).map((r) => {
  const [a, b] = [...r.showings].sort((x, y) => x.at - y.at);
  return { run: r.id, first: a.score, second: b.score, d: b.score - a.score, hoursApart: r2((b.at - a.at) / 3.6e6) };
});
const judge = {
  pairs: dupPairs.length,
  meanAbsDiff: r2(mean(dupPairs.map((p) => Math.abs(p.d)))),
  exact: dupPairs.filter((p) => p.d === 0).length,
  withinOne: dupPairs.filter((p) => Math.abs(p.d) <= 1).length,
  meanShift: r2(mean(dupPairs.map((p) => p.d))),
  // one score's own sd, from pair differences: var(a−b) = 2σ²
  scoreSd: r2(Math.sqrt(mean(dupPairs.map((p) => p.d ** 2)) / 2)),
};

// --- run noise: the same cell on the same task ---
// Pooled (the root of the mean variance), not the mean of the sds: with three runs a group's sd is biased low.
// It includes the judge's own noise; what is left once that is taken out is the model's own attempt-to-attempt spread.
const groupVars = tasks.flatMap((t) => cells.map((c) => sd([...runs.values()].filter((r) => r.task === t && r.cell === c).map((r) => r.q)) ** 2));
const runNoise = r2(Math.sqrt(mean(groupVars)));
const modelNoise = r2(Math.sqrt(Math.max(0, mean(groupVars) - judge.scoreSd ** 2)));

// --- order drift ---
// The showing order was NOT one uniform shuffle: batches were appended as runs finished, so slow (high-effort) cells
// sit late. Raw early-vs-late means therefore mix drift with cell mix. Two cleaner reads, per task, in showing order:
// the residual against the same cell's OTHER runs on that task (removes the mix), and, overall, the duplicates
// (the same mock scored again later), which is the direct test of the judge drifting.
const drift = tasks.map((t) => {
  const ss = scores.filter((s) => s.task === t).sort((a, b) => a.pos - b.pos);
  const half = Math.floor(ss.length / 2);
  const resid = (s) => { const r = runs.get(key[s.label]); const others = [...runs.values()].filter((o) => o.task === t && o.cell === r.cell && o.id !== r.id); return s.score - mean(others.map((o) => o.q)); };
  return { task: t, showings: ss.length, tagged: ss.filter((s) => s.tags.length).length,
    firstHalf: r2(mean(ss.slice(0, half).map((s) => s.score))), secondHalf: r2(mean(ss.slice(half).map((s) => s.score))),
    residFirst: r2(mean(ss.slice(0, half).map(resid))), residSecond: r2(mean(ss.slice(half).map(resid))) };
});

// --- cost: every attempt the cell needed ---
const attempts = new Map(); // run id → [measure entries]
for (const m of measure) {
  const [, task, model, effort, rep] = m.run.split(':');
  const id = `${task}.${model}-${effort}.${rep}`;
  if (!attempts.has(id)) attempts.set(id, []);
  attempts.get(id).push(m);
}
for (const r of runs.values()) {
  const at = attempts.get(r.id) ?? [];
  r.attempts = at.length;
  r.output = at.reduce((s, m) => s + m.tokens.output, 0);
  r.fresh = at.reduce((s, m) => s + m.tokens.input + m.tokens.cacheWrite + m.tokens.output, 0);
  r.cacheRead = at.reduce((s, m) => s + m.tokens.cacheRead, 0);
  r.seconds = at.reduce((s, m) => s + (m.seconds ?? 0), 0);
  r.honoured = at.every((m) => m.honoured?.model && m.honoured?.effort);
  const c = contam.filter((x) => { const [, task, model, effort, rep] = x.run.split(':'); return `${task}.${model}-${effort}.${rep}` === r.id; });
  r.outside = c.flatMap((x) => x.findings).filter((f) => f.kind !== 'temp').map((f) => f.what);
}

// --- craft facts, when present (craft.mjs: run id → { desktop, phone } facts; the judge never saw them) ---
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor((s.length - 1) / 2)] : NaN; };
if (craft) for (const r of runs.values()) {
  const views = craft[r.id] ?? {};
  const all = Object.values(views);
  r.craft = all.length ? {
    errors: all.some((v) => v.pageErrors.length || v.consoleErrors.length),
    failedLoads: all.some((v) => v.failed.length || v.offLimits.length),
    blank: all.some((v) => v.blank),
    phoneOverflow: !!views.phone?.overflowX,
    fps: views[r.showings[0].viewport]?.fps ?? null, // at the viewport the judge saw it in
  } : null;
}

// --- per cell ---
const rng = (() => { let s = 0x9e3779b9; return () => ((s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) ^ Math.imul(s ^ (s >>> 13), 0x297a2d39), (s >>> 0) / 2 ** 32)); })();
const B = 4000;
const cellRuns = Object.fromEntries(cells.map((c) => [c, [...runs.values()].filter((r) => r.cell === c)]));
const boots = Object.fromEntries(cells.map((c) => {
  const byTask = tasks.map((t) => cellRuns[c].filter((r) => r.task === t));
  return [c, Array.from({ length: B }, () => mean(byTask.flatMap((rs) => Array.from({ length: Math.max(1, rs.length - 1) }, () => rs[Math.floor(rng() * rs.length)].c))))];
}));
const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const cellRows = cells.map((c) => {
  const rs = cellRuns[c];
  return {
    cell: c, runs: rs.length,
    mean: r2(mean(rs.map((r) => r.q))), centred: r2(mean(rs.map((r) => r.c))),
    lo: r2(pct(boots[c], 0.05)), hi: r2(pct(boots[c], 0.95)),
    good: rs.filter((r) => r.q >= 4).length, keep: rs.filter((r) => r.q >= 5).length, poor: rs.filter((r) => r.q <= 2).length,
    output: Math.round(mean(rs.map((r) => r.output))), fresh: Math.round(mean(rs.map((r) => r.fresh))), minutes: r2(mean(rs.map((r) => r.seconds)) / 60),
    retries: rs.reduce((s, r) => s + Math.max(0, r.attempts - 1), 0), notHonoured: rs.filter((r) => !r.honoured).length,
  };
});
const best = cellRows.reduce((a, b) => (b.centred > a.centred ? b : a)).cell;
for (const row of cellRows) row.pAtLeastBest = row.cell === best ? 1 : r2(boots[row.cell].filter((x, i) => x >= boots[best][i]).length / B);

// --- per task × cell ---
const taskCell = Object.fromEntries(tasks.map((t) => [t, Object.fromEntries(cells.map((c) => [c, r2(mean(cellRuns[c].filter((r) => r.task === t).map((r) => r.q)))]))]));

// --- per model: effort trend ---
const effortTrend = MODELS.map((m) => ({ model: m, ...Object.fromEntries(EFFORTS.map((e) => [e, cellRows.find((r) => r.cell === `${m}-${e}`)?.centred ?? null])) }));

// --- tags over tagged showings, per cell ---
const tagCodes = [...new Set(scores.flatMap((s) => s.tags))].sort();
const tagRows = cells.map((c) => {
  const ss = cellRuns[c].flatMap((r) => r.showings).filter((s) => s.tags.length);
  return { cell: c, tagged: ss.length, ...Object.fromEntries(tagCodes.map((t) => [t, ss.length ? r2(ss.filter((s) => s.tags.includes(t)).length / ss.length) : null])) };
});

const craftRows = craft ? cells.map((c) => {
  const rs = cellRuns[c].filter((r) => r.craft);
  return { cell: c, checked: rs.length, errors: rs.filter((r) => r.craft.errors).length, failedLoads: rs.filter((r) => r.craft.failedLoads).length,
    blank: rs.filter((r) => r.craft.blank).length, phoneOverflow: rs.filter((r) => r.craft.phoneOverflow).length,
    medianFps: median(rs.map((r) => r.craft.fps).filter((x) => x != null)) };
}) : null;
const craftVsScore = craft ? (() => {
  const rs = [...runs.values()].filter((r) => r.craft);
  const withErr = rs.filter((r) => r.craft.errors), without = rs.filter((r) => !r.craft.errors);
  return { withErrors: withErr.length, centredWithErrors: r2(mean(withErr.map((r) => r.c))), centredWithout: r2(mean(without.map((r) => r.c))) };
})() : null;

const report = { judge, runNoise, modelNoise, drift, best, craft: craftRows, craftVsScore, cells: cellRows, taskCell, effortTrend, tagCodes, tags: tagRows,
  outside: [...runs.values()].filter((r) => r.outside.length).map((r) => ({ run: r.id, what: r.outside })),
  runs: [...runs.values()].map(({ showings, ...r }) => ({ ...r, scores: showings.map((s) => s.score), tags: showings.map((s) => s.tags) })) };
if (jsonOut) writeFileSync(jsonOut, JSON.stringify(report, null, 1));

// --- markdown ---
const out = [];
const table = (head, rows) => { out.push(`| ${head.join(' | ')} |`, `|${head.map(() => ' --- ').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`), ''); };
out.push('## Noise floors', '',
  `- **Judge:** ${judge.pairs} mocks were shown twice. The two scores were identical ${judge.exact} times and within one point ${judge.withinOne} times; mean |difference| ${judge.meanAbsDiff}, mean drift ${judge.meanShift}. One score's own spread: ±${judge.scoreSd}.`,
  `- **Run:** the same cell on the same task, three attempts, has a pooled spread of ±${runNoise}. That includes the judge's own noise; the model's attempt-to-attempt spread alone is about ±${modelNoise}.`, '');
out.push('## Cells (task-centred score; 90% interval by bootstrap)', '');
table(['Cell', 'Mean', 'Centred', '90%', 'P(≥ best)', '≥4', '5', '≤2', 'Output tok', 'Fresh tok', 'Min', 'Retries'],
  cellRows.map((r) => [r.cell === best ? `**${r.cell}**` : r.cell, r.mean, r.centred, `${r.lo} … ${r.hi}`, r.pAtLeastBest, `${r.good}/${r.runs}`, r.keep, r.poor, r.output.toLocaleString('en'), r.fresh.toLocaleString('en'), r.minutes, r.retries]));
out.push('## Effort trend per model (centred)', '');
table(['Model', ...EFFORTS], effortTrend.map((r) => [r.model, ...EFFORTS.map((e) => r[e] ?? '—')]));
out.push('## Per task (mean of three runs)', '');
table(['Cell', ...tasks.map((t) => t.replace('v-', ''))], cells.map((c) => [c, ...tasks.map((t) => taskCell[t][c])]));
out.push('## Scoring order', '', `Batches were appended as runs finished, so slow cells sit late and raw halves mix drift with cell mix. The residual (score minus the same cell's other runs on that task) removes the mix. The direct drift test is the duplicates: the same mock scored later moved by ${judge.meanShift} on average.`, '');
table(['Task', 'Showings', 'Tagged', 'Raw 1st half', 'Raw 2nd half', 'Residual 1st', 'Residual 2nd'], drift.map((d) => [d.task, d.showings, d.tagged, d.firstHalf, d.secondHalf, d.residFirst, d.residSecond]));
out.push('## Tags (share of tagged showings)', '');
table(['Cell', 'Tagged', ...tagCodes], tagRows.map((r) => [r.cell, r.tagged, ...tagCodes.map((t) => r[t] ?? '—')]));
if (craftRows) {
  out.push('## Craft facts (headless, never shown to the judge)', '', `Runs with a page or console error: ${craftVsScore.withErrors}; their task-centred score ${craftVsScore.centredWithErrors} against ${craftVsScore.centredWithout} for the rest. Frame rate is headless software rendering, comparable between mocks only.`, '');
  table(['Cell', 'Checked', 'Errors', 'Failed loads', 'Blank', 'Phone overflow', 'Median fps'], craftRows.map((r) => [r.cell, r.checked, r.errors, r.failedLoads, r.blank, r.phoneOverflow, r.medianFps]));
}
out.push('## Runs that looked outside their folder (not temp scratch)', '', ...report.outside.map((o) => `- ${o.run}: ${o.what.join(', ')}`), '');
console.log(out.join('\n'));
