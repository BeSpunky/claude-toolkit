// What would tell the judge who made a mock, and the scan that refuses a mock carrying it.
// Shared by bundle.mjs (scores) and challenge.mjs (pairs): one list of tells, one way to label and shuffle.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import { randomInt } from 'node:crypto';

// Words that a design may legitimately use (e.g. "max-width") are matched as whole words in their bench sense only.
export const TELLS = [/\b(fable|opus|sonnet|haiku|claude|anthropic|chatgpt|gpt-\d|gemini)\b/i, /\bxhigh\b/i,
  // "effort" alone is an ordinary word in a design (a plane's climb effort); only its bench sense tells.
  /\beffort\s*[:=]\s*["']?(low|medium|high|max)\b|\b(low|medium|high|max)[- ]effort\b/i,
  /scratchpad|\/runs\/|bench:/i];
export const TEXT = new Set(['.html', '.htm', '.js', '.mjs', '.css', '.svg', '.json', '.txt', '.md']);

export const files = (d) => readdirSync(d, { recursive: true }).map((f) => join(d, f)).filter((f) => statSync(f).isFile());

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Every tell found in a workspace's text files, as short quoted contexts. Besides the fixed list, the run's own id
 * and its own model name (as a whole word) count as tells: a challenger is usually a model the fixed list predates.
 */
export function scanTells(ws, run) {
  const own = [new RegExp(escapeRe(run.id))];
  if (typeof run.model === 'string' && run.model.trim()) own.push(new RegExp(`\\b${escapeRe(run.model.trim())}\\b`, 'i'));
  const tells = [];
  for (const f of files(ws)) {
    if (!TEXT.has(extname(f).toLowerCase())) continue;
    const text = readFileSync(f, 'utf8');
    for (const re of [...TELLS, ...own]) {
      const m = text.match(re);
      if (m) tells.push(`${f.slice(ws.length + 1)}: "${text.slice(Math.max(0, m.index - 40), m.index + 40).replace(/\s+/g, ' ')}"`);
    }
  }
  return tells;
}

/** A run's page exists and is not empty (a run still writing may have a zero-byte page). */
export const hasPage = (run) => { const p = join(run.runDir, 'workspace', 'index.html'); return existsSync(p) && statSync(p).size > 0; };

/** Fisher–Yates with crypto randomness: unpredictable on purpose, since the order is part of the blind. */
export const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const LABEL = 'abcdefghjkmnpqrstuvwxyz23456789'; // no look-alikes (i, l, o, 0, 1)
/** A fresh random label of n characters, never one already in `used` (which it joins). */
export const newLabel = (used, n = 4) => { let s; do s = Array.from({ length: n }, () => LABEL[randomInt(LABEL.length)]).join(''); while (used.has(s)); used.add(s); return s; };
