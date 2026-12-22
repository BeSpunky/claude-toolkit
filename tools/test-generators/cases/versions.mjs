// VERSIONS — a house generator never writes a version nobody chose (0.50.0).
//
// The CLASS GUARD first: `latest` reached projects from four generators because each call site restated "pin it" on
// its own and three forgot. Now there is one seam (`_utils/dependencies.ts` declareDependencies) that refuses a
// floating spec — and this suite fails if any generator goes around it, or names a floating spec anywhere in the
// payload's source outside the migrations (which quote it to rewrite it).
//
// Then the derivations that replaced the floats: @angular/fire from the INSTALLED Angular major and firebase from
// that release's own range (refusing, with the choices, when no stable release exists); the Node major from the
// project's .nvmrc; Cloud Functions' runtime from it; firebase-tools as the project's pinned devDependency.
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { requireFromRepo } from '../../test-support/payload.mjs';
import { workspace, SCOPE } from '../workspaces.mjs';

const { writeJson, readJson } = requireFromRepo('@nx/devkit');
const { FsTree } = requireFromRepo('nx/src/generators/tree');

/**
 * A real directory (the choice reads the INSTALLED @nx/angular's version table from disk) holding a fresh workspace
 * right after `nx add @nx/angular`: no @angular/core yet, @angular-devkit/core at the latest major, and a stand-in
 * @nx/angular laid out as Nx 23.3 ships it (dist/src/utils/{versions,backward-compatible-versions}.js).
 */
/** That stand-in's table: what @nx/angular 23.3 says for the majors it supports. Newest first; the first is its `latest`. */
const NX_ANGULAR = {
  22: { angularVersion: '~22.1.0', angularDevkitVersion: '~22.1.0', rxjsVersion: '~7.8.0', tsLibVersion: '^2.3.0', zoneJsVersion: '~0.16.0' },
  21: { angularVersion: '~21.2.0', angularDevkitVersion: '~21.2.0', rxjsVersion: '~7.8.0', tsLibVersion: '^2.3.0', zoneJsVersion: '~0.16.0' },
  20: { angularVersion: '~20.3.0', angularDevkitVersion: '~20.3.0', rxjsVersion: '~7.8.0', tsLibVersion: '^2.3.0', zoneJsVersion: '~0.15.0' },
};

/**
 * A table the judges are tested against, frozen here: a major with a stable @angular/fire needing a minimum Angular, one
 * with only a prerelease whose firebase is a peer, and one older. What the judge SAYS for a state must not move when
 * upstream does (the day AngularFire 22 goes stable the live table has no prerelease-only major at all, and every case
 * that states one would go red, at publish, unrelated to anything); the live table's own shape is the projection's check.
 */
const resolves = (firebase, from) => {
  const nodeMajors = Array.from({ length: 26 - from + 1 }, (_, i) => from + i);
  return { firebase, nodeMajors, nodeNeeds: from > 18 ? [{ range: `>=${from}.0.0`, nodeMajors, packages: ['@firebase/util@1.15.3'] }] : [] };
};
const release = (angularfire, firebase, minAngular, resolution) => ({
  angularfire,
  firebase,
  firebaseResolves: resolution,
  angularCore: `^${minAngular}`,
  minAngular,
  firebaseTools: '^14.0.0 || ^15.0.0',
  firebaseToolsPin: '15.32.1',
});
const FIXTURE_TABLE = {
  asOf: '2026-11-02',
  byMajor: {
    20: { stable: release('20.1.1', '^11.8.0', '20.0.0', resolves('11.10.0', 18)), prerelease: null },
    21: { stable: release('21.0.0', '^12.18.0', '21.2.0', resolves('12.19.0', 20)), prerelease: null },
    22: { stable: null, prerelease: release('22.0.0-rc.0', '^12.18.0', '22.0.0', resolves('12.19.0', 20)) },
  },
  newestAngular: 22,
  firebaseTools: '15.32.1',
  firebaseByTag: { latest: resolves('13.1.0', 24) },
};

function freshAngularWorkspace(manifest) {
  const dir = mkdtempSync(join(tmpdir(), 'house-angular-major-'));
  const nx = join(dir, 'node_modules/@nx/angular');
  mkdirSync(join(nx, 'dist/src/utils'), { recursive: true });
  writeFileSync(join(nx, 'package.json'), JSON.stringify({ name: '@nx/angular', version: '23.3.0' }));
  writeFileSync(join(nx, 'dist/src/utils/versions.js'), `module.exports = ${JSON.stringify(NX_ANGULAR[22])};\n`);
  writeFileSync(
    join(nx, 'dist/src/utils/backward-compatible-versions.js'),
    `exports.supportedVersions = [22, 21, 20];\nexports.backwardCompatibleVersions = ${JSON.stringify({ 21: NX_ANGULAR[21], 20: NX_ANGULAR[20] })};\n`,
  );
  writeFileSync(join(dir, 'package.json'), JSON.stringify(manifest));
  writeFileSync(join(dir, 'nx.json'), '{}');
  return new FsTree(dir, false);
}
const SRC = join(dirname(fileURLToPath(import.meta.url)), '../../../plugins/house/engine/nx-tools/src');
const SEAM = 'generators/_utils/dependencies.ts';
/** Files that name a floating word as a value for a reason other than writing it — each with the reason. */
const FLOATING_NAME_EXEMPT = {
  'generators/_utils/node-spec.ts': 'parses Node version aliases (nvm `latest`/`node`, a Node feature\'s `latest`) — reads, never writes a dependency',
};
/** Manifest writes past updateManifest — each with why no dependency entry can be among them. */
const MANIFEST_WRITE_EXEMPT = {
  'generators/design-system/generator.ts': 'creates a NEW library manifest of `name` + `version` only',
};

function sources(dir = SRC) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === 'migrations' ? [] : sources(path);
    return /\.(ts|json)$/.test(name) ? [path] : [];
  });
}

const deps = (tree) => {
  const pkg = readJson(tree, 'package.json');
  return { ...pkg.dependencies, ...pkg.devDependencies };
};
const installed = (tree, name, manifest) => writeJson(tree, `node_modules/${name}/package.json`, { name, ...manifest });
const pinned = /^[~^]?\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

/** Run `fn`, returning its error message (or undefined). */
const refusal = async (fn) => {
  try {
    await fn();
  } catch (error) {
    return error.message;
  }
  return undefined;
};

export default {
  name: 'versions · nothing floats, everything derives from one place',
  cases: [
    {
      name: 'no generator declares a dependency around the seam, and no source names a floating spec',
      once: 'a static scan of the payload source — no tree operation to repeat',
      setup: () => workspace(),
      run: (tree, ctx) => {
        ctx.offenders = [];
        for (const file of sources()) {
          const rel = relative(SRC, file);
          const text = readFileSync(file, 'utf8');
          if (rel !== SEAM && /\baddDependenciesToPackageJson\b/.test(text)) ctx.offenders.push(`${rel}: addDependenciesToPackageJson outside ${SEAM}`);
          // A manifest edited by a JSON helper directly, past the guarded writer (updateManifest) — the write path
          // R1-7 found open (updateJsonInPlace on package.json in three generators).
          for (const match of text.matchAll(/\b(updateJsonInPlace|updateJson|writeJson)\(\s*tree,\s*[^,]*package\.json[^,]*,/g)) {
            if (!MANIFEST_WRITE_EXEMPT[rel]) ctx.offenders.push(`${rel}: ${match[1]} on a package.json outside updateManifest`);
          }
          // A floating spec as a VALUE: 'latest' / "latest" / 'next' quoted on its own (comments and prose say latest unquoted).
          if (FLOATING_NAME_EXEMPT[rel]) continue;
          for (const match of text.matchAll(/(['"])(latest|next)\1/g)) ctx.offenders.push(`${rel}: ${match[0]}`);
        }
      },
      expect: (tree, t, ctx) => t.ok(ctx.offenders.length === 0, `floating-version sites:\n    ${ctx.offenders.join('\n    ')}`),
    },
    {
      name: 'the seam refuses every floating spec and accepts every pinned one',
      once: 'asserts a pure function',
      setup: () => workspace(),
      run: async (tree, ctx) => {
        const { declareDependencies } = ctx.load('generators/_utils/dependencies');
        ctx.refused = [];
        for (const spec of ['latest', 'next', '*', 'x', '', '22', '>=1.0.0', '1.x', 'beta', '^1.0.0 || >=2.0.0', '^1.0.0 ||']) {
          if (await refusal(() => declareDependencies(tree, 'test', { pkg: spec }))) ctx.refused.push(spec);
        }
        for (const spec of ['1.2.3', '^13.6.0', '~6.0.3', '0.1.0-alpha.0', '21.0.0-rc.1', '^12.18.0 || ^13.0.0']) declareDependencies(tree, 'test', { [`p${spec}`]: spec });
      },
      expect: (tree, t, ctx) => {
        t.equal(ctx.refused.length, 11, `refused: ${ctx.refused.join(' | ')}`);
        t.equal(deps(tree)['p^13.6.0'], '^13.6.0', 'a pinned range is written');
        t.ok(!('pkg' in deps(tree)), 'a refused spec writes nothing');
        t.equal(deps(tree)['p^12.18.0 || ^13.0.0'], '^12.18.0 || ^13.0.0', 'a union of bounded arms is written');
      },
    },
    {
      // 0.57.4 shipped a table row whose firebase range is a union, and the seam refused it: every new Angular + Firebase
      // project failed. Every range the table hands the seam must be one the seam writes.
      name: 'every firebase range in the compatibility table is one the seam writes',
      once: 'asserts a pure table',
      setup: () => workspace(),
      run: () => {},
      expect: (tree, t, ctx) => {
        const { isPinnedSpec } = ctx.load('generators/_utils/version-spec');
        const { ANGULARFIRE_BY_ANGULAR_MAJOR } = ctx.load('generators/_utils/firebase-compat');
        const rows = Object.entries(ANGULARFIRE_BY_ANGULAR_MAJOR).flatMap(([major, r]) => Object.entries(r).filter(([, v]) => v && typeof v === 'object' && 'firebase' in v).map(([k, v]) => [`${major}.${k}`, v.firebase]));
        const bad = rows.filter(([, spec]) => !isPinnedSpec(spec));
        t.ok(rows.length > 0 && bad.length === 0, `unwritable: ${bad.map((b) => b.join(' ')).join(', ')}`);
      },
    },
    {
      name: 'the seam keeps the file\'s order: sorted place in a sorted block, appended in a hand-ordered one',
      setup: () => {
        const tree = workspace();
        writeJson(tree, 'package.json', { name: 'x', dependencies: { zod: '3.0.0', angular: '1.0.0' }, devDependencies: { a: '1.0.0', c: '1.0.0' } });
        return tree;
      },
      run: (tree, ctx) => ctx.load('generators/_utils/dependencies').declareDependencies(tree, 'test', { m: '1.0.0' }, { b: '1.0.0' }),
      expect: (tree, t) => {
        const json = readJson(tree, 'package.json');
        t.equal(Object.keys(json.dependencies).join(), 'zod,angular,m', 'hand order kept, the new name last');
        t.equal(Object.keys(json.devDependencies).join(), 'a,b,c', 'sorted block stays sorted');
      },
    },
    {
      name: 'the seam never touches what the project already declares',
      setup: () => {
        const tree = workspace();
        writeJson(tree, 'package.json', { name: 'x', dependencies: { firebase: '^10.0.0' } });
        return tree;
      },
      run: (tree, ctx) => ctx.load('generators/_utils/dependencies').declareDependencies(tree, 'test', {}, { firebase: '^11.8.0' }),
      expect: (tree, t) => {
        t.equal(readJson(tree, 'package.json').dependencies.firebase, '^10.0.0', 'kept');
        t.ok(!readJson(tree, 'package.json').devDependencies?.firebase, 'not added to the other block');
      },
    },
    {
      name: 'Angular 20 installed: @angular/fire for 20, firebase exactly its own range',
      setup: () => {
        const tree = workspace();
        installed(tree, '@angular/core', { version: '20.3.4' });
        return tree;
      },
      run: (tree, ctx) => ctx.load('adapters/angular/angularfire').declareBrowserSdk(tree),
      expect: (tree, t, ctx) => {
        const { ANGULARFIRE_BY_ANGULAR_MAJOR } = ctx.load('generators/_utils/firebase-compat');
        const row = ANGULARFIRE_BY_ANGULAR_MAJOR[20].stable;
        t.equal(deps(tree)['@angular/fire'], row.angularfire, '@angular/fire');
        t.equal(deps(tree).firebase, row.firebase, 'firebase = @angular/fire\'s own dependencies.firebase');
        t.ok(pinned.test(deps(tree)['@angular/fire']), 'exact');
      },
    },
    {
      name: 'the declared Angular range is read when nothing is installed',
      setup: () => {
        const tree = workspace();
        writeJson(tree, 'package.json', { name: 'x', dependencies: { '@angular/core': '~20.1.0' } });
        return tree;
      },
      run: (tree, ctx) => ctx.load('adapters/angular/angularfire').declareBrowserSdk(tree),
      expect: (tree, t) => t.ok(deps(tree)['@angular/fire']?.startsWith('20.'), `got ${deps(tree)['@angular/fire']}`),
    },
    ...[
      { angular: '22.1.2', says: /No stable @angular\/fire supported Angular 22 as of \d{4}-\d\d-\d\d[\s\S]*22\.0\.0-rc[\s\S]*Angular 21/ },
      { angular: '99.0.0', says: /newer than this toolkit's @angular\/fire table/ },
      { angular: '15.2.0', says: /older than any @angular\/fire the house supports/ },
    ].map(({ angular, says }) => ({
      name: `Angular ${angular}: refuses, saying what is true and what to do — and writes nothing`,
      once: 'the operation throws by design',
      setup: () => {
        const tree = workspace();
        installed(tree, '@angular/core', { version: angular });
        return tree;
      },
      run: async (tree, ctx) => {
        ctx.error = await refusal(() => ctx.load('adapters/angular/angularfire').declareBrowserSdk(tree, FIXTURE_TABLE));
      },
      expect: (tree, t, ctx) => {
        t.ok(says.test(ctx.error ?? ''), `refusal: ${ctx.error}`);
        t.ok(!deps(tree)['@angular/fire'] && !deps(tree).firebase, 'nothing declared');
      },
    })),
    {
      name: 'new + firebase: a fresh workspace is created at the newest Angular @angular/fire supports, and says why',
      setup: () => freshAngularWorkspace({ name: 'shop', devDependencies: { '@angular-devkit/core': '~22.1.0', '@nx/angular': '23.3.0', typescript: '~6.0.3' } }),
      run: (tree, ctx) => ctx.load('adapters/angular/angularfire').pinAngularForFirebase(tree),
      expect: (tree, t, ctx) => {
        const { ANGULARFIRE_BY_ANGULAR_MAJOR, ANGULAR_TYPESCRIPT_BY_MAJOR } = ctx.load('generators/_utils/firebase-compat');
        // Whatever the live table's answer is today: the newest stable @angular/fire that @nx/angular can create.
        const newest = Math.max(...Object.entries(ANGULARFIRE_BY_ANGULAR_MAJOR).filter(([major, r]) => r.stable && NX_ANGULAR[major]).map(([m]) => Number(m)));
        const nx = NX_ANGULAR[newest];
        t.equal(readJson(tree, 'package.json').dependencies?.['@angular/core'], nx.angularVersion, `@nx/angular's own range for Angular ${newest}`);
        t.equal(readJson(tree, 'package.json').devDependencies['@angular-devkit/core'], nx.angularDevkitVersion, 'the devkit init added is realigned');
        // The WHOLE runtime: @nx/angular adds it only when @angular/core is undeclared (the R1-0 follow-on: a workspace
        // with no @angular/compiler, router or zone.js), so the pin declares what it would have.
        const dependencies = readJson(tree, 'package.json').dependencies;
        for (const name of ['@angular/common', '@angular/compiler', '@angular/forms', '@angular/platform-browser', '@angular/router']) t.equal(dependencies[name], nx.angularVersion, name);
        t.equal(dependencies['zone.js'], ctx.load('adapters/angular/workspace-angular').appIsZoneless(newest) ? undefined : nx.zoneJsVersion, 'zone.js only for an app that is not zoneless');
        t.equal(dependencies.rxjs, nx.rxjsVersion, 'rxjs');
        t.equal(readJson(tree, 'package.json').devDependencies.typescript, ANGULAR_TYPESCRIPT_BY_MAJOR[newest].pin, `the TypeScript Angular ${newest}'s toolchain accepts`);
        const says = new RegExp(`Angular ${newest} — the newest major @angular/fire supports; upgrade when AngularFire ships ${newest + 1}\\+`);
        t.equal(ctx.logs.some((line) => says.test(line)), newest < 22, `says why it is not @nx/angular's newest, only when it is not: ${ctx.logs}`);
      },
    },
    {
      name: 'an EXISTING workspace keeps its Angular — the choice is creation-time only',
      setup: () => freshAngularWorkspace({ name: 'shop', dependencies: { '@angular/core': '~21.2.0' } }),
      run: (tree, ctx) => ctx.load('adapters/angular/angularfire').pinAngularForFirebase(tree),
      expect: (tree, t) => t.equal(readJson(tree, 'package.json').dependencies['@angular/core'], '~21.2.0', 'untouched'),
    },
    {
      name: 'Angular 22 with the pair declared by hand, firebase a PEER of @angular/fire (from 22): kept, and judged a coherent pair on the range it peers',
      setup: () => {
        const tree = workspace();
        writeJson(tree, 'package.json', { name: 'x', dependencies: { '@angular/fire': '22.0.0-rc.0', firebase: '^12.18.0' } });
        installed(tree, '@angular/core', { version: '22.1.2' });
        installed(tree, '@angular/fire', { version: '22.0.0-rc.0', peerDependencies: { firebase: '^12.18.0' } });
        return tree;
      },
      run: (tree, ctx) => ctx.load('adapters/angular/angularfire').declareBrowserSdk(tree, FIXTURE_TABLE),
      expect: (tree, t, ctx) => {
        t.equal(deps(tree)['@angular/fire'], '22.0.0-rc.0', 'kept');
        t.ok(!ctx.logs.some((line) => line.startsWith('[warn]')), `no warning for a coherent pair: ${ctx.logs}`);
        const verdict = ctx.load('adapters/angular/angularfire-judge').coherentPair(ctx.load('adapters/angular/angularfire').readBrowserSdkFacts(tree), FIXTURE_TABLE);
        t.equal(verdict.pair?.firebase, '^12.18.0', 'the pair is read from the peer; read from `dependencies` alone there is none');
      },
    },
    {
      // Nothing else installs a peer: this declaration is the only thing bringing the SDK into the project.
      name: 'Angular 22 with @angular/fire 22 installed and no firebase declared: firebase is declared from the PEER range',
      setup: () => {
        const tree = workspace();
        writeJson(tree, 'package.json', { name: 'x', dependencies: { '@angular/fire': '22.0.0-rc.0' } });
        installed(tree, '@angular/core', { version: '22.1.2' });
        installed(tree, '@angular/fire', { version: '22.0.0-rc.0', peerDependencies: { firebase: '^12.18.0' } });
        return tree;
      },
      run: (tree, ctx) => ctx.load('adapters/angular/angularfire').declareBrowserSdk(tree, FIXTURE_TABLE),
      expect: (tree, t) => t.equal(deps(tree).firebase, '^12.18.0', 'the range it peers'),
    },
    ...['^12.19.0', '~12.19.0', '12.19.0'].map((root) => ({
      name: `firebase a PEER of @angular/fire, root "${root}" inside the range: right, and nothing is said about it`,
      setup: () => {
        const tree = workspace();
        writeJson(tree, 'package.json', { name: 'x', dependencies: { '@angular/fire': '22.0.0-rc.0', firebase: root } });
        installed(tree, '@angular/core', { version: '22.1.2' });
        installed(tree, '@angular/fire', { version: '22.0.0-rc.0', peerDependencies: { firebase: '^12.18.0' } });
        return tree;
      },
      run: (tree, ctx) => ctx.load('adapters/angular/angularfire').declareBrowserSdk(tree, FIXTURE_TABLE),
      expect: (tree, t, ctx) => t.ok(!ctx.logs.some((line) => line.startsWith('[warn]')), `no warning: ${ctx.logs}`),
    })),
    {
      name: 'a project still on the prerelease it was told to use, now that a stable release exists: it is told, once a table knows',
      setup: () => {
        const tree = workspace();
        writeJson(tree, 'package.json', { name: 'x', dependencies: { '@angular/fire': '21.0.0-rc.1', firebase: '^12.18.0' } });
        installed(tree, '@angular/core', { version: '21.2.1' });
        installed(tree, '@angular/fire', { version: '21.0.0-rc.1', dependencies: { firebase: '^12.18.0' } });
        return tree;
      },
      run: (tree, ctx) => ctx.load('adapters/angular/angularfire').declareBrowserSdk(tree, FIXTURE_TABLE),
      expect: (tree, t, ctx) => {
        t.ok(!ctx.logs.some((line) => line.startsWith('[warn]')), `no warning: ${ctx.logs}`);
        t.ok(ctx.logs.some((line) => /21\.0\.0-rc\.1 is a prerelease, and 21\.0\.0 is the stable release for Angular 21 as of 2026-11-02[\s\S]*"@angular\/fire": "21\.0\.0", "firebase": "\^12\.18\.0"/.test(line)), `said: ${ctx.logs}`);
        t.equal(deps(tree)['@angular/fire'], '21.0.0-rc.1', 'a generator reports, never rewrites a declared spec');
      },
    },
    {
      // Its major HAS a stable release; this Angular is only below what the release accepts. "No stable existed" would be false.
      name: 'Angular 21.1 on a pinned @angular/fire 20, where 21.0.0 needs Angular 21.2: says what to do, never that no stable release exists',
      setup: () => {
        const tree = workspace();
        writeJson(tree, 'package.json', { name: 'x', dependencies: { '@angular/core': '~21.1.0', '@angular/fire': '20.1.1', firebase: '^11.8.0' } });
        installed(tree, '@angular/core', { version: '21.1.3' });
        installed(tree, '@angular/fire', { version: '20.1.1', dependencies: { firebase: '^11.8.0' } });
        return tree;
      },
      run: (tree, ctx) => ctx.load('adapters/angular/angularfire').declareBrowserSdk(tree, FIXTURE_TABLE),
      expect: (tree, t, ctx) => {
        t.ok(!ctx.logs.some((line) => /no stable/i.test(line)), `no false claim: ${ctx.logs}`);
        t.ok(ctx.logs.some((line) => /built for Angular 20, but this workspace runs Angular 21\.1\.3[\s\S]*Update Angular within 21\.x to 21\.2\.0/.test(line)), `said: ${ctx.logs}`);
      },
    },
    {
      // AngularFire 22 moved firebase to its peers. Read only from `dependencies`, this drift goes unseen.
      name: 'Angular 22, firebase a PEER of @angular/fire: a root firebase outside its range is still reported',
      setup: () => {
        const tree = workspace();
        writeJson(tree, 'package.json', { name: 'x', dependencies: { '@angular/fire': '22.0.0-rc.0', firebase: '^11.8.0' } });
        installed(tree, '@angular/core', { version: '22.1.2' });
        installed(tree, '@angular/fire', { version: '22.0.0-rc.0', peerDependencies: { firebase: '^12.18.0' } });
        return tree;
      },
      run: (tree, ctx) => ctx.load('adapters/angular/angularfire').declareBrowserSdk(tree, FIXTURE_TABLE),
      expect: (tree, t, ctx) => {
        t.ok(ctx.logs.some((line) => /declares firebase "\^11\.8\.0", but @angular\/fire 22\.0\.0-rc\.0 peers firebase "\^12\.18\.0" — an unmet peer: npm refuses/.test(line)), `the drift is named, as what it is: ${ctx.logs}`);
        t.ok(!ctx.logs.some((line) => /two Firebase SDKs/.test(line)), 'a peer never nests a second SDK');
        t.equal(deps(tree).firebase, '^11.8.0', 'a generator reports, never rewrites a declared spec');
      },
    },
    {
      name: 'Angular 22 + @angular/fire 20 installed, both "latest": the ordered advice of the judge the 0.50.0 migration shares — never "set firebase" alone',
      setup: () => {
        const tree = workspace();
        writeJson(tree, 'package.json', { name: 'x', dependencies: { '@angular/core': '~22.1.0', '@angular/fire': 'latest', firebase: 'latest' } });
        installed(tree, '@angular/core', { version: '22.1.2' });
        installed(tree, '@angular/fire', { version: '20.1.0', dependencies: { firebase: '^11.8.0' } });
        return tree;
      },
      run: (tree, ctx) => ctx.load('adapters/angular/angularfire').declareBrowserSdk(tree, FIXTURE_TABLE),
      expect: (tree, t, ctx) => {
        const report = ctx.logs.find((line) => line.includes('"@angular/fire": "latest" and "firebase": "latest"')) ?? '';
        t.ok(/1\. Use the prerelease built for Angular 22[\s\S]*2\. Pin the installed @angular\/fire 20\.1\.0[\s\S]*3\. Move to Angular 21[\s\S]*4\. Declare another[^\n]*peerDependencies\.firebase/.test(report), `ordered choices: ${ctx.logs}`);
        t.ok(!ctx.logs.some((line) => /two Firebase SDKs/.test(line)), 'no half-advice');
        t.equal(deps(tree)['@angular/fire'], 'latest', 'a generator reports, never rewrites a declared spec');
      },
    },
    {
      // FINAL-GATE §1: on firebase 13's release day the advice read "Pin what is installed: firebase ^11.8.0" while the
      // ROOT firebase installed was 13.0.0 — which the project's Node 22 cannot even install (@firebase/ai@3.0.0 needs
      // >=24.12.0). The advice now describes the real installed state and what the pin does to it.
      name: 'Angular 22, @angular/fire 20 + firebase 13 installed on Node 22, both "latest": the advice names the REAL root firebase and the Node it needs',
      setup: () => {
        const tree = workspace();
        tree.write('.nvmrc', '22\n');
        writeJson(tree, 'package.json', { name: 'x', dependencies: { '@angular/core': '~22.1.0', '@angular/fire': 'latest', firebase: 'latest' } });
        installed(tree, '@angular/core', { version: '22.1.2' });
        installed(tree, '@angular/fire', { version: '20.1.1', dependencies: { firebase: '^11.8.0' } });
        installed(tree, 'firebase', { version: '13.0.0', dependencies: { '@firebase/ai': '3.0.0', '@firebase/util': '1.15.3' } });
        installed(tree, '@firebase/ai', { version: '3.0.0', engines: { node: '>=24.12.0' }, dependencies: { '@firebase/util': '1.15.3' } });
        installed(tree, '@firebase/util', { version: '1.15.3', engines: { node: '>=20.0.0' } });
        return tree;
      },
      run: (tree, ctx) => ctx.load('adapters/angular/angularfire').declareBrowserSdk(tree, FIXTURE_TABLE),
      expect: (tree, t, ctx) => {
        const report = ctx.logs.find((line) => line.includes('"@angular/fire": "latest" and "firebase": "latest"')) ?? '';
        t.ok(!/Pin what is installed/.test(report), `no claim that ^11.8.0 is what is installed: ${report}`);
        t.ok(
          /already moved: the installed firebase 13\.0\.0 needs Node >=24\.12\.0 \(@firebase\/ai@3\.0\.0\); this project's Node is 22 \(\.nvmrc\)/.test(report),
          `the drift is named, with the requirement, who states it, and the project's Node: ${report}`,
        );
        t.ok(
          /2\. Pin the installed @angular\/fire 20\.1\.1 with the firebase range it carries: "@angular\/fire": "20\.1\.1", "firebase": "\^11\.8\.0"[^\n]*root firebase installed today is 13\.0\.0 \(outside that range, and needs a newer Node than this project's\): the reinstall replaces it with firebase 11\.10\.0/.test(report),
          `the pin's choice says what is really installed and what the pin does to it: ${report}`,
        );
        t.ok(/1\. Use the prerelease[\s\S]*3\. Move to Angular 21[\s\S]*4\. Declare another/.test(report), `then the other choices, in order: ${report}`);
      },
    },
    {
      name: 'Node is part of the pair: a release whose firebase the project\'s Node cannot install is NEVER chosen — the refusal says why and how to move',
      setup: () => {
        const tree = workspace();
        writeJson(tree, 'package.json', { name: 'x' });
        return tree;
      },
      run: () => undefined,
      expect: (tree, t, ctx) => {
        const judge = ctx.load('adapters/angular/angularfire-judge');
        const compat = ctx.load('generators/_utils/firebase-compat');
        const live = judge.tableOf(compat, ctx.load('generators/_utils/versions').FIREBASE_TOOLS_VERSION);
        // The live table, with Angular 20's firebase moved to one that needs Node 24 (as firebase 13 does).
        const needs24 = { firebase: '13.0.0', nodeMajors: [24, 25, 26], nodeNeeds: [{ range: '>=24.12.0', nodeMajors: [24, 25, 26], packages: ['@firebase/ai@3.0.0'] }] };
        const table = { ...live, byMajor: { ...live.byMajor, 20: { stable: { ...live.byMajor[20].stable, firebaseResolves: needs24 }, prerelease: null } } };
        const facts = (major) => ({
          angular: { version: '20.3.4', major: 20, from: 'installed' },
          declared: {},
          installedFire: null,
          node: { major, from: '.nvmrc' },
          installedFirebase: null,
        });
        const refused = judge.coherentPair(facts(22), table);
        t.ok('refusal' in refused, 'Node 22: no pair chosen');
        const text = 'refusal' in refused ? judge.renderAdvice('', refused.refusal) : '';
        t.ok(/firebase 13\.0\.0 needs Node >=24\.12\.0 \(@firebase\/ai@3\.0\.0\); this project's Node is 22 \(\.nvmrc\)/.test(text), `the refusal names the Node: ${text}`);
        t.ok(/1\. Move this project to Node 24 or later/.test(text), `and how to move: ${text}`);
        t.ok('pair' in judge.coherentPair(facts(24), table), 'Node 24: the same release is chosen');
        t.ok('pair' in judge.coherentPair({ ...facts(22), node: null }, table), 'no declared Node: nothing to judge against, the release stands');
        // A floating "latest" with nothing installed: what it installs as of the table, and whether this Node can.
        const tagged = live.firebaseByTag.latest;
        const gap = judge.firebaseNodeGap(tagged, { major: 22, from: '.nvmrc' });
        t.ok(tagged.nodeMajors.includes(22) ? gap === undefined : /this project's Node is 22/.test(gap ?? ''), `the latest tag (${tagged.firebase}) judged: ${gap}`);
      },
    },
    {
      // `nodeMajors` stops where Node stopped the day the table was projected. That is the scan ending, not a refusal.
      name: 'only a recorded engines.node refuses a Node: a major outside the table\'s scan is not refused for being outside it',
      setup: () => workspace(),
      run: () => undefined,
      expect: (tree, t, ctx) => {
        const { firebaseNodeGap } = ctx.load('adapters/angular/angularfire-judge');
        const node = (major) => ({ major, from: '.nvmrc' });
        const noEngines = resolves('11.10.0', 18);
        const floor = resolves('12.19.0', 20);
        t.equal(firebaseNodeGap(noEngines, node(28)), undefined, 'above the scan, no engines');
        t.equal(firebaseNodeGap(noEngines, node(16)), undefined, 'below the scan, no engines: never "needs Node ;"');
        t.equal(firebaseNodeGap(floor, node(28)), undefined, 'above the scan, a floor it clears: never ">=20 … this project\'s Node is 28"');
        t.ok(/needs Node >=20\.0\.0/.test(firebaseNodeGap(floor, node(16)) ?? ''), 'below a recorded floor: refused, naming it');
        const bounded = { firebase: '9.0.0', nodeMajors: [22, 24], nodeNeeds: [{ range: '^22 || ^24', nodeMajors: [22, 24], packages: ['a@1'] }] };
        t.ok(/needs Node \^22 \|\| \^24/.test(firebaseNodeGap(bounded, node(28)) ?? ''), 'a range with a ceiling still refuses above it');
      },
    },
    {
      name: 'Angular 22 running a pinned @angular/fire 20 stopgap: an info line (no nagging), dated — the table is a snapshot',
      setup: () => {
        const tree = workspace();
        writeJson(tree, 'package.json', { name: 'x', dependencies: { '@angular/core': '~22.1.0', '@angular/fire': '20.1.0', firebase: '^11.8.0' } });
        installed(tree, '@angular/core', { version: '22.1.2' });
        installed(tree, '@angular/fire', { version: '20.1.0', dependencies: { firebase: '^11.8.0' } });
        return tree;
      },
      run: (tree, ctx) => ctx.load('adapters/angular/angularfire').declareBrowserSdk(tree, FIXTURE_TABLE),
      expect: (tree, t, ctx) => {
        t.ok(!ctx.logs.some((line) => line.startsWith('[warn]')), `no warning: ${ctx.logs}`);
        t.ok(ctx.logs.some((line) => /built for Angular 20\) runs on Angular 22\.1\.2[\s\S]*as of \d{4}-\d\d-\d\d/.test(line)), `said: ${ctx.logs}`);
        t.ok(!ctx.logs.some((line) => /\byet\b/.test(line)), 'no live claim ("yet") from a frozen table');
      },
    },
    {
      name: 'a firebase that disagrees with the installed @angular/fire is NAMED (the two-SDK state)',
      setup: () => {
        const tree = workspace();
        writeJson(tree, 'package.json', { name: 'x', dependencies: { '@angular/fire': '20.1.0', firebase: '12.19.0' } });
        installed(tree, '@angular/fire', { version: '20.1.0', dependencies: { firebase: '^11.8.0' } });
        return tree;
      },
      run: (tree, ctx) => ctx.load('adapters/angular/angularfire').declareBrowserSdk(tree),
      expect: (tree, t, ctx) => {
        t.ok(ctx.logs.some((line) => /two Firebase SDKs[\s\S]*"firebase": "\^11\.8\.0"/.test(line)), `warned: ${ctx.logs}`);
        t.equal(deps(tree).firebase, '12.19.0', 'reported, never rewritten by a generator');
      },
    },
    {
      name: '.nvmrc: seeded once with the house major, then read in nvm\'s grammar — versions, x-ranges, comments, aliases',
      once: 'asserts the seed and the parser in sequence',
      setup: () => workspace(),
      run: async (tree, ctx) => {
        const { projectNodeMajor } = ctx.load('generators/_utils/node-version');
        const { HOUSE_NODE_MAJOR } = ctx.load('generators/_utils/versions');
        const { NODE_NEWEST_LTS_MAJOR, NODE_LTS_CODENAMES } = ctx.load('generators/_utils/node-facts');
        ctx.facts = { lts: String(NODE_NEWEST_LTS_MAJOR), iron: String(NODE_LTS_CODENAMES.iron) };
        ctx.seeded = [projectNodeMajor(tree), tree.read('.nvmrc', 'utf8'), HOUSE_NODE_MAJOR];
        ctx.read = {};
        for (const text of ['v22.11.0\n', '22.x\n', '# the team runs\n22 # LTS\n\n', 'lts/*\n', 'lts/iron\n']) {
          tree.write('.nvmrc', text);
          ctx.read[text] = projectNodeMajor(tree);
        }
        ctx.refused = {};
        for (const text of ['system\n', 'my-alias\n', '22\n24\n']) {
          tree.write('.nvmrc', text);
          ctx.refused[text] = await refusal(() => projectNodeMajor(tree));
        }
      },
      expect: (tree, t, ctx) => {
        const [major, file, house] = ctx.seeded;
        t.equal(major, house, 'the house seed');
        t.equal(file, `${house}\n`, 'written to .nvmrc');
        t.equal(ctx.read['v22.11.0\n'], '22', 'v22.11.0 → 22');
        t.equal(ctx.read['22.x\n'], '22', '22.x → 22');
        t.equal(ctx.read['# the team runs\n22 # LTS\n\n'], '22', 'comments and blanks dropped');
        t.equal(ctx.read['lts/*\n'], ctx.facts.lts, 'lts/* → the newest LTS as of the facts');
        t.equal(ctx.read['lts/iron\n'], ctx.facts.iron, 'lts/<codename> → its major');
        t.ok(ctx.logs.some((line) => /lts\/\* \(Node \d+ as of \d{4}-\d\d-\d\d\)/.test(line)), 'a moving alias is resolved OUT LOUD, dated');
        for (const [text, error] of Object.entries(ctx.refused)) t.ok(/names no Node the house can resolve/.test(error ?? ''), `refused ${JSON.stringify(text)}: ${error}`);
      },
    },
    {
      name: 'Node: one source — .node-version and Volta are read when there is no .nvmrc, never a second file seeded; disagreements are named',
      once: 'asserts the reader in sequence',
      setup: () => workspace(),
      run: (tree, ctx) => {
        const { projectNodeMajor, nodeVersionFile } = ctx.load('generators/_utils/node-version');
        tree.write('.node-version', '20.11.1\n');
        ctx.nodeVersion = [projectNodeMajor(tree), nodeVersionFile(tree), tree.exists('.nvmrc')];
        tree.delete('.node-version');
        writeJson(tree, 'package.json', { name: 'x', volta: { node: '22.11.0' }, engines: { node: '>=24' } });
        ctx.volta = [projectNodeMajor(tree), nodeVersionFile(tree), tree.exists('.nvmrc')];
      },
      expect: (tree, t, ctx) => {
        t.equal(JSON.stringify(ctx.nodeVersion), JSON.stringify(['20', '.node-version', false]), '.node-version is the source; no .nvmrc written');
        t.equal(JSON.stringify(ctx.volta), JSON.stringify(['22', 'package.json', false]), 'volta.node is the source; no .nvmrc written');
        t.ok(ctx.logs.some((line) => /engines\.node ">=24" does not admit Node 22/.test(line)), `engines disagreement named: ${ctx.logs}`);
      },
    },
    {
      name: 'Node: a project with no version file is seeded from the Node its devcontainer ALREADY runs, never the house default',
      setup: () => {
        const tree = workspace();
        tree.write('.devcontainer/devcontainer.json', '{\n  // the stock VS Code template\n  "image": "mcr.microsoft.com/devcontainers/typescript-node:1-22-bookworm",\n}\n');
        return tree;
      },
      run: (tree, ctx) => {
        ctx.major = ctx.load('generators/_utils/node-version').projectNodeMajor(tree);
      },
      expect: (tree, t, ctx) => {
        t.equal(ctx.major, '22', 'typescript-node:1-22-bookworm is image 1, Node 22');
        t.equal(tree.read('.nvmrc', 'utf8'), '22\n', 'seeded with it');
      },
    },
    {
      name: 'Node: an unreadable devcontainer Node is refused, never guessed; an odd major refuses the house image by name',
      once: 'the operations throw by design',
      setup: () => workspace(),
      run: async (tree, ctx) => {
        const { projectNodeMajor, assertNodeImage } = ctx.load('generators/_utils/node-version');
        tree.write('.devcontainer/devcontainer.json', '{ "build": { "dockerfile": "Dockerfile" } }');
        tree.write('.devcontainer/Dockerfile', 'FROM ubuntu:24.04\nRUN apt-get install -y nodejs\n');
        ctx.unreadable = await refusal(() => projectNodeMajor(tree));
        ctx.wrote = tree.exists('.nvmrc');
        tree.write('.nvmrc', '23\n');
        ctx.odd = await refusal(() => assertNodeImage(tree, projectNodeMajor(tree)));
      },
      expect: (tree, t, ctx) => {
        t.ok(/cannot be read[\s\S]*will not guess/.test(ctx.unreadable ?? ''), `refused: ${ctx.unreadable}`);
        t.ok(!ctx.wrote, 'no .nvmrc guessed');
        t.ok(/publishes no Node 23 image/.test(ctx.odd ?? ''), `odd major: ${ctx.odd}`);
      },
    },
    {
      name: 'Angular library test runner follows the workspace\'s Angular major (vitest-angular needs 21+ and a build)',
      once: 'asserts a pure choice',
      setup: () => workspace(),
      run: (tree, ctx) => {
        const { libraryUnitTestRunner } = ctx.load('adapters/angular/workspace-angular');
        ctx.choices = {};
        for (const core of ['~20.3.0', '~21.2.0', '~22.1.0']) {
          writeJson(tree, 'package.json', { name: 'x', dependencies: { '@angular/core': core } });
          ctx.choices[core] = [libraryUnitTestRunner(tree, true), libraryUnitTestRunner(tree, false)];
        }
        writeJson(tree, 'package.json', { name: 'x' });
        ctx.unknown = libraryUnitTestRunner(tree, true);
      },
      expect: (tree, t, ctx) => {
        t.equal(JSON.stringify(ctx.choices['~20.3.0']), JSON.stringify([undefined, undefined]), 'Angular 20: @nx/angular\'s own default (jest)');
        t.equal(JSON.stringify(ctx.choices['~21.2.0']), JSON.stringify(['vitest-angular', 'vitest-analog']), 'Angular 21: vitest-angular for a built lib');
        t.equal(JSON.stringify(ctx.choices['~22.1.0']), JSON.stringify(['vitest-angular', 'vitest-analog']), 'Angular 22 likewise');
        t.equal(ctx.unknown, undefined, 'no Angular yet: left to @nx/angular');
      },
    },
    {
      name: 'firebase-tools follows @angular/fire\'s peer: Angular 19 + firebase gets the in-range pin named (npm would ERESOLVE)',
      setup: () => {
        const tree = workspace();
        writeJson(tree, 'package.json', { name: 'x', dependencies: { '@angular/core': '^19.0.0' }, devDependencies: { 'firebase-tools': '15.32.1' } });
        installed(tree, '@angular/core', { version: '19.2.1' });
        return tree;
      },
      run: (tree, ctx) => ctx.load('adapters/angular/angularfire').declareBrowserSdk(tree),
      expect: (tree, t, ctx) => {
        t.equal(deps(tree)['@angular/fire'], '19.2.0', 'the release for Angular 19');
        t.ok(ctx.logs.some((line) => /peers firebase-tools "\^13\.0\.0"[\s\S]*"firebase-tools": "13\.\d+\.\d+"/.test(line)), `said: ${ctx.logs}`);
      },
    },
    {
      name: 'every manifest write is guarded: updateManifest refuses a floating version (a workspace link passes)',
      once: 'the operation throws by design',
      setup: () => {
        const tree = workspace();
        writeJson(tree, 'libs/a/package.json', { name: '@x/a', version: '0.0.1' });
        writeJson(tree, 'libs/a/project.json', { name: 'a', root: 'libs/a' });
        return tree;
      },
      run: async (tree, ctx) => {
        const { updateManifest } = ctx.load('generators/_utils/dependencies');
        ctx.before = tree.read('package.json', 'utf8');
        ctx.refused = {};
        for (const spec of ['latest', '^22', '>=1.0.0', '1.x', '*']) {
          ctx.refused[spec] = await refusal(() => updateManifest(tree, 'package.json', 'test', (json) => ({ ...json, dependencies: { pkg: spec } })));
        }
        ctx.after = tree.read('package.json', 'utf8');
        updateManifest(tree, 'package.json', 'test', (json) => ({ ...json, dependencies: { '@x/a': '*', pinned: '^1.2.3' } }));
      },
      expect: (tree, t, ctx) => {
        for (const [spec, error] of Object.entries(ctx.refused)) t.ok(/refusing to write a floating dependency/.test(error ?? ''), `refused "${spec}"`);
        t.equal(ctx.after, ctx.before, 'a refused write leaves the file as it was');
        t.equal(deps(tree)['@x/a'], '*', 'a workspace link passes');
      },
    },
    {
      name: 'firebase-emulators: firebase-tools is a pinned devDependency, every version it writes is pinned, functions run on .nvmrc',
      setup: () => {
        const tree = workspace();
        tree.write('.nvmrc', '22\n');
        return tree;
      },
      run: (tree, ctx) => ctx.load('generators/firebase-emulators/generator').default(tree, { workspaceName: SCOPE }),
      expect: (tree, t, ctx) => {
        const { FIREBASE_TOOLS_VERSION } = ctx.load('generators/_utils/versions');
        t.equal(readJson(tree, 'package.json').devDependencies['firebase-tools'], FIREBASE_TOOLS_VERSION, 'firebase-tools');
        const floating = Object.entries(deps(tree)).filter(([, spec]) => !pinned.test(spec));
        t.ok(floating.length === 0, `floating: ${JSON.stringify(floating)}`);
        t.equal(t.json('apps/functions/package.json')?.engines?.node, '22', 'functions engines follow .nvmrc');
      },
    },
    {
      name: 'firebase-emulators: a Node Cloud Functions lacks gets the nearest runtime below it — said, not silent',
      setup: () => {
        const tree = workspace();
        tree.write('.nvmrc', '99\n');
        return tree;
      },
      run: (tree, ctx) => ctx.load('generators/firebase-emulators/generator').default(tree, { workspaceName: SCOPE }),
      expect: (tree, t, ctx) => {
        const { FUNCTIONS_NODE_RUNTIMES } = ctx.load('generators/_utils/firebase-compat');
        const newest = FUNCTIONS_NODE_RUNTIMES[FUNCTIONS_NODE_RUNTIMES.length - 1];
        t.equal(t.json('apps/functions/package.json')?.engines?.node, newest, 'the newest GA runtime');
        t.ok(ctx.logs.some((line) => new RegExp(`deploys Cloud Functions on Node ${newest}, the nearest GA runtime: the project runs Node 99`).test(line)), `said: ${ctx.logs}`);
      },
    },
    {
      // A `lts/*` project moved past the newest runtime by a table refresh is this state: its manifest is "right", and still not the Node it runs.
      name: 'firebase-emulators: an existing manifest already on the nearest runtime still says the project runs another Node, on every run',
      setup: (ctx) => {
        const tree = workspace();
        const { FUNCTIONS_NODE_RUNTIMES } = ctx.load('generators/_utils/firebase-compat');
        tree.write('.nvmrc', '99\n');
        writeJson(tree, 'apps/functions/package.json', { name: 'functions', engines: { node: FUNCTIONS_NODE_RUNTIMES[FUNCTIONS_NODE_RUNTIMES.length - 1] } });
        return tree;
      },
      run: (tree, ctx) => ctx.load('generators/firebase-emulators/generator').default(tree, { workspaceName: SCOPE }),
      expect: (tree, t, ctx) => t.ok(ctx.logs.some((line) => /the nearest GA runtime: the project runs Node 99 \(\.nvmrc\)/.test(line)), `said: ${ctx.logs}`),
    },
    {
      name: 'firebase-emulators: an existing manifest on another runtime is reported, never rewritten',
      setup: () => {
        const tree = workspace();
        tree.write('.nvmrc', '24\n');
        writeJson(tree, 'apps/functions/package.json', { name: 'functions', engines: { node: '22' } });
        return tree;
      },
      run: (tree, ctx) => ctx.load('generators/firebase-emulators/generator').default(tree, { workspaceName: SCOPE }),
      expect: (tree, t, ctx) => {
        t.equal(t.json('apps/functions/package.json')?.engines?.node, '22', 'kept');
        t.ok(ctx.logs.some((line) => /deploys Cloud Functions on Node "22", but the project's Node \(\.nvmrc\) is 24/.test(line)), `said: ${ctx.logs}`);
      },
    },
  ],
};
