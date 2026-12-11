import test from 'node:test';
import assert from 'node:assert/strict';
import { boundedDiagramHeight, diagramHeightController, DIAGRAM_HEIGHT } from './viewport-resize.mjs';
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

test('automatic sizing restores a saved height; deliberate keyboard sizing persists it', t => {
  const listeners = new Map();
  const handleListeners = new Map();
  globalThis.window = {
    innerHeight: 300,
    addEventListener(type, listener) { listeners.set(type, listener); },
    removeEventListener(type) { listeners.delete(type); }
  };
  t.after(() => { delete globalThis.window; });
  const writes = [];
  const storage = { getItem: () => '600', setItem: (...args) => writes.push(args) };
  const viewport = { style: { setProperty() {} } };
  const handle = {
    setAttribute() {},
    addEventListener(type, listener) { handleListeners.set(type, listener); },
    removeEventListener(type) { handleListeners.delete(type); },
    removeAttribute() {}
  };
  const controller = diagramHeightController({ viewport, handle, storage, storageKey: 'height' });
  assert.equal(writes.length, 0);
  const heights = [];
  viewport.style.setProperty = (_name, value) => heights.push(value);
  globalThis.window.innerHeight = 900;
  listeners.get('resize')();
  assert.equal(heights.at(-1), '600px');
  handleListeners.get('keydown')({ key: 'ArrowDown', shiftKey: false, preventDefault() {} });
  assert.deepEqual(writes, [['height', '620']]);
  controller.destroy();
  assert.equal(listeners.size, 0);
});

test('diagram pointer dragging follows continuous movement until pointerup', t => {
  const listeners = new Map();
  const handleListeners = new Map();
  globalThis.window = {
    innerHeight: 900,
    addEventListener(type, listener) { listeners.set(type, listener); },
    removeEventListener(type) { listeners.delete(type); }
  };
  t.after(() => { delete globalThis.window; });
  const heights = [];
  const viewport = { style: { setProperty: (_name, value) => heights.push(value) } };
  const attributes = new Map();
  const handle = {
    setAttribute(name, value) { attributes.set(name, value); },
    addEventListener(type, listener) { handleListeners.set(type, listener); },
    removeEventListener(type) { handleListeners.delete(type); },
    removeAttribute(name) { attributes.delete(name); if (name === 'data-dragging') delete this.dataset.dragging; },
    focus() {}, setPointerCapture() {}, dataset: {}
  };
  const writes = [];
  const storage = { getItem: () => '150', setItem: (...args) => writes.push(args) };
  const controller = diagramHeightController({ viewport, handle, storage, storageKey: 'height' });
  handleListeners.get('pointerdown')({ button: 0, clientY: 100, pointerId: 1, preventDefault() {} });
  listeners.get('pointermove')({ clientY: 120 });
  listeners.get('pointermove')({ clientY: 150 });
  assert.deepEqual(heights.slice(-2), ['170px', '200px']);
  assert.equal(handle.dataset.dragging, 'true');
  listeners.get('pointerup')();
  assert.equal(handle.dataset.dragging, undefined);
  assert.equal(listeners.has('pointermove'), false);
  assert.equal(writes.at(-1)[1], '200');
  controller.destroy();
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
