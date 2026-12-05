// Runs the shared airline brand tests in this repo's CI (node --test test/*.test.mjs), and checks that
// shared/brand/brand.sha256 pins the files labs vendor (re-pin after any change to them).
import '../shared/brand/airlineBrand.test.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'shared', 'brand');

test('brand.sha256 pins every vendored file', () => {
  const lines = fs.readFileSync(path.join(dir, 'brand.sha256'), 'utf8').split('\n').filter((l) => l && !l.startsWith('#'));
  const pinned = Object.fromEntries(lines.map((l) => l.split(/\s+/).reverse()));
  assert.deepEqual(Object.keys(pinned).sort(), ['airlineBrand.js', 'airlineBrand.test.mjs']);
  for (const [f, h] of Object.entries(pinned)) {
    assert.equal(createHash('sha256').update(fs.readFileSync(path.join(dir, f))).digest('hex'), h, f);
  }
});
