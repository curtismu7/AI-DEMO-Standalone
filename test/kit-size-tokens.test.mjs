// Kit round 6, A0 (docs/HANDOFF-2026-12-07-consumer-agent-ui.md): type size, radius and spacing in the shared sheets
// come from the --fs-*, --r-* and --s-* tokens, so one edit to shared/standalone-ui.css reaches every lab, and the
// conversion changed no computed value (the codemod only swaps a literal for a token of exactly that value).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { tokenize, expand, readTokens, SHARED_SHEET } from '../scripts/tokenize-sizes.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const KIT_SHEETS = [
  'shared/standalone-ui.css',
  'shared/agent-run/agent-run.css',
  'shared/agent-run/ping-spinner.css',
  'shared/top-menu/top-menu.css',
  'shared/evidence/evidence.css',
  'shared/story/story.css',
];
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const tokens = readTokens();

test('the codemod swaps only exact token values, per property family', () => {
  const t = readTokens(':root {\n  --fs-sm: 0.875rem; --r-sm: 6px; --s-2: 8px; --s-3: 12px;\n}\n');
  assert.equal(tokenize('.a { font-size: 0.875rem; }', t), '.a { font-size: var(--fs-sm); }');
  assert.equal(tokenize('.a { border-radius: 6px; padding: 8px 12px; }', t), '.a { border-radius: var(--r-sm); padding: var(--s-2) var(--s-3); }');
  assert.equal(tokenize('.a { gap: 8px; margin-top: calc(100% - 12px); }', t), '.a { gap: var(--s-2); margin-top: calc(100% - var(--s-3)); }');
  // never touched: another family, a negative value, another unit, a var() fallback, a custom property, a near value
  for (const css of ['.a { width: 8px; }', '.a { margin: -8px; }', '.a { padding: 0.5rem; }', '.a { padding: var(--x, 8px); }',
    ':root { --x: 8px; }', '.a { font-size: 0.8755rem; }', '.a { border-radius: 8px; }', '.a { font-size: 6px; }', '.a { padding: 18px; }']) {
    assert.equal(tokenize(css, t), css, css);
  }
  // a comment between declarations hides nothing and survives
  assert.equal(tokenize('.a { /* note */ padding: 8px; }', t), '.a { /* note */ padding: var(--s-2); }');
});

test('every kit sheet is converted: the codemod finds nothing left to swap', () => {
  for (const f of KIT_SHEETS) {
    const css = read(f);
    const after = tokenize(css, tokens);
    const left = css.split('\n').filter((l, n) => l !== after.split('\n')[n]);
    assert.deepEqual(left, [], `${f}: literal sizes that have a token (run node scripts/tokenize-sizes.mjs --write ${f})`);
  }
});

test('the conversion keeps every value: expanding the tokens back gives the same sheet', () => {
  for (const f of KIT_SHEETS) {
    const flat = expand(read(f), tokens);
    assert.equal(expand(tokenize(flat, tokens), tokens), flat, f);
  }
});

test('every size token a kit sheet reads is defined once in shared/standalone-ui.css, with a px or rem value', () => {
  const sheet = fs.readFileSync(SHARED_SHEET, 'utf8');
  for (const f of KIT_SHEETS) {
    for (const [, name] of read(f).matchAll(/var\((--(?:fs|r|s)-[\w-]+)\)/g)) {
      assert.ok(tokens.byName.has(name), `${f} reads ${name}, which the shared sheet does not define`);
      assert.match(tokens.byName.get(name), /^\d*\.?\d+(?:px|rem)$/, name);
      assert.equal(sheet.match(new RegExp(`${name}\\s*:`, 'g')).length, 1, `${name} defined once (no theme override)`);
    }
  }
});

test('the existing token values are unchanged and the half steps sit between them', () => {
  const want = {
    '--fs-xs': '0.8125rem', '--fs-sm': '0.875rem', '--fs-md': '1rem', '--fs-lg': '1.2rem', '--fs-xl': '1.44rem', '--fs-2xl': '1.728rem',
    '--s-1': '4px', '--s-2': '8px', '--s-3': '12px', '--s-4': '16px', '--s-5': '24px', '--s-6': '32px', '--s-7': '48px',
    '--r-sm': '6px', '--r-md': '10px', '--r-lg': '14px', '--r-pill': '999px',
    '--s-0h': '2px', '--s-1h': '6px', '--s-2h': '10px', '--r-2xs': '2px', '--r-xs': '4px', '--r-smd': '8px',
  };
  for (const [name, value] of Object.entries(want)) assert.equal(tokens.byName.get(name), value, name);
});

// A2 review item 9 (2026-12-07): consumer.css is tokens only. Every size is a shared token or one named --ca-* layout token, defined once
// in the sheet's :root block. Allowed literals: border and outline widths, and @media breakpoints (var() cannot go there).
// Regression: a consumer dock cannot override the shared floating geometry or remove its movement controls.
test('consumer.css: the consumer panel leaves floating geometry to the placement kit', () => {
  const css = fs.readFileSync(new URL('../shared/agent-run/consumer.css', import.meta.url), 'utf8');
  const dock = /\.ca\[data-view="panel"\] \.agentcol\s*\{([^}]*)\}/.exec(css)?.[1] || '';
  assert.ok(dock.includes('position: static'));
  const floating = /\.ca\[data-view="panel"\] \.agentcol\.agentcol--floating\s*,\s*\.ca\[data-view="clean"\] \.agentcol\.agentcol--floating\s*\{([^}]*)\}/s.exec(css)?.[1] || '';
  assert.ok(floating.includes('position: fixed') && floating.includes('width: var(--ca-panel-w)'));
  assert.ok(css.includes('.site-panel:has(.agentcol-home:empty) { right: auto; left: var(--s-5); height: auto; min-height: 0; overflow: visible; }'),
    'keep recovery controls at the opposite corner so the floating assistant cannot cover them');
  assert.ok(css.includes('.site:has(> .site-panel[hidden] .agentcol-home:empty) > .site-launcher { right: auto; left: var(--s-5); }'),
    'closing only the docked panel must not bury the reopen launcher underneath the floating assistant');
  assert.ok(css.includes('.site-panel .agentcol-away { position: static; width: 100%; }'));
  assert.ok(css.includes('.site-panel .agentcol-slot { position: static; width: 100%; height: var(--ca-panel-h); }'));
  assert.ok(css.includes('.site:has(> .site-panel:not([hidden]) .agentcol-home:empty) { padding-right: 0; }'),
    'reclaim the panel reservation without a nested :has(), which Chromium rejects');
  const phone = /@media \(max-width: 599px\)\s*\{([^}]*)\}/.exec(css)?.[1] || '';
  assert.deepEqual([...phone.matchAll(/\.ca\[data-view="(?:panel|clean)"\] \.agentcol__tools(?=\s*[,{])/g)].length, 2);
  assert.ok(phone.includes('display: none'));
});

test('consumer.css: no literal px outside its --ca-* token block (borders, outlines and breakpoints excepted)', () => {
  const css = fs.readFileSync(new URL('../shared/agent-run/consumer.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const body = css.replace(/:root\s*\{[^}]*\}/, '');
  const bad = [];
  for (const m of body.matchAll(/([\w-]+)\s*:\s*([^;{}]*?\d+px[^;{}]*)[;}]/g)) {
    const [, prop, value] = m;
    if (/^(?:border(?:-[\w-]+)?|outline(?:-offset)?)$/.test(prop)) continue;
    if (/^(?:min|max)-(?:width|height)$/.test(prop) && /^\s*\d+px\s*$/.test(value) && /@media[^{]*$/.test(body.slice(0, m.index))) continue;
    bad.push(`${prop}: ${value.trim()}`);
  }
  assert.deepEqual(bad, []);
  const block = (/:root\s*\{([^}]*)\}/.exec(css) || [])[1] || '';
  for (const t of body.matchAll(/var\((--ca-[\w-]+)\)/g)) assert.ok(block.includes(`${t[1]}:`), `${t[1]} is defined in the :root block`);
});
