import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCss } from '../scripts/check-ui-patterns.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { rules } = parseCss(fs.readFileSync(path.join(root, 'shared/standalone-ui.css'), 'utf8'), 'standalone-ui.css');
const rulesFor = (name) => rules.filter((r) => r.selector.includes(name));
const rule = (selector) => rules.find((r) => r.selector === selector);
const declaration = (selector, prop) => rule(selector)?.decls.find((d) => d.prop === prop)?.value;

test('status chips, notices and verdicts key the approved tones to data attributes', () => {
  for (const tone of ['ok', 'deny', 'wait', 'info', 'neutral']) {
    const selected = rule(`.chip[data-tone="${tone}"]`);
    assert.ok(selected, `chip ${tone} exists`);
    for (const prop of ['--chip-c', '--chip-bg']) assert.match(declaration(`.chip[data-tone="${tone}"]`, prop) || '', /^var\(--/);
  }
  assert.equal(declaration('.chip[data-tone]', 'font-family'), undefined, 'chip font comes from the shorthand');
  assert.match(declaration('.chip[data-tone]', 'font') || '', /var\(--font-primary\)$/);
  assert.match(rule('.chip[data-tone]::before')?.decls.find((d) => d.prop === 'width')?.value || '', /^8px$/);
  assert.equal(declaration('.chip[data-tone="deny"]::before', 'border-radius'), '2px');
  assert.equal(declaration('.chip[data-tone="wait"]::before', 'background'), 'transparent');
  assert.equal(declaration('.chip[data-tone="wait"]::before', 'border'), '2px solid currentColor');
  assert.ok(!rulesFor('.chip[data-tone="run"]').length, 'unapproved run aliases are not added');
  assert.ok(!rulesFor('.chip[data-state="stale"]').length, 'dimming is not a status');

  for (const tone of ['error', 'warn', 'info', 'ok', 'empty', 'deny']) {
    const found = rule(`.notice[data-tone="${tone}"]`);
    assert.ok(found, `notice ${tone} exists`);
    assert.match(declaration(`.notice[data-tone="${tone}"]`, '--n-c') || '', /^var\(--/);
    assert.match(declaration(`.notice[data-tone="${tone}"]`, '--n-bg') || '', /^var\(--/);
  }
  assert.equal(declaration('.notice[data-tone]', 'grid-template-columns'), '24px 1fr auto');
  for (const selector of ['.notice[data-tone] .notice__icon', '.notice[data-tone] .notice__title', '.notice[data-tone] .notice__body', '.notice[data-tone] .notice__act']) assert.ok(rule(selector), `${selector} exists`);
  assert.equal(declaration('.notice[data-tone] .notice__title', 'color'), 'var(--text)');
  assert.equal(declaration('.notice[data-tone] .notice__title', 'margin'), undefined, 'layout follows the notice grid, not an invented margin');
  assert.match(declaration('.notice[data-tone] > :last-child', 'min-width') || '', /^0$/);

  for (const [tone, colour, background] of [['allow', '--status-ok', '--ok-bg'], ['deny', '--status-deny', '--deny-bg'], ['wait', '--status-warn', '--warn-bg'], ['none', '--muted', '--surface']]) {
    assert.equal(declaration(`.verdict[data-verdict="${tone}"]`, '--v-c'), `var(${colour})`);
    assert.equal(declaration(`.verdict[data-verdict="${tone}"]`, '--v-bg'), `var(${background})`);
  }
  for (const [legacy, tone] of [['PERMIT', 'allow'], ['DENY', 'deny'], ['ERROR', 'deny'], ['PENDING', 'wait'], ['HOLD', 'wait'], ['LAPSED', 'wait']]) {
    const found = rule(`.verdict[data-verdict="${legacy}"]`);
    assert.ok(found, `existing ${legacy} verdict stays supported`);
    assert.equal(declaration(`.verdict[data-verdict="${legacy}"]`, '--v-c'), declaration(`.verdict[data-verdict="${tone}"]`, '--v-c'));
    assert.equal(declaration(`.verdict[data-verdict="${legacy}"]`, '--v-bg'), declaration(`.verdict[data-verdict="${tone}"]`, '--v-bg'));
  }
  assert.match(declaration('.verdict[data-verdict] .verdict__word', 'font') || '', /var\(--fs-xl\)\/1\.1 var\(--font-primary\)/);
  assert.equal(declaration('.verdict[data-verdict] .verdict__mark', 'width'), '36px');
  assert.equal(declaration('.verdict[data-verdict] .verdict__why', 'color'), 'var(--text-body)');
  assert.ok(!rulesFor('.verdict strong::before').length, 'the SVG mark replaces invented text symbols');
});

test('final component references resolve to declared root or component-local tokens', () => {
  const roots = rules.filter((r) => /(^|,)\s*:root(?:\s|\[|:|$)/.test(r.selector));
  const globals = new Set(roots.flatMap((r) => r.decls.filter((d) => d.prop.startsWith('--')).map((d) => d.prop)));
  const finalRules = rules.filter((r) => /^(?:button\.|\.chip|\.notice|\.verdict|\.card|\.well|\.code|\.code-tag|\.field|\.step-num|\.now|\.kv|\.pick|\.spin)(?:[[ .:]|$)/.test(r.selector));
  // A child inherits --chip-c/--n-c/--v-c from its family base, not necessarily from a declaration on that child rule.
  const local = new Set(finalRules.flatMap((r) => r.decls.filter((d) => d.prop.startsWith('--')).map((d) => d.prop)));
  for (const selected of finalRules) {
    for (const d of selected.decls) {
      for (const match of d.value.matchAll(/var\((--[\w-]+)/g)) {
        assert.ok(globals.has(match[1]) || local.has(match[1]), `${selected.selector}: ${d.prop} refers to undefined ${match[1]}`);
      }
    }
  }
});

test('cards, key-value pairs, code tags and wells use the normative layout and highlights', () => {
  for (const selector of ['.card', '.card__head', '.card-grid', '.well', '.code', '.code .ln', '.code .ln.hl', '.code .ln.hl[data-tone="deny"]', '.code .ln.hl[data-tone="ok"]', '.code .ln.hl[data-tone="wait"]', '.code .k', '.code .ln.hl .k']) assert.ok(rule(selector), `${selector} exists`);
  assert.equal(declaration('.card', 'background'), 'var(--surface)');
  assert.equal(declaration('.card', 'border'), '1px solid var(--hairline)');
  assert.equal(declaration('.card__head', 'text-transform'), undefined, 'no tracked uppercase card label');
  assert.match(declaration('.card__head', 'display') || '', /^flex$/);
  assert.match(declaration('.card-grid', 'grid-template-columns') || '', /minmax\(min\(100%, 300px\), 1fr\)/);
  assert.equal(declaration('.kv', 'grid-template-columns'), 'max-content 1fr');
  assert.equal(declaration('.kv dt', 'font-weight'), 'var(--w-semi)');
  assert.equal(declaration('.kv dd', 'overflow-wrap'), 'anywhere');
  const stacked = rules.filter((r) => r.at.some((a) => a.includes('599')) && r.selector.split(',').map((s) => s.trim()).includes('.kv'));
  assert.equal(stacked.length, 1, 'the phone .kv rule is the only later broad selector');
  assert.ok(stacked[0]?.decls.some((d) => d.prop === 'grid-template-columns' && d.value === '1fr'), 'kv stacks only below 600px');
  assert.equal(declaration('.code-tag', 'background'), 'var(--surface-2)');
  assert.match(declaration('.code-tag', 'font') || '', /var\(--fs-xs\)\/1 var\(--font-mono\)/);
  assert.equal(declaration('.code-tag', 'overflow-wrap'), 'anywhere', 'long ids wrap');
  assert.equal(declaration('.well', 'background'), 'var(--surface-2)');
  assert.equal(declaration('.well', 'overflow-x'), 'auto');
  assert.equal(declaration('.code .ln', 'border-left'), '1px solid transparent');
  assert.equal(declaration('.code .ln.hl', 'background'), 'color-mix(in srgb, var(--hl-c, var(--status-info)) 16%, var(--surface-2))');
  assert.equal(declaration('.code .ln.hl .k', 'color'), 'var(--text-body)');
});

test('buttons, starter picks, forms and the four data states follow the approved components', () => {
  assert.equal(declaration('button.quiet', 'background'), 'transparent');
  assert.equal(declaration('button.quiet', 'color'), 'var(--link)');
  assert.equal(declaration('button.quiet', 'border-color'), 'transparent');
  assert.equal(declaration('button.danger', 'background'), 'var(--control-bg, var(--surface))');
  assert.equal(declaration('button.danger', 'color'), 'var(--danger-text)');
  assert.equal(declaration('button.danger', 'border-color'), 'color-mix(in srgb, var(--danger-text) 60%, var(--border))');
  for (const selector of ['button:disabled', 'button[aria-disabled="true"]', 'button.primary:disabled', 'button.primary[aria-disabled="true"]']) {
    assert.equal(declaration(selector, 'opacity'), '1', `${selector} stays legible and focusable`);
  }
  assert.equal(declaration('button[aria-disabled="true"]', 'background'), 'var(--surface-2)');
  assert.equal(declaration('button.primary[aria-disabled="true"]', 'background'), 'var(--accent-inactive)');
  assert.equal(declaration('.pick', 'border-radius'), 'var(--r-pill)');
  assert.match(declaration('.pick[aria-pressed="true"]', 'box-shadow') || '', /var\(--accent-line\)/);
  assert.equal(declaration('.field', 'display'), 'grid');
  assert.equal(declaration('.field label', 'font-weight'), 'var(--w-semi)');
  assert.equal(declaration('.field-hint', 'font-size'), 'var(--fs-xs)');
  assert.equal(declaration('.field-error', 'font-size'), 'var(--fs-xs)');
  assert.equal(declaration('.field-error', 'color'), 'var(--danger-text)');
  assert.equal(declaration('.field-error', 'border-left'), undefined, 'an error is text, not a side stripe');
  assert.equal(declaration('input[aria-invalid="true"]', 'border-color'), 'var(--danger-text)');
  assert.ok(rule('.spin'), 'loading spinner exists');
  assert.ok(rule('.skel'), 'loading skeleton exists');
  for (const [state, selector] of [['loading', '.spin'], ['error', '.notice[data-tone="error"]'], ['empty', '.notice[data-tone="empty"]'], ['full', '.well']]) assert.ok(rule(selector), `${state} state exists`);
});

test('numbered steps and the Now line have neutral attributed styles', () => {
  assert.equal(declaration('.step-num[data-state]', 'background'), 'var(--surface-2)');
  assert.equal(declaration('.step-num[data-state]', 'border'), '1px solid var(--border)');
  assert.match(declaration('.step-num[data-state]', 'font') || '', /var\(--fs-xs\)\/1 var\(--font-primary\)/);
  for (const state of ['current', 'done', 'fail']) assert.equal(declaration(`.step-num[data-state="${state}"]`, 'background'), 'var(--surface-2)', `${state} is not an accent-filled disc`);
  assert.equal(declaration('.step-num[data-state="current"]', 'box-shadow'), 'inset 0 -3px 0 var(--accent-line)');
  assert.equal(declaration('.now', 'background'), 'var(--surface)');
  assert.equal(declaration('.now', 'border'), '1px solid var(--hairline)');
  assert.equal(declaration('.now b', 'color'), 'var(--text)');
});

test('final shared components are token-only, rem-typed and free of caps, italics and wide stripes', () => {
  for (const r of rules) {
    if (!/^(?:button\.|\.chip|\.notice|\.verdict|\.card|\.well|\.code|\.code-tag|\.field|\.step-num|\.now|\.kv|\.pick|\.spin|\.skel)/.test(r.selector)) continue;
    for (const d of r.decls) {
      assert.ok(!/rgba\(|#[0-9a-fA-F]{3,8}/.test(d.value), `token-only ${r.selector}: ${d.prop}`);
      assert.ok(!/font-style:\s*italic|text-transform:\s*uppercase|letter-spacing:/.test(`${d.prop}: ${d.value}`), `no italics or tracked caps: ${r.selector}`);
      assert.ok(!/^border-(?:left|right)(?:-width)?$/.test(d.prop) || !/(?:[2-9]|\d{2,})(?:px|rem)/.test(d.value), `no wide stripe: ${r.selector}`);
      if (d.prop === 'font-size') assert.ok(!/px|\bee?m\b/.test(d.value) || /rem/.test(d.value), `rem type: ${r.selector}`);
    }
  }
});
