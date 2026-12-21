#!/usr/bin/env node
// Tests for the visual bench's challenger round (Node only): the key bridge module, challenge.mjs's pairing and
// blinding, challenge-report.mjs's numbers, and that bundle.mjs still bundles with the shared modules.
//   node tools/model-bench/visual/test/run.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, cpSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { KEY_BRIDGE, withKeyBridge, bridgeKeys } from '../lib/key-bridge.mjs';
import { report, wilson } from '../challenge-report.mjs';

const here = dirname(fileURLToPath(import.meta.url)), visual = join(here, '..');
const node = (script, args) => spawnSync(process.execPath, [join(visual, script), ...args], { encoding: 'utf8' });

// ---- the key bridge ----
test('key bridge: one copy, first in <head>, idempotent, replaces an older version', () => {
  const page = '<!doctype html><html><head><title>x</title></head><body>hi</body></html>';
  const once = withKeyBridge(page);
  assert.equal(once.split('data-key-bridge').length - 1, 1);
  assert.ok(once.includes('<head>' + KEY_BRIDGE));
  assert.equal(withKeyBridge(once), once);
  const old = page.replace('<head>', '<head><script data-key-bridge="1">old()</script>');
  assert.equal(withKeyBridge(old), once);
  assert.ok(withKeyBridge('<p>no head</p>').startsWith(KEY_BRIDGE)); // a page with no <head> still gets it
  const dir = mkdtempSync(join(tmpdir(), 'kb-')), f = join(dir, 'index.html');
  writeFileSync(f, page);
  assert.equal(bridgeKeys(f), true); assert.equal(bridgeKeys(f), false);
  rmSync(dir, { recursive: true });
});

test('only one KEY_BRIDGE copy exists in the tools', () => {
  for (const f of ['bundle.mjs', 'challenge.mjs']) assert.ok(!readFileSync(join(visual, f), 'utf8').includes('data-key-bridge'), f);
});

// ---- fixture: one round, one plan, two cells (the incumbent's and the challenger's) ----
const TASKS = Array.from({ length: 12 }, (_, i) => `v-task${i}`);
function fixture({ leak, incLeak, chModel = 'fable', chRuns: chCount = 3, incRuns: incCount = 3 } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'chal-'));
  const tasks = join(root, 'tasks'), runs = join(root, 'runs'), site = join(root, 'site'), keyFile = join(root, 'keys', 'ck.json');
  mkdirSync(tasks); mkdirSync(runs);
  const page = (txt) => `<!doctype html><html><head><title>${txt}</title></head><body><h1>${txt}</h1><p style="max-width:40ch">a design</p></body></html>`;
  const all = [];
  const add = (t, model, effort, r, html) => {
    const id = `${t}.${model}-${effort}.r${r}`, runDir = join(runs, id);
    mkdirSync(join(runDir, 'workspace'), { recursive: true });
    writeFileSync(join(runDir, 'workspace', 'index.html'), html);
    writeFileSync(join(runDir, 'workspace', 'app.js'), 'const x = 1;');
    all.push({ id, task: t, model, effort, rep: `r${r}`, runDir });
  };
  for (const t of TASKS) {
    writeFileSync(join(tasks, `${t}.json`), JSON.stringify({ title: `Task ${t}`, kind_label: 'kind', viewport: t === 'v-task1' ? 'phone' : 'desktop' }));
    writeFileSync(join(tasks, `${t}.prompt.md`), `Make ${t}.\n\n- one\n- two`);
    for (let r = 1; r <= incCount; r++) add(t, 'opus', 'medium', r, page(incLeak && t === 'v-task0' && r === 1 ? 'INC by Opus' : `INC ${t} ${r}`));
    for (let r = 1; r <= chCount; r++) add(t, chModel, 'high', r, page(leak && t === 'v-task0' && r === 1 ? (leak === true ? 'made by Opus' : leak) : `CHAL ${t} ${r}`));
  }
  writeFileSync(join(runs, 'matrix.json'), JSON.stringify(all));
  return { root, runs, site, keyFile, args: [runs, tasks, site, keyFile] };
}

// ---- challenge.mjs ----
test('challenge.mjs: pairs every challenger run with an incumbent run, blind, sides random, key right', () => {
  const f = fixture();
  const r = node('challenge.mjs', f.args);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const man = JSON.parse(readFileSync(join(f.site, 'manifest.json'), 'utf8')), key = JSON.parse(readFileSync(f.keyFile, 'utf8'));
  assert.equal(man.pairs.length, TASKS.length * 3);
  assert.match(r.stdout, /fable-high against opus-medium: 36 pairs/);
  assert.equal(man.tasks.length, TASKS.length);
  assert.ok(man.tasks.every((t) => t.prompt.startsWith('Make ') && t.viewport));
  assert.equal(man.tasks.find((t) => t.id === 'v-task1').viewport, 'phone');
  assert.deepEqual(Object.keys(man.pairs[0]).sort(), ['a', 'b', 'id', 'task']);
  assert.equal(new Set(man.pairs.map((p) => p.id)).size, man.pairs.length);

  const dirs = readdirSync(join(f.site, 'm'));
  assert.equal(dirs.length, 2 * man.pairs.length); // only paired runs are served, each once
  assert.equal(new Set(man.pairs.flatMap((p) => [p.a, p.b])).size, 2 * man.pairs.length, 'no label repeats: a mock shown twice would tell its side');
  assert.deepEqual(new Set(dirs), new Set(man.pairs.flatMap((p) => [p.a, p.b])), 'the served mocks are exactly the paired ones');
  let chOnA = 0;
  for (const p of man.pairs) {
    const k = key[p.id];
    assert.equal(k.task, p.task);
    assert.ok(k.challenger.includes('.fable-high.') && k.incumbent.includes('.opus-medium.'));
    assert.equal(k.incumbent.split('.')[0], p.task); assert.equal(k.challenger.split('.')[0], p.task);
    const side = k.challengerSide; // the side the key names holds the challenger's page
    const html = (l) => readFileSync(join(f.site, 'm', l, 'index.html'), 'utf8');
    assert.ok(html(p[side]).includes('CHAL'), 'the challenger side shows the challenger mock');
    assert.ok(html(p[side === 'a' ? 'b' : 'a']).includes('INC'), 'the other side shows the incumbent mock');
    if (side === 'a') chOnA++;
    assert.ok(!('incumbentScore' in k));
  }
  assert.ok(chOnA > 6 && chOnA < 30, `sides should be random (challenger on A in ${chOnA} of ${man.pairs.length})`);
  // a task's challenger runs meet distinct incumbent runs, never one twice
  for (const t of TASKS) {
    const inc = Object.values(key).filter((k) => k.task === t).map((k) => k.incumbent);
    assert.equal(inc.length, 3);
    assert.equal(new Set(inc).size, inc.length);
  }
});

test('challenge.mjs: fewer incumbent runs than challenger runs leaves the extras unpaired, never reusing an incumbent', () => {
  const f = fixture({ incRuns: 2 });
  const r = node('challenge.mjs', f.args);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(JSON.parse(readFileSync(join(f.site, 'manifest.json'), 'utf8')).pairs.length, TASKS.length * 2);
  assert.match(r.stdout, /v-task2\.fable-high\.r\d: no unused opus-medium run left in v-task2, left unpaired/);
});

test('challenge.mjs: reads no earlier round — the incumbent runs come from the same dir, and extra flags are not needed', () => {
  const src = readFileSync(join(visual, 'challenge.mjs'), 'utf8');
  assert.ok(!/round1|scores\.jsonl/.test(src.replace(/\/\/.*$/gm, '')));
});

test('challenge.mjs: nothing served tells who made a mock; the key is outside the site; bridge on every mock', () => {
  const f = fixture();
  assert.equal(node('challenge.mjs', f.args).status, 0);
  const all = readdirSync(f.site, { recursive: true });
  assert.ok(!all.some((n) => /opus|fable|sonnet|key/i.test(n)), 'no file name tells');
  const served = all.map((n) => join(f.site, n)).filter((p) => /\.(html|json|js)$/.test(p));
  for (const p of served) assert.ok(!/fable-high|opus-medium|\.r[123]\b|"challenger/.test(readFileSync(p, 'utf8').replace(/<h1>[^<]*<\/h1>|<title>[^<]*<\/title>/g, '')), p);
  for (const l of readdirSync(join(f.site, 'm'))) assert.equal(readFileSync(join(f.site, 'm', l, 'index.html'), 'utf8').split('data-key-bridge').length - 1, 1);
  const bad = node('challenge.mjs', [...f.args.slice(0, 2), f.site, join(f.site, 'key.json'), ...f.args.slice(4)]);
  assert.equal(bad.status, 2); // a key inside the served folder is refused
});

test('challenge.mjs: a mock naming its maker is refused, loudly, and left out', () => {
  const f = fixture({ leak: true });
  const r = node('challenge.mjs', f.args);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /REFUSED \(1\)[\s\S]*v-task0\.fable-high\.r1/);
  const man = JSON.parse(readFileSync(join(f.site, 'manifest.json'), 'utf8'));
  assert.equal(man.pairs.length, TASKS.length * 3 - 1); // the refused challenger run costs its partner nothing else
  assert.ok(!readdirSync(join(f.site, 'm'), { recursive: true }).some((n) => n.endsWith('.html') && /Opus/.test(readFileSync(join(f.site, 'm', n), 'utf8'))));
});

test('challenge.mjs: a mock naming the challenger model itself is refused, even a name the fixed list lacks', () => {
  const f = fixture({ chModel: 'zephyr', leak: 'drawn by Zephyr' });
  const r = node('challenge.mjs', f.args);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /REFUSED \(1\)[\s\S]*v-task0\.zephyr-high\.r1/);
});

test('challenge.mjs: a refused incumbent costs no pair while another clean one is free, and is never served', () => {
  const f = fixture({ incLeak: true });
  const r = node('challenge.mjs', f.args);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /REFUSED \(1\)[\s\S]*v-task0\.opus-medium\.r1/);
  const key = JSON.parse(readFileSync(f.keyFile, 'utf8'));
  assert.ok(!Object.values(key).some((k) => k.incumbent === 'v-task0.opus-medium.r1'));
  assert.equal(Object.values(key).filter((k) => k.task === 'v-task0').length, 2); // two clean incumbents left, two pairs
  assert.equal(readdirSync(join(f.site, 'm')).length, 2 * Object.keys(key).length);
});

test('challenge.mjs: refuses a missing incumbent, or a dir with more than two cells', () => {
  const f = fixture();
  assert.equal(node('challenge.mjs', [...f.args, '--incumbent=fable-high']).status, 0); // the roles follow the flag: opus becomes the challenger
  const mixed = JSON.parse(readFileSync(join(f.args[0], 'matrix.json'), 'utf8')); mixed[0].model = 'sonnet'; // a third cell
  writeFileSync(join(f.args[0], 'matrix.json'), JSON.stringify(mixed));
  assert.equal(node('challenge.mjs', f.args).status, 2);
  assert.equal(node('challenge.mjs', [...f.args, '--incumbent=nobody-low']).status, 2); // an incumbent the dir does not hold
});

// ---- challenge-report.mjs ----
test('wilson: known values', () => {
  const [lo, hi] = wilson(8, 10);
  assert.ok(Math.abs(lo - 0.490) < 0.005 && Math.abs(hi - 0.943) < 0.005, `${lo} ${hi}`);
  assert.deepEqual(wilson(0, 0).map(Number.isNaN), [true, true]);
  const [l2, h2] = wilson(10, 10); assert.ok(h2 <= 1 && l2 > 0.7);
});

test('challenge-report: wins, ties, losses, unjudged, latest pick wins, no score column', () => {
  const key = {
    p1: { task: 'T1', challengerSide: 'a' }, p2: { task: 'T1', challengerSide: 'b' },
    p3: { task: 'T1', challengerSide: 'a' }, p4: { task: 'T2', challengerSide: 'b' },
    p5: { task: 'T2', challengerSide: 'a' }, p6: { task: 'T2', challengerSide: 'a' },
  };
  const picks = [
    { pairId: 'p1', pick: 'a', at: 1 },   // win
    { pairId: 'p2', pick: 'a', at: 1 },   // loss …
    { pairId: 'p2', pick: 'b', at: 2 },   // … redone as a win: the latest stands
    { pairId: 'p3', pick: 'same', at: 1 },// tie
    { pairId: 'p4', pick: 'a', at: 1 },   // loss (challenger is b)
    { pairId: 'p5', pick: 'a', at: 1 },   // win
    { pairId: 'zzz', pick: 'a', at: 1 },  // not in the key
    // p6 unjudged
  ];
  const r = report(picks, key);
  assert.equal(r.unknownPicks, 1);
  assert.deepEqual([r.tasks.T1.win, r.tasks.T1.tie, r.tasks.T1.loss, r.tasks.T1.unjudged], [2, 1, 0, 0]);
  assert.deepEqual([r.tasks.T2.win, r.tasks.T2.tie, r.tasks.T2.loss, r.tasks.T2.unjudged], [1, 0, 1, 1]);
  assert.deepEqual([r.overall.win, r.overall.tie, r.overall.loss, r.overall.unjudged, r.overall.pairs], [3, 1, 1, 1, 6]);
  assert.equal(r.overall.winRate, 0.75);                       // 3 / (3 + 1), ties out
  assert.deepEqual(r.overall.ci95, [0.30, 0.95]);              // Wilson 3 of 4
  assert.ok(!('incumbentMeanScore' in r.overall));
  assert.equal(r.tasks.T1.winRate, 1);
  assert.equal(r.overall.verdict, 'inconclusive');            // 3 of 4: the interval straddles 50%
});

test('challenge-report: the verdict uses unrounded bounds, and invalid picks are counted', () => {
  const key = (n, side) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`p${i}`, { task: 'T', challengerSide: side }]));
  const picks = (wins, losses) => Array.from({ length: wins + losses }, (_, i) => ({ pairId: `p${i}`, pick: i < wins ? 'a' : 'b', at: 1 }));
  assert.equal(report(picks(12, 4), key(16, 'a')).overall.verdict, 'ahead');        // Wilson lower ≈ 0.505
  assert.equal(report(picks(13, 5), key(18, 'a')).overall.verdict, 'inconclusive'); // lower ≈ 0.491: a higher rate, a wider interval
  assert.equal(report(picks(16, 5), key(21, 'a')).overall.verdict, 'ahead');
  assert.equal(report(picks(2, 14), key(16, 'a')).overall.verdict, 'behind');
  const r = report([{ pairId: 'p0', pick: 'A', at: 1 }, { pairId: 'p1', pick: 'b', at: 1 }], key(2, 'a'));
  assert.equal(r.invalidPicks, 1);
  assert.equal(r.overall.unjudged, 1);
});

test('challenge-report: CLI reads jsonl and a JSON array', () => {
  const dir = mkdtempSync(join(tmpdir(), 'rep-'));
  writeFileSync(join(dir, 'k.json'), JSON.stringify({ p1: { task: 'T', challengerSide: 'b' } }));
  writeFileSync(join(dir, 'p.jsonl'), JSON.stringify({ pairId: 'p1', pick: 'b', at: 1 }) + '\n');
  writeFileSync(join(dir, 'p.json'), JSON.stringify([{ pairId: 'p1', pick: 'b', at: 1 }]));
  for (const p of ['p.jsonl', 'p.json']) { const r = node('challenge-report.mjs', [join(dir, p), join(dir, 'k.json')]); assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /\| T \| 1 \| 0 \| 0 \|/); }
});

// ---- bundle.mjs still works on the shared modules ----
test('bundle.mjs: blinds, bridges, and refuses a leak, as before', () => {
  const f = fixture({ leak: true });
  const out = join(f.root, 'bundle'), key = join(f.root, 'bk.json');
  const only = join(f.root, 'only'); mkdirSync(only); // bundle.mjs blinds one cell's runs: a runs dir of the challenger's cell alone
  writeFileSync(join(only, 'matrix.json'), JSON.stringify(JSON.parse(readFileSync(join(f.runs, 'matrix.json'), 'utf8')).filter((x) => x.model === 'fable')));
  const r = node('bundle.mjs', [only, f.args[1], out, key]);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /REFUSED \(1\)/);
  for (const l of readdirSync(join(out, 'm'))) assert.ok(readFileSync(join(out, 'm', l, 'index.html'), 'utf8').includes('data-key-bridge="2"'));
  // the key maps exactly the served labels, each to the run whose page it serves; every label appears in its task's order
  const k = JSON.parse(readFileSync(key, 'utf8')), man = JSON.parse(readFileSync(join(out, 'manifest.json'), 'utf8'));
  assert.deepEqual(new Set(Object.keys(k)), new Set(readdirSync(join(out, 'm'))));
  assert.equal(Object.keys(k).length, TASKS.length * 3 - 1); // every challenger run but the refused one
  for (const [l, run] of Object.entries(k)) {
    const [t, , rep] = run.split('.');
    assert.ok(readFileSync(join(out, 'm', l, 'index.html'), 'utf8').includes(`CHAL ${t} ${rep.slice(1)}`), `${l} → ${run}`);
    assert.ok(man.tasks.find((x) => x.id === t).order.includes(l));
  }
});
