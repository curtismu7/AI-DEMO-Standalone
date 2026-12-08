#!/usr/bin/env node
/**
 * Static UI pattern check for the standalone -LAB apps, per PAGE, with an allowlist and mutation tests.
 * Mirrors AI-DEMO2's demo_api_ui/scripts/check-ui-patterns.mjs (the model) against the patterns in
 * shared/STANDALONE-UI-PATTERNS.md and the rulebook (STANDALONE-RULES.md). Plain Node ESM, no dependencies,
 * no browser, no network: it only reads files.
 *
 * A PAGE is what a visitor can open in one app:
 *   - every served .html file that has its own markup (public/foo.html), and
 *   - for a Vite/React single-page app (web/index.html with <div id="root"> and a module script): every VIEW the
 *     app switches between. Views are found in the entry (main.jsx) or in the component it mounts, from a route
 *     table ([id, label, View] / {id, View} / {"/path": View}), a conditional (`tab === "x" && <X/>`), or a
 *     path/hash ternary chain. An app whose views cannot be found is one page named "index".
 *   The page's markup is the app chrome (everything the entry imports that is not a view) plus the view and what
 *     it imports; its CSS is every stylesheet those files import (following @import) plus <style> blocks and
 *     inline style attributes. Vendored shared components (floating-dialog, evidence, return-link, hop-detail,
 *     shelf-link) are not judged: they are pinned byte for byte by their own checks.
 *   P9 and H2 are judged on the RENDER FOREST, not on the flat list of written elements: fragments are real nodes,
 *     JSX handed over as an attribute (`render={() => <b/>}`) renders at its host element, and every component use site
 *     (same file, or imported from under the app root) is expanded into what that component returns. See the
 *     "render forest" section below and section 11 of shared/STANDALONE-UI-PATTERNS.md for the assumptions.
 *
 * Rules (stable ids; status PASS / DRIFT / WARN / INFO; DRIFT is what an enforced page may not have):
 *   P1  app shell: exactly one shell-bar (or InspectorShell) and one page header, styled
 *   P2  simulation banner is the FIRST content element, has text, and is not a hardcoded "live" (or the page renders the shared <ModeModal>, which replaces it)
 *   P3  page content sits in <main> inside a centred max-width frame
 *   P4  cards: bordered, token top edge (accent edge optional)
 *   P6  inspector layout (Tester tier): three parts when used
 *   P7  chips: text + a semantic tone from tokens, never colour alone
 *   P9  exactly ONE primary button per view state, judged where components are used (a dialog is its own state)
 *       (a page with no primary passes when its only buttons are a notice's own one recovery button,
 *       or when they come from the imported chat kit, whose Send is the view's primary under rule 31)
 *   P10 button colours read only the shared tokens and resolve to the fixed Ping Red gradient
 *   P11 every modal is a FloatingDialog (advisory)
 *   H1  exactly one h1 and one main landmark
 *   H2  headings do not skip levels, in render order through child components (advisory)
 *   H3  no inline style colours, font-size, or hardcoded hex in markup attributes
 *   T1  theme tokens only: no colour literals in the app's own CSS outside token definitions; no purple hues
 *   T2  font-size floor 10px
 *   T3  dark and light both defined
 *   T4  one palette: no literal colour on a palette token (--bg, --surface*, --panel*, --card*, --th-bg-*, --muted, --border, --text*,
 *       --control-bg, *-dk/-dark surface names) or on the html/body/#root background in own CSS; read or alias the shared tokens
 *       (advisory until the labs are migrated)
 *   A1  buttons, links and form controls have an accessible name
 *   A2  no outline:none without a replacement focus style
 *   A3  every img has alt
 *   Y1  auto Story (2026-12-07): once a lab vendors story/autoScript.js, no lab Story script, wiring, root or CSS; a lab with no tagged prompt is WARN
 *   J1  JSON is shown through the shared JsonPane, never hand-rolled, and a JSON pane is never capped (no max-height / overflow scroll)
 *   V1  the page loads a standalone-ui.css identical to shared/standalone-ui.css
 *   M1  Mock / Real toggle on the page, wired to /api/mode
 *   C1  token contrast: primary gradient, chips, muted text, borders, focus ring on content and on the dark shell bar
 *       (>= 4.5 text, >= 3 non-text)
 *   U1  one change, one file (kit round 6): once a lab vendors agent-run/ConsumerViews.jsx, the consumer look is the kit's only
 *       (no lab .ca/.site/.agentcol/.turn/.composer/.shell-bar/.top-menu rules, kit file copies, data-view or chat-store calls)
 *   K1  token reach (advisory, WARN + count): own-CSS colours, font sizes and radii read shared tokens; --token-reach
 *       prints the count per lab
 *
 * ALLOWLIST (scripts/ui-pattern-converted.txt, one `<app>/<page>` per line): a DRIFT on an enforced page FAILS
 * (exit 1); every other page is advisory and only reported. Convert a page, then add its line in the same PR.
 *
 * Escape hatch (use rarely): a comment `ui-pattern: allow <RULE> <reason of 8+ characters>` on the finding's line or
 * the line above lets that one finding through. Every escape is listed in the report.
 *
 * What it does NOT see (the browser checks in light, dark and 375px still apply): real contrast of computed
 * colours (only the shared tokens and the focus ring are checked), horizontal overflow at 375px, keyboard behaviour,
 * markup built at run time by JavaScript (innerHTML, createElement), render helpers called as functions
 * (`{renderRow()}`), components held in variables (`const C = cond ? A : B; <C/>`), a banner or button that only a
 * component outside the app root renders, CSS-in-JS, and values set at run time (customer accent, skin, theme from storage).
 * A clean run means "none of these patterns found", not "the page is right".
 *
 *   node scripts/check-ui-patterns.mjs [app-dir ...]    report every page, enforce the allowlist
 *     --root <dir>        directory of apps (default: standalone/ of this repo)
 *     --app <name>        only this app (repeatable)
 *     --allowlist <file>  allowlist file (default: scripts/ui-pattern-converted.txt)
 *     --canonical <file>  canonical standalone-ui.css (default: shared/standalone-ui.css)
 *     (env) FINAL_ENFORCE=1  also fail unconverted labs on an old shared sheet (V1) and a red selected control (P10)
 *     --strict            enforce every page
 *     --json              machine-readable report on stdout
 *     --list-advisory     advisory pages sorted by fewest DRIFT rules (the next ones to convert)
 *     --verbose           every rule row for every page
 *     --require-checkout  an allowlisted app that is not checked out fails (CI)
 *     --rules             print the rule ids and what they mean
 *     --token-reach       per-lab count of K1 literals (own-CSS colours, font sizes, radii not read from a shared token)
 */
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(HERE, '..');
export const DEFAULT_ROOT = path.join(REPO_ROOT, 'standalone');
export const ALLOWLIST = path.join(HERE, 'ui-pattern-converted.txt');
export const CANONICAL_CSS = path.join(REPO_ROOT, 'shared', 'standalone-ui.css');

export const RULES = {
  P1: 'app shell: exactly one shell-bar (or InspectorShell) and one page header, and the shell is styled',
  P2: 'simulation banner is the first content element, has text, states mock/real honestly (not a hardcoded live)',
  P3: 'content inside <main> in a centred max-width page frame',
  P4: 'cards are bordered with a token top edge (accent edge optional) and are styled',
  P6: 'inspector layout (tree + form + output) is complete where used; Tester pages that probe use it',
  P7: 'chips carry text and a semantic tone class from tokens, never colour alone',
  P9: 'exactly one primary button per view state (a dialog is its own state); notice-only buttons and buttons from the imported chat kit may be the only actions',
  P10: 'button colours read only shared tokens; the primary resolves to the fixed Ping Red gradient',
  P11: 'every modal is a FloatingDialog (advisory)',
  H1: 'exactly one h1 and one main landmark',
  H2: 'headings do not skip levels, in render order through child components (advisory)',
  H3: 'no inline style colours or font-size, no hardcoded colour in markup attributes',
  T1: 'theme tokens only: no colour literals in own CSS outside token definitions; purple/violet/indigo hues drift',
  T2: 'font-size floor of 10px',
  T3: 'dark and light themes are both defined',
  T4: 'one palette: no literal colour on a palette token (--bg, --surface*, --panel*, --card*, --th-bg-*, --muted, --border, --text*, --control-bg, *-dk surface names) or on the html/body/#root background in own CSS; read or alias the shared tokens (advisory until the labs are migrated)',
  B1: 'brand font sizes come from the shared stylesheet: no font-size on .shell-brand* in the app own CSS (advisory until the header rollout completes)',
  A1: 'buttons, links and form controls have an accessible name',
  A2: 'no outline:none without a replacement focus style',
  A3: 'every img has alt (role=img needs a label)',
  Y1: 'auto Story (spec 2026-12-07-auto-story): once a lab vendors web/src/story/autoScript.js, it has no storyScript.js, storyWiring.js or StoryRoot.jsx and no own CSS rule on .story-*; a lab with no prompt tagged with its Mock outcome is WARN (advisory: Story says it has no prompts to walk)',
  J1: 'JSON is shown through the shared JsonPane (Rule 24): no hand-rolled <pre>{JSON.stringify()}, and no max-height / overflow scroll on a JSON pane (full view)',
  V1: 'the page loads a standalone-ui.css identical to the canonical shared/standalone-ui.css',
  M1: 'a visible Mock / Real toggle on the page, wired to /api/mode',
  C1: 'token contrast of the primary gradient, chips, muted text, borders, and the focus ring on content and on the dark shell bar (4.5:1 text, 3:1 non-text)',
  S1: 'no border-left / border-right wider than 1px anywhere (final UI standard 2026-11-29: notices use a full tinted border, no side stripes)',
  T5: 'type floor 0.8125rem (13px) and rem only in shared component CSS (final UI standard 2026-11-29)',
  C2: 'every .chip[data-tone] carries visible text; an empty or icon-only tone chip is DRIFT (final UI standard 2026-11-29)',
  U1: 'one change, one file (criterion 29, kit round 6): once a lab vendors ConsumerViews.jsx, no lab CSS rule on .ca, .site, .agentcol, .turn, .composer, .shell-bar or .top-menu, no lab copy of a consumer kit file, and no data-view, SiteHome, useStartView or saveChat/loadChat/clearChat outside the vendored agent-run folder',
  K1: 'token reach (advisory, WARN with a count): in own CSS every colour, background, border, fill, stroke, font-size and border-radius value reads a shared token through var(); a lab custom property holding a literal counts as a literal (kit round 6 A0, 2026-12-07)',
};
export const RULE_IDS = Object.keys(RULES);
// Rules reported as DRIFT but NOT yet failing an enforced page (owner, 2026-11-14): J1 (JSON panes, Rule 24) lands before the labs have migrated and
// their pins are bumped, so it must not turn the family's CI red. Remove J1 from this set (or run with J1_ENFORCE=1) to enforce it.
// B1 (brand font-size in app CSS, header standard 2026-11-24) was WARN-only during the rollout; enforced (DRIFT) since 2026-11-25 — the rollout is complete and every vendored copy matches the canonical.
// T4 (one palette, owner 2026-11-29) is advisory while the labs migrate onto the shared tokens: every lab that carries its own palette would turn CI red
// at once. Remove T4 from this set (or run with T4_ENFORCE=1) when the offender list in docs/specs/2026-11-29-conformance-queue.txt is empty.
const ADVISORY_RULES = new Set([
  ...(process.env.J1_ENFORCE === '1' ? [] : ['J1']),
  ...(process.env.T4_ENFORCE === '1' ? [] : ['T4']),
  // Final UI standard wave 1 (2026-11-29 §6a.2): S1, T5 and C2 land as advisory while the labs migrate.
  // Remove from this set (or set S1_ENFORCE / T5_ENFORCE / C2_ENFORCE) when the conformance queue is empty.
  ...(['S1', 'T5', 'C2'].filter((r) => !process.env[`${r}_ENFORCE`] || process.env[`${r}_ENFORCE`] !== '1')),
]);

// The final UI standard reaches the family lab by lab (owner, 2026-12-03). Two of its rules need the lab's conversion (a new shared
// header and stylesheet), so they block an enforced page only once the lab carries its conversion record; until then they are reported
// as "advisory until converted". Narrow on purpose: V1 only when every differing copy is byte-identical to a PAST shared version (a
// hand edit, or a page that loads no sheet, still fails),
// P10 only when every finding is a red selected control (any other button-colour finding still fails). FINAL_ENFORCE=1 enforces all.
export const CONVERSION_RECORD = path.join('docs', 'FINAL-UI-CONVERSION.md');
const OLD_SHEET = 'is an older shared version';
// The record counts only at its exact name: existsSync would accept another case on macOS and not on Linux CI.
const hasConversionRecord = (dir) => {
  try {
    return fs.readdirSync(dir).includes('docs') && fs.readdirSync(path.join(dir, 'docs')).includes('FINAL-UI-CONVERSION.md');
  } catch {
    return false;
  }
};
// Hashes of every version the shared sheet has had (scripts/ui-sheet-versions.txt; UI_SHEET_VERSIONS points tests elsewhere).
// An unreadable list excuses nothing.
let sheetVersions = null; // [{ hash, date }] in file order, oldest first
const loadSheetVersions = () => {
  if (!sheetVersions) {
    let text = '';
    try {
      text = fs.readFileSync(process.env.UI_SHEET_VERSIONS || path.join(path.dirname(fileURLToPath(import.meta.url)), 'ui-sheet-versions.txt'), 'utf8');
    } catch {
      /* excuses nothing */
    }
    sheetVersions = text.split('\n').map((l) => l.trim().split(/\s+/)).filter(([h]) => /^[0-9a-f]{64}$/.test(h)).map(([hash, date]) => ({ hash, date }));
  }
  return sheetVersions;
};
const sheetHash = (raw) => crypto.createHash('sha256').update(raw).digest('hex');
const isPastSheet = (raw) => loadSheetVersions().some((v) => v.hash === sheetHash(raw));
// Grace window (owner, 2026-12-07): for GRACE_DAYS after the shared sheet changes (the date on the current version's line),
// a copy of the version just before it is excused even in a converted lab, so meta merges first and the fleet re-copies
// in its own PR. Returns the re-copy deadline (YYYY-MM-DD) or null. An older copy, a hand edit or a bad date gets none.
export const GRACE_DAYS = 14;
const PREV_SHEET = 'is the previous shared version';
const graceDeadline = (raw, canon) => {
  const list = loadSheetVersions();
  const i = list.findIndex((v) => v.hash === sheetHash(canon));
  if (i < 1 || list[i - 1].hash !== sheetHash(raw) || !/^\d{4}-\d{2}-\d{2}$/.test(list[i].date || '')) return null;
  const changed = Date.parse(`${list[i].date}T00:00:00Z`);
  if (Number.isNaN(changed)) return null;
  const until = new Date(changed + GRACE_DAYS * 86400000).toISOString().slice(0, 10);
  const today = /^\d{4}-\d{2}-\d{2}$/.test(process.env.UI_SHEET_TODAY || '') ? process.env.UI_SHEET_TODAY : new Date().toISOString().slice(0, 10);
  return today <= until ? until : null;
};
const inGrace = (r) => r.rule === 'V1' && r.status === 'DRIFT' && r.locs.length > 0 && r.locs.every((l) => l.msg.startsWith(PREV_SHEET));
const waitsForConversion = (r) => r.status === 'DRIFT' && r.locs.length > 0 && (
  (r.rule === 'V1' && r.locs.every((l) => l.msg === OLD_SHEET || l.msg.startsWith(PREV_SHEET)))
  || (r.rule === 'P10' && r.locs.every((l) => l.msg.startsWith('selected control fills with the accent family'))));

// ============================== text helpers ==============================

const blankKeepNl = (m) => m.replace(/[^\n]/g, ' ');

/** Remove JS/JSX comments without touching `//` inside URLs; keeps line numbers. */
export function stripJsComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, blankKeepNl)
    .replace(/(^|[^:'"`\\\w])\/\/[^\n]*/g, (m, pre) => pre + ' '.repeat(m.length - pre.length));
}
const stripHtmlComments = (src) => src.replace(/<!--[\s\S]*?-->/g, blankKeepNl);
const stripCssComments = (src) => src.replace(/\/\*[\s\S]*?\*\//g, blankKeepNl);

function lineIndexer(src) {
  const starts = [0];
  for (let i = 0; i < src.length; i += 1) if (src.charCodeAt(i) === 10) starts.push(i + 1);
  return (idx) => {
    let lo = 0;
    let hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= idx) lo = mid;
      else hi = mid - 1;
    }
    return lo + 1;
  };
}

const ESCAPE_RE = /(?:\/\*|<!--)\s*ui-pattern:\s*allow\s+([A-Z]\d+|\*)\s+([^*]{8,}?)\s*(?:\*\/|-->)/g;
/** `ui-pattern: allow <RULE> <reason>` comments: [{ line, rule, reason }]. A reason under 8 characters is not an escape. */
function scanEscapes(raw) {
  const li = lineIndexer(raw);
  return [...raw.matchAll(ESCAPE_RE)].map((m) => ({ line: li(m.index), rule: m[1], reason: m[2].trim() }));
}

const kebab = (s) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase();

/** Index just after the quote that closes the string starting at i (templates skip ${...}). */
function skipQuoted(src, i) {
  const q = src[i];
  let j = i + 1;
  while (j < src.length) {
    const c = src[j];
    if (c === '\\') j += 2;
    else if (c === q) return j + 1;
    else if (q === '`' && c === '$' && src[j + 1] === '{') j = closeBracket(src, j + 1);
    else j += 1;
  }
  return src.length;
}
/** Index just after the bracket closing the one at i. */
function closeBracket(src, i) {
  let depth = 0;
  for (let j = i; j < src.length; ) {
    const c = src[j];
    if (c === '"' || c === "'" || c === '`') {
      j = skipQuoted(src, j);
      continue;
    }
    if (c === '{' || c === '(' || c === '[') depth += 1;
    else if (c === '}' || c === ')' || c === ']') {
      depth -= 1;
      if (depth === 0) return j + 1;
    }
    j += 1;
  }
  return src.length;
}

/**
 * [start, end) spans of JS regex literals that hold a `<`, e.g. `/<IMPORTANT>[\s\S]*?<\/IMPORTANT>/`, so the JSX scan does not read
 * their `<tag>` as an element (the escaped `<\/tag>` never closes it, and it swallowed the rest of the file). A `/` opens a regex only
 * after `( , = : [ ! & | ? { ;`, `return` / `typeof` or at the start; the literal ends on its own line at an unescaped `/` outside a
 * class that is not `</` or `/>`, and flags are followed by a JS character, so `/` in JSX text (`a: /x</p>`, `<br/>`) is never one.
 */
function regexSpans(src) {
  const spans = [];
  for (let p = src.indexOf('/'); p !== -1; p = src.indexOf('/', p + 1)) {
    if (src[p - 1] === '<' || '/*>'.includes(src[p + 1] || '/')) continue;
    let b = p - 1;
    while (b >= 0 && /\s/.test(src[b])) b -= 1;
    if (b >= 0 && !/[(,=:[!&|?{;]$|(?:^|[^\w$])(?:return|typeof)$/.test(src.slice(Math.max(0, b - 6), b + 1))) continue;
    let q = p + 1;
    let cls = false;
    for (; q < src.length && src[q] !== '\n'; q += 1) {
      if (src[q] === '\\') q += 1;
      else if (src[q] === '[') cls = true;
      else if (src[q] === ']') cls = false;
      else if (src[q] === '/' && !cls) break;
    }
    if (src[q] !== '/' || src[q - 1] === '<' || src[q + 1] === '>') continue;
    const end = q + 1 + /^[dgimsuyv]*/.exec(src.slice(q + 1, q + 10))[0].length;
    if (end < src.length && !/[\s.,;)\]}:?|&]/.test(src[end])) continue;
    if (src.slice(p, end).includes('<')) spans.push([p, end]);
    p = end - 1;
  }
  return spans;
}

/**
 * [start, end) spans of JS string literals that hold an unclosed `<tag>`, e.g. `const MARKER = "<code>";` or `` `<span>${x}` ``, so the
 * JSX scan does not read their `<tag>` as an element that swallows the rest of the file (and a later pretty JSON.stringify with it).
 * A quote opens a string only where a JS value can start: after `( , = : [ ! & | ? { ; +`, `=>`, `return` / `typeof` / `case` or at the
 * start; `'` and `"` end on their own line. Only a string with a `<` and no `</` or `/>` counts, so balanced markup in JSX text
 * (`<p>Raw: "<pre>...</pre>"</p>`) is never hidden: an unclosed tag inside quotes is not valid JSX text anyway.
 */
function stringSpans(src, skip = []) {
  const spans = [];
  for (let p = 0; p < src.length; p += 1) {
    const q = src[p];
    if (q !== '"' && q !== "'" && q !== '`') continue;
    const rx = skip.find(([s, e]) => p > s && p < e);
    if (rx) {
      p = rx[1] - 1;
      continue;
    }
    let b = p - 1;
    while (b >= 0 && /\s/.test(src[b])) b -= 1;
    if (b >= 0 && !/[(,=:[!&|?{;+]$|=>$|(?:^|[^\w$])(?:return|typeof|case)$/.test(src.slice(Math.max(0, b - 6), b + 1))) continue;
    const end = skipQuoted(src, p);
    if (q !== '`' && src.slice(p, end).includes('\n')) continue;
    const body = src.slice(p + 1, end - 1);
    if (body.includes('<') && !body.includes('</') && !body.includes('/>')) spans.push([p, end]);
    p = end - 1;
  }
  return spans;
}

// ============================== markup (HTML + JSX) ==============================

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
const RAW_TEXT = new Set(['script', 'style']);

function readTag(src, i) {
  const nm = /^<([A-Za-z][\w.:-]*)/.exec(src.slice(i, i + 120));
  if (!nm) return null;
  let j = i + nm[0].length;
  let depth = 0;
  let quote = null;
  for (; j < src.length; j += 1) {
    const c = src[j];
    if (quote) {
      if (c === '\\' && quote === '`') j += 1;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "'") quote = c;
    else if (c === '`' && depth > 0) quote = '`';
    else if (c === '{') depth += 1;
    else if (c === '}') depth -= 1;
    else if (c === '>' && depth === 0) break;
  }
  const attrsRaw = src.slice(i + nm[0].length, j);
  return { name: nm[1], attrsRaw, attrsStart: i + nm[0].length, end: j + 1, selfClosing: /\/\s*$/.test(attrsRaw) };
}

function parseAttrs(raw) {
  const attrs = new Map();
  let spread = false;
  let i = 0;
  const n = raw.length;
  while (i < n) {
    while (i < n && /\s/.test(raw[i])) i += 1;
    if (i >= n) break;
    if (raw[i] === '/') {
      i += 1;
      continue;
    }
    if (raw[i] === '{') {
      const e = closeBracket(raw, i);
      if (raw.slice(i + 1, i + 4) === '...') spread = true;
      i = e;
      continue;
    }
    const m = /^[^\s=/>{}"']+/.exec(raw.slice(i));
    if (!m) {
      i += 1;
      continue;
    }
    const name = m[0];
    i += name.length;
    while (i < n && /\s/.test(raw[i])) i += 1;
    if (raw[i] === '=') {
      i += 1;
      while (i < n && /\s/.test(raw[i])) i += 1;
      if (raw[i] === '"' || raw[i] === "'") {
        const e = raw.indexOf(raw[i], i + 1);
        attrs.set(name, { type: 'str', text: raw.slice(i + 1, e < 0 ? n : e) });
        i = e < 0 ? n : e + 1;
      } else if (raw[i] === '{') {
        const e = closeBracket(raw, i);
        attrs.set(name, { type: 'expr', text: raw.slice(i + 1, e - 1), start: i + 1, end: e - 1 });
        i = e;
      } else {
        const mm = /^[^\s>]+/.exec(raw.slice(i));
        attrs.set(name, { type: 'str', text: mm ? mm[0] : '' });
        i += mm ? mm[0].length : 0;
      }
    } else attrs.set(name, { type: 'bool', text: '' });
  }
  return { attrs, spread };
}

/**
 * Parse HTML or JSX source into an element tree. Each element:
 * { name, attrs, spread, index, end, fullEnd, innerStart, innerEnd, line, parent, children, raw, file, src, seq }.
 * JSX only: a fragment `<>...</>` is an element named `#frag`, so the arms of `cond ? (<>..</>) : (<>..</>)` are real
 * siblings; JSX inside an attribute expression (`render={() => <b/>}`, `actions={<b/>}`) is parsed into an `#attr`
 * container on the host element (`host.attrBlocks`, not in `host.children`), and its elements are listed in `els`.
 */
export function parseMarkup(src, { kind, file }) {
  const li = lineIndexer(src);
  const els = [];
  const root = { name: '#root', attrs: new Map(), children: [], parent: null, innerStart: 0, innerEnd: src.length };
  const rxSpans = kind === 'jsx' ? regexSpans(src) : [];
  const regexes = kind === 'jsx' ? [...rxSpans, ...stringSpans(src, rxSpans)] : [];
  const inRegex = (at) => regexes.find(([s, e]) => at > s && at < e);
  const scan = (from, to, top) => {
    const stack = [top];
    let i = from;
    while (i < to) {
      const lt = src.indexOf('<', i);
      if (lt === -1 || lt >= to) break;
      const rx = inRegex(lt);
      if (rx) {
        i = rx[1];
        continue;
      }
      if (src[lt + 1] === '/') {
        if (kind === 'jsx' && src[lt + 2] === '>') {
          for (let k = stack.length - 1; k >= 1; k -= 1) {
            if (stack[k].name === '#frag') {
              for (let q = stack.length - 1; q >= k; q -= 1) {
                stack[q].innerEnd = lt;
                stack[q].fullEnd = q === k ? lt + 3 : lt;
              }
              stack.length = k;
              break;
            }
          }
          i = lt + 3;
          continue;
        }
        const m = /^<\/([A-Za-z][\w.:-]*)\s*>/.exec(src.slice(lt, lt + 120));
        if (m) {
          for (let k = stack.length - 1; k >= 1; k -= 1) {
            if (stack[k].name === m[1]) {
              for (let q = stack.length - 1; q >= k; q -= 1) {
                stack[q].innerEnd = lt;
                stack[q].fullEnd = q === k ? lt + m[0].length : lt;
              }
              stack.length = k;
              break;
            }
          }
          i = lt + m[0].length;
        } else i = lt + 2;
        continue;
      }
      const prev = src[lt - 1];
      if (kind === 'jsx' && prev && /[\w$)\]]/.test(prev)) {
        i = lt + 1;
        continue;
      }
      if (kind === 'jsx' && src[lt + 1] === '>') {
        const parent = stack[stack.length - 1];
        const frag = {
          name: '#frag', attrs: new Map(), spread: false, index: lt, end: lt + 2, fullEnd: to, innerStart: lt + 2, innerEnd: to,
          line: li(lt), parent, children: [], raw: null, file, src, seq: els.length,
        };
        els.push(frag);
        parent.children.push(frag);
        stack.push(frag);
        i = lt + 2;
        continue;
      }
      const tag = readTag(src, lt);
      if (!tag) {
        i = lt + 1;
        continue;
      }
      const { attrs, spread } = parseAttrs(tag.attrsRaw);
      const parent = stack[stack.length - 1];
      const el = {
        name: tag.name, attrs, spread, index: lt, end: tag.end, fullEnd: tag.end, innerStart: tag.end, innerEnd: tag.end,
        line: li(lt), parent, children: [], raw: null, file, src, seq: els.length,
      };
      els.push(el);
      parent.children.push(el);
      i = tag.end;
      if (kind === 'jsx') {
        for (const [aname, a] of attrs) {
          if (a.type !== 'expr' || !/<[A-Za-z>]/.test(a.text)) continue;
          const aStart = tag.attrsStart + a.start;
          const aEnd = tag.attrsStart + a.end;
          const cont = {
            name: '#attr', attrName: aname, attrs: new Map(), spread: false, index: aStart, end: aStart, fullEnd: aEnd, innerStart: aStart, innerEnd: aEnd,
            line: li(aStart), parent: el, children: [], raw: null, file, src, seq: `a${aStart}`,
          };
          (el.attrBlocks || (el.attrBlocks = [])).push(cont);
          scan(aStart, aEnd, cont);
        }
      }
      const lname = tag.name.toLowerCase();
      if (tag.selfClosing || VOID.has(lname)) continue;
      if (RAW_TEXT.has(lname)) {
        const close = src.toLowerCase().indexOf(`</${lname}`, tag.end);
        const e = close === -1 ? src.length : close;
        el.raw = src.slice(tag.end, e);
        el.innerEnd = e;
        const gt = src.indexOf('>', e);
        el.fullEnd = gt === -1 ? src.length : gt + 1;
        i = el.fullEnd;
        continue;
      }
      el.innerEnd = to;
      el.fullEnd = to;
      stack.push(el);
    }
  };
  scan(0, src.length, root);
  return { els, root, src, file, kind, lineOf: li };
}

const attrOf = (el, ...names) => {
  for (const n of names) if (el.attrs.has(n)) return el.attrs.get(n);
  return null;
};
const attrText = (el, ...names) => {
  const a = attrOf(el, ...names);
  return a ? a.text : null;
};

/** Class tokens an element can carry: literal classes plus every quoted piece of a className expression (also inside `${..}`). Dynamic tails come as `prefix*`. */
function classTokens(el) {
  const a = attrOf(el, 'className', 'class');
  if (!a) return [];
  if (a.type === 'str') return a.text.split(/\s+/).filter(Boolean);
  if (a.type === 'bool') return [];
  const out = new Set();
  const take = (text) => {
    for (let i = 0; i < text.length; ) {
      const q = text[i];
      if (q !== '"' && q !== "'" && q !== '`') {
        i += 1;
        continue;
      }
      const end = skipQuoted(text, i);
      const body = text.slice(i + 1, Math.max(i + 1, end - 1));
      if (q === '`') {
        let staticPart = '';
        for (let j = 0; j < body.length; ) {
          if (body[j] === '$' && body[j + 1] === '{') {
            const e = closeBracket(body, j + 1);
            const tail = /([\w-]+)$/.exec(staticPart);
            if (tail) out.add(`${tail[1]}*`);
            for (const t of staticPart.split(/\s+/)) if (t) out.add(t);
            staticPart = ' ';
            take(body.slice(j + 2, e - 1));
            j = e;
          } else {
            staticPart += body[j];
            j += 1;
          }
        }
        for (const t of staticPart.split(/\s+/)) if (t) out.add(t);
      } else {
        for (const t of body.split(/\s+/)) if (t) out.add(t);
      }
      i = end;
    }
  };
  take(a.text);
  return [...out];
}
const hasClass = (el, re) => classTokens(el).some((t) => re.test(t));

const ancestors = (el) => {
  const out = [];
  for (let p = el.parent; p && p.name !== '#root'; p = p.parent) out.push(p);
  return out;
};
const nameIs = (el, ...names) => names.includes(el.name);
/** Children with fragments (`<>..</>`) looked through, as the browser sees them. */
const realKids = (el) => el.children.flatMap((c) => (c.name === '#frag' ? realKids(c) : [c]));

const BLANK_EXPR = /^\s*(?:""|''|``|" "|' '|null|undefined|false|true|void 0)?\s*$/;
/** Visible text (or a non-blank expression, taken as text) directly or deeply inside an element. */
function hasText(el) {
  if (el.raw !== null) return false;
  let t = el.src.slice(el.innerStart, el.innerEnd);
  // drop aria-hidden decorations and child tags, keep their text
  t = t.replace(/<[A-Za-z][^>]*aria-hidden[^>]*\/>/g, '').replace(/<([A-Za-z][\w.]*)[^>]*aria-hidden[^>]*>[\s\S]*?<\/\1>/g, '');
  let out = '';
  for (let i = 0; i < t.length; ) {
    if (t[i] === '{') {
      const e = closeBracket(t, i);
      const expr = t.slice(i + 1, e - 1);
      if (!BLANK_EXPR.test(expr) && !/^\s*\/\*[\s\S]*\*\/\s*$/.test(expr) && expr.trim() !== '') out += 'x';
      i = e;
    } else if (t[i] === '<') {
      const gt = t.indexOf('>', i);
      i = gt === -1 ? t.length : gt + 1;
    } else {
      out += t[i];
      i += 1;
    }
  }
  return out.replace(/&(?:nbsp|ensp|emsp|thinsp|zwnj|zwj);|&#(?:160|8203);/g, '').replace(/[\s​-‍⁠﻿]/g, '').length > 0;
}

/** Inner text, plain, for messages and the hardcoded-live test (expressions become a marker). */
function innerPlain(el) {
  let t = el.src.slice(el.innerStart, el.innerEnd);
  let out = '';
  for (let i = 0; i < t.length; ) {
    if (t[i] === '{') {
      const e = closeBracket(t, i);
      const expr = t.slice(i + 1, e - 1);
      const lit = /^\s*(["'`])([^"'`]*)\1\s*$/.exec(expr);
      out += lit ? lit[2] : BLANK_EXPR.test(expr) ? '' : '\u0001';
      i = e;
    } else if (t[i] === '<') {
      const gt = t.indexOf('>', i);
      i = gt === -1 ? t.length : gt + 1;
    } else {
      out += t[i];
      i += 1;
    }
  }
  return out.replace(/\s+/g, ' ').trim();
}

// Alternatives of a ternary written in JSX sit in different arms and never render together.
// These read the ORIGINAL element (a clone made for a component use site points at it with `.orig`), so the text around
// the element is always judged where it was written.
const origOf = (el) => el.orig || el;
function gapBefore(el) {
  const o = origOf(el);
  const p = o.parent;
  if (!p) return '';
  const idx = p.children.indexOf(o);
  if (idx < 0) return '';
  const start = idx > 0 ? p.children[idx - 1].fullEnd : p.innerStart;
  return o.src.slice(start, o.index);
}
function chainInfo(el) {
  const o = origOf(el);
  if (o._chain !== undefined) return o._chain;
  const p = o.parent;
  if (!p || !p.children.includes(o)) {
    o._chain = null;
    return null;
  }
  let chain = null;
  let branch = 0;
  let cid = 0;
  for (const c of p.children) {
    const gap = gapBefore(c);
    // `: cond ? (<B/>)` continues the chain (a chained ternary is one set of exclusive arms) before `? (` starts one
    if (chain && /^[\s)]*:\s*(?:[^<{}:]*\?\s*)?\(?\s*$/.test(gap)) branch += 1;
    else if (/\?\s*\(?\s*$/.test(gap)) {
      cid += 1;
      chain = `${p.seq ?? 'r'}:${p.index ?? 0}:${cid}`;
      branch = 0;
    } else chain = null;
    c._chain = chain ? { chain, branch } : null;
  }
  return o._chain;
}
// `return` states of one function: `if (..) return`, `else return`, `case x: return`, `default: return`. Each is a state
// of its component of its own. Statements between the condition and the `return` are not followed (then it is counted).
const GUARD_GAPS = [
  /\bif\s*\([^;{}]*\)\s*\{?\s*return\s*\(?\s*$/,
  /\belse\s*\{?\s*return\s*\(?\s*$/,
  /\bcase\s+[^:;{}]+:\s*\{?\s*return\s*\(?\s*$/,
  /\bdefault\s*:\s*\{?\s*return\s*\(?\s*$/,
];
/** The early-return branch an element renders in (`if (loading) return <main>..`): a separate state of its component, or null. */
function guardOf(el) {
  const o0 = origOf(el);
  if (o0._guard !== undefined) return o0._guard;
  let g = null;
  for (let e = o0; e && e.name !== '#root'; e = e.parent) {
    const gap = gapBefore(e);
    if (GUARD_GAPS.some((re) => re.test(gap))) {
      g = e;
      break;
    }
  }
  o0._guard = g;
  return g;
}
/** True when a and b are in different arms of the same ternary (somewhere up their ancestry). */
function exclusiveFlat(a, b) {
  if (guardOf(a) !== guardOf(b)) return true;
  const ca = [];
  for (let e = a; e && e.name !== '#root'; e = e.parent) ca.push(chainInfo(e));
  for (let e = b; e && e.name !== '#root'; e = e.parent) {
    const ci = chainInfo(e);
    if (ci && ca.some((x) => x && x.chain === ci.chain && x.branch !== ci.branch)) return true;
  }
  return false;
}
/** The largest number of these elements that can render together (a maximum set of pairwise non-exclusive elements). */
function maxSimultaneous(list, excl = exclusiveFlat) {
  const n = list.length;
  if (n <= 1) return n;
  const memo = new Map();
  const ex = (i, j) => {
    const k = i * n + j;
    if (!memo.has(k)) memo.set(k, excl(list[i], list[j]));
    return memo.get(k);
  };
  let best = 1;
  let steps = 0;
  const rec = (i, picked) => {
    if (steps > 200000) return;
    steps += 1;
    if (picked.length + (n - i) <= best) return;
    if (i === n) {
      best = Math.max(best, picked.length);
      return;
    }
    if (picked.every((p) => !ex(p, i))) rec(i + 1, [...picked, i]);
    rec(i + 1, picked);
  };
  rec(0, []);
  // out of budget: no proof of exclusivity, so count them all
  return steps > 200000 ? n : best;
}
/** Is the element rendered by a .map()/.flatMap()/.forEach()/Array.from() callback (once per item)? */
function inLoop(el) {
  for (let e = el; e && e.name !== '#root'; e = e.parent) {
    const gap = gapBefore(e);
    const m = /(?:\.\s*(?:map|flatMap|forEach)|\bArray\.from)\s*\(/g;
    let last = null;
    for (let mm = m.exec(gap); mm; mm = m.exec(gap)) last = mm;
    if (last) {
      const rest = gap.slice(last.index + last[0].length);
      // string-aware: parens inside string/template literals do not count
      let depth = 1;
      for (let k = 0; k < rest.length && depth > 0; ) {
        const ch = rest[k];
        if (ch === '"' || ch === "'" || ch === '`') {
          k = skipQuoted(rest, k);
          continue;
        }
        if (ch === '(') depth += 1;
        else if (ch === ')') depth -= 1;
        k += 1;
      }
      if (depth > 0) return true;
    }
  }
  return false;
}
const isConditionalClass = (el) => {
  const a = attrOf(el, 'className', 'class');
  return Boolean(a && a.type === 'expr' && /\?|&&|\|\|/.test(a.text));
};

// ============================== CSS ==============================

export function parseCss(css, file = '') {
  const src = stripCssComments(css);
  const li = lineIndexer(src);
  const rules = [];
  const imports = [];
  const matchBrace = (from, end) => {
    let depth = 0;
    let q = null;
    for (let j = from; j < end; j += 1) {
      const c = src[j];
      if (q) {
        if (c === '\\') j += 1;
        else if (c === q) q = null;
      } else if (c === '"' || c === "'") q = c;
      else if (c === '{') depth += 1;
      else if (c === '}') {
        depth -= 1;
        if (depth === 0) return j;
      }
    }
    return end;
  };
  const parseBlock = (start, end, ctx) => {
    let i = start;
    while (i < end) {
      while (i < end && /\s/.test(src[i])) i += 1;
      if (i >= end) break;
      let j = i;
      let paren = 0;
      let q = null;
      for (; j < end; j += 1) {
        const c = src[j];
        if (q) {
          if (c === '\\') j += 1;
          else if (c === q) q = null;
          continue;
        }
        if (c === '"' || c === "'") q = c;
        else if (c === '(') paren += 1;
        else if (c === ')') paren -= 1;
        else if (paren === 0 && (c === ';' || c === '{' || c === '}')) break;
      }
      const head = src.slice(i, j).trim();
      if (src[j] === '{') {
        const close = matchBrace(j, end);
        if (/^@(?:media|supports|layer|container|scope|document|starting-style)\b/i.test(head)) {
          parseBlock(j + 1, close, { ...ctx, at: [...ctx.at, head] });
        } else if (!head.startsWith('@')) {
          const sel = ctx.rule
            ? head.split(',').map((s) => (s.includes('&') ? s.replace(/&/g, ctx.rule.selector) : `${ctx.rule.selector} ${s.trim()}`)).join(', ')
            : head;
          const rule = { selector: sel.replace(/\s+/g, ' '), decls: [], at: ctx.at, line: li(i), file };
          rules.push(rule);
          parseBlock(j + 1, close, { ...ctx, rule });
        }
        i = close + 1;
      } else {
        if (/^@import\b/i.test(head)) imports.push(head);
        else if (ctx.rule && head.includes(':')) {
          const c = head.indexOf(':');
          const prop = head.slice(0, c).trim().toLowerCase();
          const value = head.slice(c + 1).replace(/\s*!important\s*$/i, '').trim();
          if (prop) ctx.rule.decls.push({ prop: prop.startsWith('--') ? head.slice(0, c).trim() : prop, value, line: li(i) });
        }
        i = j + 1;
      }
    }
  };
  parseBlock(0, src.length, { at: [], rule: null });
  return { rules, imports };
}

const isDarkAt = (rule) => rule.at.some((a) => /prefers-color-scheme:\s*dark/i.test(a));
const isLightAt = (rule) => rule.at.some((a) => /prefers-color-scheme:\s*light/i.test(a));
const selParts = (selector) => selector.split(',').map((s) => s.trim());
const subjectOf = (part) => {
  let depth = 0;
  let cur = '';
  let last = '';
  for (const ch of part.trim()) {
    if (ch === '(' || ch === '[') depth += 1;
    if (ch === ')' || ch === ']') depth -= 1;
    if (depth === 0 && (/\s/.test(ch) || ch === '>' || ch === '+' || ch === '~')) {
      if (cur) last = cur;
      cur = '';
    } else cur += ch;
  }
  return cur || last;
};
const classesOfCompound = (c) => [...c.replace(/:not\([^)]*\)/g, '').matchAll(/\.((?:[\w-]|\\.)+)/g)].map((m) => m[1].replace(/\\/g, ''));
const tagOfCompound = (c) => (/^[A-Za-z][\w-]*/.exec(c) || [''])[0].toLowerCase();

/** Custom properties per theme from the rules ({light, dark}); `--x` -> raw value. */
export function tokenMaps(rulesList) {
  const light = new Map();
  const darkOnly = new Map();
  for (const rule of rulesList) {
    const root = selParts(rule.selector).some((s) => /^(?::root|html|body)\b/i.test(s) || s === '*');
    if (!root) continue;
    const dark = isDarkAt(rule) || selParts(rule.selector).some((s) => /\[data-theme=["']?dark["']?\]/i.test(s));
    const forcedLight = selParts(rule.selector).some((s) => /\[data-theme=["']?light["']?\]/i.test(s)) && !dark;
    for (const d of rule.decls) {
      if (!d.prop.startsWith('--')) continue;
      if (dark) darkOnly.set(d.prop, d.value);
      else if (!isLightAt(rule) || true) {
        if (!forcedLight || !light.has(d.prop)) light.set(d.prop, d.value);
      }
    }
  }
  return { light, dark: new Map([...light, ...darkOnly]) };
}

export function resolveVars(value, tokens, depth = 0) {
  if (depth > 8) return value;
  return value.replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*(?:\([^()]*\)[^()]*)*))?\)/g, (m, name, fb) => {
    if (tokens.has(name)) return resolveVars(tokens.get(name), tokens, depth + 1);
    return fb !== undefined ? resolveVars(fb, tokens, depth + 1) : m;
  });
}

// ============================== colour ==============================

const NAMED = {
  black: [0, 0, 0], white: [255, 255, 255], red: [255, 0, 0], green: [0, 128, 0], blue: [0, 0, 255], yellow: [255, 255, 0],
  orange: [255, 165, 0], gray: [128, 128, 128], grey: [128, 128, 128], silver: [192, 192, 192], maroon: [128, 0, 0],
  olive: [128, 128, 0], lime: [0, 255, 0], aqua: [0, 255, 255], cyan: [0, 255, 255], teal: [0, 128, 128], navy: [0, 0, 128],
  pink: [255, 192, 203], brown: [165, 42, 42], gold: [255, 215, 0], crimson: [220, 20, 60], tomato: [255, 99, 71],
  indigo: [75, 0, 130], violet: [238, 130, 238], purple: [128, 0, 128], magenta: [255, 0, 255], fuchsia: [255, 0, 255],
  rebeccapurple: [102, 51, 153], blueviolet: [138, 43, 226], darkviolet: [148, 0, 211], mediumpurple: [147, 112, 219],
  slateblue: [106, 90, 205], darkslateblue: [72, 61, 139], mediumslateblue: [123, 104, 238], orchid: [218, 112, 214],
  plum: [221, 160, 221], lavender: [230, 230, 250], whitesmoke: [245, 245, 245], lightgray: [211, 211, 211],
  lightgrey: [211, 211, 211], darkgray: [169, 169, 169], darkgrey: [169, 169, 169], dimgray: [105, 105, 105],
  steelblue: [70, 130, 180], royalblue: [65, 105, 225], dodgerblue: [30, 144, 255], skyblue: [135, 206, 235],
  darkred: [139, 0, 0], darkgreen: [0, 100, 0], darkblue: [0, 0, 139], coral: [255, 127, 80], salmon: [250, 128, 114],
};
const VIOLET_NAMES = new Set(['indigo', 'violet', 'purple', 'magenta', 'fuchsia', 'rebeccapurple', 'blueviolet', 'darkviolet', 'mediumpurple', 'slateblue', 'darkslateblue', 'mediumslateblue', 'orchid']);
const KEEP = new Set(['transparent', 'currentcolor', 'inherit', 'initial', 'unset', 'revert', 'none', 'auto', 'canvas', 'canvastext']);
const clamp255 = (v) => Math.min(255, Math.max(0, Math.round(v)));

function hslToRgb(h, s, l) {
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)].map((v) => clamp255(v * 255));
}

/** A single colour literal (hex, rgb(a), hsl(a), named) -> [r,g,b] (+ alpha as 4th), or null. */
export function parseColour(text) {
  const t = text.trim().toLowerCase();
  let m = /^#([0-9a-f]{3,8})$/.exec(t);
  if (m) {
    let h = m[1];
    if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join('');
    if (h.length !== 6 && h.length !== 8) return null;
    const rgb = [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16));
    if (h.length === 8) rgb.push(parseInt(h.slice(6, 8), 16) / 255);
    return rgb;
  }
  m = /^(rgba?)\(([^)]*)\)$/.exec(t);
  if (m) {
    const parts = m[2].split(/[\s,/]+/).filter(Boolean);
    if (parts.length < 3) return null;
    const ch = (p) => (p.endsWith('%') ? (parseFloat(p) * 255) / 100 : parseFloat(p));
    const rgb = parts.slice(0, 3).map((p) => clamp255(ch(p)));
    if (rgb.some(Number.isNaN)) return null;
    if (parts[3] !== undefined) rgb.push(parts[3].endsWith('%') ? parseFloat(parts[3]) / 100 : parseFloat(parts[3]));
    return rgb;
  }
  m = /^(hsla?)\(([^)]*)\)$/.exec(t);
  if (m) {
    const parts = m[2].split(/[\s,/]+/).filter(Boolean);
    if (parts.length < 3) return null;
    const h = parseFloat(parts[0]);
    const s = parseFloat(parts[1]) / 100;
    const l = parseFloat(parts[2]) / 100;
    if ([h, s, l].some(Number.isNaN)) return null;
    const rgb = hslToRgb(((h % 360) + 360) % 360, s, l);
    if (parts[3] !== undefined) rgb.push(parts[3].endsWith('%') ? parseFloat(parts[3]) / 100 : parseFloat(parts[3]));
    return rgb;
  }
  if (NAMED[t]) return [...NAMED[t]];
  return null;
}

/** hue 235-310 deg with HSL saturation > 20% and chroma >= 0.12: violet / indigo / purple. Ping blue #12538d is hue 209. */
export function isVioletRgb([r8, g8, b8]) {
  const [r, g, b] = [r8, g8, b8].map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  if (d < 0.12) return false;
  const l = (max + min) / 2;
  const s = d / (1 - Math.abs(2 * l - 1));
  let h;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  h = (h * 60 + 360) % 360;
  return s > 0.2 && h >= 235 && h <= 310;
}

const COLOUR_FN_RE = /(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix|light-dark)\(/gi;
/** Every colour literal in a CSS value: [{ text, rgb, violet, named }]. url(), strings and var() names are skipped. */
export function scanColourLiterals(value) {
  const v = value.replace(/url\([^)]*\)/gi, ' ').replace(/(["'])(?:\\.|(?!\1).)*\1/g, ' ');
  const found = [];
  const taken = [];
  for (const m of v.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) {
    found.push({ text: m[0], rgb: parseColour(m[0]), index: m.index });
    taken.push([m.index, m.index + m[0].length]);
  }
  COLOUR_FN_RE.lastIndex = 0;
  for (let m = COLOUR_FN_RE.exec(v); m; m = COLOUR_FN_RE.exec(v)) {
    const open = m.index + m[0].length - 1;
    const end = closeBracket(v, open);
    const text = v.slice(m.index, end);
    const name = m[0].slice(0, -1).toLowerCase();
    if (/^(rgba?|hsla?)$/.test(name)) found.push({ text, rgb: parseColour(text), index: m.index });
    else {
      // color-mix / light-dark / lab / ...: look at the colour literals inside; the function itself is a literal
      const inner = [...scanColourLiterals(text.slice(m[0].length, -1))];
      found.push({ text, rgb: inner.length ? inner[0].rgb : null, index: m.index, innerViolet: inner.some((x) => x.violet) });
    }
    taken.push([m.index, end]);
    COLOUR_FN_RE.lastIndex = end;
  }
  const rest = v.replace(/var\([^)]*\)/g, (s) => ' '.repeat(s.length));
  for (const m of rest.matchAll(/(?<![\w#-])([a-z]+)(?![\w-])/gi)) {
    const w = m[1].toLowerCase();
    if (KEEP.has(w) || !(w in NAMED)) continue;
    if (taken.some(([a, b]) => m.index >= a && m.index < b)) continue;
    found.push({ text: m[1], rgb: NAMED[w], index: m.index, named: true, violetName: VIOLET_NAMES.has(w) });
  }
  return found.map((f) => ({ ...f, violet: Boolean(f.innerViolet || f.violetName || (f.rgb && isVioletRgb(f.rgb))) }));
}

const lin = (v) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
export const luminance = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
const over = (fg, bg) => (fg.length > 3 && fg[3] < 1 ? fg.slice(0, 3).map((c, i) => clamp255(c * fg[3] + bg[i] * (1 - fg[3]))) : fg.slice(0, 3));

// ============================== files and imports ==============================

const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', 'coverage', '.vite', '.next', '__tests__', 'tests', 'test', 'fixtures', 'docs', 'mocks', 'mock', 'e2e', 'playwright-report', 'data', '.data', 'storybook-static']);
const VENDORED_DIRS = new Set(['floating-dialog', 'evidence', 'return-link', 'hop-detail', 'shelf-link', 'gateway-trace', 'diagram-kit', 'phone', 'story', 'run-observability', 'agent-run', 'mode-modal']);
// Single vendored files (shared/json): pinned byte for byte by their sha256 files, so the rules do not judge them.
const VENDORED_FILES = new Set(['JsonPane.jsx', 'JsonPane.css', 'Json.jsx']);
const isVendoredPath = (appDir, p) => VENDORED_FILES.has(path.basename(p)) || path.relative(appDir, p).split(path.sep).some((s) => VENDORED_DIRS.has(s));
// A file is vendored by its bytes, not by its folder: under a kit-named folder a stylesheet or code file is skipped only when it equals
// some version (current or in git history) of a shared/ file with the same name. A lab's own or edited file there is judged like any
// lab file: its CSS, its <style> blocks, its markup and its calls.
const isVendoredFile = (appDir, p) => isVendoredPath(appDir, p) && isSharedCopy(p);
const CODE_EXT = /\.(?:[cm]?[jt]sx?)$/i;
const RESOLVE_EXT = ['', '.jsx', '.js', '.tsx', '.ts', '.mjs', '/index.jsx', '/index.js', '/index.tsx', '/index.ts'];

function resolveLocal(fromFile, spec, htmlRoot) {
  if (!spec || /^(?:https?:|data:|\/\/|#)/.test(spec)) return null;
  const clean = spec.split(/[?#]/)[0];
  const base = clean.startsWith('/') ? path.join(htmlRoot, clean) : path.resolve(path.dirname(fromFile), clean);
  for (const ext of RESOLVE_EXT) {
    const p = base + ext;
    try {
      if (fs.statSync(p).isFile()) return p;
    } catch {
      /* try the next extension */
    }
  }
  return null;
}

function walkFiles(dir, out = []) {
  let ents;
  try {
    ents = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const e of ents.sort((a, b) => a.name.localeCompare(b.name))) {
    if (e.isSymbolicLink()) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (!SKIP_DIRS.has(e.name)) walkFiles(p, out);
    } else out.push(p);
  }
  return out;
}

class FileCache {
  constructor() {
    this.text = new Map();
    this.markup = new Map();
    this.css = new Map();
  }

  read(p) {
    if (!this.text.has(p)) {
      let t = '';
      try {
        t = fs.readFileSync(p, 'utf8');
      } catch {
        /* unreadable: empty */
      }
      this.text.set(p, t);
    }
    return this.text.get(p);
  }

  parseMarkupFile(p, rel) {
    if (!this.markup.has(p)) {
      const raw = this.read(p);
      const isHtml = /\.html?$/i.test(p);
      const src = isHtml ? stripHtmlComments(raw) : stripJsComments(raw);
      const doc = parseMarkup(src, { kind: isHtml ? 'html' : 'jsx', file: rel });
      doc.escapes = scanEscapes(raw);
      doc.path = p;
      for (const e of doc.els) {
        e.doc = doc;
        for (const ab of e.attrBlocks || []) ab.doc = doc;
      }
      this.markup.set(p, doc);
    }
    return this.markup.get(p);
  }

  parseCssFile(p) {
    if (!this.css.has(p)) {
      const raw = this.read(p);
      this.css.set(p, { ...parseCss(raw, p), raw, escapes: scanEscapes(raw) });
    }
    return this.css.get(p);
  }
}

function localImports(src) {
  const out = [];
  for (const m of src.matchAll(/\bimport\s+(?:[^'"()]*?\s+from\s+)?["']([^"']+)["']|\bimport\(\s*["']([^"']+)["']\s*\)|\brequire\(\s*["']([^"']+)["']\s*\)|\bnew URL\(\s*["']([^"']+)["']\s*,\s*import\.meta\.url/g)) {
    const spec = m[1] || m[2] || m[3];
    if (spec && (spec.startsWith('.') || spec.startsWith('/'))) out.push(spec);
  }
  return out;
}

// ============================== page discovery ==============================

const CHROME_NAMES = /^(?:App|AppShell|Layout|Shell|Header|Footer|Nav|Navbar|TopBar|ShelfLink|ModeToggle|ModeBanner|HostedBanner|ErrorBoundary|Provider|\w*Provider|StrictMode|Suspense|Fragment|ThemeToggle|PresenterToggle|FloatingDialog|ReturnLink)$/;
const VIEW_DIR = /(?:^|[\\/])(?:pages|views|screens|routes|tabs|panels)[\\/]/i;

function importMap(src, fileDir, htmlRoot) {
  const map = new Map();
  const add = (name, spec) => {
    if (!name || !/^[A-Za-z_$][\w$]*$/.test(name)) return;
    if (!(spec.startsWith('.') || spec.startsWith('/'))) return;
    const f = resolveLocal(path.join(fileDir, '_'), spec, htmlRoot);
    if (f && CODE_EXT.test(f)) map.set(name, f);
  };
  for (const m of src.matchAll(/\bimport\s+([^'"()]+?)\s+from\s+["']([^"']+)["']/g)) {
    const clause = m[1];
    const def = /^([A-Za-z_$][\w$]*)\s*(?:,|$)/.exec(clause.trim());
    if (def) add(def[1], m[2]);
    const named = /\{([^}]*)\}/.exec(clause);
    if (named) {
      for (const part of named[1].split(',')) {
        const mm = /^\s*([\w$]+)(?:\s+as\s+([\w$]+))?\s*$/.exec(part);
        if (mm) add(mm[2] || mm[1], m[2]);
      }
    }
  }
  for (const m of src.matchAll(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*\w*[Ll]azy\w*\(\s*\(\)\s*=>\s*import\(\s*["']([^"']+)["']/g)) add(m[1], m[2]);
  return map;
}

// What a condition inside a page compares, not a switch between pages: the last name segment is outcome, status, source, result,
// decision or verdict (`entry.outcome`, `info?.source`, `stepUp.status`), or ends in one as its last camelCase/snake_case word
// (`bookingStatus`, `reviewStatus`, `approval_status`) while no word of the whole name is a view word (`viewStatus`, `view.status` stay views).
// `mode` is not on the list: `mode === 'story'` can switch pages (Demo|Story). An operand that is a call or index result
// (`getEntry(id).status`, `stepUp?.status?.()`, `items[0].outcome`) cannot be read, on either side, and is never weak.
const OPERAND_BEFORE = /(?<![\w$])(?<![)\].]\s*)([A-Za-z_$][\w$]*(?:\s*\??\.\s*[A-Za-z_$][\w$]*)*)\s*$/;
const OPERAND_AFTER = /^\s*(?=([A-Za-z_$][\w$]*(?:\s*\??\.\s*[A-Za-z_$][\w$]*)*))\1(?!\s*(?:[\w$.([]|\?\.))/;
const NON_VIEW_WORDS = new Set(['outcome', 'status', 'source', 'result', 'decision', 'verdict']);
const VIEW_WORDS = new Set(['tab', 'tabs', 'view', 'views', 'page', 'pages', 'route', 'routes', 'screen', 'panel', 'nav', 'section', 'path', 'hash']);
const isNonView = (operand) => {
  const words = operand.split(/\s*\??\.\s*/).flatMap((seg) => seg.replace(/([a-z\d])([A-Z])/g, '$1 $2').split(/[\s_$]+/)).filter(Boolean).map((w) => w.toLowerCase());
  return words.length > 0 && NON_VIEW_WORDS.has(words.at(-1)) && !words.some((w) => VIEW_WORDS.has(w));
};
/** Is every comparison in `window` (the text gating a component) on a non-view operand? Then the component is a "weak" view: more likely a
 *  condition inside a page than a page (`entry.outcome === 'held' && <ApproveButtons/>`, `info?.source === 'mock' && <MockBanner/>`). A `case`,
 *  `.startsWith(` or `.includes(` match, or an operand that cannot be read (`location.hash.slice(1) === 'x'`), is never weak. Only an app
 *  whose views are ALL weak is affected (detectViews per router, discoverPages): apps with a real switch keep their misread live/mock views, because
 *  dropping them everywhere changes 13 labs' pages (owner, 2026-12-04). */
function weakCondition(window, matches) {
  if (!matches.length) return false;
  for (const m of matches) {
    if (m[2] === undefined && m[4] === undefined) return false;
    const operand = m[2] !== undefined ? OPERAND_BEFORE.exec(window.slice(0, m.index)) : OPERAND_AFTER.exec(window.slice(m.index + m[0].length));
    if (!operand) return false;
    if (!isNonView(operand[1])) return false;
  }
  return true;
}

/** Evidence that component `name` is switched between as a page in the router source; returns { id, how, weak? } or null (weak: only
 *  conditions inside a page gate it, see weakCondition). */
function viewEvidence(S, name) {
  const esc = name.replace(/\$/g, '\\$');
  let weakEv = null;
  const CMP = /(?:===?|!==?)\s*(["'])([^"']+)\1|(["'])([^"']+)\3\s*(?:===?|!==?)|\.startsWith\(\s*(["'])([^"']+)\5|case\s+(["'])([^"']+)\7\s*:|\.includes\(\s*(["'])([^"']+)\9\s*\)/g;
  for (const m of S.matchAll(new RegExp(`<${esc}(?=[\\s/>])`, 'g'))) {
    const before = S.slice(Math.max(0, m.index - 280), m.index);
    const cut = Math.max(before.lastIndexOf(';'), before.lastIndexOf('</'), before.lastIndexOf('/>'));
    const window = before.slice(cut + 1);
    const all = [...window.matchAll(CMP)];
    const last = all.at(-1);
    if (!last) continue;
    const ev = { id: last[2] || last[4] || last[6] || last[8] || last[10], how: 'conditional', weak: weakCondition(window, all) };
    if (!ev.weak) return ev;
    weakEv ??= ev; // a weak use site counts only if no use site is a real switch and no route table lists the component
  }
  for (const m of S.matchAll(new RegExp(`(?<![\\w$.<])${esc}(?![\\w$])`, 'g'))) {
    const line = S.slice(S.lastIndexOf('\n', m.index) + 1, m.index);
    if (/\bimport\b|\bexport\b|\bfrom\b/.test(line)) continue;
    const around = S.slice(Math.max(0, m.index - 220), m.index);
    let t = /(["'])([^"'\n]+)\1\s*,\s*(["'])[^"'\n]*\3\s*,\s*$/.exec(around);
    if (t) return { id: t[2], how: 'table' };
    t = /(["'])([^"'\n]+)\1\s*:\s*$/.exec(around);
    if (t) return { id: t[2], how: 'table' };
    t = /\.startsWith\(\s*(["'])([^"']+)\1\s*\)\s*\?\s*$/.exec(around);
    if (t) return { id: t[2], how: 'ternary' };
    t = /\b(?:View|Component|component|element|page|Page|Panel|Screen|render)\s*:\s*$/.exec(around);
    if (t) {
      const obj = around.slice(around.lastIndexOf('{'));
      const idm = /\b(?:id|path|key|route|name)\s*:\s*(["'])([^"']+)\1/.exec(obj);
      return { id: idm ? idm[2] : null, how: 'table' };
    }
    t = /(?:\|\||\?\?|:)\s*$/.exec(around);
    if (t && /startsWith\(|ROUTES\b|PAGES\b|\bpath\b|\bhash\b/.test(S)) return weakEv ?? { id: null, how: 'default' };
  }
  return weakEv;
}

const normId = (s) => {
  const t = String(s).replace(/^#?\/*/, '').replace(/[?#].*$/, '').replace(/\/+$/, '');
  return t ? kebab(t.replace(/\//g, '-')) : 'home';
};

function detectViews(cache, rootDirs, entry, htmlRoot, relOf) {
  const views = new Map(); // file -> { id, how, name }
  const routers = [entry];
  const entrySrc = cache.parseMarkupFile(entry, relOf(entry)).src;
  const scan = (routerFile) => {
    const doc = cache.parseMarkupFile(routerFile, relOf(routerFile));
    const imports = importMap(doc.src, path.dirname(routerFile), htmlRoot);
    const found = [];
    for (const [name, file] of imports) {
      if (file === routerFile || CHROME_NAMES.test(name)) continue;
      const sub = cache.parseMarkupFile(file, relOf(file));
      if (!sub.els.length) continue;
      const ev = viewEvidence(doc.src, name);
      const inViewDir = VIEW_DIR.test(file) && new RegExp(`(?<![\\w$])${name.replace(/\$/g, '\\$')}(?![\\w$])`).test(doc.src.replace(/^.*\bimport\b.*$/gm, ''));
      if (ev || inViewDir) found.push({ file, name, id: ev && ev.id ? normId(ev.id) : null, how: ev ? ev.how : 'directory', weak: Boolean(ev?.weak) && !inViewDir });
    }
    // A router whose views are all weak switches nothing: they are conditions inside its page, and it adds no views (whatever the order
    // of the routers). A router with a real switch keeps its weak views too, as before (owner, 2026-12-04).
    return found.every((v) => v.weak) ? [] : found;
  };
  let found = scan(entry);
  if (found.length < 2) {
    // the entry only mounts an App/AppShell: look in the files it imports
    const direct = [...importMap(entrySrc, path.dirname(entry), htmlRoot).values()];
    for (const f of direct) {
      if (found.some((x) => x.file === f)) continue;
      routers.push(f);
      const more = scan(f).filter((x) => !found.some((y) => y.file === x.file));
      if (more.length >= 2 || !found.length) found = [...found, ...more];
    }
  }
  const ids = new Set();
  for (const v of found) {
    let id = v.id || kebab(v.name.replace(/(Page|View|Tab|Panel|Screen)$/, '')) || kebab(v.name);
    if (ids.has(id)) id = `${id}-${kebab(v.name)}`;
    let n = 2;
    while (ids.has(id)) id = `${id.replace(/-\d+$/, '')}-${n++}`;
    ids.add(id);
    views.set(v.file, { id, how: v.how, name: v.name, weak: v.weak });
  }
  return { views, routers };
}

function closure(cache, start, stop, htmlRoot, relOf) {
  const files = new Set();
  const queue = [start];
  while (queue.length) {
    const f = queue.shift();
    if (files.has(f) || (stop.has(f) && f !== start)) continue;
    files.add(f);
    if (!CODE_EXT.test(f)) continue;
    const src = cache.read(f);
    for (const spec of localImports(src)) {
      const r = resolveLocal(f, spec, htmlRoot);
      if (r && (CODE_EXT.test(r) || /\.css$/i.test(r))) queue.push(r);
    }
  }
  return [...files];
}

function readTier(appDir) {
  try {
    const m = /^Tier:\s*(Demo|Tester|Tool)/im.exec(fs.readFileSync(path.join(appDir, 'README.md'), 'utf8'));
    return m ? m[1] : null;
  } catch {
    return null;
  }
}

/** Find the pages of one app. Returns { pages: [{ id, kind, file, files, htmlFile? }], note }. */
export function discoverPages(appDir, cache = new FileCache()) {
  const rel = (p) => path.relative(appDir, p).split(path.sep).join('/');
  const all = walkFiles(appDir);
  const htmls = all.filter((f) => /\.html?$/i.test(f));
  if (!htmls.length && !all.some((f) => /\.[jt]sx$/.test(f))) return { pages: [], note: 'no UI files' };
  const pages = [];
  const used = new Set();
  const takeId = (id) => {
    let out = id;
    let n = 2;
    while (used.has(out)) out = `${id}-${n++}`;
    used.add(out);
    return out;
  };
  for (const html of htmls) {
    const doc = cache.parseMarkupFile(html, rel(html));
    const htmlRoot = path.dirname(html);
    const mod = doc.els.find((e) => e.name === 'script' && /module/.test(attrText(e, 'type') || '') && attrText(e, 'src'));
    const mount = doc.els.find((e) => /^(?:root|app)$/.test(attrText(e, 'id') || '') && e.name === 'div');
    const entry = mod ? resolveLocal(html, attrText(mod, 'src'), htmlRoot) : null;
    if (mount && entry && /\.[jt]sx?$/.test(entry) && !doc.els.some((e) => e.name === 'main' || e.name === 'h1')) {
      // single-page app
      const { views } = detectViews(cache, [], entry, htmlRoot, rel);
      // A vendored component (shared/gateway-trace, ...) that a page renders behind a mode check looks like a routed view to viewEvidence():
      // it is pinned byte for byte, so it is never a page of its own. Page discovery stays by folder (page ids do not move); the rules
      // still judge such a file by its bytes (isVendoredFile in buildUnit).
      for (const vf of [...views.keys()]) if (isVendoredPath(appDir, vf)) views.delete(vf);
      // No switch between pages is left, only conditions inside one (`entry.outcome === 'held' && <ApproveButtons/>`): the app is one page,
      // "index", not a page named after the condition (muse-LAB after #60 lost its allowlisted index page that way).
      if (views.size && [...views.values()].every((v) => v.weak)) views.clear();
      const stop = new Set(views.keys());
      const chrome = closure(cache, entry, stop, htmlRoot, rel);
      const cssLinks = doc.els.filter((e) => e.name === 'link' && /stylesheet/i.test(attrText(e, 'rel') || '')).map((e) => resolveLocal(html, attrText(e, 'href'), htmlRoot)).filter(Boolean);
      if (views.size >= 2 || views.size === 1) {
        for (const [vf, v] of views) {
          const own = closure(cache, vf, new Set([...stop].filter((x) => x !== vf)), htmlRoot, rel);
          pages.push({ id: takeId(views.size === 1 ? v.id : v.id), kind: 'view', file: rel(vf), view: vf, how: v.how, files: [...new Set([...chrome, ...own, ...cssLinks])], chrome, entry, htmlFile: html, htmlRoot, viewFile: vf, ownViewName: v.name, viewFiles: [...views.keys()] });
        }
      } else {
        pages.push({ id: takeId('index'), kind: 'app', file: rel(entry), files: [...new Set([...chrome, ...cssLinks])], chrome, entry, htmlFile: html, htmlRoot, viewFile: null });
      }
      continue;
    }
    // static HTML page: its markup, local scripts and stylesheets
    const files = [html];
    for (const e of doc.els) {
      const ref = e.name === 'script' ? attrText(e, 'src') : e.name === 'link' && /stylesheet/i.test(attrText(e, 'rel') || '') ? attrText(e, 'href') : null;
      const r = ref && resolveLocal(html, ref, htmlRoot);
      if (r) files.push(r);
    }
    const base = path.basename(html).replace(/\.html?$/i, '');
    const dirName = path.basename(path.dirname(html));
    let id = base === 'index' && pages.some((p) => p.id === 'index') ? kebab(dirName) : base;
    id = takeId(kebab(id) || 'index');
    pages.push({ id, kind: 'html', file: rel(html), files, chrome: [], entry: null, htmlFile: html, htmlRoot, viewFile: null });
  }
  return { pages, note: pages.length ? '' : 'no pages found' };
}

// ============================== page unit ==============================

/**
 * Build what the rules read: ordered markup, css sheets, and the text of every file of the page.
 * `order` is the element sequence of the page as a visitor meets it (layout before the view slot, view, layout after).
 */
function buildUnit(app, page, cache) {
  const rel = (p) => path.relative(app.dir, p).split(path.sep).join('/');
  const docs = [];
  const sheets = [];
  const scripts = [];
  const seenCss = new Set();
  const addCss = (p, importer) => {
    if (seenCss.has(p)) return;
    seenCss.add(p);
    const sheet = cache.parseCssFile(p);
    if (!sheet.relDone) {
      for (const r of sheet.rules) r.file = rel(p);
      sheet.relDone = true;
    }
    sheets.push({ path: p, file: rel(p), parsed: sheet, vendored: isVendoredFile(app.dir, p), editedKit: isEditedKit(p), name: path.basename(p), importer });
    for (const imp of sheet.imports) {
      const m = /@import\s+(?:url\()?\s*["']?([^"')\s;]+)/i.exec(imp);
      const r = m && resolveLocal(p, m[1], page.htmlRoot);
      if (r && /\.css$/i.test(r)) addCss(r, p);
    }
  };
  const isVendored = (p) => isVendoredFile(app.dir, p);
  for (const f of page.files) {
    if (/\.css$/i.test(f)) addCss(f, null);
    else if (/\.html?$/i.test(f) || /\.[jt]sx$/i.test(f)) {
      const doc = cache.parseMarkupFile(f, rel(f));
      docs.push({ ...doc, path: f, vendored: isVendored(f), editedKit: isEditedKit(f) });
    } else if (CODE_EXT.test(f)) scripts.push({ path: f, file: rel(f), text: cache.read(f), vendored: isVendored(f), editedKit: isEditedKit(f) });
  }
  // JSX files that are also plain scripts contribute their text too (api calls)
  const texts = [...docs.map((d) => ({ path: d.path, file: d.file, text: d.src, vendored: d.vendored, editedKit: d.editedKit })), ...scripts];
  // inline <style> blocks and style attributes are CSS too
  for (const d of docs) {
    for (const e of d.els) {
      if (e.name === 'style' && e.raw) {
        const parsed = { ...parseCss(e.raw, d.file), raw: e.raw, escapes: [] };
        // shift lines to the file
        const base = d.lineOf(e.innerStart) - 1;
        for (const r of parsed.rules) {
          r.line += base;
          for (const dd of r.decls) dd.line += base;
        }
        sheets.push({ path: d.path, file: `${d.file} <style>`, parsed, vendored: d.vendored, editedKit: d.editedKit, name: '<style>', inline: true });
      }
    }
  }
  // order
  let order = [];
  const layoutDocs = docs.filter((d) => !d.vendored && (page.chrome.includes(d.path) || page.kind !== 'view'));
  const viewDoc = page.viewFile ? docs.find((d) => d.path === page.viewFile) : null;
  const slotRe = /\{\s*(?:props\.)?children\s*\}|<(?:Page|Active|Outlet|CurrentView|View|Screen|Content)(?=[\s/>])/;
  // `({ children })` in a parameter list is not the slot; the JSX `{children}` is
  const findSlot = (src) => {
    for (const m of src.matchAll(new RegExp(slotRe.source, 'g'))) {
      if (m[0][0] === '{') {
        const before = src.slice(0, m.index).trimEnd().slice(-1);
        const after = src.slice(m.index + m[0].length).trimStart()[0];
        if ((before === '(' || before === ',') && (after === ')' || after === ',' || after === '=')) continue;
      }
      return m.index;
    }
    return -1;
  };
  let layout = null;
  let slot = -1;
  if (viewDoc) {
    const names = (page.viewName ? [page.viewName] : []).concat([...(app.viewNames || [])]);
    const cands = layoutDocs.filter((d) => d.path !== viewDoc.path).map((d) => {
      let s = findSlot(d.src);
      for (const n of names) {
        const k = d.src.search(new RegExp(`<${n.replace(/\$/g, '\\$')}(?=[\\s/>])`));
        if (k !== -1 && (s === -1 || k < s)) s = k;
      }
      return { d, s };
    }).filter((x) => x.s !== -1);
    cands.sort((a, b) => b.d.els.length - a.d.els.length);
    if (cands.length) {
      layout = cands[0].d;
      slot = cands[0].s;
    }
  } else if (docs.length) {
    layout = [...docs].filter((d) => !d.vendored).sort((a, b) => b.els.length - a.els.length)[0] || null;
  }
  if (layout && viewDoc) order = [...layout.els.filter((e) => e.index < slot), ...viewDoc.els, ...layout.els.filter((e) => e.index >= slot)];
  else if (layout) order = layout.els;
  const own = docs.filter((d) => !d.vendored);
  const all = docs.flatMap((d) => d.els.map((e) => Object.assign(e, { vendored: d.vendored })));
  const unitEls = all.filter((e) => !e.vendored);
  return { app, page, cache, docs, own, els: unitEls, allEls: all, order: order.filter((e) => !e.vendored), sheets, texts, layout, slot, viewDoc };
}

// ============================== render forest (component boundaries) ==============================
//
// The flat element list of a page says what is WRITTEN in its files. The render forest says what RENDERS: every
// component use site (`<LiveForm/>`) is expanded into copies of the elements that component returns, so
//   - a component's primary is judged where the component is USED (inside the ternary arm, the dialog, the loop that
//     holds the use site) and counts once per use site,
//   - heading order runs through child components,
//   - JSX handed over as an attribute (`render={() => <b/>}`, `actions={<b/>}`) renders where its host element is.
// Components are followed in the same file and, when the import resolves under the app root, in imported files.
// A component that is never used on the page, and the JSX at module level, are roots of their own. The page's view
// is mounted at the layout's slot (`{children}` / `<Outlet/>`) when nothing in the layout names it. Another page's view
// is never expanded. Limits: render helpers called as functions (`{renderRow()}`) and components held in variables
// (`const C = cond ? A : B; <C/>`) are not followed; their markup counts once where it is written.

const DECL_LINE = /^[A-Za-z_$(@][^\n]*/gm;
const FN_DECL = /^(export\s+(default\s+)?)?(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)?/;
const VAR_DECL = /^(export\s+)?(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*(?::[^=]+)?=/;
const CLASS_DECL = /^(export\s+(default\s+)?)?class\s+([A-Za-z_$][\w$]*)/;
const DEFAULT_ALIAS = /^export\s+default\s+(?:(?:React\.)?(?:memo|forwardRef|observer)\(\s*(?:function\s*([A-Za-z_$][\w$]*)?|([A-Za-z_$][\w$]*))|([A-Za-z_$][\w$]*)\s*;?\s*$)/;
const WRAP_ALIAS = /=\s*(?:React\.)?(?:memo|forwardRef|observer)\(\s*([A-Z][\w$]*)\s*[,)]/;

/** Top-level declarations of a JSX file: [{ name, start, end, exportNames: [..] }]. A declaration is a statement that starts at column 0. */
function defsOf(doc) {
  if (doc._defs) return doc._defs;
  const src = doc.src;
  const starts = [...src.matchAll(DECL_LINE)].map((m) => ({ index: m.index, line: m[0] }));
  const defs = [];
  const exportsMap = new Map();
  starts.forEach((st, k) => {
    const end = k + 1 < starts.length ? starts[k + 1].index : src.length;
    let m;
    let def = null;
    if ((m = FN_DECL.exec(st.line))) {
      def = { name: m[3] || (m[2] ? '#default' : null), start: st.index, end, exportNames: [] };
      if (m[1]) def.exportNames.push(m[2] ? 'default' : m[3]);
    } else if ((m = VAR_DECL.exec(st.line))) {
      def = { name: m[2], start: st.index, end, exportNames: m[1] ? [m[2]] : [] };
    } else if ((m = CLASS_DECL.exec(st.line))) {
      def = { name: m[3], start: st.index, end, exportNames: m[1] ? [m[2] ? 'default' : m[3]] : [] };
    } else if ((m = DEFAULT_ALIAS.exec(st.line))) {
      const target = m[1] || m[2] || m[3];
      if (target) exportsMap.set('default', { alias: target });
      else def = { name: '#default', start: st.index, end, exportNames: ['default'] };
    } else if ((m = /^export\s*\{([^}]*)\}\s*;?\s*$/.exec(st.line))) {
      for (const part of m[1].split(',')) {
        const mm = /^\s*([\w$]+)(?:\s+as\s+([\w$]+))?\s*$/.exec(part);
        if (mm) exportsMap.set(mm[2] || mm[1], { alias: mm[1] });
      }
    }
    if (def) {
      const w = WRAP_ALIAS.exec(src.slice(def.start, Math.min(def.end, def.start + 240)));
      if (w) def.aliasOf = w[1];
      defs.push(def);
    }
  });
  for (const d of defs) for (const n of d.exportNames) exportsMap.set(n, { def: d });
  doc._defs = defs;
  doc._exports = exportsMap;
  return defs;
}
/** The definition a file exports under a name ('default' or a named export), following `memo(X)` and `export { X as Y }`. */
function exportedDef(doc, name) {
  defsOf(doc);
  const e = doc._exports.get(name);
  if (!e) return null;
  if (e.def) return followAlias(doc, e.def);
  const d = defsOf(doc).find((x) => x.name === e.alias);
  return d ? followAlias(doc, d) : null;
}
function followAlias(doc, def, depth = 0) {
  if (def.aliasOf && depth < 4 && !topEls(doc, def).length) {
    const t = defsOf(doc).find((x) => x.name === def.aliasOf);
    if (t && t !== def) return followAlias(doc, t, depth + 1);
  }
  return def;
}
/** The elements a definition writes at its top level (not nested in another element), in source order. */
function topEls(doc, def) {
  if (!def._top) def._top = doc.root.children.filter((e) => e.index >= def.start && e.index < def.end);
  return def._top;
}
function bindingsOf(doc) {
  if (doc._bind) return doc._bind;
  const out = new Map();
  for (const m of doc.src.matchAll(/\bimport\s+([^'"()]+?)\s+from\s+["']([^"']+)["']/g)) {
    const clause = m[1].trim();
    const named = /\{([^}]*)\}/.exec(clause);
    if (named) {
      for (const part of named[1].split(',')) {
        const mm = /^\s*([\w$]+)(?:\s+as\s+([\w$]+))?\s*$/.exec(part);
        if (mm) out.set(mm[2] || mm[1], { spec: m[2], imported: mm[1] });
      }
    }
    const rest = (named ? clause.replace(named[0], '') : clause).trim().replace(/,\s*$/, '');
    if (/^[A-Za-z_$][\w$]*$/.test(rest)) out.set(rest, { spec: m[2], imported: 'default' });
  }
  for (const m of doc.src.matchAll(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*\w*[Ll]azy\w*\(\s*\(\)\s*=>\s*import\(\s*["']([^"']+)["']/g)) out.set(m[1], { spec: m[2], imported: 'default' });
  doc._bind = out;
  return out;
}

/** A resolver for component use sites of one page: element -> { def, doc } or null. */
function makeResolver(u) {
  const { app, page, cache } = u;
  const underApp = (p) => !path.relative(app.dir, p).startsWith('..');
  const vendored = (p) => isVendoredFile(app.dir, p);
  const otherViews = new Set((page.viewFiles || []).filter((f) => f !== page.viewFile));
  const memo = new Map();
  return (el) => {
    const o = origOf(el);
    if (!o.doc || !/^[A-Z][\w$]*$/.test(o.name)) return null;
    const key = `${o.doc.path}|${o.name}`;
    if (memo.has(key)) return memo.get(key);
    let found = null;
    const local = defsOf(o.doc).find((d) => d.name === o.name);
    if (local) found = { def: followAlias(o.doc, local), doc: o.doc };
    else {
      const b = bindingsOf(o.doc).get(o.name);
      if (b && (b.spec.startsWith('.') || b.spec.startsWith('/'))) {
        const target = resolveLocal(o.doc.path, b.spec, page.htmlRoot);
        if (target && CODE_EXT.test(target) && underApp(target) && !vendored(target)) {
          const tdoc = cache.parseMarkupFile(target, path.relative(app.dir, target).split(path.sep).join('/'));
          const def = exportedDef(tdoc, b.imported);
          // another page's view is a different page, not a part of this one
          if (def && !(otherViews.has(target) && def === exportedDef(tdoc, 'default'))) found = { def, doc: tdoc };
        }
      }
    }
    if (found && vendored(found.doc.path)) found = null;
    if (found && !topEls(found.doc, found.def).length) found = null;
    memo.set(key, found);
    return found;
  };
}

/** Where inside a component's definition a prop is rendered (`{actions}`, `{props.actions && ..}`, `{render()}`): a text index, or -1. */
function receiverSpot(r, name) {
  if (!/^[A-Za-z_$][\w$]*$/.test(name) || name === 'children') return -1;
  const text = r.doc.src.slice(r.def.start, r.def.end);
  const m = new RegExp(String.raw`(?<![(\w$])\{\s*(?:props\.)?${name.replace(/\$/g, '\\$')}\b\s*(?=[}&?(.])`).exec(text);
  return m ? r.def.start + m.index : -1;
}

/** Build the forest of a unit: { roots, all } where `all` lists every element clone. */
function buildForest(u) {
  const resolve = makeResolver(u);
  const cache = u.cache;
  const unitDocs = u.docs.filter((d) => !d.vendored).map((d) => cache.parseMarkupFile(d.path, d.file));
  const jsxDocs = unitDocs.filter((d) => d.kind === 'jsx');
  const referenced = new Set();
  for (const d of jsxDocs) {
    for (const el of d.els) {
      const r = resolve(el);
      if (!r) continue;
      if (r.doc === d && el.index >= r.def.start && el.index < r.def.end) continue;
      referenced.add(r.def);
    }
  }
  // the page's own view: mounted at the layout slot when no component in the layout names it
  let viewSpec = null;
  let viewDef = null;
  if (u.page.viewFile) {
    const vdoc = jsxDocs.find((d) => d.path === u.page.viewFile);
    if (vdoc) {
      const def = exportedDef(vdoc, 'default') || defsOf(vdoc).find((x) => x.name === u.page.ownViewName);
      viewDef = def || null;
      if (def && !referenced.has(def) && topEls(vdoc, def).length) viewSpec = { doc: vdoc, def };
    }
  }
  const state = { n: 0, count: 0, all: [], docs: new Set(), defs: new Set() };
  const clone = (el, parent, inst, stack) => {
    const c = { ...el, orig: el, parent, inst, children: [], rendered: [], slotted: [], attrBlocks: [] };
    state.all.push(c);
    state.count += 1;
    for (const k of el.children) c.children.push(clone(k, c, inst, stack));
    for (const ab of el.attrBlocks || []) {
      const cc = { ...ab, orig: ab, parent: c, inst, children: [], rendered: [], slotted: [], attrBlocks: [], isContainer: true };
      for (const k of ab.children) cc.children.push(clone(k, cc, inst, stack));
      c.attrBlocks.push(cc);
    }
    if (el.name !== '#frag' && state.count < 30000) {
      const r = resolve(el);
      if (r && !stack.includes(r.def)) {
        state.docs.add(r.doc);
        state.defs.add(r.def);
        state.n += 1;
        const inst2 = state.n;
        c.rendered = topEls(r.doc, r.def).map((e) => { const x = clone(e, c, inst2, [...stack, r.def]); x.componentUse = c; x.defSrc = r.doc && r.doc.src ? r.doc.src.slice(r.def.start, r.def.end) : null; return x; });
        if (r.def === viewDef) for (const x of c.rendered) x.isViewRoot = true;
        // JSX passed as a prop renders where the component renders that prop; when that spot is not found it stays at the host
        const inside = c.rendered.flatMap((x) => [x, ...descendantsOf(x)]).filter((x) => !x.isContainer);
        for (const ab of [...c.attrBlocks]) {
          const spot = receiverSpot(r, ab.attrName);
          if (spot < 0) continue;
          let target = null;
          for (const x of inside) {
            if (x.src !== r.doc.src || x.index > spot || spot >= x.innerEnd) continue;
            if (!target || x.innerStart >= target.innerStart) target = x;
          }
          if (!target) continue;
          c.attrBlocks.splice(c.attrBlocks.indexOf(ab), 1);
          ab.parent = target;
          ab.sortIndex = spot;
          target.attrBlocks.push(ab);
        }
      }
    }
    return c;
  };
  const roots = [];
  const addRoot = (doc, def, els) => {
    if (def) state.defs.add(def);
    state.n += 1;
    const inst = state.n;
    for (const e of els) {
      const root = clone(e, null, inst, def ? [def] : []);
      if (def && def === viewDef) root.isViewRoot = true;
      roots.push(root);
    }
  };
  for (const d of unitDocs) {
    if (d.kind !== 'jsx') {
      addRoot(d, null, d.root.children);
      continue;
    }
    const defs = defsOf(d);
    const inDef = (e) => defs.some((f) => e.index >= f.start && e.index < f.end);
    const moduleEls = d.root.children.filter((e) => !inDef(e));
    if (moduleEls.length) addRoot(d, null, moduleEls);
    for (const def of defs) {
      if (referenced.has(def) || (viewSpec && viewSpec.def === def)) continue;
      const els = topEls(d, def);
      if (els.length) addRoot(d, def, els);
    }
  }
  if (viewSpec) {
    state.defs.add(viewSpec.def);
    state.n += 1;
    const vroots = topEls(viewSpec.doc, viewSpec.def).map((e) => clone(e, null, state.n, [viewSpec.def]));
    for (const v of vroots) v.isViewRoot = true;
    let host = null;
    if (u.layout && u.slot >= 0) {
      for (const c of state.all) {
        if (c.isContainer || c.src !== u.layout.src || !(c.innerStart <= u.slot && u.slot < c.innerEnd)) continue;
        if (!host || c.innerStart >= host.innerStart) host = c;
      }
    }
    if (host) {
      for (const v of vroots) v.parent = host;
      host.slotted.push(...vroots);
    } else roots.push(...vroots);
  }
  // definitions that are only used through a cycle (A renders B renders A) are never reached from a root: each gets its own
  for (let pass = 0; pass < 3; pass += 1) {
    let added = false;
    for (const d of jsxDocs) {
      for (const def of defsOf(d)) {
        if (state.defs.has(def) || !referenced.has(def)) continue;
        const els = topEls(d, def);
        if (els.length) {
          addRoot(d, def, els);
          added = true;
        }
      }
    }
    if (!added) break;
  }
  return { roots, all: state.all, docs: state.docs };
}
const forestOf = (u) => {
  if (u._forest === undefined) {
    try {
      u._forest = buildForest(u);
    } catch {
      u._forest = null; // the rules fall back to the flat element list
    }
  }
  return u._forest;
};

// ---- exclusivity in the forest
const pathTo = (n) => {
  const out = [];
  for (let e = n; e; e = e.parent) out.push(e);
  return out.reverse();
};
const LIT = String.raw`("[^"\n]*"|'[^'\n]*'|-?\d+(?:\.\d+)?|true|false|null)`;
const EQ_BEFORE = new RegExp(String.raw`([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)\s*(?<![!=<>])(===?)\s*${LIT}\s*(?:&&|\?)\s*\(?\s*$`);
const FLAG_BEFORE = /(?<![\w$.])([A-Za-z_$][\w$]*)\s*(?:&&|\?)\s*\(?\s*$/;
const litValue = (t) => (/^["']/.test(t) ? t.slice(1, -1) : t);
/** `X === literal` a flag was defined as in this file (`const first = step === 0;`), or null. */
function flagDef(src, id) {
  const m = new RegExp(String.raw`\b(?:const|let|var)\s+${id.replace(/\$/g, '\\$')}\s*=\s*([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)\s*(?<![!=<>])(===?)\s*${LIT}\s*[;\n]`).exec(src);
  return m ? { expr: m[1], lit: litValue(m[3]) } : null;
}
/** Conditions `X === literal` that must hold for this element to render (written right before it: `X === 'a' && <A/>`). */
function existConds(n) {
  const o = origOf(n);
  if (o._ec !== undefined) return o._ec;
  const gap = gapBefore(o);
  let out = [];
  const m = EQ_BEFORE.exec(gap);
  if (m) out = [{ expr: m[1], lit: litValue(m[3]) }];
  else {
    const f = FLAG_BEFORE.exec(gap);
    const d = f && flagDef(o.src, f[1]);
    if (d) out = [d];
  }
  // A React `hidden={X === "lit"}` / `hidden={X !== "lit"}` attribute is an existence condition: the element
  // renders only while the expression takes the other literal. Tab panels use this (one visible at a time),
  // so two panels hidden on complementary literals never render together.
  const h = attrOf(o, 'hidden');
  if (h && h.type === 'expr') {
    const hm = new RegExp(String.raw`^\s*([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)\s*(?<![!=<>])([!=]==?)\s*${LIT}\s*$`).exec(h.text);
    if (hm) out = [...out, { expr: hm[1], lit: litValue(hm[3]), neg: hm[2] !== '==' }];
  }
  // `{X && (<el/>)}` renders el only while X is truthy; `{!X && (<el/>)}` only while X is falsy. An element in
  // the X arm and an element in the !X arm never render together.
  if (!out.length) {
    // Bound the scan: a `{X && (` gate opens with a brace; look only from the gap's last `{`.
    const brace = gap.lastIndexOf('{');
    const tail = brace < 0 ? '' : gap.slice(brace);
    const am = /^\{\s*(!?)\s*\(?\s*([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)\s*\)?\s*&&\s*\(?\s*$/.exec(tail);
    if (am) out = [{ expr: am[2], lit: am[1] !== '!' }];
  }
  o._ec = out;
  return out;
}
const PRIMARY_TOKEN = /^primary$|^(?:btn|button)[-_]*primary$|[-_]primary$/;
const STRING_RE = /(["'`])((?:\\.|(?!\1)[^\\])*)\1/g;
/** `className={X === 1 ? "btn primary" : "btn"}`: the element is primary only while X === literal -> { expr, lit }, or null. */
function primaryCond(n) {
  const o = origOf(n);
  if (o._pc !== undefined) return o._pc;
  o._pc = null;
  const a = attrOf(o, 'className', 'class');
  if (!a || a.type !== 'expr') return null;
  const TERN = new RegExp(String.raw`([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)\s*(?:(?<![!=<>])(===?|!==?)\s*${LIT}\s*)?\?\s*(["'])((?:\\.|(?!\4)[^\\])*)\4\s*:\s*(["'])((?:\\.|(?!\6)[^\\])*)\6`, 'g');
  const hasPrimary = (str) => str.split(/\s+/).some((t) => PRIMARY_TOKEN.test(t));
  const hits = [];
  for (const m of a.text.matchAll(TERN)) {
    const t = hasPrimary(m[5]);
    const f = hasPrimary(m[7]);
    if (t !== f) hits.push({ m, t });
  }
  if (hits.length !== 1) return null;
  const { m, t } = hits[0];
  // no other quoted piece of the expression may carry the primary class
  const rest = a.text.slice(0, m.index) + a.text.slice(m.index + m[0].length);
  for (const sm of rest.matchAll(STRING_RE)) if (sm[2].split(/\s+/).some((x) => PRIMARY_TOKEN.test(x))) return null;
  let cond = null;
  if (m[2]) {
    const positive = m[2] === '==' || m[2] === '===';
    if ((positive && t) || (!positive && !t)) cond = { expr: m[1], lit: litValue(m[3]) };
  } else {
    const d = flagDef(o.src, m[1]);
    if (d && t) cond = d;
  }
  o._pc = cond;
  return cond;
}
function condsExclusive(pa, pb, withClass) {
  const collect = (nodes) => nodes.flatMap((n) => {
    const own = existConds(n).map((c) => ({ ...c, inst: n.inst }));
    if (withClass && !n.isContainer) {
      const pc = primaryCond(n);
      if (pc && n === nodes[nodes.length - 1]) own.push({ ...pc, inst: n.inst });
    }
    return own;
  });
  const ca = collect(pa);
  const cb = collect(pb);
  return ca.some((x) => cb.some((y) => x.inst === y.inst && x.expr === y.expr && (x.lit !== y.lit || Boolean(x.neg) !== Boolean(y.neg))));
}
/** True when two siblings of one parent are different states: arms of one ternary, different early returns, a component's early-return states vs what it passes through. */
function siblingsExclusive(x, y) {
  if (x.inst === y.inst) {
    if (guardOf(x) !== guardOf(y)) return true;
    const cx = chainInfo(x);
    const cy = chainInfo(y);
    return Boolean(cx && cy && cx.chain === cy.chain && cx.branch !== cy.branch);
  }
  const px = x.parent;
  const rx = Boolean(px && px.rendered.includes(x));
  const ry = Boolean(y.parent && y.parent.rendered.includes(y));
  if (rx !== ry) return guardOf(rx ? x : y) !== null;
  return false;
}
/** True when a and b (forest nodes) can never render together. withClass: also use `X === literal ? "primary" : ""` class conditions. */
function exclusiveTree(a, b, withClass = false) {
  const pa = pathTo(a);
  const pb = pathTo(b);
  let k = 0;
  while (k < pa.length && k < pb.length && pa[k] === pb[k]) k += 1;
  if (k === pa.length || k === pb.length) return false;
  if (siblingsExclusive(pa[k], pb[k])) return true;
  return condsExclusive(pa.slice(k), pb.slice(k), withClass);
}

// ============================== rules ==============================

const mk = (rule, status, detail = '', locs = []) => ({ rule, status, detail, locs });
const PASS = (rule, detail = '') => mk(rule, 'PASS', detail);
const loc = (el, msg = '') => ({ file: el.file, line: el.line, msg });
const fmt = (l) => `${l.file}:${l.line}${l.msg ? ` ${l.msg}` : ''}`;
const first = (locs, n = 3) => locs.slice(0, n).map(fmt).join('; ') + (locs.length > n ? ` (+${locs.length - n} more)` : '');
const ownSheets = (u) => u.sheets.filter((s) => !s.vendored && s.name !== 'standalone-ui.css');

// Chrome, for the "which buttons are page actions" test (P9): the app shell BAR only. The page-level header (.shell-bar,
// role=banner, or a legacy top bar), <nav>, skip links. A <header> inside <main>, a section, an article, an aside, a form,
// a list item, a table or a dialog is page content, and so is anything the page's own view renders, and a wrapper such as
// <div class="shell"> around the whole app.
const CONTENT_CONTAINER = /^(?:main|section|article|aside|form|li|table|blockquote|dialog|FloatingDialog|Modal|Dialog|Drawer)$/;
const isShellHeader = (a) => a.name === 'header' && (hasClass(a, /^shell-bar$|^topbar$|^top$|^app-header$|^site-header$/) || attrText(a, 'role') === 'banner' || ![a, ...ancestors(a)].some((x) => (x !== a && (CONTENT_CONTAINER.test(x.name) || isDialogEl(x))) || x.isViewRoot));
const inShellChrome = (el) => ancestors(el).some((a) => isShellHeader(a) || /^nav$/i.test(a.name) || hasClass(a, /^shell-bar$|^topbar$|^top$|^skip/));
// Looser test used for the banner-first check (P2): any header or nav, any shell-* wrapper.
const inChrome = (el) => ancestors(el).some((a) => /^(?:header|nav)$/i.test(a.name) || hasClass(a, /^shell(?:-|$)|^topbar$|^top$|^skip/));
const isDialogEl = (el) => attrText(el, 'role') === 'dialog' || attrOf(el, 'aria-modal') || /^(?:dialog|FloatingDialog|Modal|Dialog|Drawer)$/.test(el.name);
const inDialog = (el) => [el, ...ancestors(el)].some(isDialogEl);
const dialogRoot = (el) => [el, ...ancestors(el)].find(isDialogEl) || null;
// A notice and its own recovery button (Dismiss, Try again): the shell renders notices on every page, so P9's
// "buttons but no primary" count leaves that one button out (2026-12-05). A notice is a non-landmark element with
// class "notice" or role alert/status (also `role={c ? "alert" : "status"}`) that holds exactly ONE button: a
// form, section or decision region with several buttons (Approve / Deny) is page content and still counts.
const NOTICE_NOT = /^(?:form|section|article|main|aside|fieldset)$/;
const noticeRole = (a) => {
  const t = attrText(a, 'role');
  if (!t) return false;
  const arms = attrOf(a, 'role').type === 'expr' && t.includes('?') ? t.slice(t.indexOf('?') + 1) : t; // `c ? "alert" : "status"`: the arms, not the test
  const lits = [...arms.matchAll(/(["'])((?:(?!\1).)*)\1/g)].map((m) => m[2]);
  return (lits.length ? lits : [t]).every((v) => /^(?:alert|status)$/.test(v));
};
const isNoticeEl = (a) => !NOTICE_NOT.test(a.name) && (hasClass(a, /^notice$/) || noticeRole(a)) && descendantsOf(a).filter(isButtonEl).length === 1;
const inNotice = (el) => ancestors(el).some(isNoticeEl);

function isButtonEl(el) {
  const n = el.name;
  if (n === 'button') return true;
  if (n === 'input') return /^(?:button|submit|reset)$/i.test(attrText(el, 'type') || '');
  if (attrText(el, 'role') === 'button') return true;
  if (/^(?:Button|Btn|\w*Button|\w*Btn)$/.test(n) && !/^(?:Mode|Theme|Presenter)\w*Toggle$/.test(n)) return true;
  if (n === 'a' && hasClass(el, /^(?:btn|button)(?:[-_].*)?$/)) return true;
  return false;
}
const isPrimaryEl = (el) => {
  if (!isButtonEl(el)) return false;
  if (hasClass(el, /^primary$|^(?:btn|button)[-_]*primary$|[-_]primary$/)) return true;
  const v = attrOf(el, 'variant', 'kind', 'appearance');
  if (v && /["']primary["']|^primary$/.test(v.text)) return true;
  return el.attrs.has('primary') && el.attrs.get('primary').type === 'bool';
};
// A selector or a disclosure, not an action: tabs, toggles, switches, disclosures (aria-expanded). `aria-current` is NOT one:
// standard section 9 keeps the selected state in aria-pressed / aria-selected.
const SELECTOR_ROLES = /^(?:tab|switch|checkbox|radio|menuitemcheckbox|menuitemradio|option|treeitem)$/;
const isTabLike = (el) => SELECTOR_ROLES.test(attrText(el, 'role') || '') || ['aria-selected', 'aria-pressed', 'aria-expanded', 'aria-checked'].some((n) => el.attrs.has(n)) || hasClass(el, /tab|toggle|chip|pill|tree/i);

// ---- P1
function ruleP1(u) {
  const R = 'P1';
  const bars = u.els.filter((e) => hasClass(e, /^shell-bar$/) || e.name === 'InspectorShell' || e.name === 'ShellBar');
  const legacy = u.els.filter((e) => hasClass(e, /^topbar$/) || (e.name === 'header' && hasClass(e, /^(?:top|topbar|app-header|site-header)$/)));
  const headers = u.els.filter((e) => e.name === 'header' && !ancestors(e).some((a) => /^(?:main|section|article|aside|nav|dialog|form|li|table|blockquote|FloatingDialog|Modal)$/.test(a.name) || isDialogEl(a)));
  if (!bars.length) {
    if (legacy.length) return mk(R, 'DRIFT', `legacy header (.${classTokens(legacy[0]).join('.')}) instead of .shell-bar: ${first(legacy.map((e) => loc(e)))}`, legacy.map((e) => loc(e)));
    if (headers.length) return mk(R, 'DRIFT', `a <header> without .shell-bar: ${first(headers.map((e) => loc(e)))}`, headers.map((e) => loc(e)));
    return mk(R, 'DRIFT', 'no app shell (.shell-bar / InspectorShell) on this page');
  }
  const roots = bars.filter((e) => e.name !== 'InspectorShell' ? hasClass(e, /^shell-bar$/) : true);
  if (roots.length > 1) return mk(R, 'DRIFT', `${roots.length} app shells on one page (${first(roots.map((e) => loc(e)))})`, roots.map((e) => loc(e)));
  if (headers.length > 1) return mk(R, 'DRIFT', `${headers.length} page headers (${first(headers.map((e) => loc(e)))}); one shell header per page`, headers.map((e) => loc(e)));
  if (bars.some((e) => e.name === 'InspectorShell' || e.name === 'ShellBar')) return PASS(R, 'InspectorShell component');
  const rules = u.sheets.flatMap((s) => s.parsed.rules.map((r) => ({ r, s })));
  const sh = rules.filter(({ r }) => selParts(r.selector).some((p) => classesOfCompound(subjectOf(p)).includes('shell-bar') || /\.shell-bar\b/.test(p)));
  if (!sh.length) return mk(R, 'DRIFT', `.shell-bar is used (${fmt(loc(bars[0]))}) but no loaded stylesheet styles it`, [loc(bars[0], 'unstyled .shell-bar')]);
  const decls = sh.flatMap(({ r }) => r.decls);
  const dark = decls.some((d) => /--box-dark/.test(d.value));
  const rule3 = decls.some((d) => /--accent-gradient/.test(d.value) && /border/.test(d.prop));
  if (!dark || !rule3) return mk(R, 'WARN', `.shell-bar ${!dark ? 'does not use --box-dark ' : ''}${!rule3 ? 'has no --accent-gradient rule under the bar' : ''}`.trim());
  return PASS(R);
}

// ---- M1 (also used by P2)
function findToggle(u) {
  const el = u.els.find((e) =>
    /^(?:ModeToggle|SourceToggle|MockRealToggle|ModeSwitch|MockRealSwitch)$/.test(e.name) ||
    hasClass(e, /mode-toggle|modetoggle|source-toggle|mode-switch|mock-real/i) ||
    /^mode(?:-(?:mock|real|live))?$/i.test(attrText(e, 'data-testid') || ''));
  if (el) return el;
  for (const e of u.els) {
    if (!e.children.length) continue;
    const btns = realKids(e).filter((c) => c.name === 'button').map((c) => innerPlain(c).toLowerCase());
    if (btns.includes('mock') && (btns.includes('real') || btns.includes('live'))) return e;
  }
  return null;
}
function ruleM1(u) {
  const R = 'M1';
  const t = findToggle(u);
  if (!t) return mk(R, 'DRIFT', 'no visible Mock / Real toggle on this page (rule 19)');
  const wired = u.texts.some((x) => /\/api\/mode\b/.test(x.text));
  if (!wired) return mk(R, 'WARN', `toggle at ${fmt(loc(t))} but nothing in this page's files calls /api/mode (a toggle that only shows the mode does not meet rule 19)`, [loc(t)]);
  return PASS(R);
}

// ---- P2
const BANNER_NAME = /^(?:ModeBanner|HostedBanner|SimBanner|SimulationBanner|Banner)$/;
const isBannerEl = (e) => BANNER_NAME.test(e.name) || hasClass(e, /^banner$|(?:^|[-_])banner(?:$|[-_])|^banner[-_]/) && !hasClass(e, /^banner__/ ) || (attrText(e, 'role') === 'note' && hasClass(e, /banner|sim|mode|notice/i));
const CONTENT_TAG = /^(?:h[1-6]|section|article|form|table|p|pre|ul|ol|dl|button|input|select|textarea|details|img)$/;
function ruleP2(u, tier) {
  const R = 'P2';
  // Rule 2 (owner, 2026-11-28): the real-or-mock modal replaces the simulation banner. It is an overlay, so its position in the tree does not matter.
  // Only the pinned component counts: the element must be imported from mode-modal/ModeModal (a local stub named ModeModal does not pass), and an old banner
  // still rendered next to it is flagged, because the modal replaces the banner rather than adding to it.
  const modal = u.els.find((e) => e.name === 'ModeModal');
  // The import must be in the same file as the rendered element: an import elsewhere (a pin test) does not prove the rendered one is not a local stub.
  const pinnedImport = !!modal && u.texts.some((x) => !x.vendored && x.file === modal.file && /\bimport\s+(?:ModeModal\b|\{[^}]*\bdefault\s+as\s+ModeModal\b[^}]*\})[^;]*\bfrom\s+["'][^"']*(?<![\w-])mode-modal\/ModeModal(?:\.jsx?)?["']/.test(x.text));
  if (modal && pinnedImport) {
    const oldBanner = u.els.find(isBannerEl);
    if (oldBanner) return mk(R, 'WARN', `the real-or-mock modal is mounted (${fmt(loc(modal))}) but an old banner is still rendered at ${fmt(loc(oldBanner))}; the modal replaces it`, [loc(oldBanner, 'old banner')]);
    return PASS(R, `real-or-mock modal at ${fmt(loc(modal))}`);
  }
  const list = u.order.length ? u.order : u.els;
  const bi = list.findIndex(isBannerEl);
  let banner = bi >= 0 ? list[bi] : null;
  if (!banner) {
    banner = u.els.find(isBannerEl) || null;
    if (!banner) {
      if (tier === 'Tool') return mk(R, 'INFO', 'Tool tier: no simulation banner (rule 2 does not apply to Tool apps)');
      return mk(R, 'DRIFT', 'no simulation banner (.banner role="note" or ModeBanner) on this page');
    }
    return PASS(R, `banner at ${fmt(loc(banner))} (in a component file, its position is not verified)`);
  }
  const isComp = /^[A-Z]/.test(banner.name);
  const dynamic = isComp || (attrOf(banner, 'data-state') && attrOf(banner, 'data-state').type === 'expr') || (banner.src.slice(banner.innerStart, banner.innerEnd).includes('{') && innerPlain(banner).includes('\u0001'));
  const plain = innerPlain(banner);
  if (!isComp && !hasText(banner)) return mk(R, 'DRIFT', `the banner is empty: ${fmt(loc(banner))}`, [loc(banner, 'empty banner')]);
  const before = list.slice(0, bi).filter((e) => !inChrome(e) && !isBannerEl(e) && !e.vendored && !ancestors(e).some(isBannerEl) && (CONTENT_TAG.test(e.name) || hasClass(e, /^(?:card|panel|page-title|hero)$/)) && !(e.name === 'input' && attrText(e, 'type') === 'hidden'));
  if (before.length) return mk(R, 'DRIFT', `${before[0].name === 'p' ? 'text' : `<${before[0].name}>`} at ${fmt(loc(before[0]))} comes before the banner (${fmt(loc(banner))}); the banner must be the first content element`, [loc(before[0], 'before the banner')]);
  if (!dynamic && /\b(?:live|real|production)\b/i.test(plain) && !/\b(?:mock|simulat|fake|offline|demo|sample|not real)/i.test(plain)) {
    return mk(R, 'DRIFT', `the banner text is static and says live/real, never mock: "${plain.slice(0, 60)}" (${fmt(loc(banner))})`, [loc(banner, 'hardcoded live banner')]);
  }
  if (!dynamic && findToggle(u)) return mk(R, 'WARN', `the banner text is static ("${plain.slice(0, 50)}") while the page has a Mock / Real toggle: it cannot state the current mode (${fmt(loc(banner))})`, [loc(banner, 'static banner')]);
  return PASS(R);
}

// ---- P3
function px(v) {
  const m = /^(-?\d*\.?\d+)(px|rem|em|ch|vw|%)?$/.exec(String(v).trim());
  if (!m) return null;
  const n = parseFloat(m[1]);
  switch (m[2]) {
    case 'rem': case 'em': return n * 16;
    case 'ch': return n * 8;
    case 'vw': case '%': return null;
    default: return n;
  }
}
function ruleP3(u) {
  const R = 'P3';
  const mains = u.els.filter((e) => e.name === 'main' || attrText(e, 'role') === 'main');
  if (!mains.length) return mk(R, 'DRIFT', 'no <main>: page content is not inside the page frame');
  const main = mains[0];
  const mainKids = realKids(main);
  const cand = [main, ...ancestors(main), ...mainKids.filter((c) => c.name !== 'header' && c.name !== 'nav').slice(0, 3)];
  const wrapperChildren = mainKids.length === 1 ? realKids(mainKids[0]).slice(0, 1) : [];
  cand.push(...wrapperChildren);
  if (u.page.viewFile) {
    const vd = u.docs.find((d) => d.path === u.page.viewFile);
    if (vd) cand.push(...realKids(vd.root).slice(0, 2));
  }
  cand.push(...u.els.filter((e) => e.name === 'body' || attrText(e, 'id') === 'root'));
  const classes = new Set(cand.flatMap((e) => classTokens(e)));
  const ids = new Set(cand.map((e) => attrText(e, 'id')).filter(Boolean));
  const tags = new Set(cand.map((e) => e.name));
  let frame = null;
  let centred = false;
  for (const s of u.sheets) {
    for (const r of s.parsed.rules) {
      if (r.at.some((a) => /max-width|min-width/.test(a))) continue;
      const hit = selParts(r.selector).some((p) => {
        const sub = subjectOf(p);
        return classesOfCompound(sub).some((c) => classes.has(c)) || (tags.has(tagOfCompound(sub)) && ['main', 'body'].includes(tagOfCompound(sub))) || (/^#([\w-]+)/.exec(sub) && ids.has(/^#([\w-]+)/.exec(sub)[1]));
      });
      if (!hit) continue;
      for (const d of r.decls) {
        if (d.prop === 'max-width') {
          const v = resolveVars(d.value, tokenMaps(u.sheets.flatMap((x) => x.parsed.rules)).light);
          const inner = /^(?:min|clamp)\(/.test(v) ? (v.match(/-?\d*\.?\d+(?:px|rem|em|ch)/g) || []).map(px).filter((x) => x !== null) : [px(v)];
          const best = inner.filter((x) => x !== null && x >= 600 && x <= 2400)[0];
          if (best) frame = { r, d };
        }
        if ((d.prop === 'margin' && /\bauto\b/.test(d.value)) || (/^margin-(?:inline|left|right)/.test(d.prop) && /\bauto\b/.test(d.value))) centred = true;
        if (d.prop === 'margin-inline' && /auto/.test(d.value)) centred = true;
      }
    }
  }
  if (!frame) return mk(R, 'DRIFT', `<main> (${fmt(loc(main))}) has no centred max-width frame (max-width 600px..2400px, standard 2200px) in the loaded CSS`, [loc(main, 'no page frame')]);
  if (!centred) return mk(R, 'WARN', `the page frame at ${frame.r.file}:${frame.d.line} has a max-width but is not centred (margin: 0 auto)`);
  return PASS(R);
}

// ---- P4
function ruleP4(u) {
  const R = 'P4';
  const cards = u.els.filter((e) => hasClass(e, /^card(?:--[\w-]+)?$/));
  if (!cards.length) return mk(R, 'INFO', 'no cards on this page (optional)');
  const rules = ownSheets(u).concat(u.sheets.filter((s) => s.name === 'standalone-ui.css')).flatMap((s) => s.parsed.rules);
  const cardRules = rules.filter((r) => selParts(r.selector).some((p) => classesOfCompound(subjectOf(p)).includes('card') && !classesOfCompound(subjectOf(p)).some((c) => /^card-/.test(c) && c !== 'card')));
  if (!cardRules.length) return mk(R, 'DRIFT', `.card is used (${fmt(loc(cards[0]))}) but no loaded stylesheet defines it`, [loc(cards[0], 'unstyled .card')]);
  const edges = cardRules.flatMap((r) => r.decls.filter((d) => d.prop === 'border-top' || d.prop === 'border-top-color').map((d) => ({ d, r })));
  const bad = edges.filter(({ d }) => scanColourLiterals(d.value).length);
  if (bad.length) return mk(R, 'DRIFT', `card top edge uses a colour literal, not a token (${bad[0].r.file}:${bad[0].d.line})`, bad.map(({ d, r }) => ({ file: r.file, line: d.line, msg: 'card top edge literal' })));
  const thick = edges.some(({ d }) => /\b[34]px\b/.test(d.value));
  return thick ? PASS(R) : mk(R, 'INFO', 'cards have no 3-4px accent top edge (optional)');
}

// ---- P6
function ruleP6(u, tier) {
  const R = 'P6';
  const insp = u.els.filter((e) => hasClass(e, /^inspector(?:-layout)?$/) || e.name === 'InspectorLayout');
  if (insp.length) {
    const bad = insp.filter((e) => realKids(e).length < 3);
    if (bad.length) return mk(R, 'DRIFT', `inspector layout with ${realKids(bad[0]).length} part(s) at ${fmt(loc(bad[0]))}; it is tree + form + output`, [loc(bad[0], 'incomplete inspector')]);
    return PASS(R);
  }
  if (u.els.some((e) => e.name === 'InspectorShell')) return PASS(R, 'InspectorShell component');
  if (tier === 'Tester') {
    const probes = u.els.some((e) => e.name === 'form' || e.name === 'textarea') && u.els.some((e) => e.name === 'pre');
    if (probes) return mk(R, 'WARN', 'Tester page with a form and output but no inspector layout (tree + form + output)');
  }
  return mk(R, 'INFO', tier === 'Tester' ? 'no probing form on this page' : 'not used (fine outside Tester pages)');
}

// ---- P7
const TONE = /(?:^|[-_])(?:ok|good|success|pass|warn|warning|caution|info|danger|error|bad|fail|neutral|muted|accent|live|mock)$/i;
function ruleP7(u) {
  const R = 'P7';
  const chips = u.els.filter((e) => e.name === 'StatusChip' || hasClass(e, /^(?:[\w]+-)?(?:chip|pill)(?:--[\w-]+)?$/) && !hasClass(e, /__/));
  const bad = [];
  for (const c of chips) {
    const toned = classTokens(c).some((t) => TONE.test(t) || /\*$/.test(t)) || c.attrs.has('data-tone') || c.attrs.has('data-status') || c.attrs.has('tone') || c.attrs.has('status');
    if (!hasText(c) && !attrOf(c, 'children')) bad.push(loc(c, `${toned ? 'toned ' : ''}chip has no text (colour alone)`));
  }
  const rules = ownSheets(u).flatMap((s) => s.parsed.rules);
  const chipRules = rules.filter((r) => selParts(r.selector).some((p) => classesOfCompound(subjectOf(p)).some((c) => /(?:^|-)(?:chip|pill)(?:--|$)/.test(c) && !/__/.test(c))));
  for (const r of chipRules) {
    for (const d of r.decls) {
      if (/^(?:color|background(?:-color)?|border(?:-color)?|border)$/.test(d.prop)) {
        const lit = scanColourLiterals(d.value);
        if (lit.length) bad.push({ file: r.file, line: d.line, msg: `chip ${d.prop} uses a colour literal (${lit[0].text}); use --status-*/--danger-text` });
      }
    }
  }
  if (bad.length) return mk(R, 'DRIFT', first(bad), bad);
  return chips.length || chipRules.length ? PASS(R) : mk(R, 'INFO', 'no chips on this page');
}

// ---- P9 view-state gates
// A use site (or a prop) can depend on the view state: `SET.includes(V)` with SET a const list of view ids in the same
// file, and V the variable the page's own view is switched on (`V === "<page id>"` in that file). Such a gate holds on
// the pages whose id is in SET. A primary counts only on the pages where its use site renders.
const SET_TEST = String.raw`([A-Za-z_$][\w$]*)\.includes\(\s*([A-Za-z_$][\w$]*)\s*\)`;
/** The literals of `const NAME = [..]` (or `new Set([..])`) in src, or null. */
function setLiterals(src, name) {
  const m = new RegExp(String.raw`\b(?:const|let|var)\s+${name.replace(/\$/g, '\\$')}\s*=\s*(?:new\s+Set\(\s*)?\[([^\]]*)\]`).exec(src);
  return m ? [...m[1].matchAll(/(["'])((?:(?!\1).)*)\1/g)].map((x) => x[2]) : null;
}
/** Whether `SET.includes(V)` holds on this page: true/false, or null when the source does not say so. */
function setTestOn(src, setName, varName, page) {
  const members = setLiterals(src, setName);
  if (!members) return null;
  const switched = [...src.matchAll(new RegExp(String.raw`\b${varName.replace(/\$/g, '\\$')}\s*===?\s*(["'])([^"'\n]+)\1`, 'g'))].map((m) => normId(m[2]));
  if (!switched.includes(page.id)) return null;
  return members.map(normId).includes(page.id);
}
/** `{SET.includes(V) ? <Card .../> : <Card primaryRetry/>}` written before this use site: { set, v, elseArm }, or null. */
function useSiteGate(host) {
  const o = origOf(host);
  if (o._gate !== undefined) return o._gate;
  o._gate = null;
  const seg = o.src.slice(Math.max(0, o.index - 400), o.index).split(';').pop();
  const m = new RegExp(String.raw`${SET_TEST}\s*\?\s*\(?\s*(<[\s\S]*?\/>\s*:\s*\(?\s*)?$`).exec(seg);
  if (m) o._gate = { set: m[1], v: m[2], elseArm: Boolean(m[3]) };
  return o._gate;
}
/** True when the use site is gated out on this page (its ternary arm is not the one taken here). */
function gatedOut(el, page) {
  for (let c = el; c; c = c.parent) {
    if (!c.componentUse) continue;
    const g = useSiteGate(c.componentUse);
    if (!g) continue;
    const on = setTestOn(origOf(c.componentUse).src, g.set, g.v, page);
    if (on !== null && (g.elseArm ? on : !on)) return true;
  }
  return false;
}
/** A prop whose value is `SET.includes(V)` or `!SET.includes(V)` is false on this page. */
function exprGateOff(text, host, page) {
  const m = new RegExp(String.raw`^\s*(!)?\s*${SET_TEST}\s*$`).exec(text);
  if (!m) return false;
  const on = setTestOn(origOf(host).src, m[2], m[3], page);
  if (on === null) return false;
  return m[1] ? on : !on;
}

// ---- P9
/** A primary element that sits in the primary arm of `{prop ? (this) : (that)}` never renders primary when the
 *  component use site does not pass the prop (a bool prop absent at the use site is false). Returns the element
 *  itself when it is pruned, else null. Read on the ORIGINAL markup (the gap before the arm names the prop). */
function primaryArmPruned(el, page = null) {
  const o = origOf(el);
  const p = o.parent;
  if (!p) return null;
  const gap = gapBefore(o);
  const m = /([A-Za-z_$][\w$]*)\s*\?\s*\(?\s*$/.exec(gap);
  if (!m) return null;
    const prop = m[1];
  // the component use site this instance was cloned for: the clone root carries componentUse
  let host = null;
  let defSrc = null;
  for (let c = el; c; c = c.parent) {
    if (c.componentUse) { host = c.componentUse; defSrc = c.defSrc || null; break; }
  }
  
  if (!host || !host.attrs) return null;
  // only prune when the guard names a PROP of the component: if the identifier is declared inside the
  // component's own body (a useState/state variable, a local const), the guard is internal, not prop flow.
  
  if (defSrc && new RegExp(String.raw`\b(?:const|let|var)\s+[^;]*\b${prop}\b[^;]*=`).test(defSrc)) return null;
  const a = host.attrs && (host.attrs.get(prop) || host.attrs.get(prop.toLowerCase()));
  if (!a && host.attrs && !host.attrs.has(prop)) return el; // prop not passed -> falsy -> the primary arm never renders
  if (a && (a.type === 'bool') && a.text === 'false') return el;
  if (a && a.type === 'str' && a.text === 'false') return el;
  if (a && a.type === 'expr' && page && exprGateOff(a.text, host, page)) return el;
  return null;
}
// Judged on the render forest (component use sites expanded, attribute JSX at its host, view at the layout slot).
// Two primaries are one state unless the code proves they exclude each other: arms of one ternary (fragment or element,
// nested), different early returns (`if`/`else`/`case`/`default` + return), `X === 'a' && <A/>` against `X === 'b' && <B/>`
// on one expression, `X === 1 ? "primary" : ""` against `X === 2 ? ...` on one expression, a component's early-return
// states against what it passes through. Anything else counts.
function ruleP9(u) {
  const R = 'P9';
  const forest = forestOf(u);
  const own = (forest ? forest.all : u.els).filter((e) => !e.vendored && !e.isContainer && e.name !== '#frag');
  const excl = forest ? (a, b) => exclusiveTree(a, b, true) : exclusiveFlat;
  const prim = own.filter(isPrimaryEl).filter((e) => !primaryArmPruned(e, u.page) && !gatedOut(e, u.page));
  const looped = prim.filter((e) => !isConditionalClass(e) && inLoop(e));
  if (looped.length) return mk(R, 'DRIFT', `a primary button is rendered inside a loop (${fmt(loc(looped[0]))}), so it repeats once per item`, uniqLocs(looped.map((e) => loc(e, 'primary in a loop'))));
  const groups = new Map();
  for (const e of prim) {
    const k = dialogRoot(e);
    const key = k || null;
    if (!groups.has(key)) groups.set(key, { dialog: key, list: [] });
    groups.get(key).list.push(e);
  }
  for (const { dialog, list } of groups.values()) {
    const n = maxSimultaneous(list, excl);
    if (n > 1) {
      const where = uniqLocs(list.map((e) => loc(e)));
      return mk(R, 'DRIFT', `${n} primary buttons ${dialog ? 'in one dialog' : 'in one view state'} (${first(where)}${where.length < n ? `; some of this markup renders once per use site of its component` : ''}); exactly one`, uniqLocs(list.map((e) => loc(e, 'primary button'))));
    }
  }
  if (!(groups.get(null) || { list: [] }).list.length) {
    let content = own.filter((e) => isButtonEl(e) && !isTabLike(e) && !inShellChrome(e) && !inDialog(e) && !inNotice(e));
    // The family chat kit (rule 31: the chat is the interface): its composer buttons are the
    // chat's own actions, judged by the kit, not a competing page-action group. The Send is the
    // view's primary (marked by its stable data-testid — the panel is vendored byte for byte),
    // and the starters are its suggestion chips. Only buttons actually imported from the kit are
    // exempt: a lab button beside the chat, or one merely reusing the kit's marks, still fails.
    const kitButtons = content.filter((e) => {
      const source = origOf(e).doc?.file || '';
      if (!/(?:^|\/)chat-agent\/ChatPanel\.jsx$/.test(source)) return false;
      return attrText(e, 'data-testid') === 'chat-send' || hasClass(e, /^chat-agent__starter$/);
    });
    if (kitButtons.length && kitButtons.length === content.length) {
      return PASS(R);
    }
    content = content.filter((e) => !kitButtons.includes(e));
    if (content.length) return mk(R, 'DRIFT', `${uniqLocs(content.map((e) => loc(e))).length} button(s) (first at ${fmt(loc(content[0]))}) but none is the primary action`, [loc(content[0], 'no primary')]);
    return mk(R, 'INFO', 'no action buttons on this page');
  }
  return PASS(R);
}
/** One entry per file:line: a component used twice reports its markup once. */
function uniqLocs(locs) {
  const seen = new Set();
  return locs.filter((l) => {
    const k = `${l.file}:${l.line}:${l.msg}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

// ---- P10
const SHARED_TOKENS = new Set(['--bg', '--surface', '--surface-2', '--text', '--text-body', '--muted', '--border', '--accent', '--accent-deep', '--on-accent', '--accent-soft', '--focus', '--danger-text', '--accent-gradient', '--status-ok', '--status-warn', '--status-info', '--primary-edge', '--bg-lab', '--control-border', '--box-dark', '--on-box', '--shadow-ink', '--accent-line', '--link', '--hairline', '--status-deny', '--on-box-line', '--on-box-mock', '--on-box-real']);
const FIXED_TOKENS = new Set(['--accent', '--accent-gradient', '--on-accent', '--primary-edge', '--accent-deep']);
const BTN_PROPS = /^(?:color|background(?:-color|-image)?|border(?:-(?:top|right|bottom|left))?(?:-color)?|outline(?:-color)?|box-shadow|fill|stroke)$/;
function buttonClassSet(u) {
  const set = new Set();
  for (const e of u.els) if (isButtonEl(e) || e.name === 'a') for (const t of classTokens(e)) if (isButtonEl(e)) set.add(t.replace(/\*$/, ''));
  return set;
}
function targetsButton(selector, btn, hasButton) {
  return selParts(selector).some((p) => {
    const sub = subjectOf(p);
    const cls = classesOfCompound(sub);
    const tag = tagOfCompound(sub);
    if (tag === 'button' || /\[type=["']?(?:button|submit|reset)|\[role=["']?button/.test(sub)) return true;
    if (cls.some((c) => btn.has(c) || /^(?:btn|button)(?:[-_]|$)|(?:^|[-_])(?:btn|button)(?:[-_]|$)|^primary$/.test(c))) return true;
    return false;
  });
}
function ruleP10(u) {
  const R = 'P10';
  const sheets = u.sheets.filter((s) => !s.vendored);
  const maps = tokenMaps(u.sheets.flatMap((s) => s.parsed.rules));
  const btn = buttonClassSet(u);
  const hasButton = u.els.some(isButtonEl);
  const bad = [];
  for (const s of sheets) {
    const isShared = s.name === 'standalone-ui.css';
    for (const r of s.parsed.rules) {
      if (!isShared) {
        for (const d of r.decls) {
          // the fixed button tokens may be defined only by the shared stylesheet
          if (FIXED_TOKENS.has(d.prop) && selParts(r.selector).some((p) => /^(?::root|html|body)/.test(p.trim()))) bad.push({ file: r.file, line: d.line, msg: `app CSS redefines the fixed button token ${d.prop}` });
        }
      }
      if (isShared || !targetsButton(r.selector, btn, hasButton)) continue;
      const primaryRule = selParts(r.selector).some((p) => classesOfCompound(subjectOf(p)).some((c) => /^primary$|^(?:btn|button)[-_]*primary$/.test(c)));
      for (const d of r.decls) {
        if (!BTN_PROPS.test(d.prop) || /^border(?:-(?:top|right|bottom|left))?$/.test(d.prop) && !/\b(?:#|rgb|hsl|var\()/.test(d.value)) continue;
        const lits = scanColourLiterals(d.value);
        if (lits.length) {
          bad.push({ file: r.file, line: d.line, msg: `button ${d.prop} uses a colour literal (${lits[0].text}${lits[0].violet ? ', purple/violet' : ''}), not a shared token` });
          continue;
        }
        for (const m of d.value.matchAll(/var\(\s*(--[\w-]+)/g)) {
          if (SHARED_TOKENS.has(m[1]) || /^--(?:font|space|radius|gap|shadow|dg|lane|control)/.test(m[1])) continue;
          // An app alias (--th-border: var(--border)) is fine when its chain terminates in a shared token.
          const resolved = resolveVars(`var(${m[1]})`, maps.light);
          if (!resolved.includes(m[1])) continue;
          bad.push({ file: r.file, line: d.line, msg: `button ${d.prop} reads ${m[1]}, not a shared token (brand/vertical tokens are not allowed on buttons)` });
        }
        if (primaryRule && (d.prop === 'background' || d.prop === 'background-image' || d.prop === 'background-color') && !/var\(\s*--accent-gradient/.test(d.value)) {
          bad.push({ file: r.file, line: d.line, msg: `primary button ${d.prop} must resolve to var(--accent-gradient), found ${d.value.slice(0, 40)}` });
        }
      }
    }
  }
  for (const x of u.texts.filter((t) => !t.vendored)) {
    for (const m of x.text.matchAll(/style\.setProperty\(\s*["'](--(?:accent|accent-gradient|on-accent|primary-edge))["']/g)) {
      bad.push({ file: x.file, line: lineIndexer(x.text)(m.index), msg: `${m[1]} is overridden at run time (customer accent): not statically verifiable`, warn: true });
    }
  }
  // P10 extension (final UI standard 2026-11-29, owner decision 4): a SELECTED control never fills with
  // the accent family. The shared sheet's selected rule now uses the neutral pattern; a lab rule that
  // puts --accent / --accent-deep / --accent-gradient / #d20e0f / a color-mix() of --accent on a
  // selected-state selector drifts.
  const SELECTED_SEL = /\[(?:aria-(?:selected|pressed)|data-state)\s*=\s*["']?true["']?\]|\.(?:is-)?active\b|\.selected\b|\.is-selected\b/;
  for (const s of sheets) {
    if (s.name === 'standalone-ui.css') continue; // the shared sheet's own selected rule is the approved neutral pattern
    for (const r of s.parsed.rules) {
      if (!selParts(r.selector).some((p) => SELECTED_SEL.test(p))) continue;
      for (const d of r.decls) {
        if (!/^(?:background|background-color|background-image)$/.test(d.prop)) continue;
        const v = d.value;
        const accentVar = /var\(\s*--(?:accent|accent-gradient|accent-deep)(?![\w-])/.test(v);
        const literal = scanColourLiterals(v).some((l) => /^#d20e0f$|^#aa0005$/i.test(l.text));
        const mixAccent = /color-mix\([^)]*var\(--accent(?![-\w])/.test(v);
        if (accentVar || literal || mixAccent) bad.push({ file: r.file, line: d.line, msg: `selected control fills with the accent family (${v.trim().slice(0, 40)}): use the neutral pattern with --accent-line` });
      }
    }
  }
  const hard = bad.filter((b) => !b.warn);
  if (hard.length) return mk(R, 'DRIFT', first(hard), hard);
  if (bad.length) return mk(R, 'WARN', first(bad), bad);
  return PASS(R);
}

// ---- P11
function ruleP11(u) {
  const R = 'P11';
  const hand = [];
  for (const d of u.own) {
    if (/FloatingDialog/.test(d.src)) continue;
    for (const e of d.els) {
      if (attrText(e, 'role') === 'dialog' || attrOf(e, 'aria-modal') || e.name === 'dialog' || hasClass(e, /^(?:modal|dialog)(?:-overlay|-backdrop)?$/)) hand.push(loc(e, 'hand-rolled dialog'));
    }
  }
  return hand.length ? mk(R, 'WARN', `hand-rolled dialog (use FloatingDialog): ${first(hand)}`, hand) : PASS(R);
}

// ---- H1
function ruleH1(u) {
  const R = 'H1';
  const h1 = u.els.filter((e) => e.name === 'h1' && !inDialog(e));
  const mains = u.els.filter((e) => (e.name === 'main' || attrText(e, 'role') === 'main') && !inDialog(e));
  const problems = [];
  const locs = [];
  const nh = maxSimultaneous(h1);
  if (nh !== 1 || h1.some((e) => inLoop(e))) {
    problems.push(h1.some((e) => inLoop(e)) ? 'an h1 is rendered in a loop' : nh === 0 ? 'no h1' : `${nh} h1 elements`);
    locs.push(...h1.map((e) => loc(e, 'h1')));
  }
  const nm = maxSimultaneous(mains);
  if (nm !== 1) {
    problems.push(nm === 0 ? 'no main landmark' : `${nm} main landmarks`);
    locs.push(...mains.map((e) => loc(e, 'main')));
  }
  return problems.length ? mk(R, 'DRIFT', `${problems.join('; ')}${locs.length ? ` (${first(locs)})` : ''}`, locs) : PASS(R);
}

// ---- H2
// Heading order along the render forest: component use sites are expanded, so a child component's headings sit where the
// component is used and a skip INSIDE a child is found. Arms of one ternary / different early returns are alternatives:
// each starts from the level before them and what follows is judged from the lowest level any arm leaves.
function ruleH2(u) {
  const R = 'H2';
  const forest = forestOf(u);
  const skips = [];
  const seen = new Set();
  const note = (h, from, to) => {
    const l = loc(h, `h${from} to h${to}`);
    const k = `${l.file}:${l.line}`;
    if (!seen.has(k)) {
      seen.add(k);
      skips.push(l);
    }
  };
  if (!forest) {
    const list = (u.order.length ? u.order : u.els).filter((e) => /^h[1-6]$/.test(e.name) && !inDialog(e));
    let prev = 0;
    for (const h of list) {
      const lvl = Number(h.name[1]);
      if (prev && lvl > prev + 1) note(h, prev, lvl);
      prev = lvl;
    }
  } else {
    const seq = (n) => [...n.rendered, ...[...n.attrBlocks, ...n.children, ...n.slotted].sort((a, b) => (a.sortIndex ?? origOf(a).index) - (b.sortIndex ?? origOf(b).index))];
    const visit = (n, prev) => {
      let cur = prev;
      if (!n.isContainer && /^h[1-6]$/.test(n.name) && !inDialog(n)) {
        const lvl = Number(n.name[1]);
        if (cur && lvl > cur + 1) note(n, cur, lvl);
        cur = lvl;
      }
      return walk(seq(n), cur);
    };
    const walk = (nodes, start) => {
      let cur = start;
      let runStart = start;
      let ends = [];
      nodes.forEach((n, k) => {
        if (k > 0 && exclusiveTree(nodes[k - 1], n)) {
          ends.push(cur);
          cur = runStart;
        } else {
          if (ends.length) cur = Math.min(...ends, cur);
          ends = [];
          runStart = cur;
        }
        cur = visit(n, cur);
      });
      return ends.length ? Math.min(...ends, cur) : cur;
    };
    walk(forest.roots, 0);
  }
  return skips.length ? mk(R, 'WARN', `heading levels skipped: ${first(skips)}`, skips) : PASS(R);
}

// ---- H3
const INLINE_PROP = /^(?:color|background(?:-color|-image)?|border(?:-(?:top|right|bottom|left))?(?:-color)?|outline(?:-color)?|fill|stroke|box-shadow|text-shadow|accent-color|caret-color|text-decoration-color|font-size|font)$/;
const COLOUR_ATTR = /^(?:fill|stroke|color|stop-color|flood-color|bgcolor|text-color)$/;
function ruleH3(u) {
  const R = 'H3';
  const bad = [];
  for (const e of u.els) {
    const st = attrOf(e, 'style');
    if (st) {
      let pairs = [];
      if (st.type === 'str') pairs = st.text.split(';').map((s) => s.split(':')).filter((p) => p.length >= 2).map((p) => [p[0].trim().toLowerCase(), p.slice(1).join(':').trim()]);
      else if (st.type === 'expr' && /^\s*\{/.test(st.text)) {
        const body = st.text.trim().slice(1, -1);
        for (const m of body.matchAll(/(?:^|,)\s*(?:(["'])([\w-]+)\1|([A-Za-z_$][\w$]*))\s*:\s*/g)) {
          const key = (m[2] || m[3]).replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
          pairs.push([key, body.slice(m.index + m[0].length, m.index + m[0].length + 40)]);
        }
      }
      for (const [prop, value] of pairs) if (INLINE_PROP.test(prop)) bad.push(loc(e, `inline style ${prop}`));
    }
    for (const [name, a] of e.attrs) {
      if (a.type === 'str' && COLOUR_ATTR.test(name) && scanColourLiterals(a.text).length && !/currentcolor|none|url\(/i.test(a.text)) bad.push(loc(e, `hardcoded colour in ${name}="${a.text.slice(0, 20)}"`));
    }
  }
  for (const x of u.texts.filter((t) => !t.vendored && !/\.[jt]sx$/.test(t.file))) {
    const li = lineIndexer(x.text);
    for (const m of x.text.matchAll(/\.style\.(color|background|backgroundColor|fontSize|borderColor)\s*=/g)) bad.push({ file: x.file, line: li(m.index), msg: `script sets style.${m[1]}` });
    for (const m of x.text.matchAll(/style\s*=\s*\\?["']([^"'`]*)/g)) if (/(?:^|;)\s*(?:color|background|font-size|border-color)\s*:/i.test(m[1])) bad.push({ file: x.file, line: li(m.index), msg: 'inline style colour/size in a script template' });
  }
  return bad.length ? mk(R, 'DRIFT', first(bad), bad) : PASS(R);
}

// ---- T1
function ruleT1(u) {
  const R = 'T1';
  const drift = [];
  const warn = [];
  for (const s of ownSheets(u)) {
    for (const r of s.parsed.rules) {
      if (/@keyframes/.test(r.selector)) continue;
      for (const d of r.decls) {
        if (!/^(?:--|color|background|border|outline|fill|stroke|box-shadow|text-shadow|caret-color|accent-color|column-rule|text-decoration|filter)/.test(d.prop)) continue;
        const lits = scanColourLiterals(d.value);
        if (!lits.length) continue;
        const where = { file: r.file, line: d.line };
        const violet = lits.find((l) => l.violet);
        if (violet) drift.push({ ...where, msg: `${d.prop}: ${violet.text} is purple/violet/indigo` });
        else if (!d.prop.startsWith('--')) warn.push({ ...where, msg: `${d.prop}: ${lits[0].text} (use a theme token)` });
      }
    }
  }
  if (drift.length) return mk(R, 'DRIFT', first(drift), drift);
  if (warn.length) return mk(R, 'WARN', `${warn.length} colour literal(s) in own CSS: ${first(warn)}`, warn);
  return PASS(R);
}

// ---- T2
function fontPx(value, tokens) {
  const v = resolveVars(value, tokens).trim();
  const KW = { 'xx-small': 9, 'x-small': 10, small: 13, medium: 16 };
  if (v in KW) return KW[v];
  let m = /^(\d*\.?\d+)(px|rem|em|pt|%)$/.exec(v);
  if (m) {
    const n = parseFloat(m[1]);
    return m[2] === 'px' ? n : m[2] === 'pt' ? (n * 4) / 3 : m[2] === '%' ? (n / 100) * 16 : n * 16;
  }
  m = /^clamp\(\s*(\d*\.?\d+)(px|rem|em)/.exec(v);
  if (m) return m[2] === 'px' ? parseFloat(m[1]) : parseFloat(m[1]) * 16;
  return null;
}
function ruleT2(u) {
  const R = 'T2';
  const maps = tokenMaps(u.sheets.flatMap((s) => s.parsed.rules));
  const small = [];
  for (const s of ownSheets(u)) {
    for (const r of s.parsed.rules) {
      for (const d of r.decls) {
        let val = null;
        if (d.prop === 'font-size') val = d.value;
        else if (d.prop === 'font') {
          const m = /(?:^|\s)(\d*\.?\d+(?:px|rem|em|pt))(?:\/[^\s]+)?\s+\S/.exec(d.value);
          if (m) val = m[1];
        } else if (/^--font-size/.test(d.prop)) val = d.value;
        if (val === null) continue;
        const p = fontPx(val, maps.light);
        if (p !== null && p > 0 && p < 10) small.push({ file: r.file, line: d.line, msg: `${d.prop}: ${val.trim()} = ${Math.round(p * 10) / 10}px` });
      }
    }
  }
  for (const e of u.els) {
    const st = attrOf(e, 'style');
    const m = st && /font-?[sS]ize['"]?\s*:\s*['"]?(\d*\.?\d+)(px|rem|em)?/.exec(st.text);
    if (m) {
      const p = m[2] === 'rem' || m[2] === 'em' ? parseFloat(m[1]) * 16 : parseFloat(m[1]);
      if (p > 0 && p < 10) small.push(loc(e, `inline font-size ${m[1]}${m[2] || 'px'}`));
    }
  }
  return small.length ? mk(R, 'DRIFT', `font-size under 10px: ${first(small)}`, small) : PASS(R);
}

// ---- T3
function ruleT3(u) {
  const R = 'T3';
  const rules = u.sheets.flatMap((s) => s.parsed.rules);
  const dark = rules.some((r) => isDarkAt(r) || selParts(r.selector).some((p) => /\[data-theme=["']?dark["']?\]/i.test(p)));
  const light = rules.some((r) => selParts(r.selector).some((p) => /^(?::root|html|body)/i.test(p.trim()) || /\[data-theme=["']?light["']?\]/i.test(p)));
  if (!rules.length) return mk(R, 'DRIFT', 'no stylesheet is loaded by this page');
  if (dark && light) return PASS(R);
  return mk(R, 'DRIFT', `${!dark ? 'no dark theme (prefers-color-scheme: dark or [data-theme="dark"])' : 'no light theme / :root tokens'} in the loaded CSS`);
}

// ---- T4
// Custom properties that carry the family palette. A literal colour on one of these in an app's own CSS (its own files and <style> blocks;
// vendored shared sheets and components are judged by their pins, inline style= attributes by H3) is a second palette.
// Aliasing (`--th-bg-page: var(--bg)`) is fine, and so is a light-dark()/color-mix() whose colour arguments are ALL var(). Any literal colour
// argument fails, and so does a literal fallback inside var(): `var(--a, #0b1220)` is a literal.
const PALETTE_PROP = [
  /^--(?:bg|surface|control-bg|muted|border|text|panel|card)(?:-[a-z0-9]+)*$/,
  /^--th-(?:bg|text|border)[a-z0-9-]*$/,
  /^--(?:[a-z0-9]+-)*(?:bg|surface|panel|card)(?:-[a-z0-9]+)*-(?:dk|dark)$/, // whole name segments: --pcard-box-dark is not a card surface
];
// A shadow, image, gradient, width, radius, size ... token that happens to start with a palette name is not a palette colour.
// A trailing theme suffix is ignored first, so --card-shadow-dark is a shadow like --card-shadow.
const NON_COLOUR_PROP = /-(?:shadow|image|width|gradient|radius|style|size|weight|opacity|height|family|offset|blur|spread|filter|transition|duration|index|position|repeat)$/;
const isPaletteProp = (name) => name.startsWith('--') && !NON_COLOUR_PROP.test(name.replace(/-(?:dk|dark|lt|light)$/, '')) && PALETTE_PROP.some((re) => re.test(name));

// A sheet is exempt from T4 only when it is a byte-for-byte copy of a stylesheet that ships under the meta repo's shared/ (the same
// basename, the same sha256). Where it lives is irrelevant: an app's own palette.css in src/rail/ is judged. No shared copy found = no exemption.
// UI_PATTERNS_SHARED_DIR points the check at another shared/ directory (the tests use it).
const sharedCssHashes = new Map();
function sharedCssIndex() {
  const dir = path.resolve(process.env.UI_PATTERNS_SHARED_DIR || path.join(REPO_ROOT, 'shared'));
  if (sharedCssHashes.has(dir)) return sharedCssHashes.get(dir);
  const idx = new Map();
  const walk = (d) => {
    let ents = [];
    try {
      ents = fs.readdirSync(d, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of ents) {
      const f = path.join(d, e.name);
      if (e.isDirectory()) {
        if (e.name !== 'node_modules') walk(f);
      } else if (e.name.endsWith('.css')) {
        const h = crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
        if (!idx.has(e.name)) idx.set(e.name, new Set());
        idx.get(e.name).add(h);
      }
    }
  };
  walk(dir);
  sharedCssHashes.set(dir, idx);
  return idx;
}
// Every version a shared stylesheet or code file ever had: basename -> Set of git blob ids, from the shared/ history plus the working tree.
// A lab's copy of an older shared file is still the shared file (check-agent-standard accepts older kit versions the same way).
// A shallow clone or a directory outside git yields only the working tree's versions.
const gitBlobId = (buf) => crypto.createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');
const SHARED_KIND = /\.(?:css|[cm]?[jt]sx?)$/i;
const sharedEverCache = new Map();
function sharedEver() {
  const dir = path.resolve(process.env.UI_PATTERNS_SHARED_DIR || path.join(REPO_ROOT, 'shared'));
  if (sharedEverCache.has(dir)) return sharedEverCache.get(dir);
  const idx = new Map();
  const add = (name, id) => {
    if (!/^[0-9a-f]{40}$/.test(id) || /^0+$/.test(id)) return;
    if (!idx.has(name)) idx.set(name, new Set());
    idx.get(name).add(id);
  };
  if (fs.existsSync(dir)) {
    try {
      const out = execFileSync('git', ['-C', dir, 'log', '--format=', '--raw', '--no-abbrev', '--no-renames', '-c', '--', '.'], { stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 256 << 20 }).toString();
      for (const line of out.split('\n')) {
        const m = /^:+(?:\d+ )+((?:[0-9a-f]{40} )+)[A-Z]+\t(.+)$/.exec(line);
        if (!m || !SHARED_KIND.test(m[2])) continue;
        for (const id of m[1].trim().split(' ')) add(path.basename(m[2]), id);
      }
    } catch {
      /* not a git checkout: the working tree only */
    }
  }
  const walk = (d) => {
    let ents = [];
    try {
      ents = fs.readdirSync(d, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of ents) {
      const f = path.join(d, e.name);
      if (e.isDirectory()) {
        if (e.name !== 'node_modules') walk(f);
      } else if (SHARED_KIND.test(e.name)) add(e.name, gitBlobId(fs.readFileSync(f)));
    }
  };
  walk(dir);
  sharedEverCache.set(dir, idx);
  return idx;
}
function isSharedCopy(p) {
  const ids = sharedEver().get(path.basename(p));
  if (!ids) return false;
  try {
    return ids.has(gitBlobId(fs.readFileSync(p)));
  } catch {
    return false;
  }
}
// Named like a shared file yet equal to no version it ever had: a hand-edited copy. A lab's own file with another name
// (agent-run/lab.css, agent-run/LabX.jsx) is plain lab code.
const isEditedKit = (p) => !isSharedCopy(p) && sharedEver().has(path.basename(p));
const isSharedSheet = (s) => !s.inline && Boolean(s.path) && isSharedCopy(s.path);
function isPinnedSheet(s) {
  if (s.inline || !s.path) return false;
  const hashes = sharedCssIndex().get(path.basename(s.path));
  if (!hashes) return false;
  try {
    return hashes.has(crypto.createHash('sha256').update(fs.readFileSync(s.path)).digest('hex'));
  } catch {
    return false;
  }
}

/** The colour literals in a palette value: var(--x) is dropped, var(--x, fallback) keeps its fallback, light-dark()/color-mix() are unwrapped. */
function paletteLiterals(value) {
  let v = value;
  for (let guard = 0; guard < 20; guard += 1) {
    const m = /var\(/i.exec(v);
    if (!m) break;
    const open = m.index + m[0].length - 1;
    const end = closeBracket(v, open);
    const inner = v.slice(open + 1, end - 1);
    const comma = inner.indexOf(',');
    v = `${v.slice(0, m.index)} ${comma === -1 ? '' : inner.slice(comma + 1)} ${v.slice(end)}`;
  }
  v = v.replace(/\b(?:light-dark|color-mix)\s*\(/gi, '(');
  return scanColourLiterals(v);
}

/** Split on a top-level separator, ignoring any inside () or []: `body:not(.a, .b), html` -> two parts. */
function splitTop(str, sep) {
  const out = [];
  let depth = 0;
  let cur = '';
  for (const c of str) {
    if (c === '(' || c === '[') depth += 1;
    else if (c === ')' || c === ']') depth -= 1;
    if (depth === 0 && (sep === ' ' ? /[\s>+~]/.test(c) : c === sep)) {
      out.push(cur);
      cur = '';
    } else cur += c;
  }
  out.push(cur);
  return out.map((x) => x.trim()).filter(Boolean);
}
const STATE_PSEUDO = /:(?:hover|focus|focus-visible|focus-within|active|visited|link|any-link|target|checked|disabled|enabled|valid|invalid|placeholder-shown|fullscreen|selection)(?![\w-])/i;
/** True when a selector part's subject (its last compound) is the page itself: html, body, #root or :root, with classes, attributes,
 * :not() and a leading :is()/:where() list. A bare [data-theme=dark] or .dark is not the page. */
function isPageSubject(part) {
  const subject = splitTop(part, ' ').pop() || '';
  if (/::/.test(subject) || /:(?:before|after|first-line|first-letter)(?![\w-])/i.test(subject)) return false;
  const lead = /^:(?:is|where)\(/i.exec(subject);
  if (lead) {
    const end = closeBracket(subject, lead[0].length - 1);
    const inner = subject.slice(lead[0].length, end - 1);
    return splitTop(inner, ',').some(isPageSubject) && !STATE_PSEUDO.test(subject.slice(end));
  }
  let rest = subject;
  for (let guard = 0; guard < 20; guard += 1) {
    const m = /\[|:(?:not|is|where|has)\(/i.exec(rest);
    if (!m) break;
    const open = m[0] === '[' ? m.index : m.index + m[0].length - 1;
    rest = rest.slice(0, m.index) + rest.slice(closeBracket(rest, open));
  }
  if (STATE_PSEUDO.test(rest)) return false;
  return /^(?:html|body|#root|:root)(?:\.[\w-]+)*(?::[\w-]+)*$/i.test(rest);
}
const PAGE_BG_PROP = /^background(?:-color|-image)?$/;
function ruleT4(u) {
  const R = 'T4';
  const bad = [];
  const sheets = ownSheets(u).filter((s) => !isPinnedSheet(s));
  // A custom property that a page-background declaration reads via var() is part of the page background, whatever its name
  // (--bg-gradient: linear-gradient(#000, #222) read by `body { background: var(--bg-gradient) }`).
  const readByPageBg = new Set();
  for (const s of sheets) {
    for (const r of s.parsed.rules) {
      if (/@keyframes/.test(r.selector) || !splitTop(r.selector, ',').some(isPageSubject)) continue;
      for (const d of r.decls) if (PAGE_BG_PROP.test(d.prop)) for (const m of d.value.matchAll(/var\(\s*(--[\w-]+)/g)) readByPageBg.add(m[1]);
    }
  }
  for (const s of sheets) {
    for (const r of s.parsed.rules) {
      if (/@keyframes/.test(r.selector)) continue;
      const pageBg = splitTop(r.selector, ',').some(isPageSubject);
      for (const d of r.decls) {
        const family = isPaletteProp(d.prop);
        const viaPage = d.prop.startsWith('--') && readByPageBg.has(d.prop);
        const bgProp = pageBg && PAGE_BG_PROP.test(d.prop);
        if (!family && !viaPage && !bgProp) continue;
        const lits = paletteLiterals(d.value);
        if (!lits.length) continue;
        const where = { file: r.file, line: d.line };
        if (family) bad.push({ ...where, msg: `${d.prop}: ${d.value.trim().slice(0, 40)} is a second palette (read or alias the shared token)` });
        else if (viaPage) bad.push({ ...where, msg: `${d.prop}: ${d.value.trim().slice(0, 40)} feeds the page background (read or alias the shared token)` });
        else bad.push({ ...where, msg: `${r.selector.trim().slice(0, 30)} ${d.prop}: ${d.value.trim().slice(0, 40)} (use var(--bg))` });
      }
    }
  }
  return bad.length ? mk(R, 'DRIFT', first(bad), bad) : PASS(R);
}

// ---- A1
function ruleA1(u) {
  const R = 'A1';
  const labels = u.els.filter((e) => e.name === 'label');
  const labelFor = new Set(labels.map((l) => attrText(l, 'htmlFor', 'for')).filter(Boolean));
  const bad = [];
  for (const e of u.els) {
    if (e.vendored || e.spread) continue;
    const named = () => attrOf(e, 'aria-label', 'aria-labelledby', 'title');
    const isLink = e.name === 'a' && e.attrs.has('href');
    const isBtn = e.name === 'button' || attrText(e, 'role') === 'button';
    const isField = (e.name === 'input' && !/^(?:hidden|submit|button|reset|image)$/i.test(attrText(e, 'type') || '')) || e.name === 'select' || e.name === 'textarea';
    if (isLink || isBtn) {
      if (!named() && !hasText(e) && !realKids(e).some((c) => c.name === 'img' && attrText(c, 'alt'))) bad.push(loc(e, `${isLink ? 'link' : 'button'} has no text or aria-label`));
    } else if (isField) {
      const id = attrText(e, 'id');
      const wrapped = ancestors(e).some((a) => a.name === 'label');
      if (!named() && !wrapped && !(id && labelFor.has(id)) && !(attrOf(e, 'id') && attrOf(e, 'id').type === 'expr')) bad.push(loc(e, `${e.name} has no label or aria-label${attrText(e, 'placeholder') ? ' (a placeholder is not a label)' : ''}`));
    }
  }
  return bad.length ? mk(R, 'DRIFT', first(bad), bad) : PASS(R);
}

// ---- A2
function ruleA2(u) {
  const R = 'A2';
  const bad = [];
  const rules = ownSheets(u).flatMap((s) => s.parsed.rules);
  for (const r of rules) {
    for (const d of r.decls) {
      const none = (d.prop === 'outline' && /^(?:none|0|0px)\b/.test(d.value.trim())) || (d.prop === 'outline-style' && /^none\b/.test(d.value.trim())) || (d.prop === 'outline-width' && /^0/.test(d.value.trim()));
      if (!none) continue;
      if (selParts(r.selector).every((p) => /:not\(\s*:focus-visible\s*\)|:focus:not\(|:active/.test(p))) continue;
      const base = selParts(r.selector).map((p) => p.replace(/:(?:focus-visible|focus-within|focus)\b/g, '').trim());
      const replaced = rules.some((o) => o !== r && selParts(o.selector).some((p) => /:(?:focus-visible|focus-within|focus)\b/.test(p) && base.includes(p.replace(/:(?:focus-visible|focus-within|focus)\b/g, '').trim())) && o.decls.some((x) => (x.prop === 'outline' && !/^(?:none|0)/.test(x.value.trim())) || /^(?:box-shadow|border(?:-color)?|outline-color|background)/.test(x.prop)));
      const selfFocus = selParts(r.selector).some((p) => /:focus/.test(p)) && r.decls.some((x) => /^(?:box-shadow|border(?:-color)?|outline-color)/.test(x.prop));
      if (!replaced && !selfFocus) bad.push({ file: r.file, line: d.line, msg: `${r.selector} { outline: none } with no replacement focus style` });
    }
  }
  return bad.length ? mk(R, 'DRIFT', first(bad), bad) : PASS(R);
}

// ---- A3
function ruleA3(u) {
  const R = 'A3';
  const bad = [];
  for (const e of u.els) {
    if (e.vendored || e.spread) continue;
    if (e.name === 'img' && !e.attrs.has('alt')) bad.push(loc(e, 'img without alt'));
    if (attrText(e, 'role') === 'img' && !attrOf(e, 'aria-label', 'aria-labelledby')) bad.push(loc(e, 'role="img" without a label'));
  }
  return bad.length ? mk(R, 'DRIFT', first(bad), bad) : PASS(R);
}

// ---- J1 (Rule 24, owner 2026-11-14): JSON through the shared JsonPane, in full view
// What is shown as JSON text by hand: a <pre> whose own text (child elements cut out) holds JSON.stringify(...), or any element that prints a
// pretty-printed one (JSON.stringify(x, null, 2)). A compact JSON.stringify(v) inline in a <code> is a value, not a pane, so it passes.
const JSON_ANY = /JSON\.stringify\s*\(/;
const JSON_PRETTY = /JSON\.stringify\s*\((?:[^()]|\([^()]*\))*,\s*(?:null|undefined)\s*,\s*[\d"'`]/;
const REAL_TAG = /^(?:pre|code|samp|div|span|p|td|th|li|dd|dt|output|section|article|figure|details|summary|blockquote|textarea|[A-Z]\w*)$/;
const JSON_COMPONENT = /^(?:Json|JsonPane|JsonView)$/;
const NOT_A_CAP = /^(?:none|unset|initial|inherit|revert|visible)\b/i;
function ownInnerText(e) {
  if (e.raw !== null || e.innerEnd <= e.innerStart) return '';
  let out = '';
  let at = e.innerStart;
  for (const c of [...e.children].sort((a, b) => a.index - b.index)) {
    if (c.index > at) out += e.src.slice(at, c.index);
    at = Math.max(at, c.fullEnd);
  }
  if (at < e.innerEnd) out += e.src.slice(at, e.innerEnd);
  return out;
}
// A helper that pretty-prints JSON (`const pretty = (v) => JSON.stringify(v, null, 2)`, `function show(p) { return JSON.stringify(p, null, 2); }`)
// counts as JSON.stringify(x, null, 2) wherever the page calls it, in any file of the page (it usually lives in a lib/format.js).
const HELPER_DEFS = [
  new RegExp(String.raw`(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:\([^()]*\)|[A-Za-z_$][\w$]*)\s*=>\s*\(?\s*` + JSON_PRETTY.source, 'g'),
  new RegExp(String.raw`function\s+([A-Za-z_$][\w$]*)\s*\([^()]*\)\s*\{\s*return\s+` + JSON_PRETTY.source, 'g'),
];
function prettyHelpers(u) {
  const names = new Set();
  for (const t of u.texts) for (const re of HELPER_DEFS) for (const m of t.text.matchAll(re)) names.add(m[1]);
  return names;
}
const escName = (s) => s.replace(/[$]/g, '\\$&');
// Props that never show their value as a pane: handlers, links, keys and styling, tooltips, and copy / download targets.
const NOT_SHOWN_PROP = /^(?:on[A-Z]\w*|href|download|key|ref|id|className|class|style|title|aria-[\w-]+|data-[\w-]+)$|copy|clipboard|download/i;
const INPUT_TAG = /^(?:textarea|input|select|option)$/;
function ruleJ1(u) {
  const R = 'J1';
  const bad = [];
  const warn = [];
  const helpers = [...prettyHelpers(u)];
  const helperCall = helpers.length ? new RegExp(String.raw`(?<![\w$.])(?:${helpers.map(escName).join('|')})\s*\(`) : null;
  const pretty = (t) => JSON_PRETTY.test(t) || (helperCall !== null && helperCall.test(t));
  for (const e of u.els) {
    if (e.vendored || e.name === '#frag' || JSON_COMPONENT.test(e.name) || !REAL_TAG.test(e.name)) continue;
    const own = ownInnerText(e);
    if (e.name === 'pre' ? JSON_ANY.test(own) || pretty(own) : pretty(own)) {
      bad.push(loc(e, `<${e.name}> shows hand-rolled JSON text (use the shared JsonPane)`));
      continue;
    }
    // JSON handed to a component or element as a prop: <Untrusted block text={pretty(x)} />, <Code value={JSON.stringify(x, null, 2)} />.
    // Inputs (a textarea's value is an editor, not a view) and copy buttons are not panes.
    if (/copy|clipboard/i.test(e.name)) continue;
    for (const [name, a] of e.attrs) {
      if (a.type !== 'expr' || NOT_SHOWN_PROP.test(name)) continue;
      if (INPUT_TAG.test(e.name) && /^(?:value|defaultValue)$/.test(name)) continue;
      if (pretty(a.text)) {
        bad.push(loc(e, `<${e.name} ${name}={...}> shows hand-rolled JSON text (use the shared JsonPane)`));
        break;
      }
    }
  }
  for (const s of ownSheets(u)) {
    for (const r of s.parsed.rules) {
      const parts = selParts(r.selector);
      const isJson = parts.some((p) => /json/i.test(p));
      const isPre = parts.some((p) => /(?:^|[^a-z])pre(?:[^a-z]|$)/i.test(p));
      // Full-view evidence panes too (2026-11-30, 2.26): step detail, tool lists, passports and call arguments.
      // Match a whole class segment, so .tool-list-item does not become a .tool-list pane by accident.
      const fullView = /(?:^|[ .#>+~])(?:sdp|step-detail|wtt__groups|tool-list|dk-passport|dk-call-detail|sdk-call-args)(?=$|[ :.#[>+~])/;
      const isDetail = parts.some((p) => fullView.test(p));
      if (!isJson && !isPre && !isDetail) continue;
      for (const d of r.decls) {
        const cap = (d.prop === 'max-height' && !NOT_A_CAP.test(d.value.trim())) || (/^overflow(?:-[xy])?$/.test(d.prop) && /\b(?:auto|scroll)\b/i.test(d.value));
        if (!cap) continue;
        const kind = isJson ? 'JSON' : isDetail ? 'detail/tool/passport' : 'pre';
        const where = { file: r.file, line: d.line, msg: `${r.selector} { ${d.prop}: ${d.value.trim()} } caps a ${kind} pane (full view: it must grow to its content)` };
        (isJson || isDetail ? bad : warn).push(where);
      }
    }
  }
  for (const x of u.texts.filter((t) => !t.vendored && !/\.[jt]sx$/.test(t.file))) {
    if (/\.(?:textContent|innerText|innerHTML)\s*=\s*[^;\n]*JSON\.stringify\s*\(/.test(x.text)) warn.push({ file: x.file, line: 1, msg: 'script writes JSON.stringify output into the page by hand (use a coloured, Form | JSON pane)' });
  }
  if (bad.length) return mk(R, 'DRIFT', first(bad), bad);
  if (warn.length) return mk(R, 'WARN', first(warn), warn);
  return PASS(R);
}

// ---- V1
function ruleV1(u, canonicalCss) {
  const R = 'V1';
  const vend = u.sheets.filter((s) => s.name === 'standalone-ui.css');
  if (!vend.length) return mk(R, 'DRIFT', 'this page does not load a standalone-ui.css');
  let canon = '';
  try {
    canon = fs.readFileSync(canonicalCss, 'utf8');
  } catch {
    return mk(R, 'INFO', `canonical stylesheet not readable at ${canonicalCss}`);
  }
  const diff = vend.filter((s) => s.parsed.raw !== canon);
  // One finding per differing copy, saying which kind: an old shared version can wait for conversion, a hand edit cannot.
  return diff.length ? mk(R, 'DRIFT', `${diff[0].file} differs from shared/standalone-ui.css (run scripts/check-drift.sh)`, diff.map((s) => { const until = graceDeadline(s.parsed.raw, canon); return { file: s.file, line: 1, msg: until ? `${PREV_SHEET} (re-copy by ${until})` : isPastSheet(s.parsed.raw) ? OLD_SHEET : 'differs from canonical' }; })) : PASS(R);
}

// ---- C1
const ratioRow = (label, fg, bg, min) => {
  if (!fg || !bg) return null;
  const c = contrast(over(fg, bg), bg);
  return { label, ratio: c, min, ok: c >= min };
};

// ---- C1: the focus ring on the shell bar
// A tiny selector matcher over our element tree: enough to ask "does this rule reach that element?".
function splitComplex(part) {
  const out = [];
  let cur = '';
  let comb = ' ';
  let depth = 0;
  for (const ch of part.trim()) {
    if (ch === '(' || ch === '[') depth += 1;
    if (ch === ')' || ch === ']') depth -= 1;
    if (depth === 0 && (/\s/.test(ch) || ch === '>' || ch === '+' || ch === '~')) {
      if (cur) {
        out.push({ comb, compound: cur });
        cur = '';
        comb = ' ';
      }
      if (ch !== ' ' && !/\s/.test(ch)) comb = ch;
    } else cur += ch;
  }
  if (cur) out.push({ comb, compound: cur });
  return out;
}
const SYNTH_CLASS = { ShelfLink: ['shelf-link'] };
const elClasses = (el) => [...classTokens(el).map((t) => t.replace(/\*$/, '')), ...(SYNTH_CLASS[el.name] || [])];
function compoundMatches(compound, el) {
  const c = compound.replace(/::?[a-zA-Z-]+(?:\([^)]*\))?/g, (m) => (m.startsWith(':not(') ? m : ''));
  const tag = tagOfCompound(c);
  if (tag && tag !== '*' && tag !== el.name.toLowerCase()) return false;
  const id = /#([\w-]+)/.exec(c);
  if (id && attrText(el, 'id') !== id[1]) return false;
  const have = new Set(elClasses(el));
  if (!classesOfCompound(c).every((k) => have.has(k))) return false;
  // [attr] / [attr=value]: a value written as an expression is unknown, which counts as no match
  for (const m of c.matchAll(/\[\s*([\w-]+)\s*(?:([~|^$*]?=)\s*["']?([^"'\]]*?)["']?)?\s*\]/g)) {
    const a = el.attrs.get(m[1]);
    if (!a) return false;
    if (m[2] && (a.type !== 'str' || (m[2] === '=' && a.text !== m[3]))) return false;
  }
  return true;
}
function selectorMatches(part, el) {
  const seq = splitComplex(part);
  if (!seq.length) return true;
  if (!compoundMatches(seq[seq.length - 1].compound, el)) return false;
  let cur = el;
  for (let i = seq.length - 1; i > 0; i -= 1) {
    const { comb } = seq[i];
    const want = seq[i - 1].compound;
    if (comb === '>') {
      cur = cur.parent && cur.parent.name !== '#root' ? cur.parent : null;
      if (!cur || !compoundMatches(want, cur)) return false;
    } else if (comb === ' ') {
      let a = cur.parent;
      while (a && a.name !== '#root' && !compoundMatches(want, a)) a = a.parent;
      if (!a || a.name === '#root') return false;
      cur = a;
    }
  }
  return true;
}
const specificity = (sel) => {
  const t = sel.replace(/\[[^\]]*\]/g, '.a').replace(/:(?:where|is)\([^)]*\)/g, '');
  return (t.match(/#[\w-]+/g) || []).length * 100 + ((t.match(/\.[\w-]+/g) || []).length + (t.match(/(?<!:):[a-z-]+/gi) || []).length) * 10 + (t.match(/(?:^|[\s>+~])[a-z][\w-]*/gi) || []).length;
};
const FOCUS_PSEUDO = /:focus-visible|:focus-within|:focus\b/;
const isFocusableEl = (e) => !e.isContainer && e.name !== '#frag' && (
  (e.name === 'a' && e.attrs.has('href')) || ['button', 'select', 'textarea', 'summary'].includes(e.name) ||
  (e.name === 'input' && attrText(e, 'type') !== 'hidden') || e.attrs.has('tabIndex') || e.attrs.has('tabindex') ||
  /^(?:button|link|tab|menuitem|switch|checkbox)$/.test(attrText(e, 'role') || '') || isButtonEl(e) || e.name === 'ShelfLink');
function descendantsOf(n, out = []) {
  for (const k of [...(n.rendered || []), ...(n.attrBlocks || []), ...n.children, ...(n.slotted || [])]) {
    out.push(k);
    descendantsOf(k, out);
  }
  return out;
}
const tokenName = (value) => (/var\(\s*(--[\w-]+)/.exec(value) || [])[1] || null;

/** Focus ring on the app shell bar, light and dark: one row per theme and cause. Returns { rows, notes }. */
function barRingFindings(u, maps) {
  const forest = forestOf(u);
  const all = forest ? forest.all : u.els;
  const bars = all.filter((e) => !e.isContainer && hasClass(e, /^shell-bar$/));
  if (!bars.length) return [];
  const rules = u.sheets.flatMap((s) => s.parsed.rules.map((r, order) => ({ r, order, shared: s.name === 'standalone-ui.css', ord: `${s.path}:${order}` })));
  const themeOk = (r, theme) => (isDarkAt(r) ? theme === 'dark' : !isLightAt(r) || theme === 'light') && !r.at.some((a) => /max-width|min-width|print|prefers-reduced/.test(a));
  const found = [];
  for (const [theme, tokens] of [['light', maps.light], ['dark', maps.dark]]) {
    // the bar's surface: the last background declared on .shell-bar
    let bgDecl = null;
    for (const { r } of rules) {
      if (!themeOk(r, theme) || !selParts(r.selector).some((p) => classesOfCompound(subjectOf(p)).includes('shell-bar'))) continue;
      for (const d of r.decls) if (/^background(?:-color|-image)?$/.test(d.prop)) bgDecl = d.value;
    }
    if (!bgDecl) continue;
    const bgs = scanColourLiterals(resolveVars(bgDecl, tokens)).map((l) => l.rgb).filter(Boolean).map((c) => c.slice(0, 3));
    if (!bgs.length) continue;
    const surfaceTok = tokenName(bgDecl);
    // is the --focus value in force the shared one, or did this app redefine it?
    let focusShared = true;
    for (const { r, shared } of rules) {
      if (!themeOk(r, theme) || !selParts(r.selector).some((p) => /^(?::root|html|body)\b/.test(p.trim()) || p.trim() === '*')) continue;
      if (r.decls.some((d) => d.prop === '--focus')) focusShared = shared;
    }
    for (const bar of bars) {
      for (const f of [bar, ...descendantsOf(bar)].filter(isFocusableEl)) {
        // the ring rule that reaches this element: highest specificity, then the latest
        let best = null;
        for (const { r, order, shared } of rules) {
          if (!themeOk(r, theme) || !r.decls.some((d) => d.prop === 'outline' || d.prop === 'outline-color')) continue;
          for (const part of selParts(r.selector)) {
            if (!FOCUS_PSEUDO.test(part) || !selectorMatches(part, f)) continue;
            const decl = [...r.decls].reverse().find((d) => (d.prop === 'outline' && !/^(?:none|0)\b/.test(d.value.trim())) || d.prop === 'outline-color');
            if (!decl) continue;
            const key = [specificity(part), order];
            if (!best || key[0] > best.key[0] || (key[0] === best.key[0] && (shared ? false : true))) best = { key, r, decl, shared };
          }
        }
        if (!best) continue;
        // a `--focus` override scoped to the bar or to a group inside it
        let tk = tokens;
        let overridden = false;
        if (/var\(\s*--focus\b/.test(best.decl.value)) {
          let winner = null;
          for (const a of [f, ...ancestors(f)]) {
            for (const { r } of rules) {
              if (!themeOk(r, theme)) continue;
              const d = r.decls.find((x) => x.prop === '--focus');
              if (!d || selParts(r.selector).some((p) => /^(?::root|html|body)\b/.test(p.trim()) || p.trim() === '*')) continue;
              if (selParts(r.selector).some((p) => selectorMatches(p, a))) winner = d.value;
            }
            if (winner) break;
          }
          if (winner) {
            tk = new Map(tokens).set('--focus', winner);
            overridden = true;
          }
        }
        const ring = scanColourLiterals(resolveVars(best.decl.value, tk)).map((l) => l.rgb).filter(Boolean)[0];
        if (!ring) continue;
        const worst = Math.min(...bgs.map((bg) => contrast(over(ring, bg), bg)));
        if (worst >= 3) continue;
        found.push({
          theme, ratio: worst, shared: /var\(\s*--focus\b/.test(best.decl.value) && !overridden && focusShared, file: best.r.file, line: best.decl.line,
          ringName: tokenName(best.decl.value) || best.decl.value.trim().slice(0, 30), surfaceName: surfaceTok || 'its background',
          ringHex: ring.slice(0, 3).map((v) => v.toString(16).padStart(2, '0')).join(''), el: f,
        });
      }
    }
  }
  return found;
}

function ruleC1(u) {
  const R = 'C1';
  const rules = u.sheets.flatMap((s) => s.parsed.rules);
  const maps = tokenMaps(rules);
  if (!maps.light.has('--on-accent') || !maps.light.has('--accent-gradient')) return mk(R, 'INFO', 'the shared tokens are not loaded on this page (V1 reports it)');
  const bad = [];
  let worst = 99;
  for (const [theme, tokens] of [['light', maps.light], ['dark', maps.dark]]) {
    const col = (name) => {
      const lits = scanColourLiterals(resolveVars(`var(${name})`, tokens));
      return lits.length ? lits[0].rgb : null;
    };
    const bg = col('--bg');
    const surface = col('--surface');
    const grad = scanColourLiterals(resolveVars('var(--accent-gradient)', tokens)).map((l) => l.rgb).filter(Boolean);
    const onAccent = col('--on-accent');
    const edge = col('--primary-edge');
    const rows = [];
    for (const g of grad) rows.push(ratioRow(`${theme}: primary text on gradient stop`, onAccent, g, 4.5));
    rows.push(ratioRow(`${theme}: selected text on --accent`, onAccent, col('--accent'), 4.5));
    // the primary button's visible boundary: its edge, or its fill when the edge is transparent
    const boundary = edge && (edge.length < 4 || edge[3] > 0.5) ? edge : grad.sort((a, b) => luminance(a) - luminance(b))[0];
    rows.push(ratioRow(`${theme}: primary button boundary vs page`, boundary, bg, 3));
    for (const t of ['--status-ok', '--status-warn', '--status-info', '--danger-text', '--muted', '--text-body']) rows.push(ratioRow(`${theme}: ${t} text on --surface`, col(t), surface, 4.5));
    rows.push(ratioRow(`${theme}: --muted text on --bg`, col('--muted'), bg, 4.5));
    rows.push(ratioRow(`${theme}: --border on --surface`, col('--border'), surface, 3));
    // the focus ring (non-text, 3:1) against every surface content sits on
    for (const sname of ['--bg', '--surface', '--surface-2']) rows.push(ratioRow(`${theme}: --focus ring on ${sname} (content)`, col('--focus'), col(sname), 3));
    for (const r of rows.filter(Boolean)) {
      worst = Math.min(worst, r.ratio / r.min);
      if (!r.ok) bad.push({ file: 'tokens', line: 0, msg: `${r.label} is ${r.ratio.toFixed(2)}:1 (needs ${r.min}:1)` });
    }
  }
  // the focus ring on the dark shell bar
  const ringBad = [];
  const sharedBad = [];
  const seen = new Set();
  for (const f of barRingFindings(u, maps)) {
    const key = `${f.theme}|${f.shared}|${f.ringName}|${f.file}|${f.line}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const what = `shell bar: focus ring (${f.ringName}${f.ringName.startsWith('--') ? ` = #${f.ringHex}` : ''}, ${f.theme} theme) on the shell bar background (${f.surfaceName}) is ${f.ratio.toFixed(2)}:1 (needs 3:1 non-text)`;
    if (f.shared) {
      sharedBad.push({ file: f.file, line: f.line, msg: `${what}. This is the shared ring token, which this app does not override on the bar; the owner decides whether to change the shared token; the app can fix it with .shell-bar :focus-visible { outline-color: var(--on-box); }` });
    } else ringBad.push({ file: f.file, line: f.line, msg: `${what}; set by this app's own CSS (${f.file}:${f.line})` });
  }
  const hard = [...bad, ...ringBad];
  if (hard.length) return mk(R, 'DRIFT', hard.slice(0, 3).map((b) => b.msg).join('; '), hard);
  if (sharedBad.length) return mk(R, 'WARN', sharedBad.slice(0, 2).map((b) => b.msg).join('; '), sharedBad);
  return PASS(R);
}

// ---- B1: brand sizing belongs to the shared stylesheet, not the app's own CSS
// (header standard, 2026-11-24: sizes live in shared/standalone-ui.css only).
function ruleB1(u) {
  const R = 'B1';
  const hit = [];
  for (const s of ownSheets(u)) {
    for (const r of s.parsed.rules) {
      const parts = selParts(r.selector);
      if (!parts.some((p) => /\.shell-brand/i.test(p))) continue;
      for (const d of r.decls) {
        if (d.prop === 'font-size' || d.prop === 'font') {
          hit.push({ file: r.file, line: d.line, msg: `${r.selector.trim()} { ${d.prop}: ${d.value.trim()} } — brand sizes come from shared/standalone-ui.css` });
        }
      }
    }
  }
  if (hit.length) return mk(R, 'DRIFT', `app CSS sets a brand font-size on .shell-brand*: ${first(hit)}`, hit);
  return PASS(R);
}

// ---- S1 (final UI standard 2026-11-29): no side stripes over 1px, in lab CSS AND vendored sheets.
// Notices use a full 1px tone border plus a tint; a 4-5px left edge is the old look.
function ruleS1(u) {
  const R = 'S1';
  const bad = [];
  const pxOf = (txt) => {
    const m = /(^|\s)(\d*\.?\d+)(px|rem|em)\b/.exec(txt);
    if (!m) return null;
    const n = parseFloat(m[2]);
    return m[3] === 'px' ? n : n * 16;
  };
  for (const s of u.sheets) { // vendored sheets INCLUDED (spec: S1 ignores isVendoredPath)
    for (const r of s.parsed.rules) {
      if (/@keyframes/.test(r.selector)) continue;
      for (const d of r.decls) {
        let width = null;
        if (/^border-(left|right)$/.test(d.prop)) width = pxOf(d.value);
        else if (/^border-(left|right)-width$/.test(d.prop)) width = pxOf(d.value);
        if (width !== null && width > 1 && !selParts(r.selector).every((p) => /^\.dg-/.test(p))) bad.push({ file: r.file, line: d.line, msg: `${d.prop}: ${d.value.trim().slice(0, 40)} — side stripes over 1px are gone; use the tinted full border (rule S1)` });
      }
    }
  }
  return bad.length ? mk(R, 'DRIFT', first(bad), bad) : PASS(R);
}

// ---- T5 (final UI standard 2026-11-29): 13px floor and rem-only font sizes in shared component CSS.
function ruleT5(u) {
  const R = 'T5';
  const bad = [];
  for (const s of u.sheets) {
    const isSharedComponent = s.vendored || s.name === 'standalone-ui.css';
    for (const r of s.parsed.rules) {
      if (/@keyframes/.test(r.selector)) continue;
      for (const d of r.decls) {
        let val = null;
        if (d.prop === 'font-size') val = d.value;
        else if (d.prop === 'font') {
          const m = /(?:^|\s)(\d*\.?\d+(?:px|rem|em|pt))(?:\/[^^\s]+)?\s+\S/.exec(d.value);
          if (m) val = m[1];
        } else if (/^--(?:font-size|fs-)/.test(d.prop)) val = d.value;
        if (val === null) continue;
        const p = fontPx(val, tokenMaps(u.sheets.flatMap((x) => x.parsed.rules)).light);
        if (p === null) continue;
        if (p > 0 && p < 13) bad.push({ file: r.file, line: d.line, msg: `${d.prop}: ${val.trim()} = ${Math.round(p * 100) / 100}px — under the 13px floor (rule T5)` });
        if (isSharedComponent && d.prop === 'font-size' && /px/.test(val)) {
          bad.push({ file: r.file, line: d.line, msg: `px font-size in a shared component (${val.trim()}): use rem / --fs-* (rule T5)` });
        }
      }
    }
  }
  for (const e of u.els) {
    const st = attrOf(e, 'style');
    const m = st && /font-?[sS]ize['"]?\s*:\s*['"]?(\d*\.?\d+)(px|rem|em)?/.exec(st.text);
    if (m) {
      const p = m[2] === 'rem' || m[2] === 'em' ? parseFloat(m[1]) * 16 : parseFloat(m[1]);
      if (p > 0 && p < 13) bad.push(loc(e, `inline font-size ${m[1]}${m[2] || 'px'} — under the 13px floor (rule T5)`));
    }
  }
  return bad.length ? mk(R, 'DRIFT', first(bad), bad) : PASS(R);
}

// ---- C2 (final UI standard 2026-11-29): a .chip[data-tone] always carries visible text.
function ruleC2(u) {
  const R = 'C2';
  const bad = [];
  for (const e of u.els) {
    if (!hasClass(e, /^(?:[\w]+-)?chip$/) || !e.attrs.has('data-tone')) continue;
    if (!hasText(e) && !attrOf(e, 'aria-label') && !attrOf(e, 'children')) bad.push(loc(e, `.chip[data-tone=${attrText(e, 'data-tone')}] has no text (a shape or colour alone is not a status; rule C2)`));
  }
  return bad.length ? mk(R, 'DRIFT', first(bad), bad) : PASS(R);
}

// ---- U1 one change, one file (kit round 6, criterion 29; handoff 2a rule 6). Judged only once the lab vendors agent-run/ConsumerViews.jsx
// (its Phase B PR), so no lab turns red before it moves. Then the consumer look lives in the kit alone: a lab rule on one of its selectors, a lab
// copy of one of its files, or a lab that composes the views or stores the chat itself is DRIFT. The folder's sha256 pin catches an edited copy.
const U1_SEL = /\.(?:ca|site|agentcol|turn|composer|shell-bar|top-menu)(?![A-Za-z0-9])/;
const U1_FILES = new Set(['ConsumerViews.jsx', 'SiteHome.jsx', 'ConsumerStarter.jsx', 'consumer.css', 'useStartView.js', 'chatResume.js', 'useChatResume.js', 'consumerView.js']);
const U1_CALLS = [[/data-view\s*=/, 'a data-view wrapper (ConsumerViews draws the views)'], [/\bSiteHome\b/, 'SiteHome used directly (ConsumerViews draws the site)'],
  [/\buseStartView\b/, 'useStartView called directly (ConsumerViews owns the view)'], [/\b(?:saveChat|loadChat|clearChat)\b/, 'the chat store called directly (useChatResume owns it)']];
// Lab copies of the consumer kit files: [{ file, edited }]. Outside agent-run/ any copy is one; inside it, only a copy whose bytes equal no
// version shared/ ever had (an edited vendored file).
function u1Copies(appDir) {
  const out = [];
  const walk = (dir, depth, inKit) => {
    if (depth > 8) return;
    let entries = [];
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) walk(p, depth + 1, inKit || e.name === 'agent-run'); } else if (U1_FILES.has(e.name) && !(inKit && isSharedCopy(p))) {
        out.push({ file: path.relative(appDir, p).split(path.sep).join('/'), edited: inKit });
      }
    }
  };
  walk(appDir, 0, false);
  return out;
}
function ruleU1(u) {
  const R = 'U1';
  const dir = u.app && u.app.dir;
  if (!dir || !fs.existsSync(path.join(dir, 'web', 'src', 'agent-run', 'ConsumerViews.jsx'))) return mk(R, 'INFO', 'judged once the lab vendors agent-run/ConsumerViews.jsx (kit round 6)');
  const bad = [];
  for (const sh of ownSheets(u).concat(u.sheets.filter((s) => s.name === 'standalone-ui.css'))) {
    // Exempt verified shared bytes (any version shared/ ever had), not a kit path or a shared-looking filename: an extra or edited lab sheet is always judged.
    if (isSharedSheet(sh)) continue;
    for (const r of sh.parsed.rules) {
      if (/@keyframes/.test(r.selector)) continue;
      if (!selParts(r.selector).some((p) => U1_SEL.test(p))) continue;
      const what = r.selector.trim().slice(0, 50);
      bad.push({ file: r.file, line: r.line, msg: sh.editedKit
        ? `${what}: edited vendored copy: re-copy the kit from shared/ (${path.basename(sh.path)} matches no shared version)`
        : `${what}: the consumer look is the kit's (shared/agent-run/consumer.css, agent-run.css, top-menu.css); delete this rule` });
    }
  }
  if (!u.app._u1Copies) u.app._u1Copies = u1Copies(dir);
  for (const { file: f, edited } of u.app._u1Copies) {
    bad.push({ file: f, line: 1, msg: edited ? `${f} is an edited vendored copy: re-copy the kit from shared/ (it matches no shared version)` : `${f} is a copy of a shared consumer kit file: use the vendored agent-run/ one` });
  }
  // Every text but verified shared bytes: a lab's own file in a kit-named folder (agent-run/LabX.jsx) is lab code.
  for (const t of u.texts) {
    if (t.vendored) continue;
    const src = stripJsComments(t.text || '');
    for (const [re, why] of U1_CALLS) {
      const m = re.exec(src);
      if (m) bad.push({ file: t.file, line: src.slice(0, m.index).split('\n').length, msg: t.editedKit ? `${why}: edited vendored copy: re-copy the kit from shared/ (${path.basename(t.path)} matches no shared version)` : why });
    }
  }
  return bad.length ? mk(R, 'DRIFT', first(bad), bad) : PASS(R);
}

// ---- K1 token reach (kit round 6 A0, 2026-12-07; readiness audit ~/Development/LIGHT-UPDATE-READINESS-2026-12-07.md).
// A change to a shared token reaches a lab only where the lab's own CSS reads that token. Advisory: a finding is a WARN with
// a count (never DRIFT), so no lab turns red; `--token-reach` prints the count per lab. A var() of a property the lab itself
// defines is followed into that definition, so `--my-r: 8px` read by `border-radius: var(--my-r)` is a literal; a var() of a
// shared token (or of anything the lab does not define) is a token read, whatever its fallback.
const K1_COLOUR = /^(?:color|background(?:-color|-image)?|border(?:-(?:top|right|bottom|left|block|inline))?(?:-color)?|outline(?:-color)?|fill|stroke)$/;
const K1_SIZE = /^(?:font-size|border(?:-(?:top|bottom)-(?:left|right))?-radius)$/;
function k1Inline(value, own, depth = 0) {
  if (depth > 8) return value;
  return value.replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*(?:\([^()]*\)[^()]*)*))?\)/g, (m, name) => (own.has(name) ? k1Inline(own.get(name), own, depth + 1) : ' '));
}
function ruleK1(u) {
  const R = 'K1';
  const sheets = ownSheets(u).filter((s) => !isPinnedSheet(s));
  const own = new Map();
  for (const s of sheets) for (const r of s.parsed.rules) for (const d of r.decls) if (d.prop.startsWith('--')) own.set(d.prop, d.value);
  const hit = [];
  for (const s of sheets) {
    for (const r of s.parsed.rules) {
      if (/@keyframes/.test(r.selector)) continue;
      for (const d of r.decls) {
        const colour = K1_COLOUR.test(d.prop);
        if (!colour && !K1_SIZE.test(d.prop)) continue;
        const flat = k1Inline(d.value, own);
        const literal = colour ? scanColourLiterals(flat).length > 0 : /(?:^|[^\w.-])\d*\.?\d+(?:px|rem|em|pt)\b/.test(flat);
        if (literal) hit.push({ file: r.file, line: d.line, msg: `${d.prop}: ${d.value.trim().slice(0, 40)} does not read a shared token` });
      }
    }
  }
  // A vendored kit sheet (agent-run.css, evidence.css, ...) reads shared tokens with no fallback. Since A0 (2026-12-07) it reads
  // --s-0h, --s-1h, --s-2h, --r-2xs, --r-xs and --r-smd, which only the new standalone-ui.css defines: a lab that re-vendors the
  // kit without the sheet gets unset sizes. Warn per token the page's stylesheets do not define (only when it loads the sheet; V1
  // reports a page without one).
  if (u.sheets.some((s) => s.name === 'standalone-ui.css')) {
    const defined = new Set(u.sheets.flatMap((s) => s.parsed.rules.flatMap((r) => r.decls.filter((d) => d.prop.startsWith('--')).map((d) => d.prop))));
    // An edited kit copy (no longer vendored, judged as lab CSS) is still a kit sheet for this check.
    for (const s of u.sheets.filter((x) => (x.vendored || x.editedKit) && x.name.endsWith('.css'))) {
      const missing = new Map();
      for (const r of s.parsed.rules) for (const d of r.decls) {
        for (const m of d.value.matchAll(/var\(\s*(--[\w-]+)\s*\)/g)) if (!defined.has(m[1]) && !missing.has(m[1])) missing.set(m[1], d.line);
      }
      for (const [tok, line] of missing) hit.push({ file: s.file, line, msg: `${s.name} reads ${tok}, which this page's standalone-ui.css does not define: re-vendor standalone-ui.css with the kit` });
    }
  }
  return hit.length ? mk(R, 'WARN', `${hit.length} literal value(s) or missing shared token(s) (token reach): ${first(hit)}`, hit) : PASS(R);
}

const RULE_FUNCS = [ruleP1, ruleP2, ruleP3, ruleP4, ruleP6, ruleP7, ruleP9, ruleP10, ruleP11, ruleH1, ruleH2, ruleH3, ruleT1, ruleT2, ruleT3, ruleT4, ruleT5, ruleS1, ruleC2, ruleA1, ruleA2, ruleA3, ruleJ1, ruleV1, ruleM1, ruleC1, ruleB1, ruleK1, ruleU1];

/** Apply the `ui-pattern: allow` escapes: a finding on the escape's line or the line below is let through. */
function applyEscapes(results, u) {
  const esc = [];
  const byFile = new Map();
  for (const d of u.docs) byFile.set(d.file, d.escapes || []);
  if (u._forest) for (const d of u._forest.docs) if (!byFile.has(d.file)) byFile.set(d.file, d.escapes || []);
  for (const s of u.sheets) if (s.parsed.escapes && s.parsed.escapes.length) byFile.set(s.file, s.parsed.escapes);
  return results.map((r) => {
    if (r.status === 'PASS' || r.status === 'INFO' || !r.locs.length) return r;
    const keep = [];
    for (const l of r.locs) {
      const hit = (byFile.get(l.file) || []).find((e) => (e.line === l.line || e.line === l.line - 1) && (e.rule === r.rule || e.rule === '*'));
      if (hit) esc.push(`${l.file}:${l.line} ${r.rule} ${hit.reason}`);
      else keep.push(l);
    }
    if (keep.length === r.locs.length) return r;
    if (keep.length) return { ...r, locs: keep, detail: first(keep) };
    return mk(r.rule, 'PASS', 'allowed by ui-pattern escape');
  }).concat(esc.length ? [mk('ESC', 'INFO', esc.join('; '))] : []);
}

// ---- Y1 auto Story (spec docs/specs/2026-12-07-auto-story.md, A4 item 6). Judged only once the lab vendors story/autoScript.js (its wave PR, B8), so
// no lab turns red before it moves. Then Story is the shared code's alone: a lab Story script, wiring or root file, or an own CSS rule on the Story
// overlay (.story-*), is DRIFT. A lab whose prompts carry no Mock outcome tag gets the "no prompts to walk yet" opening slide: WARN, advisory.
const Y1_FILES = new Set(['storyScript.js', 'storyScript.jsx', 'storyWiring.js', 'storyWiring.jsx', 'StoryRoot.jsx', 'StoryRoot.js']);
const Y1_SEL = /\.story-[A-Za-z]/;
const Y1_TAG = /\boutcome\s*:\s*["'`](?:allowed|narrowed|held|refused)["'`]/;
// Inside a lab's story/ folders (web/src/story, server/src/story) only shared/story's own files, the lab's overrides (captions.md) and tests belong.
let y1Shared = null;
const y1SharedNames = () => (y1Shared ||= new Set((() => { try { return fs.readdirSync(path.join(HERE, '..', 'shared', 'story')); } catch { return []; } })()));
const Y1_STORY_OK = (name) => y1SharedNames().has(name) || name === 'captions.md' || /\.test\.[cm]?[jt]sx?$/.test(name);
const Y1_ROUTE = /^story[-_]?route\.[cm]?[jt]s$/i;   // a lab's GET /api/story: it serves toApi(buildAutoStory(...)), nothing hand-written
const Y1_SERVES = /["'`][^"'`\n]*\/api\/story["'`]/;   // a server file (outside web/) that names the /api/story route registers it, whatever its name
const Y1_STORY_DIRS = new Set(['web/src/story', 'server/src/story']);   // the vendored folders: the "lab file inside the vendored folder" rule applies here only
const Y1_TEST = /\.(?:test|spec)\.[cm]?[jt]sx?$/i;   // a test that fetches /api/story is not a route
const Y1_TOAPI = /\btoApi\s*\(/;
// A file that registers /api/story passes when it calls toApi( itself, or when a local module it imports does (or is the lab's storyRoute.*: that
// module is then judged on its own). Another server file calling toApi( is not enough: an unused storyRoute.js would hide a hand-written route.
function y1Delegates(file, text, codeText) {
  for (const m of text.matchAll(/(?:from|import\s*\(|require\s*\()\s*["'](\.{1,2}\/[^"']+)["']/g)) {
    const base = path.resolve(path.dirname(file), m[1]);
    for (const ext of ['', '.js', '.mjs', '.cjs', '.ts', '.mts', '.cts', '/index.js', '/index.ts']) {
      const f = base + ext;
      if (codeText.has(f) && (Y1_ROUTE.test(path.basename(f)) || Y1_TOAPI.test(codeText.get(f)))) return true;
    }
  }
  return false;
}
function y1Scan(appDir) {
  const out = { files: [], routes: new Set(), tagged: false };
  const server = new Map();   // every code file outside web/ (tests excluded): path -> text
  const serves = [];          // files outside web/ that name the /api/story route, judged once all are read
  const walk = (dir, depth) => {
    if (depth > 8) return;
    let entries = [];
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      const p = path.join(dir, e.name);
      const relp = path.relative(appDir, p).split(path.sep).join('/');
      if (e.isDirectory()) {
        // the vendored folders: only shared/story's files, overrides and tests belong. A story/ folder anywhere else is walked like any other.
        if (Y1_STORY_DIRS.has(relp)) { try { for (const f of fs.readdirSync(p, { withFileTypes: true })) if (!f.isDirectory() && !Y1_STORY_OK(f.name)) out.files.push(`${relp}/${f.name}`); } catch { /* unreadable */ } continue; }
        if (!SKIP_DIRS.has(e.name) && (e.name === 'story' || !VENDORED_DIRS.has(e.name))) walk(p, depth + 1);
        continue;
      }
      if (Y1_FILES.has(e.name)) { out.files.push(relp); continue; }
      if (!CODE_EXT.test(e.name)) continue;
      let t = ''; try { t = fs.readFileSync(p, 'utf8'); } catch { /* unreadable */ }
      const isTest = Y1_TEST.test(e.name);
      if (!relp.startsWith('web/') && !isTest) server.set(p, t);
      if (!isTest && Y1_ROUTE.test(e.name)) { if (!Y1_TOAPI.test(t)) { out.files.push(relp); out.routes.add(relp); } }
      else if (!isTest && !relp.startsWith('web/') && Y1_SERVES.test(t) && !Y1_TOAPI.test(t)) serves.push({ p, relp, t });
      else if (!out.tagged) out.tagged = Y1_TAG.test(t);
    }
  };
  walk(appDir, 0);
  for (const { p, relp, t } of serves) if (!y1Delegates(p, t, server)) { out.files.push(relp); out.routes.add(relp); }
  return out;
}
function ruleY1(u) {
  const R = 'Y1';
  const dir = u.app && u.app.dir;
  if (!dir || !fs.existsSync(path.join(dir, 'web', 'src', 'story', 'autoScript.js'))) return mk(R, 'INFO', 'judged once the lab vendors story/autoScript.js (auto Story)');
  if (!u.app._y1) u.app._y1 = y1Scan(dir);
  const bad = u.app._y1.files.map((f) => ({ file: f, line: 1, msg: u.app._y1.routes.has(f) ? `${f}: GET /api/story serves words of its own; serve toApi(buildAutoStory(...)) with the lab's overrides (shared/story/README.md, "Auto Story")`
    : `${f}: a hand-written Story file (or a lab file in a vendored story/ folder); auto Story builds the walk from the lab's data (shared/story/README.md, "Auto Story"): delete it` }));
  for (const sh of ownSheets(u)) {
    for (const r of sh.parsed.rules) if (selParts(r.selector).some((p) => Y1_SEL.test(p))) bad.push({ file: r.file, line: r.line, msg: `${r.selector.trim().slice(0, 50)}: Story's look is shared/story/story.css and overlay.js; delete this rule` });
  }
  if (bad.length) return mk(R, 'DRIFT', first(bad), bad);
  if (!u.app._y1.tagged) return mk(R, 'WARN', 'no prompt carries its Mock outcome (outcome: allowed | narrowed | held | refused): Story says this lab has no prompts to walk yet', [{ file: 'web/src', line: 1, msg: 'no tagged prompt' }]);
  return PASS(R);
}
RULE_FUNCS.push(ruleY1);

export function checkPageUnit(u, { tier = null, canonicalCss = CANONICAL_CSS } = {}) {
  const results = RULE_FUNCS.map((fn) => fn(u, fn === ruleV1 ? canonicalCss : tier));
  return applyEscapes(results, u);
}

// ============================== running ==============================

export function loadAllowlist(file = ALLOWLIST) {
  try {
    return fs.readFileSync(file, 'utf8').split('\n').map((l) => l.replace(/#.*/, '').trim()).filter(Boolean);
  } catch {
    return [];
  }
}

function listApps(root, only) {
  let names = [];
  try {
    names = fs.readdirSync(root, { withFileTypes: true }).filter((e) => e.isDirectory() || e.isSymbolicLink()).map((e) => e.name);
  } catch {
    return [];
  }
  names.sort();
  return names.filter((n) => !only.length || only.includes(n)).map((n) => ({ name: n, dir: path.join(root, n) }));
}

export function runCheck({ root = DEFAULT_ROOT, appDirs = [], only = [], allowlist = loadAllowlist(), strict = false, canonicalCss = CANONICAL_CSS, requireCheckout = false } = {}) {
  const cache = new FileCache();
  const apps = appDirs.length ? appDirs.map((d) => ({ name: path.basename(path.resolve(d)), dir: path.resolve(d) })) : listApps(root, only);
  const out = { apps: [], pages: [], errors: [], allowlist: { entries: allowlist.length, unresolved: [] } };
  const byApp = new Map();
  for (const app of apps) {
    const rec = { name: app.name, dir: app.dir, tier: readTier(app.dir), status: 'analysed', note: '', pages: [] };
    out.apps.push(rec);
    byApp.set(app.name, rec);
    let empty = true;
    try {
      empty = fs.readdirSync(app.dir).filter((f) => f !== '.git').length === 0;
    } catch {
      /* missing */
    }
    if (empty) {
      rec.status = 'skipped';
      rec.note = 'not checked out (empty directory)';
      continue;
    }
    const found = discoverPages(app.dir, cache);
    if (!found.pages.length) {
      rec.status = 'skipped';
      rec.note = found.note || 'no UI pages';
      continue;
    }
    const converted = process.env.FINAL_ENFORCE === '1' || hasConversionRecord(app.dir);
    app.viewNames = new Set();
    for (const p of found.pages) {
      if (p.kind === 'view') {
        const nm = /([A-Za-z0-9_$]+)\.[jt]sx?$/.exec(p.file);
        if (nm) app.viewNames.add(nm[1]);
      }
    }
    for (const p of found.pages) {
      const key = `${app.name}/${p.id}`;
      const unit = buildUnit(app, { ...p, viewName: null }, cache);
      const results = checkPageUnit(unit, { tier: rec.tier, canonicalCss }).map((r) => (!converted && waitsForConversion(r) ? { ...r, waits: true } : converted && inGrace(r) ? { ...r, grace: r.locs[0].msg.match(/re-copy by (\S+)\)/)[1] } : r));
      const drift = results.filter((r) => r.status === 'DRIFT');
      const enforced = strict || allowlist.includes(key);
      const page = { key, app: app.name, id: p.id, kind: p.kind, how: p.how || null, file: p.file, enforced, results, drift: drift.map((r) => r.rule), clean: drift.every((r) => ADVISORY_RULES.has(r.rule) || r.waits || r.grace) };
      rec.pages.push(page);
      out.pages.push(page);
    }
  }
  for (const entry of allowlist) {
    const [a] = entry.split('/');
    const rec = byApp.get(a);
    const known = out.pages.some((p) => p.key === entry);
    if (known) continue;
    const scoped = apps.length && !apps.some((x) => x.name === a) && only.length; // --app filter: other apps are simply out of scope
    if (scoped) continue;
    if (!rec || rec.status === 'skipped') {
      if (requireCheckout) out.errors.push(`ALLOWLIST ${entry}: the app is not checked out or has no pages (--require-checkout)`);
      else out.allowlist.unresolved.push(entry);
    } else out.errors.push(`ALLOWLIST ${entry}: no such page in ${a} (renamed or removed? update scripts/ui-pattern-converted.txt)`);
  }
  const enforcedPages = out.pages.filter((p) => p.enforced);
  const failing = enforcedPages.filter((p) => !p.clean);
  out.summary = {
    pages: out.pages.length,
    clean: out.pages.filter((p) => p.clean).length,
    drift: out.pages.filter((p) => !p.clean).length,
    enforced: enforcedPages.length,
    failing: failing.length,
    apps: out.apps.filter((a) => a.status === 'analysed').length,
    skipped: out.apps.filter((a) => a.status === 'skipped').length,
  };
  out.exit = failing.length || out.errors.length ? 1 : strict && out.summary.drift ? 1 : 0;
  return out;
}

const pad = (s, n) => String(s).padEnd(n);
// `enforced` is true for an ENFORCED page: there an advisory rule's DRIFT is labelled, because it does not block (non-enforced pages are all advisory).
function printRow(r, enforced = false) {
  let rule = r.rule;
  if (enforced && r.status === 'DRIFT') rule = r.waits ? `${r.rule} (advisory until converted)` : r.grace ? `${r.rule} (grace: re-copy by ${r.grace})` : ADVISORY_RULES.has(r.rule) ? `${r.rule} (advisory)` : r.rule;
  console.log(`    ${pad(r.status, 5)} ${rule} ${RULES[r.rule] ? `${RULES[r.rule].split(':')[0].split(',')[0].slice(0, 44)} - ` : ''}${r.detail}`.trimEnd());
}

function main() {
  const args = process.argv.slice(2);
  const opt = { only: [], dirs: [] };
  for (let i = 0; i < args.length; i += 1) {
    const a = args[i];
    if (a === '--root') opt.root = args[(i += 1)];
    else if (a === '--app') opt.only.push(args[(i += 1)]);
    else if (a === '--allowlist') opt.allowlist = args[(i += 1)];
    else if (a === '--canonical') opt.canonical = args[(i += 1)];
    else if (['--strict', '--json', '--list-advisory', '--verbose', '--require-checkout', '--rules', '--token-reach'].includes(a)) opt[a.slice(2)] = true;
    else if (a.startsWith('--')) {
      console.error(`unknown option ${a}`);
      process.exit(2);
    } else opt.dirs.push(a);
  }
  if (opt.rules) {
    for (const [id, d] of Object.entries(RULES)) console.log(`${pad(id, 4)} ${d}`);
    return;
  }
  const res = runCheck({
    root: opt.root ? path.resolve(opt.root) : DEFAULT_ROOT,
    appDirs: opt.dirs,
    only: opt.only,
    allowlist: loadAllowlist(opt.allowlist ? path.resolve(opt.allowlist) : ALLOWLIST),
    strict: Boolean(opt.strict),
    canonicalCss: opt.canonical ? path.resolve(opt.canonical) : CANONICAL_CSS,
    requireCheckout: Boolean(opt['require-checkout']),
  });
  if (opt.json) {
    console.log(JSON.stringify(res, null, 2));
    process.exit(res.exit);
  }
  if (opt['token-reach']) {
    // K1 per lab: each literal counted once, however many pages load its sheet.
    const counts = res.apps.filter((a) => a.status === 'analysed').map((a) => {
      const seen = new Set();
      for (const p of a.pages) for (const r of p.results) if (r.rule === 'K1') for (const l of r.locs) seen.add(`${l.file}:${l.line}:${l.msg}`);
      return [seen.size, a.name];
    }).sort((x, y) => y[0] - x[0] || x[1].localeCompare(y[1]));
    for (const [n, name] of counts) console.log(`${pad(n, 5)} ${name}`);
    console.log(`${counts.length} labs: own-CSS colours, font sizes and radii that do not read a shared token (K1, advisory)`);
    process.exit(0);
  }
  if (opt['list-advisory']) {
    const adv = res.pages.filter((p) => !p.enforced).sort((a, b) => a.drift.length - b.drift.length || a.key.localeCompare(b.key));
    for (const p of adv) console.log(`${pad(p.drift.length, 3)} ${pad(p.key, 52)} ${p.drift.join(', ') || 'clean (add it to the allowlist)'}`);
    console.log(`${adv.length} advisory pages (fewest DRIFT rules first)`);
    process.exit(0);
  }
  for (const a of res.apps) {
    if (a.status === 'skipped') console.log(`SKIP   ${a.name}: ${a.note}`);
  }
  for (const p of res.pages) {
    const where = `${p.key} (${p.file})`;
    const worse = p.results.filter((r) => r.status === 'DRIFT');
    if (p.enforced) {
      console.log(`${p.clean ? 'ENFORCED PASS' : 'ENFORCED FAIL'} ${where}${p.clean ? '' : `: ${p.drift.join(', ')}`}`);
      for (const r of p.results) if (opt.verbose || r.status === 'DRIFT' || r.rule === 'ESC') printRow(r, true);
    } else {
      console.log(`${p.clean ? 'PASS ' : 'DRIFT'} [advisory] ${where}${p.clean ? '' : `: ${p.drift.join(', ')}`}`);
      if (opt.verbose) for (const r of p.results) printRow(r);
      else if (!worse.length) for (const r of p.results.filter((x) => x.rule === 'ESC')) printRow(r);
    }
  }
  for (const e of res.errors) console.error(e);
  for (const e of res.allowlist.unresolved) console.error(`ALLOWLIST ${e}: app not checked out here (skipped; CI passes --require-checkout)`);
  const s = res.summary;
  console.log(`${s.pages} pages: ${s.clean} clean, ${s.drift} with drift; ${s.enforced} enforced (${s.failing} failing); ${s.apps} apps analysed, ${s.skipped} skipped (no UI or not checked out)`);
  if (res.exit) console.error('FAIL: an enforced page drifted from the UI patterns, or the allowlist is stale (see above).');
  process.exit(res.exit);
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) main();
