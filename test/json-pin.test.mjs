import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const shared = path.join(root, 'shared', 'json');
const mock = path.join(root, 'agent-ui-mocks', 'web', 'src', 'components');
const digest = (file) => createHash('sha256').update(fs.readFileSync(file)).digest('hex');

test('JsonPane pins match the shared JSX and CSS, including the established repo-relative JSX path', () => {
  const jsxPin = fs.readFileSync(path.join(shared, 'JsonPane.sha256'), 'utf8').trim();
  const cssPin = fs.readFileSync(path.join(shared, 'JsonPane.css.sha256'), 'utf8').trim();
  assert.equal(jsxPin, `${digest(path.join(shared, 'JsonPane.jsx'))}  shared/json/JsonPane.jsx`);
  assert.equal(cssPin, digest(path.join(shared, 'JsonPane.css')));
});

test('the JsonPane mock copies and pins stay byte-for-byte with shared', () => {
  for (const name of ['JsonPane.jsx', 'JsonPane.css', 'JsonPane.sha256', 'JsonPane.css.sha256']) {
    assert.equal(fs.readFileSync(path.join(mock, name), 'utf8'), fs.readFileSync(path.join(shared, name), 'utf8'), `${name} differs from shared/json`);
  }
});
