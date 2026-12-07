// lab-gate unit tests: a tiny meta repo and a tiny lab repo (scripts/lib/git-fixtures.mjs), gh and the meta checkers
// stubbed through main()'s injectable deps. Nothing here touches the network or a real checkout.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test, after } from 'node:test';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { git, write, tmp, sha } from './lib/git-fixtures.mjs';
import { main, makeDeps, globRe, capped, CONFIG_FILE } from './lab-gate.mjs';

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
write(META, { 'shared/agent-run/AgentColumn.jsx': 'ac v2\n', 'shared/brand/airlineBrand.js': BRAND('v2') });
const M2 = commitAll(META, 'v2 floor');
write(META, { 'shared/agent-run/AgentColumn.jsx': 'ac v3\n' });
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

/** A head commit on its own branch from BASE. */
let n = 0;
function scenario({ files = {}, remove = [], email = NOREPLY, msg = 'change' } = {}) {
  git(LAB, 'checkout', '-q', '-B', `s${n++}`, BASE);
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
function ghStub(o, head, log) {
  let views = 0;
  return (args) => {
    log.push(args);
    const a = args.join(' ');
    if (a === 'api user --jq .login') { if (o.authFail) throw new Error('not signed in'); return `${o.login || 'curtismu7'}\n`; }
    if (args[0] === 'pr' && args[1] === 'view') {
      if (o.viewFail) throw new Error('no pr');
      views++;
      return JSON.stringify({ number: 7, state: o.state || 'OPEN', isDraft: Boolean(o.draft), mergedBy: o.state === 'MERGED' ? { login: 'curtismu7' } : null,
        baseRefOid: BASE, headRefOid: o.moved && views > 1 ? '0'.repeat(40) : head, baseRefName: 'main', headRefName: o.branch || 'feat/agent-evidence-demo', body: o.body ?? GOOD_BODY });
    }
    if (args[0] === 'api' && /\/check-runs/.test(args[1])) return JSON.stringify({ check_runs: o.runs || [{ name: 'ci', status: 'completed', conclusion: 'success' }] });
    if (args[0] === 'api' && /\/status$/.test(args[1])) return JSON.stringify({ statuses: o.statuses || [] });
    if (args[0] === 'api' && /\/compare\//.test(args[1])) return JSON.stringify({ behind_by: o.behind || 0 });
    if (args[0] === 'pr' && args[1] === 'list') return JSON.stringify(o.prs || []);
    throw new Error(`unexpected gh ${a}`);
  };
}
const UI_OK = { pages: [{ key: 'demo-folder/index', enforced: true, clean: true, drift: [] }] };
const AS_OK = { results: [{ lab: 'demo-folder', criteria: { 24: { status: 'PASS', rows: [{ status: 'PASS', check: '24.kit' }] } } }] };
function nodeStub(o) {
  return (args) => {
    const s = path.basename(args[0]);
    if (o.nodeGarbage) return { status: 1, stdout: 'Error: boom' };
    if (s === 'check-ui-patterns.mjs') return { status: 0, stdout: JSON.stringify(o.ui || UI_OK) };
    if (s === 'check-agent-standard.mjs') return { status: 0, stdout: JSON.stringify(o.as || AS_OK) };
    throw new Error(`unexpected node ${s}`);
  };
}

const GH_LOG = [];
async function gate(head, o = {}) {
  const out = [], errs = [];
  const deps = { ...makeDeps(), gh: ghStub(o, head, GH_LOG), node: nodeStub(o), gitBase: o.gitBase || 'file:///nonexistent' };
  const args = o.argv || ['--repo', 'example/demo-LAB', '--pr', '7', '--meta', META, ...(o.clone ? [] : ['--lab-dir', LAB]), '--head', head, ...(o.text ? [] : ['--json']), ...(o.args || [])];
  const code = await main(args, { deps, log: (s) => out.push(s), err: (s) => errs.push(s), config: o.config || CFG });
  const text = out.join('\n');
  const r = text && !o.text ? JSON.parse(text) : null;
  return { code, r, text, err: errs.join('\n'), by: (id) => r.checks.find((c) => c.id === id) };
}
const status = async (head, id, o) => (await gate(head, o)).by(id).status;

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
  const moved = await gate(CLEAN, { moved: true });
  assert.equal(moved.code, 2); assert.match(moved.err, /head moved/);
  const r = spawnSync(process.execPath, [path.join(HERE, 'lab-gate.mjs'), '--nope'], { encoding: 'utf8' });
  assert.equal(r.status, 2);
});

test('temp worktrees are removed and gh is only read', async () => {
  await gate(CLEAN);
  assert.equal(git(LAB, 'worktree', 'list').trim().split('\n').length, 1);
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
  assert.equal(await status(CLEAN, 'B', { runs: [], statuses: [] }), 'FAIL');
  assert.equal(await status(CLEAN, 'B', { runs: [{ name: 'ci', status: 'completed', conclusion: 'success' }], statuses: [{ context: 'x', state: 'error' }] }), 'FAIL');
  const pending = [{ name: 'ci', status: 'in_progress', conclusion: null }];
  assert.equal(await status(CLEAN, 'B', { runs: pending }), 'FAIL');
  assert.equal(await status(CLEAN, 'B', { runs: pending, args: ['--mode', 'pre-ready'] }), 'WARN');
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
  const old = (await gate(scenario({ files: { 'web/src/agent-run/AgentColumn.jsx': 'ac v1\n' } }))).by('G');
  assert.equal(old.status, 'FAIL'); assert.match(old.locations[0], /older than floor/);
  const touched = (await gate(scenario({ files: { 'web/src/agent-run/notes.txt': 'x\n' } }))).by('G');
  assert.equal(touched.status, 'FAIL'); assert.match(touched.locations[0], /PR touches this kit/);
  const edited = (await gate(scenario({ files: { 'web/src/agent-run/AgentColumn.jsx': 'ac v3 + my edit\n' } }))).by('G');
  assert.equal(edited.status, 'FAIL'); assert.match(edited.locations[0], /DIVERGED/);
});

test('H: pins verify PASS, a wrong hash FAILs, a removed pin line WARNs', async () => {
  assert.equal(await status(CLEAN, 'H'), 'PASS');
  const bad = (await gate(scenario({ files: { 'web/src/extra/extra.sha256': `${sha('nope')}  a.js\n${sha('b\n')}  b.js\n` } }))).by('H');
  assert.equal(bad.status, 'FAIL'); assert.deepEqual(bad.locations, ['web/src/extra/extra.sha256:1 (hash does not match the file)']);
  assert.equal(await status(scenario({ files: { 'web/src/extra/extra.sha256': `${sha('a\n')}  a.js\n` } }), 'H'), 'WARN');
  assert.equal(await status(scenario({ files: { 'web/src/extra/extra.sha256': `${sha('a\n')}  gone.js\n${sha('b\n')}  b.js\n` } }), 'H'), 'FAIL');
});

test('I: adding a copy of a parked kit file FAILs', async () => {
  assert.equal(await status(CLEAN, 'I'), 'PASS');
  const i = (await gate(scenario({ files: { 'web/src/story/StoryBar.jsx': 'export const StoryBar = () => null; // story v1\n' } }))).by('I');
  assert.equal(i.status, 'FAIL'); assert.deepEqual(i.locations, ['web/src/story/StoryBar.jsx (story)']);
});

// ---------------------------------------------------------------- J (meta checkers, stubbed)
test('J: an ENFORCED ui-patterns page or an agent-standard FAIL row FAILs; a checker that did not run FAILs', async () => {
  assert.equal(await status(CLEAN, 'J'), 'PASS');
  const ui = (await gate(CLEAN, { ui: { pages: [{ key: 'demo-folder/index', enforced: true, clean: false, drift: ['P9', 'V1'] }] } })).by('J');
  assert.equal(ui.status, 'FAIL'); assert.deepEqual(ui.locations, ['ui-patterns ENFORCED FAIL demo-folder/index: P9,V1']);
  assert.equal(await status(CLEAN, 'J', { ui: { pages: [{ key: 'demo-folder/index', enforced: false, clean: false, drift: ['P9'] }] } }), 'PASS');
  assert.equal(await status(CLEAN, 'J', { as: { results: [{ criteria: { 26: { rows: [{ status: 'FAIL', check: '26.kit', where: 'web/src/evidence' }] } } }] } }), 'FAIL');
  assert.equal(await status(CLEAN, 'J', { nodeGarbage: true }), 'FAIL');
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
  const sha = (await gate(CLEAN, { body: `${GOOD_BODY}\nfrom abc1234def0` })).by('O');
  assert.equal(sha.status, 'FAIL'); assert.match(sha.locations[0], /^body line \d+: a named sha is in neither meta nor the lab$/);
  assert.equal(await status(CLEAN, 'O', { branch: 'feat/pingair-brand', body: 'brand swap' }), 'FAIL');
  assert.equal(await status(CLEAN, 'O', { branch: 'feat/pingair-brand', body: `brand from ${M2.slice(0, 8)}` }), 'PASS');
  assert.equal(await status(CLEAN, 'O', { branch: 'fix/typo', body: 'a typo' }), 'NOTE');
  assert.equal(await status(scenario({ files: { 'server/src/real.js': 'x\n' } }), 'O', { branch: 'fix/real', body: 'no sections' }), 'FAIL');
});

test('P: UNVERIFIED in v1, FAIL when Self-check item 1 cites only an import error', async () => {
  assert.equal(await status(CLEAN, 'P'), 'UNVERIFIED');
  const body = GOOD_BODY.replace(/^- \[x\] 1\..*$/m, '- [x] 1. Deleting real.js gives ERR_MODULE_NOT_FOUND, so the tests fail.');
  assert.equal(await status(CLEAN, 'P', { body }), 'FAIL');
});

// ---------------------------------------------------------------- config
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
