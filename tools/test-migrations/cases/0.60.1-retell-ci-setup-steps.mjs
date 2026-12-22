// 0.60.1 — a deploy setup step recorded as told by a release that did not print it, or printed it unusably.
const MARKER = '.bespunky/ci.json';
const FIREBASE = { production: { target: 'default', branches: ['main'] } };
/** As 0.59.0 wrote it: the providers' record, whatever was printed. */
const marker = (cloud, rest = {}) => ({ about: 'about', files: [], cloud, configurations: { 'postgres:deploy': ['ci-production'] }, ...rest });
const write = (tree, value) => tree.write(MARKER, `${JSON.stringify(value, null, 2)}\n`);
const SCRIPT = 'tools/setup-gcp.sh';
const OWN = { files: [SCRIPT], pending: 'this repo already deploys from .github/workflows/ship.yml' };
const HOUSE = { files: ['.github/workflows/deploy.yml', SCRIPT] };
/** A file of the project's own at the script's path: the house wrote the workflow only. */
const FOREIGN_SCRIPT = { files: ['.github/workflows/deploy.yml'] };

export default {
  name: '0.60.1 · retell-ci-setup-steps',
  ladder: ['0.60.1/retell-ci-setup-steps'],
  cases: [
    {
      name: 'beside the project\'s own workflow: the unprinted record goes, and nothing else in the marker moves',
      setup: (tree) => write(tree, marker({ postgres: { production: { branches: ['main'] } }, firebase: FIREBASE }, OWN)),
      expect: (tree, t, logs) => {
        t.equal(t.json(MARKER), marker({ firebase: FIREBASE }, OWN), 'only that record');
        t.ok(logs.some((l) => l.includes('retell-ci-setup-steps') && l.includes('production')), `the environment is named: ${logs.join(' | ')}`);
      },
    },
    {
      name: 'with the house workflow, a step already printed unusably goes too, Supabase\'s as well as Postgres\'s',
      setup: (tree) => write(tree, marker({ postgres: { dev: { branches: ['development'] } }, supabase: { production: { target: 'ref', branches: ['main'] } } }, HOUSE)),
      expect: (tree, t) => t.equal(t.json(MARKER), marker({}, HOUSE), 'both'),
    },
    {
      name: 'Firebase with the house script: byte-identical, and silent',
      setup: (tree) => write(tree, marker({ firebase: FIREBASE }, HOUSE)),
      expect: (tree, t, logs) => {
        t.equal(t.read(MARKER), `${JSON.stringify(marker({ firebase: FIREBASE }, HOUSE), null, 2)}\n`, 'untouched');
        t.ok(!logs.some((l) => l.includes('retell-ci-setup-steps')), logs.join(' | '));
      },
    },
    {
      name: 'Firebase, the script being the project\'s own: the unprinted record goes, and one set up or retired stays for its rollback',
      setup: (tree) => {
        tree.write(SCRIPT, 'theirs');
        tree.write('.bespunky/gcp/uat.tsv', 'project\tuat-1\n');
        write(tree, marker({ firebase: { ...FIREBASE, uat: { target: 'uat', branches: ['release/*'] }, dev: { target: 'dev', branches: ['development'], retired: true } } }, FOREIGN_SCRIPT));
      },
      expect: (tree, t, logs) => {
        t.equal(Object.keys(t.json(MARKER).cloud.firebase), ['uat', 'dev'], 'only the one never set up');
        t.ok(logs.some((l) => l.includes('firebase (production)')), logs.join(' | '));
      },
    },
    { name: 'an unreadable marker is left to the generator', setup: (tree) => tree.write(MARKER, '{ not json'), expect: (tree, t) => t.equal(t.read(MARKER), '{ not json', 'untouched') },
    { name: 'no ci layer: nothing', setup: () => {}, expect: (tree, t) => t.missing(MARKER) },
  ],
};
