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

const REAL_PLUGIN = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../plugins/workflow');

function fixture(line, { plugin: pluginRoot } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'routing-check-'));
  const plugin = pluginRoot ?? path.join(root, 'plugin');
  if (!pluginRoot) fs.mkdirSync(path.join(plugin, 'skills/model-routing'), { recursive: true });
  if (!pluginRoot && line !== null) fs.writeFileSync(path.join(plugin, 'skills/model-routing/SKILL.md'), `# x\n\n${line}\n\ntext\n`);
  const state = path.join(root, 'state');
  const noticeFile = path.join(state, 'bespunky/model-routing-notice.json');
  return {
    noticeFile, state, skill: path.join(plugin, 'skills/model-routing/SKILL.md'),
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
  'provider-prefixed and dated ids match their listed model'() {
    for (const model of ['us.anthropic.claude-opus-5-5-v1:0', 'claude-opus-5-5@20261001', 'claude-sonnet-5-5-20261001', ' claude-opus-5-5[1m] ']) {
      assert.equal(fixture(line(5)).run({ model }), '', model);
    }
  },
  'an alias names no model: silent'() {
    assert.equal(fixture(line(5)).run({ model: 'opus' }), '');
  },
  'a non-string model: only staleness is checked'() {
    assert.equal(fixture(line(5)).run({ model: 5 }), '');
  },
  'a review date in the future: fires'() {
    const out = JSON.parse(fixture(line(-400)).run({}));
    assert.match(out.hookSpecificOutput.additionalContext, /in the future/);
  },
  'CRLF line endings: the line still parses'() {
    const f = fixture(line(120));
    fs.writeFileSync(f.skill, fs.readFileSync(f.skill, 'utf8').replace(/\n/g, '\r\n'));
    assert.notEqual(f.run({}), '');
  },
  'a corrupted throttle file is rewritten, not obeyed'() {
    for (const junk of ['5', '"x"', '[]', 'null']) {
      const f = fixture(line(120));
      fs.mkdirSync(path.dirname(f.noticeFile), { recursive: true });
      fs.writeFileSync(f.noticeFile, junk);
      assert.notEqual(f.run({}), '', junk);
      assert.equal(f.run({}), '', `${junk}: throttled after the rewrite`);
    }
  },
  'an unwritable state dir: silent, never a notice every session'() {
    const f = fixture(line(120));
    fs.mkdirSync(path.dirname(f.state), { recursive: true });
    fs.writeFileSync(f.state, 'a file where the state dir should be');
    assert.equal(f.run({}), '');
  },
  'the real SKILL.md line parses (an unlisted model fires on it)'() {
    const out = JSON.parse(fixture(null, { plugin: REAL_PLUGIN }).run({ model: 'claude-unlisted-99-9' }));
    assert.match(out.hookSpecificOutput.additionalContext, /claude-unlisted-99-9/);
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
    assert.notEqual(f.run({ model: 'claude-opus-9-1' }), '');
    assert.notEqual(f.run({ model: 'claude-opus-9-2' }), '');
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
