import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseHistory, classifyBlob, analyseLab, summarise, gateFailures, collect, formatReport, parseArgs } from './fleet-drift.mjs';

const SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fleet-drift.mjs');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'fleet-drift-test-'));
process.on('exit', () => fs.rmSync(TMP, { recursive: true, force: true }));
const GIT_ENV = { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.invalid', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.invalid', GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null' };
const git = (cwd, ...a) => execFileSync('git', ['-C', cwd, ...a], { encoding: 'utf8', env: GIT_ENV }).trim();

function write(dir, files) {
  for (const [rel, text] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.writeFileSync(path.join(dir, rel), text); }
}
function commit(dir, files, msg) {
  write(dir, files);
  git(dir, 'add', '--', ...Object.keys(files));
  git(dir, 'commit', '-q', '-m', msg);
  return git(dir, 'rev-parse', 'HEAD');
}
function mkRepo(name, files, { origin = true } = {}) {
  const dir = path.join(TMP, name);
  fs.mkdirSync(dir, { recursive: true });
  git(dir, 'init', '-q', '-b', 'main');
  commit(dir, files, 'init');
  if (origin) { git(dir, 'remote', 'add', 'origin', `https://github.com/example-owner/${name}.git`); git(dir, 'update-ref', 'refs/remotes/origin/main', 'HEAD'); }
  return dir;
}

// ---- the meta repo: story/overlay.js has three versions, engine.js one, standalone-ui.css two
const meta = path.join(TMP, 'meta');
fs.mkdirSync(meta);
git(meta, 'init', '-q', '-b', 'main');
const c1 = commit(meta, { 'shared/story/overlay.js': 'overlay v1\n', 'shared/story/engine.js': 'engine v1\n', 'shared/story/README.md': 'docs\n', 'shared/story/engine.test.mjs': 'test\n', 'shared/standalone-ui.css': 'css v1\n', 'shared/json/JsonPane.jsx': 'jp v1\n', 'shared/json/JsonPane.css': 'jp css\n' }, 'v1');
commit(meta, { 'shared/story/overlay.js': 'overlay v2\n' }, 'v2');
const c3 = commit(meta, { 'shared/story/overlay.js': 'overlay v3\n', 'shared/standalone-ui.css': 'css v2\n' }, 'v3');
git(meta, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
const T = 'story';

const LABS = path.join(TMP, 'labs');
const story = (o, e) => ({ 'web/src/story/overlay.js': o, 'web/src/story/engine.js': e });
mkRepo('current-LAB', { ...story('overlay v3\n', 'engine v1\n'), 'web/src/standalone-ui.css': 'css v2\n' });
mkRepo('behind-LAB', { ...story('overlay v1\n', 'engine v1\n'), 'web/src/standalone-ui.css': 'css v1\n' });
mkRepo('diverged-LAB', story('overlay v3 + my edit\n', 'engine v1\n'));
mkRepo('partial-LAB', { 'web/src/story/overlay.js': 'overlay v3\n' }); // engine.js absent
mkRepo('none-LAB', { 'server/index.js': 'x\n', 'web/src/data/json/data.json': '{}\n' }); // a folder named json with no package file
mkRepo('nested-LAB', { ...story('overlay v3\n', 'engine v1\n'), 'server/src/story/overlay.js': 'overlay v2\n' }); // second copy is stale
mkRepo('nomain-LAB', story('overlay v1\n', 'engine v1\n'), { origin: false });
// move the fixtures into LABS (a folder of labs, one with no .git)
fs.mkdirSync(LABS);
for (const n of ['current-LAB', 'behind-LAB', 'diverged-LAB', 'partial-LAB', 'none-LAB', 'nested-LAB', 'nomain-LAB']) fs.renameSync(path.join(TMP, n), path.join(LABS, n));
fs.mkdirSync(path.join(LABS, 'empty-dir-LAB'));

test('parseHistory: newest first per path, deletions ignored, blobs recorded', () => {
  const raw = [
    '\x01' + 'c3'.padEnd(40, '0') + '\t2026-11-03',
    ':100644 100644 aaaaaaaa bbbbbbbb M\tshared/a.js',
    '\x01' + 'c2'.padEnd(40, '0') + '\t2026-11-02',
    ':100644 000000 bbbbbbbb 00000000 D\tshared/gone.js',
    ':100644 100644 cccccccc aaaaaaaa M\tshared/a.js',
    '\x01' + 'c1'.padEnd(40, '0') + '\t2026-11-01',
    ':000000 100644 00000000 cccccccc A\tshared/a.js',
  ].join('\n');
  const h = parseHistory(raw);
  assert.deepEqual(h.get('shared/a.js').map((v) => v.blob), ['bbbbbbbb', 'aaaaaaaa', 'cccccccc']);
  assert.equal(h.get('shared/a.js')[1].commit, 'c2'.padEnd(40, '0'));
  assert.equal(h.get('shared/a.js')[1].date, '2026-11-02');
  assert.equal(h.has('shared/gone.js'), false);
});

test('classifyBlob: current, behind by N versions, diverged', () => {
  const hist = [{ blob: 'v3', commit: 'c3', date: 'd3' }, { blob: 'v2', commit: 'c2', date: 'd2' }, { blob: 'v1', commit: 'c1', date: 'd1' }];
  assert.deepEqual(classifyBlob('v3', 'v3', hist), { status: 'CURRENT' });
  assert.deepEqual(classifyBlob('v1', 'v3', hist), { status: 'BEHIND', behind: 2, commit: 'c1', date: 'd1' });
  assert.deepEqual(classifyBlob('v2', 'v3', hist), { status: 'BEHIND', behind: 1, commit: 'c2', date: 'd2' });
  assert.deepEqual(classifyBlob('zzz', 'v3', hist), { status: 'DIVERGED' });
  assert.deepEqual(classifyBlob('zzz', 'v3', undefined), { status: 'DIVERGED' });
});

test('analyseLab: classifies every copy, MISSING only when absent everywhere, ignores look-alike folders', async () => {
  const res = await collect({ repo: meta, root: LABS, sharedRef: 'origin/main', packages: ['story', 'standalone-ui', 'json'] });
  const rec = (lab, pkg, file, p) => res.records.find((r) => r.lab === lab && r.package === pkg && r.file === file && (!p || r.path === p));
  assert.equal(rec('current-LAB', T, 'overlay.js').status, 'CURRENT');
  assert.equal(rec('current-LAB', T, 'engine.js').status, 'CURRENT');
  assert.equal(rec('current-LAB', 'standalone-ui', 'standalone-ui.css').status, 'CURRENT');
  const b = rec('behind-LAB', T, 'overlay.js');
  assert.equal(b.status, 'BEHIND'); assert.equal(b.behind, 2); assert.equal(b.commit, c1);
  assert.equal(b.path, 'web/src/story/overlay.js');
  assert.equal(rec('behind-LAB', 'standalone-ui', 'standalone-ui.css').status, 'BEHIND');
  assert.equal(rec('diverged-LAB', T, 'overlay.js').status, 'DIVERGED');
  assert.equal(rec('partial-LAB', T, 'engine.js').status, 'MISSING');
  assert.equal(rec('partial-LAB', T, 'engine.js').path, null);
  assert.equal(rec('partial-LAB', T, 'overlay.js').status, 'CURRENT');
  // the README and the test file are not tracked files
  assert.equal(res.records.some((r) => r.file === 'README.md' || r.file === 'engine.test.mjs'), false);
  // the second, stale copy is reported even though the first is current
  assert.equal(rec('nested-LAB', T, 'overlay.js', 'server/src/story/overlay.js').status, 'BEHIND');
  assert.equal(rec('nested-LAB', T, 'overlay.js', 'web/src/story/overlay.js').status, 'CURRENT');
  // engine.js exists in one of the two copies, so it is not MISSING for the server copy
  assert.equal(res.records.some((r) => r.lab === 'nested-LAB' && r.status === 'MISSING'), false);
  // a data/json folder with no package file is not a vendored copy
  assert.equal(res.records.some((r) => r.lab === 'none-LAB'), false);
  assert.equal(res.labs.find((l) => l.name === 'none-LAB').packages.length, 0);
  assert.equal(res.records.filter((r) => r.package === 'json').length, 0);
});

test('collect: skipped labs carry a reason; the labs are never written', async () => {
  const before = git(path.join(LABS, 'behind-LAB'), 'status', '--porcelain');
  const res = await collect({ repo: meta, root: LABS, sharedRef: 'origin/main', packages: ['story'] });
  const sk = Object.fromEntries(res.skipped.map((s) => [s.lab, s.reason]));
  assert.match(sk['empty-dir-LAB'], /not checked out/);
  assert.match(sk['nomain-LAB'], /origin\/main/);
  assert.equal(sk['current-LAB'], undefined);
  assert.equal(git(path.join(LABS, 'behind-LAB'), 'status', '--porcelain'), before);
});

test('summarise: per package counts and labs vendoring', async () => {
  const res = await collect({ repo: meta, root: LABS, sharedRef: 'origin/main', packages: ['story'] });
  const s = res.summary.find((x) => x.package === 'story');
  // current 2, behind 1+1 (behind-LAB, nested server copy), diverged 1, partial: overlay current + engine MISSING, nested: 2 current
  assert.deepEqual({ cur: s.CURRENT, beh: s.BEHIND, div: s.DIVERGED, mis: s.MISSING }, { cur: 7, beh: 2, div: 1, mis: 1 });
  assert.equal(s.labs, 5);
  assert.equal(summarise([], []).length, 0);
});

test('gateFailures: BEHIND/DIVERGED with no open PR touching the file', () => {
  const records = [
    { lab: 'a', package: 'story', file: 'overlay.js', path: 'web/src/story/overlay.js', status: 'BEHIND' },
    { lab: 'a', package: 'story', file: 'engine.js', path: 'web/src/story/engine.js', status: 'DIVERGED' },
    { lab: 'a', package: 'story', file: 'hold.js', path: 'web/src/story/hold.js', status: 'CURRENT' },
    { lab: 'a', package: 'story', file: 'fill.js', path: null, status: 'MISSING' },
  ];
  const prs = new Map([['a', [{ number: 7, title: 't', files: ['web/src/story/overlay.js'] }]]]);
  const f = gateFailures(records, prs);
  assert.deepEqual(f.map((r) => r.file), ['engine.js']);
  assert.equal(gateFailures(records, new Map()).length, 2);
});

test('parseArgs: validates and refuses unsafe values', () => {
  assert.deepEqual(parseArgs(['--json', '--gate']).gate, true);
  assert.equal(parseArgs(['--gate']).prs, true); // the gate needs the PR list
  assert.deepEqual(parseArgs(['--lab', 'a-LAB', '--lab', 'b-LAB']).labs, ['a-LAB', 'b-LAB']);
  assert.throws(() => parseArgs(['--lab', '--json']), /needs a value/);
  assert.throws(() => parseArgs(['--lab', '../x']), /invalid name/);
  assert.throws(() => parseArgs(['--shared-ref', '-bad']), /safe git ref/);
  assert.throws(() => parseArgs(['--package', 'a b']), /invalid name/);
  assert.throws(() => parseArgs(['--nope']), /unknown option/);
});

test('formatReport: table per package, one line per drifted lab, skipped list', async () => {
  const res = await collect({ repo: meta, root: LABS, sharedRef: 'origin/main', packages: ['story'] });
  const text = formatReport(res);
  assert.match(text, /story\s+5\s+/);
  assert.match(text, /behind-LAB/);
  assert.match(text, /overlay\.js \(2 behind, shared [0-9a-f]{7}\)/);
  assert.match(text, /DIVERGED[^\n]*overlay\.js/);
  assert.match(text, /MISSING[^\n]*engine\.js/);
  assert.match(text, /skipped/i);
  assert.doesNotMatch(text, /current-LAB/); // a clean lab gets no line
});

function fakeGh(body) {
  const f = path.join(TMP, 'gh-' + Math.random().toString(36).slice(2));
  fs.writeFileSync(f, `#!/usr/bin/env node\n${body}\n`, { mode: 0o755 });
  return f;
}
const run = (...a) => spawnSync(process.execPath, [SCRIPT, '--repo', meta, '--root', LABS, '--package', 'story', ...a], { encoding: 'utf8', env: GIT_ENV });

test('CLI: report-only exits 0 with drift; --json parses; no network needed', () => {
  const r = run('--json');
  assert.equal(r.status, 0, r.stderr);
  const j = JSON.parse(r.stdout);
  assert.ok(j.records.length > 5);
  assert.ok(Array.isArray(j.skipped));
  assert.equal(j.sharedRef, 'origin/main');
});

test('CLI --prs with a fake gh: the PR that touches the file is listed on the record', () => {
  const gh = fakeGh(`const repo = process.argv[process.argv.indexOf('--repo') + 1];
console.log(JSON.stringify(repo.endsWith('/behind-LAB') ? [{ number: 12, title: 'Re-vendor story', files: [{ path: 'web/src/story/overlay.js' }] }] : []));`);
  const r = run('--json', '--prs', '--gh', gh);
  assert.equal(r.status, 0, r.stderr);
  const j = JSON.parse(r.stdout);
  const rec = j.records.find((x) => x.lab === 'behind-LAB' && x.file === 'overlay.js');
  assert.deepEqual(rec.prs, [12]);
  assert.deepEqual(j.records.find((x) => x.lab === 'diverged-LAB' && x.file === 'overlay.js').prs, []);
});

test('CLI --gate: exits 1 on drift without a fixing PR, 0 when every drifted file has one', () => {
  const none = fakeGh('console.log("[]");');
  assert.equal(run('--gate', '--gh', none).status, 1);
  // a PR in every lab touching every path
  const all = fakeGh(`console.log(JSON.stringify([{ number: 1, title: 'x', files: ['web/src/story/overlay.js', 'web/src/story/engine.js', 'server/src/story/overlay.js'].map((p) => ({ path: p })) }]));`);
  assert.equal(run('--gate', '--gh', all).status, 0);
});

test('CLI: gh missing or failing is a warning, the report still prints and exits 0', () => {
  const r = run('--prs', '--gh', path.join(TMP, 'no-such-gh'));
  assert.equal(r.status, 0);
  assert.match(r.stderr, /gh/);
  assert.match(r.stdout, /behind-LAB/);
  const bad = fakeGh('process.exit(3);');
  assert.equal(run('--prs', '--gh', bad).status, 0);
});

test('CLI: usage error exits 2', () => {
  assert.equal(run('--lab', '../x').status, 2);
});

test('CLI: --json output larger than a pipe buffer arrives whole (regression: process.exit truncated it)', () => {
  const big = {};
  for (let i = 0; i < 700; i++) big[`shared/big/file${String(i).padStart(4, '0')}.js`] = `v${i}\n`;
  const m = mkRepo('meta-big', big);
  const files = Object.fromEntries(Object.entries(big).map(([k, v]) => [k.replace('shared/big', 'web/src/big'), v]));
  const lab = mkRepo('big-LAB', files);
  const root = path.join(TMP, 'big-labs');
  fs.mkdirSync(root);
  fs.renameSync(lab, path.join(root, 'big-LAB'));
  const r = spawnSync(process.execPath, [SCRIPT, '--repo', m, '--root', root, '--package', 'big', '--json'], { encoding: 'utf8', env: GIT_ENV, maxBuffer: 1 << 26 });
  assert.equal(r.status, 0, r.stderr);
  assert.ok(r.stdout.length > 70000, `only ${r.stdout.length} bytes`);
  assert.equal(JSON.parse(r.stdout).records.length, 700);
});

test('brand package: lab copies in server/src/brand or web/src/brand are CURRENT, BEHIND or DIVERGED; the test file is not tracked', async () => {
  const root = fs.mkdtempSync(path.join(TMP, 'brand-'));
  const m = path.join(root, 'meta');
  fs.mkdirSync(m);
  git(m, 'init', '-q', '-b', 'main');
  commit(m, { 'shared/brand/airlineBrand.js': 'brand v1\n', 'shared/brand/airlineBrand.test.mjs': 't\n', 'shared/brand/brand.sha256': 'x\n' }, 'b1');
  commit(m, { 'shared/brand/airlineBrand.js': 'brand v2\n' }, 'b2');
  git(m, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
  const labs = path.join(root, 'labs');
  fs.mkdirSync(labs);
  for (const [n, files] of Object.entries({
    'bcur-LAB': { 'server/src/brand/airlineBrand.js': 'brand v2\n', 'server/src/brand/airlineBrand.test.mjs': 'edited\n' },
    'bold-LAB': { 'web/src/brand/airlineBrand.js': 'brand v1\n' },
    'bedit-LAB': { 'server/src/brand/airlineBrand.js': 'brand v2 + my edit\n' },
  })) { mkRepo(n, files); fs.renameSync(path.join(TMP, n), path.join(labs, n)); }
  const res = await collect({ repo: m, root: labs, sharedRef: 'origin/main', packages: ['brand'] });
  const st = (lab) => res.records.find((r) => r.lab === lab && r.file === 'airlineBrand.js')?.status;
  assert.deepEqual([st('bcur-LAB'), st('bold-LAB'), st('bedit-LAB')], ['CURRENT', 'BEHIND', 'DIVERGED']);
  assert.equal(res.records.some((r) => r.file !== 'airlineBrand.js'), false);
});
