import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { badgeOverlaps } from '../scripts/ui-walk.mjs';

const rect = (id, kind, left, top, right, bottom) => ({ id, kind, left, top, right, bottom });

test('the optional browser axe source resolves from the scratchpad containing ui-walk', () => {
  const source = fs.readFileSync(new URL('../scripts/ui-walk.mjs', import.meta.url), 'utf8');
  assert.match(source, /createRequire\(import\.meta\.url\)[\s\S]*resolve\(['"]axe-core\/axe\.min\.js['"]\)/);
  assert.doesNotMatch(source, /new URL\(['"]\.\.\/node_modules\/axe-core/);
});

test('badge detector rejects every positive-area label/node intersection', () => {
  const overlaps = badgeOverlaps([
    rect('dk-label-h1', 'label', 100, 100, 150, 120),
    rect('tp-node-agent', 'node', 140, 110, 200, 150),
    rect('tp-node-idp', 'node', 300, 100, 350, 150),
  ]);
  assert.deepEqual(overlaps, [{ label: 'dk-label-h1', node: 'tp-node-agent', width: 10, height: 10 }]);
});

test('touching boundaries, containment-independent boxes and different nodes are not false overlaps', () => {
  assert.deepEqual(badgeOverlaps([
    rect('dk-label-h1', 'label', 100, 100, 150, 120),
    rect('tp-node-agent', 'node', 150, 100, 200, 150),
    rect('tp-node-idp', 'node', 100, 120, 150, 150),
  ]), []);
});
