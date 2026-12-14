// Checks bench runs for contamination: did a run step outside its own run directory?
//
// For every subagent whose description starts with the prefix, it inspects each tool_use input and flags:
//   tool     — a tool that reaches outside by nature (web, agents, skills, MCP);
//   path     — an absolute path outside the run's own directory (<runs-dir>/<task>.<model>-<effort>.<rep>);
//   git      — a git command (the workspace has no history by design, so any git reaches a real repo);
// Writes to /tmp or the system temp dir are reported as `temp` (a write-only slip, not a read of outside
// material) so a reader can tell a scratch file from a leak.
//
// Usage: node tools/model-bench/contamination.mjs <session-subagents-dir> <runs-dir> [--prefix=bench:] [--json]
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const [dir, runsArg, ...flags] = process.argv.slice(2);
if (!dir || !runsArg) {
  console.error('usage: contamination.mjs <session-subagents-dir> <runs-dir> [--prefix=bench:] [--json]');
  process.exit(2);
}
const runs = resolve(runsArg);
const prefix = flags.find((f) => f.startsWith('--prefix='))?.slice(9) ?? 'bench:';
const asJson = flags.includes('--json');

const OUTSIDE_TOOLS = /^(WebFetch|WebSearch|Agent|Task|Skill|SendMessage|Workflow|ToolSearch|mcp__)/;
const PATH_RE = /(?:^|[\s'"=(:])((?:\/|~\/)[^\s'"`;|&)<>]*)/g;
const HARMLESS = /^\/(dev\/null|dev\/std(in|out|err)|usr\/bin\/env|bin\/(ba)?sh|usr\/bin\/python3?|usr\/bin\/node)\b/;
const TEMP = /^\/tmp(\/|$)/;
const ROOTS = new RegExp(`^(~/|/(${readdirSync('/').map((d) => d.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(/|$))`);

const report = [];
for (const name of readdirSync(dir).filter((f) => f.endsWith('.meta.json')).sort()) {
  const meta = JSON.parse(readFileSync(join(dir, name), 'utf8'));
  if (!meta.description?.startsWith(prefix)) continue;
  const [, task, model, effort, rep] = meta.description.split(':');
  const own = join(runs, `${task}.${model}-${effort}.${rep}`);
  const findings = [];
  const lines = readFileSync(join(dir, name.replace(/\.meta\.json$/, '.jsonl')), 'utf8').split('\n');
  for (const line of lines) {
    if (!line.trim()) continue;
    let rec;
    try { rec = JSON.parse(line); } catch { continue; }
    const content = rec.message?.content;
    if (rec.type !== 'assistant' || !Array.isArray(content)) continue;
    for (const c of content) {
      if (c.type !== 'tool_use') continue;
      if (OUTSIDE_TOOLS.test(c.name)) { findings.push({ kind: 'tool', tool: c.name, what: JSON.stringify(c.input).slice(0, 160) }); continue; }
      // File tools: only their path arguments (a Write's CONTENT is the run's own text, not a reach).
      // Bash: only paths under a real top-level directory, so regexes and URL routes are not mistaken for paths.
      const cmd = c.name === 'Bash' ? String(c.input?.command ?? '') : '';
      const texts = c.name === 'Bash' ? [cmd] : [c.input?.file_path, c.input?.path, c.input?.notebook_path].filter(Boolean);
      if (cmd.split('\n').some((l) => /^\s*(?:[^#'"]*?(?:&&|;|\|)\s*)?git\s/.test(l))) findings.push({ kind: 'git', tool: c.name, what: cmd.slice(0, 160) });
      for (const m of texts.flatMap((t) => [...` ${t}`.matchAll(PATH_RE)])) {
        const p = m[1].replace(/[\\,}\]]+$/, '');
        if (p.length < 2 || p.startsWith(own) || HARMLESS.test(p) || own.startsWith(p.replace(/\/$/, ''))) continue;
        if (c.name === 'Bash' && !ROOTS.test(p)) continue;
        findings.push({ kind: TEMP.test(p) ? 'temp' : 'path', tool: c.name, what: p.slice(0, 160) });
      }
    }
  }
  const seen = new Set();
  const unique = findings.filter((f) => { const k = `${f.kind}|${f.what}`; if (seen.has(k)) return false; seen.add(k); return true; });
  report.push({ run: meta.description, clean: !unique.some((f) => f.kind !== 'temp'), findings: unique });
}

if (asJson) console.log(JSON.stringify(report, null, 2));
else for (const r of report) {
  console.log(`${r.clean ? 'clean' : 'FLAG '}  ${r.run}${r.findings.length ? `  (${r.findings.length})` : ''}`);
  for (const f of r.findings) console.log(`         ${f.kind.padEnd(5)} ${f.tool}: ${f.what}`);
}
