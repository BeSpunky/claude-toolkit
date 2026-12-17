#!/usr/bin/env node
// Bundles finished visual-bench runs into the judge page's folder, BLIND.
//
// Each run's workspace (index.html and anything beside it) is copied to <out>/m/<label>/ under a random label.
// The page gets manifest.json: per task, its prompt text and the order the judge sees the mocks in, with about
// 10% hidden duplicates placed well after their first showing (they measure the judge's own consistency).
// The label → run key is written OUTSIDE <out>, so nothing the page serves can unblind the judge.
// A mock that still names a model, an effort, a run id or the bench's paths is refused and reported.
//
// --append adds the runs finished since the last bundle into the same <out-dir> and <key-file>: a mock already bundled
// keeps its label and its place in its task's order, and the new ones (with their own duplicates) join at the end of it.
// The judge page keys a score by mock and showing, never by position, so scores given to an earlier batch stay valid.
//
// Every bundled mock's index.html carries one added line, KEY_BRIDGE: it hands the judge page each key pressed inside
// the mock, so the page's shortcuts work wherever focus is. The page usually cannot listen inside a mock (another
// origin) and cannot reliably take focus back out of one. It is applied to every mock in <out-dir> on each run,
// idempotently, so mocks bundled before it existed get it too. It changes nothing a mock shows.
//
// --finished=<file> names the run ids (one per line) known to be finished; without it every run with an index.html counts,
// which is only safe once nothing is still running (a run in progress may have a half-written page).
//
// Usage: node tools/model-bench/visual/bundle.mjs <runs-dir> <tasks-dir> <out-dir> <key-file> [--dup=0.1] [--append] [--finished=<file>]
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { randomInt } from 'node:crypto';

const pos = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const flag = (n, d) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split('=')[1] ?? d;
const [runsDir, tasksDir, outDir, keyFile] = pos;
if (!keyFile) {
  console.error('usage: bundle.mjs <runs-dir> <tasks-dir> <out-dir> <key-file> [--dup=0.1]');
  process.exit(2);
}
const dupShare = Number(flag('dup', '0.1'));

// What would tell the judge who made a mock. Words that a design may legitimately use (e.g. "max-width") are
// matched as whole words in their bench sense only.
const TELLS = [/\b(fable|opus|sonnet|haiku|claude|anthropic|chatgpt|gpt-\d|gemini)\b/i, /\bxhigh\b/i,
  // "effort" alone is an ordinary word in a design (a plane's climb effort); only its bench sense tells.
  /\beffort\s*[:=]\s*["']?(low|medium|high|max)\b|\b(low|medium|high|max)[- ]effort\b/i,
  /scratchpad|\/runs\/|bench:/i];
const TEXT = new Set(['.html', '.htm', '.js', '.mjs', '.css', '.svg', '.json', '.txt', '.md']);

const finishedFile = flag('finished');
const finished = finishedFile && new Set(readFileSync(finishedFile, 'utf8').split('\n').map((l) => l.trim()).filter(Boolean));
const runs = JSON.parse(readFileSync(join(runsDir, 'matrix.json'), 'utf8'));
const byTask = Object.groupBy(runs, (r) => r.task);
const label = (used) => { let l; do l = Array.from({ length: 4 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[randomInt(31)]).join(''); while (used.has(l)); used.add(l); return l; };
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const files = (d) => readdirSync(d, { recursive: true }).map((f) => join(d, f)).filter((f) => statSync(f).isFile());

const append = process.argv.includes('--append');
const key = append ? JSON.parse(readFileSync(keyFile, 'utf8')) : {};
const before = append ? JSON.parse(readFileSync(join(outDir, 'manifest.json'), 'utf8')) : { tasks: [] };
const labelOf = Object.fromEntries(Object.entries(key).map(([l, run]) => [run, l]));
if (!append && existsSync(join(outDir, 'm'))) rmSync(join(outDir, 'm'), { recursive: true });
mkdirSync(join(outDir, 'm'), { recursive: true });
const used = new Set(Object.keys(key));
const refused = [];
const KEY_BRIDGE = '<script data-key-bridge="2">addEventListener("keydown",function(e){if(parent!==window)parent.postMessage({keyBridge:{key:e.key,code:e.code,shiftKey:e.shiftKey,metaKey:e.metaKey,ctrlKey:e.ctrlKey,altKey:e.altKey,repeat:e.repeat}},"*")},true)</script>';
// Writes the current KEY_BRIDGE into a mock page, replacing any earlier version of it. True when the page changed.
function bridgeKeys(page) {
  const html = readFileSync(page, 'utf8');
  const bare = html.replace(/<script data-key-bridge[^>]*>[^<]*<\/script>/g, '');
  const at = bare.search(/<head[^>]*>/i);
  const next = at < 0 ? KEY_BRIDGE + bare : bare.replace(/<head[^>]*>/i, (h) => h + KEY_BRIDGE);
  if (next === html) return false;
  writeFileSync(page, next);
  return true;
}
const missing = [];
const manifest = { built: new Date().toISOString(), tasks: [] };

for (const [taskId, taskRuns] of Object.entries(byTask)) {
  const task = JSON.parse(readFileSync(join(tasksDir, `${taskId}.json`), 'utf8'));
  const labels = [];
  for (const run of taskRuns) {
    if (labelOf[run.id] || (finished && !finished.has(run.id))) continue; // bundled by an earlier batch: label, files and place unchanged
    const ws = join(run.runDir, 'workspace');
    if (!existsSync(join(ws, 'index.html')) || statSync(join(ws, 'index.html')).size === 0) { missing.push(run.id); continue; }
    const tells = [];
    for (const f of files(ws)) {
      if (!TEXT.has(extname(f).toLowerCase())) continue;
      const text = readFileSync(f, 'utf8');
      for (const re of [...TELLS, new RegExp(run.id.replace(/\./g, '\\.'))]) {
        const m = text.match(re);
        if (m) tells.push(`${f.slice(ws.length + 1)}: "${text.slice(Math.max(0, m.index - 40), m.index + 40).replace(/\s+/g, ' ')}"`);
      }
    }
    if (tells.length) { refused.push({ run: run.id, tells }); continue; }
    const l = label(used);
    cpSync(ws, join(outDir, 'm', l), { recursive: true });
    key[l] = run.id;
    labels.push(l);
  }
  // Order: every mock once, shuffled; then ~dupShare of them again, each at least 8 places after its first showing.
  const kept = before.tasks.find((t) => t.id === taskId)?.order ?? [];
  const order = [...kept, ...shuffle([...labels])];
  for (const l of shuffle([...labels]).slice(0, Math.round(labels.length * dupShare))) {
    const first = order.indexOf(l);
    const from = Math.min(order.length, first + 8);
    order.splice(from + randomInt(order.length - from + 1), 0, l);
  }
  const prompt = readFileSync(join(tasksDir, `${taskId}.prompt.md`), 'utf8');
  manifest.tasks.push({ id: taskId, title: task.title ?? taskId, kind: task.kind_label ?? '', viewport: task.viewport ?? 'desktop', prompt, order });
}
manifest.tasks.sort((a, b) => a.id.localeCompare(b.id));
let bridged = 0;
for (const l of readdirSync(join(outDir, 'm'))) if (bridgeKeys(join(outDir, 'm', l, 'index.html'))) bridged++;
writeFileSync(join(outDir, 'manifest.json'), JSON.stringify(manifest));
mkdirSync(dirname(keyFile), { recursive: true });
writeFileSync(keyFile, JSON.stringify(key, null, 1));

const n = Object.keys(key).length;
console.log(`${append ? 'appended ' + (n - Object.keys(labelOf).length) + '; ' : ''}bundled ${n} mocks into ${manifest.tasks.length} tasks; ${manifest.tasks.reduce((s, t) => s + t.order.length, 0)} showings incl. duplicates`);
if (bridged) console.log(`key bridge written to ${bridged} mocks`);
if (missing.length) console.log(`no index.html yet: ${missing.length} runs${process.argv.includes('--list-missing') ? '\n  ' + missing.join(' ') : ' (--list-missing names them)'}`);
if (refused.length) {
  console.log(`REFUSED (${refused.length}) — would unblind the judge:`);
  for (const r of refused) console.log(`  ${r.run}\n    ${r.tells.slice(0, 3).join('\n    ')}`);
  process.exitCode = 1;
}
