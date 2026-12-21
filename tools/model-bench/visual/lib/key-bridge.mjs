// The key bridge: the one line every blinded mock carries, so the judge page's shortcuts work wherever focus is.
// The page usually cannot listen inside a mock (another origin) and cannot reliably take focus back out of one,
// so the mock hands the page each key pressed inside it. Shared by bundle.mjs (scores) and challenge.mjs (pairs).
import { readFileSync, writeFileSync } from 'node:fs';

export const KEY_BRIDGE = '<script data-key-bridge="2">addEventListener("keydown",function(e){if(parent!==window)parent.postMessage({keyBridge:{key:e.key,code:e.code,shiftKey:e.shiftKey,metaKey:e.metaKey,ctrlKey:e.ctrlKey,altKey:e.altKey,repeat:e.repeat}},"*")},true)</script>';

/** The page's html with the current KEY_BRIDGE as the first thing in <head>, replacing any earlier version. */
export function withKeyBridge(html) {
  const bare = html.replace(/<script data-key-bridge[^>]*>[^<]*<\/script>/g, '');
  const at = bare.search(/<head[^>]*>/i);
  return at < 0 ? KEY_BRIDGE + bare : bare.replace(/<head[^>]*>/i, (h) => h + KEY_BRIDGE);
}

/** Writes the current KEY_BRIDGE into a mock page, idempotently. True when the page changed. */
export function bridgeKeys(page) {
  const html = readFileSync(page, 'utf8');
  const next = withKeyBridge(html);
  if (next === html) return false;
  writeFileSync(page, next);
  return true;
}
