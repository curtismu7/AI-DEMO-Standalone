import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runCheck } from '../scripts/check-ui-patterns.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE = path.join(HERE, 'fixtures', 'ui-patterns', 'clean-react');
const CANON = path.resolve(HERE, '..', 'shared', 'standalone-ui.css');

function withCss(css) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'j1-panes-'));
  const app = path.join(root, 'x-LAB');
  fs.cpSync(FIXTURE, app, { recursive: true });
  fs.copyFileSync(CANON, path.join(app, 'web', 'src', 'standalone-ui.css'));
  fs.appendFileSync(path.join(app, 'web', 'src', 'app.css'), `\n${css}\n`);
  try {
    const result = runCheck({ appDirs: [app], allowlist: [], canonicalCss: CANON });
    return [...new Set(result.pages.map((p) => {
      const rule = p.results.find((r) => r.rule === 'J1');
      assert.ok(rule, p.key);
      return rule.status;
    }))];
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

for (const [name, selector] of [
  ['the step-detail class', '.sdp'],
  ['a named step-detail panel', '.step-detail-panel'],
  ['the tool-call list', '.turn__tools'],
  ['a tools list used by a custom panel', '.tools-list'],
  ['the diagram passport', '.dk-passport'],
  ['a custom passport', '.node-passport'],
  ['a JSON pane', '.jsonbox .json'],
]) {
  test(`J1 rejects a capped ${name}`, () => {
    assert.deepEqual(withCss(`${selector} { max-height: 12rem; overflow-y: auto; }`), ['DRIFT']);
  });
}

for (const [name, css] of [
  ['uncapped full panes', '.sdp, .dk-passport, .turn__tools, .jsonbox .json { max-height: none; overflow: visible; }'],
  ['a sequence chart that scrolls sideways without a height cap', '.sq-scroll { overflow-x: auto; max-width: 100%; }'],
  ['the chat transcript, the one allowed inner scroller', '.turns { max-height: 30rem; overflow-y: auto; }'],
  ['a ?box= URL helper with a generic capped box', 'const passed = new URLSearchParams(location.search).has("box") ? ".box" : ".other";\npassed { max-height: 12rem; overflow-y: auto; }\n.box { max-height: 12rem; overflow-y: auto; }'],
  ['a diagram that scrolls horizontally inside a bounded viewport', '.diagram-viewport { overflow-x: auto; max-width: 100%; }'],
  ['an ordinary control whose border-box sizing is not evidence', '.box { box-sizing: border-box; }\nbutton { max-height: 2rem; }'],
]) {
  test(`J1 passes ${name}`, () => { assert.deepEqual(withCss(css), ['PASS']); });
}

test('J1 still distinguishes a generic capped pre from JSON evidence', () => {
  assert.deepEqual(withCss('pre { max-height: 12rem; }'), ['WARN']);
});
