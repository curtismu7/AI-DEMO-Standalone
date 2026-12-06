// node --test scripts/revendor-all.test.mjs
import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tmp, repo, git, write, sha, metaRepo, labFiles, V1, V2 } from './lib/git-fixtures.mjs';

const SCRIPT = path.join(process.env.PALETTE_SCRIPTS_DIR || path.dirname(fileURLToPath(import.meta.url)), 'revendor-all.mjs'); // PALETTE_SCRIPTS_DIR: run the tests against another copy of the script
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

test('an unrecognised pin format is BLOCKED: nothing is written for that lab, not even its other files; exit 1', () => {
  const r = run('--lab', 'labWeird', '--apply');
  assert.equal(r.code, 1);
  assert.match(by(r.out, 'labWeird').blocked[0], /standalone-ui\.sha256: unrecognised pin format/);
  assert.equal(read('labWeird', 'web/src/standalone-ui.css'), V1.sheet);
  assert.equal(read('labWeird', 'scripts/standalone-ui.sha256'), `${sha(V1.sheet)}\n`);
  assert.deepEqual(by(r.out, 'labWeird').updates, []); // one blocked file: NOTHING is written for the lab
  assert.equal(read('labWeird', 'web/src/top-menu/top-menu.css'), V1.menu);
  assert.equal(read('labWeird', 'web/src/top-menu/top-menu.css.sha256'), `${sha(V1.menu)}  top-menu.css\n`);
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

/** A lab with the usual pins plus `files`, in its own temp repo under a fresh root. Returns { root, name }. */
function oneLab(name, files) {
  const root = tmp('revendor-one');
  repo(path.join(root, name), { ...labFiles(name), ...files });
  return { root, name };
}
const runIn = ({ root, name }, ...extra) => {
  const r = spawnSync('node', [SCRIPT, '--root', root, '--shared', meta.shared, '--since', meta.base, '--json', '--lab', name, ...extra], { encoding: 'utf8' });
  return { code: r.status, out: JSON.parse(r.stdout), root, name };
};
const untouched = (l) => {
  assert.equal(fs.readFileSync(path.join(l.root, l.name, 'web/src/standalone-ui.css'), 'utf8'), V1.sheet);
  assert.equal(fs.readFileSync(path.join(l.root, l.name, 'web/src/top-menu/top-menu.css'), 'utf8'), V1.menu);
  assert.equal(git(path.join(l.root, l.name), 'status', '--porcelain', '--untracked-files=no').trim(), '');
};

test('F7 the old hash in a yaml, a python test or a Dockerfile BLOCKS the lab and nothing is written', () => {
  for (const [file, text] of [['ci/pins.yaml', `top_menu: ${sha(V1.menu)}\n`], ['tests/test_ui.py', `PIN = "${sha(V1.menu)}"\n`], ['Dockerfile', `RUN echo ${sha(V1.menu)}\n`], ['docs/pins.md', `old pin ${sha(V1.menu)}\n`]]) {
    const l = oneLab('labX', { [file]: text });
    const r = runIn(l, '--apply');
    assert.equal(r.code, 1, file);
    assert.match(by(r.out, 'labX').blocked[0], new RegExp(file.replace('.', '\\.')), file);
    assert.deepEqual(by(r.out, 'labX').updates, [], file);
    untouched(l);
  }
});

test('F7 upper-case hex of the old hash is found too: in a code file and in a bare pin it BLOCKS, it is not silently skipped', () => {
  const inJs = oneLab('labX', { 'web/src/__tests__/upper.test.js': `const CANON = '${sha(V1.menu).toUpperCase()}';\n` });
  const r = runIn(inJs, '--apply');
  assert.equal(r.code, 1);
  assert.match(by(r.out, 'labX').blocked[0], /upper\.test\.js/);
  untouched(inJs);
  const inPin = oneLab('labY', { 'web/src/top-menu/top-menu.css.sha256': `${sha(V1.menu).toUpperCase()}  top-menu.css\n` });
  const r2 = runIn(inPin, '--apply');
  assert.equal(r2.code, 1);
  assert.match(by(r2.out, 'labY').blocked[0], /top-menu\.css\.sha256/);
  untouched(inPin);
});

test('a reference in a comment line of a .sha256 file is left alone and does not block (the lab fixture has one)', () => {
  const l = oneLab('labX', {});
  const r = runIn(l, '--apply');
  assert.equal(r.code, 0);
  assert.match(fs.readFileSync(path.join(l.root, l.name, 'web/src/top-menu/top-menu.sha256'), 'utf8'), new RegExp(`^# vendored from shared/top-menu; old ${sha(V1.menu)}`));
});

test('two copies of the same shared file in one lab are both updated (one pin edit), and a locally edited second copy is reported, not touched', () => {
  const l = oneLab('labX', { 'docs/demo/standalone-ui.css': V1.sheet });
  const r = runIn(l, '--apply');
  assert.equal(r.code, 0);
  assert.deepEqual(by(r.out, 'labX').updates.map((u) => u.file).filter((f) => f.endsWith('standalone-ui.css')).sort(), ['docs/demo/standalone-ui.css', 'web/src/standalone-ui.css']);
  assert.equal(fs.readFileSync(path.join(l.root, l.name, 'docs/demo/standalone-ui.css'), 'utf8'), V2.sheet);
  assert.equal(fs.readFileSync(path.join(l.root, l.name, 'scripts/standalone-ui.sha256'), 'utf8'), `${sha(V2.sheet)}\n`); // the pin names the hash once
  const l2 = oneLab('labY', { 'docs/demo/standalone-ui.css': 'body{background:hotpink}\n' });
  const r2 = runIn(l2, '--apply');
  assert.deepEqual(by(r2.out, 'labY').diverged, ['docs/demo/standalone-ui.css']);
  assert.equal(fs.readFileSync(path.join(l2.root, l2.name, 'docs/demo/standalone-ui.css'), 'utf8'), 'body{background:hotpink}\n');
  assert.equal(fs.readFileSync(path.join(l2.root, l2.name, 'web/src/standalone-ui.css'), 'utf8'), V2.sheet);
});

test('usage errors exit 2 with a usage line: --lab or --since without a value, an unsafe lab name, a ref that looks like an option', () => {
  for (const bad of [['--lab'], ['--lab', '../x'], ['--lab', 'a b'], ['--lab', '-x'], ['--lab', '.hidden'], ['--since'], ['--since', '-x'], ['--since', '--apply'], ['--root']]) {
    const r = spawnSync('node', [SCRIPT, ...bad], { encoding: 'utf8' });
    assert.equal(r.status, 2, bad.join(' '));
    assert.match(r.stderr, /usage:/);
  }
});

test('a new copy that imports a file the lab lacks BLOCKS that lab (it would not build); a lab that carries the file is updated', () => {
  const root = tmp('revendor-imports');
  const m = path.join(root, 'meta');
  const OLD = 'export default function TopMenu() { return null; }\n';
  const NEW = 'import { installPageScroll } from "./pageScroll.js";\n// import "./not-a-real-import.js" in a comment is ignored\nexport default function TopMenu() { installPageScroll(); return null; }\n';
  const DRAG_OLD = 'export function installRightDragScroll() {}\n';
  const DRAG_NEW = 'export { installPageScroll as installRightDragScroll } from "../top-menu/pageScroll";\n';
  repo(m, { 'shared/top-menu/TopMenu.jsx': OLD, 'shared/agent-run/rightDragScroll.js': DRAG_OLD });
  const base = git(m, 'rev-parse', 'HEAD').trim();
  write(m, { 'shared/top-menu/TopMenu.jsx': NEW, 'shared/top-menu/pageScroll.js': 'export const installPageScroll = () => {};\n', 'shared/agent-run/rightDragScroll.js': DRAG_NEW });
  git(m, 'add', '--all');
  git(m, 'commit', '-qm', 'page scroll');
  const L = path.join(root, 'labs');
  const pin = (name) => `${sha(OLD)}  standalone/${name}/web/src/top-menu/TopMenu.jsx\n`;
  repo(path.join(L, 'labLacks'), { 'web/src/top-menu/TopMenu.jsx': OLD, 'web/src/top-menu/top-menu.sha256': pin('labLacks') });
  repo(path.join(L, 'labHas'), { 'web/src/top-menu/TopMenu.jsx': OLD, 'web/src/top-menu/pageScroll.js': 'x\n', 'web/src/top-menu/top-menu.sha256': pin('labHas') });
  repo(path.join(L, 'labAgentOnly'), { 'web/src/agent-run/rightDragScroll.js': DRAG_OLD });
  const r = spawnSync('node', [SCRIPT, '--root', L, '--shared', path.join(m, 'shared'), '--since', base, '--json', '--apply'], { encoding: 'utf8' });
  assert.equal(r.status, 1, r.stderr);
  const out = JSON.parse(r.stdout);
  const res = (n) => out.results.find((x) => x.lab === n);
  assert.match(res('labLacks').blocked.join('\n'), /imports \.\/pageScroll\.js, which this lab does not carry/);
  assert.equal(fs.readFileSync(path.join(L, 'labLacks', 'web/src/top-menu/TopMenu.jsx'), 'utf8'), OLD); // nothing written
  assert.match(res('labAgentOnly').blocked.join('\n'), /imports \.\.\/top-menu\/pageScroll/);
  assert.equal(res('labHas').blocked.length, 0);
  assert.equal(fs.readFileSync(path.join(L, 'labHas', 'web/src/top-menu/TopMenu.jsx'), 'utf8'), NEW);
});

// One lab, one changed shared TopMenu.jsx: what does a dry run block? `files` are the lab's extra files.
function importCase(NEW, files = {}) {
  const root = tmp('revendor-spec');
  const m = path.join(root, 'meta');
  const OLD = 'export default function TopMenu() { return null; }\n';
  repo(m, { 'shared/top-menu/TopMenu.jsx': OLD });
  const base = git(m, 'rev-parse', 'HEAD').trim();
  write(m, { 'shared/top-menu/TopMenu.jsx': NEW });
  git(m, 'add', '--all');
  git(m, 'commit', '-qm', 'new copy');
  const L = path.join(root, 'labs');
  repo(path.join(L, 'lab'), { 'web/src/top-menu/TopMenu.jsx': OLD, 'web/src/top-menu/top-menu.sha256': `${sha(OLD)}  standalone/lab/web/src/top-menu/TopMenu.jsx\n`, ...files });
  const r = spawnSync('node', [SCRIPT, '--root', L, '--shared', path.join(m, 'shared'), '--since', base, '--json'], { encoding: 'utf8' });
  return JSON.parse(r.stdout).results[0].blocked.join('\n');
}

test('import scan: a "/*" in a // comment or a string does not hide a later import; an import in a trailing // comment does not block', () => {
  assert.match(importCase('// see a/*.js\nimport { p } from "./pageScroll.js";\n/* end */\n'), /imports \.\/pageScroll\.js/);
  assert.match(importCase('const glob = "shared/x/*.test.mjs";\nimport { p } from "./pageScroll.js";\n/* end */\n'), /imports \.\/pageScroll\.js/);
  assert.equal(importCase('foo(); // import "./gone.js"\nexport default 1;\n'), '');
  assert.equal(importCase('const s = "import \\"./gone.js\\"";\nexport default s;\n'), '');
});

test('import scan: bare import, import(), export from; resolution: exact letter case, ?query dropped, index files, no .css/.cjs guessing', () => {
  assert.match(importCase('import "./side.js";\n'), /imports \.\/side\.js/);
  assert.match(importCase('const m = () => import("./lazy.js");\n'), /imports \.\/lazy\.js/);
  assert.match(importCase('export { a } from "./re.js";\n'), /imports \.\/re\.js/);
  assert.equal(importCase('import "./side.js";\nimport("./lazy.js");\nexport * from "./re.js";\n', { 'web/src/top-menu/side.js': '', 'web/src/top-menu/lazy.js': '', 'web/src/top-menu/re.js': '' }), '');
  assert.match(importCase('import { p } from "./PageScroll.js";\n', { 'web/src/top-menu/pageScroll.js': '' }), /imports \.\/PageScroll\.js/); // passes on macOS, breaks on Linux CI
  assert.equal(importCase('import svg from "./icon.svg?raw";\n', { 'web/src/top-menu/icon.svg': '<svg/>' }), '');
  assert.equal(importCase('import kit from "./kit";\n', { 'web/src/top-menu/kit/index.js': '' }), '');
  assert.equal(importCase('import kit from "./kit";\n', { 'web/src/top-menu/kit.tsx': '' }), '');
  assert.match(importCase('import "./theme";\n', { 'web/src/top-menu/theme.css': '' }), /imports \.\/theme/); // Vite does not try .css
  assert.match(importCase('import "./old";\n', { 'web/src/top-menu/old.cjs': '' }), /imports \.\/old/);
});

test('importSpecifiers skips template literals (nested ${}), regex literals and JSX text', async () => {
  const { importSpecifiers } = await import(pathToFileURL(SCRIPT).href);
  const src = [
    'const t = `import "./t1.js" ${ {a: `${"./t2.js"}`}.a } // not a comment`;',
    'import a from "./a.js";',
    'const re = /["/]\\/*/g; import "./b.js"; /* x */',
    'const p = <p>don\'t // keep</p>;',
    'import c from "./c.js";',
    'x / 2 / import("./d.js");',
    'obj.from("./no.js");',
  ].join('\n');
  assert.deepEqual(importSpecifiers(src), ['./a.js', './b.js', './c.js', './d.js']);
});
