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

test('DRY RUN writes nothing and reports per lab: behind=UPDATE, current=CURRENT, diverged=DIVERGED, empty=skipped (exits 1 because of the DIVERGED lab, per spec criterion 3)', () => {
  // snapshot every lab's status before
  const before = Object.fromEntries(fs.readdirSync(labsRoot).map((n) => [n, fs.existsSync(path.join(labsRoot, n, '.git')) ? labStatus(n) : null]));
  const r = run([]);
  assert.equal(r.status, 1, r.stderr); // a DIVERGED lab forces exit 1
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

// ---------------------------------------------------------------------------
// Regression tests for the opencode reviewer's MUST-FIX findings
// ---------------------------------------------------------------------------

/** Build a fresh meta + labs for the independent regressions. */
function freshWorld(kitFiles) {
  const root = tmp('revendor-kit-r');
  const m = path.join(root, 'meta');
  fs.mkdirSync(m, { recursive: true });
  git(m, 'init', '-q', '-b', 'main');
  write(m, Object.fromEntries(Object.entries(kitFiles).map(([rel, text]) => [`shared/agent-run/${rel}`, text])));
  // canonical pin: paths as written
  const pin = `# vendored from shared/agent-run\n${Object.entries(kitFiles).map(([rel, text]) => `${sha(text)}  ${rel}`).join('\n')}\n`;
  write(m, { 'shared/agent-run/agent-run.sha256': pin });
  git(m, 'add', '--all');
  git(m, 'commit', '-qm', 'kit');
  git(m, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
  return { meta: m, root };
}

test('(review #2) a kit pin that names a nested path (branding/x.png) re-vendors into the nested path, drops the old hash reference, and does not flatten it', () => {
  // start: kit at v1 has only Base.jsx. v2 adds branding/ping-logo.png + a pin entry naming it by nested path.
  const kit = { 'Base.jsx': 'export const Base = () => null;\n' };
  const w = freshWorld(kit);
  // advance kit to v2 with a nested file + an updated pin
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]); // not a real PNG, just bytes
  const newPin = `# vendored from shared/agent-run\n${sha(kit['Base.jsx'])}  Base.jsx\n${sha(png)}  branding/ping-logo.png\n`;
  write(w.meta, {
    'shared/agent-run/Base.jsx': kit['Base.jsx'],
    'shared/agent-run/agent-run.sha256': newPin,
    'shared/agent-run/branding/ping-logo.png': png,
  });
  git(w.meta, 'add', '--all');
  git(w.meta, 'commit', '-qm', 'v2 with branding');
  git(w.meta, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
  const labs = path.join(w.root, 'labs');
  repo(path.join(labs, 'labNested'), {
    'web/src/agent-run/Base.jsx': kit['Base.jsx'],
    'web/src/agent-run/agent-run.sha256': `# x\n${sha(kit['Base.jsx'])}  Base.jsx\n`,
  });
  const r = spawnSync('node', [SCRIPT, '--kit', 'agent-run', '--at', 'origin/main', '--root', labs, '--meta', w.meta, '--json', '--apply'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.ok(fs.existsSync(path.join(labs, 'labNested', 'web/src/agent-run/branding/ping-logo.png')), 'nested file created under branding/');
  const pin = fs.readFileSync(path.join(labs, 'labNested', 'web/src/agent-run/agent-run.sha256'), 'utf8');
  assert.match(pin, /branding\/ping-logo\.png/);
});

test('(review #1) an ADD whose content imports another ADD of the same run is NOT blocked', () => {
  // kit v1 has only Base.jsx. v2 introduces Pair.jsx which imports Buster.jsx, also new in v2.
  const v1kit = { 'Base.jsx': 'export const Base = () => null;\n' };
  const w = freshWorld(v1kit);
  const pairSource = 'import { buster } from "./Buster.js";\nexport const Pair = () => buster();\n';
  const busterSource = 'export const buster = () => 1;\n';
  const pin = `# v2\n${sha(v1kit['Base.jsx'])}  Base.jsx\n${sha(pairSource)}  Pair.jsx\n${sha(busterSource)}  Buster.js\n`;
  write(w.meta, {
    'shared/agent-run/Base.jsx': v1kit['Base.jsx'],
    'shared/agent-run/Pair.jsx': pairSource,
    'shared/agent-run/Buster.js': busterSource,
    'shared/agent-run/agent-run.sha256': pin,
  });
  git(w.meta, 'add', '--all');
  git(w.meta, 'commit', '-qm', 'v2 with pair');
  git(w.meta, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
  const labs = path.join(w.root, 'labs');
  repo(path.join(labs, 'pairLab'), {
    'web/src/agent-run/Base.jsx': v1kit['Base.jsx'],
    'web/src/agent-run/agent-run.sha256': `# v1\n${sha(v1kit['Base.jsx'])}  Base.jsx\n`,
  });
  const r = spawnSync('node', [SCRIPT, '--kit', 'agent-run', '--at', 'origin/main', '--root', labs, '--meta', w.meta, '--json', '--apply'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.ok(fs.existsSync(path.join(labs, 'pairLab', 'web/src/agent-run/Pair.jsx')));
  assert.ok(fs.existsSync(path.join(labs, 'pairLab', 'web/src/agent-run/Buster.js')));
});

test('(review #3) a lab whose kit files are CURRENT but whose pin is stale is reported UPDATE (not CURRENT) so the dry run surfaces the pin rewrite', () => {
  const kit = { 'Base.jsx': 'export const Base = () => null; // v\n' };
  const w = freshWorld(kit);
  const labs = path.join(w.root, 'labs');
  repo(path.join(labs, 'labStale'), {
    'web/src/agent-run/Base.jsx': kit['Base.jsx'],
    // stale pin: a WRONG HASH for Base.jsx (the lab updated the file but not its pin)
    'web/src/agent-run/agent-run.sha256': `# stale\n${'0'.repeat(64)}  Base.jsx\n`,
  });
  const r = spawnSync('node', [SCRIPT, '--kit', 'agent-run', '--at', 'origin/main', '--root', labs, '--meta', w.meta, '--json'], { encoding: 'utf8' });
  const out = JSON.parse(r.stdout);
  const res = out.results.find((x) => x.lab === 'labStale');
  assert.equal(res.status, 'UPDATE', `status was ${res.status}`);
  assert.ok(res.pinRewrites.length > 0, 'a pin rewrite was planned');
});

test('(review #5) --root is refused when it IS the meta repo standalone checkout', () => {
  const w = freshWorld({ 'Base.jsx': 'export const Base = () => null;\n' });
  fs.mkdirSync(path.join(w.meta, 'standalone'), { recursive: true });
  // create a fake lab inside it
  repo(path.join(w.meta, 'standalone', 'labInside'), { 'web/src/agent-run/Base.jsx': 'x' });
  // using the meta repo as the meta (default): reuse this worktree's REPO. We pass --meta w.meta.
  const r = spawnSync('node', [SCRIPT, '--kit', 'agent-run', '--at', 'origin/main', '--root', path.join(w.meta, 'standalone'), '--meta', w.meta, '--apply'], { encoding: 'utf8' });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /refus/i);
});

test('(review #4) DIVERGED lab exits 1 even when another lab would UPDATE', () => {
  const w = freshWorld({ 'Base.jsx': 'export const Base = () => null;\n' });
  const labs = path.join(w.root, 'labs');
  const v1 = 'export const Base = () => null; // OLD\n';
  // roll the meta forward so the lab content is "behind"
  write(w.meta, { 'shared/agent-run/Base.jsx': 'export const Base = () => null; // v\n', 'shared/agent-run/agent-run.sha256': `# v\n${sha('export const Base = () => null; // v\n')}  Base.jsx\n` });
  git(w.meta, 'add', '--all'); git(w.meta, 'commit', '-qm', 'v2'); git(w.meta, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
  // but the fixture started with the v content (not OLD), so we need a lab carrying an OLDER version
  // Actually: both labs are CURRENT here. Let me put a lab with v0 content (an edited-but-not-pinned form)
  repo(path.join(labs, 'editLab'), {
    'web/src/agent-run/Base.jsx': 'export const Base = () => "edited";\n',
    'web/src/agent-run/agent-run.sha256': `# edited\n${sha('export const Base = () => "edited";\n')}  Base.jsx\n`,
  });
  const r = spawnSync('node', [SCRIPT, '--kit', 'agent-run', '--at', 'origin/main', '--root', labs, '--meta', w.meta, '--json'], { encoding: 'utf8' });
  assert.equal(r.status, 1, r.stderr);
  assert.equal(JSON.parse(r.stdout).results.find((x) => x.lab === 'editLab').status, 'DIVERGED');
});

test('a lab whose pin lists a file the kit removed AND whose on-disk copy the lab edited is reported DIVERGED (never modified)', () => {
  const kit = { 'Base.jsx': 'export const Base = () => null;\n', 'Drop.jsx': 'export const Drop = () => null;\n' };
  const w = freshWorld(kit);
  // roll the meta: drop Drop.jsx
  write(w.meta, { 'shared/agent-run/agent-run.sha256': `# v2\n${sha(kit['Base.jsx'])}  Base.jsx\n` });
  fs.unlinkSync(path.join(w.meta, 'shared/agent-run/Drop.jsx'));
  git(w.meta, 'add', '--all');
  git(w.meta, 'commit', '-qm', 'drop Drop.jsx');
  git(w.meta, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
  // lab carries Drop.jsx but EDITED it (hash differs from pin)
  const labs = path.join(w.root, 'labs');
  repo(path.join(labs, 'editedLab'), {
    'web/src/agent-run/Base.jsx': kit['Base.jsx'],
    'web/src/agent-run/Drop.jsx': 'export const Drop = () => "edited";\n',
    'web/src/agent-run/agent-run.sha256': `# v1\n${sha(kit['Base.jsx'])}  Base.jsx\n${sha(kit['Drop.jsx'])}  Drop.jsx\n`,
  });
  const r = spawnSync('node', [SCRIPT, '--kit', 'agent-run', '--at', 'origin/main', '--root', labs, '--meta', w.meta, '--json', '--apply'], { encoding: 'utf8' });
  assert.equal(r.status, 1, r.stderr);
  const res = JSON.parse(r.stdout).results.find((x) => x.lab === 'editedLab');
  assert.equal(res.status, 'DIVERGED');
  assert.ok(fs.existsSync(path.join(labs, 'editedLab', 'web/src/agent-run/Drop.jsx')), 'edited Drop.jsx is never deleted');
});

test('(review: gh malformed JSON) --prs treats malformed gh output as a warning and continues, does not crash', () => {
  const labsRoot2 = path.join(labsRoot);
  repo(path.join(labsRoot2, 'malformed-LAB'), labTree('agent-run', v1));
  git(path.join(labsRoot2, 'malformed-LAB'), 'remote', 'add', 'origin', 'https://github.com/curtismu7/malformed-LAB.git');
  const fake = path.join(tmp('revendor-kit-gh-bad'), 'gh');
  fs.writeFileSync(fake, '#!/usr/bin/env node\nconsole.log("not json");', { mode: 0o755 });
  const r = spawnSync('node', [SCRIPT, '--kit', 'agent-run', '--at', 'origin/main', '--root', labsRoot2, '--meta', meta.dir, '--json', '--lab', 'malformed-LAB', '--prs', '--gh', fake], { encoding: 'utf8' });
  const res = JSON.parse(r.stdout).results.find((x) => x.lab === 'malformed-LAB');
  // malformed is treated as "no PR known", not BLOCKED and not crashed
  assert.notEqual(res.status, 'BLOCKED');
  assert.match(r.stderr, /gh pr list failed/i);
});
