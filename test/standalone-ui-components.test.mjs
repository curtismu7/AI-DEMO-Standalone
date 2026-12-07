// Final UI standard wave 3 (spec 2026-11-29 sections 3.1-3.5, 3.10):
// the message, surface, form and flow-state CSS shared by the mocks and -LAB apps.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCss } from '../scripts/check-ui-patterns.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = fs.readFileSync(path.join(ROOT, 'shared', 'standalone-ui.css'), 'utf8');
const rules = parseCss(source, 'standalone-ui.css').rules.flatMap((rule) => rule.selector.split(',').map((selector) => ({ ...rule, selector: selector.trim() })));
const rule = (selector) => rules.find((r) => r.selector === selector);
const declarations = (selector) => rule(selector)?.decls || [];
const declaration = (selector, property) => declarations(selector).find((d) => d.prop === property)?.value;

for (const selector of [
  '.chip[data-tone]', '.code-tag', '.notice[data-tone]', '.verdict[data-verdict]', '.now',
  '.card', '.card__head', '.card-grid', '.kv', '.well', '.code .ln.hl', '.step-num',
  '.field-error', '.field-hint', '.field', '.pick', '.beat',
]) test(`A1 defines ${selector}`, () => assert.ok(rule(selector), `missing ${selector}`));

test('chips use the five data tones and carry shape as well as colour', () => {
  for (const tone of ['ok', 'deny', 'wait', 'info', 'neutral']) assert.ok(rule(`.chip[data-tone="${tone}"]`), `missing ${tone}`);
  assert.equal(declaration('.chip[data-tone="deny"]::before', 'border-radius'), 'var(--r-2xs)'); // 2px, a token since kit round 6 A0
  assert.match(declaration('.chip[data-tone="wait"]::before', 'border'), /currentColor/);
  assert.equal(declaration('.chip[data-tone="wait"]::before', 'background'), 'transparent');
  assert.equal(declaration('.chip[data-tone]::before', 'border-radius'), '50%');
});

test('status tints have explicit foreground and background pairs', () => {
  for (const selector of ['.notice[data-tone]', '.verdict[data-verdict]']) {
    assert.match(declaration(selector, 'border'), /1px/);
    assert.match(declaration(selector, 'background'), /var\(/);
  }
  for (const tone of ['error', 'warn', 'info', 'ok', 'empty']) assert.ok(rule(`.notice[data-tone="${tone}"]`), `missing ${tone}`);
  for (const verdict of ['allow', 'deny', 'wait', 'none']) assert.ok(rule(`.verdict[data-verdict="${verdict}"]`), `missing ${verdict}`);
  assert.equal(declaration('.notice .field-hint', 'color'), 'var(--text-body)');
  assert.equal(declaration('.notice .kv dt', 'color'), 'var(--text-body)');
  assert.equal(declaration('.verdict .muted', 'color'), 'var(--text-body)');
});

test('buttons have quiet, danger and accessible disabled variants', () => {
  assert.equal(declaration('button.quiet', 'background'), 'transparent');
  assert.equal(declaration('button.quiet', 'color'), 'var(--link)');
  assert.equal(declaration('button.danger', 'color'), 'var(--danger-text)');
  assert.ok(rule('button[aria-disabled="true"]'));
  assert.equal(declaration('button[aria-disabled="true"]', 'opacity'), '1');
  assert.equal(declaration('button[aria-disabled="true"]', 'background'), 'var(--surface-2)');
  assert.equal(declaration('button[aria-disabled="true"]', 'color'), 'var(--muted)');
  assert.ok(rule('button.primary[aria-disabled="true"]'));
  assert.match(declaration('button.primary[aria-disabled="true"]', 'background'), /--accent-inactive/);
});

test('forms expose labels, hints, invalid fields and errors', () => {
  assert.equal(declaration('input[aria-invalid="true"]', 'border-color'), 'var(--danger-text)');
  assert.equal(declaration('.field-error', 'color'), 'var(--danger-text)');
  assert.equal(declaration('.field-hint', 'font-size'), 'var(--fs-xs)');
  assert.equal(declaration('.field label', 'font-weight'), 'var(--w-semi)');
});

test('the four flow data states draw a ring without dimming text', () => {
  for (const state of ['active', 'ok', 'deny', 'wait']) {
    const shadow = declaration(`.fnode[data-state="${state}"]`, 'box-shadow');
    assert.match(shadow, /2px var\(--flow-canvas\)/);
    assert.match(shadow, /5px var\(--status-/);
  }
  const idle = declarations('.fnode[data-state="idle"]');
  assert.match(idle.find((d) => d.prop === 'background')?.value || '', /color-mix/);
  assert.ok(!idle.some((d) => d.prop === 'opacity'), 'idle states must not dim text with opacity');
});

test('content wraps without overlap between slots or long strings', () => {
  for (const selector of ['.chip[data-tone]', '.beat__actions', '.composer', '.card__head']) {
    assert.equal(declaration(selector, 'flex-wrap'), 'wrap', `${selector} must wrap`);
  }
  for (const selector of ['.kv dd', '.card', '.notice[data-tone]', '.verdict[data-verdict]']) {
    assert.equal(declaration(selector, 'min-width'), '0', `${selector}: ${declaration(selector, 'min-width')}`);
    assert.equal(declaration(selector, 'overflow-wrap'), 'anywhere');
  }
  assert.equal(declaration('.beat__head', 'flex-wrap'), 'wrap');
});

// A card stretched to its row's height must keep its rows at the top: the grid default (stretch) spreads the
// rows apart and grows buttons. Six labs patched this with their own `.card--pick { align-content: start; }`.
test('a card taller than its content keeps its rows at the top', () => {
  assert.equal(declaration('.card', 'display'), 'grid');
  assert.equal(declaration('.card', 'align-content'), 'start');
});

// Page-coloured button rules (the general button[aria-disabled] one, and top-menu.css's `.top-menu button` where it
// loads after this sheet) put a light surface under the dark bar's near-white text: 1.08:1 in the light theme, so
// the word on an unpressed Mode segment disappeared (privilege-semantic-cache-LAB, 2026-12-03).
test('an unpressed segment in the header row keeps the bar surface, locked or not, without reaching the menu panels', () => {
  const unpressed = '.shell-bar .top-menu__row .seg button:not([aria-pressed="true"])';
  const locked = '.shell-bar .top-menu__row .seg button[aria-disabled="true"]:not([aria-pressed="true"])';
  assert.equal(declaration(unpressed, 'background'), 'transparent');
  assert.equal(declaration(locked, 'color'), 'var(--on-box)');
  assert.deepEqual(rules.filter((r) => /\.seg button\[aria-disabled="true"\]/.test(r.selector)).map((r) => r.selector), [locked], 'nothing reaches the page-coloured View popover or phone sheet');
});
