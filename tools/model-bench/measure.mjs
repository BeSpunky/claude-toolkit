#!/usr/bin/env node
// Measures bench runs from a Claude Code session's subagent transcripts.
//
// A bench run is a subagent whose description starts with "bench:" (e.g. "bench:k1-review:sonnet:high:r1").
// For each, it reports what ACTUALLY ran — the model and effort recorded on every assistant turn, not the
// requested ones — plus tokens by type, turns and wall time. Usage is deduplicated by message.id, because a
// streamed message is written to the transcript more than once.
//
// Usage: node tools/model-bench/measure.mjs <session-subagents-dir> [--prefix=bench:] [--json]

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const dir = args.find((a) => !a.startsWith('--'));
const prefix = (args.find((a) => a.startsWith('--prefix=')) ?? '--prefix=bench:').slice('--prefix='.length);
const asJson = args.includes('--json');
if (!dir) {
  console.error('usage: measure.mjs <session-subagents-dir> [--prefix=bench:] [--json]');
  process.exit(2);
}

function measure(jsonlPath) {
  const seen = new Map();
  const models = new Set();
  const efforts = new Set();
  let first = null;
  let last = null;
  for (const line of readFileSync(jsonlPath, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    let entry;
    try { entry = JSON.parse(line); } catch { continue; }
    // Only a run's own messages keep its time: context entries written ahead of the first one carry an older timestamp.
    const t = (entry.type === 'user' || entry.type === 'assistant') && entry.timestamp && Date.parse(entry.timestamp);
    if (t) { first = first === null ? t : Math.min(first, t); last = last === null ? t : Math.max(last, t); }
    if (entry.type !== 'assistant' || !entry.message?.usage) continue;
    if (entry.message.model && entry.message.model !== '<synthetic>') models.add(entry.message.model);
    if (entry.effort) efforts.add(entry.effort);
    seen.set(entry.message.id ?? entry.uuid, entry.message.usage);
  }
  const sum = { input: 0, output: 0, cacheWrite: 0, cacheRead: 0 };
  for (const u of seen.values()) {
    sum.input += u.input_tokens ?? 0;
    sum.output += u.output_tokens ?? 0;
    sum.cacheWrite += u.cache_creation_input_tokens ?? 0;
    sum.cacheRead += u.cache_read_input_tokens ?? 0;
  }
  return {
    models: [...models],
    efforts: [...efforts],
    turns: seen.size,
    tokens: sum,
    total: sum.input + sum.output + sum.cacheWrite + sum.cacheRead,
    seconds: first !== null ? Math.round((last - first) / 1000) : null,
  };
}

const rows = [];
for (const name of readdirSync(dir).filter((f) => f.endsWith('.meta.json')).sort()) {
  const meta = JSON.parse(readFileSync(join(dir, name), 'utf8'));
  if (!meta.description?.startsWith(prefix)) continue;
  const [, task, model, effort, rep] = meta.description.split(':');
  const ran = measure(join(dir, name.replace(/\.meta\.json$/, '.jsonl')));
  rows.push({
    run: meta.description,
    task, requested: { model, effort }, rep,
    ...ran,
    honoured: { model: ran.models.every((m) => m.includes(model)), effort: ran.efforts.every((e) => e === effort) },
    finished: meta.finished ?? null,
  });
}

if (asJson) {
  console.log(JSON.stringify(rows, null, 2));
} else {
  const m = (n) => (n / 1e6).toFixed(2) + 'M';
  for (const r of rows) {
    console.log([r.run.padEnd(40), r.models.join('+').padEnd(20), (r.efforts.join('+') || '?').padEnd(8),
      `turns ${r.turns}`.padEnd(10), `total ${m(r.total)}`.padEnd(14), `out ${m(r.tokens.output)}`.padEnd(12),
      `${r.seconds}s`.padEnd(7), r.honoured.model && r.honoured.effort ? 'honoured' : 'NOT HONOURED'].join(' '));
  }
}
