#!/usr/bin/env node
// Behaviour tests for the agent-routing guard (plugins/workflow/hooks/require-agent-routing.mjs).
// Spawns the hook with PreToolUse JSON on stdin and asserts exit code and stdout. Needs only node.
// Run: node tools/test-agent-routing/run.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PLUGIN = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../plugins/workflow');
const HOOK = path.join(PLUGIN, 'hooks/require-agent-routing.mjs');

const run = (stdin) => {
  const r = spawnSync(process.execPath, [HOOK], { input: typeof stdin === 'string' ? stdin : JSON.stringify(stdin), encoding: 'utf8' });
  assert.equal(r.status, 0, `exit ${r.status}: ${r.stderr}`);
  return r.stdout;
};
const call = (tool_name, tool_input) => ({ hook_event_name: 'PreToolUse', tool_name, tool_input });

const allows = (stdin) => assert.equal(run(stdin), '');
const denies = (stdin, ...mentions) => {
  const out = JSON.parse(run(stdin));
  const h = out.hookSpecificOutput;
  assert.equal(h.hookEventName, 'PreToolUse');
  assert.equal(h.permissionDecision, 'deny');
  assert.match(h.permissionDecisionReason, /bespunky-workflow:model-routing/);
  for (const m of mentions) assert.match(h.permissionDecisionReason, new RegExp(m));
  return h.permissionDecisionReason;
};

const cases = {
  'non-Agent tool is ignored': () => allows(call('Bash', { command: 'ls' })),
  'fork is allowed without routing': () => allows(call('Agent', { subagent_type: 'fork', prompt: 'x' })),
  'both present is allowed': () => allows(call('Agent', { model: 'sonnet', effort: 'medium', prompt: 'x' })),
  'model missing is denied': () => assert.match(denies(call('Agent', { effort: 'low', prompt: 'x' }), 'missing model\.'), /missing model\./),
  'effort missing is denied': () => assert.match(denies(call('Agent', { model: 'haiku', prompt: 'x' }), 'missing effort\.'), /missing effort\./),
  'both missing is denied': () => denies(call('Agent', { prompt: 'x' }), 'model and effort'),
  'empty strings are denied': () => denies(call('Agent', { model: '', effort: '  ', prompt: 'x' }), 'model and effort'),
  'a tool named Task is not an agent launch here': () => allows(call('Task', { prompt: 'x' })),
  'non-string model or effort is denied': () => denies(call('Agent', { model: 5, effort: true, prompt: 'x' }), 'model and effort'),
  'fork with routing is allowed': () => allows(call('Agent', { subagent_type: 'fork', model: 'opus', effort: 'low', prompt: 'x' })),
  'a named agent type is still routed': () => denies(call('Agent', { subagent_type: 'general-purpose', prompt: 'x' }), 'model and effort'),
  'unknown extra keys do not matter': () => allows(call('Agent', { model: 'sonnet', effort: 'high', prompt: 'x', description: 'd', run_in_background: true })),
  // The registration is what makes the guard exist: a typo in hooks.json disables it with every case above still green.
  'hooks.json registers both routing hooks': () => {
    const hooks = JSON.parse(fs.readFileSync(path.join(PLUGIN, 'hooks/hooks.json'), 'utf8')).hooks;
    const find = (event, script) => (hooks[event] ?? []).find((g) => g.hooks.some((h) => h.command.includes(`/hooks/${script}`)));
    const guard = find('PreToolUse', 'require-agent-routing.mjs');
    assert.ok(guard, 'PreToolUse registers require-agent-routing.mjs');
    assert.equal(guard.matcher, 'Agent');
    const check = find('SessionStart', 'check-model-routing.mjs');
    assert.ok(check, 'SessionStart registers check-model-routing.mjs');
    assert.match(check.matcher, /\bstartup\b/);
    for (const script of ['require-agent-routing.mjs', 'check-model-routing.mjs']) assert.ok(fs.existsSync(path.join(PLUGIN, 'hooks', script)), script);
  },
  'malformed stdin fails open': () => allows('{not json'),
  'empty stdin fails open': () => allows(''),
  'unexpected shape fails open': () => { allows('[]'); allows('null'); allows(call('Agent', null)); allows(call('Agent', 'str')); },
};

let failed = 0;
for (const [name, fn] of Object.entries(cases)) {
  try { fn(); console.log(`ok   ${name}`); } catch (e) { failed++; console.log(`FAIL ${name}\n     ${e.message}`); }
}
console.log(`\n${Object.keys(cases).length - failed}/${Object.keys(cases).length} passed`);
process.exit(failed ? 1 : 0);
