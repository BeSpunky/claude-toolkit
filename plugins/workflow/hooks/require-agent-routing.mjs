#!/usr/bin/env node
// PreToolUse hook: every agent launch must name BOTH a model and an effort.
// The rule lives in the skill bespunky-workflow:model-routing; this hook enforces it.
//
// Fails open by design: any problem of its own (unparsable stdin, unexpected shape) allows the call,
// because a broken guard must never block the user's work.
import fs from 'node:fs';

const AGENT_TOOL = 'Agent'; // the tool that launches agents (hooks.json matches the same name)

const filled = (value) => typeof value === 'string' && value.trim() !== '';

function deny(missing) {
  const reason =
    `Agent launch is missing ${missing.join(' and ')}. Pick both from the bespunky-workflow:model-routing skill ` +
    '(task kind → tier and effort in Part 1, tier → model in Part 2), then launch again.';
  process.stdout.write(
    JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: reason } }),
  );
}

try {
  const input = JSON.parse(fs.readFileSync(0, 'utf8'));
  const args = input?.tool_input;
  if (input?.tool_name === AGENT_TOOL && args && typeof args === 'object' && args.subagent_type !== 'fork') {
    const missing = ['model', 'effort'].filter((key) => !filled(args[key]));
    if (missing.length) deny(missing);
  }
} catch {
  // fail open
}
process.exit(0);
