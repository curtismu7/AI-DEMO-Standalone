import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MOCKS = path.join(ROOT, 'agent-ui-mocks', 'web', 'src');
// Only packages presently vendored in this base. Beat/AgentColumn work on a
// sibling branch must not make this branch depend on files it does not own.
const PACKAGES = ['agent-run', 'diagram-kit', 'evidence'];
const PINNED = [...PACKAGES, 'floating-dialog'];

function files(dir, base = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name);
    return entry.isDirectory() ? files(file, base) : entry.isFile() ? [path.relative(base, file).split(path.sep).join('/')] : [];
  }).sort();
}
function copyFiles(name) { return files(path.join(MOCKS, name)); }

for (const name of PACKAGES) {
  test(`mocks ${name}: every shared runtime, test, README and pin is byte-identical`, () => {
    const shared = path.join(ROOT, 'shared', name);
    const copied = path.join(MOCKS, name);
    assert.deepEqual(copyFiles(name), files(shared), `${name}: a file was added to one side but not copied to the other`);
    for (const file of copyFiles(name)) {
      assert.deepEqual(fs.readFileSync(path.join(copied, file)), fs.readFileSync(path.join(shared, file)), `${name}/${file} differs; copy it from shared/, never hand-edit the mock`);
    }
  });
}

for (const name of PINNED) {
  const dir = path.join(MOCKS, name);
  if (!fs.existsSync(dir)) continue;
  test(`mocks ${name}: all of its currently present runtime files match shared/`, () => {
    const runtime = copyFiles(name).filter((file) => !file.endsWith('.md') && !file.endsWith('.sha256'));
    assert.ok(runtime.length > 0);
    for (const file of runtime) {
      const canonical = path.join(ROOT, 'shared', name, file);
      assert.ok(fs.existsSync(canonical), `mock-only file ${name}/${file}: prove it is required or vendor its canonical source`);
      assert.deepEqual(fs.readFileSync(path.join(dir, file)), fs.readFileSync(canonical), `${name}/${file} differs`);
    }
  });
}

test('the mocks run component tests for agent-run, evidence, diagram animation and controls', () => {
  const config = fs.readFileSync(path.join(ROOT, 'agent-ui-mocks', 'web', 'vite.config.js'), 'utf8');
  for (const glob of ['src/agent-run/*.test.jsx', 'src/evidence/*.test.jsx', 'src/diagram-kit/**/*.test.js', 'src/diagram-kit/**/*.test.jsx']) {
    assert.ok(config.includes(`"${glob}"`), `missing vitest include ${glob}`);
  }
});

test('every agent-run, diagram-kit and evidence vendored payload is accounted for by a pin', () => {
  for (const name of PACKAGES) {
    const shared = path.join(ROOT, 'shared', name);
    const unpinned = [];
    for (const pin of files(shared).filter((f) => f.endsWith('.sha256'))) {
      const base = path.dirname(path.join(shared, pin));
      const entries = fs.readFileSync(path.join(shared, pin), 'utf8').split('\n').filter((line) => line && !line.startsWith('#')).map((line) => line.trim().split(/\s+/));
      for (const [hash, file] of entries) {
        assert.equal(createHash('sha256').update(fs.readFileSync(path.join(base, file))).digest('hex'), hash, `${name}/${pin}: ${file} is stale`);
        unpinned.push(path.relative(shared, path.join(base, file)).split(path.sep).join('/'));
      }
    }
    const expected = files(shared).filter((f) => !f.endsWith('.sha256') && f !== 'README.md' && f !== 'animation/README.md').sort();
    assert.deepEqual(unpinned.sort(), expected, `${name}/: every runtime file and test must be pinned once`);
  }
});
