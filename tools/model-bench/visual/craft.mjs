#!/usr/bin/env node
// Craft facts for visual-bench mocks: what a headless browser can say WITHOUT judging how anything looks.
// Per run and viewport: uncaught errors, console errors, failed or off-limits requests, whether anything
// rendered, horizontal overflow, and animation frame rate (headless, software GL: comparable between mocks
// checked under the same concurrency, never a real-device figure). The judge never sees these; they sit beside the
// judge's scores in the report, never in place of them.
//
// Each workspace is served by a throwaway static server on a random free port, torn down by its handle.
// Usage: node tools/model-bench/visual/craft.mjs <runs-dir> <out.json> --playwright=<path to playwright-core>
//        [--chrome=/usr/bin/google-chrome] [--only=<substring>] [--concurrency=4]
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';

const pos = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const flag = (n, d) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d;
const [runsDir, outFile] = pos;
const pwPath = flag('playwright');
if (!runsDir || !outFile || !pwPath) {
  console.error('usage: craft.mjs <runs-dir> <out.json> --playwright=<path to playwright-core> [--chrome=…] [--only=…]');
  process.exit(2);
}
const { chromium } = createRequire(import.meta.url)(pwPath);
const ALLOWED = /^(https:\/\/(cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|unpkg\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)\/|data:|blob:|about:)/;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const VIEWPORTS = { desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844, isMobile: true, hasTouch: true } };

const runs = JSON.parse(readFileSync(join(runsDir, 'matrix.json'), 'utf8')).filter((r) => r.id.includes(flag('only', '')));
const out = existsSync(outFile) ? JSON.parse(readFileSync(outFile, 'utf8')) : {};
const browser = await chromium.launch({ executablePath: flag('chrome', '/usr/bin/google-chrome'), args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });

function serve(root) {
  return new Promise((resolve) => {
    const server = createServer((req, res) => {
      const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (path === '/favicon.ico') { res.writeHead(204).end(); return; } // the browser asks; no mock owes one
      const p = normalize(join(root, path));
      if (!p.startsWith(root) || !existsSync(p)) { res.writeHead(404).end(); return; }
      try { res.writeHead(200, { 'content-type': TYPES[extname(p)] ?? 'application/octet-stream' }).end(readFileSync(p)); }
      catch { res.writeHead(404).end(); }
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

async function check(run) {
  const ws = join(runsDir, run.id, 'workspace');
  if (!existsSync(join(ws, 'index.html'))) return { missing: true };
  const server = await serve(ws);
  const base = `http://127.0.0.1:${server.address().port}/`;
  const facts = {};
  try {
    for (const [name, vp] of Object.entries(VIEWPORTS)) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: !!vp.isMobile, hasTouch: !!vp.hasTouch });
      const page = await ctx.newPage();
      const f = { pageErrors: [], consoleErrors: [], failed: [], offLimits: [] };
      page.on('pageerror', (e) => f.pageErrors.push(String(e.message).slice(0, 200)));
      page.on('console', (m) => { if (m.type() === 'error') f.consoleErrors.push(m.text().slice(0, 200)); });
      page.on('requestfailed', (r) => f.failed.push(r.url().slice(0, 160)));
      page.on('request', (r) => { const u = r.url(); if (!u.startsWith(base) && !ALLOWED.test(u)) f.offLimits.push(u.slice(0, 160)); });
      page.on('response', (r) => { if (r.status() >= 400) f.failed.push(`${r.status()} ${r.url().slice(0, 150)}`); });
      try {
        await page.goto(base + 'index.html', { waitUntil: 'load', timeout: 30000 });
        await page.waitForTimeout(2500);
        Object.assign(f, await page.evaluate(() => new Promise((done) => {
          let frames = 0; const t0 = performance.now();
          const tick = () => { frames++; if (performance.now() - t0 < 2000) requestAnimationFrame(tick); else finish(); };
          const finish = () => {
            const visible = [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4; }).length;
            done({
              fps: Math.round(frames / ((performance.now() - t0) / 1000)),
              overflowX: document.documentElement.scrollWidth > innerWidth + 1,
              visibleElements: visible,
              canvases: document.querySelectorAll('canvas').length,
              textChars: document.body.innerText.trim().length,
            });
          };
          requestAnimationFrame(tick);
        })));
        const shot = await page.screenshot({ type: 'png' });
        f.screenshotBytes = shot.length; // a near-uniform render compresses to very little
      } catch (e) { f.loadError = String(e.message).slice(0, 200); }
      f.blank = !f.loadError && (f.screenshotBytes ?? 0) < 12000 && (f.visibleElements ?? 0) < 3;
      facts[name] = f;
      await ctx.close();
    }
  } finally { await new Promise((r) => server.close(r)); }
  return facts;
}

const queue = [...runs];
const workers = Array.from({ length: Number(flag('concurrency', '4')) }, async () => {
  for (let run; (run = queue.shift());) {
    out[run.id] = await check(run);
    const d = out[run.id].desktop ?? {};
    console.log(`${run.id}  ${out[run.id].missing ? 'missing' : `errors ${d.pageErrors?.length ?? '?'} fps ${d.fps ?? '?'}${d.blank ? ' BLANK' : ''}${d.offLimits?.length ? ' OFF-LIMITS' : ''}`}`);
  }
});
await Promise.all(workers);
await browser.close();
writeFileSync(outFile, JSON.stringify(out, null, 1));
