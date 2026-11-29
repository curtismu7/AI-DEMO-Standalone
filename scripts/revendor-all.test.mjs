// node --test scripts/revendor-all.test.mjs
import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { tmp, repo, git, write, sha, metaRepo, labFiles, V1, V2 } from './lib/git-fixtures.mjs';

const SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'revendor-all.mjs');
let meta; let labs;

before(() => {
  const root = tmp('revendor');
  meta = metaRepo(path.join(root, 'meta'));
  labs = path.join(root, 'labs');
  repo(path.join(labs, 'labA'), labFiles('labA'));
  repo(path.join(labs, 'labCurrent'), { ...labFiles('labCurrent'), 'web/src/standalone-ui.css': V2.sheet });
  repo(path.join(labs, 'labDiverged'), { ...labFiles('labDiverged'), 'web/src/standalone-ui.css': 'body{background:hotpink}\n' });
  repo(path.join(labs, 'labDirty'), labFiles('labDirty'));
  fs.appendFileSync(path.join(labs, 'labDirty', 'README.md'), 'local edit\n');
  fs.mkdirSync(path.join(labs, 'labEmpty')); // a submodule that is not checked out
  repo(path.join(labs, 'labWeird'), { ...labFiles('labWeird'), 'web/src/standalone-ui.sha256': `standalone-ui.css => ${sha(V1.sheet)}\n` });
  repo(path.join(labs, 'labNoMenu'), { 'README.md': 'x\n', 'web/src/standalone-ui.css': V1.sheet, 'scripts/standalone-ui.sha256': `${sha(V1.sheet)}\n` });
});

const run = (...extra) => {
  const r = spawnSync('node', [SCRIPT, '--root', labs, '--shared', meta.shared, '--since', meta.base, '--json', ...extra], { encoding: 'utf8' });
  return { code: r.status, out: r.stdout ? JSON.parse(r.stdout) : null, err: r.stderr };
};
const read = (lab, rel) => fs.readFileSync(path.join(labs, lab, rel), 'utf8');
const by = (out, lab) => out.results.find((r) => r.lab === lab);
const clean = (lab) => assert.equal(git(path.join(labs, lab), 'status', '--porcelain', '--untracked-files=no').trim(), '');

test('dry run writes nothing but reports what it would do', () => {
  const { out } = run('--lab', 'labA');
  assert.deepEqual(out.changedShared.sort(), ['shared/standalone-ui.css', 'shared/top-menu/top-menu.css']);
  assert.deepEqual(by(out, 'labA').updates.map((u) => u.file).sort(), ['web/src/standalone-ui.css', 'web/src/top-menu/top-menu.css']);
  assert.equal(out.apply, false);
  clean('labA');
  assert.equal(read('labA', 'web/src/standalone-ui.css'), V1.sheet);
});

test('skips a lab that is not checked out and a lab with uncommitted changes', () => {
  const { out } = run();
  assert.match(by(out, 'labEmpty').status, /not checked out/);
  assert.match(by(out, 'labDirty').status, /uncommitted/);
  assert.equal(read('labDirty', 'web/src/standalone-ui.css'), V1.sheet);
});

test('a stale-but-unmodified copy is updated, a locally edited one is reported and left alone', () => {
  const { out } = run();
  assert.equal(by(out, 'labCurrent').updates.length, 1); // menu css is still V1, sheet already current
  assert.equal(by(out, 'labCurrent').inSync, 1);
  assert.deepEqual(by(out, 'labDiverged').diverged, ['web/src/standalone-ui.css']);
  assert.equal(by(out, 'labDiverged').updates.length, 1); // its menu css is still updated
});

test('an unrecognised pin format is BLOCKED: neither the copy nor any pin of that file changes; exit 1', () => {
  const r = run('--lab', 'labWeird', '--apply');
  assert.equal(r.code, 1);
  assert.match(by(r.out, 'labWeird').blocked[0], /standalone-ui\.sha256: unrecognised pin format/);
  assert.equal(read('labWeird', 'web/src/standalone-ui.css'), V1.sheet);
  assert.equal(read('labWeird', 'scripts/standalone-ui.sha256'), `${sha(V1.sheet)}\n`);
  assert.equal(by(r.out, 'labWeird').updates.some((u) => u.file.endsWith('top-menu.css')), true); // other files still proceed
});

test('apply updates the copies and every pin format: bare hash, "hash  path", comments kept, test constants', () => {
  const r = run('--lab', 'labA', '--apply');
  assert.equal(r.code, 0);
  assert.equal(read('labA', 'web/src/standalone-ui.css'), V2.sheet);
  assert.equal(read('labA', 'web/src/top-menu/top-menu.css'), V2.menu);
  assert.equal(read('labA', 'scripts/standalone-ui.sha256'), `${sha(V2.sheet)}\n`);
  assert.equal(read('labA', 'web/src/top-menu/top-menu.css.sha256'), `${sha(V2.menu)}  top-menu.css\n`);
  const lines = read('labA', 'web/src/top-menu/top-menu.sha256').split('\n');
  assert.equal(lines[0], `# vendored from shared/top-menu; old ${sha(V1.menu)}`); // comment untouched
  assert.equal(lines[1], `${sha(V2.menu)}  standalone/labA/web/src/top-menu/top-menu.css`); // path kept as is
  assert.equal(lines[2], `${sha('jsx')}  standalone/labA/web/src/top-menu/TopMenu.jsx`); // unrelated pin untouched
  assert.equal(read('labA', 'web/src/__tests__/pin.test.js'), `const CANON = { 'top-menu.css': '${sha(V2.menu)}' };\n`);
  // the lab is left uncommitted: the caller commits
  assert.equal(git(path.join(labs, 'labA'), 'log', '--oneline').trim().split('\n').length, 1);
});

test('a second apply changes nothing (idempotent); a lab without the menu css is not given one', () => {
  const r = run('--lab', 'labA', '--lab', 'labNoMenu', '--apply');
  assert.equal(by(r.out, 'labA').updates.length, 0);
  assert.equal(fs.existsSync(path.join(labs, 'labNoMenu', 'web/src/top-menu')), false);
  assert.equal(read('labNoMenu', 'web/src/standalone-ui.css'), V2.sheet);
  assert.equal(read('labNoMenu', 'scripts/standalone-ui.sha256'), `${sha(V2.sheet)}\n`);
  const again = run('--lab', 'labNoMenu', '--apply');
  assert.equal(by(again.out, 'labNoMenu').updates.length, 0);
});

test('a usage error exits 2', () => {
  const r = spawnSync('node', [SCRIPT, '--bogus'], { encoding: 'utf8' });
  assert.equal(r.status, 2);
});

test('a large --json result through a pipe is not truncated (exitCode, not process.exit)', () => {
  const big = tmp('revendor-big');
  for (let i = 0; i < 900; i += 1) fs.mkdirSync(path.join(big, `lab-${String(i).padStart(4, '0')}`)); // 900 labs that are not checked out
  const r = spawnSync('node', [SCRIPT, '--root', big, '--shared', meta.shared, '--since', meta.base, '--json'], { encoding: 'utf8', maxBuffer: 1 << 26 });
  assert.ok(r.stdout.length > 70000, `output only ${r.stdout.length} bytes, the test no longer exercises the 64 KB pipe limit`);
  assert.equal(JSON.parse(r.stdout).results.length, 900);
});
