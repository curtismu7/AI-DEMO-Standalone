// shared/check-ui-standard.sh, the check each lab vendors: an old shared sheet waits for the lab's conversion, a hand
// edit never passes. Spec: docs/specs/2026-12-04-sheet-check-by-conversion.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = path.join(REPO, 'shared', 'check-ui-standard.sh');
const NEW = ':root { --bg: #000; }\n';
const OLD = ':root { --bg: #111; }\n';
const EDITED = ':root { --bg: #222; }\n';
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

/** A temp lab plus a temp "meta repo" holding the shared sheet and the list of its versions. */
function lab({ copy = NEW, pin, converted = false } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'uistd-'));
  const root = path.join(dir, 'lab');
  const meta = path.join(dir, 'meta');
  const write = (file, text) => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
  };
  write(path.join(root, 'scripts', 'check-ui-standard.sh'), fs.readFileSync(SCRIPT, 'utf8'));
  write(path.join(root, 'web', 'src', 'standalone-ui.css'), copy);
  if (pin !== null) write(path.join(root, 'scripts', 'standalone-ui.sha256'), `${pin ?? sha(copy)}\n`);
  if (converted) write(path.join(root, 'docs', 'FINAL-UI-CONVERSION.md'), '# converted\n');
  write(path.join(meta, 'shared', 'standalone-ui.css'), NEW);
  write(path.join(meta, 'scripts', 'ui-sheet-versions.txt'), `# versions\n${sha(OLD)}  2026-01-01 aaaaaaa\n${sha(NEW)}  2026-02-01 bbbbbbb\n`);
  return { dir, root, meta };
}

/** Run the check with the sheet read from the temp meta repo's path. HOME is isolated so no real checkout is seen. */
function run(w, env = {}, args = []) {
  const r = spawnSync('bash', [path.join(w.root, 'scripts', 'check-ui-standard.sh'), ...args], {
    encoding: 'utf8',
    env: { PATH: process.env.PATH, HOME: w.dir, STANDALONE_UI_CANONICAL: path.join(w.meta, 'shared', 'standalone-ui.css'), ...env },
  });
  return { code: r.status, out: r.stdout + r.stderr };
}

/** The CI path: no local meta checkout, both files downloaded (file:// stands in for GitHub). */
const downloading = (w, versions = path.join(w.meta, 'scripts', 'ui-sheet-versions.txt')) => ({
  STANDALONE_UI_CANONICAL: '',
  STANDALONE_UI_CANONICAL_URL: pathToFileURL(path.join(w.meta, 'shared', 'standalone-ui.css')).href,
  STANDALONE_UI_VERSIONS_URL: pathToFileURL(versions).href,
});

test('the newest sheet passes', () => {
  const r = run(lab());
  assert.equal(r.code, 0, r.out);
});

test('an unconverted lab passes with an older shared version, and is told it is older', () => {
  const r = run(lab({ copy: OLD }));
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /older shared version/);
});

test('a converted lab still needs the newest sheet', () => {
  const r = run(lab({ copy: OLD, converted: true }));
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /DRIFT/);
});

test('a hand-edited copy fails even when re-pinned, converted or not', () => {
  for (const converted of [false, true]) {
    const r = run(lab({ copy: EDITED, converted }));
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /DRIFT/);
  }
});

test('an older copy that does not match the pin fails; a missing pin fails', () => {
  const mismatch = run(lab({ copy: OLD, pin: sha(NEW) }));
  assert.equal(mismatch.code, 1, mismatch.out);
  assert.match(mismatch.out, /differs from scripts\/standalone-ui\.sha256/);
  const unpinned = run(lab({ copy: OLD, pin: null }));
  assert.equal(unpinned.code, 1, unpinned.out);
  assert.match(unpinned.out, /MISSING scripts\/standalone-ui\.sha256/);
});

test('a pin written as "<hash>  <path>" is accepted', () => {
  const r = run(lab({ copy: OLD, pin: `${sha(OLD)}  web/src/standalone-ui.css` }));
  assert.equal(r.code, 0, r.out);
});

test('CI path: the sheet and the version list are downloaded', () => {
  const past = lab({ copy: OLD });
  const r = run(past, downloading(past));
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /older shared version/);
  const edited = lab({ copy: EDITED });
  assert.equal(run(edited, downloading(edited)).code, 1);
});

test('a downloaded list that is not a list falls back to the pinned hash and says so', () => {
  const w = lab({ copy: OLD });
  const page = path.join(w.dir, 'error.html');
  fs.writeFileSync(page, '<html>rate limited</html>\n');
  const r = run(w, downloading(w, page));
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /could not read the list of past versions/);
});

test('a local sheet with a missing or unreadable list excuses nothing', () => {
  for (const content of [null, '<html>not a list</html>\n']) {
    const w = lab({ copy: EDITED });
    const list = path.join(w.meta, 'scripts', 'ui-sheet-versions.txt');
    if (content === null) fs.rmSync(list);
    else fs.writeFileSync(list, content);
    const r = run(w);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /list of past versions cannot be read/);
  }
});

test('when the sheet cannot be downloaded, only the pinned hash is checked', () => {
  const w = lab({ copy: OLD });
  const env = { ...downloading(w), STANDALONE_UI_CANONICAL_URL: pathToFileURL(path.join(w.dir, 'gone.css')).href };
  const r = run(w, env);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /could not download the canonical stylesheet/);
});

test('the list the script downloads exists in this repo, in the form the script reads', () => {
  const url = fs.readFileSync(SCRIPT, 'utf8').match(/STANDALONE_UI_VERSIONS_URL:-https:\/\/[^}]*\/main\/([^}"]+)\}/);
  assert.ok(url, 'default list URL not found in the script');
  const list = fs.readFileSync(path.join(REPO, url[1]), 'utf8');
  assert.match(list, new RegExp(`^${sha(fs.readFileSync(path.join(REPO, 'shared', 'standalone-ui.css')))} `, 'm'));
});

test('--pin still refuses a copy that differs from the shared sheet', () => {
  const r = run(lab({ copy: OLD }), {}, ['--pin']);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /re-vendor first/);
});
