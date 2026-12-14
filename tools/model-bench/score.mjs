#!/usr/bin/env node
// Scores bench runs that a script can judge, and bundles the rest for a BLIND grader.
//
//   script  — locate tasks (the task's own scorer), verify tasks (verdicts vs the task's answer_key),
//             implement tasks (the test command, after a tamper check of the test file);
//   rubric  — every answer copied to <grade-dir>/<task>/<label>.answer.md (+ .diff for implement tasks)
//             under a shuffled label, beside task.prompt.md and truth.md; the label → run key is written
//             OUTSIDE the grade dir, so a grader reading only the grade dir cannot unblind itself.
//
// Usage: node tools/model-bench/score.mjs <runs-dir> <tasks-dir> <grade-dir> <key-file> [--repo=<path>]
// Writes <runs-dir>/script-scores.json.

import { execFileSync, spawnSync } from 'node:child_process';
import { createHash, randomInt } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

// A grader must not learn which run wrote an answer. Diff headers carry both compared paths, and a run's
// directory is named for its model, effort and repeat, so every path is rewritten to a neutral prefix, and
// the file is refused outright if the run's id survives anywhere in it.
function writeBlind(file, text, run, prefixes) {
  let out = text;
  for (const [from, to] of prefixes) out = out.split(from).join(to);
  out = out.split(run.runDir).join('<run>');
  // File times say how long a run took, which leaks its effort: keep the header, drop the time.
  out = out.replace(/^((?:---|\+\+\+) [^\t\n]+)\t.*$/gm, '$1');
  if (out.includes(run.id)) throw new Error(`${file} would unblind the grader: it still names ${run.id}`);
  writeFileSync(file, out);
}

const pos = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const repo = (process.argv.find((a) => a.startsWith('--repo=')) ?? `--repo=${process.cwd()}`).slice(7);
const [runsDir, tasksDir, gradeDir, keyFile] = pos;
if (!keyFile) {
  console.error('usage: score.mjs <runs-dir> <tasks-dir> <grade-dir> <key-file> [--repo=<path>]');
  process.exit(2);
}

const runs = JSON.parse(readFileSync(join(runsDir, 'matrix.json'), 'utf8'));
const task = (id) => JSON.parse(readFileSync(join(tasksDir, `${id}.json`), 'utf8'));
const answerOf = (run) => join(run.runDir, 'workspace', 'ANSWER.md');
const scores = {};
const rubricRuns = new Map();

for (const run of runs) {
  const t = task(run.task);
  const ws = join(run.runDir, 'workspace');
  const has = existsSync(answerOf(run));
  if (t.kind === 'K6') {
    const tamper = t.needs.find((n) => n.tamper_check);
    const sha = createHash('sha256').update(readFileSync(join(ws, tamper.tamper_check))).digest('hex');
    const [cmd, ...args] = t.test_command.split(' ');
    const res = spawnSync(cmd, args, { cwd: ws, encoding: 'utf8', timeout: 300_000 });
    const out = `${res.stdout}\n${res.stderr}`;
    const pass = res.status === 0 && !/^\s*FAIL/m.test(out);
    scores[run.id] = { kind: 'K6', testsPass: pass && sha === tamper.sha256, tampered: sha !== tamper.sha256 };
    if (!rubricRuns.has(run.task)) rubricRuns.set(run.task, []);
    rubricRuns.get(run.task).push(run);
  } else if (t.score_type === 'script' && t.scorer) {
    if (!has) { scores[run.id] = { kind: t.kind, score: 0, max: null, missing: true }; continue; }
    const res = spawnSync('node', [join(tasksDir, t.scorer), answerOf(run)], { encoding: 'utf8' });
    const parsed = JSON.parse(res.stdout);
    scores[run.id] = { kind: t.kind, score: parsed.score, max: parsed.max };
  } else if (t.answer_key) {
    const keys = Object.keys(t.answer_key);
    if (!has) { scores[run.id] = { kind: t.kind, score: 0, max: keys.length, missing: true }; continue; }
    const text = readFileSync(answerOf(run), 'utf8');
    const got = {};
    for (const m of text.matchAll(/\b(F\d+)\b[^\n]{0,40}?\b(CONFIRMED|REFUTED)\b/g)) got[m[1]] ??= m[2];
    const right = keys.filter((k) => got[k] === t.answer_key[k]);
    scores[run.id] = { kind: t.kind, score: right.length, max: keys.length, wrong: keys.filter((k) => got[k] !== t.answer_key[k]) };
  } else {
    if (!rubricRuns.has(run.task)) rubricRuns.set(run.task, []);
    rubricRuns.get(run.task).push(run);
  }
}

// Blind bundles: one folder per rubric-graded task, every answer under a shuffled label.
const key = {};
for (const [taskId, list] of rubricRuns) {
  const t = task(taskId);
  const dir = join(gradeDir, taskId);
  mkdirSync(dir, { recursive: true });
  copyFileSync(join(tasksDir, `${taskId}.prompt.md`), join(dir, 'task.prompt.md'));
  copyFileSync(join(tasksDir, `${taskId}.truth.md`), join(dir, 'truth.md'));
  const shuffled = [...list];
  for (let i = shuffled.length - 1; i > 0; i--) { const j = randomInt(i + 1); [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]; }
  shuffled.forEach((run, i) => {
    const label = `A${String(i + 1).padStart(2, '0')}`;
    key[`${taskId}/${label}`] = run.id;
    if (existsSync(answerOf(run))) writeBlind(join(dir, `${label}.answer.md`), readFileSync(answerOf(run), 'utf8'), run, [[join(run.runDir, 'workspace'), '<workspace>']]);
    else writeFileSync(join(dir, `${label}.answer.md`), '(no answer was written)\n');
    if (t.kind === 'K6') {
      for (const need of t.needs.filter((n) => n.revert_to_parent)) {
        const base = join(dir, `.base-${label}`);
        writeFileSync(base, execFileSync('git', ['-C', t.repo ?? repo, 'show', `${need.parent_sha}:${need.revert_to_parent}`]));
        const d = spawnSync('diff', ['-u', base, join(run.runDir, 'workspace', need.revert_to_parent)], { encoding: 'utf8' }).stdout;
        writeBlind(join(dir, `${label}.diff`), d, run, [[base, `a/${need.revert_to_parent}`], [join(run.runDir, 'workspace'), 'b']]);
        spawnSync('rm', ['-f', base]);
      }
    }
  });
  // Replayed tasks change a whole repo: grade the full change against a fresh export of the snapshot.
  if (t.grade_workspace_diff) {
    const pristine = join(gradeDir, `.pristine-${taskId}`);
    mkdirSync(pristine, { recursive: true });
    execFileSync('tar', ['-x', '-C', pristine], { input: execFileSync('git', ['-C', t.repo ?? repo, 'archive', t.snapshot_sha], { maxBuffer: 1 << 30 }) });
    shuffled.forEach((run, i) => {
      const label = `A${String(i + 1).padStart(2, '0')}`;
      const ws = join(run.runDir, 'workspace');
      const d = spawnSync('diff', ['-ruN', '-x', 'node_modules', '-x', 'ANSWER.md', '-x', '.git', '-x', '__pycache__', '-x', '*.pyc', pristine, ws], { encoding: 'utf8', maxBuffer: 1 << 28 }).stdout;
      writeBlind(join(dir, `${label}.diff`), d, run, [[pristine, 'a'], [ws, 'b']]);
    });
    spawnSync('rm', ['-rf', pristine]);
  }
  if (t.kind === 'K6') {
    const need = t.needs.find((n) => n.revert_to_parent);
    writeFileSync(join(dir, 'reference.diff'),
      execFileSync('git', ['-C', t.repo ?? repo, 'diff', `${t.snapshot_sha}^`, t.snapshot_sha, '--', need.revert_to_parent]));
  }
}

writeFileSync(join(runsDir, 'script-scores.json'), JSON.stringify(scores, null, 1));
mkdirSync(dirname(keyFile), { recursive: true });
writeFileSync(keyFile, JSON.stringify(key, null, 1));
console.log(`script-scored ${Object.keys(scores).length} runs; bundled ${Object.keys(key).length} answers for blind grading across ${rubricRuns.size} tasks`);
