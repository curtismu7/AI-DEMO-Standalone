// node --test scripts/rollout-palette.test.mjs
// Everything is local: bare git repos stand in for the remotes, and a stub `gh` (scripts/lib/gh-stub.cjs) first on PATH
// records its calls and returns canned JSON. Nothing here can push, open or merge anything real.
// PALETTE_SCRIPTS_DIR points the subprocess tests at another copy of the scripts (used to prove a test fails on old code).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { tmp, repo, git, metaRepo, labFiles, sha, V1 } from './lib/git-fixtures.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DIR = process.env.PALETTE_SCRIPTS_DIR || HERE;
const SCRIPT = path.join(DIR, 'rollout-palette.mjs');
const STUB = path.join(HERE, 'lib', 'gh-stub.cjs');
const mod = await import(path.join(DIR, 'rollout-palette.mjs'));

/** A fake world: a meta repo + remote, N lab repos + remotes, the stub gh. */
function world(labNames, { cfg = {}, extra = {}, dirty = [] } = {}) {
  const root = tmp('rollout');
  const bare = (name, src) => { const b = path.join(root, 'remotes', `${name}.git`); fs.mkdirSync(b, { recursive: true }); git(b, 'init', '-q', '--bare'); git(src, 'remote', 'add', 'origin', b); git(src, 'push', '-q', 'origin', 'HEAD:main'); return b; };
  const labsRoot = path.join(root, 'labs');
  const remotes = {}; const pointers = {};
  for (const n of labNames) {
    const d = repo(path.join(labsRoot, n), { ...labFiles(n), ...(extra[n] || {}) });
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
  fs.copyFileSync(STUB, path.join(bin, 'gh')); fs.chmodSync(path.join(bin, 'gh'), 0o755);
  const tmpDir = path.join(root, 'tmp'); fs.mkdirSync(tmpDir);
  const cfgFile = path.join(root, 'stub.json'); const log = path.join(root, 'gh.log');
  const setCfg = (c) => fs.writeFileSync(cfgFile, JSON.stringify({ active: 'curtismu7', ...c }));
  setCfg(cfg);
  const work = path.join(root, 'work');
  const env = { PATH: `${bin}${path.delimiter}${process.env.PATH}`, STUB_CFG: cfgFile, STUB_LOG: log, STUB_REMOTES: path.join(root, 'remotes'), ROLLOUT_POLL_MS: '5', TMPDIR: tmpDir,
    GIT_AUTHOR_NAME: 'Test', GIT_AUTHOR_EMAIL: 't@example.invalid', GIT_COMMITTER_NAME: 'Test', GIT_COMMITTER_EMAIL: 't@example.invalid' };
  /** run(args, { env, noPr, noWork }) */
  const run = (args, o = {}) => spawnSync('node', [SCRIPT, '--since', m.base, '--root', labsRoot, '--meta', m.meta, '--shared', m.shared,
    ...(o.noWork ? [] : ['--work-dir', work]), ...(o.noPr ? [] : ['--shared-pr', 'https://github.com/curtismu7/AI-DEMO-Standalone/pull/1']), ...args],
  { encoding: 'utf8', env: { ...process.env, ...env, ...(o.env || {}) } });
  const go = (...args) => run(args);
  const calls = () => (fs.existsSync(log) ? fs.readFileSync(log, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
  const callsOf = (...w) => calls().filter((c) => w.every((x, i) => c[i] === x));
  const refs = (n) => git(remotes[n], 'for-each-ref', '--format=%(refname) %(objectname)').trim();
  const state = (dir = work) => JSON.parse(fs.readFileSync(path.join(dir, 'state.json'), 'utf8'));
  const markMerged = (url) => { const f = `${log}.prs`; const r = JSON.parse(fs.readFileSync(f, 'utf8')); r[url].merged = true; fs.writeFileSync(f, JSON.stringify(r)); };
  return { root, labsRoot, remotes, metaRemote, work, go, run, calls, callsOf, refs, setCfg, state, markMerged, meta: m, log, tmpDir };
}
const mergesFor = (w, name) => w.callsOf('pr', 'merge').filter((c) => c[2].includes(`/${name}/`));
const hasBranch = (w, n) => /refs\/heads\/palette-rollout-/.test(w.refs(n));

test('ciState(): green only when every check passes; no checks is pending; failure and cancelled are red', () => {
  assert.equal(mod.ciState([{ bucket: 'pass' }, { bucket: 'skipping' }]), 'green');
  assert.equal(mod.ciState([{ bucket: 'pass' }, { bucket: 'pending' }]), 'pending');
  assert.equal(mod.ciState([{ bucket: 'pass' }, { bucket: 'fail' }]), 'red');
  assert.equal(mod.ciState([{ bucket: 'pass' }, { bucket: 'cancel' }]), 'red');
  assert.equal(mod.ciState([]), 'pending');
  assert.equal(mod.ciState([{ bucket: 'skipping' }]), 'pending'); // only skipped checks is not green
  assert.equal(mod.ciState([{ bucket: 'skipping' }, { bucket: 'skipping' }]), 'pending');
});

test('repoSlug(): github https and ssh urls, and a local path falls back to owner/name', () => {
  assert.equal(mod.repoSlug('https://github.com/curtismu7/x-LAB.git'), 'curtismu7/x-LAB');
  assert.equal(mod.repoSlug('git@github.com:curtismu7/x-LAB.git'), 'curtismu7/x-LAB');
  assert.equal(mod.repoSlug('/tmp/remotes/x-LAB.git'), 'curtismu7/x-LAB');
});

test('F4 assertOwner(): accepts the expected owner, refuses any other', () => {
  assert.doesNotThrow(() => mod.assertOwner('curtismu7/x', 'curtismu7', 'x'));
  assert.throws(() => mod.assertOwner('cmuir_pingcorp/x', 'curtismu7', "x's origin"), /belongs to cmuir_pingcorp, not curtismu7/);
});

test('F2 checkRevendorResult(): a skipped lab, a blocked lab and unaccepted notes are failures, never "nothing to change"', () => {
  assert.equal(typeof mod.checkRevendorResult, 'function');
  assert.throws(() => mod.checkRevendorResult({ status: 'skipped: uncommitted changes', blocked: [], notes: [], updates: [] }, 0, false), /skipped this lab/);
  assert.throws(() => mod.checkRevendorResult({ status: 'ok', blocked: ['a: unrecognised pin format'], notes: [], updates: [] }, 1, false), /blocked/);
  assert.throws(() => mod.checkRevendorResult({ status: 'ok', blocked: [], notes: ['x.py: names the old hash'], updates: [] }, 0, false), /--accept-notes/);
  assert.doesNotThrow(() => mod.checkRevendorResult({ status: 'ok', blocked: [], notes: ['x.py'], updates: [] }, 0, true));
  assert.doesNotThrow(() => mod.checkRevendorResult({ status: 'ok', blocked: [], notes: [], updates: [] }, 0, false)); // genuinely nothing to change
});

test('dry run: prints the plan, makes no gh call, no branch, no worktree, no push, no work dir; the default branch and work dir are not dated', () => {
  const w = world(['labA', 'labB']);
  const before = [w.refs('labA'), w.refs('labB')];
  const r = w.run([], { noWork: true });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /DRY RUN/);
  assert.match(r.stdout, /labA/); assert.match(r.stdout, /labB/);
  assert.match(r.stdout, /Work dir \S*\/rollout-[0-9a-f]{12}, branch palette-rollout-[0-9a-f]{12}\./); // F8: stable id from --since, never a date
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
  assert.equal(hasBranch(w, 'labDirty'), false);
  assert.equal(hasBranch(w, 'labA'), true);
});

test('--yes pushes the branch and opens one PR per lab, merges nothing; the commit has no attribution', () => {
  const w = world(['labA', 'labB']);
  const r = w.go('--yes');
  assert.equal(r.status, 0, r.stderr);
  for (const n of ['labA', 'labB']) assert.match(w.refs(n), /refs\/heads\/palette-rollout-/);
  const creates = w.callsOf('pr', 'create');
  assert.equal(creates.length, 2);
  assert.ok(creates.every((c) => c[c.indexOf('--body') + 1].includes('Merge after the shared PR')));
  assert.equal(w.callsOf('pr', 'merge').length, 0);
  const branch = w.state().labs.labA.branch;
  assert.doesNotMatch(git(w.remotes.labA, 'log', '-1', '--format=%B', branch), /generated with|co-authored-by/i);
  assert.deepEqual(git(w.remotes.labA, 'diff', '--name-only', `main..${branch}`).trim().split('\n').sort(),
    ['scripts/standalone-ui.sha256', 'web/src/__tests__/pin.test.js', 'web/src/standalone-ui.css', 'web/src/top-menu/top-menu.css', 'web/src/top-menu/top-menu.css.sha256', 'web/src/top-menu/top-menu.sha256']);
});

test('a rerun is idempotent: no new PR, no new commit, nothing pushed twice', () => {
  const w = world(['labA']);
  assert.equal(w.go('--yes').status, 0);
  const refs = w.refs('labA'); const n = w.callsOf('pr', 'create').length;
  assert.equal(w.go('--yes').status, 0);
  assert.equal(w.callsOf('pr', 'create').length, n);
  assert.equal(w.refs('labA'), refs);
});

test('F1 a transient failure is not permanent: the push fails once, the rerun merges and pins the lab and the error is gone', () => {
  const w = world(['labA']);
  git(path.join(w.labsRoot, 'labA'), 'config', 'remote.origin.pushurl', '/nonexistent/labA.git'); // the push cannot reach the remote
  const r1 = w.go('--yes', '--merge');
  assert.equal(r1.status, 1);
  assert.ok(w.state().labs.labA.error, 'the failure is recorded');
  assert.equal(hasBranch(w, 'labA'), false);
  git(path.join(w.labsRoot, 'labA'), 'config', '--unset', 'remote.origin.pushurl'); // the blip is over
  const r2 = w.go('--yes', '--merge');
  assert.equal(r2.status, 0, r2.stdout + r2.stderr);
  const st = w.state().labs.labA;
  assert.equal(st.error, undefined);
  assert.equal(st.step, 'pinned');
  assert.equal(mergesFor(w, 'labA').length, 1);
});

test('F2 check-ui-standard.sh fails, then passes: the rerun starts from a clean worktree and goes on (it is not "nothing to change")', () => {
  const w = world(['labA'], { extra: { labA: { 'scripts/check-ui-standard.sh': '#!/bin/bash\n[ -n "$CHECK_OK" ] || { echo "check says no"; exit 1; }\necho ok\n' } } });
  const r1 = w.go('--yes');
  assert.equal(r1.status, 1);
  assert.match(w.state().labs.labA.error, /check-ui-standard\.sh failed/);
  assert.equal(hasBranch(w, 'labA'), false); // nothing committed or pushed
  assert.notEqual(git(path.join(w.work, 'labA'), 'status', '--porcelain').trim(), ''); // the failed attempt left files behind
  const r2 = w.run(['--yes'], { env: { CHECK_OK: '1' } });
  assert.equal(r2.status, 0, r2.stdout + r2.stderr);
  const st = w.state().labs.labA;
  assert.equal(st.step, 'pr');
  assert.equal(st.error, undefined);
  assert.equal(hasBranch(w, 'labA'), true);
  assert.equal(w.callsOf('pr', 'create').length, 1);
});

test('F7 a lab that names the old hash in a file we cannot rewrite is BLOCKED in rollout: planned as skipped, nothing pushed, the others go on', () => {
  // the pin lives in a .yaml next to the code, which is not a recognised pin format
  const w = world(['labA', 'labBlocked'], { extra: { labBlocked: { 'ci/pins.yaml': `top_menu_css: ${sha(V1.menu)}\n` } } });
  const dry = w.go();
  assert.match(dry.stdout, /labBlocked\s+skipped: blocked: .*ci\/pins\.yaml/);
  const r = w.go('--yes');
  assert.equal(r.status, 0, r.stderr);
  assert.equal(hasBranch(w, 'labBlocked'), false);
  assert.equal(hasBranch(w, 'labA'), true);
});

test('red CI is never merged and stops the batch; --continue goes on to the next lab', () => {
  const cfg = { checks: { labA: [{ name: 'ci', bucket: 'fail' }] } };
  const w = world(['labA', 'labB'], { cfg });
  assert.equal(w.go('--yes', '--merge').status, 1);
  assert.equal(w.callsOf('pr', 'merge').length, 0); // labB is green but the batch stopped
  const w2 = world(['labA', 'labB'], { cfg });
  assert.equal(w2.go('--yes', '--merge', '--continue').status, 1);
  assert.equal(w2.callsOf('pr', 'merge').length, 1);
  assert.match(w2.callsOf('pr', 'merge')[0][2], /labB/);
});

test('a cancelled check is red and is not merged', () => {
  const w = world(['labA'], { cfg: { checks: { labA: [{ name: 'ci', bucket: 'pass' }, { name: 'lint', bucket: 'cancel' }] } } });
  assert.equal(w.go('--yes', '--merge').status, 1);
  assert.equal(w.callsOf('pr', 'merge').length, 0);
  assert.equal(w.state().labs.labA.ci, 'red');
});

test('pending CI is not merged', () => {
  const w = world(['labA'], { cfg: { checks: { labA: [{ name: 'ci', bucket: 'pending' }] } } });
  const r = w.go('--yes', '--merge', '--max-polls', '2');
  assert.equal(w.callsOf('pr', 'merge').length, 0);
  assert.equal(w.state().labs.labA.ci, 'pending');
  assert.equal(r.status, 0);
});

test('a PR that is really not mergeable (CONFLICTING) is not merged', () => {
  const w = world(['labA'], { cfg: { mergeable: 'CONFLICTING' } });
  const r = w.go('--yes', '--merge');
  assert.equal(w.callsOf('pr', 'merge').length, 0);
  assert.equal(r.status, 1);
  assert.match(w.state().labs.labA.error, /not mergeable/);
});

test('F5 merge gating: late-registering checks, a flaky check, mergeable UNKNOWN, and a moved PR head; the merge is pinned to the checked commit', () => {
  const w = world(['late', 'flaky', 'unk', 'moved'], { cfg: {
    checks: {
      late: [[{ name: 'ci', bucket: 'pass' }], [{ name: 'ci', bucket: 'pass' }, { name: 'lint', bucket: 'pass' }], [{ name: 'ci', bucket: 'pass' }, { name: 'lint', bucket: 'pass' }]],
      flaky: [[{ name: 'ci', bucket: 'pass' }], [{ name: 'ci', bucket: 'pass' }, { name: 'lint', bucket: 'pending' }], [{ name: 'ci', bucket: 'pass' }, { name: 'lint', bucket: 'pass' }], [{ name: 'ci', bucket: 'pass' }, { name: 'lint', bucket: 'pass' }]],
    },
    mergeable: { unk: ['UNKNOWN', 'MERGEABLE'] },
    headOverride: { moved: 'f'.repeat(40) },
  } });
  const go = (lab, ...more) => w.go('--lab', lab, '--run-id', lab, '--yes', '--merge', ...more);
  // late: the second workflow registers after the first poll; with --expect-checks 2 only the third poll (second identical green) merges
  assert.equal(go('late', '--expect-checks', '2').status, 0);
  assert.equal(w.callsOf('pr', 'checks').filter((c) => c[2].includes('/late/')).length, 3);
  assert.equal(mergesFor(w, 'late').length, 1);
  // flaky: a green snapshot followed by a pending one is not green; two identical greens in a row are
  assert.equal(go('flaky').status, 0);
  assert.equal(w.callsOf('pr', 'checks').filter((c) => c[2].includes('/flaky/')).length, 4);
  assert.equal(mergesFor(w, 'flaky').length, 1);
  // unknown: GitHub is still computing mergeable; wait and retry, then merge pinned to the commit we checked
  assert.equal(go('unk').status, 0);
  const m = mergesFor(w, 'unk');
  assert.equal(m.length, 1);
  assert.deepEqual(m[0].slice(m[0].indexOf('--match-head-commit')), ['--match-head-commit', w.state(path.join(w.work)).labs.unk.commit]);
  // moved: someone pushed to the PR branch after we checked it
  const r = go('moved');
  assert.equal(r.status, 1);
  assert.equal(mergesFor(w, 'moved').length, 0);
  assert.match(w.state().labs.moved.error, /head moved/);
});

test('F6 merge and its record: a null mergeCommit leaves the lab "needs oid" and out of the pin; the rerun fetches it without merging again', () => {
  const w = world(['labA'], { cfg: { mergeCommitNull: true } });
  const r1 = w.go('--yes', '--merge');
  assert.equal(r1.status, 0, r1.stderr);
  const st = w.state().labs.labA;
  assert.equal(st.step, 'merged'); // recorded as soon as gh pr merge succeeded
  assert.equal(st.needsOid, true);
  assert.equal(st.mergeSha, undefined);
  assert.match(r1.stdout, /needs oid/);
  assert.equal(w.callsOf('pr', 'create').filter((c) => c.includes('--head') && !/palette-rollout/.test(c[c.indexOf('--head') + 1])).length, 0); // no meta PR
  w.setCfg({ mergeCommitNull: false });
  const r2 = w.go('--yes', '--merge');
  assert.equal(r2.status, 0, r2.stderr);
  const st2 = w.state().labs.labA;
  assert.equal(st2.step, 'pinned');
  assert.ok(st2.mergeSha);
  assert.equal(w.callsOf('pr', 'merge').length, 1); // not merged twice
});

test('F6 a PR that is already MERGED is recorded as merged (with its oid), not an error', () => {
  const w = world(['labA']);
  assert.equal(w.go('--yes').status, 0);
  w.markMerged(w.state().labs.labA.pr); // merged by hand on GitHub
  const r = w.go('--yes', '--merge');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(w.callsOf('pr', 'merge').length, 0);
  assert.equal(w.state().labs.labA.step, 'pinned');
});

test('F3 shared checkout must be clean, equal to origin/main, and its PR MERGED before anything is pushed', () => {
  const w = world(['pre']);
  const shared = path.join(w.meta.meta, 'shared/standalone-ui.css');
  const refused = (r, re) => { assert.equal(r.status, 2, r.stdout + r.stderr); assert.match(r.stderr, re); assert.equal(w.callsOf('pr', 'create').length, 0); assert.equal(hasBranch(w, 'pre'), false); };
  fs.appendFileSync(shared, '/* edited, uncommitted */\n');
  refused(w.go('--yes'), /uncommitted/);
  git(w.meta.meta, 'checkout', '--', 'shared');
  fs.appendFileSync(shared, '/* committed here, not on main */\n'); git(w.meta.meta, 'commit', '-qam', 'local only');
  refused(w.go('--yes'), /differs from origin\/main/);
  git(w.meta.meta, 'reset', '--hard', '-q', 'origin/main');
  w.setCfg({ sharedState: 'OPEN' });
  refused(w.go('--yes'), /not MERGED/);
  w.setCfg({});
  refused(w.run(['--yes'], { noPr: true }), /--shared-pr/);
  const ok = w.run(['--yes', '--allow-unmerged-shared'], { noPr: true });
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.equal(hasBranch(w, 'pre'), true);
});

test('F4 a lab owned by another account is refused before anything is fetched or pushed; the others go on; a foreign meta repo stops the run', () => {
  const w = world(['labA', 'labB']);
  git(path.join(w.labsRoot, 'labB'), 'remote', 'set-url', 'origin', 'file:///nonexistent/github.com/cmuir_pingcorp/labB.git'); // never contacted
  const r = w.go('--yes');
  assert.equal(r.status, 1);
  assert.match(w.state().labs.labB.error, /belongs to cmuir_pingcorp/);
  assert.equal(hasBranch(w, 'labA'), true);
  const w2 = world(['labA']);
  git(w2.meta.meta, 'remote', 'set-url', 'origin', 'file:///nonexistent/github.com/cmuir_pingcorp/meta.git');
  const r2 = w2.go('--yes');
  assert.equal(r2.status, 2);
  assert.match(r2.stderr, /the meta repo belongs to cmuir_pingcorp/);
  assert.equal(w2.callsOf('pr', 'create').length, 0);
});

test('green CI is merged only with --merge, then ONE meta PR pins the labs and touches only submodule pointers; the merge is pinned to the checked commit', () => {
  const w = world(['labA', 'labB']);
  assert.equal(w.go('--yes').status, 0);
  assert.equal(w.callsOf('pr', 'merge').length, 0);
  assert.equal(w.callsOf('pr', 'create').length, 2); // labs only, no meta PR without a merge
  const r = w.go('--yes', '--merge');
  assert.equal(r.status, 0, r.stderr);
  assert.equal(w.callsOf('pr', 'merge').length, 2);
  assert.ok(w.callsOf('pr', 'merge').every((c) => c.includes('--match-head-commit')));
  assert.equal(w.callsOf('pr', 'create').length, 3); // + exactly one meta PR
  const metaBranch = git(w.metaRemote, 'for-each-ref', '--format=%(refname:short)', 'refs/heads/palette-pins-*').trim();
  assert.ok(metaBranch);
  const raw = git(w.metaRemote, 'diff-tree', '-r', '--raw', 'main', metaBranch).trim().split('\n');
  assert.equal(raw.length, 2);
  assert.ok(raw.every((l) => l.startsWith(':160000 160000') && /standalone\/lab[AB]$/.test(l)), raw.join('\n'));
  assert.equal(w.callsOf('pr', 'merge').filter((c) => /\/meta\//.test(c[2])).length, 0); // meta PR never auto-merged
  assert.deepEqual(Object.values(w.state().labs).map((l) => l.step), ['pinned', 'pinned']);
  assert.doesNotMatch(git(w.metaRemote, 'log', '-1', '--format=%B', metaBranch), /generated with|co-authored-by/i);
});

test('--merge-meta: a green meta PR is merged; a red one is not (exit 1); a pending one is not', () => {
  const w = world(['mA', 'mB', 'mC']);
  const go = (lab) => w.go('--lab', lab, '--run-id', lab, '--yes', '--merge', '--merge-meta', '--max-polls', '3');
  const metaMerges = () => w.callsOf('pr', 'merge').filter((c) => /\/meta\//.test(c[2])).length;
  assert.equal(go('mA').status, 0);
  assert.equal(metaMerges(), 1);
  assert.equal(w.state().meta.merged, true);
  w.setCfg({ checks: { meta: [{ name: 'ci', bucket: 'fail' }] } });
  assert.equal(go('mB').status, 1);
  assert.equal(metaMerges(), 1); // unchanged: red is not merged
  w.setCfg({ checks: { meta: [{ name: 'ci', bucket: 'pending' }] } });
  assert.equal(go('mC').status, 0);
  assert.equal(metaMerges(), 1); // unchanged: pending is not merged
});

test('F8 batch 2 after a merged meta PR gets a NEW meta branch and PR; the lab branch name is stable across runs', () => {
  const w = world(['b1', 'b2']);
  const run = () => w.go('--batch', '1', '--run-id', 'series', '--yes', '--merge', '--merge-meta');
  assert.equal(run().status, 0);
  assert.equal(w.state().meta.n, 1);
  assert.equal(w.state().meta.merged, true);
  assert.equal(run().status, 0);
  assert.equal(w.state().meta.n, 2);
  const branches = git(w.metaRemote, 'for-each-ref', '--format=%(refname:short)', 'refs/heads/palette-pins-*').trim().split('\n').sort();
  assert.deepEqual(branches, ['palette-pins-series-1', 'palette-pins-series-2']);
  assert.equal(w.callsOf('pr', 'create').length, 4); // b1, meta 1, b2, meta 2
  assert.equal(w.state().labs.b1.branch, 'palette-rollout-series');
  assert.equal(w.state().labs.b2.branch, 'palette-rollout-series');
  assert.deepEqual(Object.values(w.state().labs).map((l) => l.step), ['pinned', 'pinned']);
});

test('a wrong gh account is refused before anything is pushed, with the switch command', () => {
  const w = world(['labA'], { cfg: { active: 'cmuir_pingcorp' } });
  const before = w.refs('labA');
  const r = w.go('--yes');
  assert.equal(r.status, 2);
  assert.match(r.stderr, /gh auth switch --user curtismu7/);
  assert.equal(w.refs('labA'), before);
  assert.equal(w.callsOf('pr', 'create').length, 0);
});

test('gh auth status with several accounts: curtismu7 active but listed second is accepted; curtismu7 listed first but inactive is refused', () => {
  const w = world(['labA'], { cfg: { accounts: [['someone-else', false], ['curtismu7', true]] } });
  assert.equal(w.go('--yes').status, 0);
  const w2 = world(['labA'], { cfg: { accounts: [['curtismu7', false], ['cmuir_pingcorp', true]] } });
  const r = w2.go('--yes');
  assert.equal(r.status, 2);
  assert.match(r.stderr, /active account is cmuir_pingcorp/);
  assert.equal(w2.callsOf('pr', 'create').length, 0);
});

test('usage errors exit 2 with a usage message: --merge without --yes, a missing --since, --lab or --since without a value, unsafe names and refs', () => {
  const w = world(['labA']);
  assert.equal(w.go('--merge').status, 2);
  assert.equal(spawnSync('node', [SCRIPT], { encoding: 'utf8' }).status, 2);
  for (const bad of [['--lab'], ['--lab', '../x'], ['--lab', 'a b'], ['--branch', '-x'], ['--branch', 'a..b'], ['--run-id', 'x/y'], ['--since']]) {
    const r = spawnSync('node', [SCRIPT, ...(bad[0] === '--since' ? [] : ['--since', 'main']), ...bad], { encoding: 'utf8' });
    assert.equal(r.status, 2, `${bad.join(' ')} -> ${r.status} ${r.stderr}`);
    assert.match(r.stderr, /usage:/);
  }
  assert.equal(spawnSync('node', [SCRIPT, '--since', '-x'], { encoding: 'utf8' }).status, 2); // a ref may not look like an option
});
