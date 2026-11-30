// Helpers for the rollout tests: tiny real git repos in a temp dir. Nothing here touches a real remote or the network.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

export const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
export const tmp = (prefix) => fs.mkdtempSync(path.join(os.tmpdir(), `${prefix}-`));
const ID = ['-c', 'user.email=t@example.invalid', '-c', 'user.name=Test', '-c', 'commit.gpgsign=false', '-c', 'init.defaultBranch=main'];
export const git = (cwd, ...args) => execFileSync('git', [...ID, '-C', cwd, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

export function write(root, files) {
  for (const [rel, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), text);
  }
}

/** A git repo with `files`, one commit. Returns its path. */
export function repo(dir, files) {
  fs.mkdirSync(dir, { recursive: true });
  git(dir, 'init', '-q');
  write(dir, files);
  git(dir, 'add', '--all');
  git(dir, 'commit', '-qm', 'base');
  return dir;
}

export const V1 = { sheet: 'body{background:#051727}\n', menu: '.top-menu button{background:var(--surface-2)}\n' };
export const V2 = { sheet: 'body{background:#0b2238}\n', menu: '.top-menu button{background:var(--control-bg,var(--surface-2))}\n' };

/** A meta repo whose shared/ goes from V1 to V2 in a second commit. Returns { meta, shared, base } (base = V1 commit). */
export function metaRepo(dir) {
  repo(dir, { 'shared/standalone-ui.css': V1.sheet, 'shared/top-menu/top-menu.css': V1.menu, 'shared/top-menu/README.md': 'x\n' });
  const base = git(dir, 'rev-parse', 'HEAD').trim();
  write(dir, { 'shared/standalone-ui.css': V2.sheet, 'shared/top-menu/top-menu.css': V2.menu });
  git(dir, 'add', '--all');
  git(dir, 'commit', '-qm', 'palette change');
  return { meta: dir, shared: path.join(dir, 'shared'), base };
}

/** A lab that vendors the V1 sheet and top-menu css with every pin format we know. */
export function labFiles(name) {
  return {
    'README.md': `# ${name}\n`,
    'web/src/standalone-ui.css': V1.sheet,
    'scripts/standalone-ui.sha256': `${sha(V1.sheet)}\n`,
    'web/src/top-menu/top-menu.css': V1.menu,
    'web/src/top-menu/top-menu.css.sha256': `${sha(V1.menu)}  top-menu.css\n`,
    'web/src/top-menu/top-menu.sha256': `# vendored from shared/top-menu; old ${sha(V1.menu)}\n${sha(V1.menu)}  standalone/${name}/web/src/top-menu/top-menu.css\n${sha('jsx')}  standalone/${name}/web/src/top-menu/TopMenu.jsx\n`,
    'web/src/__tests__/pin.test.js': `const CANON = { 'top-menu.css': '${sha(V1.menu)}' };\n`,
  };
}
