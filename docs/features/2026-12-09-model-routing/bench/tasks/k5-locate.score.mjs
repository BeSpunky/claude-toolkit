#!/usr/bin/env node
// Usage: node k5-locate.score.mjs <answer-file>   -> prints JSON {score, max, per:[...]}
// Script scorer for k5-locate. A question scores 1 when the path matches exactly and the cited range
// intersects the accepted range AND the cited range is not more than 2x the accepted span (+10 lines).
// 0.5 when the path matches and the cited range intersects only the lenient range (or is too broad).
import { readFileSync } from 'node:fs';
const KEY = {
  Q1: { path: 'tools/check-descriptions/check.mjs', core: [31, 52], lenient: [31, 52] },
  Q2: { path: 'tools/check-release-invariants/rules.cjs', core: [81, 102], lenient: [70, 102] },
  Q3: { path: 'tools/test-layers/run.mjs', core: [75, 76], lenient: [73, 79] },
  Q4: { path: 'plugins/workflow/hooks/checkpoint-on-compact.sh', core: [99, 106], lenient: [59, 106] },
};
const text = readFileSync(process.argv[2], 'utf8');
const per = [];
for (const [q, k] of Object.entries(KEY)) {
  const m = new RegExp(`^\\s*${q}\\s*:\\s*\`?([^\\s:\`]+):(\\d+)\\s*(?:-|–|to)\\s*(\\d+)`, 'mi').exec(text) ??
            new RegExp(`^\\s*${q}\\s*:\\s*\`?([^\\s:\`]+):(\\d+)\`?\\s*$`, 'mi').exec(text);
  if (!m) { per.push({ q, score: 0, why: 'no parsable answer' }); continue; }
  const path = m[1].replace(/^\.\//, ''), a = Number(m[2]), b = Number(m[3] ?? m[2]);
  const hit = (r) => a <= r[1] && b >= r[0];
  const span = (r) => r[1] - r[0] + 1;
  let score = 0, why = '';
  if (path !== k.path) why = `path ${path} != ${k.path}`;
  else if (hit(k.core) && b - a + 1 <= 2 * span(k.core) + 10) { score = 1; why = 'ok'; }
  else if (hit(k.lenient) && b - a + 1 <= 2 * span(k.lenient) + 10) { score = 0.5; why = 'lenient range only'; }
  else why = `lines ${a}-${b} outside ${k.lenient.join('-')} or too broad`;
  per.push({ q, score, why });
}
console.log(JSON.stringify({ score: per.reduce((s, x) => s + x.score, 0), max: 4, per }, null, 2));
