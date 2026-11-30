// node --test scripts/rollout-palette.test.mjs
// Everything is local: bare git repos stand in for the remotes, and a stub `gh` (scripts/lib/gh-stub.cjs) first on PATH
// records its calls and returns canned JSON. Nothing here can push, open or merge anything real.
// PALETTE_SCRIPTS_DIR points the subprocess tests at another copy of the scripts (used to prove a test fails on old code).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync, execFileSync } from 'node:child_process';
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
    GIT_AUTHOR_NAME: 'Test', GIT_AUTHOR_EMAIL: 't@example.invalid', GIT_COMMITTER_NAME: 'Test', GIT_COMMITTER_EMAIL: 't@example.invalid',
    PALETTE_ALLOW_LOCAL_REMOTES: '1', // the fake remotes are local paths
    // belt and braces: even a run of the OLD scripts cannot reach a network (ssh is `false`, https goes to a closed port)
    GIT_SSH_COMMAND: 'false', GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: 'http.proxy', GIT_CONFIG_VALUE_0: 'http://127.0.0.1:9' };
  /** run(args, { env, noPr, noWork, noExpect }): --merge gets --expect-checks 1 unless the test names its own (or opts out) */
  const run = (args, o = {}) => spawnSync('node', [SCRIPT, '--since', m.base, '--root', labsRoot, '--meta', m.meta, '--shared', m.shared,
    ...(o.noWork ? [] : ['--work-dir', work]), ...(o.noPr ? [] : ['--shared-pr', 'https://github.com/curtismu7/AI-DEMO-Standalone/pull/1']),
    ...((args.includes('--merge') || args.includes('--merge-meta')) && !o.noExpect && !args.includes('--expect-checks') && !args.includes('--expect-check') ? ['--expect-checks', '1'] : []), ...args],
  { encoding: 'utf8', env: { ...process.env, ...env, ...(o.env || {}) } });
  const go = (...args) => run(args);
  const calls = () => (fs.existsSync(log) ? fs.readFileSync(log, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
  const callsOf = (...w) => calls().filter((c) => w.every((x, i) => c[i] === x));
  const refs = (n) => git(remotes[n], 'for-each-ref', '--format=%(refname) %(objectname)').trim();
  const state = (dir = work) => JSON.parse(fs.readFileSync(path.join(dir, 'state.json'), 'utf8'));
  const editState = (fn, dir = work) => { const f = path.join(dir, 'state.json'); const st = JSON.parse(fs.readFileSync(f, 'utf8')); fn(st); fs.writeFileSync(f, JSON.stringify(st)); };
  const dropPr = (url) => { const f = `${log}.prs`; const r = JSON.parse(fs.readFileSync(f, 'utf8')); delete r[url]; fs.writeFileSync(f, JSON.stringify(r)); };
  const markMerged = (url) => { const f = `${log}.prs`; const r = JSON.parse(fs.readFileSync(f, 'utf8')); r[url].merged = true; fs.writeFileSync(f, JSON.stringify(r)); };
  return { root, labsRoot, remotes, metaRemote, work, go, run, calls, callsOf, refs, setCfg, state, markMerged, editState, dropPr, meta: m, log, tmpDir };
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

test('F4 assertOwner(): accepts the expected owner, refuses any other', () => {
  assert.doesNotThrow(() => mod.assertOwner('curtismu7/x', 'curtismu7', 'x'));
  assert.throws(() => mod.assertOwner('cmuir_pingcorp/x', 'curtismu7', "x's origin"), /belongs to cmuir_pingcorp, not curtismu7/);
  assert.doesNotThrow(() => mod.assertOwner('CurtisMu7/x', 'curtismu7', 'x')); // GitHub owners are case-insensitive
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

test('--exclude leaves a named lab out of the plan and of --yes; a lab the meta repo does not pin is skipped by itself, with the reason', () => {
  const w = world(['labA', 'labB', 'labUnpinned']);
  git(w.meta.meta, 'rm', '-q', '--cached', 'standalone/labUnpinned'); git(w.meta.meta, 'commit', '-qm', 'unpin');
  git(w.meta.meta, 'push', '-q', 'origin', 'main'); git(w.meta.meta, 'fetch', '-q', 'origin');
  const out = w.go('--exclude', 'labB').stdout;
  assert.match(out, /1 lab\(s\) need the change, 2 skipped/);
  assert.match(out, /labB\s+skipped: excluded \(--exclude\)/);
  assert.match(out, /labUnpinned\s+skipped: not a submodule of the meta repo/);
  const r = w.go('--exclude', 'labB', '--yes');
  assert.equal(r.status, 0, r.stderr);
  assert.equal(hasBranch(w, 'labA'), true);
  assert.equal(hasBranch(w, 'labB'), false);
  assert.equal(hasBranch(w, 'labUnpinned'), false);
  assert.equal(spawnSync('node', [SCRIPT, '--since', 'main', '--exclude'], { encoding: 'utf8' }).status, 2);
});

test('a workflow that reads the canonical sheet from the stale branch is repointed to main in the same commit; other lines and labs are untouched', () => {
  const U = 'https://raw.githubusercontent.com/curtismu7/AI-DEMO-Standalone';
  const wf = (ref) => `name: CI\njobs:\n  t:\n    steps:\n      - run: STANDALONE_UI_CANONICAL_URL=${U}/${ref}/shared/standalone-ui.css bash scripts/check-ui-standard.sh\n      - run: echo ${U}/chore/other-branch/shared/x.css\n`;
  const w = world(['labStale', 'labMain'], { extra: { labStale: { '.github/workflows/ci.yml': wf('chore/header-brand-base-size') }, labMain: { '.github/workflows/ci.yml': wf('main') } } });
  const r = w.go('--yes');
  assert.equal(r.status, 0, r.stderr);
  const show = (n, f) => git(w.remotes[n], 'show', `palette-rollout-${w.state().branch ? w.state().branch.replace('palette-rollout-', '') : ''}:${f}`);
  const stale = show('labStale', '.github/workflows/ci.yml');
  assert.match(stale, new RegExp(`${U}/main/shared/standalone-ui.css bash`));
  assert.doesNotMatch(stale, /header-brand-base-size/);
  assert.match(stale, /chore\/other-branch\/shared\/x\.css/); // only the one stale ref is rewritten
  assert.equal(show('labMain', '.github/workflows/ci.yml'), wf('main'));
  const created = w.callsOf('pr', 'create').map((c) => c.join(' '));
  assert.ok(created.some((c) => /CI fix: .*ci\.yml.*header-brand-base-size/.test(c)), 'the PR body says what changed in the workflow');
  assert.equal(created.filter((c) => /CI fix:/.test(c)).length, 1, 'only the lab that had the stale ref gets the note');
  const files = git(w.remotes.labStale, 'show', '--name-only', '--format=', `${w.state().branch}`).trim().split('\n');
  assert.ok(files.includes('.github/workflows/ci.yml'));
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

test('a lab whose pin file is in a format its own check does not read is repinned with the lab\'s own --pin, and only for that failure', () => {
  const check = [
    '#!/bin/bash', 'root=$(cd "$(dirname "$0")/.." && pwd); copy=web/src/standalone-ui.css; pin=scripts/standalone-ui.sha256',
    'hash() { shasum -a 256 "$1" | cut -d" " -f1; }',
    'if [ "${1:-}" = "--pin" ]; then hash "$root/$copy" > "$root/$pin"; echo pinned; exit 0; fi', 'status=0',
    'if cmp -s "$root/$copy" "$STANDALONE_UI_CANONICAL"; then echo "OK      $copy matches the canonical copy"; else echo "DRIFT   $copy differs from the canonical copy"; status=1; fi',
    'if [ "$(hash "$root/$copy")" = "$(cat "$root/$pin")" ]; then echo "OK      matches the pinned hash"; else echo "DRIFT   $copy differs from scripts/standalone-ui.sha256 (edited copy, or re-vendored without --pin)"; status=1; fi',
    'exit $status', ''].join('\n');
  // labPin: the pin carries a filename (hash + name) but the lab's check reads the bare hash; labGood: bare pin, check passes without help; labBad: the COPY drifts from canonical, which --pin must not paper over
  const w = world(['labPin', 'labGood'], { extra: {
    labPin: { 'scripts/check-ui-standard.sh': check, 'scripts/standalone-ui.sha256': `${sha(V1.sheet)}  standalone-ui.css\n` },
    labGood: { 'scripts/check-ui-standard.sh': check } } });
  const r = w.go('--yes');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const show = (n, f) => git(w.remotes[n], 'show', `${w.state().branch}:${f}`);
  for (const n of ['labPin', 'labGood']) {
    const copy = show(n, 'web/src/standalone-ui.css');
    assert.equal(show(n, 'scripts/standalone-ui.sha256').trim(), sha(copy), `${n}: the pin is the bare hash of the pushed copy`);
  }
  assert.equal(w.state().labs.labPin.repinned, true);
  assert.equal(w.state().labs.labGood.repinned, undefined);
  assert.match(w.callsOf('pr', 'create').map((c) => c.join(' ')).find((c) => /labPin/.test(c)) || '', /rewritten by the lab's own --pin/);
});

test('--pin is not used to hide a copy that differs from the canonical sheet', () => {
  const check = '#!/bin/bash\nif [ "${1:-}" = "--pin" ]; then echo pinned; exit 0; fi\necho "DRIFT   web/src/standalone-ui.css differs from the canonical copy"\necho "DRIFT   web/src/standalone-ui.css differs from scripts/standalone-ui.sha256 (edited copy, or re-vendored without --pin)"\nexit 1\n';
  const w = world(['labX'], { extra: { labX: { 'scripts/check-ui-standard.sh': check } } });
  const r = w.go('--yes');
  assert.equal(r.status, 1);
  assert.match(w.state().labs.labX.error, /check-ui-standard\.sh failed/);
  assert.equal(w.state().labs.labX.repinned, undefined);
  assert.equal(hasBranch(w, 'labX'), false);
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

test('pending CI is not merged, and --merge then exits 1 (a PR was left unmerged)', () => {
  const w = world(['labA'], { cfg: { checks: { labA: [{ name: 'ci', bucket: 'pending' }] } } });
  const r = w.go('--yes', '--merge', '--max-polls', '2');
  assert.equal(w.callsOf('pr', 'merge').length, 0);
  assert.equal(w.state().labs.labA.ci, 'pending');
  assert.equal(r.status, 1); // asked to merge, left unmerged: a script or a person must notice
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
  git(path.join(w.labsRoot, 'labB'), 'remote', 'set-url', 'origin', 'https://github.com/cmuir_pingcorp/labB.git'); // refused before anything is contacted
  const r = w.go('--yes');
  assert.equal(r.status, 1);
  assert.match(w.state().labs.labB.error, /belongs to cmuir_pingcorp/);
  assert.equal(hasBranch(w, 'labA'), true);
  const w2 = world(['labA']);
  git(w2.meta.meta, 'remote', 'set-url', 'origin', 'https://github.com/cmuir_pingcorp/meta.git');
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
  assert.equal(go('mC').status, 1); // pending is left unmerged and reported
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
  for (const bad of [['--lab'], ['--lab', '../x'], ['--lab', 'a b'], ['--lab', '-x'], ['--lab', '.hidden'], ['--branch', '-x'], ['--branch', 'a..b'], ['--run-id', 'x/y'], ['--run-id', 'a..b'], ['--since'],
    ['--shared-pr', 'https://github.com/other/AI-DEMO-Standalone/pull/1'], ['--shared-pr', 'https://github.com/curtismu7/other-repo/pull/1'], ['--shared-pr', '-x'], ['--yes', '--merge'], ['--yes', '--merge-meta']]) {
    const r = spawnSync('node', [SCRIPT, ...(bad[0] === '--since' ? [] : ['--since', 'main']), ...bad], { encoding: 'utf8' });
    assert.equal(r.status, 2, `${bad.join(' ')} -> ${r.status} ${r.stderr}`);
    assert.match(r.stderr, /usage:/);
  }
  assert.equal(spawnSync('node', [SCRIPT, '--since', '-x'], { encoding: 'utf8' }).status, 2); // a ref may not look like an option
});

// ---- second review round ---------------------------------------------------------------------------------------------

test('A the meta pin step is resumable: a crash after the meta commit (state never saved) is picked up and the existing PR is adopted', () => {
  const w = world(['labA']);
  assert.equal(w.go('--yes', '--merge').status, 0);
  const metaPr = w.state().meta.pr;
  const creates = w.callsOf('pr', 'create').length; // the lab PR and the meta PR
  // the process died after commit + push + PR but before saving: the lab is merged but not pinned, the meta PR is unknown
  w.editState((st) => { st.labs.labA.step = 'merged'; delete st.meta.pr; delete st.meta.commit; delete st.meta.step; st.meta.error = 'stale'; });
  const r = w.go('--yes', '--merge');
  assert.equal(r.status, 0, r.stdout + r.stderr); // before the fix: "nothing to commit", the pin PR is never completed
  const st = w.state();
  assert.equal(st.labs.labA.step, 'pinned');
  assert.equal(st.meta.pr, metaPr); // adopted, not a second PR
  assert.equal(st.meta.error, undefined); // a stale error does not outlive a good run
  assert.equal(w.callsOf('pr', 'create').length, creates);
});

test('A a crash after the meta commit but before the push and the PR: the rerun pushes and creates the PR', () => {
  const w = world(['labA']);
  assert.equal(w.go('--yes', '--merge').status, 0);
  const metaPr = w.state().meta.pr;
  w.dropPr(metaPr); // as if the PR had never been created
  w.editState((st) => { st.labs.labA.step = 'merged'; delete st.meta.pr; });
  const r = w.go('--yes', '--merge');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(w.state().meta.pr);
  assert.equal(w.state().labs.labA.step, 'pinned');
});

test('B a crash after `git commit` or after `gh pr create` does not wedge the lab: the commit is reused, the existing PR is adopted', () => {
  const w = world(['labA', 'labB']);
  assert.equal(w.go('--yes').status, 0);
  const prs = { labA: w.state().labs.labA.pr, labB: w.state().labs.labB.pr };
  const creates = w.callsOf('pr', 'create').length;
  w.editState((st) => { st.labs.labA.step = 'applied'; delete st.labs.labA.commit; delete st.labs.labA.pr; }); // died after the commit, before saving "committed"
  w.editState((st) => { st.labs.labB.step = 'pushed'; delete st.labs.labB.pr; }); // died after the PR was created, before saving it
  const r = w.go('--yes');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  for (const n of ['labA', 'labB']) { assert.equal(w.state().labs[n].step, 'pr', n); assert.equal(w.state().labs[n].pr, prs[n], n); assert.equal(w.state().labs[n].error, undefined, n); }
  assert.equal(w.callsOf('pr', 'create').length, creates); // no duplicate PRs
});

test('C repoSlug(): github.com URLs in every form parse; an ssh alias, another host, a file URL and a local path THROW (nothing is assumed)', () => {
  for (const [url, slug] of [['https://github.com/curtismu7/x.git', 'curtismu7/x'], ['git@github.com:curtismu7/x.git', 'curtismu7/x'], ['ssh://git@github.com:22/curtismu7/x.git', 'curtismu7/x'],
    ['https://user@github.com:443/curtismu7/x', 'curtismu7/x'], ['https://GitHub.com/CurtisMu7/x/', 'CurtisMu7/x']]) assert.equal(mod.repoSlug(url), slug, url);
  for (const url of ['git@work-alias:cmuir_pingcorp/x.git', 'https://gitlab.com/curtismu7/x.git', 'file:///srv/github.com/curtismu7/x.git', '/tmp/remotes/x.git', 'https://github.com.evil.example/curtismu7/x.git']) {
    assert.throws(() => mod.repoSlug(url), /cannot tell who owns/, url);
  }
});

test('C a lab with an ssh host alias, another host, or a push URL of another account is refused; an upper-case owner is accepted', () => {
  const w = world(['labAlias', 'labGitlab', 'labPush', 'labCase']);
  const set = (n, ...args) => git(path.join(w.labsRoot, n), ...args);
  set('labAlias', 'remote', 'set-url', 'origin', 'git@work-alias:cmuir_pingcorp/labAlias.git');
  set('labGitlab', 'remote', 'set-url', 'origin', 'https://gitlab.com/curtismu7/labGitlab.git');
  set('labPush', 'config', 'remote.origin.pushurl', 'git@github.com:cmuir_pingcorp/labPush.git'); // fetch is ours, push goes elsewhere
  set('labCase', 'remote', 'set-url', 'origin', 'https://github.com/CurtisMu7/labCase.git'); // same owner, other letter case: accepted (the fetch then fails offline)
  const r = w.go('--yes');
  assert.equal(r.status, 1);
  const st = w.state().labs;
  assert.match(st.labAlias.error, /cannot tell who owns/);
  assert.match(st.labGitlab.error, /cannot tell who owns/);
  assert.match(st.labPush.error, /belongs to cmuir_pingcorp/);
  assert.doesNotMatch(st.labCase.error || '', /belongs to|cannot tell/); // it got past the owner check
  for (const n of ['labAlias', 'labGitlab', 'labPush']) assert.equal(hasBranch(w, n), false);
});

test('C a local-path remote is refused unless the test-only PALETTE_ALLOW_LOCAL_REMOTES is set; a non-github meta repo stops the run', () => {
  const w = world(['labA']);
  const r = w.run(['--yes'], { env: { PALETTE_ALLOW_LOCAL_REMOTES: '' } });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /cannot tell who owns/);
  assert.equal(w.callsOf('pr', 'create').length, 0);
  git(w.meta.meta, 'remote', 'set-url', 'origin', 'https://gitlab.com/curtismu7/meta.git');
  const r2 = w.go('--yes');
  assert.equal(r2.status, 2);
  assert.match(r2.stderr, /cannot tell who owns/);
});

test('D a work dir that sits inside another checkout is never reset or cleaned: the enclosing repo and its untracked file survive', () => {
  const w = world(['labA']);
  const enclosing = repo(path.join(w.root, 'enclosing'), { 'tracked.txt': 'x\n' });
  fs.writeFileSync(path.join(enclosing, 'keep.txt'), 'untracked, must survive\n');
  const workDir = path.join(enclosing, 'wd');
  fs.mkdirSync(path.join(workDir, 'labA'), { recursive: true });
  fs.writeFileSync(path.join(workDir, 'labA', 'junk.txt'), 'a half-made directory\n');
  const r = w.go('--yes', '--work-dir', workDir);
  assert.equal(r.status, 1);
  assert.match(w.state(workDir).labs.labA.error, /refusing to touch it/);
  assert.equal(fs.readFileSync(path.join(enclosing, 'keep.txt'), 'utf8'), 'untracked, must survive\n');
  assert.ok(fs.existsSync(path.join(workDir, 'labA', 'junk.txt')));
  assert.equal(hasBranch(w, 'labA'), false);
});

test('D a --work-dir inside the meta repo or a lab checkout is refused; a worktree on the wrong branch is refused untouched', () => {
  const w = world(['labA']);
  for (const inside of [path.join(w.meta.meta, 'wd'), path.join(w.labsRoot, 'labA', 'wd')]) {
    const r = w.go('--yes', '--work-dir', inside);
    assert.equal(r.status, 2, inside);
    assert.match(r.stderr, /is inside/);
  }
  git(path.join(w.labsRoot, 'labA'), 'worktree', 'add', path.join(w.work, 'labA'), '-b', 'someone-elses-branch', 'origin/main');
  fs.writeFileSync(path.join(w.work, 'labA', 'precious.txt'), 'mine\n');
  const r2 = w.go('--yes');
  assert.equal(r2.status, 1);
  assert.match(w.state().labs.labA.error, /is on someone-elses-branch/);
  assert.ok(fs.existsSync(path.join(w.work, 'labA', 'precious.txt')));
});

test('D a worktree directory that was deleted is re-attached to its existing branch (prune, then attach), not an error', () => {
  const w = world(['labA'], { extra: { labA: { 'scripts/check-ui-standard.sh': '#!/bin/bash\n[ -n "$CHECK_OK" ] || exit 1\n' } } });
  assert.equal(w.go('--yes').status, 1); // check fails: the branch and the worktree exist, nothing pushed
  fs.rmSync(path.join(w.work, 'labA'), { recursive: true, force: true }); // the work dir is cleaned up under us
  const r = w.run(['--yes'], { env: { CHECK_OK: '1' } });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(w.state().labs.labA.step, 'pr');
});

test('E "nochange" labs are terminal: they do not take batch slots again, so a real lab beyond --batch is reached', () => {
  const w = world(['n1', 'n2', 'n3', 'zreal']);
  // n1..n3 were already re-vendored on their remote main, while the local checkouts are stale: the plan says "needs the change", the fresh worktree says "nothing"
  const adv = tmp('advance');
  for (const n of ['n1', 'n2', 'n3']) {
    execFileSync('git', ['clone', '-q', w.remotes[n], path.join(adv, n)]);
    const rv = spawnSync('node', [path.join(DIR, 'revendor-all.mjs'), '--root', adv, '--lab', n, '--shared', w.meta.shared, '--since', w.meta.base, '--apply'], { encoding: 'utf8' });
    assert.equal(rv.status, 0, rv.stdout + rv.stderr);
    git(path.join(adv, n), 'add', '--all'); git(path.join(adv, n), 'commit', '-qm', 'already re-vendored'); git(path.join(adv, n), 'push', '-q', 'origin', 'HEAD:main');
  }
  assert.equal(w.go('--yes', '--batch', '2').status, 0);
  assert.deepEqual(['n1', 'n2'].map((n) => w.state().labs[n].step), ['nochange', 'nochange']);
  assert.equal(w.go('--yes', '--batch', '2').status, 0); // before the fix n1 and n2 come first again and zreal is never reached
  assert.equal(w.state().labs.n3.step, 'nochange');
  assert.equal(w.state().labs.zreal.step, 'pr');
  assert.equal(hasBranch(w, 'zreal'), true);
});

test('F --merge and --merge-meta refuse to run without the required checks named; a skipped check does not satisfy an expected one; the checks seen are printed', () => {
  const w = world(['labA']);
  for (const flag of ['--merge', '--merge-meta']) {
    const r = w.run(['--yes', flag], { noExpect: true });
    assert.equal(r.status, 2, flag);
    assert.match(r.stderr, /need the required checks named/);
  }
  assert.equal(w.callsOf('pr', 'create').length, 0);
  w.setCfg({ checks: { labA: [{ name: 'ci', bucket: 'pass' }, { name: 'lint', bucket: 'skipping' }] } });
  const named = w.go('--yes', '--merge', '--expect-check', 'lint', '--max-polls', '3');
  assert.equal(named.status, 1);
  assert.equal(w.callsOf('pr', 'merge').length, 0); // lint was skipped, not passed
  assert.match(named.stdout, /checks seen for \S+\/labA\/pull\/1: ci=pass, lint=skipping/);
  const counted = w.go('--yes', '--merge', '--expect-checks', '2', '--max-polls', '3');
  assert.equal(counted.status, 1);
  assert.equal(w.callsOf('pr', 'merge').length, 0); // one pass + one skipped is not two passes
  w.setCfg({ checks: { labA: [{ name: 'ci', bucket: 'pass' }, { name: 'lint', bucket: 'pass' }] } });
  assert.equal(w.go('--yes', '--merge', '--expect-check', 'lint', '--expect-checks', '2').status, 0);
  assert.equal(w.callsOf('pr', 'merge').length, 1);
});

test('nit: `gh api user` decides who is logged in (the status text is only a fallback)', () => {
  const w = world(['labA'], { cfg: { accounts: [['curtismu7', true]], login: 'cmuir_pingcorp' } }); // the status text says curtismu7, the API says otherwise
  const r = w.go('--yes');
  assert.equal(r.status, 2);
  assert.match(r.stderr, /active account is cmuir_pingcorp/);
  w.setCfg({ accounts: [['curtismu7', true]], apiFails: true }); // the API call fails: fall back to the status text
  assert.equal(w.go('--yes').status, 0);
});

test('nit: --shared-pr must name this owner\'s AI-DEMO-Standalone PR; --since must be an ancestor of origin/main', () => {
  const w = world(['labA']);
  const side = git(w.meta.meta, 'commit-tree', '-p', 'HEAD', '-m', 'not on main', 'HEAD^{tree}').trim(); // a commit that origin/main does not contain
  const r = w.go('--yes', '--since', side);
  assert.equal(r.status, 2, r.stdout + r.stderr);
  assert.match(r.stderr, /is not an ancestor of origin\/main/);
  assert.equal(w.callsOf('pr', 'create').length, 0);
});

test('nit: an explicit --branch that differs from the series branch in the state is refused', () => {
  const w = world(['labA', 'labB']);
  assert.equal(w.go('--yes', '--branch', 'series-one', '--batch', '1').status, 0);
  const r = w.go('--yes', '--branch', 'series-two', '--batch', '1');
  assert.equal(r.status, 2);
  assert.match(r.stderr, /differs from the branch of this rollout \(series-one\)/);
  assert.equal(w.state().labs.labA.branch, 'series-one');
});

test('nit: a revendor-all failure while planning exits 2, as documented', () => {
  const w = world(['labA']);
  const r = w.go('--shared', '/nonexistent/shared');
  assert.equal(r.status, 2);
  assert.match(r.stderr, /revendor-all failed|cannot compare shared/);
});
