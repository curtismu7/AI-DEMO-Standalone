// The agent-ui-mocks harness must never drift from shared/: its copies are what the vitest suites and the browser
// walk exercise. Every copy here is made by `cp`, never edited by hand (handoff trap 19). This test runs in meta CI.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const mocks = path.join(root, 'agent-ui-mocks', 'web');
const read = (p) => fs.readFileSync(p, 'utf8');

// shared folder -> every file the harness vendors from it.
const VENDORED = {
  'agent-run': ['AgentColumn.jsx', 'AgentColumnBeat.test.jsx', 'AgentRunLayout.jsx', 'Beat.jsx', 'Beat.test.jsx', 'CopyButton.jsx', 'EvidenceColumn.jsx', 'FlowControls.jsx', 'FlowView.jsx', 'FlowView.test.jsx', 'PingSpinner.jsx', 'TokensView.jsx', 'TopologyView.jsx', 'agent-run.css', 'agent-run.sha256', 'agent-run.test.jsx', 'flowSteps.js', 'governance.js', 'nowLine.js', 'ping-spinner.css', 'runFile.js', 'smartScroll.js', 'tryNext.js', 'useRevealedHops.js', 'branding/ping-logo.png'],
};

test('every vendored agent-run file is byte-identical to shared/agent-run', () => {
  const problems = [];
  for (const f of VENDORED['agent-run']) {
    const shared = path.join(root, 'shared', 'agent-run', f);
    const copy = path.join(mocks, 'src', 'agent-run', f);
    if (!fs.existsSync(copy)) { problems.push(`${f}: not vendored`); continue; }
    if (!fs.readFileSync(shared).equals(fs.readFileSync(copy))) problems.push(`${f}: differs; re-copy with cp shared/agent-run/${f} agent-ui-mocks/web/src/agent-run/${f}`);
  }
  assert.deepEqual(problems, []);
});

test('the harness runs every vendored agent-run and evidence test', () => {
  const vite = read(path.join(mocks, 'vite.config.js'));
  assert.ok(vite.includes('src/agent-run/*.test.jsx'));
  assert.ok(vite.includes('src/evidence/*.test.jsx'));
  const pkg = JSON.parse(read(path.join(mocks, 'package.json')));
  assert.equal(pkg.dependencies.motion, '14.14.0');
  const lock = JSON.parse(read(path.join(mocks, 'package-lock.json')));
  assert.equal(lock.packages['node_modules/motion']?.version, '14.14.0');
  assert.ok(!('framer-motion' in pkg.dependencies), 'motion only');
});

test('the harness has browser stubs the diagram motion and reveal hooks need', () => {
  const setup = read(path.join(mocks, 'src', 'testSetup.js'));
  assert.ok(/matchMedia/.test(setup), 'matchMedia (reduced motion)');
  assert.ok(/Element\.prototype\.animate/.test(setup), 'the Web Animations API stub');
});

test('Beat uses CSS for its small receipt transition and does not widen the Motion boundary', () => {
  const beat = read(path.join(root, 'shared', 'agent-run', 'Beat.jsx'));
  const css = read(path.join(root, 'shared', 'agent-run', 'agent-run.css'));
  assert.doesNotMatch(beat, /motion\/react|framer-motion/);
  assert.match(css, /animation: beat-receipt-in var\(--t-micro\) var\(--ease-out\)/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.beat__receipt \{ animation: none; \}/);
});

test('the beat harness page ships and mounts the docked card', () => {
  assert.ok(fs.existsSync(path.join(mocks, 'src', 'beat-mock.jsx')));
  assert.ok(fs.existsSync(path.join(mocks, 'src', 'beat.html')));
  const src = read(path.join(mocks, 'src', 'beat-mock.jsx'));
  for (const s of ['AgentColumn', 'Beat', 'EvidenceColumn', 'AgentRunLayout', 'theme', 'reduced']) assert.ok(src.includes(s), s);
});
