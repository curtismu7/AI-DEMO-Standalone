// shared/top-menu/ReleaseNotes.jsx is the dialog the version button opens for a lab that passes no onVersion. It must not carry
// any one lab's own release content (it once held Token Workbench's notes, so every other lab showed them as its own), and
// shared/privilege-check/PrivilegeCheck.jsx must not call a lab's gateway check in Mock or hold lab-specific wording.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const stripComments = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const notes = stripComments(read('shared/top-menu/ReleaseNotes.jsx'));
const card = read('shared/privilege-check/PrivilegeCheck.jsx');

test('the default release-notes dialog names the version and no lab, and promises nothing a README may not hold', () => {
  assert.doesNotMatch(notes, /what changed|changelog|what's new/i);
  assert.match(notes, /Version \{version\}/);
  assert.doesNotMatch(notes, /Token Workbench|Wrong-token tester|OAuth profile checker|Token-flow catalog/);
  assert.match(notes, /data-testid="release-notes"/);
  assert.match(notes, /data-testid="release-notes-close"/);
});

test('the gateway card skips /api/gateway-check in Mock only when the lab opts in with skipInMock', () => {
  assert.match(card, /skipInMock = false/);
  const mock = card.indexOf("skipInMock && info.source === 'mock'");
  const post = card.indexOf('${apiBase}/api/gateway-check');
  assert.ok(mock > 0 && post > 0 && mock < post, 'the Mock guard must come before the POST');
});

test('the gateway card renders nothing for a lab with no Real mode, and does not say "not configured" for it', () => {
  assert.match(card, /info\.realAvailable === undefined/);
  assert.match(card, /if \(state\.hidden\) return null/);
  assert.doesNotMatch(card, /Real is not configured/);
  assert.doesNotMatch(card, /shared settings file/);
});

test('the gateway card takes extra headers (object or function) on both calls', () => {
  assert.match(card, /onResult, headers, skipInMock = false \}\) \{/);
  assert.equal((card.match(/\.\.\.extraHeaders\(\)/g) || []).length, 2);
});
