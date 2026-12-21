// What would tell the judge who made a mock, and the scan that refuses a mock carrying it.
// Shared by bundle.mjs (scores) and challenge.mjs (pairs): one list of tells.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';

// Words that a design may legitimately use (e.g. "max-width") are matched as whole words in their bench sense only.
export const TELLS = [/\b(fable|opus|sonnet|haiku|claude|anthropic|chatgpt|gpt-\d|gemini)\b/i, /\bxhigh\b/i,
  // "effort" alone is an ordinary word in a design (a plane's climb effort); only its bench sense tells.
  /\beffort\s*[:=]\s*["']?(low|medium|high|max)\b|\b(low|medium|high|max)[- ]effort\b/i,
  /scratchpad|\/runs\/|bench:/i];
export const TEXT = new Set(['.html', '.htm', '.js', '.mjs', '.css', '.svg', '.json', '.txt', '.md']);

export const files = (d) => readdirSync(d, { recursive: true }).map((f) => join(d, f)).filter((f) => statSync(f).isFile());

/** Every tell found in a workspace's text files (the run's own id counts as one), as short quoted contexts. */
export function scanTells(ws, runId) {
  const tells = [];
  for (const f of files(ws)) {
    if (!TEXT.has(extname(f).toLowerCase())) continue;
    const text = readFileSync(f, 'utf8');
    for (const re of [...TELLS, new RegExp(runId.replace(/\./g, '\\.'))]) {
      const m = text.match(re);
      if (m) tells.push(`${f.slice(ws.length + 1)}: "${text.slice(Math.max(0, m.index - 40), m.index + 40).replace(/\s+/g, ' ')}"`);
    }
  }
  return tells;
}
