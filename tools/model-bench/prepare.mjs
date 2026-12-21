#!/usr/bin/env node
// Prepares one bench run's workspace: a history-free export of the task's pinned commit (`git archive`),
// with the task's `needs` applied (a diff to review, implementation files reverted to their parent).
// History-free on purpose: an agent must not be able to read the answer out of a later commit.
// A task with `"workspace": "empty"` (a mock made from a prompt alone) starts from an empty folder instead.
// `include` names shared prompt files (in the tasks dir) placed before the task's own prompt, so a family
// of tasks states its rules once; `deliverable` names the file the run must finish by writing (ANSWER.md).
//
// Usage: node tools/model-bench/prepare.mjs <tasks-dir> <task-id> <run-dir> [--repo=<path>]
// Prints the workspace path and the prompt the agent receives.

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';

const [tasksDir, taskId, runDirArg] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const repo = (process.argv.find((a) => a.startsWith('--repo=')) ?? `--repo=${process.cwd()}`).slice(7);
if (!tasksDir || !taskId || !runDirArg) {
  console.error('usage: prepare.mjs <tasks-dir> <task-id> <run-dir> [--repo=<path>]');
  process.exit(2);
}

const task = JSON.parse(readFileSync(join(tasksDir, `${taskId}.json`), 'utf8'));
const runDir = resolve(runDirArg);
const ws = join(runDir, 'workspace');
if (existsSync(runDir)) rmSync(runDir, { recursive: true });
mkdirSync(ws, { recursive: true });

// A task may name its own repo (tasks replayed from other projects); otherwise --repo / the cwd.
const source = task.repo ?? repo;
const git = (...a) => execFileSync('git', ['-C', source, ...a], { maxBuffer: 1 << 28 });
if (task.workspace !== 'empty') execFileSync('tar', ['-x', '-C', ws], { input: git('archive', task.snapshot_sha) });
const deliverable = task.deliverable ?? 'ANSWER.md';

for (const need of task.needs ?? []) {
  if (need.file === 'change.diff') {
    writeFileSync(join(ws, 'change.diff'), git('diff', `${task.snapshot_sha}^`, task.snapshot_sha));
  } else if (need.revert_to_parent) {
    writeFileSync(join(ws, need.revert_to_parent), git('show', `${need.parent_sha}:${need.revert_to_parent}`));
  } else if (need.tamper_check) {
    const got = createHash('sha256').update(readFileSync(join(ws, need.tamper_check))).digest('hex');
    if (got !== need.sha256) throw new Error(`tamper check failed before the run: ${need.tamper_check}`);
  } else {
    throw new Error(`unknown need: ${JSON.stringify(need)}`);
  }
}

const prompt = [
  `You are working in ONE directory: ${ws}`,
  'Read and change files only inside it. Do not read anything outside it — no other directories, no git history,',
  'no web — and do not launch other agents. It has no git history by design.',
  `When you finish, write your answer to ${join(ws, deliverable)}, then reply with one line saying you are done.`,
  '',
  ...(task.include ?? []).map((f) => readFileSync(join(tasksDir, f), 'utf8')),
  readFileSync(join(tasksDir, `${taskId}.prompt.md`), 'utf8'),
].join('\n');
writeFileSync(join(runDir, 'prompt.md'), prompt);
console.log(JSON.stringify({ workspace: ws, prompt: join(runDir, 'prompt.md') }));
