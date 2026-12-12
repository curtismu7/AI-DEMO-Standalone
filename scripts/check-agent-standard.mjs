#!/usr/bin/env node
/**
 * Final UI standard criteria 24 to 29, checked statically per lab
 * (specs: docs/specs/2026-12-06-standards-checks-24-27.md; criterion 28: docs/specs/2026-12-06-top-menu-standard.md §9;
 * criterion 29: docs/specs/2026-12-08-console-then-details.md and 2026-12-10-check-console-first.md).
 *
 *   node scripts/check-agent-standard.mjs [--root <dir of labs>] [--lab <dir or name>]... [--enforce]
 *                                         [--enforced <file>] [--require-checkout] [--json]
 *
 * For each lab: 24 to 29 each PASS, FAIL or N/A, with file:line for every finding.
 *   - 24-26 and 29 are N/A when the lab has no shared agent kit (no AgentColumn.jsx / AgentRunLayout.jsx under web/src).
 *   - 29.console requires a rendered, vendored kit ConsoleViews and rejects every rendered, vendored kit ConsumerViews.
 *     This reuses 24.layout's statically resolved imports; it cannot see what the browser renders first, so browser proof of
 *     landing order, first-screen geometry and full Console behavior is still required. It does not claim those things.
 *   - 27 is N/A when the lab has no TopMenu.jsx under web/src.
 *   - 28 is N/A until the lab vendors ShellBar.jsx (a lab is held to it from the sweep PR that moves it to ShellBar).
 * 24.layout follows a lab's resolved ConsoleViews / ConsumerViews import into the vendored kit, and requires that
 * kit file to render the kit AgentRunLayout. This proves layout mediation, not full Console behavior: a browser is
 * still required for Console acceptance. An accepted ConsoleViews / ConsumerViews call also satisfies 25 when its
 * layoutProps object literal has a top-level onStartOver key. Criterion 28 recognizes explicit externalHeader and
 * explicit {false}; resolving a dynamic header prop remains a limitation, not proof of the host's actual bar count.
 * "A shared version since X": the lab's copies equal, byte for byte, the files of one version of the kit's pin
 * (shared/<pkg>/<pkg>.sha256) at or after the commit that added marker file X, read from this repo's git history.
 *
 * Exit 1 when a held lab has a FAIL. Held: a lab on scripts/agent-standard-enforced.txt, or every lab with --enforce
 * (the lab-standards workflow). Other labs are advisory. --require-checkout: an enforced lab not on disk fails.
 * It never writes to a lab. What it cannot check (a browser is needed) is listed in the spec.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const META_DEFAULT = path.join(HERE, '..');
export const ENFORCED_DEFAULT = path.join(HERE, 'agent-standard-enforced.txt');

// The owner's go for a non-default evidence view (standard §1 owner decision 1).
export const DEFAULT_VIEW_ALLOW = { 'hitl-mfa-lab-LAB': 'flow' };
export const FIVE = ['sequence', 'reel', 'topology', 'tokens', 'flow'];

// Kits: the folder is found by an anchor file (some labs keep agent-run files in web/src/components).
const KITS = {
  'agent-run': { anchors: ['AgentRunLayout.jsx', 'AgentColumn.jsx', 'EvidenceColumn.jsx'], pin: 'shared/agent-run/agent-run.sha256' },
  evidence: { anchors: ['SequenceView.jsx', 'MovieReel.jsx'], pin: 'shared/evidence/evidence.sha256' },
  'diagram-kit': { anchors: ['DiagramKit.jsx'], pin: 'shared/diagram-kit/diagram-kit.sha256' },
  'diagram-kit/animation': { anchors: ['ArrowAnimation.jsx'], pin: 'shared/diagram-kit/animation/animation.sha256' },
  'top-menu': { anchors: ['TopMenu.jsx'], pin: 'shared/top-menu/top-menu.sha256' },
};
const MARK_24 = 'shared/agent-run/useAgentPlacement.js'; // #987, the agent column moves
const MARK_26 = 'shared/evidence/RunRecord.jsx';         // #989, the evidence column five ways
const MARK_27 = 'shared/top-menu/pageScroll.js';         // criterion 27, one page-scroll gesture
const TOP_MENU_FILES = ['TopMenu.jsx', 'pageScroll.js', 'top-menu.css'];
const MARK_28 = 'shared/top-menu/ShellBar.jsx';          // criterion 28, one top menu
const TOP_MENU_FILES_28 = ['ShellBar.jsx', 'TopMenu.jsx', 'ReleaseNotes.jsx', 'pageScroll.js', 'top-menu.css'];
// Criterion 28 extras: the only components a lab may pass as TopMenu's `extra` (spec §3 T6).
// ViewSwitch: the consumer view switch (criterion 29, 4b), passed by the kit's ConsumerViews.
export const TOPMENU_EXTRA_ALLOW = ['WorkspaceSwitch', 'WorkspaceField', 'ViewSwitch'];
const BANNED_28 = ['ShelfLink', 'StoryToggle', 'VerifyMark', 'ModeToggle', 'ThemeToggle', 'ReturnLink'];

const CSS_24 = /\.agentcol(?:-split|-slot|-edge|-away|-home|-window|-dragging|-resizing|--floating|--window|__tools?\b|__putback|__edge)|data-agent-(?:place|sized)/;
const CSS_25 = /\.agentcol(?:__controls|__switch|__track|__startover|--result-only)|\.turn__hidden-steps|data-testid\s*=\s*["']?(?:start-over|steps-switch|steps-hidden)\b/;
const CSS_27 = /rds-armed|rds-dragging|canvas--grab/;
const JS_27 = /useTwoButtonScroll|canvas--grabbing|\bbuttons\s*===?\s*3\b|\bbuttons\s*&\s*3\b/;
// The bar's classes with any BEM suffix (.shell-bar--std, .top-menu__row, .tbtn--icon), and .pop / .sheet exactly.
const CSS_28 = /\.(?:shell-bar|shell-brand|top-menu|tbtn|shell__menu)(?:(?:__|--|-)[\w-]*)?(?![\w-])|\.(?:pop|sheet)(?![\w-])/;
const JS_28_THEME = /\bThemeToggle\b|data-testid\s*=\s*["']theme-toggle["']/;

const SKIP_DIR = new Set(['node_modules', 'dist', 'build', 'coverage', '.git']);
const SRC_EXT = /\.(jsx?|tsx?|mjs)$/;
const isTest = (f) => /\.test\.|\.spec\./.test(path.basename(f));

const sha = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const lineOf = (text, idx) => text.slice(0, idx).split('\n').length;
const rel = (lab, f) => path.relative(lab, f);

function walk(dir, out = []) {
  let ents;
  try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of ents) {
    if (SKIP_DIR.has(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else if (e.isFile()) out.push(p);
  }
  return out;
}

export const parsePin = (text) => {
  const m = new Map();
  for (const line of String(text).split('\n')) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const [h, ...rest] = t.split(/\s+/);
    if (/^[0-9a-f]{64}$/.test(h) && rest.length) m.set(rest.join(' ').replace(/^\*/, ''), h);
  }
  return m;
};

// ---------- meta history: every version of a pin at or after the commit that added a marker file ----------
export function makeHistory(meta) {
  const git = (...a) => execFileSync('git', ['-C', meta, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 << 20 });
  const cache = new Map();
  const notes = new Set();
  const versions = (pinRel, markRel) => {
    const key = `${pinRel}|${markRel}`;
    if (cache.has(key)) return cache.get(key);
    const out = [];
    const seen = new Set();
    const add = (text, at) => { if (text == null || seen.has(text)) return; seen.add(text); const m = parsePin(text); if (m.size) out.push({ at, files: m }); };
    if (!fs.existsSync(path.join(meta, markRel))) { cache.set(key, { missing: markRel, list: [] }); return cache.get(key); }
    let shallow = false;
    try { shallow = git('rev-parse', '--is-shallow-repository').trim() === 'true'; } catch { /* no git */ }
    let mark = '';
    if (shallow) notes.add('history: shallow clone, current pin only (fetch full history to accept older versions since each criterion)');
    else try { mark = git('log', '--diff-filter=A', '--format=%H', '--', markRel).trim().split('\n').pop() || ''; } catch { /* no git */ }
    if (mark) {
      try { add(git('show', `${mark}:${pinRel}`), mark.slice(0, 8)); } catch { /* pin did not exist at the marker */ }
      try {
        for (const c of git('log', '--format=%H', `${mark}..HEAD`, '--', pinRel).trim().split('\n').filter(Boolean)) {
          // Only commits that carry the marker: a branch started before the criterion and merged after it is not a version of it.
          try { git('cat-file', '-e', `${c}:${markRel}`); } catch { continue; }
          try { add(git('show', `${c}:${pinRel}`), c.slice(0, 8)); } catch { /* deleted in that commit */ }
        }
      } catch { /* shallow */ }
    } else if (!shallow) notes.add('history: current pin only (no git history for the marker file)');
    if (fs.existsSync(path.join(meta, pinRel))) add(fs.readFileSync(path.join(meta, pinRel), 'utf8'), 'working tree');
    cache.set(key, { list: out });
    return cache.get(key);
  };
  // Every version (sha256 of its bytes) a shared file ever had in history, plus the working tree: a lab's copy of an older
  // shared sheet is still the shared sheet, not the lab's own CSS.
  const fileCache = new Map();
  const fileVersions = (fileRel) => {
    if (fileCache.has(fileRel)) return fileCache.get(fileRel);
    const out = new Set();
    try {
      for (const c of git('log', '--format=%H', '--', fileRel).trim().split('\n').filter(Boolean)) {
        try { out.add(crypto.createHash('sha256').update(execFileSync('git', ['-C', meta, 'show', `${c}:${fileRel}`], { stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 << 20 })).digest('hex')); } catch { /* deleted there */ }
      }
    } catch { /* no git */ }
    if (fs.existsSync(path.join(meta, fileRel))) out.add(sha(path.join(meta, fileRel)));
    fileCache.set(fileRel, out);
    return out;
  };
  return { versions, notes, fileVersions };
}

// ---------- lab scanning ----------
function findKitDir(files, kit) {
  const dirs = new Map();
  for (const f of files) if (KITS[kit].anchors.includes(path.basename(f))) dirs.set(path.dirname(f), (dirs.get(path.dirname(f)) || 0) + 1);
  if (!dirs.size) return null;
  const named = [...dirs.keys()].find((d) => d.endsWith(path.join('web', 'src', ...kit.split('/'))));
  return named || [...dirs.entries()].sort((a, b) => b[1] - a[1])[0][0];
}

// Vendored (left out of the lab-own scans): a file of a kit (agent-run, evidence, diagram-kit, diagram-kit/animation: the files of the
// current pin; top-menu: the files of TOP_MENU_FILES and TOP_MENU_FILES_28) whose bytes equal that file in some version of the kit's pin,
// or any file under web/src/<pkg>/ that equals shared/<pkg>/ byte for byte. A same-named file with other bytes (an edited kit file, or a
// lab file named like one) is the lab's own and is scanned, so its code cannot escape the lab-own checks when no kit row judges it.
function vendoredSet(lab, files, kitDirs, meta, history) {
  const set = new Set();
  const src = path.join(lab, 'web', 'src');
  const judged = new Map();
  for (const [kit, dir] of Object.entries(kitDirs)) {
    if (!dir) continue;
    let names = [...new Set([...TOP_MENU_FILES, ...TOP_MENU_FILES_28])];
    if (kit !== 'top-menu') { try { names = [...parsePin(fs.readFileSync(path.join(meta, KITS[kit].pin), 'utf8')).keys()]; } catch { names = []; } }
    // Every hash each name had in any version of the pin since the pin file was added (the pin is its own marker).
    const ok = new Map();
    for (const v of history.versions(KITS[kit].pin, KITS[kit].pin).list) for (const [n, h] of v.files) { if (!ok.has(n)) ok.set(n, new Set()); ok.get(n).add(h); }
    for (const n of names) judged.set(path.join(dir, n), ok.get(n) || new Set());
  }
  for (const f of files) {
    if (judged.has(f) && judged.get(f).has(sha(f))) { set.add(f); continue; }
    const r = path.relative(src, f).split(path.sep);
    if (r.length < 2 || r[0] === '..') continue;
    const twin = path.join(meta, 'shared', ...r);
    if (fs.existsSync(twin) && fs.statSync(twin).isFile() && sha(twin) === sha(f)) set.add(f);
  }
  return set;
}

// The JSX opening tags named `name` in `text`: [{ line, attrs: [{ name, value, line }], spread, selfClosing, end }].
export function jsxTags(text, name) {
  const out = [];
  const re = new RegExp(`<${name}(?=[\\s/>])`, 'g');
  let m;
  while ((m = re.exec(text))) {
    let i = m.index + name.length + 1;
    const attrs = [];
    let spread = false;
    const skipStr = (q) => { i += 1; while (i < text.length && text[i] !== q) { if (text[i] === '\\') i += 1; i += 1; } i += 1; };
    const skipBraces = () => {
      let depth = 0;
      const start = i;
      while (i < text.length) {
        const c = text[i];
        if (c === '/' && text[i + 1] === '/') { while (i < text.length && text[i] !== '\n') i += 1; continue; }
        if (c === '/' && text[i + 1] === '*') { const e = text.indexOf('*/', i + 2); i = e < 0 ? text.length : e + 2; continue; }
        // A quote opens a string only where an expression can start, so the apostrophe in JSX text ("Don't") is not one.
        if (c === '`' || ((c === '"' || c === "'") && opensSourceString(text, i))) { skipStr(c); continue; }
        if (c === '{') depth += 1;
        else if (c === '}') { depth -= 1; if (depth === 0) { i += 1; return text.slice(start, i); } }
        i += 1;
      }
      return text.slice(start);
    };
    while (i < text.length) {
      while (/\s/.test(text[i] || '')) i += 1;
      if (text[i] === '>' || text.startsWith('/>', i) || i >= text.length) break;
      if (text[i] === '{') { const v = skipBraces(); if (/^\{\s*\.\.\./.test(v)) spread = true; continue; }
      const nm = /^[A-Za-z_$][\w$:-]*/.exec(text.slice(i));
      if (!nm) { i += 1; continue; }
      const at = i;
      i += nm[0].length;
      let value = null;
      if (text[i] === '=') {
        i += 1;
        const s = i;
        if (text[i] === '"' || text[i] === "'") { skipStr(text[i]); value = text.slice(s, i); } else if (text[i] === '{') value = skipBraces();
      }
      attrs.push({ name: nm[0], value, line: lineOf(text, at) });
    }
    out.push({ line: lineOf(text, m.index), start: m.index, attrs, spread, selfClosing: text.startsWith('/>', i), end: text.startsWith('/>', i) ? i + 1 : i });
    re.lastIndex = i;
  }
  return out;
}

// An exact top-level property in a JSX object-literal attribute. jsxTags returns the expression braces; its parser
// discards a second pair around an object, so { onStartOver: clear } is the original {{ onStartOver: clear }}.
// Calls use comment-blanked text: keys in comments cannot count and newlines still give the source location.
// Strings, spreads and nested objects are skipped: only an actual `onStartOver` key in this object is enough.
// Values are not executed; quoted keys and method shorthand are recognised alongside an identifier key.
export function objectKey(value, name) {
  if (!value || !value.startsWith('{{') || !value.endsWith('}}')) return null;
  const start = 2 + value.slice(2, -2).search(/\S|$/);
  const text = value.slice(start, -2);
  let i = 0;
  let depth = 0;
  let canStartRegex = true;
  const quoted = () => {
    const quote = text[i++];
    while (i < text.length) {
      if (text[i] === '\\') { i += 2; continue; }
      if (quote === '`' && text.startsWith('${', i)) {
        const at = i;
        i += 2;
        valueText(true);
        if (i > at && text[i - 1] === '}') i -= 1;
        continue;
      }
      if (text[i] === quote) { i += 1; return; }
      i += 1;
    }
  };
  const regex = () => {
    i += 1;
    let inClass = false;
    while (i < text.length) {
      if (text[i] === '\\') { i += 2; continue; }
      if (text[i] === '[') inClass = true;
      if (text[i] === ']') inClass = false;
      if (text[i++] === '/' && !inClass) break;
    }
    while (/[a-z]/i.test(text[i] || '')) i += 1;
  };
  function valueText(interpolation = false) {
    depth = 0;
    canStartRegex = true;
    while (i < text.length) {
      const c = text[i];
      if (/\s/.test(c)) { i += 1; continue; }
      if (text.startsWith('//', i)) { const e = text.indexOf('\n', i + 2); i = e < 0 ? text.length : e; continue; }
      if (text.startsWith('/*', i)) { const e = text.indexOf('*/', i + 2); i = e < 0 ? text.length : e + 2; continue; }
      if (!depth && ((!interpolation && c === ',') || (interpolation && c === '}'))) { i += 1; return; }
      if ('"\'`'.includes(c)) { quoted(); canStartRegex = false; continue; }
      if (c === '/' && canStartRegex) { regex(); canStartRegex = false; continue; }
      if ('({['.includes(c)) { depth += 1; canStartRegex = true; i += 1; continue; }
      if (')}]'.includes(c)) { depth -= 1; canStartRegex = false; i += 1; continue; }
      const word = /^[A-Za-z_$][\w$]*/.exec(text.slice(i));
      if (word) { canStartRegex = /^(?:return|throw|case|delete|void|typeof|instanceof|in|of|new|yield|await)$/.test(word[0]); i += word[0].length; continue; }
      canStartRegex = !/[\d)\]]/.test(c);
      i += 1;
    }
  }
  while (i < text.length) {
    if (/\s|,/.test(text[i])) { i += 1; continue; }
    if (text.startsWith('...', i)) { i += 3; valueText(); continue; }
    while (/\s|,/.test(text[i] || '')) i += 1;
    const at = start + i;
    const rest = text.slice(i);
    const bare = new RegExp(`^${name}(?=\\s*(?::|\\(|,|$))`).exec(rest);
    const quotedKey = new RegExp(`^(["'])${name}\\1\\s*(?::|\\()`).exec(rest);
    const computedKey = new RegExp(`^\\[\\s*(["'])${name}\\1\\s*\\]\\s*(?::|\\()`).exec(rest);
    if (bare || quotedKey || computedKey) return { name, offset: at + (quotedKey ? 1 : computedKey ? computedKey[0].indexOf(computedKey[1]) : 0) };
    valueText();
  }
  return null;
}

// A quote opens JavaScript source text where an expression can start, including a returned value or array item.
// The narrower predecessor list alone would mistake an apostrophe in JSX text for a string's opening quote.
const opensSourceString = (text, i) => /[\s([\],=:[!&|?{}+;]/.test(text[i - 1] || ' ')
  || /(?:=>|\b(?:default|return|throw|case|yield|await|else|do|typeof|void|delete|new|in|of|instanceof))\s*$/.test(text.slice(0, i));

// jsxTags deliberately also sees JSX-looking text in strings/templates. Classify the original opening offset without
// transforming source: masking props can change the general parser's later tag boundaries. Comments are already blanked.
function renderedConsoleTag(t) {
  const text = blankComments(t.text);
  if (text[t.start] !== '<') return false;
  let i = 0;
  let quote = '';
  const templates = [];
  let braces = 0;
  while (i < t.start) {
    const c = text[i];
    if (quote) {
      if (c === '\\') { i += 2; continue; }
      if (quote === '`' && text.startsWith('${', i)) { i += 2; templates.push(0); braces = 0; quote = ''; continue; }
      if (c === quote) { quote = ''; i += 1; continue; }
      i += 1;
      continue;
    }
    if (c === '`' || ((c === '"' || c === "'") && opensSourceString(text, i))) { quote = c; i += 1; continue; }
    if (templates.length && c === '{') { braces += 1; templates[templates.length - 1] = braces; i += 1; continue; }
    if (templates.length && c === '}') {
      if (braces) { braces -= 1; templates[templates.length - 1] = braces; } else { templates.pop(); quote = '`'; }
      i += 1;
      continue;
    }
    i += 1;
  }
  return !quote;
}

// The local names under which `file` imports the default export of `kitFile` (resolved, so a lab's own component
// with the same name does not count): `import X from "./agent-run/EvidenceColumn.jsx"`, `import { default as X } ...`.
export const kitImports = (file, text, kitFile) => {
  const names = [];
  if (!kitFile) return names;
  const re = /import\s+([^;]*?)\s+from\s+["']([^"']+)["']/g;
  let m;
  while ((m = re.exec(text))) {
    if (!m[2].startsWith('.')) continue;
    const base = path.resolve(path.dirname(file), m[2]);
    if (![base, `${base}.jsx`, `${base}.js`].includes(kitFile)) continue;
    const def = /^\s*([A-Za-z_$][\w$]*)/.exec(m[1]);
    if (def) names.push(def[1]);
    const alias = /\bdefault\s+as\s+([A-Za-z_$][\w$]*)/.exec(m[1]);
    if (alias) names.push(alias[1]);
  }
  return names;
};

// CSS selectors (comments stripped) with their line: [{ sel, line }].
export function cssSelectors(text) {
  const clean = text.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
  const out = [];
  let last = 0;
  for (let i = 0; i < clean.length; i += 1) {
    const c = clean[i];
    if (c === '{') {
      const sel = clean.slice(last, i).trim();
      if (sel && !sel.startsWith('@')) out.push({ sel, line: lineOf(clean, last + clean.slice(last, i).search(/\S/)) });
      last = i + 1;
    } else if (c === '}' || c === ';') last = i + 1;
  }
  return out;
}

// A literal string list from a JSX value: `{["a","b"]}` or `{NAME}` with `const NAME = [...]` in the file.
function literalList(value, text) {
  if (!value) return null;
  let v = value.replace(/^\{|\}$/g, '').trim();
  const id = /^[A-Za-z_$][\w$]*$/.exec(v);
  if (id) {
    const def = new RegExp(`const\\s+${id[0]}\\s*=\\s*(\\[[^\\]]*\\])`).exec(text);
    if (!def) return null;
    v = def[1];
  }
  if (!/^\[[^\]]*\]$/.test(v)) return null;
  const items = v.slice(1, -1).split(',').map((s) => s.trim()).filter(Boolean);
  if (!items.every((s) => /^(["'`])[\w-]*\1$/.test(s))) return null;
  return items.map((s) => s.slice(1, -1));
}
const literalString = (value) => {
  if (!value) return null;
  const m = /^\{?\s*(["'`])([\w-]*)\1\s*\}?$/.exec(value.trim());
  return m ? m[2] : null;
};

function kitVersionRow(check, history, lab, kitDir, kit, mark, subset) {
  const { list, missing } = history.versions(KITS[kit].pin, mark);
  if (missing) return { status: 'FAIL', check, msg: `${missing} is not in this meta checkout, so no ${kit} version can satisfy this criterion yet` };
  if (!kitDir) return { status: 'FAIL', check, msg: `no vendored ${kit} (anchor ${KITS[kit].anchors.join(' / ')} not found under web/src)` };
  let best = null;
  for (const v of list) {
    const names = subset || [...v.files.keys()];
    const bad = [];
    for (const n of names) {
      const want = v.files.get(n);
      const f = path.join(kitDir, n);
      if (!want) bad.push(`${n} (not in the shared pin)`);
      else if (!fs.existsSync(f)) bad.push(`${n} missing`);
      else if (sha(f) !== want) bad.push(`${n} differs`);
    }
    if (!bad.length) return { status: 'PASS', check, msg: `${kit} equals the shared version at ${v.at}`, where: rel(lab, kitDir) };
    if (!best || bad.length < best.bad.length) best = { at: v.at, bad };
  }
  const since = path.basename(mark);
  if (!best) return { status: 'FAIL', check, msg: `no shared ${kit} pin found since ${since}`, where: rel(lab, kitDir) };
  return { status: 'FAIL', check, where: rel(lab, kitDir),
    msg: `${kit} is not a shared version since ${since} was added: closest (${best.at}) has ${best.bad.length} file(s) off: ${best.bad.slice(0, 6).join(', ')}${best.bad.length > 6 ? ', ...' : ''}` };
}

const roll = (rows) => (rows.some((r) => r.status === 'FAIL') ? 'FAIL' : 'PASS');

export function checkLab(lab, { meta = META_DEFAULT, history = makeHistory(meta) } = {}) {
  const name = path.basename(lab);
  const src = path.join(lab, 'web', 'src');
  if (!fs.existsSync(src)) return { lab: name, dir: lab, skipped: 'no web/src (no web UI, or not checked out)' };
  const files = walk(src);
  const kitDirs = Object.fromEntries(Object.keys(KITS).map((k) => [k, findKitDir(files, k)]));
  const vendored = vendoredSet(lab, files, kitDirs, meta, history);
  const own = files.filter((f) => !vendored.has(f) && !isTest(f));
  const ownJs = own.filter((f) => SRC_EXT.test(f)).map((f) => ({ f, text: fs.readFileSync(f, 'utf8') }));
  const ownCss = own.filter((f) => f.endsWith('.css')).map((f) => ({ f, text: fs.readFileSync(f, 'utf8') }));
  const cssHits = (check, re, why) => ownCss.flatMap(({ f, text }) => cssSelectors(text).filter((s) => re.test(s.sel))
    .map((s) => ({ status: 'FAIL', check, msg: `${why}: \`${s.sel.replace(/\s+/g, ' ').slice(0, 90)}\``, where: `${rel(lab, f)}:${s.line}` })));
  const kitFile = (n) => kitDirs['agent-run'] && path.join(kitDirs['agent-run'], `${n}.jsx`);
  const tags = (comp) => ownJs.flatMap(({ f, text }) => kitImports(f, text, kitFile(comp))
    .flatMap((local) => jsxTags(text, local).map((t) => ({ ...t, f, text, local }))));

  const criteria = {};
  const hasAgent = Boolean(kitDirs['agent-run']);
  if (!hasAgent) {
    for (const c of ['24', '25', '26']) criteria[c] = { status: 'N/A', rows: [{ status: 'N/A', check: `${c}`, msg: 'no shared agent kit (AgentColumn / AgentRunLayout) under web/src' }] };
  } else {
    const kit24 = kitVersionRow('24.kit', history, lab, kitDirs['agent-run'], 'agent-run', MARK_24);
    // An edited Console/Consumer file cannot claim the direct-layout route by rendering the kit itself.
    const labLayouts = tags('AgentRunLayout').filter((t) => !['ConsoleViews', 'ConsumerViews'].some((view) => t.f === kitFile(view)));
    const layouts = [...labLayouts];
    const columns = tags('AgentColumn');
    // ConsoleViews and ConsumerViews own the layout for the lab. Require a resolved import from a lab file, a
    // vendored wrapper, and a kit AgentRunLayout in that same wrapper; an unreferenced or edited copy cannot pass.
    for (const view of ['ConsoleViews', 'ConsumerViews']) {
      const vf = kitFile(view);
      const lf = kitFile('AgentRunLayout');
      if (!fs.existsSync(vf) || !fs.existsSync(lf) || !vendored.has(vf) || !vendored.has(lf)) continue;
      const kitText = blankComments(fs.readFileSync(vf, 'utf8'));
      if (!kitImports(vf, kitText, lf).some((local) => jsxTags(kitText, local).length)) continue;
      const calls = ownJs.flatMap(({ f, text }) => {
        const clean = blankComments(text);
        return kitImports(f, clean, vf).flatMap((local) => jsxTags(clean, local).map((tag) => ({ ...tag, f, text, view, local })));
      });
      layouts.push(...calls);
    }
    // A lab's direct call keeps its established row and location even when a wrapper is also rendered.
    // Only rendered tags count: an imported name appearing in a string, template or comment is not layout proof.
    const route24 = [...labLayouts.filter(renderedConsoleTag), ...layouts.filter((t) => t.view && renderedConsoleTag(t))][0];
    const r24 = [kit24,
      route24 ? { status: 'PASS', check: '24.layout', where: `${rel(lab, route24.f)}:${route24.line}`,
        msg: route24.view ? `renders the kit AgentRunLayout through the vendored kit ${route24.view}` : 'renders the kit AgentRunLayout' }
        : { status: 'FAIL', check: '24.layout', msg: 'no lab file renders <AgentRunLayout> imported from the kit: no resize, float, own window or Put back' },
      ...cssHits('24.css', CSS_24, 'lab CSS restyles the agent placement UI')];
    if (!r24.some((r) => r.check === '24.css')) r24.push({ status: 'PASS', check: '24.css', msg: 'no lab CSS on the placement UI' });
    // The kit's ConsumerViews imports ../story/useAutoStory.js (auto Story, A4): a lab that vendors agent-run without shared/story fails its build.
    const cv = path.join(kitDirs['agent-run'], 'ConsumerViews.jsx');
    if (fs.existsSync(cv) && /from\s+["']\.\.\/story\/useAutoStory(?:\.js)?["']/.test(fs.readFileSync(cv, 'utf8'))) {
      // Every web file story.sha256 pins must be there, byte for byte: an old hand-written story/ folder with only the new hook breaks the build too.
      const storyDir = path.join(path.dirname(kitDirs['agent-run']), 'story');
      let pinned = [];
      try { pinned = fs.readFileSync(path.join(meta, 'shared', 'story', 'story.sha256'), 'utf8').split('\n').map((l) => l.trim().split(/\s+/)).filter(([h, f]) => h && f && f.startsWith('web/src/story/')); } catch { /* no pin: nothing to compare */ }
      const off = [];
      for (const [hash, f] of pinned) {
        const file = path.join(storyDir, f.slice('web/src/story/'.length));
        if (!fs.existsSync(file)) off.push(`${rel(lab, file)} is missing`);
        else if (sha(file) !== hash) off.push(`${rel(lab, file)} differs from shared/story`);
      }
      if (!pinned.length && !fs.existsSync(path.join(storyDir, 'useAutoStory.js'))) off.push(`${rel(lab, path.join(storyDir, 'useAutoStory.js'))} is missing`);
      r24.push(!off.length ? { status: 'PASS', check: '24.story', msg: 'shared/story is vendored beside agent-run, every pinned file current', where: rel(lab, storyDir) }
        : { status: 'FAIL', check: '24.story', msg: `agent-run's ConsumerViews imports ../story/useAutoStory.js: vendor shared/story with agent-run, byte for byte (${off.slice(0, 4).join('; ')}${off.length > 4 ? `; ${off.length - 4} more` : ''})` });
    }
    criteria['24'] = { status: roll(r24), rows: r24 };

    const so = [...labLayouts, ...columns].find((t) => t.attrs.some((a) => a.name === 'onStartOver'));
    const throughLayout = layouts.filter((t) => t.view && renderedConsoleTag(t)).map((t) => {
      const a = t.attrs.find((attr) => attr.name === 'layoutProps');
      const key = a && objectKey(a.value, 'onStartOver');
      return key ? { t, line: a.line + lineOf(a.value, key.offset) - 1 } : null;
    }).find(Boolean);
    const spreadTag = [...labLayouts, ...columns].find((t) => t.spread);
    const r25 = [{ ...kit24, check: '25.kit' },
      so ? { status: 'PASS', check: '25.startover', msg: 'passes onStartOver', where: `${rel(lab, so.f)}:${so.attrs.find((a) => a.name === 'onStartOver').line}` }
        : throughLayout ? { status: 'PASS', check: '25.startover', msg: `passes onStartOver through ${throughLayout.t.view} layoutProps`, where: `${rel(lab, throughLayout.t.f)}:${throughLayout.line}` }
        : spreadTag ? { status: 'NOTE', check: '25.startover', msg: 'onStartOver is not visible: props are spread onto the kit tag (a wrapper); the browser checklist confirms Start over', where: `${rel(lab, spreadTag.f)}:${spreadTag.line}` }
        : { status: 'FAIL', check: '25.startover', msg: 'no <AgentRunLayout> or <AgentColumn> passes onStartOver: Start over shows as unavailable' },
      ...cssHits('25.css', CSS_25, 'lab CSS restyles the steps switch or Start over')];
    if (!r25.some((r) => r.check === '25.css')) r25.push({ status: 'PASS', check: '25.css', msg: 'no lab CSS on the steps switch or Start over' });
    criteria['25'] = { status: roll(r25), rows: r25 };

    const r26 = [];
    for (const k of ['agent-run', 'evidence', 'diagram-kit', 'diagram-kit/animation']) r26.push(kitVersionRow('26.kit', history, lab, kitDirs[k], k, MARK_26));
    const evs = tags('EvidenceColumn');
    if (!evs.length) r26.push({ status: 'FAIL', check: '26.column', msg: 'no lab file renders the kit <EvidenceColumn> (an evidence UI of its own)' });
    else r26.push({ status: 'PASS', check: '26.column', msg: `renders the kit EvidenceColumn (${evs.length}x)`, where: `${rel(lab, evs[0].f)}:${evs[0].line}` });
    for (const t of evs) {
      const where = (a) => `${rel(lab, t.f)}:${a ? a.line : t.line}`;
      const views = t.attrs.find((a) => a.name === 'views');
      if (views) {
        const list = literalList(views.value, t.text);
        if (!list) r26.push({ status: 'FAIL', check: '26.views', msg: `views=${String(views.value).slice(0, 60)} is not a literal list; drop it (the default is all five)`, where: where(views) });
        else if (list.join() !== FIVE.join()) r26.push({ status: 'FAIL', check: '26.views', msg: `views=[${list.join(', ')}] is not all five in order (${FIVE.join(', ')}); drop the prop`, where: where(views) });
        else r26.push({ status: 'PASS', check: '26.views', msg: 'views lists all five in order', where: where(views) });
      }
      for (const prop of ['defaultView', 'view']) {
        const a = t.attrs.find((x) => x.name === prop);
        if (!a) continue;
        const v = literalString(a.value);
        if (v == null) {
          if (prop === 'defaultView') r26.push({ status: 'FAIL', check: '26.default', msg: `defaultView=${String(a.value).slice(0, 60)} is not static; use "sequence" or drop it`, where: where(a) });
          continue; // a controlled view is the lab's state (Quick Config); fine
        }
        const ok = v === 'sequence' || DEFAULT_VIEW_ALLOW[name] === v || (prop === 'view' && v === '');
        r26.push({ status: ok ? 'PASS' : 'FAIL', check: '26.default', where: where(a),
          msg: ok ? `${prop}="${v}"${v !== 'sequence' ? ' (owner allowlist)' : ''}` : `${prop}="${v}": the default view is Sequence (only hitl-mfa-lab-LAB has the go for "flow")` });
      }
      const vc = t.attrs.find((a) => a.name === 'viewContent');
      if (vc && /\b(sequence|reel|topology|tokens)\s*:/.test(vc.value || '')) r26.push({ status: 'NOTE', check: '26.views', msg: 'viewContent replaces a shared view: criterion 26 moves the lab to the shared view when it is next changed', where: where(vc) });
      if (t.spread) r26.push({ status: 'NOTE', check: '26.views', msg: 'prop spread on EvidenceColumn: views/defaultView inside it are not visible to this check', where: where() });
    }
    for (const { f, text } of ownJs) {
      const i = text.indexOf('cal.ev.record');
      if (i >= 0) r26.push({ status: 'FAIL', check: '26.record', msg: 'lab code touches the Run record toggle key (it is off by default and only the visitor turns it on)', where: `${rel(lab, f)}:${lineOf(text, i)}` });
    }
    const pkgRel = fs.existsSync(path.join(lab, 'web', 'package.json')) ? 'web/package.json' : 'package.json';
    let pkg = null;
    try { pkg = JSON.parse(fs.readFileSync(path.join(lab, pkgRel), 'utf8')); } catch { /* none */ }
    const elk = pkg && ({ ...pkg.devDependencies, ...pkg.dependencies }).elkjs;
    r26.push(elk === '0.12.2' ? { status: 'PASS', check: '26.elkjs', msg: `${pkgRel} pins elkjs 0.12.2`, where: pkgRel }
      : { status: 'FAIL', check: '26.elkjs', msg: `${pkgRel} must pin "elkjs": "0.12.2" exactly (has ${elk ? JSON.stringify(elk) : 'none'})`, where: pkgRel });
    const noticeFiles = [lab, path.join(lab, 'web')].flatMap((d) => { try { return fs.readdirSync(d).filter((n) => /^(README|NOTICE|THIRD[-_]PARTY|LICENSE)/i.test(n)).map((n) => path.join(d, n)); } catch { return []; } });
    const notice = noticeFiles.find((f) => { const t = fs.readFileSync(f, 'utf8'); return /elkjs/i.test(t) && /EPL-2\.0|Eclipse Public License/i.test(t); });
    r26.push(notice ? { status: 'PASS', check: '26.notice', msg: 'elkjs EPL-2.0 notice', where: rel(lab, notice) }
      : { status: 'FAIL', check: '26.notice', msg: 'no README / NOTICE / THIRD_PARTY file names elkjs with the EPL-2.0 (agent-run README)' });
    criteria['26'] = { status: roll(r26), rows: r26 };
  }

  if (!kitDirs['top-menu']) criteria['27'] = { status: 'N/A', rows: [{ status: 'N/A', check: '27', msg: 'no TopMenu.jsx under web/src' }] };
  else {
    const r27 = [kitVersionRow('27.kit', history, lab, kitDirs['top-menu'], 'top-menu', MARK_27, TOP_MENU_FILES)];
    for (const { f, text } of ownJs) {
      const lines = text.split('\n');
      lines.forEach((l, i) => { const m = JS_27.exec(l); if (m) r27.push({ status: 'FAIL', check: '27.gesture', msg: `a page-scroll gesture of the lab's own (\`${m[0]}\`); the shared pageScroll.js is the one gesture`, where: `${rel(lab, f)}:${i + 1}` }); });
    }
    if (!r27.some((r) => r.check === '27.gesture')) r27.push({ status: 'PASS', check: '27.gesture', msg: 'no gesture of its own' });
    r27.push(...cssHits('27.cursor', CSS_27, 'lab CSS draws its own chord cursor'));
    if (!r27.some((r) => r.check === '27.cursor')) r27.push({ status: 'PASS', check: '27.cursor', msg: 'no chord cursor of its own' });
    criteria['27'] = { status: roll(r27), rows: r27 };
  }
  criteria['28'] = check28(lab, kitDirs['top-menu'], ownJs, ownCss, history, meta, kitDirs['agent-run']);
  if (!hasAgent) criteria['29'] = { status: 'N/A', rows: [{ status: 'N/A', check: '29.console', msg: 'no shared agent kit under web/src' }] };
  else {
    const renderedViews = [];
    for (const view of ['ConsoleViews', 'ConsumerViews']) {
      const vf = kitFile(view);
      const lf = kitFile('AgentRunLayout');
      if (!fs.existsSync(vf) || !fs.existsSync(lf) || !vendored.has(vf) || !vendored.has(lf)) continue;
      const kitText = blankComments(fs.readFileSync(vf, 'utf8'));
      if (!kitImports(vf, kitText, lf).some((local) => jsxTags(kitText, local).length)) continue;
      for (const { f, text } of ownJs) {
        const clean = blankComments(text);
        renderedViews.push(...kitImports(f, clean, vf).flatMap((local) => jsxTags(clean, local)
          .filter((tag) => renderedConsoleTag({ ...tag, text })).map((tag) => ({ ...tag, f, view }))));
      }
    }
    const calls = (view) => renderedViews.filter((t) => t.view === view);

    const consoleCalls = calls('ConsoleViews');
    const consumerCalls = calls('ConsumerViews');
    const r29 = consumerCalls.map((t) => ({ status: 'FAIL', check: '29.console', where: `${rel(lab, t.f)}:${t.line}`,
      msg: 'must not render the vendored kit ConsumerViews: a lab with an agent uses ConsoleViews, with Agent + Evidence under Show details' }));
    if (!consoleCalls.length) r29.push({ status: 'FAIL', check: '29.console',
      msg: 'does not render the vendored kit ConsoleViews (the required Console component); a direct AgentRunLayout cannot prove the Console-first composition' });
    else r29.push({ status: 'PASS', check: '29.console', where: `${rel(lab, consoleCalls[0].f)}:${consoleCalls[0].line}`,
      msg: 'renders the vendored kit ConsoleViews; static import proof only: browser landing order, first-screen geometry and full Console behavior still need browser acceptance' });
    criteria['29'] = { status: roll(r29), rows: r29 };
  }
  return { lab: name, dir: lab, criteria };
}

// Comments blanked (newlines kept, so lines still match): a tag named in a comment is not rendered. Strings are skipped, so
// "web/src/*" or "//cdn" is not a comment; a quote opens a string only where an expression can start (not "Don't" in JSX text).
export function blankComments(text) {
  const out = text.split('');
  const blank = (a, b) => { for (let k = a; k < b; k += 1) if (out[k] !== '\n') out[k] = ' '; };
  let i = 0;
  while (i < text.length) {
    const c = text[i];
    if (c === '/' && text[i + 1] === '/') { const e = text.indexOf('\n', i); const end = e < 0 ? text.length : e; blank(i, end); i = end; continue; }
    if (c === '/' && text[i + 1] === '*') { const e = text.indexOf('*/', i + 2); const end = e < 0 ? text.length : e + 2; blank(i, end); i = end; continue; }
    if (c === '`' || ((c === '"' || c === "'") && opensSourceString(text, i))) {
      i += 1;
      while (i < text.length && text[i] !== c) { if (text[i] === '\\') i += 1; if (c !== '`' && text[i] === '\n') break; i += 1; }
      i += 1;
      continue;
    }
    i += 1;
  }
  return out.join('');
}

// The JSX elements in an `extra` value, nested ones too: [{ tag, attrs }]. A `<` opens a tag only where an expression can
// start, so `n < max` is a comparison.
export function extraTags(value) {
  const names = new Set();
  for (const m of value.matchAll(/(^|[\s(,=:[!&|?{}>;])<([A-Za-z][\w.]*)/g)) names.add(m[2]);
  const out = [];
  for (const tag of names) for (const t of jsxTags(value, tag.replace('.', '\\.'))) out.push({ tag, attrs: t.attrs, at: value.indexOf(`<${tag}`) });
  return out;
}

// Criterion 28, one top menu (spec docs/specs/2026-12-06-top-menu-standard.md §9).
function check28(lab, dir, ownJs, ownCss, history, meta, agentDir) {
  if (!dir || !fs.existsSync(path.join(dir, 'ShellBar.jsx'))) {
    return { status: 'N/A', rows: [{ status: 'N/A', check: '28', msg: 'no ShellBar.jsx under web/src: the lab is held to 28 from the sweep PR that moves it to ShellBar' }] };
  }
  const rows = [kitVersionRow('28.kit', history, lab, dir, 'top-menu', MARK_28, TOP_MENU_FILES_28)];
  const code = ownJs.map(({ f, text }) => ({ f, text: blankComments(text) }));
  const tagsOf = (file) => code.flatMap(({ f, text }) => kitImports(f, text, path.join(dir, file))
    .flatMap((local) => jsxTags(text, local).map((t) => ({ ...t, f, text, local }))));
  const bars = tagsOf('ShellBar.jsx');
  // Kit-owned views draw their one ShellBar. Criterion 29 separately requires
  // ConsoleViews when the agent has the Console flow. Explicit externalHeader
  // suppresses that bar, so its surrounding lab supplies the bar instead;
  // explicit {false} preserves ordinary kit ownership. A spread remains an
  // inferential limitation and counts as owning the ordinary internal bar.
  const viewImports = ['ConsumerViews.jsx', 'ConsoleViews.jsx'];
  const views = agentDir ? code.flatMap(({ f, text }) => viewImports.flatMap((view) => kitImports(f, text, path.join(agentDir, view))
    .flatMap((local) => jsxTags(text, local).filter((t) => view !== 'ConsoleViews.jsx' || !t.attrs.some((a) => a.name === 'externalHeader' && a.value !== '{false}'))
      .map((t) => ({ ...t, f, text, local }))))) : [];
  const at = (t, a) => `${rel(lab, t.f)}:${a ? a.line : t.line}`;
  rows.push(bars.length ? { status: 'PASS', check: '28.bar', msg: 'draws the bar with the kit ShellBar', where: at(bars[0]) }
    : views.length ? { status: 'PASS', check: '28.bar', msg: 'draws the bar through the kit views (they render ShellBar)', where: at(views[0]) }
    : { status: 'FAIL', check: '28.bar', msg: 'no lab file renders <ShellBar> (or kit-owned ConsumerViews/ConsoleViews) imported from the kit' });
  // Either owned view already draws its bar; an extra lab bar would be a second.
  if (views.length && bars.length) for (const t of bars) rows.push({ status: 'FAIL', check: '28.bar', msg: 'a second bar: the kit-owned view already draws the ShellBar; pass its props as shellBar', where: at(t) });
  for (const t of tagsOf('TopMenu.jsx')) rows.push({ status: 'FAIL', check: '28.bar', msg: 'renders TopMenu directly: draw the bar with ShellBar (brand, nav, tools)', where: at(t) });
  for (const t of bars) {
    const emptyClose = new RegExp(`^\\s*<\\/${t.local}\\s*>`).test(t.text.slice(t.end + 1));
    if (!t.selfClosing && !emptyClose) rows.push({ status: 'FAIL', check: '28.extra', msg: 'ShellBar has children: pass the tabs as nav and controls through the catalogue props', where: at(t) });
    const kids = t.attrs.find((a) => a.name === 'children');
    if (kids) rows.push({ status: 'FAIL', check: '28.extra', msg: 'children on ShellBar: pass the tabs as nav', where: at(t, kids) });
    if (t.spread) rows.push({ status: 'NOTE', check: '28.extra', msg: 'props spread onto ShellBar: extra inside the spread is not visible to this check', where: at(t) });
    const extra = t.attrs.find((a) => a.name === 'extra');
    if (!extra) continue;
    const value = String(extra.value || '');
    const opened = extraTags(value);
    if (!opened.length) { rows.push({ status: 'NOTE', check: '28.extra', msg: `extra=${String(extra.value).slice(0, 50)} is not a literal element: confirm it is one of ${TOPMENU_EXTRA_ALLOW.join(', ')}`, where: at(t, extra) }); continue; }
    const bad = [];
    for (const { tag, attrs } of opened) {
      const cls = attrs.find((a) => a.name === 'className');
      if (BANNED_28.includes(tag)) bad.push(`<${tag}> is banned in the bar (use the catalogue prop)`);
      else if (tag === 'select') bad.push('a native <select> (Business is in the View menu)');
      else if (cls && /\bprimary\b/.test(cls.value || '')) bad.push(`<${tag}> with a primary class (no red control in the bar)`);
      else if (!TOPMENU_EXTRA_ALLOW.includes(tag)) bad.push(`<${tag}> is not an allowlisted extra (${TOPMENU_EXTRA_ALLOW.join(', ')})`);
    }
    const kinds = new Set(opened.map((o) => o.tag).filter((tg) => TOPMENU_EXTRA_ALLOW.includes(tg)));
    if (kinds.size > 1) bad.push(`one extra only (found ${[...kinds].join(', ')})`);
    rows.push(bad.length ? { status: 'FAIL', check: '28.extra', msg: [...new Set(bad)].join('; '), where: at(t, extra) }
      : { status: 'PASS', check: '28.extra', msg: 'extra is an allowlisted control', where: at(t, extra) });
  }
  if (!rows.some((r) => r.check === '28.extra')) rows.push({ status: 'PASS', check: '28.extra', msg: 'no extra control' });
  // A copy of a shared stylesheet (the shared sheet, VerifyMark.css), at any version in history, is not lab CSS: the shared
  // sheet carries the bar's base rules. Matched by file name against shared/, then by bytes.
  const sharedCss = new Map();
  for (const sf of walk(path.join(meta, 'shared')).filter((x) => x.endsWith('.css'))) {
    const k = path.basename(sf);
    sharedCss.set(k, [...(sharedCss.get(k) || []), path.relative(meta, sf)]);
  }
  const isSharedCopy = (f) => {
    const h = sha(f);
    return (sharedCss.get(path.basename(f)) || []).some((sr) => (history.fileVersions ? history.fileVersions(sr) : new Set()).has(h));
  };
  for (const { f, text } of ownCss) {
    if (isSharedCopy(f)) continue;
    for (const s of cssSelectors(text)) if (CSS_28.test(s.sel)) rows.push({ status: 'FAIL', check: '28.css', msg: `lab CSS on the bar: \`${s.sel.replace(/\s+/g, ' ').slice(0, 90)}\``, where: `${rel(lab, f)}:${s.line}` });
  }
  if (!rows.some((r) => r.check === '28.css')) rows.push({ status: 'PASS', check: '28.css', msg: 'no lab CSS on the bar' });
  for (const { f, text } of code) {
    text.split('\n').forEach((l, i) => { const m = JS_28_THEME.exec(l); if (m) rows.push({ status: 'FAIL', check: '28.theme', msg: `a second theme control (\`${m[0]}\`); the View menu is the one theme control`, where: `${rel(lab, f)}:${i + 1}` }); });
  }
  if (!rows.some((r) => r.check === '28.theme')) rows.push({ status: 'PASS', check: '28.theme', msg: 'the View menu is the only theme control' });
  return { status: roll(rows), rows };
}

export const parseListFile = (file) => (fs.existsSync(file)
  ? fs.readFileSync(file, 'utf8').split('\n').map((l) => l.replace(/#.*$/, '').trim()).filter(Boolean) : []);

const HISTORIES = new Map();
export function main(argv = process.argv.slice(2), log = console.log) {
  const has = (f) => argv.includes(f);
  const val = (f, d) => { const i = argv.indexOf(f); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };
  const meta = path.resolve(val('--meta', META_DEFAULT));
  const root = path.resolve(val('--root', path.join(meta, 'standalone')));
  const enforced = new Set(parseListFile(val('--enforced', ENFORCED_DEFAULT)));
  const named = argv.flatMap((a, i) => (a === '--lab' && argv[i + 1] ? [argv[i + 1]] : []));
  const dirs = named.length
    ? named.map((l) => (l.includes('/') ? path.resolve(l) : path.join(root, l)))
    : (fs.existsSync(root) ? fs.readdirSync(root).filter((n) => /-LAB$/.test(n)).sort().map((n) => path.join(root, n)) : []);
  if (!HISTORIES.has(meta)) HISTORIES.set(meta, makeHistory(meta));
  const history = HISTORIES.get(meta);
  const held = (r) => has('--enforce') || enforced.has(r.lab);
  const results = dirs.map((d) => checkLab(d, { meta, history }));
  let code = 0;
  const missing = [];
  for (const r of results) if (!r.skipped && held(r) && Object.values(r.criteria).some((c) => c.status === 'FAIL')) code = 1;
  // A held lab with no web/src is missing only where the run guarantees a checkout (meta CI); under --enforce alone it has no web UI.
  for (const r of results) if (r.skipped && enforced.has(r.lab) && has('--require-checkout')) { missing.push(r.lab); code = 1; }
  if (has('--require-checkout') && !named.length) {
    for (const l of enforced) if (!results.some((r) => r.lab === l && !r.skipped) && !missing.includes(l)) { missing.push(l); code = 1; }
  }
  if (has('--json')) { log(JSON.stringify({ meta, root, notes: [...history.notes], missing, results }, null, 1)); return code; }
  for (const r of results) {
    if (r.skipped) { if (named.length || held(r)) log(`skip  ${r.lab}: ${r.skipped}`); continue; }
    log(`== ${r.lab}  [${held(r) ? 'held' : 'advisory'}]  ${Object.entries(r.criteria).map(([c, v]) => `${c} ${v.status}`).join('  ')}`);
    for (const [c, v] of Object.entries(r.criteria)) {
      for (const row of v.rows) {
        if (row.status === 'PASS' && !has('--verbose')) continue;
        log(`   ${c} ${row.status.padEnd(4)} ${row.check.padEnd(13)} ${row.msg}${row.where ? `  (${row.where})` : ''}`);
      }
    }
  }
  for (const m of missing) log(`FAIL held lab not checked out: ${m} (git submodule update --init standalone/${m})`);
  for (const n of history.notes) log(`note  ${n}`);
  const checked = results.filter((r) => !r.skipped);
  const failing = checked.filter((r) => Object.values(r.criteria).some((c) => c.status === 'FAIL'));
  log(`agent standard 24-29: ${checked.length} lab(s) checked, ${failing.length} with a FAIL, ${failing.filter(held).length} of them held; exit ${code}`);
  return code;
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) process.exit(main());
