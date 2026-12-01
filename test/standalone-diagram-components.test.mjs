// A4: shared diagram walkthrough controls, their pins and the token-only drawing styles.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const kit = path.join(root, 'shared', 'diagram-kit');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const files = (dir) => fs.readdirSync(path.join(root, dir)).filter((f) => !f.endsWith('.sha256') && f !== 'README.md').sort();

for (const folder of ['shared/diagram-kit/controls', 'shared/diagram-kit/animation']) {
  test(`${folder} pins every vendored source, style and test file`, () => {
    const pin = read(`${folder}/${path.basename(folder)}.sha256`);
    const listed = pin.split('\n').filter((l) => l && !l.startsWith('#')).map((l) => l.split(/\s+/));
    assert.deepEqual(listed.map(([, file]) => file).sort(), files(folder));
    for (const [expected, file] of listed) {
      const actual = createHash('sha256').update(fs.readFileSync(path.join(root, folder, file))).digest('hex');
      assert.equal(actual, expected, `${folder}/${file}: regenerate ${path.basename(folder)}.sha256`);
    }
  });
}

test('the stepper starts at Step zero, clamps navigation and pauses at its terminal hop', async () => {
  const { initial, reduce } = await import('../shared/diagram-kit/controls/stepper.js');
  assert.deepEqual(initial(3), { total: 3, step: -1, paused: false, speed: 1 });
  const run = (state, ...types) => types.reduce((s, type) => reduce(s, { type }), state);
  assert.deepEqual(run(initial(3), 'simulate', 'next', 'next', 'next'), { total: 3, step: 2, paused: false, speed: 1 });
  assert.equal(run(initial(3), 'simulate', 'prev').step, 0);
  assert.equal(run(initial(3), 'simulate', 'tick', 'tick', 'tick').paused, true);
  assert.equal(run(initial(0), 'next').step, -1);
  assert.equal(reduce(initial(3), { type: 'goto', step: 99 }).step, 2);
});

test('the toolbar follows the approved controls and keeps the promotion API', () => {
  const jsx = read('shared/diagram-kit/controls/StepperBar.jsx');
  for (const label of ['Prev', 'Next', 'Reset', 'Speed']) assert.ok(jsx.includes(label), label);
  for (const id of ['step-toggle', 'step-prev', 'step-next', 'step-reset', 'step-counter']) assert.ok(jsx.includes(id), id);
  assert.match(jsx, /role="toolbar" aria-label="Walkthrough controls"/);
  assert.match(jsx, /aria-pressed=\{stepper\.speed === s\.id\}/);
  assert.doesNotMatch(jsx, /Icon\.jsx|className=["{`][^\n]*primary/);
});

test('PlaygroundStepper ties Reset to positions and a running player, and cleans up on unmount', () => {
  const jsx = read('shared/diagram-kit/controls/PlaygroundStepper.jsx');
  assert.match(jsx, /resetPositions\?\.\(\)/);
  assert.match(jsx, /player\.current\.cancel\(\)/);
  assert.match(jsx, /\(\) => player\.current\?\.cancel\(\)/);
  assert.match(jsx, /useRunStepper/);
});

test('the player accepts kit selectors and explicitly handles missing geometry and self hops', () => {
  const js = read('shared/diagram-kit/animation/arrowPlayer.js');
  for (const api of ['restoreArrow', 'createArrowPlayer']) assert.match(js, new RegExp(`export function ${api}`));
  assert.match(js, /edgeSelector = /);
  assert.match(js, /boxSelector = /);
  assert.match(js, /s\.from === s\.to/);
  assert.match(js, /getPointAtLength/);
});

test('diagram control and packet styles use the existing palette only', () => {
  const css = read('shared/diagram-kit/controls/diagram-controls.css');
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b|\b(?:rgb|rgba|hsl|hsla|oklch)\(/);
  assert.match(css, /\.dk-packet\[data-component="arrow-packet"\]/);
  assert.match(css, /box-shadow: 0 0 0 1\.5px var\(--surface\), 0 0 14px 4px color-mix\(in srgb, var\(--pk, var\(--status-info\)\) var\(--flow-glow\), transparent\)/);
  assert.match(css, /\.dk-stepper\[data-component="stepper"\]/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
});
