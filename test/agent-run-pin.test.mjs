// shared/agent-run is vendored byte for byte (agent-run.sha256). The pin covers the source and stylesheet files only:
// the vendored test files (agent-run.test.jsx, Beat.test.jsx, AgentColumnBeat.test.jsx) are lab test fixtures, not runtime
// files, so they are hashed by the mocks byte-equality test (test/agent-ui-mocks-vendored.test.mjs) instead.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'shared', 'agent-run');
const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
const sha = (f) => createHash('sha256').update(fs.readFileSync(path.join(dir, f))).digest('hex');

const lines = read('agent-run.sha256').split('\n');
const pins = lines.filter((l) => l && !l.startsWith('#')).map((l) => l.split(/\s+/));
const PINNED = pins.map(([, f]) => f);
const RUNTIME = fs.readdirSync(dir).filter((f) => /\.(jsx|js|css)$/.test(f) && !f.endsWith('.test.jsx') && !f.endsWith('.test.js'));

test('agent-run.sha256 documents its own regeneration command on the first line', () => {
  assert.match(lines[0], /^# vendored byte for byte/);
  assert.match(lines[0], /Regenerate: cd shared\/agent-run && shasum -a 256 /);
});

test('agent-run.sha256 pins every runtime file (Beat.jsx included), no test files', () => {
  assert.deepEqual([...PINNED].sort(), [...RUNTIME, 'branding/ping-logo.png'].sort());
  assert.ok(PINNED.includes('Beat.jsx'), 'the new approval card must be pinned');
  for (const f of PINNED) assert.ok(!f.endsWith('.test.jsx'), `${f} is a test fixture, not a vendored runtime file`);
});

test('every pinned hash matches the file on disk (re-pin after any change)', () => {
  for (const [h, f] of pins) assert.equal(sha(f), h, `${f} changed: re-pin (${lines[0].split('Regenerate: ')[1]})`);
});

test('the folder carries no stray files labs would not know to vendor', () => {
  assert.deepEqual(fs.readdirSync(dir).sort(), [...PINNED.map((f) => f.split('/')[0]), 'Beat.test.jsx', 'AgentColumnBeat.test.jsx', 'FlowView.test.jsx', 'README.md', 'agent-run.sha256', 'agent-run.test.jsx'].sort());
});

test('the README documents the beat slot, the shared stepper, the countdown and the pin command', () => {
  const readme = read('README.md');
  for (const s of ['beat', 'Beat.jsx', 'Request > Policy > Human > Receipt > Executed', 'Lapsed', 'agent-run.sha256', 'sticky', 'An approval is open']) {
    assert.ok(readme.includes(s), s);
  }
});
