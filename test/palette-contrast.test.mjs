// Final UI standard wave 1, hard gate 1 (spec 2026-11-29 §6a.1): the shared sheet's palette holds AA
// in both themes. Parses shared/standalone-ui.css (:root and both dark blocks), resolves var() and
// color-mix() with the checker's exported resolveVars/tokenMaps, and asserts the §2.3 PAIRS table.
// It FAILS on any colour token that is in neither PAIRS nor EXEMPT, asserts both dark blocks define
// the same values, and asserts every token in docs/final-ui-standard/assets/final-ui.css resolves to
// the same value in the shared sheet except MOCK_ONLY.
// Reconciled for wave 1 (tests owner): adds the guide §2.3 pairs #775 had not listed (ok text on ok-bg, the two
// dark-only control-bg pairs, beams and packet on --flow-canvas, on-accent on each literal gradient stop) and the
// §2.2 role-column claims (status text on its own tint); composites alpha over the page; counts a colour token as
// colour even when it does not resolve to one colour (rgba(), mixes with transparent), so no token slips past the
// unpaired check; checks mock parity in both dark contexts too; self-checks PAIRS on the mock.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCss, tokenMaps, resolveVars, parseColour, scanColourLiterals, contrast } from '../scripts/check-ui-patterns.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const SHEET = path.join(ROOT, 'shared', 'standalone-ui.css');
const MOCK = path.join(ROOT, 'docs', 'final-ui-standard', 'assets', 'final-ui.css');

// ---- tiny srgb color-mix resolver (the checker's parseColour does not mix) ----
const clamp = (v) => Math.min(255, Math.max(0, Math.round(v)));
function mix(a, b, pct) { // pct = weight of a, as a number 0..1 or a "25%" string
  const w = typeof pct === 'string' ? parseFloat(pct) / 100 : pct;
  const [aa, ba] = [a[3] ?? 1, b[3] ?? 1];
  const alpha = aa * w + ba * (1 - w);
  const rgb = [0, 1, 2].map((i) => clamp(alpha === 0 ? 0 : (a[i] * aa * w + b[i] * ba * (1 - w)) / alpha));
  return alpha >= 1 ? rgb : [...rgb, alpha];
}
function resolveColour(value, tokens) {
  // Resolve directly: the earlier `var(--probe, value)` wrapper stripped the closing paren of a flat rgb()/rgba()
  // value, so such tokens (--on-accent-border, --shadow-ink) never resolved and were silently skipped.
  let v = resolveVars(value.trim(), tokens);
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
    const a = parseColour(aTxt);
    const b = parseColour(right);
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

function colourTokens(map) {
  const out = {};
  for (const [k, v] of map) if (COLOUR_RE.test(v) || COLOUR_RE.test(String(resolveVars(`var(${k})`, map)))) out[k] = v;
  return out;
}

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
  ['--danger-text', '--accent-soft', 'text'],
  // the shell bar's focus ring is --on-box there (§2.4: --focus is 2.3:1 on navy, kept via .shell-bar :focus-visible)
  ['--on-box', '--box-dark', 'ui'],
  // §2.3 main table rows #775 had not listed
  ['--status-ok', '--ok-bg', 'text'], // ok text on ok-bg
  ['--text', '--control-bg', 'text', 'dark'], // text on control-bg (dark only: light leaves --control-bg unset)
  ['--muted', '--control-bg', 'text', 'dark'], // placeholder on control-bg (dark only)
  // §2.3 "Added pairs": beams and packet (info / ok / warn / deny) on --flow-canvas
  ['--flow-beam-seen', '--flow-canvas', 'ui'], ['--status-ok', '--flow-canvas', 'ui'],
  ['--status-warn', '--flow-canvas', 'ui'], ['--status-deny', '--flow-canvas', 'ui'],
  // §2.3 "Added pairs": on-accent on the gradient stops (the stops are literals, so --accent/--accent-deep alone do not prove them)
  ['--on-accent', 'stops:--accent-gradient', 'text'],
  // §2.2 role column claims: status text on its own tint (chips and notices)
  ['--status-info', '--info-bg', 'text'], ['--status-warn', '--warn-bg', 'text'], ['--status-deny', '--deny-bg', 'text'],
  // existing: body text on the page background (the body rule paints var(--bg-lab))
  ['--text-body', '--bg-lab', 'text'],
];
const MIN = { text: 4.5, ui: 3.0 };
const over = (fg, bg) => [0, 1, 2].map((i) => fg[i] * (fg[3] ?? 1) + bg[i] * (1 - (fg[3] ?? 1)));
const carriesColour = (value, map) => {
  if (value === undefined) return false;
  const r = resolveColour(value, map);
  return /\btransparent\b/i.test(r) || scanColourLiterals(r).length > 0;
};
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

// Exempt by this test's reading, not by the guide (guide §2.3 "Known exemptions" lists only disabled controls and
// --hairline). Reported by the todo test at the end for the owner to confirm or pair.
const PENDING_OWNER = new Set([
  '--on-accent-border', // pre-existing rgba() ring "drawn on the accent"; no shared rule reads it today. It was skipped (not
  //                       exempted) before the resolver fix above, so it surfaced here.
]);

function audit(themeMap, label, { dark = false, pairsOnly = false } = {}) {
  const seen = new Map();
  for (const [k, v] of themeMap) {
    if (NON_COLOUR.test(k)) continue;
    if (GRADIENT.test(k)) { seen.set(k, 'gradient'); continue; }
    const rgb = rgbOf(v, themeMap);
    // not one colour: still a colour token when its resolved value carries a colour literal or transparent
    // (an rgba() that did not resolve, a mix with transparent, an oklab mix); spacing, easing and % values do not
    if (!rgb) { if (carriesColour(v, themeMap)) seen.set(k, 'colour'); continue; }
    seen.set(k, rgb);
  }
  // 1. every PAIRS entry holds AA (alpha composited over the page --bg)
  const page = rgbOf(themeMap.get('--bg') ?? '#ffffff', themeMap) ?? [255, 255, 255];
  for (const [fgName, bgName, kind, themes] of PAIRS) {
    if (themes === 'dark' && !dark) continue;
    // the mock self-check skips pairs whose tokens the mock does not define (shared-only tokens such as --bg-lab)
    if (pairsOnly && ![fgName, bgName.replace(/^stops:/, '')].every((t) => themeMap.has(t))) continue;
    const fg = rgbOf(themeMap.get(fgName) ?? '', themeMap);
    let bgs;
    if (bgName.startsWith('stops:')) {
      const g = themeMap.get(bgName.slice(6));
      bgs = g === undefined ? [] : scanColourLiterals(resolveColour(g, themeMap)).map((l) => l.rgb);
      assert.ok(bgs.length >= 2 && bgs.every(Boolean), `${label}: cannot read the colour stops of ${bgName.slice(6)}`);
    } else {
      bgs = [rgbOf(themeMap.get(bgName) ?? '', themeMap)];
    }
    assert.ok(fg && bgs.every(Boolean), `${label}: cannot resolve ${fgName} on ${bgName}`);
    for (const bgRaw of bgs) {
      const bg = over(bgRaw, page);
      const c = contrast(over(fg, bg), bg);
      assert.ok(c >= MIN[kind], `${label}: ${fgName} on ${bgName} is ${c.toFixed(2)}:1, needs ${MIN[kind]}:1 (${kind})`);
    }
  }
  if (pairsOnly) return seen;
  // 2. no unpaired colour token: everything seen must be in PAIRS (either side), TRANSITIVE, EXEMPT, or a gradient
  const paired = new Set(PAIRS.flat().filter((n) => n.startsWith('--')));
  for (const [k] of seen) {
    if (paired.has(k) || TRANSITIVE.has(k) || KNOWN_EXEMPT.has(k) || PENDING_OWNER.has(k) || GRADIENT.test(k)) continue;
    assert.fail(`${label}: colour token ${k} is in neither PAIRS nor EXEMPT — add the pair it must hold or exempt it in the spec`);
  }
  return seen;
}

test('light theme: every PAIRS pair holds AA; no unpaired colour token', () => {
  const { light } = blockMap(fs.readFileSync(SHEET, 'utf8'));
  audit(light, 'light');
});

for (const at of ['media-dark', 'data-theme-dark']) {
  test(`${at}: PAIRS hold AA; no unpaired colour token`, () => {
    const { light, darks } = blockMap(fs.readFileSync(SHEET, 'utf8'));
    const idx = at === 'media-dark' ? 0 : 1;
    audit(new Map([...light, ...darks[idx]]), at, { dark: true });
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
test('mock stylesheet tokens match the shared sheet (except MOCK_ONLY)', () => {
  const shared = blockMap(fs.readFileSync(SHEET, 'utf8')).light;
  const mockParsed = parseCss(fs.readFileSync(MOCK, 'utf8'), 'final-ui.css');
  const mockRoot = mockParsed.rules.find((r) => r.selector.trim() === ':root');
  for (const d of mockRoot.decls) {
    if (!d.prop.startsWith('--')) continue;
    if (MOCK_ONLY.has(d.prop)) continue;
    assert.ok(shared.has(d.prop), `mock defines ${d.prop} but the shared sheet does not`);
    const mv = resolveVars(d.value, shared);
    const sv = resolveVars(shared.get(d.prop), shared);
    const norm = (x) => x.replace(/\s+/g, '').toLowerCase();
    assert.equal(norm(mv), norm(sv), `mock ${d.prop}=${d.value} != shared ${shared.get(d.prop)}`);
  }
});

// ---- added in reconciliation: guide §6a item 1 asks for these too ----

test('mock stylesheet tokens match the shared sheet in both dark contexts too', () => {
  const s = blockMap(fs.readFileSync(SHEET, 'utf8'));
  const m = blockMap(fs.readFileSync(MOCK, 'utf8'));
  const norm = (x) => x.replace(/\s+/g, '').toLowerCase();
  const diffs = [];
  DARK_SEL.forEach((sel, i) => {
    const sMap = new Map([...s.light, ...s.darks[i]]);
    const mMap = new Map([...m.light, ...m.darks[i]]);
    for (const k of [...m.darks[i].keys()].sort()) {
      if (!sMap.has(k)) { diffs.push(`${sel} ${k}: mock=${m.darks[i].get(k)} shared=(unset)`); continue; }
      const mv = resolveVars(mMap.get(k), mMap);
      const sv = resolveVars(sMap.get(k), sMap);
      if (norm(mv) === norm(sv)) continue;
      const [mc, sc] = [rgbOf(mv, mMap), rgbOf(sv, sMap)];
      if (mc && sc && mc.every((c, j) => Math.abs(c - sc[j]) <= 1)) continue; // same colour, written differently
      diffs.push(`${sel} ${k}: mock=${mv} shared=${sv}`);
    }
  });
  assert.deepEqual(diffs, []);
});

test('MOCK_ONLY is exactly the guide-allowed --control-bg, and light --control-bg is unset or equals light --surface', () => {
  assert.deepEqual([...MOCK_ONLY], ['--control-bg']);
  const { light } = blockMap(fs.readFileSync(SHEET, 'utf8'));
  if (light.has('--control-bg')) {
    assert.deepEqual(rgbOf(light.get('--control-bg'), light), rgbOf(light.get('--surface'), light),
      'guide §2.2: do not add a light --control-bg unless it equals light --surface');
  }
});

test('self-check: PAIRS hold on the normative mock stylesheet, so a failure above is the shared sheet, not the table', () => {
  const m = blockMap(fs.readFileSync(MOCK, 'utf8'));
  audit(m.light, 'mock light', { pairsOnly: true });
  m.darks.forEach((d, i) => audit(new Map([...m.light, ...d]), `mock ${DARK_SEL[i]}`, { dark: true, pairsOnly: true }));
});

test('every new §2.3 pair token is defined in the shared sheet (no pair silently skipped)', () => {
  const { light, darks } = blockMap(fs.readFileSync(SHEET, 'utf8'));
  const dark = new Map([...light, ...darks[0]]);
  const missing = PAIRS.flatMap(([fg, bg, , themes]) => [fg, bg.replace(/^stops:/, '')].map((t) => [t, themes]))
    .filter(([t, themes]) => !(themes === 'dark' ? dark : light).has(t)).map(([t]) => t);
  assert.deepEqual([...new Set(missing)], []);
});

// The guide (§2.3 "Known exemptions") names only disabled controls and --hairline. Every other exemption here is a
// test author's reading (#775's TRANSITIVE entries that no paired token actually reads, and PENDING_OWNER), so it is
// reported as a todo for the owner to confirm or pair, never silently passed.
test('owner to confirm: exemptions beyond guide §2.3', { todo: 'owner decision: confirm or pair these' }, () => {
  const { light, darks } = blockMap(fs.readFileSync(SHEET, 'utf8'));
  const maps = [light, ...darks.map((d) => new Map([...light, ...d]))];
  const paired = new Set(PAIRS.flatMap(([fg, bg]) => [fg, bg.replace(/^stops:/, '')]));
  const reads = new Set();
  const walk = (map, t, seen = new Set()) => {
    for (const mm of String(map.get(t) ?? '').matchAll(/var\(\s*(--[\w-]+)/g)) if (!seen.has(mm[1])) { seen.add(mm[1]); reads.add(mm[1]); walk(map, mm[1], seen); }
  };
  for (const map of maps) for (const t of paired) walk(map, t);
  const GUIDE = new Set(['--hairline', '--accent-inactive', '--accent-inactive-gradient']);
  const OWNER_APPROVED = /^--(?:lane-|dg-)/; // evidence lanes (owner 2026-11-08) and diagram stripes (owner 2026-11-03)
  const extra = [...TRANSITIVE, ...PENDING_OWNER, ...KNOWN_EXEMPT]
    .filter((t) => !GUIDE.has(t) && !OWNER_APPROVED.test(t) && !paired.has(t) && !reads.has(t))
    .filter((t) => maps.some((m) => carriesColour(m.get(t), m)))
    .sort();
  assert.deepEqual(extra, []);
});
