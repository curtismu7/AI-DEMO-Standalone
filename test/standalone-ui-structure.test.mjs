// Wave 1 hard gate 5 (docs/specs/2026-11-29-final-ui-standard.md, section 6a item 5, from sections 2.4 and 3.1):
// structural facts about shared/standalone-ui.css that later waves must not undo.
//   - the `.story__summary, .poison dl, .hashes, .kv { grid-template-columns: 1fr }` rule is inside @media (max-width: 599px)
//   - [hidden] { display: none } is the LAST rule, with the equal-specificity variants
//   - the selected-state rule (button[aria-selected=true], button[aria-pressed=true]) has no accent background
//   - .shell-bar :focus-visible still uses --on-box
//   - there is no .review selector (mock chrome)
// Plus the other 2.4 additions to the shared sheet: the link rule, ::selection, caret-color and scrollbar-color.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCss } from '../scripts/check-ui-patterns.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SHEET = path.resolve(HERE, '..', 'shared', 'standalone-ui.css');
const { rules } = parseCss(fs.readFileSync(SHEET, 'utf8'), SHEET);
const parts = (r) => r.selector.split(',').map((s) => s.trim().replace(/\s+/g, ' ').replace(/'/g, '"'));
const decl = (r, prop) => r.decls.filter((d) => d.prop === prop).map((d) => d.value);
const ACCENT = /var\(\s*--accent(?:-deep|-gradient)?\s*[,)]|#d20e0f\b|#aa0005\b/i;

test('the .kv one-column rule is only inside @media (max-width: 599px)', () => {
  const kv = rules.filter((r) => parts(r).includes('.kv') && decl(r, 'grid-template-columns').some((v) => /^1fr$/.test(v.trim())));
  assert.ok(kv.length > 0, 'no .kv { grid-template-columns: 1fr } rule found (find it by selector, guide 2.4)');
  const outside = kv.filter((r) => !r.at.some((a) => /^@media\s*\(\s*max-width:\s*599px\s*\)$/.test(a.trim()))).map((r) => `${r.selector} (line ${r.line}, at: ${JSON.stringify(r.at)})`);
  assert.deepEqual(outside, [], '.kv one-column rules outside @media (max-width: 599px)');
});

const HIDDEN_VARIANTS = ['[hidden]', '.seg[hidden]', '.notice[hidden]', '.card[hidden]', '.modal-scrim[hidden]', '.float[hidden]', '.pop[hidden]', '.sheet[hidden]', '.beat[hidden]'];
test('[hidden] { display: none } is the last rule, with its equal-specificity variants', () => {
  const last = rules[rules.length - 1];
  const got = { at: last.at, display: decl(last, 'display'), missing: HIDDEN_VARIANTS.filter((v) => !parts(last).includes(v)) };
  assert.deepEqual(got, { at: [], display: ['none'], missing: [] }, `last rule is "${last.selector}" (line ${last.line})`);
});

test('the selected-state rule has no accent background and uses the neutral pattern (guide 3.1)', () => {
  const sel = rules.filter((r) => parts(r).some((p) => /^button\[aria-(?:selected|pressed)="true"\]$/.test(p)));
  assert.ok(sel.length > 0, 'no button[aria-selected="true"] / button[aria-pressed="true"] rule found');
  const bad = sel.flatMap((r) => ['background', 'background-color', 'background-image']
    .flatMap((p) => decl(r, p).filter((v) => ACCENT.test(v) || /color-mix\([^)]*--accent\b/.test(v)).map((v) => `${r.selector} { ${p}: ${v} } (line ${r.line})`)));
  assert.deepEqual(bad, []);
  const shadow = sel.flatMap((r) => decl(r, 'box-shadow'));
  assert.ok(shadow.some((v) => /var\(\s*--accent-line\s*\)/.test(v)), `selected state needs the --accent-line underline; box-shadow: ${JSON.stringify(shadow)}`);
});

test('.mode-toggle and .story__step pressed states have no accent background either (guide 3.1)', () => {
  const sel = rules.filter((r) => parts(r).some((p) => /^\.mode-toggle button\[aria-pressed="true"\]$|^\.story__step\[aria-pressed(?:="true")?\]$/.test(p)));
  const bad = sel.flatMap((r) => ['background', 'background-color', 'background-image']
    .flatMap((p) => decl(r, p).filter((v) => ACCENT.test(v)).map((v) => `${r.selector} { ${p}: ${v} } (line ${r.line})`)));
  assert.deepEqual(bad, []);
});

test('.shell-bar :focus-visible still uses --on-box (trap 3: --focus is 2.3:1 on the navy bar)', () => {
  const r = rules.filter((x) => parts(x).includes('.shell-bar :focus-visible'));
  const outline = r.flatMap((x) => [...decl(x, 'outline'), ...decl(x, 'outline-color')]);
  assert.ok(outline.some((v) => /var\(\s*--on-box\s*\)/.test(v)), `outline values: ${JSON.stringify(outline)}`);
});

test('no .review selector (mock chrome never enters shared/)', () => {
  assert.deepEqual(rules.filter((r) => /\.review\b|review__/.test(r.selector)).map((r) => `${r.selector} (line ${r.line})`), []);
});

test('guide 2.4: base link rule, ::selection, caret-color: var(--accent-line) and scrollbar-color are in the shared sheet', () => {
  const linkRule = rules.some((r) => parts(r).includes('a') && decl(r, 'color').some((v) => /var\(\s*--link\s*\)/.test(v)));
  const visited = rules.some((r) => parts(r).includes('a:visited') && decl(r, 'color').some((v) => /var\(\s*--link\s*\)/.test(v)));
  const selection = rules.some((r) => parts(r).some((p) => /::selection$/.test(p)));
  const caret = rules.some((r) => decl(r, 'caret-color').some((v) => /var\(\s*--accent-line\s*\)/.test(v)));
  const scrollbar = rules.some((r) => decl(r, 'scrollbar-color').length > 0);
  assert.deepEqual({ linkRule, visited, selection, caret, scrollbar }, { linkRule: true, visited: true, selection: true, caret: true, scrollbar: true });
});
