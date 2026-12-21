#!/usr/bin/env node
// SessionStart: detect that the toolkit's model routing may be out of date, and relay that fact to Claude.
//
// Detect only: it edits nothing but its own throttle file, runs nothing, always exits 0, and stays silent on any
// error of its own or on a line it cannot read. It tells Claude to OFFER /bespunky-workflow:model-steward once.
//
// Compares what drives the output: the machine-read line in skills/model-routing/SKILL.md Part 2,
//   Last reviewed: YYYY-MM-DD · Models known: <comma-separated ids>
// against today's date (stale after 90 days) and against the session's model id.
// SessionStart's stdin carries `model` (https://code.claude.com/docs/en/hooks); when absent, check (b) is skipped.
// Ids are compared by their canonical core (`claude-<family>-<major>[-<minor>]`), so a provider-prefixed id
// (Bedrock `us.anthropic.claude-opus-5-5-v1:0`), a dated id or a `[1m]` suffix matches its listed model; an alias
// with no canonical core (`opus`) says nothing about which model runs, so check (b) stays silent on it.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const STALE_DAYS = 90;
const THROTTLE_DAYS = 14;
const DAY = 86400000;
const canonical = (id) => id.match(/claude-[a-z]+-\d+(?:-\d{1,2})?(?!\d)/)?.[0] ?? null;

function main() {
  const root = process.env.CLAUDE_PLUGIN_ROOT;
  if (!root) return;
  const skill = fs.readFileSync(path.join(root, 'skills/model-routing/SKILL.md'), 'utf8');
  const m = skill.match(/^Last reviewed:\s*(\d{4}-\d{2}-\d{2})\s*·\s*Models known:\s*(.+)$/m);
  if (!m) return;
  const reviewed = Date.parse(`${m[1]}T00:00:00Z`);
  if (Number.isNaN(reviewed)) return;
  const known = m[2].split(',').map((s) => canonical(s.trim())).filter(Boolean);
  if (!known.length) return;

  let input = {};
  try { input = JSON.parse(fs.readFileSync(0, 'utf8')); } catch { return; }
  if (!input || typeof input !== 'object') return;
  const model = typeof input.model === 'string' ? canonical(input.model) : null;

  const now = Date.now();
  let reason = null, value = null;
  const age = Math.floor((now - reviewed) / DAY);
  if (age > STALE_DAYS) { reason = 'stale'; value = m[1]; }
  else if (age < -1) { reason = 'future'; value = m[1]; } // a typo or a skewed clock would otherwise silence (a) for good
  else if (model && !known.includes(model)) { reason = 'unknown-model'; value = model; }
  if (!reason) return;

  const stateDir = path.join(process.env.XDG_STATE_HOME || path.join(os.homedir(), '.local/state'), 'bespunky');
  const file = path.join(stateDir, 'model-routing-notice.json');
  let seen = {};
  try { seen = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { /* first notice */ }
  if (!seen || typeof seen !== 'object' || Array.isArray(seen)) seen = {}; // a corrupted file is rewritten, not obeyed
  const key = `${reason}:${value}`;
  if (typeof seen[key] === 'number' && now - seen[key] < THROTTLE_DAYS * DAY) return;
  seen[key] = now;
  // Notice only once the throttle is recorded: an unwritable state dir falls toward silence, never toward a notice
  // on every session.
  try { fs.mkdirSync(stateDir, { recursive: true }); fs.writeFileSync(file, JSON.stringify(seen)); } catch { return; }

  const why = {
    stale: `its mapping was last reviewed ${m[1]}, over ${STALE_DAYS} days ago`,
    future: `its "Last reviewed" date, ${m[1]}, lies in the future, so its age cannot be judged`,
    'unknown-model': `this session runs "${model}", which the mapping does not list`,
  }[reason];
  const additionalContext = `The toolkit's model routing (bespunky-workflow:model-routing) may be out of date: ${why}. Offer the user, once and briefly, to run /bespunky-workflow:model-steward to refresh it. Never run it unasked.`;
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext } }));
}

try { main(); } catch { /* silent */ }
process.exit(0);
