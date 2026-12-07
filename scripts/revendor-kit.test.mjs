// node --test scripts/revendor-kit.test.mjs
//
// Everything is local: tiny real git repos in $TMPDIR stand in for the meta repo and the labs;
// nothing here pushes, opens or merges anything. The stub `gh` (lib/gh-stub.cjs) records the
// calls the tool makes and returns canned JSON when --prs is exercised.
import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { tmp, repo, git, write, sha } from './lib/git-fixtures.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SCRIPT = path.join(process.env.PALETTE_SCRIPTS_DIR || HERE, 'revendor-kit.mjs');
const STUB = path.join(HERE, 'lib', 'gh-stub.cjs');

// ---------------------------------------------------------------------------
// Fixtures: a meta repo whose shared/agent-run kit is at v2 (Base.jsx v2,
// helper.js removed, added.js new), and a folder of lab worktrees.
// ---------------------------------------------------------------------------
let meta; // { meta, shared, base } — base = v1 commit on main
let labsRoot; // folder of lab checkouts
const v1 = {
  'Base.jsx': 'export const Base = () => null; // v1\n',
  'helper.js': 'export const helper = 1;\n',
  'Drop.jsx': 'export const Drop = () => null;\n', // will be REMOVED in v2
};
const v2 = {
  'Base.jsx': 'export const Base = () => null; // v2\n',
  'helper.js': 'export const helper = 2;\n',
  'Added.jsx': 'export const Added = () => null;\n', // NEW in v2
};
const pinFor = (name, files, mapper = (f) => `web/src/${name}/${f}`) => {
  const lines = Object.entries(files).map(([f, text]) => `${sha(text)}  ${mapper(f)}`);
  return `# vendored from shared/${name}; do not edit\n${lines.join('\n')}\n`;
};
const labTree = (name, files, extra = {}) => ({
  'README.md': `# ${name}\n`,
  ...Object.fromEntries(Object.entries(files).map(([f, text]) => [`web/src/${name}/${f}`, text])),
  [`web/src/${name}/${name}.sha256`]: pinFor(name, files),
  ...extra,
});

before(() => {
  const root = tmp('revendor-kit');
  // meta repo: v1 -> v2 of the kit
  meta = (() => {
    const dir = path.join(root, 'meta');
    repo(dir, {
      'shared/agent-run/Base.jsx': v1['Base.jsx'],
      'shared/agent-run/helper.js': v1['helper.js'],
      'shared/agent-run/Drop.jsx': v1['Drop.jsx'],
      'shared/agent-run/agent-run.sha256': pinFor('agent-run', v1, (f) => f),
    });
    const base = git(dir, 'rev-parse', 'HEAD').trim();
    write(dir, {
      'shared/agent-run/Base.jsx': v2['Base.jsx'],
      'shared/agent-run/helper.js': v2['helper.js'],
      'shared/agent-run/Added.jsx': v2['Added.jsx'],
      'shared/agent-run/agent-run.sha256': pinFor('agent-run', v2, (f) => f),
    });
    git(dir, 'rm', '-q', 'shared/agent-run/Drop.jsx');
    git(dir, 'add', '--', 'shared/agent-run/Base.jsx', 'shared/agent-run/helper.js', 'shared/agent-run/Added.jsx', 'shared/agent-run/agent-run.sha256');
    git(dir, 'commit', '-qm', 'kit v2');
    // pretend origin/main is the v2 commit
    git(dir, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
    return { dir, shared: path.join(dir, 'shared'), base };
  })();

  labsRoot = path.join(root, 'labs');
  fs.mkdirSync(labsRoot, { recursive: true });
  repo(path.join(labsRoot, 'behind-LAB'), labTree('agent-run', v1));
  repo(path.join(labsRoot, 'current-LAB'), labTree('agent-run', v2));
  repo(path.join(labsRoot, 'diverged-LAB'), labTree('agent-run', { ...v1, 'Base.jsx': 'export const Base = () => "EDITED";\n' }));
  repo(path.join(labsRoot, 'other-LAB'), { 'README.md': 'no kit here\n' });
  fs.mkdirSync(path.join(labsRoot, 'empty-LAB')); // not checked out
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const run = (args, opts = {}) => {
  const r = spawnSync('node', [SCRIPT, '--kit', 'agent-run', '--at', 'origin/main', '--root', labsRoot, '--meta', meta.dir, '--json', ...args], { encoding: 'utf8', maxBuffer: 1 << 26, ...opts });
  const out = r.stdout && r.stdout.trim() ? (() => { try { return JSON.parse(r.stdout); } catch { return null; } })() : null;
  return { status: r.status, stdout: r.stdout, stderr: r.stderr, out };
};
const readLab = (lab, rel) => fs.readFileSync(path.join(labsRoot, lab, rel), 'utf8');
const labStatus = (lab) => git(path.join(labsRoot, lab), 'status', '--porcelain', '--untracked-files=all').trim();
const resultOf = (out, lab) => out.results.find((r) => r.lab === lab);

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

test('usage: --kit, --at, --root are required', () => {
  for (const bad of [[], ['--kit', 'agent-run'], ['--at', 'origin/main'], ['--kit', 'agent-run', '--at', 'origin/main']]) {
    const r = spawnSync('node', [SCRIPT, ...bad], { encoding: 'utf8' });
    assert.equal(r.status, 2, bad.join(' '));
    assert.match(r.stderr, /usage:/i);
  }
});

test('usage: rejects a kit that does not exist under shared/', () => {
  const r = spawnSync('node', [SCRIPT, '--kit', 'no-such-kit', '--at', 'origin/main', '--root', labsRoot, '--meta', meta.dir], { encoding: 'utf8' });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /no-such-kit/);
});

test('usage: --at must be on origin/main', () => {
  // a ref that does not resolve in the meta repo at all
  const r = spawnSync('node', [SCRIPT, '--kit', 'agent-run', '--at', 'refs/heads/does-not-exist', '--root', labsRoot, '--meta', meta.dir], { encoding: 'utf8' });
  assert.equal(r.status, 2, r.stdout + r.stderr);
  assert.match(r.stderr, /ancestor of origin\/main/);
});

test('DRY RUN writes nothing and reports per lab: behind=UPDATE, current=CURRENT, diverged=DIVERGED, empty=skipped', () => {
  // snapshot every lab's status before
  const before = Object.fromEntries(fs.readdirSync(labsRoot).map((n) => [n, fs.existsSync(path.join(labsRoot, n, '.git')) ? labStatus(n) : null]));
  const r = run([]);
  assert.equal(r.status, 0, r.stderr);
  // behind-LAB has v1 Base/helper/Drop; v2 changes Base and helper, adds Added, drops Drop
  const behind = resultOf(r.out, 'behind-LAB');
  assert.equal(behind.status, 'UPDATE');
  const updatedFiles = behind.updates.map((u) => u.file).sort();
  assert.ok(updatedFiles.includes('web/src/agent-run/Base.jsx'));
  assert.ok(updatedFiles.includes('web/src/agent-run/helper.js'));
  assert.ok(behind.adds.includes('web/src/agent-run/Added.jsx'));
  assert.ok(behind.removes.includes('web/src/agent-run/Drop.jsx'));
  assert.ok(behind.pinRewrites.includes('web/src/agent-run/agent-run.sha256'));
  // current-LAB is already at v2
  assert.equal(resultOf(r.out, 'current-LAB').status, 'CURRENT');
  // diverged-LAB has an edited Base.jsx
  const div = resultOf(r.out, 'diverged-LAB');
  assert.equal(div.status, 'DIVERGED');
  assert.deepEqual(div.divergedFiles, ['web/src/agent-run/Base.jsx']);
  // empty-LAB is not checked out
  assert.match(resultOf(r.out, 'empty-LAB').status, /skipped/);
  // other-LAB does not vendor the kit
  assert.equal(resultOf(r.out, 'other-LAB').status, 'NO-KIT');
  // nothing was written
  for (const [n, status] of Object.entries(before)) {
    if (status === null) continue;
    assert.equal(labStatus(n), status, `lab ${n} was modified by a dry run`);
  }
  // source commit is named
  assert.equal(r.out.at, 'origin/main');
  assert.match(r.out.sha, /^[0-9a-f]{40}$/);
});

test('APPLY updates a behind lab byte-for-byte, drops Drop.jsx, adds Added.jsx, rewrites the pin', () => {
  const r = run(['--lab', 'behind-LAB', '--apply']);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(readLab('behind-LAB', 'web/src/agent-run/Base.jsx'), v2['Base.jsx']);
  assert.equal(readLab('behind-LAB', 'web/src/agent-run/helper.js'), v2['helper.js']);
  assert.equal(readLab('behind-LAB', 'web/src/agent-run/Added.jsx'), v2['Added.jsx']);
  assert.equal(fs.existsSync(path.join(labsRoot, 'behind-LAB', 'web/src/agent-run/Drop.jsx')), false);
  const pin = readLab('behind-LAB', 'web/src/agent-run/agent-run.sha256');
  assert.match(pin, new RegExp(sha(v2['Base.jsx'])));
  assert.match(pin, new RegExp(sha(v2['helper.js'])));
  assert.match(pin, new RegExp(sha(v2['Added.jsx'])));
  assert.ok(!pin.includes(sha(v1['Drop.jsx'])), 'old Drop.jsx pin dropped');
  assert.match(pin, /^# vendored from shared\/agent-run/m, 'comment preserved');
  // a CURRENT lab is left alone
  assert.equal(readLab('current-LAB', 'web/src/agent-run/Base.jsx'), v2['Base.jsx']);
  // a DIVERGED lab is not modified
  assert.equal(readLab('diverged-LAB', 'web/src/agent-run/Base.jsx'), 'export const Base = () => "EDITED";\n');
});

test('a lab with a stale reference in a non-code file is BLOCKED, nothing written for it', () => {
  const one = (extra) => {
    const lab = `blocked-${Object.keys(extra)[0].replace(/[^a-z]/g, '')}-LAB`;
    repo(path.join(labsRoot, lab), labTree('agent-run', v1, extra));
    return lab;
  };
  const stale = sha(v1['Base.jsx']);
  for (const [file, contents] of [
    ['ci/pins.yaml', `agent_run: ${stale}\n`],
    ['Dockerfile', `RUN echo ${stale}\n`],
    ['docs/pin.md', `old pin ${stale}\n`],
  ]) {
    const lab = one({ [file]: contents });
    const r = run(['--lab', lab, '--apply']);
    assert.equal(r.status, 1, file);
    const res = resultOf(r.out, lab);
    assert.equal(res.status, 'BLOCKED');
    assert.match(res.blocked.join('\n'), new RegExp(file.replace('.', '\\.')));
    assert.equal(readLab(lab, 'web/src/agent-run/Base.jsx'), v1['Base.jsx'], 'stale copy untouched');
  }
});

test('an uncommitted lab is skipped; not checked-out is skipped', () => {
  repo(path.join(labsRoot, 'dirty-LAB'), labTree('agent-run', v1));
  fs.appendFileSync(path.join(labsRoot, 'dirty-LAB', 'README.md'), 'edit\n');
  const r = run(['--lab', 'dirty-LAB']);
  assert.match(resultOf(r.out, 'dirty-LAB').status, /uncommitted/);
});

test('a lab that carries the kit twice (web + server) is updated in both places, pins rewritten per copy', () => {
  repo(path.join(labsRoot, 'twice-LAB'), labTree('agent-run', v1, {
    ...Object.fromEntries(Object.entries(v1).map(([f, text]) => [`server/src/agent-run/${f}`, text])),
    'server/src/agent-run/agent-run.sha256': pinFor('agent-run', v1, (f) => `server/src/agent-run/${f}`),
  }));
  const r = run(['--lab', 'twice-LAB', '--apply']);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(readLab('twice-LAB', 'web/src/agent-run/Base.jsx'), v2['Base.jsx']);
  assert.equal(readLab('twice-LAB', 'server/src/agent-run/Base.jsx'), v2['Base.jsx']);
  assert.equal(readLab('twice-LAB', 'server/src/agent-run/Added.jsx'), v2['Added.jsx']);
  assert.equal(fs.existsSync(path.join(labsRoot, 'twice-LAB', 'server/src/agent-run/Drop.jsx')), false);
  // commit so the idempotency test below starts from a clean tree
  git(path.join(labsRoot, 'twice-LAB'), 'add', '--all');
  git(path.join(labsRoot, 'twice-LAB'), 'commit', '-qm', 'revendor');
});

test('--prs: a lab with an open PR touching the kit folder is BLOCKED', () => {
  repo(path.join(labsRoot, 'withpr-LAB'), labTree('agent-run', v1));
  // The PR-gate reads the lab's origin remote: give it one.
  git(path.join(labsRoot, 'withpr-LAB'), 'remote', 'add', 'origin', 'https://github.com/curtismu7/withpr-LAB.git');
  // Fake gh: returns one open PR touching the kit for the withpr lab, none for others.
  const fake = path.join(tmp('revendor-kit-gh'), 'gh');
  fs.writeFileSync(fake, `#!/usr/bin/env node
const repo = process.argv[process.argv.indexOf('--repo') + 1];
if (repo && repo.endsWith('/withpr-LAB')) {
  console.log(JSON.stringify([{ number: 7, title: 'touches the kit', files: [{ path: 'web/src/agent-run/Base.jsx' }] }]));
} else {
  console.log('[]');
}
`, { mode: 0o755 });
  const r = spawnSync('node', [SCRIPT, '--kit', 'agent-run', '--at', 'origin/main', '--root', labsRoot, '--meta', meta.dir, '--json', '--lab', 'withpr-LAB', '--prs', '--gh', fake], { encoding: 'utf8' });
  assert.equal(r.status, 1, r.stderr);
  const out = JSON.parse(r.stdout);
  const res = out.results.find((x) => x.lab === 'withpr-LAB');
  assert.equal(res.status, 'BLOCKED');
  assert.match(res.blocked.join('\n'), /open PR/i);
});

test('idempotent: a second APPLY changes nothing', () => {
  const lab = 'twice-LAB';
  const r = run(['--lab', lab, '--apply']);
  assert.equal(r.status, 0);
  assert.equal(resultOf(r.out, lab).status, 'CURRENT');
});

test('a new copy that imports a file the lab lacks is BLOCKED', () => {
  // build a kit whose v2 Base.jsx imports ./missing.js, which is not in the lab
  const dir = path.join(tmp('revendor-kit-imports'), 'meta');
  repo(dir, { 'shared/kit/Base.jsx': 'export default 1;\n', 'shared/kit/kit.sha256': '' });
  const before = git(dir, 'rev-parse', 'HEAD').trim();
  write(dir, {
    'shared/kit/Base.jsx': 'import { x } from "./missing.js";\nexport default x;\n',
    'shared/kit/kit.sha256': pinFor('kit', { 'Base.jsx': 'import { x } from "./missing.js";\nexport default x;\n' }, (f) => f),
  });
  git(dir, 'add', '--', 'shared/kit/Base.jsx', 'shared/kit/kit.sha256');
  git(dir, 'commit', '-qm', 'v2');
  git(dir, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
  const labs = path.join(tmp('revendor-kit-imports-labs'), 'labs');
  repo(path.join(labs, 'labA'), {
    'web/src/kit/Base.jsx': 'export default 1;\n',
    'web/src/kit/kit.sha256': pinFor('kit', { 'Base.jsx': 'export default 1;\n' }),
  });
  const r = spawnSync('node', [SCRIPT, '--kit', 'kit', '--at', 'origin/main', '--root', labs, '--meta', dir, '--json', '--apply'], { encoding: 'utf8' });
  assert.equal(r.status, 1, r.stderr);
  const out = JSON.parse(r.stdout);
  assert.equal(out.results.find((x) => x.lab === 'labA').status, 'BLOCKED');
  assert.match(out.results.find((x) => x.lab === 'labA').blocked.join('\n'), /missing\.js/);
  assert.equal(fs.readFileSync(path.join(labs, 'labA', 'web/src/kit/Base.jsx'), 'utf8'), 'export default 1;\n');
});

test('a lab at v2 with a current pin is CURRENT (covers the pin file listing paths as just basenames)', () => {
  // current-LAB was created with v2 contents and a v2 pin: it must classify CURRENT and not be written
  const r = run(['--lab', 'current-LAB', '--apply']);
  assert.equal(r.status, 0);
  assert.equal(resultOf(r.out, 'current-LAB').status, 'CURRENT');
});

test('exit 1 when at least one lab is BLOCKED; others still update', () => {
  // A lab that would update but carries a stale hash in a yaml is BLOCKED; another clean behind lab updates.
  repo(path.join(labsRoot, 'blocked-mixed-LAB'), labTree('agent-run', v1, {
    'ci/pins.yaml': `agent_run: ${sha(v1['Base.jsx'])}\n`,
  }));
  repo(path.join(labsRoot, 'clean-behind-LAB'), labTree('agent-run', v1));
  const r = run(['--lab', 'blocked-mixed-LAB', '--lab', 'clean-behind-LAB', '--apply']);
  assert.equal(r.status, 1, r.stderr);
  assert.equal(resultOf(r.out, 'blocked-mixed-LAB').status, 'BLOCKED');
  assert.equal(resultOf(r.out, 'clean-behind-LAB').status, 'UPDATE');
  assert.equal(readLab('clean-behind-LAB', 'web/src/agent-run/Base.jsx'), v2['Base.jsx']);
  assert.equal(readLab('blocked-mixed-LAB', 'web/src/agent-run/Base.jsx'), v1['Base.jsx']);
});
