import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCss } from '../scripts/check-ui-patterns.mjs';

const sheet = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../shared/standalone-ui.css'), 'utf8');
const { rules } = parseCss(sheet, 'standalone-ui.css');
const rulesFor = (name) => rules.filter((r) => r.selector.includes(name));

test('status chips, notices and verdicts key tone to data attributes', () => {
  for (const [family, attr, values] of [
    ['chip', 'data-tone', ['run', 'wait', 'ok', 'deny', 'error', 'empty']],
    ['notice', 'data-tone', ['ok', 'info', 'warn', 'deny', 'empty', 'error']],
    ['verdict', 'data-verdict', ['PERMIT', 'DENY', 'PENDING', 'LAPSED', 'ERROR']],
    ['step-num', 'data-state', ['pending', 'current', 'done', 'fail']],
  ]) {
    for (const value of values) {
      const found = family === 'step-num' && value === 'pending' ? rulesFor('.step-num[data-state]') : rulesFor(`.${family}[${attr}="${value}"]`);
      assert.ok(found.length, `.${family}[${attr}="${value}"] has a rule`);
      if (family !== 'step-num' && !['info', 'PENDING'].includes(value)) assert.ok(found.some((r) => r.decls.some((d) => d.prop === '--tone')), `${family} ${value} has a tone`);
    }
  }
  assert.ok(rules.some((r) => r.selector === '.chip[data-tone]'), 'chip base exists');
  assert.ok(rules.some((r) => r.selector === '.chip[data-tone="wait"]' && r.decls.some((d) => d.prop === 'border-style' && d.value === 'dashed')));
  assert.ok(rules.some((r) => r.selector === '.chip[data-tone="run"]::before'));
  assert.ok(rules.some((r) => r.selector === '.chip[data-tone="wait"]::before'));
  assert.ok(rules.some((r) => r.selector === '.chip[data-tone="error"]' && r.decls.some((d) => d.value.includes('line-through'))));
});

test('messages retain icon, error title and flowing long tokens', () => {
  assert.ok(rules.some((r) => r.selector === '.notice[data-tone]::before' && r.decls.some((d) => d.prop === 'content')));
  assert.ok(rules.some((r) => r.selector === '.notice[data-tone="error"]::before'));
  assert.ok(rules.some((r) => r.selector === '.notice[data-tone="error"] .notice__title'));
  assert.ok(rulesFor('.notice__title').some((r) => r.decls.some((d) => d.prop === 'font-weight')));
  assert.ok(!rules.some((r) => r.selector === '.notice[data-tone="empty"] .notice__title'));
  assert.ok(rules.some((r) => r.selector === '.notice[data-tone="empty"]' && r.decls.some((d) => d.prop === '--tone' && d.value.includes('--text-dim)'))));
  assert.ok(rulesFor('.code-tag').some((r) => r.decls.some((d) => ['overflow-wrap', 'word-break'].includes(d.prop))));
});

test('cards, wells, field errors and numbered steps use tokens', () => {
  for (const selector of ['.card', '.card__head', '.card-grid', '.well', '.code .ln.hl', 'button.quiet', 'button.danger', '.field-error']) {
    assert.ok(rules.some((r) => r.selector === selector), `${selector} exists`);
  }
  assert.ok(!rules.some((r) => /^\.(card|card-grid|step-num)(?:\s|$)/.test(r.selector) && !r.selector.includes('.card[hidden]') && r.decls.some((d) => d.value.includes('var(--tone)'))), 'global legacy classes are not toned');
  const current = rules.find((r) => r.selector === '.step-num[data-state="current"]');
  assert.ok(current?.decls.some((d) => d.prop === 'color' && d.value.includes('--on-accent)')));
  assert.ok(rules.some((r) => r.selector === '.step-num[data-state="fail"]::before' && r.decls.some((d) => d.prop === 'content' && d.value.includes('×'))));
  assert.ok(rules.some((r) => r.selector === '.field-error' && r.decls.some((d) => d.prop === 'border-left-color')));
  assert.ok(rules.some((r) => r.selector === '.field-error code'));
  for (const r of rules) {
    for (const d of r.decls) {
      if (/^\.(chip|notice|verdict|card|well|step-num|field-error|code-tag)/.test(r.selector)) assert.ok(!/rgba\(/.test(d.value), `no rgba() in ${r.selector}`);
      if (/^\.(chip|notice|verdict|card|well|step-num|field-error|code-tag)/.test(r.selector)) {
        assert.ok(!/#[0-9a-fA-F]{3,8}/.test(d.value), `token-only ${r.selector}`);
      }
    }
  }
});
