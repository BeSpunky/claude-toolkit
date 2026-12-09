#!/usr/bin/env node
// Expands a bench plan (tasks × cells × repeats) into a run list and prepares every run's workspace.
//
// A plan is JSON: { "repeats": N, "groups": [ { "tasks": [ids], "cells": [ "model:effort", … ] } ] }.
// Each run gets the description `bench:<task>:<model>:<effort>:r<n>` — the key measure.mjs reads back —
// and a workspace at <runs-dir>/<task>.<model>-<effort>.r<n>/ prepared by prepare.mjs.
//
// Usage: node tools/model-bench/matrix.mjs <plan.json> <tasks-dir> <runs-dir> [--repo=<path>] [--dry-run]
// Writes <runs-dir>/matrix.json (the run list) and prints a count per model.

import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const pos = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const flags = process.argv.slice(2).filter((a) => a.startsWith('--'));
const [planPath, tasksDir, runsDir] = pos;
if (!planPath || !tasksDir || !runsDir) {
  console.error('usage: matrix.mjs <plan.json> <tasks-dir> <runs-dir> [--repo=<path>] [--dry-run]');
  process.exit(2);
}
const plan = JSON.parse(readFileSync(planPath, 'utf8'));
const here = dirname(fileURLToPath(import.meta.url));

const runs = [];
for (let r = 1; r <= plan.repeats; r++) {
  for (const group of plan.groups) {
    for (const task of group.tasks) {
      for (const cell of group.cells) {
        const [model, effort] = cell.split(':');
        const id = `${task}.${model}-${effort}.r${r}`;
        runs.push({
          id, task, model, effort, rep: `r${r}`,
          description: `bench:${task}:${model}:${effort}:r${r}`,
          runDir: join(runsDir, id),
          promptFile: join(runsDir, id, 'prompt.md'),
        });
      }
    }
  }
}

mkdirSync(runsDir, { recursive: true });
writeFileSync(join(runsDir, 'matrix.json'), JSON.stringify(runs, null, 1));
if (!flags.includes('--dry-run')) {
  for (const run of runs) {
    execFileSync('node', [join(here, 'prepare.mjs'), tasksDir, run.task, run.runDir, ...flags.filter((f) => f.startsWith('--repo='))]);
  }
}
const byModel = Object.groupBy(runs, (r) => r.model);
console.log(`${runs.length} runs:`, Object.fromEntries(Object.entries(byModel).map(([m, rs]) => [m, rs.length])));
