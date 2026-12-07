// lab-gate unit tests: a tiny meta repo and a tiny lab repo (scripts/lib/git-fixtures.mjs), gh and the meta checkers
// stubbed through main()'s injectable deps. Nothing here touches the network or a real checkout.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test, after } from 'node:test';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { git, write, tmp, sha } from './lib/git-fixtures.mjs';
import { main, makeDeps, globRe, capped, CONFIG_FILE, parseDiff } from './lab-gate.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = tmp('lab-gate-test');
after(() => fs.rmSync(ROOT, { recursive: true, force: true }));
const NOREPLY = '49688644+curtismu7@users.noreply.github.com';
// Built at run time so this file never matches the repo's own no-attribution scan.
const COAUTHOR = `${['Co', 'Authored', 'By'].join('-')}: Bot <bot@example.invalid>`;
const GENERATED = `${'Gener'}ated with [${'Cla'}ude Code](https://example.invalid)`;
// The fixture meta brand file re-exports the real detector, so each version is valid JS with a distinct blob.
const BRAND = (v) => `export { findRetiredNames } from ${JSON.stringify(path.join(HERE, '..', 'shared', 'brand', 'airlineBrand.js'))}; // ${v}\n`;
const SECRET = `ghp_${'Z'.repeat(6)}FAKESECRET${'9'.repeat(12)}`;

function commitAll(dir, msg, email = NOREPLY) {
  git(dir, 'add', '--all');
  git(dir, '-c', `user.email=${email}`, '-c', 'user.name=Owner', 'commit', '-q', '--allow-empty', '-m', msg);
  return git(dir, 'rev-parse', 'HEAD').trim();
}

// ---- meta: agent-run AgentColumn.jsx v1 -> v2 (floor) -> v3; brand v1 -> v2 (floor); story is parked
const META = path.join(ROOT, 'meta');
fs.mkdirSync(META);
git(META, 'init', '-q');
fs.mkdirSync(path.join(META, 'scripts'));
fs.copyFileSync(path.join(HERE, 'check-no-ai-attribution.sh'), path.join(META, 'scripts', 'check-no-ai-attribution.sh'));
write(META, {
  '.gitmodules': '[submodule "standalone/demo"]\n\tpath = standalone/demo-folder\n\turl = https://github.com/example/demo-LAB.git\n',
  'shared/agent-run/AgentColumn.jsx': 'ac v1\n',
  'shared/brand/airlineBrand.js': BRAND('v1'),
  'shared/story/StoryBar.jsx': 'export const StoryBar = () => null; // story v1\n',
});
const M1 = commitAll(META, 'v1');
write(META, { 'shared/agent-run/AgentColumn.jsx': 'ac v2\n', 'shared/agent-run/EvidenceColumn.jsx': 'evidence v2\n', 'shared/brand/airlineBrand.js': BRAND('v2') });
const M2 = commitAll(META, 'v2 floor');
write(META, { 'shared/agent-run/AgentColumn.jsx': 'ac v3\n', 'shared/agent-run/EvidenceColumn.jsx': 'evidence v3\n' });
const M3 = commitAll(META, 'v3');
assert.ok(M1 && M3);

const CFG = { ...JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8')), floors: { 'agent-run': M2, brand: M2 } };

// ---- lab base (main): agent-run at v2 (BEHIND 1, at the floor), brand at the floor, pins, tests, a protected id
const LAB = path.join(ROOT, 'demo-LAB');
fs.mkdirSync(LAB);
git(LAB, 'init', '-q');
const EXTRA = { 'web/src/extra/a.js': 'a\n', 'web/src/extra/b.js': 'b\n' };
write(LAB, {
  'README.md': '# demo\n',
  'web/src/agent-run/AgentColumn.jsx': 'ac v2\n',
  'web/src/agent-run/agent-run.sha256': `# sha256 of the kit\n${sha('ac v2\n')}  AgentColumn.jsx\n`,
  ...EXTRA,
  'web/src/extra/extra.sha256': `${sha('a\n')}  a.js\n${sha('b\n')}  b.js\n`,
  'server/src/brand/airlineBrand.js': BRAND('v2'),
  'server/test/app.test.js': "test('a', () => { assert.ok(1); assert.ok(2); });\ntest('b', () => { assert.ok(3); });\n",
  'server/test/keep.test.js': "import x from 'y';\n\nconst KEEP_OLD = {\n  'docs/a.md': 'history',\n};\n",
  'docs/ops.md': 'intro\n\nstop: docker compose -p airguard-lab down\n\nend\n',
  'package.json': '{ "name": "demo", "dependencies": { "express": "^4.22.2" } }\n',
});
const BASE = commitAll(LAB, 'base');
/** A head commit on its own branch, by default from BASE. */
let n = 0;
function scenario({ files = {}, remove = [], email = NOREPLY, msg = 'change', from = BASE } = {}) {
  git(LAB, 'checkout', '-q', '-B', `s${n++}`, from);
  write(LAB, files);
  for (const r of remove) git(LAB, 'rm', '-q', r);
  return commitAll(LAB, msg, email);
}

const GOOD_BODY = [
  '## What', 'A change.', '', '## Self-check',
  '- [x] 1. Each Real test fails with its Real branch removed, test by test.',
  '- [x] 2. No tenant object, door, key or credential created.',
  '- [x] 3. The Real check section is filled in.',
  '- [x] 4. The Doors and Real lines are present.',
  '- [x] 5. Not done until the owner live Real check.',
  '', 'Doors for the owner: lab-demo-full', 'Real: wired and stub-tested (3 Real tests)', `Kit from meta ${M3.slice(0, 8)}.`,
].join('\n');

/** A gh stand-in answering from `o`; every call is logged. */
function ghStub(o, head, log, base) {
  let views = 0;
  return (args) => {
    log.push(args);
    const a = args.join(' ');
    if (a === 'api user --jq .login') { if (o.authFail) throw new Error('not signed in'); return `${o.login || 'curtismu7'}\n`; }
    const requested = /\/commits\/([^/]+)$/.exec(args[1] || '')?.[1]; const known = [head, base, o.liveHead, 'f'.repeat(40)].filter(Boolean);
    if (args[0] === 'api' && requested && known.includes(requested)) return `${requested}\n`;
    if (args[0] === 'pr' && args[1] === 'view') {
      if (o.viewFail) throw new Error('no pr');
      views++;
      return JSON.stringify({ number: 7, state: o.state || 'OPEN', isDraft: Boolean(o.draft), mergedBy: o.state === 'MERGED' ? { login: 'curtismu7' } : null,
        baseRefOid: base, headRefOid: (o.moved && views > 1 ? '0'.repeat(40) : (o.liveHead || head)), baseRefName: 'main', headRefName: o.branch || 'feat/agent-evidence-demo', body: o.body ?? GOOD_BODY });
    }
    if (args[0] === 'api' && /\/check-runs/.test(args[1])) {
      const page = Number(/[?&]page=(\d+)/.exec(args[1])?.[1] || 1);
      const runs = o.runs ?? [{ name: 'ci', status: 'completed', conclusion: 'success' }];
      return JSON.stringify({ check_runs: runs.slice((page - 1) * 100, page * 100) });
    }
    if (args[0] === 'api' && /\/status\?/.test(args[1])) {
      const page = Number(/[?&]page=(\d+)/.exec(args[1])?.[1] || 1);
      return JSON.stringify({ statuses: (o.statuses || []).slice((page - 1) * 100, page * 100) });
    }
    if (args[0] === 'api' && /\/compare\//.test(args[1])) return JSON.stringify({ behind_by: o.behind || 0 });
    if (args[0] === 'pr' && args[1] === 'list') return JSON.stringify(o.prs || []);
    throw new Error(`unexpected gh ${a}`);
  };
}
const UI_OK = { apps: [{ name: 'demo-folder', status: 'analysed' }], pages: [{ key: 'demo-folder/index', enforced: true, clean: true, drift: [] }], errors: [], summary: { failing: 0 } };
const AG_OK = { results: [{ lab: 'demo-folder', criteria: Object.fromEntries(['24', '25', '26', '27', '28', '29'].map((c) => [c, { status: 'PASS', rows: [] }])) }] };
const AS_OK = { results: [{ lab: 'demo-folder', criteria: { ...AG_OK.results[0].criteria, 24: { status: 'PASS', rows: [{ status: 'PASS', check: '24.kit' }] } } }] };
function nodeStub(o) {
  return (args) => {
    const s = path.basename(args[0]);
    if (o.nodeGarbage) return { status: 1, stdout: 'Error: boom' };
    if (s === 'check-ui-patterns.mjs' && o.nodeExitFailure) return { status: 1, stdout: JSON.stringify({ pages: [], errors: ['checker failed (synthetic)'], summary: { failing: 0 } }) };
    if (s === 'check-agent-standard.mjs' && o.nodeExitFailure) return { status: 1, stdout: JSON.stringify(AS_OK) };
    if (s === 'check-ui-patterns.mjs') return { status: 0, stdout: JSON.stringify(o.ui || UI_OK) };
    if (s === 'check-agent-standard.mjs') return { status: 0, stdout: JSON.stringify(o.as || AS_OK) };
    throw new Error(`unexpected node ${s}`);
  };
}

const GH_LOG = [];
async function gate(head, o = {}) {
  const out = [], errs = [];
  const base = o.base || BASE;
  const deps = { ...makeDeps(), gh: ghStub(o, head, GH_LOG, base), node: nodeStub(o), gitBase: o.gitBase || 'file:///nonexistent' };
  const args = o.argv || ['--repo', 'example/demo-LAB', '--pr', '7', '--meta', o.meta || META, ...(o.clone ? [] : ['--lab-dir', LAB]), ...(o.noHead ? [] : ['--head', head]), ...(o.text ? [] : ['--json']), ...(o.args || [])];
  const code = await main(args, { deps, log: (s) => out.push(s), err: (s) => errs.push(s), config: o.config || CFG });
  const text = out.join('\n');
  const r = text && !o.text ? JSON.parse(text) : null;
  return { code, r, text, err: errs.join('\n'), by: (id) => r.checks.find((c) => c.id === id) };
}
const status = async (head, id, o) => (await gate(head, o)).by(id).status;

test('an earlier head may be checked after an open PR advances; --lab-dir fetches the missing live head locally', async () => {
  const remote = path.join(ROOT, 'advanced-pr-remote'), review = CLEAN;
  fs.mkdirSync(remote); git(remote, 'init', '-q', '--bare');
  const original = spawnSync('git', ['push', '-q', remote, 'HEAD:refs/heads/main'], { cwd: LAB, encoding: 'utf8' });
  assert.equal(original.status, 0, original.stderr);
  const checkout = path.join(ROOT, 'review-before-advance');
  git(ROOT, 'clone', '-q', remote, checkout);
  write(LAB, { 'README.md': '# live PR head after the reviewed commit\n' });
  const live = commitAll(LAB, 'advance after review');
  const pushed = spawnSync('git', ['push', '-q', remote, 'HEAD:refs/heads/main'], { cwd: LAB, encoding: 'utf8' });
  assert.equal(pushed.status, 0, pushed.stderr);
  git(remote, 'update-ref', 'refs/pull/7/head', live);
  assert.notEqual(spawnSync('git', ['cat-file', '-e', `${live}^{commit}`], { cwd: checkout }).status, 0, 'fixture must genuinely lack the advanced PR head');
  const deps = { ...makeDeps(), gh: ghStub({ liveHead: live }, review, GH_LOG, BASE), node: nodeStub({}) };
  write(checkout, { 'web/src/agent-run/.keep': '' });
  const errs = [];
  const code = await main(['--repo', 'example/demo-LAB', '--pr', '7', '--meta', META, '--lab-dir', checkout, '--head', review, '--json'], { deps, config: CFG, log() {}, err: (s) => errs.push(s) });
  assert.equal(code, 0, errs.join('\n'));
});

const CLEAN = scenario({ files: { 'README.md': '# demo\n\nMore words.\n' } });

// ---------------------------------------------------------------- whole run, exit codes, output contract
test('a clean head: no FAIL, exit 0, every check A-P reported once, folder from .gitmodules', async () => {
  const g = await gate(CLEAN);
  assert.equal(g.code, 0, g.err);
  assert.equal(g.r.result, 'PASS');
  assert.deepEqual(g.r.checks.map((c) => c.id), [...'ABCDEFGHIJKLMNOP']);
  assert.ok(!g.r.checks.some((c) => c.status === 'FAIL'), JSON.stringify(g.r.checks.filter((c) => c.status === 'FAIL')));
  assert.equal(g.r.header.lab, 'demo-folder');
  assert.equal(g.r.header.base, BASE);
  assert.equal(g.r.header.head, CLEAN);
  assert.equal(g.r.header.meta, M3);
});

test('text output: one line per check, footer and the judgement list', async () => {
  const g = await gate(CLEAN, { text: true });
  assert.equal(g.code, 0);
  for (const id of 'ABCDEFGHIJKLMNOP') assert.match(g.text, new RegExp(`^${id} (PASS|FAIL|WARN|NOTE|UNVERIFIED) `, 'm'));
  assert.match(g.text, /^lab-gate: PASS \(0 fail, \d+ warn\)$/m);
  assert.match(g.text, /JUDGEMENT LEFT TO THE REVIEWER/);
});

test('exit 1 on any FAIL, exit 2 on usage and infrastructure errors', async () => {
  assert.equal((await gate(CLEAN, { state: 'CLOSED' })).code, 1);
  assert.equal((await gate(CLEAN, { argv: ['--pr', '7'] })).code, 2);
  assert.equal((await gate(CLEAN, { argv: ['--repo', 'a/b', '--pr', 'x'] })).code, 2);
  const unauth = await gate(CLEAN, { authFail: true });
  assert.equal(unauth.code, 2); assert.match(unauth.err, /gh auth switch --user curtismu7/);
  const wrong = await gate(CLEAN, { login: 'someone-else' });
  assert.equal(wrong.code, 2); assert.match(wrong.err, /gh auth switch --user curtismu7/);
  assert.equal((await gate(CLEAN, { viewFail: true })).code, 2);
  assert.equal((await gate(CLEAN, { clone: true, gitBase: 'file:///nonexistent' })).code, 2);
  assert.equal((await gate(CLEAN, { meta: path.join(ROOT, 'missing-meta') })).code, 2);
  assert.equal((await gate(CLEAN, { args: ['--head', '0123456'], liveHead: 'f'.repeat(40) })).code, 2);
  git(LAB, 'checkout', '-q', '--orphan', 'unrelated-main');
  git(LAB, 'rm', '-q', '-r', '-f', '.');
  write(LAB, { 'README.md': '# unrelated repository history\n' });
  const otherRoot = commitAll(LAB, 'unrelated root');
  assert.notEqual(spawnSync('git', ['merge-base', '--is-ancestor', CLEAN, otherRoot], { cwd: LAB }).status, 0);
  const rejected = path.join(ROOT, 'unreviewed-LAB');
  git(ROOT, 'clone', '-q', LAB, rejected);
  git(LAB, 'update-ref', 'refs/pull/7/head', otherRoot);
  git(rejected, 'remote', 'set-url', 'origin', LAB);
  const unrelated = await gate(CLEAN, { liveHead: otherRoot, argv: ['--repo', 'example/demo-LAB', '--pr', '7', '--meta', META, '--lab-dir', rejected, '--head', CLEAN, '--json'] });
  assert.equal(unrelated.code, 2); assert.match(unrelated.err, /reachable from/);
  assert.equal((await gate(BASE, { state: 'MERGED', liveHead: CLEAN, args: ['--head', BASE, '--allow-closed'] })).code, 0);
  const missing = await gate(CLEAN, { args: ['--head', 'f'.repeat(40)], liveHead: 'f'.repeat(40) });
  assert.equal(missing.code, 2);
  const moved = await gate(CLEAN, { moved: true });
  assert.equal(moved.code, 2); assert.match(moved.err, /head moved/);
  const r = spawnSync(process.execPath, [path.join(HERE, 'lab-gate.mjs'), '--nope'], { encoding: 'utf8' });
  assert.equal(r.status, 2);
});

test('temp worktrees are removed on success and failure, and gh is only read', async () => {
  await gate(CLEAN);
  assert.equal(git(LAB, 'worktree', 'list').trim().split('\n').length, 1);
  for (const o of [{ nodeGarbage: true }, { moved: true }]) {
    await gate(CLEAN, o);
    assert.equal(git(LAB, 'worktree', 'list').trim().split('\n').length, 1);
  }
  for (const a of GH_LOG) {
    assert.ok((a[0] === 'api' && !a.includes('-X') && !a.includes('--method')) || (a[0] === 'pr' && ['view', 'list'].includes(a[1])), a.join(' '));
  }
});

test('without --lab-dir it clones the repo and checks out the PR head', async () => {
  const remotes = path.join(ROOT, 'remotes', 'example');
  fs.mkdirSync(remotes, { recursive: true });
  execFileSync('git', ['clone', '-q', '--bare', LAB, path.join(remotes, 'demo-LAB.git')]);
  execFileSync('git', ['--git-dir', path.join(remotes, 'demo-LAB.git'), 'update-ref', 'refs/pull/7/head', CLEAN]);
  const g = await gate(CLEAN, { clone: true, gitBase: `file://${path.join(ROOT, 'remotes')}` });
  assert.equal(g.code, 0, g.err);
  assert.equal(g.by('G').status, 'NOTE');
});

test('locations are capped at 20 with "+N more"', async () => {
  assert.deepEqual(capped([1, 2]), [1, 2]);
  const lines = Array.from({ length: 25 }, (_, i) => `see /Users/someone/file${i}`).join('\n');
  const g = await gate(scenario({ files: { 'docs/paths.md': `${lines}\n` } }));
  const f = g.by('F');
  assert.equal(f.status, 'FAIL');
  assert.equal(f.locations.length, 21);
  assert.equal(f.locations[20], '+5 more');
});

test('a secret in the PR body or an added line never reaches stdout (text or --json)', async () => {
  const head = scenario({ files: { 'web/src/leak.js': `const t = '${SECRET}'; // /Users/me AirGuard AG 104\n`, 'docs/ops.md': `intro\n\n${SECRET}\n\nend\n` }, msg: `fix ${SECRET}` });
  const body = `${GOOD_BODY}\ntoken ${SECRET} in /private/tmp/x ${GENERATED}\n`;
  for (const text of [false, true]) {
    const g = await gate(head, { body, text });
    assert.equal(g.code, 1);
    assert.ok(!g.text.includes(SECRET) && !g.err.includes(SECRET), 'the secret was printed');
    assert.ok(!g.text.includes('airguard-lab'), 'a matched protected id was printed');
  }
});

// ---------------------------------------------------------------- A-D (gh)
test('A: open PASS, merged FAIL, --allow-closed NOTE, draft NOTE', async () => {
  assert.equal(await status(CLEAN, 'A'), 'PASS');
  const m = (await gate(CLEAN, { state: 'MERGED' })).by('A');
  assert.equal(m.status, 'FAIL'); assert.match(m.reason, /merged by curtismu7/);
  assert.equal(await status(CLEAN, 'A', { state: 'MERGED', args: ['--allow-closed'] }), 'NOTE');
  assert.equal(await status(CLEAN, 'A', { draft: true }), 'NOTE');
});

test('B: green PASS; red, none and (review) pending FAIL; pending in pre-ready WARN', async () => {
  assert.equal(await status(CLEAN, 'B'), 'PASS');
  assert.equal(await status(CLEAN, 'B', { runs: [{ name: 'ci', status: 'completed', conclusion: 'failure' }] }), 'FAIL');
  const superResult = await gate(CLEAN, { runs: [], statuses: [{ context: 'ci-only', state: 'success' }, { context: 'ci-only', state: 'failure' }] });
  assert.equal(superResult.by('B').status, 'PASS', `only the newest event counts; got ${JSON.stringify(superResult.by('B'))}, error ${superResult.err}`);
  assert.equal(await status(CLEAN, 'B', { runs: [], statuses: [{ context: 'ci-only', state: 'failure' }, { context: 'ci-only', state: 'success' }] }), 'FAIL');
  assert.equal(await status(CLEAN, 'B', { runs: [], statuses: [] }), 'FAIL');
  assert.equal(await status(CLEAN, 'B', { runs: [{ name: 'ci', status: 'completed', conclusion: 'success' }], statuses: [{ context: 'x', state: 'error' }] }), 'FAIL');
  const pending = [{ name: 'ci', status: 'in_progress', conclusion: null }];
  assert.equal(await status(CLEAN, 'B', { runs: pending }), 'FAIL');
  assert.equal(await status(CLEAN, 'B', { runs: pending, args: ['--mode', 'pre-ready'] }), 'WARN');
  const lateRun = { name: 'late-ci', status: 'completed', conclusion: 'failure' };
  const manyRuns = [...Array.from({ length: 100 }, (_, i) => ({ name: `ok-${i}`, status: 'completed', conclusion: 'success' })), lateRun];
  assert.equal(await status(CLEAN, 'B', { runs: manyRuns }), 'FAIL');
  const manyStatuses = [...Array.from({ length: 100 }, (_, i) => ({ context: `ok-${i}`, state: 'success' })), { context: 'late-status', state: 'failure' }];
  assert.equal(await status(CLEAN, 'B', { runs: [], statuses: manyStatuses }), 'FAIL');
});

test('C: up to date PASS, behind main WARN', async () => {
  assert.equal(await status(CLEAN, 'C'), 'PASS');
  assert.equal(await status(CLEAN, 'C', { behind: 2 }), 'WARN');
});

test('D: no clash PASS, another open PR on the same file WARN', async () => {
  assert.equal(await status(CLEAN, 'D', { prs: [{ number: 7, files: [{ path: 'README.md' }] }] }), 'PASS');
  const d = (await gate(CLEAN, { prs: [{ number: 9, files: [{ path: 'README.md' }] }] })).by('D');
  assert.equal(d.status, 'WARN'); assert.deepEqual(d.locations, ['README.md (#9)']);
});

// ---------------------------------------------------------------- E-F
test('E: a stranger identity FAILs, an owner address WARNs, attribution in a message or the body FAILs', async () => {
  assert.equal(await status(CLEAN, 'E'), 'PASS');
  const e = (await gate(scenario({ email: 't@example.invalid' }))).by('E');
  assert.equal(e.status, 'FAIL'); assert.ok(!JSON.stringify(e).includes('example.invalid'), 'an email was printed');
  assert.equal(await status(scenario({ email: 'cmuir@pingidentity.com' }), 'E'), 'WARN');
  assert.equal(await status(scenario({ msg: `change\n\n${COAUTHOR}` }), 'E'), 'FAIL');
  assert.equal(await status(scenario({ msg: `change\n\n${['Co', 'authored', 'by'].join('-')}: curtismu7 <${NOREPLY}>` }), 'E'), 'PASS');
  assert.equal(await status(CLEAN, 'E', { body: `${GOOD_BODY}\n${GENERATED}` }), 'FAIL');
});

test('F: a private path in an added line or the body FAILs', async () => {
  assert.equal(await status(CLEAN, 'F'), 'PASS');
  const f = (await gate(scenario({ files: { 'web/src/x.js': 'ok\nconst p = "/var/folders/ab/T";\n' } }))).by('F');
  assert.equal(f.status, 'FAIL'); assert.deepEqual(f.locations, ['web/src/x.js:2']);
  assert.equal(await status(CLEAN, 'F', { body: `${GOOD_BODY}\nran in /private/tmp/w` }), 'FAIL');
});

// ---------------------------------------------------------------- G-I (kits and pins)
test('G: BEHIND at the floor and untouched NOTE; current PASS; below floor, touched or edited FAIL', async () => {
  assert.equal(await status(CLEAN, 'G'), 'NOTE');
  const cur = scenario({ files: { 'web/src/agent-run/AgentColumn.jsx': 'ac v3\n', 'web/src/agent-run/agent-run.sha256': `${sha('ac v3\n')}  AgentColumn.jsx\n` } });
  assert.equal(await status(cur, 'G'), 'PASS');
  const oldHead = scenario({ files: { 'web/src/agent-run/AgentColumn.jsx': 'ac v1\n' } });
  const old = (await gate(oldHead)).by('G');
  assert.equal(old.status, 'FAIL'); assert.match(old.locations[0], /older than floor/);
  const atOldFloor = { ...CFG, floors: { ...CFG.floors, 'agent-run': M1 } };
  const auxiliary = (await gate(scenario({ from: oldHead, files: { 'web/src/agent-run/notes.txt': 'pr notes\n' } }), { base: oldHead, config: atOldFloor })).by('G');
  assert.equal(auxiliary.status, 'FAIL'); assert.match(auxiliary.locations[0], /PR touches this kit/);
  const nested = (await gate(scenario({ from: oldHead, files: { 'web/src/agent-run/branding/new-logo.svg': '<svg/>\n' } }), { base: oldHead, config: atOldFloor })).by('G');
  assert.equal(nested.status, 'FAIL'); assert.match(nested.locations[0], /PR touches this kit/);
  const alternateBase = scenario({ files: { 'web/src/components/AgentColumn.jsx': 'ac v2\n', 'web/src/components/OtherView.jsx': 'other view\n' } });
  const alternate = (await gate(scenario({ from: alternateBase, files: { 'web/src/components/OtherView.jsx': 'changed view\n' } }), { base: alternateBase, config: atOldFloor })).by('G');
  assert.equal(alternate.status, 'NOTE');
  const touchedAlternate = (await gate(scenario({ from: alternateBase, files: { 'web/src/components/EvidenceColumn.jsx': 'new component\n' } }), { base: alternateBase, config: atOldFloor })).by('G');
  assert.equal(touchedAlternate.status, 'FAIL'); assert.match(touchedAlternate.locations[0], /PR touches this kit/);
  const unrelated = scenario({ from: oldHead, files: { 'README.md': '# unrelated\n' } });
  const belowUntouched = (await gate(unrelated, { base: oldHead })).by('G');
  assert.equal(belowUntouched.status, 'FAIL', JSON.stringify(belowUntouched));
  assert.match(belowUntouched.locations[0], /older than floor/);
  const touched = (await gate(oldHead, { config: atOldFloor })).by('G');
  assert.equal(touched.status, 'FAIL'); assert.match(touched.locations[0], /PR touches this kit/);
  const atFloorUntouched = (await gate(scenario({ from: BASE, files: { 'README.md': '# later\n' } }))).by('G');
  assert.equal(atFloorUntouched.status, 'NOTE'); assert.match(atFloorUntouched.locations[0], /matches/);
  const edited = (await gate(scenario({ files: { 'web/src/agent-run/AgentColumn.jsx': 'ac v3 + my edit\n' } }))).by('G');
  assert.equal(edited.status, 'FAIL'); assert.match(edited.locations[0], /DIVERGED/);
});

test('H: pins verify PASS, a wrong hash FAILs, a removed pin line WARNs', async () => {
  assert.equal(await status(CLEAN, 'H'), 'PASS');
  const oldPins = scenario({ from: BASE, files: {}, remove: ['web/src/agent-run/agent-run.sha256', 'web/src/extra/extra.sha256'] });
  assert.equal(await status(scenario({ from: oldPins, files: { 'web/src/example/example.sha256': `${sha('unresolved\n')}\n` } }), 'H', { base: oldPins }), 'FAIL');
  const bad = (await gate(scenario({ files: { 'web/src/extra/extra.sha256': `${sha('nope')}  a.js\n${sha('b\n')}  b.js\n` } }))).by('H');
  assert.equal(bad.status, 'FAIL'); assert.deepEqual(bad.locations, ['web/src/extra/extra.sha256:1 (hash does not match the file)']);
  assert.equal(await status(scenario({ files: { 'web/src/extra/extra.sha256': `${sha('a\n')}  a.js\n` } }), 'H'), 'WARN');
  assert.equal(await status(scenario({ files: { 'web/src/extra/extra.sha256': `${sha('a\n')}  gone.js\n${sha('b\n')}  b.js\n` } }), 'H'), 'FAIL');
  const mixedBare = (await gate(scenario({ files: { 'web/src/extra/extra.sha256': `${sha('a\n')}  a.js\n${sha('b\n')}  b.js\n${sha('unresolved\n')}\n` } }))).by('H');
  assert.equal(mixedBare.status, 'FAIL');
  assert.deepEqual(mixedBare.locations, ['web/src/extra/extra.sha256:3 (bare hash, no file found)']);
  const bareHead = scenario({ files: { 'web/src/extra/bare': 'b\n', 'web/src/extra/bare.sha256': `${sha('a\n')}\n${sha('b\n')}\n` } });
  assert.equal(await status(bareHead, 'H'), 'FAIL');
  const removedHead = scenario({ from: bareHead, files: { 'web/src/extra/bare.sha256': `${sha('b\n')}\n` } });
  const removed = (await gate(removedHead, { base: bareHead })).by('H');
  assert.equal(removed.status, 'WARN');
  assert.ok(!JSON.stringify(removed).includes(sha('a\n')), 'a removed bare pin was printed');
});

test('I: adding a copy of a parked kit file FAILs', async () => {
  assert.equal(await status(CLEAN, 'I'), 'PASS');
  const i = (await gate(scenario({ files: { 'web/src/story/StoryBar.jsx': 'export const StoryBar = () => null; // story v1\n' } }))).by('I');
  assert.equal(i.status, 'FAIL'); assert.deepEqual(i.locations, ['web/src/story/StoryBar.jsx (story)']);
  const parkedBase = scenario({ files: { 'web/src/old-story.js': 'export const StoryBar = () => null; // story v1\n' } });
  git(LAB, 'checkout', '-q', '-B', 'rename-parked-in', parkedBase);
  git(LAB, 'mv', 'web/src/old-story.js', 'web/src/renamed-story.js');
  const renamedParked = commitAll(LAB, 'rename parked kit file into the lab');
  assert.match(git(LAB, 'diff', '--name-status', '-M', `${parkedBase}...${renamedParked}`), /^R100\s/);
  const renamed = (await gate(renamedParked, { base: parkedBase })).by('I');
  assert.equal(renamed.status, 'FAIL');
  assert.deepEqual(renamed.locations, ['web/src/renamed-story.js (story)']);
});

// ---------------------------------------------------------------- J (meta checkers, stubbed)
test('J: an ENFORCED ui-patterns page or an agent-standard FAIL row FAILs; a checker that did not run FAILs', async () => {
  assert.equal(await status(CLEAN, 'J'), 'PASS');
  const ui = (await gate(CLEAN, { ui: { apps: [{ name: 'demo-folder', status: 'analysed' }], pages: [{ key: 'demo-folder/index', enforced: true, clean: false, drift: ['P9', 'V1'] }], errors: [], summary: { failing: 1 } } })).by('J');
  assert.equal(ui.status, 'FAIL'); assert.deepEqual(ui.locations, ['ui-patterns ENFORCED FAIL demo-folder/index: P9,V1', 'ui-patterns: 1 enforced failure(s)/checker error(s) reported in its JSON result']);
  assert.equal(await status(CLEAN, 'J', { ui: { apps: [{ name: 'demo-folder', status: 'analysed' }], pages: [{ key: 'demo-folder/index', enforced: false, clean: false, drift: ['P9'] }], errors: [], summary: { failing: 0 } } }), 'PASS');
  assert.equal(await status(CLEAN, 'J', { as: { results: [{ criteria: { 26: { rows: [{ status: 'FAIL', check: '26.kit', where: 'web/src/evidence' }] } } }] } }), 'FAIL');
  assert.equal(await status(CLEAN, 'J', { nodeGarbage: true }), 'FAIL');
  assert.equal(await status(CLEAN, 'J', { ui: {}, as: {} }), 'FAIL');
  assert.equal(await status(CLEAN, 'J', { ui: { ...UI_OK, pages: [] }, as: { results: [] } }), 'FAIL');
  assert.equal(await status(CLEAN, 'J', { ui: { ...UI_OK, apps: [] } }), 'FAIL');
  assert.equal(await status(CLEAN, 'J', { ui: { ...UI_OK, apps: [{ name: 'demo-folder', status: 'skipped' }], pages: [] } }), 'FAIL');
  assert.equal(await status(CLEAN, 'J', { ui: { ...UI_OK, summary: { failing: '0' } } }), 'FAIL');
  assert.equal(await status(CLEAN, 'J', { as: { results: [{ lab: 'demo-folder', criteria: {} }] } }), 'FAIL');
  assert.equal(await status(CLEAN, 'J', { as: { results: [{ lab: 'demo-folder', skipped: 'checker crashed' }] } }), 'FAIL');
  assert.equal(await status(CLEAN, 'J', { as: { results: [{ lab: 'demo-folder', criteria: { ...AG_OK.results[0].criteria, 24: { status: 'FAIL', rows: [] } } }] } }), 'FAIL');
  assert.equal(await status(CLEAN, 'J', { as: { results: [{ lab: 'demo-folder', criteria: { ...AG_OK.results[0].criteria, 24: { status: 'PASS' } } }] } }), 'FAIL');
  assert.equal(await status(CLEAN, 'J', { as: { results: [{ lab: 'demo-folder', skipped: 'no web/src (no web UI, or not checked out)' }] } }), 'PASS');
  const failedProcess = await gate(CLEAN, { nodeExitFailure: true });
  assert.equal(failedProcess.by('J').status, 'FAIL', JSON.stringify(failedProcess.by('J')));
});

test('J: real checker output is complete when a large console.log is followed by process.exit', async () => {
  const dir = path.join(ROOT, 'large-json-runner.cjs');
  fs.writeFileSync(dir, `#!/usr/bin/env node
const fs = require('node:fs');
const script = process.argv[2];
const name = require('node:path').basename(script);
const out = name === 'check-ui-patterns.mjs'
  ? { apps: [{ name: 'demo-folder', status: 'analysed' }], pages: [{ key: 'large', enforced: true, clean: true, drift: [] }], errors: [], summary: { failing: 0 }, padding: 'x'.repeat(200000) }
  : { results: [{ lab: 'demo-folder', criteria: Object.fromEntries(['24', '25', '26', '27', '28', '29'].map((c) => [c, { status: 'PASS', rows: [] }])) }], padding: 'y'.repeat(200000) };
console.log(JSON.stringify(out));
process.exit(0);
`);
  fs.chmodSync(dir, 0o700);
  const deps = makeDeps({ nodePath: dir });
  const capture = tmp('lab-gate-capture-test');
  fs.mkdirSync(capture, { recursive: true });
  for (const script of ['check-ui-patterns.mjs', 'check-agent-standard.mjs']) {
    const r = deps.node([path.join(dir, script)], ROOT, capture);
    assert.equal(r.status, 0, r.error && r.error.message);
    assert.ok(JSON.parse(r.stdout).padding.length >= 200000);
  }
  const code = await main(['--repo', 'example/demo-LAB', '--pr', '7', '--meta', META, '--lab-dir', LAB, '--head', CLEAN, '--json'], {
    deps: { ...deps, gh: ghStub({}, CLEAN, [], BASE), gitBase: 'file:///nonexistent' },
    log: (s) => { assert.equal(JSON.parse(s).result, 'PASS'); }, err: (s) => assert.fail(s), config: CFG,
  });
  assert.equal(code, 0);
});

// ---------------------------------------------------------------- K-L (brand, retired names, protected ids)
test('K: brand before the floor FAILs; retired names and retiredExtra in added lines FAIL; protected and history paths pass', async () => {
  assert.equal(await status(CLEAN, 'K'), 'PASS');
  assert.equal(await status(scenario({ files: { 'server/src/brand/airlineBrand.js': BRAND('v1') } }), 'K'), 'FAIL');
  const ag = (await gate(scenario({ files: { 'web/src/flights.js': 'ok\nconst f = "AG 104";\n' } }))).by('K');
  assert.equal(ag.status, 'FAIL'); assert.deepEqual(ag.locations, ['web/src/flights.js:2 (retiredExtra[0])']);
  const old = (await gate(scenario({ files: { 'web/src/copy.js': 'Welcome to AirGuard\n' } }))).by('K');
  assert.equal(old.status, 'FAIL'); assert.deepEqual(old.locations, ['web/src/copy.js:1 (RETIRED_AIRLINE_NAMES)']);
  assert.equal(await status(scenario({ files: { 'web/src/app.js': 'const app = "Meridian Air LAB Sign-in";\n' } }), 'K'), 'PASS');
  assert.equal(await status(scenario({ files: { 'docs/specs/old.md': 'AirGuard was the name\n' } }), 'K'), 'PASS');
  assert.equal(await status(scenario({ remove: ['server/src/brand/airlineBrand.js'] }), 'K'), 'NOTE');
});

test('L: removing a protected id FAILs unless an added line in the same file keeps it', async () => {
  assert.equal(await status(CLEAN, 'L'), 'PASS');
  const l = (await gate(scenario({ files: { 'docs/ops.md': 'intro\n\nstop: docker compose down\n\nend\n' } }))).by('L');
  assert.equal(l.status, 'FAIL'); assert.deepEqual(l.locations, ['docs/ops.md:3 (protected[0])']);
  assert.equal(await status(scenario({ files: { 'docs/ops.md': 'stop: docker compose -p airguard-lab down\nintro\n\nend\n' } }), 'L'), 'PASS');
});

// ---------------------------------------------------------------- M-N (tests, dependencies)
test('M: a deleted test file or an added .skip FAILs; thinner tests and new exclusions WARN', async () => {
  assert.equal(await status(CLEAN, 'M'), 'PASS');
  assert.equal(await status(scenario({ remove: ['server/test/app.test.js'] }), 'M'), 'FAIL');
  git(LAB, 'checkout', '-q', '-B', 'rename-test-out', BASE);
  git(LAB, 'mv', 'server/test/app.test.js', 'server/app.js');
  const renamedOut = commitAll(LAB, 'rename test out of the suite');
  assert.equal(await status(renamedOut, 'M'), 'FAIL');
  assert.equal(await status(scenario({ files: { 'server/test/app.test.js': "test('a', () => { assert.ok(1); assert.ok(2); });\ntest.skip('b', () => { assert.ok(3); });\n" } }), 'M'), 'FAIL');
  assert.equal(await status(scenario({ files: { 'server/test/app.test.js': "test('a', () => { assert.ok(1); });\ntest('b', () => { assert.ok(3); });\n" } }), 'M'), 'WARN');
  assert.equal(await status(scenario({ files: { 'server/test/app.test.js': "test('a', () => { assert.ok(1); assert.ok(2); });\n" } }), 'M'), 'WARN');
  const keep = (await gate(scenario({ files: { 'server/test/keep.test.js': "import x from 'y';\n\nconst KEEP_OLD = {\n  'docs/a.md': 'history',\n  'web/src/App.jsx': 'later',\n};\n" } }))).by('M');
  assert.equal(keep.status, 'WARN'); assert.deepEqual(keep.locations, ['server/test/keep.test.js:5 (entry added to a keep/exclude list)']);
  assert.equal(await status(scenario({ files: { 'web/vitest.config.js': "export default { test: { exclude: ['src/brand/**'] } };\n" } }), 'M'), 'WARN');
});

test('N: a new dependency off the allow list FAILs; an allowed one passes; no package.json is a NOTE', async () => {
  assert.equal(await status(CLEAN, 'N'), 'PASS');
  assert.equal(await status(scenario({ files: { 'package.json': '{ "name": "demo", "dependencies": { "express": "^4.22.2", "left-pad": "1.3.0" } }\n' } }), 'N'), 'FAIL');
  assert.equal(await status(scenario({ files: { 'package.json': '{ "name": "demo", "dependencies": { "express": "^4.22.2", "elkjs": "0.12.2" } }\n' } }), 'N'), 'PASS');
  assert.equal(await status(scenario({ files: { 'package.json': '{ "name": "demo", "dependencies": { "express": "^5.0.0" } }\n' } }), 'N'), 'PASS');
  assert.equal(await status(scenario({ remove: ['package.json'] }), 'N'), 'NOTE');
});

// ---------------------------------------------------------------- O-P (PR body)
test('O: agent-evidence needs Self-check 1-5, Doors and Real; pingair-brand names the floor; named shas must exist', async () => {
  assert.equal(await status(CLEAN, 'O'), 'PASS');
  assert.equal(await status(CLEAN, 'O', { body: 'Doors for the owner: none\nReal: BLOCKED: owner' }), 'FAIL');
  assert.equal(await status(CLEAN, 'O', { body: GOOD_BODY.replace(/^- \[x\] [345]\..*$/gm, '') }), 'FAIL');
  assert.equal(await status(CLEAN, 'O', { body: GOOD_BODY.replace(/^Real: .*$/m, '') }), 'FAIL');
  assert.equal(await status(CLEAN, 'O', { body: GOOD_BODY.replace(/^Doors .*$/m, '') }), 'FAIL');
  const repeatedNumbers = GOOD_BODY.replace(/^- \[x\] [1-5]\./gm, '- [x] 1.');
  const repeated = (await gate(CLEAN, { body: repeatedNumbers })).by('O');
  assert.equal(repeated.status, 'FAIL', JSON.stringify(repeated));
  assert.ok(repeated.locations.some((x) => x.includes('items 1-5')), JSON.stringify(repeated));
  const sha = (await gate(CLEAN, { body: `${GOOD_BODY}\nfrom abc1234def0` })).by('O');
  assert.equal(sha.status, 'FAIL'); assert.match(sha.locations[0], /^body line \d+: a named sha is in neither meta nor the lab$/);
  assert.equal(await status(CLEAN, 'O', { branch: 'feat/pingair-brand', body: 'brand swap' }), 'FAIL');
  assert.equal(await status(CLEAN, 'O', { branch: 'feat/pingair-brand', body: `brand from ${M2.slice(0, 8)}` }), 'PASS');
  assert.equal(await status(CLEAN, 'O', { branch: 'fix/typo', body: 'a typo' }), 'NOTE');
  assert.equal(await status(scenario({ files: { 'server/src/real.js': 'x\n' } }), 'O', { branch: 'fix/real', body: 'no sections' }), 'FAIL');
  const realBase = scenario({ files: { 'server/src/real.js': 'x\n' } });
  git(LAB, 'checkout', '-q', '-B', 'rename-real-out', realBase);
  git(LAB, 'mv', 'server/src/real.js', 'server/src/live.js');
  const renamedReal = commitAll(LAB, 'rename real source file');
  assert.match(git(LAB, 'diff', '--name-status', '-M', `${realBase}...${renamedReal}`), /^R100\s/);
  assert.equal(await status(renamedReal, 'O', { base: realBase, branch: 'fix/live', body: 'no sections' }), 'FAIL');
});

test('P: UNVERIFIED in v1, FAIL when Self-check item 1 cites only an import error', async () => {
  assert.equal(await status(CLEAN, 'P'), 'UNVERIFIED');
  const body = GOOD_BODY.replace(/^- \[x\] 1\..*$/m, '- [x] 1. Deleting real.js gives ERR_MODULE_NOT_FOUND, so the tests fail.');
  assert.equal(await status(CLEAN, 'P', { body }), 'FAIL');
  for (const item of [
    '- [x] 1. Removed the implementation; got ERR_MODULE_NOT_FOUND.',
    '- [x] 1. Deleted the Real branch and the test failed only with an import error.',
    "- [x] 1. Removed the Real branch; the test failed with Cannot find package './real.js'.",
  ]) assert.equal(await status(CLEAN, 'P', { body: GOOD_BODY.replace(/^- \[x\] 1\..*$/m, item) }), 'FAIL');
  const tested = GOOD_BODY.replace(/^- \[x\] 1\..*$/m, '- [x] 1. After deleting the branch, the Real test failed its expected evidence assertion; the module still loaded.');
  assert.equal(await status(CLEAN, 'P', { body: tested }), 'UNVERIFIED');
  const control = GOOD_BODY.replace(/^- \[x\] 1\..*$/m, '- [x] 1. Removed the Real branch; the evidence assertion failed as expected. Control run: an unrelated missing module produced ERR_MODULE_NOT_FOUND, which I excluded as the passing condition.');
  assert.equal(await status(CLEAN, 'P', { body: control }), 'UNVERIFIED');
});

// ---------------------------------------------------------------- parsers and config
test('parseDiff: file paths are taken from the diff header, not content-looking ---/+++ lines', () => {
  const text = [
    'diff --git a/safe.js b/safe.js',
    '--- a/safe.js',
    '+++ b/safe.js',
    '@@ -1 +1,2 @@',
    ' const x = 1;',
    '+const marker = "literal";',
    '+diff --git a/not-a-file.js b/not-a-file.js',
    '+--- a/not-a-file.js',
    '++++ b/not-a-file.js',
    'diff --git a/renamed.js b/new-name.js',
    'similarity index 100%',
    'rename from renamed.js',
    'rename to new-name.js',
    '--- a/renamed.js',
    '+++ b/new-name.js',
    '@@ -0,0 +1 @@',
    '+ok',
    '',
  ].join('\n');
  assert.deepEqual(parseDiff(text).map((e) => e.path), ['safe.js', 'new-name.js']);
  assert.deepEqual(parseDiff(text)[0].added.map((a) => a.text), ['const marker = "literal";', 'diff --git a/not-a-file.js b/not-a-file.js', '--- a/not-a-file.js', '+++ b/not-a-file.js']);
  assert.equal(parseDiff(text)[0].from, 'safe.js');
  assert.equal(parseDiff(text)[1].from, 'renamed.js');
});

test('config: glob matching of history paths', () => {
  assert.ok(globRe('**/CHANGELOG.md').test('CHANGELOG.md'));
  assert.ok(globRe('**/CHANGELOG.md').test('web/CHANGELOG.md'));
  assert.ok(globRe('docs/HANDOFF-*').test('docs/HANDOFF-2026-12-07.md'));
  assert.ok(!globRe('docs/HANDOFF-*').test('docs/x/HANDOFF-1.md'));
  assert.ok(globRe('docs/specs/**').test('docs/specs/a/b.md'));
});

test('config: every floor is a meta commit that is an ancestor of main', (t) => {
  const cfg = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
  for (const f of Object.values(cfg.floors)) assert.match(f, /^[0-9a-f]{8,40}$/);
  const repo = path.join(HERE, '..');
  const g = (...a) => spawnSync('git', ['-C', repo, ...a], { encoding: 'utf8' });
  const main = ['origin/main', 'HEAD'].find((r) => g('rev-parse', '-q', '--verify', r).status === 0);
  if (!main || g('cat-file', '-e', `${Object.values(cfg.floors)[0]}^{commit}`).status !== 0) { t.skip('no meta history here (shallow or no .git)'); return; }
  for (const [pkg, f] of Object.entries(cfg.floors)) assert.equal(g('merge-base', '--is-ancestor', f, main).status, 0, `${pkg} floor ${f} is not an ancestor of ${main}`);
});
