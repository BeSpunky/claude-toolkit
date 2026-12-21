#!/usr/bin/env node
// Behaviour tests for the model-routing session check (plugins/workflow/hooks/check-model-routing.mjs).
// A throwaway plugin root with a fake SKILL.md and a throwaway XDG_STATE_HOME. Needs only node.
// Run: node tools/test-model-routing-check/run.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HOOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../plugins/workflow/hooks/check-model-routing.mjs');
const DAY = 86400000;
const date = (daysAgo) => new Date(Date.now() - daysAgo * DAY).toISOString().slice(0, 10);

function fixture(line) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'routing-check-'));
  const plugin = path.join(root, 'plugin');
  fs.mkdirSync(path.join(plugin, 'skills/model-routing'), { recursive: true });
  if (line !== null) fs.writeFileSync(path.join(plugin, 'skills/model-routing/SKILL.md'), `# x\n\n${line}\n\ntext\n`);
  const state = path.join(root, 'state');
  const noticeFile = path.join(state, 'bespunky/model-routing-notice.json');
  return {
    noticeFile,
    run(stdin) {
      const r = spawnSync(process.execPath, [HOOK], {
        encoding: 'utf8',
        input: typeof stdin === 'string' ? stdin : JSON.stringify(stdin),
        env: { ...process.env, CLAUDE_PLUGIN_ROOT: plugin, XDG_STATE_HOME: state },
      });
      assert.equal(r.status, 0, `exit ${r.status}: ${r.stderr}`);
      return r.stdout;
    },
  };
}
const line = (daysAgo, models = 'claude-opus-5-5, claude-sonnet-5-5') => `Last reviewed: ${date(daysAgo)} · Models known: ${models}`;

const cases = {
  'fresh and known model: silent'() {
    assert.equal(fixture(line(5)).run({ model: 'claude-opus-5-5' }), '');
  },
  'stale: fires with the documented shape'() {
    const out = JSON.parse(fixture(line(120)).run({ model: 'claude-opus-5-5' }));
    assert.equal(out.hookSpecificOutput.hookEventName, 'SessionStart');
    assert.match(out.hookSpecificOutput.additionalContext, /model-steward/);
    assert.match(out.hookSpecificOutput.additionalContext, /Never run it unasked/);
  },
  'unknown model: fires'() {
    const out = JSON.parse(fixture(line(5)).run({ model: 'claude-opus-9-9' }));
    assert.match(out.hookSpecificOutput.additionalContext, /claude-opus-9-9/);
  },
  'context suffix is normalised'() {
    assert.equal(fixture(line(5)).run({ model: 'claude-opus-5-5[1m]' }), '');
  },
  'no model in input: only staleness is checked'() {
    assert.equal(fixture(line(5)).run({}), '');
  },
  'throttle: silent within 14 days, fires again after'() {
    const f = fixture(line(120));
    assert.notEqual(f.run({}), '');
    assert.equal(f.run({}), '');
    const seen = JSON.parse(fs.readFileSync(f.noticeFile, 'utf8'));
    for (const k of Object.keys(seen)) seen[k] -= 15 * DAY;
    fs.writeFileSync(f.noticeFile, JSON.stringify(seen));
    assert.notEqual(f.run({}), '');
  },
  'a different reason is not throttled by another'() {
    const f = fixture(line(5));
    assert.notEqual(f.run({ model: 'm-one' }), '');
    assert.notEqual(f.run({ model: 'm-two' }), '');
  },
  'missing line: silent'() {
    assert.equal(fixture('no machine line here').run({ model: 'x' }), '');
  },
  'garbled line: silent'() {
    assert.equal(fixture('Last reviewed: soon · Models known: a').run({ model: 'x' }), '');
    assert.equal(fixture('Last reviewed: 2026-13-45 · Models known: a').run({ model: 'x' }), '');
  },
  'missing SKILL.md: silent'() {
    assert.equal(fixture(null).run({}), '');
  },
  'malformed stdin: silent'() {
    assert.equal(fixture(line(120)).run('not json {'), '');
    assert.equal(fixture(line(120)).run(''), '');
  },
};

let failed = 0;
for (const [name, fn] of Object.entries(cases)) {
  try { fn(); console.log(`ok   ${name}`); } catch (e) { failed++; console.log(`FAIL ${name}\n${e.message}`); }
}
console.log(`${Object.keys(cases).length - failed}/${Object.keys(cases).length} passed`);
process.exit(failed ? 1 : 0);
