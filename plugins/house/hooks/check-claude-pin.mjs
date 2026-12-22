#!/usr/bin/env node
// SessionStart: a project that PINS Claude Code is told where the pin stands. Nothing about a pin is hidden.
//
// The pin is a project fact: `.bespunky/house.json` → { "claudeCode": { "version": "<x.y.z>" } }. No such key:
// silent, no network, no process. With it, three facts are compared: the pin, `claude --version` on this machine,
// and the newest published version.
//
// Detect only: it installs nothing and edits nothing but its own throttle file, under the user's state directory.
// It always exits 0. What it cannot find out it SAYS it cannot find out; only a bug of its own is silent.
//
// The newest version is read from the URL the native installer (https://claude.ai/install.sh) reads its own
// "latest" from, not from the npm registry: the house installs with that installer.
//
// THE THROTTLE covers the registry check only: once a day per project and pin, so a moved pin is checked at once.
// The installed-versus-pin comparison runs every session.
//
// The file's grammar, its path and the exact-version shape are the payload's (`_utils/house-settings.ts`, which says
// why: plain JSON, read by shell too). This copy is deliberate, as house.sh's are: the hook ships in the plugin, the
// reader in the per-project payload. Change them together; `tools/test-claude-pin-check` asserts they agree.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const LATEST_URL = 'https://downloads.claude.ai/claude-code-releases/latest';
// The tests' stand-in for that URL. Loopback only, so no environment can point a real session at another source.
const TEST_URL = process.env.BESPUNKY_CLAUDE_PIN_TEST_URL;
const URL_IN_FORCE = /^http:\/\/127\.0\.0\.1:\d+\//.test(TEST_URL ?? '') ? TEST_URL : LATEST_URL;
const FETCH_TIMEOUT_MS = 3000;
const DAY = 86400000;
const EXACT = /^\d+\.\d+\.\d+$/;
const PIN_FILE = '.bespunky/house.json';
const UPGRADE = '`/bespunky-house:upgrade`';

/** null: not pinned. { version }: pinned. { problem }: a pin (or the file that would hold it) that cannot be read. */
function readPin(projectDir) {
  let text;
  try {
    text = fs.readFileSync(path.join(projectDir, PIN_FILE), 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return null;
    return { problem: `${PIN_FILE} could not be read, so a Claude Code pin in it cannot be checked.` };
  }
  let config;
  try {
    config = JSON.parse(text);
  } catch {
    return {
      problem: `${PIN_FILE} is not valid JSON (plain JSON: no comments, no trailing commas), so a Claude Code pin in it cannot be checked, and the house upgrade refuses it too. Fix the file's syntax.`,
    };
  }
  if (!config || typeof config !== 'object' || config.claudeCode === undefined) return null;
  const version = config.claudeCode?.version;
  if (typeof version === 'string' && EXACT.test(version)) return { version };
  return {
    problem: `The Claude Code pin in ${PIN_FILE} is not an exact version, so it cannot be checked. Set claudeCode.version to an exact x.y.z (for example "2.1.0"), or remove the claudeCode key to unpin, then run ${UPGRADE} and rebuild the container.`,
  };
}

function installedVersion() {
  const run = spawnSync('claude', ['--version'], { encoding: 'utf8', timeout: 4000 });
  return run.status === 0 ? (run.stdout.match(/\b\d+\.\d+\.\d+\b/)?.[0] ?? null) : null;
}

const inContainer = () =>
  ['REMOTE_CONTAINERS', 'CODESPACES', 'DEVCONTAINER'].some((name) => process.env[name]) ||
  ['/.dockerenv', '/run/.containerenv'].some((file) => fs.existsSync(file));

const isNewer = (a, b) => {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number));
  const i = x.findIndex((n, k) => n !== y[k]);
  return i !== -1 && x[i] > y[i];
};

/** The house post-create script this container was set up by (owned or adopted), or null. */
function generatedScript(projectDir) {
  return ['.devcontainer/post-create.sh', '.devcontainer/post-create.bespunky.sh'].find((file) =>
    readOr(path.join(projectDir, file)).includes('Claude Code, PINNED at '),
  ) ?? null;
}

const readOr = (file) => { try { return fs.readFileSync(file, 'utf8'); } catch { return ''; } };

/**
 * Off the pin inside the container. Two causes, two roads: the generated script already installs the pin (a hand
 * `claude update`, an install that failed) → a rebuild, or a re-run of the script, is enough; it installs another
 * version (the pin moved since the last upgrade) → the upgrade first, because the version is a literal in the script.
 */
function containerOffPin(projectDir, installed, pin) {
  const script = generatedScript(projectDir);
  if (script && readOr(path.join(projectDir, script)).includes(`Claude Code, PINNED at ${pin} `)) {
    return `This container runs Claude Code ${installed}, not the pin ${pin} (a hand \`claude update\`, or an install that failed). Rebuild the container, or run \`bash ${script}\`, to return to ${pin}.`;
  }
  return `This container runs Claude Code ${installed}, not the pin ${pin}, and its set-up script does not install ${pin} yet: run ${UPGRADE}, then rebuild the container. A rebuild alone does not move the pin.`;
}

async function newestPublished() {
  try {
    const response = await fetch(URL_IN_FORCE, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
    if (!response.ok) return { why: `the release server answered ${response.status}` };
    const version = (await response.text()).trim();
    return EXACT.test(version) ? { version } : { why: 'the release server did not answer with a version' };
  } catch (error) {
    return { why: error?.name === 'TimeoutError' ? 'the release server did not answer in time' : 'the release server could not be reached' };
  }
}

/** True when today's check of this pin is still to be made, and is now recorded as made. */
function claimTodaysCheck(projectDir, pin) {
  const stateDir = path.join(process.env.XDG_STATE_HOME || path.join(os.homedir(), '.local/state'), 'bespunky');
  const file = path.join(stateDir, 'claude-pin-check.json');
  let seen = {};
  try { seen = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { /* first check */ }
  if (!seen || typeof seen !== 'object' || Array.isArray(seen)) seen = {};
  const last = seen[projectDir];
  const age = Date.now() - last?.at;
  if (last?.pin === pin && age >= 0 && age < DAY) return { due: false };
  seen[projectDir] = { pin, at: Date.now() };
  try {
    fs.mkdirSync(stateDir, { recursive: true });
    fs.writeFileSync(file, JSON.stringify(seen));
  } catch {
    return { due: false, unwritable: file };
  }
  return { due: true };
}

async function main() {
  let input = {};
  try { input = JSON.parse(fs.readFileSync(0, 'utf8')) ?? {}; } catch { /* run by hand */ }
  const projectDir = path.resolve(process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd());

  const pin = readPin(projectDir);
  if (!pin) return;

  const facts = [];
  if (pin.problem) facts.push(pin.problem);
  else {
    const check = claimTodaysCheck(projectDir, pin.version);
    const installed = installedVersion();
    const container = inContainer();
    // The pin governs the container, where a mismatch is said every session. On the host it is context, not a fault
    // (the desktop app or a self-updating CLI runs there): said with the day's check, so it is seen without becoming noise.
    const sayHere = container || check.due || check.unwritable;
    if (!sayHere) {
      // the host fact was said today
    } else if (!installed) {
      facts.push(
        container
          ? `Claude Code is pinned at ${pin.version}, but no \`claude\` answers \`--version\` on PATH here, so the pinned install likely failed. Once online, re-run \`bash ${generatedScript(projectDir) ?? '.devcontainer/post-create.sh'}\` or rebuild the container; its last lines say why.`
          : `Claude Code is pinned at ${pin.version}; could not check which version this machine runs (no \`claude\` on PATH answered \`--version\`). The pin applies in the project's devcontainer.`,
      );
    } else if (installed !== pin.version) {
      facts.push(container ? containerOffPin(projectDir, installed, pin.version) : `This machine runs Claude Code ${installed}, not the pin ${pin.version}. The pin applies to the project's devcontainer: open the project in it (if the pin changed, run ${UPGRADE} first, then rebuild it).`);
    }

    if (check.unwritable) {
      facts.push(`Claude Code is pinned at ${pin.version}; could not check for a newer version, because ${check.unwritable} cannot be written.`);
    } else if (check.due) {
      const newest = await newestPublished();
      if (!newest.version) {
        facts.push(`Claude Code is pinned at ${pin.version}; could not check whether a newer version is out (${newest.why}). Nothing else is affected; it is checked again tomorrow.`);
      } else if (isNewer(newest.version, pin.version)) {
        facts.push(`Claude Code is pinned at ${pin.version}; ${newest.version} is out. To move: change claudeCode.version in ${PIN_FILE}, run ${UPGRADE}, then rebuild the container.`);
      }
    }
  }
  if (!facts.length) return;

  const said = facts.map((fact) => `[bespunky-house] ${fact}`).join('\n');
  process.stdout.write(
    JSON.stringify({
      systemMessage: said,
      hookSpecificOutput: {
        hookEventName: 'SessionStart',
        additionalContext: `${said}\nRelay this to the user. Nothing was changed: never move, remove or install a pin unasked.`,
      },
    }),
  );
}

// Exit explicitly: an aborted fetch can leave a socket that holds the event loop open past the hook's timeout, and a
// killed hook says nothing at all.
try { await main(); } catch { /* silent */ }
process.exit(0);
