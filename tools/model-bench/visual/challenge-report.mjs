#!/usr/bin/env node
// The challenger round's numbers: the judge's picks, unblinded by the key. Numbers only; the decision is the user's.
//
// A pair is a WIN when the judge picked the challenger's side, a LOSS when they picked the incumbent's, a TIE on
// "about the same". Win rate is wins / (wins + losses): ties say nothing about which is better, so they are counted
// and shown but left out of the rate, with a Wilson 95% interval (it stays inside 0..1 and honest at small n).
// Each task's line carries the incumbent's known first-round score on the mocks it was paired with.
// The interval's verdict is computed from unrounded bounds (a lower end of 0.4999 is not "above 50%"): `ahead` when the
// whole interval sits above 50%, `behind` when it sits below, else `inconclusive`. It informs; the decision is the user's.
// Where a pair has two picks (an undo and redo, a re-judging) the latest wins. A pair with no pick is unjudged.
//
// Usage: node tools/model-bench/visual/challenge-report.mjs <picks.jsonl|picks.json> <challenge-key.json> [--json=<out.json>]
//   picks: one {pairId, pick: 'a'|'b'|'same', at, …} per line, or a JSON array of them.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const wilson = (wins, n, z = 1.96) => {
  if (!n) return [NaN, NaN];
  const p = wins / n, d = 1 + z * z / n, c = p + z * z / (2 * n), m = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n));
  return [(c - m) / d, (c + m) / d];
};
const r2 = (x) => Math.round(x * 100) / 100;
const pct = (x) => Number.isNaN(x) ? '–' : `${Math.round(x * 100)}%`;

export function report(picks, key) {
  const latest = new Map();
  let unknown = 0, invalid = 0;
  for (const p of picks) {
    if (!key[p.pairId]) { unknown++; continue; }
    if (!['a', 'b', 'same'].includes(p.pick)) { invalid++; continue; }
    if (!latest.has(p.pairId) || (p.at ?? 0) >= (latest.get(p.pairId).at ?? 0)) latest.set(p.pairId, p);
  }
  const tally = () => ({ pairs: 0, win: 0, tie: 0, loss: 0, unjudged: 0, incumbentScores: [] });
  const tasks = {}, overall = tally();
  for (const [id, k] of Object.entries(key)) {
    const t = (tasks[k.task] ??= tally()), pick = latest.get(id)?.pick;
    for (const x of [t, overall]) {
      x.pairs++;
      if (!pick) { x.unjudged++; continue; }
      x[pick === 'same' ? 'tie' : pick === k.challengerSide ? 'win' : 'loss']++;
      x.incumbentScores.push(k.incumbentScore);
    }
  }
  const finish = (x) => {
    const decisive = x.win + x.loss, [lo, hi] = wilson(x.win, decisive);
    return { pairs: x.pairs, judged: x.pairs - x.unjudged, win: x.win, tie: x.tie, loss: x.loss, unjudged: x.unjudged,
      winRate: decisive ? r2(x.win / decisive) : null, ci95: [r2(lo), r2(hi)],
      verdict: !decisive ? 'inconclusive' : lo > 0.5 ? 'ahead' : hi < 0.5 ? 'behind' : 'inconclusive',
      incumbentMeanScore: x.incumbentScores.length ? r2(x.incumbentScores.reduce((s, v) => s + v, 0) / x.incumbentScores.length) : null };
  };
  return { unknownPicks: unknown, invalidPicks: invalid, overall: finish(overall), tasks: Object.fromEntries(Object.entries(tasks).sort().map(([t, x]) => [t, finish(x)])) };
}

export function render(r) {
  const row = (name, x) => `| ${name} | ${x.win} | ${x.tie} | ${x.loss} | ${x.unjudged ? x.unjudged : ''} | ${x.winRate === null ? '–' : pct(x.winRate)} | ${x.winRate === null ? '–' : `${pct(x.ci95[0])}–${pct(x.ci95[1])}`} | ${x.incumbentMeanScore ?? '–'} |`;
  return [
    '| Task | Challenger wins | Ties | Challenger losses | Unjudged | Win rate (ties out) | 95% interval (Wilson) | Incumbent’s first-round score on these (1–5) |',
    '|---|---|---|---|---|---|---|---|',
    ...Object.entries(r.tasks).map(([t, x]) => row(t, x)),
    row('**all tasks**', r.overall),
    '', `Overall, the challenger is **${r.overall.verdict}** (${{ ahead: 'the whole 95% interval is above 50%', behind: 'the whole 95% interval is below 50%', inconclusive: 'the 95% interval straddles 50%, or nothing was judged' }[r.overall.verdict]}), over ${r.overall.win + r.overall.loss} decisive pairs.`,
    `Win rate = wins ÷ (wins + losses). A pair is judged once; the latest pick stands.${r.unknownPicks ? ` ${r.unknownPicks} picks named a pair not in the key and were ignored.` : ''}${r.invalidPicks ? ` ${r.invalidPicks} picks had no valid value (a, b or same) and were ignored.` : ''}`,
  ].join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const pos = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const jsonOut = process.argv.find((a) => a.startsWith('--json='))?.slice(7);
  if (pos.length < 2) { console.error('usage: challenge-report.mjs <picks.jsonl|picks.json> <challenge-key.json> [--json=<out.json>]'); process.exit(2); }
  const raw = readFileSync(pos[0], 'utf8').trim();
  const picks = raw.startsWith('[') ? JSON.parse(raw) : raw.split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const r = report(picks, JSON.parse(readFileSync(pos[1], 'utf8')));
  console.log(render(r));
  if (jsonOut) writeFileSync(jsonOut, JSON.stringify(r, null, 1));
}
