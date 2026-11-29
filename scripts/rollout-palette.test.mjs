// node --test scripts/rollout-palette.test.mjs
// Everything is local: bare git repos stand in for the remotes, and a stub `gh` first on PATH records its calls and
// returns canned JSON. Nothing here can push, open or merge anything real.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { tmp, repo, git, write, metaRepo, labFiles } from './lib/git-fixtures.mjs';
import { ciState, repoSlug } from './rollout-palette.mjs';

const SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'rollout-palette.mjs');
const STUB = `#!/usr/bin/env node
const fs = require('fs'); const a = process.argv.slice(2);
const cfg = JSON.parse(fs.readFileSync(process.env.STUB_CFG, 'utf8'));
fs.appendFileSync(process.env.STUB_LOG, JSON.stringify(a) + '\\n');
const repoOf = (u) => u.split('/')[4];
if (a[0] === 'auth') { console.log('github.com\\n  ✓ Logged in to github.com account ' + cfg.active + ' (keyring)\\n  - Active account: true\\n  ✓ Logged in to github.com account someone-else (keyring)\\n  - Active account: false'); }
else if (a[0] === 'pr' && a[1] === 'create') {
  const n = fs.existsSync(process.env.STUB_LOG + '.n') ? Number(fs.readFileSync(process.env.STUB_LOG + '.n', 'utf8')) + 1 : 1;
  fs.writeFileSync(process.env.STUB_LOG + '.n', String(n)); console.log('https://github.com/' + a[a.indexOf('--repo') + 1] + '/pull/' + n);
} else if (a[0] === 'pr' && a[1] === 'checks') { console.log(JSON.stringify((cfg.checks || {})[repoOf(a[2])] || [{ name: 'ci', bucket: 'pass' }])); }
else if (a[0] === 'pr' && a[1] === 'view') { console.log(a.includes('mergeable,state') ? JSON.stringify({ mergeable: cfg.mergeable || 'MERGEABLE', state: 'OPEN' }) : JSON.stringify({ mergeCommit: { oid: 'a'.repeat(30) + String(repoOf(a[2])).length.toString().padStart(10, '0') } })); }
else if (a[0] === 'pr' && a[1] === 'merge') { /* recorded only */ }
`;

/** A fake world: a meta repo + remote, N lab repos + remotes, the stub gh. */
function world(labNames, { active = 'curtismu7', checks = {}, dirty = [] } = {}) {
  const root = tmp('rollout');
  const bare = (name, src) => { const b = path.join(root, 'remotes', `${name}.git`); fs.mkdirSync(b, { recursive: true }); git(b, 'init', '-q', '--bare'); git(src, 'remote', 'add', 'origin', b); git(src, 'push', '-q', 'origin', 'HEAD:main'); return b; };
  const labsRoot = path.join(root, 'labs');
  const remotes = {};
  const pointers = {};
  for (const n of labNames) {
    const d = repo(path.join(labsRoot, n), labFiles(n));
    git(d, 'branch', '-M', 'main');
    remotes[n] = bare(n, d);
    pointers[n] = git(d, 'rev-parse', 'HEAD').trim();
  }
  const m = metaRepo(path.join(root, 'meta'));
  git(m.meta, 'branch', '-M', 'main');
  for (const n of labNames) git(m.meta, 'update-index', '--add', '--cacheinfo', `160000,${pointers[n]},standalone/${n}`);
  git(m.meta, 'commit', '-qm', 'pin labs');
  const metaRemote = bare('meta', m.meta);
  for (const n of dirty) fs.appendFileSync(path.join(labsRoot, n, 'README.md'), 'local edit\n');
  const bin = path.join(root, 'bin'); fs.mkdirSync(bin);
  fs.writeFileSync(path.join(bin, 'gh'), STUB, { mode: 0o755 });
  const cfgFile = path.join(root, 'stub.json'); const log = path.join(root, 'gh.log');
  const setCfg = (c) => fs.writeFileSync(cfgFile, JSON.stringify({ active, checks, ...c }));
  setCfg({});
  const work = path.join(root, 'work');
  const go = (...args) => spawnSync('node', [SCRIPT, '--since', m.base, '--root', labsRoot, '--meta', m.meta, '--shared', m.shared, '--work-dir', work, '--shared-pr', 'https://github.com/curtismu7/AI-DEMO-Standalone/pull/1', ...args],
    { encoding: 'utf8', env: { ...process.env, PATH: `${bin}${path.delimiter}${process.env.PATH}`, STUB_CFG: cfgFile, STUB_LOG: log, ROLLOUT_POLL_MS: '5', GIT_AUTHOR_NAME: 'Test', GIT_AUTHOR_EMAIL: 't@example.invalid', GIT_COMMITTER_NAME: 'Test', GIT_COMMITTER_EMAIL: 't@example.invalid' } });
  const calls = () => (fs.existsSync(log) ? fs.readFileSync(log, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
  const refs = (n) => git(remotes[n], 'for-each-ref', '--format=%(refname) %(objectname)').trim();
  const state = () => JSON.parse(fs.readFileSync(path.join(work, 'state.json'), 'utf8'));
  return { root, labsRoot, remotes, metaRemote, work, go, calls, refs, setCfg, state, meta: m };
}
const isCall = (c, ...w) => w.every((x, i) => c[i] === x);

test('ciState(): green only when every check passes; no checks is pending; any failure is red', () => {
  assert.equal(ciState([{ bucket: 'pass' }, { bucket: 'skipping' }]), 'green');
  assert.equal(ciState([{ bucket: 'pass' }, { bucket: 'pending' }]), 'pending');
  assert.equal(ciState([{ bucket: 'pass' }, { bucket: 'fail' }]), 'red');
  assert.equal(ciState([]), 'pending');
  assert.equal(ciState([{ bucket: 'skipping' }]), 'pending');
});

test('repoSlug(): github https and ssh urls, and a local path falls back to owner/name', () => {
  assert.equal(repoSlug('https://github.com/curtismu7/x-LAB.git'), 'curtismu7/x-LAB');
  assert.equal(repoSlug('git@github.com:curtismu7/x-LAB.git'), 'curtismu7/x-LAB');
  assert.equal(repoSlug('/tmp/remotes/x-LAB.git'), 'curtismu7/x-LAB');
});

test('dry run: prints the plan, makes no gh call, no branch, no worktree, no push, no work dir', () => {
  const w = world(['labA', 'labB']);
  const before = [w.refs('labA'), w.refs('labB')];
  const r = w.go();
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /DRY RUN/);
  assert.match(r.stdout, /labA/); assert.match(r.stdout, /labB/);
  assert.equal(w.calls().length, 0);
  assert.equal(fs.existsSync(w.work), false);
  assert.deepEqual([w.refs('labA'), w.refs('labB')], before);
  for (const n of ['labA', 'labB']) {
    assert.equal(git(path.join(w.labsRoot, n), 'worktree', 'list').trim().split('\n').length, 1);
    assert.equal(git(path.join(w.labsRoot, n), 'branch', '--list').trim().split('\n').length, 1);
  }
});

test('a lab whose checkout has uncommitted changes is skipped and nothing is pushed for it', () => {
  const w = world(['labA', 'labDirty'], { dirty: ['labDirty'] });
  assert.match(w.go().stdout, /labDirty\s+skipped: uncommitted changes/);
  const r = w.go('--yes');
  assert.equal(r.status, 0, r.stderr);
  assert.doesNotMatch(w.refs('labDirty'), /palette-rollout/);
  assert.match(w.refs('labA'), /palette-rollout/);
});

test('--yes pushes the branch and opens one PR per lab, merges nothing; the commit has no attribution', () => {
  const w = world(['labA', 'labB']);
  const r = w.go('--yes');
  assert.equal(r.status, 0, r.stderr);
  for (const n of ['labA', 'labB']) assert.match(w.refs(n), /refs\/heads\/palette-rollout-/);
  const creates = w.calls().filter((c) => isCall(c, 'pr', 'create'));
  assert.equal(creates.length, 2);
  assert.ok(creates.every((c) => c[c.indexOf('--body') + 1].includes('Merge after the shared PR')));
  assert.equal(w.calls().filter((c) => isCall(c, 'pr', 'merge')).length, 0);
  const branch = w.state().labs.labA.branch;
  const msg = git(w.remotes.labA, 'log', '-1', '--format=%B', branch);
  assert.doesNotMatch(msg, /generated with|co-authored-by/i);
  assert.deepEqual(git(w.remotes.labA, 'diff', '--name-only', `main..${branch}`).trim().split('\n').sort(),
    ['scripts/standalone-ui.sha256', 'web/src/__tests__/pin.test.js', 'web/src/standalone-ui.css', 'web/src/top-menu/top-menu.css', 'web/src/top-menu/top-menu.css.sha256', 'web/src/top-menu/top-menu.sha256']);
});

test('a rerun is idempotent: no new PR, no new commit, nothing pushed twice', () => {
  const w = world(['labA']);
  assert.equal(w.go('--yes').status, 0);
  const refs = w.refs('labA'); const n = w.calls().filter((c) => isCall(c, 'pr', 'create')).length;
  assert.equal(w.go('--yes').status, 0);
  assert.equal(w.calls().filter((c) => isCall(c, 'pr', 'create')).length, n);
  assert.equal(w.refs('labA'), refs);
});

test('red CI is never merged and stops the batch; --continue goes on to the next lab', () => {
  const w = world(['labA', 'labB'], { checks: { labA: [{ name: 'ci', bucket: 'fail' }] } });
  const r = w.go('--yes', '--merge');
  assert.equal(r.status, 1);
  assert.equal(w.calls().filter((c) => isCall(c, 'pr', 'merge')).length, 0); // labB is green but the batch stopped
  const w2 = world(['labA', 'labB'], { checks: { labA: [{ name: 'ci', bucket: 'fail' }] } });
  const r2 = w2.go('--yes', '--merge', '--continue');
  assert.equal(r2.status, 1);
  const merges = w2.calls().filter((c) => isCall(c, 'pr', 'merge'));
  assert.equal(merges.length, 1);
  assert.match(merges[0][2], /labB/);
});

test('pending CI is not merged', () => {
  const w = world(['labA'], { checks: { labA: [{ name: 'ci', bucket: 'pending' }] } });
  const r = w.go('--yes', '--merge', '--max-polls', '2');
  assert.equal(w.calls().filter((c) => isCall(c, 'pr', 'merge')).length, 0);
  assert.equal(w.state().labs.labA.ci, 'pending');
  assert.equal(r.status, 0);
});

test('a PR that is not mergeable is not merged', () => {
  const w = world(['labA']);
  w.setCfg({ mergeable: 'CONFLICTING' });
  const r = w.go('--yes', '--merge');
  assert.equal(w.calls().filter((c) => isCall(c, 'pr', 'merge')).length, 0);
  assert.equal(r.status, 1);
  assert.match(w.state().labs.labA.error, /not mergeable/);
});

test('green CI is merged only with --merge, then ONE meta PR pins the lab and touches only submodule pointers', () => {
  const w = world(['labA', 'labB']);
  assert.equal(w.go('--yes').status, 0);
  assert.equal(w.calls().filter((c) => isCall(c, 'pr', 'merge')).length, 0);
  assert.equal(w.calls().filter((c) => isCall(c, 'pr', 'create')).length, 2); // labs only, no meta PR without a merge
  const r = w.go('--yes', '--merge');
  assert.equal(r.status, 0, r.stderr);
  assert.equal(w.calls().filter((c) => isCall(c, 'pr', 'merge')).length, 2);
  const creates = w.calls().filter((c) => isCall(c, 'pr', 'create'));
  assert.equal(creates.length, 3); // + exactly one meta PR
  const metaBranch = git(w.metaRemote, 'for-each-ref', '--format=%(refname:short)', 'refs/heads/palette-pins-*').trim();
  assert.ok(metaBranch);
  const raw = git(w.metaRemote, 'diff-tree', '-r', '--raw', 'main', metaBranch).trim().split('\n');
  assert.equal(raw.length, 2);
  assert.ok(raw.every((l) => l.startsWith(':160000 160000') && /standalone\/lab[AB]$/.test(l)), raw.join('\n'));
  assert.equal(w.calls().filter((c) => isCall(c, 'pr', 'merge') && /meta/.test(c[2])).length, 0); // meta PR never auto-merged
  assert.deepEqual(Object.values(w.state().labs).map((l) => l.step), ['pinned', 'pinned']);
});

test('a wrong gh account is refused before anything is pushed, with the switch command', () => {
  const w = world(['labA'], { active: 'cmuir_pingcorp' });
  const before = w.refs('labA');
  const r = w.go('--yes');
  assert.equal(r.status, 2);
  assert.match(r.stderr, /gh auth switch --user curtismu7/);
  assert.equal(w.refs('labA'), before);
  assert.equal(w.calls().filter((c) => isCall(c, 'pr', 'create')).length, 0);
});

test('--merge without --yes, and a missing --since, are usage errors', () => {
  const w = world(['labA']);
  assert.equal(w.go('--merge').status, 2);
  assert.equal(spawnSync('node', [SCRIPT], { encoding: 'utf8' }).status, 2);
});
