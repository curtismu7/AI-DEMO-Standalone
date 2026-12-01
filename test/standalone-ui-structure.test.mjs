// Final UI standard wave 1, hard gate 5 (spec 2026-11-29 §6a.5): the shared sheet's structure.
// Asserts: legacy broad panel rules cannot undo the shared .kv phone layout; [hidden] is the last rule
// with its variants; the selected-state rule has no accent background; .shell-bar :focus-visible
// still uses --on-box; there is no .review selector.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCss } from '../scripts/check-ui-patterns.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SHEET = path.resolve(HERE, '..', 'shared', 'standalone-ui.css');
const src = fs.readFileSync(SHEET, 'utf8');
const parsed = parseCss(src, 'standalone-ui.css');

test('the .kv one-column rule is inside @media (max-width: 599px) and cannot be overridden by a legacy panel rule', () => {
  const rules = parsed.rules.filter((r) => /\.kv\b/.test(r.selector) && /grid-template-columns/.test(JSON.stringify(r.decls)));
  const desktop = rules.find((r) => r.selector === '.kv' && r.at.length === 0);
  assert.equal(desktop?.decls.find((d) => d.prop === 'grid-template-columns')?.value, 'max-content 1fr', 'desktop is two columns');
  const mobile = rules.filter((r) => r.selector.split(',').some((s) => s.trim() === '.kv') && r.at.some((a) => /max-width:\s*599px/.test(a)));
  assert.equal(mobile.length, 1);
  assert.equal(mobile[0].decls.find((d) => d.prop === 'grid-template-columns')?.value, '1fr');
  assert.ok(mobile[0].line > (desktop?.line || 0), 'the phone rule follows the desktop component');
  for (const r of rules.filter((r) => r.selector !== '.kv' && r.selector.split(',').some((s) => s.trim() === '.kv'))) {
    assert.ok(r.at.some((a) => /max-width:\s*599px/.test(a)), `.kv may not occur in a broad unconditional selector: ${r.selector}`);
  }
});

test('[hidden] is the last rule, with its equal-specificity variants', () => {
  const rules = parsed.rules;
  const last = rules[rules.length - 1];
  assert.match(last.selector, /\[hidden\]/, 'the last rule is the [hidden] rule');
  for (const v of ['.seg[hidden]', '.notice[hidden]', '.card[hidden]', '.modal-scrim[hidden]', '.float[hidden]', '.pop[hidden]', '.sheet[hidden]', '.beat[hidden]']) {
    assert.ok(last.selector.includes(v), `the [hidden] rule covers ${v}`);
  }
  // no earlier [hidden] display rule beats it
  const earlier = rules.slice(0, -1).filter((r) => r.selector.trim() === '[hidden]' && r.decls.some((d) => d.prop === 'display'));
  assert.equal(earlier.length, 0, 'no earlier bare [hidden] display rule');
});

test('the selected-state rule has no accent background', () => {
  const sel = parsed.rules.find((r) => /button\[aria-selected="true"\]/.test(r.selector) && /button\[aria-pressed="true"\]/.test(r.selector));
  assert.ok(sel, 'the shared selected-state rule exists');
  const bg = sel.decls.find((d) => /^(background|background-color|background-image)$/.test(d.prop));
  assert.ok(bg, 'the selected rule sets a background');
  assert.ok(/var\(--surface-2\)/.test(bg.value), `the selected fill is the neutral --surface-2, found ${bg.value}`);
  assert.ok(!/--accent(?!-line)/.test(bg.value), 'the selected fill is never --accent');
  const shadow = sel.decls.find((d) => d.prop === 'box-shadow');
  assert.ok(shadow && /--accent-line/.test(shadow.value), 'the selected rule carries the --accent-line underline');
});

test('.shell-bar :focus-visible still uses --on-box', () => {
  const rule = parsed.rules.find((r) => /\.shell-bar :focus-visible/.test(r.selector));
  assert.ok(rule, 'the shell-bar focus rule exists');
  const outline = rule.decls.find((d) => d.prop === 'outline');
  assert.ok(outline && /--on-box/.test(outline.value), `the shell-bar focus ring uses --on-box, found ${outline && outline.value}`);
});

test('there is no .review selector (mock chrome stays in the mock pack)', () => {
  const hits = parsed.rules.filter((r) => /\.review\b|review__/.test(r.selector));
  assert.equal(hits.length, 0, `.review* selectors found in the shared sheet: ${hits.map((r) => r.selector).join(', ')}`);
});
