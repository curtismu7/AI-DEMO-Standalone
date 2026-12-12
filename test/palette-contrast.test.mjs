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
  // Dark parity concerns declarations in each dark block, not tokens inherited from
  // :root. Audit resolves the inherited tokens separately for its contrast checks.
  const ownTokens = (rules) => new Map(rules.flatMap((rule) => rule.decls.filter((d) => d.prop.startsWith('--')).map((d) => [d.prop, d.value])));
  return { light, darks: darks.map((matched) => tokenMaps(matched).dark), darkOwns: darks.map(ownTokens) };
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
  // Selected Console aliases are component-owned; their three-theme contrast is audited below.
  ['--on-accent', '--accent', 'text'], ['--on-accent', '--accent-deep', 'text'],
  ['--on-accent-border', '--accent', 'ui'], ['--on-accent-border', '--accent-deep', 'ui'],
  ['--danger-text', '--accent-soft', 'text'],
  // the shell bar's focus ring is --on-box there (§2.4: --focus is 2.3:1 on navy, kept via .shell-bar :focus-visible)
  ['--on-box', '--box-dark', 'ui'],
  // the agent's outline (owner 2026-12-06): --lane-agent-line marks the agent in light mode, so unlike the other lanes it must hold 3:1
  ['--lane-agent-line', '--bg', 'ui'], ['--lane-agent-line', '--surface', 'ui'],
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

// The selected Console aliases live beside their controls, not in the versioned global sheet.
// Each root declaration must resolve through exactly the same light/system-dark/explicit-dark
// palette as the former global aliases: root aliases otherwise retain light values in system dark.
test('Console selected aliases preserve contrast in all three palettes without changing the global sheet', () => {
  const source = fs.readFileSync(SHEET, 'utf8');
  const { light, darks } = blockMap(source);
  assert.equal(light.has('--selected-prompt-bg'), false);
  assert.equal(light.has('--selected-prompt-border'), false);
  const parsed = parseCss(fs.readFileSync(path.join(ROOT, 'shared', 'agent-run', 'console.css'), 'utf8'), 'console.css');
  const aliases = parsed.rules.filter((r) => r.selector.split(',').some((s) => s.trim() === ':root'));
  assert.equal(aliases.length, 1, 'one :root group re-evaluates the aliases after either dark palette');
  const own = new Map(aliases.flatMap((r) => r.decls.filter((d) => d.prop.startsWith('--')).map((d) => [d.prop, d.value])));
  for (const name of ['--selected-prompt-bg', '--selected-prompt-border']) assert.ok(own.has(name), `missing ${name}`);
  const expected = new Map([['--selected-prompt-bg', '--info-bg'], ['--selected-prompt-border', '--status-info']]);
  for (const [label, theme] of [['light', light], ['system-dark', new Map([...light, ...darks[0]])], ['explicit-dark', new Map([...light, ...darks[1]])]]) {
    const tokens = new Map([...theme, ...own]);
    const bg = rgbOf(tokens.get('--selected-prompt-bg'), tokens);
    const border = rgbOf(tokens.get('--selected-prompt-border'), tokens);
    const text = rgbOf(tokens.get('--text'), tokens);
    const surface = rgbOf(tokens.get('--surface'), tokens);
    assert.deepEqual(bg, rgbOf(tokens.get(expected.get('--selected-prompt-bg')), tokens), label);
    assert.deepEqual(border, rgbOf(tokens.get(expected.get('--selected-prompt-border')), tokens), label);
    assert.ok(contrast(text, bg) >= MIN.text, `${label}: selected text ${contrast(text, bg).toFixed(2)}:1`);
    for (const [other, otherName] of [[surface, 'surface'], [bg, 'selection fill']]) {
      assert.ok(contrast(border, other) >= MIN.ui, `${label}: border on ${otherName} ${contrast(border, other).toFixed(2)}:1`);
    }
  }
});

// ---- mock parity: every token in the mock stylesheet resolves to the same value in the shared sheet ----
const MOCK_ONLY = new Set(['--control-bg', '--selected-prompt-bg', '--selected-prompt-border']); // control fallback; Console component-owned semantic aliases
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

// ---- criterion 26 (2026-12-06): Sequence lane strokes keep 3:1 on the Sequence background (--surface) in both themes ----
// shared/evidence/evidence.css mixes the pale lanes toward --text in the light theme (--sq-stroke-<lane> on .sq) and resets them to
// `initial` in both dark blocks, so the dark theme draws the lane colour itself. Lanes are decoration (the verdict never rests on colour),
// but a line the viewer follows must still be seen: 3:1, the non-text minimum.
const EVIDENCE = path.join(ROOT, 'shared', 'evidence', 'evidence.css');
const toLin = (c) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const fromLin = (v) => clamp(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055));
function toOklab([r, g, b]) {
  const [R, G, B] = [r, g, b].map(toLin);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function fromOklab([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [fromLin(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), fromLin(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), fromLin(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)];
}
// The lanes llm, api and database are color-mix(in oklab, ...) in the shared sheet, and the strokes mix those again in srgb: resolve the
// innermost mix first, in its own space, until none is left.
const C = String.raw`(#[0-9a-f]{3,8}|rgba?\([^()]*\)|[a-z]+)`;
const MIXES = new RegExp(String.raw`color-mix\(\s*in\s+(srgb|oklab)\s*,\s*${C}(?:\s+([0-9.]+)%)?\s*,\s*${C}(?:\s+[0-9.]+%)?\s*\)`, 'i');
function laneColour(value, tokens) {
  let v = resolveVars(value, tokens);
  for (let guard = 0; guard < 12; guard += 1) {
    const m = MIXES.exec(v);
    if (!m) break;
    const [A, B] = [parseColour(m[2]), parseColour(m[4])];
    if (!A || !B) return null;
    const w = m[3] === undefined ? 0.5 : parseFloat(m[3]) / 100;
    const out = m[1].toLowerCase() === 'oklab'
      ? fromOklab(toOklab(A).map((c, i) => c * w + toOklab(B)[i] * (1 - w)))
      : mix(A.slice(0, 3), B.slice(0, 3), w);
    v = v.slice(0, m.index) + `rgb(${out.join(',')})` + v.slice(m.index + m[0].length);
  }
  return parseColour(v.trim());
}
function strokeDecls(source) {
  const flat = source.replace(/\/\*[\s\S]*?\*\//g, '');
  // The same mixes apply to the Movie reel (.rl2) and its one-row strip (.rl2-strip): the current filmstrip card is outlined in its lane
  // stroke (reel decision 1), so the pale lanes stay visible on white; and to Topology's canvas (.tp-canvas), whose lit arrow is its sender's
  // lane stroke (mock v2 acceptance, 2026-12-06); and to Flow's canvas (.flow), whose arrows and box outlines are lane strokes too (kit round 3).
  const LIST = String.raw`\.sq,\s*\.rl2,\s*\.rl2-strip(?:,\s*\.tp-canvas)?(?:,\s*\.flow)?`;
  const SEL = String.raw`(?:\.sq|${LIST}|:is\(${LIST}\))`;
  const light = [...flat.matchAll(new RegExp(String.raw`(?:^|\})\s*(${SEL})\s*\{([^}]*)\}`, 'g'))].find((m) => m[2].includes('--sq-stroke-'));
  assert.ok(light, 'evidence.css: no .sq block with the light-theme --sq-stroke-* mixes');
  const decls = new Map([...light[2].matchAll(/(--sq-stroke-[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
  const resets = [new RegExp(String.raw`@media\s*\(prefers-color-scheme:\s*dark\)\s*\{\s*:root:not\(\[data-theme="light"\]\)\s*${SEL}\s*\{([^}]*)\}`), new RegExp(String.raw`:root\[data-theme="dark"\]\s*${SEL}\s*\{([^}]*)\}`)]
    .map((re) => re.exec(flat)?.[1] ?? null);
  return { decls, resets, selector: light[1], flat };
}

test('Sequence lane strokes hold 3:1 on --surface in both themes (criterion 26)', () => {
  const { light, darks } = blockMap(fs.readFileSync(SHEET, 'utf8'));
  const { decls, resets } = strokeDecls(fs.readFileSync(EVIDENCE, 'utf8'));
  const lanes = [...light.keys()].filter((k) => k.startsWith('--lane-') && !['--lane-lab', '--lane-neutral'].includes(k));
  assert.ok(lanes.length >= 17, `expected every evidence lane, got ${lanes.length}`);
  for (const [i, reset] of resets.entries()) {
    assert.ok(reset !== null, `evidence.css: dark block ${i} does not reset the Sequence strokes`);
    for (const name of decls.keys()) assert.match(reset, new RegExp(`${name}\\s*:\\s*initial\\s*;`), `dark block ${i} must reset ${name} to initial`);
  }
  const themes = [['light', light, true], ['media-dark', new Map([...light, ...darks[0]]), false], ['data-theme-dark', new Map([...light, ...darks[1]]), false]];
  for (const [label, tokens, mixed] of themes) {
    const surface = rgbOf(tokens.get('--surface'), tokens);
    for (const lane of lanes) {
      const stroke = `--sq-stroke-${lane.slice('--lane-'.length)}`;
      const value = mixed && decls.has(stroke) ? decls.get(stroke) : `var(${lane})`;
      const rgb = laneColour(value, tokens);
      assert.ok(rgb, `${label}: cannot resolve the Sequence stroke for ${lane} (${value})`);
      const c = contrast(rgb, surface);
      assert.ok(c >= 3, `${label}: the Sequence stroke for ${lane} is ${c.toFixed(2)}:1 on --surface, needs 3:1 (mix it toward --text in evidence.css)`);
    }
  }
});

test('the Movie reel current card uses the same 3:1 lane strokes (reel decision 1, criterion 26)', () => {
  const { selector, flat } = strokeDecls(fs.readFileSync(EVIDENCE, 'utf8'));
  assert.match(selector, /\.rl2\b/, 'the light-theme stroke mixes must apply under .rl2 (the reel)');
  assert.match(selector, /\.rl2-strip\b/, 'the light-theme stroke mixes must apply under .rl2-strip (the one-row strip)');
  const cur = [...flat.matchAll(/\.rl2-thumb\[aria-current="step"\]\s*\{([^}]*)\}/g)].map((m) => m[1]).join(';');
  assert.match(cur, /var\(--lane-stroke/, 'the current filmstrip card is outlined in --lane-stroke, not the raw lane colour');
  const reel = fs.readFileSync(path.join(ROOT, 'shared', 'evidence', 'MovieReel.jsx'), 'utf8');
  // a step takes its SENDER's lane in every view (owner, 2026-12-06)
  assert.match(reel, /"--lane-stroke": laneStroke\(h\.from\)/, "MovieReel sets --lane-stroke (the sender's) on each filmstrip card");
});

test("Topology's lit arrow uses the same 3:1 lane strokes (sender lane, mock v2 acceptance 2026-12-06)", () => {
  const { selector } = strokeDecls(fs.readFileSync(EVIDENCE, 'utf8'));
  assert.match(selector, /\.tp-canvas\b/, 'the light-theme stroke mixes must apply under .tp-canvas (Topology)');
});

// Kit round 3 (owner, 2026-12-06, "Fix both now"): Topology and Flow draw every arrow and every box outline in a lane stroke. Topology's canvas
// is --surface (the Sequence pairs above); Flow's is --flow-canvas (--surface-2 in light, a darker navy in dark), so its pairs are checked too.
test('Topology and Flow lane strokes hold 3:1 on their canvases in both themes (kit round 3)', () => {
  const { light, darks } = blockMap(fs.readFileSync(SHEET, 'utf8'));
  const { decls, selector } = strokeDecls(fs.readFileSync(EVIDENCE, 'utf8'));
  assert.match(selector, /\.flow\b/, 'the light-theme stroke mixes must apply under .flow (Flow)');
  const lanes = [...light.keys()].filter((k) => k.startsWith('--lane-') && !['--lane-lab', '--lane-neutral'].includes(k));
  const themes = [['light', light, true], ['media-dark', new Map([...light, ...darks[0]]), false], ['data-theme-dark', new Map([...light, ...darks[1]]), false]];
  for (const [label, tokens, mixed] of themes) {
    for (const canvas of ['--surface', '--flow-canvas']) {
      const bg = rgbOf(tokens.get(canvas), tokens);
      assert.ok(bg, `${label}: cannot resolve ${canvas}`);
      for (const lane of lanes) {
        const stroke = `--sq-stroke-${lane.slice('--lane-'.length)}`;
        const value = mixed && decls.has(stroke) ? decls.get(stroke) : `var(${lane})`;
        const rgb = laneColour(value, tokens);
        assert.ok(rgb, `${label}: cannot resolve the stroke for ${lane} (${value})`);
        const c = contrast(rgb, bg);
        assert.ok(c >= 3, `${label}: the stroke for ${lane} is ${c.toFixed(2)}:1 on ${canvas}, needs 3:1 (mix it toward --text in evidence.css)`);
      }
    }
  }
});

test('light theme: the agent outline is the darker --lane-agent-line (#a35800 fallback), at least 5:1 on white (owner, 2026-12-06)', () => {
  const { light } = blockMap(fs.readFileSync(SHEET, 'utf8'));
  const { decls } = strokeDecls(fs.readFileSync(EVIDENCE, 'utf8'));
  assert.match(decls.get('--sq-stroke-agent') || '', /^var\(--lane-agent-line,\s*#a35800\)$/);
  const rgb = laneColour(decls.get('--sq-stroke-agent'), light);
  assert.ok(rgb, 'cannot resolve --sq-stroke-agent');
  assert.ok(contrast(rgb, [255, 255, 255]) >= 5, 'the light agent outline must be at least 5:1 on white');
});

// Kit round 4 (owner, 2026-12-06): in dark mode the identity lane must not read as the agent. #ffa500 sat OKLab dE 0.043 and 12 deg of
// OKLCH hue from the agent's #ff9633, so dark --lane-idp moved to gold (#ffd23f: dE 0.143, 32 deg). Metric: Euclidean distance in OKLab
// (dE >= 0.10) AND OKLCH hue difference (>= 25 deg), in both dark blocks, for the agent fill and the agent outline (--lane-agent-line).
const oklch = (rgb) => { const [L, a, b] = toOklab(rgb); return { L, a, b, h: ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360 }; };
test('dark theme: the identity lane is clearly apart from the agent lane (OKLab dE >= 0.10 and hue >= 25 deg)', () => {
  const { light, darks } = blockMap(fs.readFileSync(SHEET, 'utf8'));
  for (const [i, dark] of darks.entries()) {
    const tokens = new Map([...light, ...dark]);
    const idp = oklch(laneColour('var(--lane-idp)', tokens));
    for (const agentTok of ['--lane-agent', '--lane-agent-line']) {
      const agent = oklch(laneColour(`var(${agentTok})`, tokens));
      const dE = Math.hypot(idp.L - agent.L, idp.a - agent.a, idp.b - agent.b);
      const dH = Math.abs(((idp.h - agent.h + 540) % 360) - 180);
      assert.ok(dE >= 0.1, `${DARK_SEL[i]}: --lane-idp is OKLab dE ${dE.toFixed(3)} from ${agentTok}, needs >= 0.10`);
      assert.ok(dH >= 25, `${DARK_SEL[i]}: --lane-idp is ${dH.toFixed(1)} deg of hue from ${agentTok}, needs >= 25`);
    }
  }
});

// Kit round 4, owner-approved 2026-12-06: the identity family keeps its order in both themes. --lane-mcp-as and --lane-authorize are the
// lighter siblings of --lane-idp (light #f2bd4d over #eda100; dark #ffe38a over #ffd23f). Metric: OKLab L of each sibling above idp's, and
// OKLab dE >= 0.055 from idp, so the identity provider and its authorization server stay apart (dark #ffc04d sat dE 0.048, and darker).
test('identity family: --lane-mcp-as and --lane-authorize are lighter than --lane-idp and distinct from it (OKLab dE >= 0.055), both themes', () => {
  const { light, darks } = blockMap(fs.readFileSync(SHEET, 'utf8'));
  const themes = [['light', light], ...darks.map((d, i) => [DARK_SEL[i], new Map([...light, ...d])])];
  for (const [label, tokens] of themes) {
    const idp = oklch(laneColour('var(--lane-idp)', tokens));
    for (const tok of ['--lane-mcp-as', '--lane-authorize']) {
      const sib = oklch(laneColour(`var(${tok})`, tokens));
      const dE = Math.hypot(idp.L - sib.L, idp.a - sib.a, idp.b - sib.b);
      assert.ok(sib.L > idp.L, `${label}: ${tok} (L ${sib.L.toFixed(3)}) must be lighter than --lane-idp (L ${idp.L.toFixed(3)})`);
      assert.ok(dE >= 0.055, `${label}: ${tok} is OKLab dE ${dE.toFixed(3)} from --lane-idp, needs >= 0.055`);
    }
  }
});
