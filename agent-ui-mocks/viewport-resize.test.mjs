import test from 'node:test';
import assert from 'node:assert/strict';
import { boundedDiagramHeight, DIAGRAM_HEIGHT } from './viewport-resize.mjs';
import { boundedConsoleShares, readConsoleWidths, CONSOLE_WIDTH_DEFAULTS } from './console-widths.mjs';

test('diagram height accepts finite in-range choices and rounds pixels', () => {
  assert.equal(boundedDiagramHeight(240.6), 241);
  assert.equal(boundedDiagramHeight(DIAGRAM_HEIGHT.min), DIAGRAM_HEIGHT.min);
  assert.equal(boundedDiagramHeight(DIAGRAM_HEIGHT.max), DIAGRAM_HEIGHT.max);
  assert.equal(boundedDiagramHeight(0), DIAGRAM_HEIGHT.default);
  assert.equal(boundedDiagramHeight(-100), DIAGRAM_HEIGHT.default);
  assert.equal(boundedDiagramHeight(NaN), DIAGRAM_HEIGHT.default);
  assert.equal(boundedDiagramHeight(Infinity), DIAGRAM_HEIGHT.default);
  assert.equal(boundedDiagramHeight(null), DIAGRAM_HEIGHT.default);
  assert.equal(boundedDiagramHeight(undefined, 240), 240);
});

test('Console width changes are bounded and preserve two usable evidence tracks', () => {
  assert.deepEqual(boundedConsoleShares(1800, 320, 520, 60), { promptWidth: 320, chatWidth: 520, share: 60 });
  const widened = boundedConsoleShares(1800, 340, 600, 60);
  assert.equal(widened.promptWidth, 340);
  assert.equal(widened.chatWidth, 600);
  assert.equal(widened.share, 60);
  const narrow = boundedConsoleShares(1100, 9999, 9999, 1);
  assert.ok(narrow.promptWidth <= 480);
  assert.ok(narrow.chatWidth >= 360);
  assert.ok(narrow.share >= 25);
  assert.ok(1100 - 30 - narrow.promptWidth - narrow.chatWidth >= 280);
  const extreme = boundedConsoleShares(700, -1, -1, 100);
  assert.deepEqual(extreme, { promptWidth: 240, chatWidth: 360, share: 50 });
});

test('Console sizing restores bounded deliberate choices and migrates old narrow defaults', () => {
  const storage = { getItem: () => JSON.stringify({ revision: 1, prompts: 380, chat: 650, share: 63 }) };
  assert.deepEqual(readConsoleWidths(storage, 'a2a-console-widths'), { prompts: 380, chat: 650, share: 63 });
  for (const value of [null, '{', '{}', JSON.stringify({ prompts: 260, chat: 450, share: 60 })]) {
    assert.deepEqual(readConsoleWidths({ getItem: () => value }, 'a2a-console-widths'), CONSOLE_WIDTH_DEFAULTS);
  }
});
