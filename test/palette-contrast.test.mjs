// Final UI standard wave 1, hard gate 1 (spec 2026-11-29 §6a.1): the shared sheet's palette holds AA
// in both themes. Parses shared/standalone-ui.css (:root and both dark blocks), resolves var() and
// color-mix() with the checker's exported resolveVars/tokenMaps, and asserts the §2.3 PAIRS table.
// It FAILS on any colour token that is in neither PAIRS nor EXEMPT, asserts both dark blocks define
// the same values, and asserts every token in docs/final-ui-standard/assets/final-ui.css resolves to
// the same value in the shared sheet except MOCK_ONLY.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCss, tokenMaps, resolveVars, parseColour, contrast } from '../scripts/check-ui-patterns.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const SHEET = path.join(ROOT, 'shared', 'standalone-ui.css');
const MOCK = path.join(ROOT, 'docs', 'final-ui-standard', 'assets', 'final-ui.css');

// ---- tiny srgb color-mix resolver (the checker's parseColour does not mix) ----
const clamp = (v) => Math.min(255, Math.max(0, Math.round(v)));
function mix(a, b, pct) { // pct = weight of a, as a number 0..1 or a "25%" string
  const w = typeof pct === 'string' ? parseFloat(pct) / 100 : pct;
  return a.map((c, i) => clamp(c * w + b[i] * (1 - w)));
}
function resolveColour(value, tokens) {
  let v = resolveVars(`var(--probe, ${value.trim()})`, tokens);
  const unwrapped = /^var\(--probe,\s*([\s\S]*)\)\s*$/.exec(v);
  v = unwrapped && unwrapped[1].includes('var(--probe') === false ? unwrapped[1] : resolveVars(value, tokens);
  // Rewrite innermost color-mix(in srgb, C1 [p%]?, C2) -> rgb(), repeatedly (C may be rgb() from an earlier pass).
  const MIX = /color-mix\(\s*in\s+srgb\s*,\s*(.*?)\)/i;
  for (let guard = 0; guard < 24; guard += 1) {
    const outer = MIX.exec(v);
    if (!outer) break;
    const body = outer[1];
    // split body into two colours on the LAST top-level comma; the first part may carry "C1 p%"
    const depth = { n: 0 };
    const commas = [];
    for (let i = 0; i < body.length; i += 1) {
      const c = body[i];
      if (c === '(') depth.n += 1;
      else if (c === ')') depth.n -= 1;
      else if (c === ',' && depth.n === 0) commas.push(i);
    }
    if (commas.length < 1) return v;
    const last = commas[commas.length - 1];
    const left = body.slice(0, last).trim();
    const right = body.slice(last + 1).trim();
    let pct = 0.5; // omitted percentage = 50/50
    let aTxt = left;
    const pm = /\s+([0-9.]+)%$/.exec(left);
    if (pm) { pct = parseFloat(pm[1]) / 100; aTxt = left.slice(0, pm.index).trim(); }
    const alpha = (txt) => {
      if (/^transparent$/i.test(txt.trim())) return [0, 0, 0, 0];
      const c = parseColour(txt);
      if (c && c.length === 3) c.push(1);
      return c;
    };
    const a = alpha(aTxt);
    const b = alpha(right);
    if (!a || !b) return v;
    v = v.slice(0, outer.index) + `rgb(${mix(a, b, pct).join(',')})` + v.slice(outer.index + outer[0].length);
  }
  return v;
}
const rgbOf = (value, tokens) => parseColour(resolveColour(value, tokens));

// ---- extract the :root block and each dark block as separate token maps ----
const DARK_SEL = [':root:not([data-theme="light"])', ':root[data-theme="dark"]'];
function blockMap(source) {
  const parsed = parseCss(source, 'standalone-ui.css');
  const rules = parsed.rules.filter((r) => /:\s*root/.test(r.selector));
  // split comma-group selectors so ":root[data-theme=dark], :root:not(...)" counts for both
  const splitRules = rules.flatMap((r) => r.selector.split(',').map((sel) => ({ ...r, selector: sel.trim() })));
  const plainRoots = splitRules.filter((r) => r.selector === ':root');
  assert.ok(plainRoots.length >= 1, 'no plain :root block found');
  const light = tokenMaps(plainRoots).light;
  const darks = DARK_SEL.map((sel) => splitRules.filter((r) => r.selector === sel));
  darks.forEach((matched, i) => assert.ok(matched.length >= 1, `dark block missing: ${DARK_SEL[i]}`));
  const others = splitRules.filter((r) => r.selector !== ':root' && !DARK_SEL.includes(r.selector));
  assert.equal(others.length, 0, `unexpected :root-scoped block(s): ${[...new Set(others.map((r) => r.selector))].join(', ')}`);
  return { light, darks: darks.map((matched) => tokenMaps(matched).dark) };
}

const COLOUR_RE = /#|rgb|hsl|color-mix|light-dark/;

// ---- §2.3 PAIRS: [fg, bg, kind] with the spec's informational numbers as a floor-of-truth sanity bound ----
const PAIRS = [
  ['--text', '--surface', 'text'], ['--text-body', '--surface', 'text'], ['--muted', '--surface', 'text'],
  ['--link', '--surface', 'text'], ['--accent-line', '--surface', 'text'], ['--danger-text', '--surface', 'text'],
  ['--status-ok', '--surface', 'text'], ['--status-warn', '--surface', 'text'], ['--status-info', '--surface', 'text'],
  ['--accent-line', '--surface-2', 'text'], ['--muted', '--surface-2', 'text'], ['--status-warn', '--surface-2', 'text'],
  ['--text', '--ok-bg', 'text'], ['--text', '--warn-bg', 'text'], ['--text', '--info-bg', 'text'], ['--text', '--deny-bg', 'text'],
  ['--text-body', '--ok-bg', 'text'], ['--text-body', '--warn-bg', 'text'], ['--text-body', '--info-bg', 'text'], ['--text-body', '--deny-bg', 'text'],
  ['--on-box-line', '--box-dark', 'text'], ['--on-box-mock', '--box-dark', 'text'], ['--on-box-real', '--box-dark', 'text'],
  ['--border', '--surface', 'ui'], ['--focus', '--surface', 'ui'],
  ['--on-box', '--box-dark', 'text'], ['--on-box', '--box-blue', 'text'], ['--on-box', '--box-grey', 'text'], ['--on-box', '--box-red', 'text'],
  ['--text', '--bg', 'text'], ['--muted', '--bg', 'text'],
  ['--on-accent', '--accent', 'text'], ['--on-accent', '--accent-deep', 'text'],
  ['--on-accent-border', '--accent', 'ui'], ['--on-accent-border', '--accent-deep', 'ui'],
  ['--danger-text', '--accent-soft', 'text'],
  // the shell bar's focus ring is --on-box there (§2.4: --focus is 2.3:1 on navy, kept via .shell-bar :focus-visible)
  ['--on-box', '--box-dark', 'ui'],
];
const MIN = { text: 4.5, ui: 3.0 };
const KNOWN_EXEMPT = new Set([
  '--hairline', // decorative only (spec §2.3)
  // phone-standard wallpapers and device colours (shared/phone): decorative imagery in both themes
  '--phone-wall-1', '--phone-wall-2', '--phone-wall-3',
  // evidence lanes (owner-approved 2026-11-08): used on borders, strokes and tile rings behind --text labels, never as text colour
  '--lane-browser', '--lane-page', '--lane-hitl', '--lane-agent', '--lane-a2a', '--lane-mcp', '--lane-gateway', '--lane-privilege', '--lane-credentials', '--lane-idp', '--lane-mcp-as', '--lane-authorize', '--lane-bff', '--lane-registry', '--lane-lab', '--lane-neutral', '--lane-llm', '--lane-api', '--lane-database',
  // diagram stripe/box colours (owner-approved 2026-11-03): stripes and fills behind --text/--on-box labels, never text themselves
  '--dg-dark', '--dg-blue', '--dg-green', '--dg-red', '--dg-grey', '--dg-amber', '--dg-stripe',
  '--box-blue', '--box-grey', '--box-red',
]);

// Tokens that carry colour but are exempt from PAIRS (paired transitively, non-colour, or gradient stops asserted via --on-accent below).
const TRANSITIVE = new Set(['--accent-soft', '--accent-inactive-gradient', '--accent-inactive', '--primary-edge', '--status-deny', '--bg-lab', '--shadow-ink', '--flow-beam-idle', '--flow-beam-seen', '--flow-canvas', '--flow-glow', '--shell-edge', '--node-rest', '--control-bg']);
const NON_COLOUR = /^--(?:font|fs|w-|lh-|s-|r-|t-|z-|ease|hop|shadow-1$)/;
const GRADIENT = /^--.*gradient$/;

function audit(themeMap, label) {
  const seen = new Map();
  for (const [k, v] of themeMap) {
    if (NON_COLOUR.test(k)) continue;
    if (GRADIENT.test(k)) { seen.set(k, 'gradient'); continue; }
    if (KNOWN_EXEMPT.has(k)) continue; // decorative-only tokens are outside the gate entirely
    const rgb = rgbOf(v, themeMap);
    if (!rgb) {
      const resolved = resolveColour(v, themeMap);
      // a token that still carries a var() chain or an unparseable colour is a gate failure, not a skip:
      // the "no unpaired colour token" guarantee only holds when every colour token resolves.
      if (/#|rgba?\(|hsla?\(|color-mix/i.test(resolved)) assert.fail(`${label}: colour token ${k} (${v.trim().slice(0, 60)}) does not resolve to a colour`);
      continue; // genuinely not a colour (spacing, easing, a %)
    }
    seen.set(k, rgb);
  }
  // 1. every PAIRS entry holds AA
  for (const [fgName, bgName, kind] of PAIRS) {
    const fg = rgbOf(themeMap.get(fgName), themeMap);
    const bg = rgbOf(themeMap.get(bgName), themeMap);
    assert.ok(fg && bg, `${label}: cannot resolve ${fgName} on ${bgName}`);
    const c = contrast(fg, bg);
    assert.ok(c >= MIN[kind], `${label}: ${fgName} on ${bgName} is ${c.toFixed(2)}:1, needs ${MIN[kind]}:1 (${kind})`);
  }
  // 2. no unpaired colour token: everything seen must be in PAIRS (either side), TRANSITIVE, EXEMPT, or a gradient
  const paired = new Set(PAIRS.flat().filter((n) => n.startsWith('--')));
  for (const [k] of seen) {
    if (paired.has(k) || TRANSITIVE.has(k) || KNOWN_EXEMPT.has(k) || GRADIENT.test(k)) continue;
    assert.fail(`${label}: colour token ${k} is in neither PAIRS nor EXEMPT — add the pair it must hold or exempt it in the spec`);
  }
  return seen;
}

test('all five chip states have contrast on their tint', () => {
  for (const theme of ['light', 'dark']) {
    const { light, darks } = blockMap(fs.readFileSync(SHEET, 'utf8'));
    const tokens = theme === 'light' ? light : new Map([...light, ...darks[0]]);
    const tone = { ok: ['--status-ok', '--ok-bg'], deny: ['--status-deny', '--deny-bg'], wait: ['--status-warn', '--warn-bg'], info: ['--status-info', '--info-bg'], neutral: ['--text', '--surface-2'] };
    for (const [name, [fg, bg]] of Object.entries(tone)) {
      const ratio = contrast(rgbOf(tokens.get(fg), tokens), rgbOf(tokens.get(bg), tokens));
      assert.ok(ratio >= 4.5, `${theme} ${name}: ${fg} on ${bg} is ${ratio.toFixed(2)}:1`);
    }
  }
});

test('light theme: every PAIRS pair holds AA; no unpaired colour token', () => {
  const { light } = blockMap(fs.readFileSync(SHEET, 'utf8'));
  audit(light, 'light');
});

for (const at of ['media-dark', 'data-theme-dark']) {
  test(`${at}: PAIRS hold AA; no unpaired colour token`, () => {
    const { light, darks } = blockMap(fs.readFileSync(SHEET, 'utf8'));
    const idx = at === 'media-dark' ? 0 : 1;
    audit(new Map([...light, ...darks[idx]]), at);
  });
}

test('both dark blocks define the same values', () => {
  const source = fs.readFileSync(SHEET, 'utf8');
  const { darks } = blockMap(source);
  const [a, b] = darks.map((m) => Object.fromEntries(m));
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) assert.equal(a[k], b[k], `dark blocks disagree on ${k}: ${JSON.stringify([a[k], b[k]])}`);
});

// ---- mock parity: every token in the mock stylesheet resolves to the same value in the shared sheet ----
const MOCK_ONLY = new Set(['--control-bg']); // mock sets a light value; the shared sheet deliberately leaves light --control-bg unset (falls back to --surface)
for (const theme of ['light', 'dark']) {
  test(`mock stylesheet tokens match the shared sheet, ${theme} (except MOCK_ONLY)`, () => {
    const blocks = blockMap(fs.readFileSync(SHEET, 'utf8'));
    const shared = theme === 'light' ? blocks.light : new Map([...blocks.light, ...blocks.darks[0]]);
    const mockParsed = parseCss(fs.readFileSync(MOCK, 'utf8'), 'final-ui.css');
    const mockRules = mockParsed.rules.filter((r) => /:\s*root/.test(r.selector));
    const mockRoots = theme === 'light' ? mockRules.filter((r) => r.selector.trim() === ':root') : mockRules.filter((r) => r.selector.trim() !== ':root');
    for (const root of mockRoots) {
      for (const d of root.decls) {
        if (!d.prop.startsWith('--')) continue;
        if (MOCK_ONLY.has(d.prop)) continue;
        assert.ok(shared.has(d.prop), `mock defines ${d.prop} but the shared sheet does not`);
        const mv = resolveVars(d.value, shared);
        const sv = resolveVars(shared.get(d.prop), shared);
        const norm = (x) => x.replace(/\s+/g, '').toLowerCase();
        assert.equal(norm(mv), norm(sv), `mock ${d.prop}=${d.value} != shared ${shared.get(d.prop)}`);
      }
    }
  });
}
