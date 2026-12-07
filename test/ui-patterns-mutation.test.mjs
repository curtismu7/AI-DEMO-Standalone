// Mutation tests for scripts/check-ui-patterns.mjs: take a clean fixture app, apply ONE deliberate break, and
// require the checker to flag exactly that rule (and nothing else drifts). Every rule id must have a mutation here.
// Fixtures: test/fixtures/ui-patterns/clean-static (vanilla HTML) and clean-react (Vite-style SPA, two views).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runCheck, RULE_IDS } from '../scripts/check-ui-patterns.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FIX = path.join(HERE, 'fixtures', 'ui-patterns');
const CANON = path.resolve(HERE, '..', 'shared', 'standalone-ui.css');
const CSS_DIR = { 'clean-static': 'public', 'clean-react': 'web/src' };

/** Copy a fixture to a temp dir (with the canonical stylesheet vendored in), apply edits, return its dir. */
function make(name, edits = {}, extra = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'uifix-'));
  const app = path.join(dir, name);
  fs.cpSync(path.join(FIX, name), app, { recursive: true });
  const vendored = path.join(app, CSS_DIR[name], 'standalone-ui.css');
  fs.copyFileSync(CANON, vendored);
  for (const [file, fn] of Object.entries(edits)) {
    const p = path.join(app, file);
    const before = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
    const after = typeof fn === 'function' ? fn(before) : fn;
    assert.notEqual(after, before, `mutation of ${file} changed nothing`);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, after);
  }
  for (const [file, text] of Object.entries(extra)) {
    const p = path.join(app, file);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, text);
  }
  return { dir, app };
}
const sub = (from, to) => (s) => {
  assert.ok(s.includes(from), `fixture does not contain ${JSON.stringify(from)}`);
  return s.replace(from, to);
};
const append = (text) => (s) => `${s}\n${text}\n`;

/** { drift: Set of rule ids that DRIFT on any page, warn: Set of WARN rule ids, pages } */
function check(app) {
  try {
    const res = runCheck({ appDirs: [app], allowlist: [], canonicalCss: CANON });
    const drift = new Set();
    const warn = new Set();
    for (const p of res.pages) for (const r of p.results) {
      if (r.status === 'DRIFT') drift.add(r.rule);
      if (r.status === 'WARN') warn.add(r.rule);
    }
    return { drift, warn, pages: res.pages };
  } finally {
    fs.rmSync(path.dirname(app), { recursive: true, force: true });
  }
}

test('the clean fixtures have no DRIFT at all', () => {
  for (const name of Object.keys(CSS_DIR)) {
    const { drift, pages } = check(make(name).app);
    assert.ok(pages.length >= 1, `${name}: pages found`);
    assert.deepEqual([...drift], [], `${name} should be clean`);
  }
  // the react fixture exposes two pages (home, other)
  assert.equal(check(make('clean-react').app).pages.length, 2);
});

const dropBanner = (src) => src.replace('import ModeBanner from "./components/ModeBanner";\n', '').replace('      <ModeBanner />\n', '');
const HTML = 'public/index.html';
const CSS = 'public/app.css';

// Y1 helper: the vendored autoScript.js that switches Y1 on, and a lab prompt list tagged with Mock outcomes.
const Y1_AUTO = { 'web/src/story/autoScript.js': 'export {};\n', 'web/src/prompts.js': 'export const prompts = [{ text: "Book it", outcome: "allowed" }];\n' };
// U1 helpers: the vendored ConsumerViews.jsx that switches U1 on, and the fixture's CSS without its own .shell-bar rules.
// The real shared bytes: a kit-folder file counts as vendored only when it equals some version of the shared file.
const CV = { 'web/src/agent-run/ConsumerViews.jsx': fs.readFileSync(path.resolve(HERE, '..', 'shared', 'agent-run', 'ConsumerViews.jsx'), 'utf8') };
const noShellCss = (c) => c.split('\n').filter((l) => !l.startsWith('.shell-bar')).join('\n');
const U1_KIT_SHEETS = Object.fromEntries([
  ['web/src/top-menu/top-menu.css', 'shared/top-menu/top-menu.css'],
  ['web/src/components/VerifyMark.css', 'shared/verify-mark/VerifyMark.css'],
].map(([to, from]) => [to, fs.readFileSync(path.resolve(HERE, '..', from), 'utf8')]));
const U1_KIT_IMPORTS = {
  'web/src/app.css': noShellCss,
  'web/src/main.jsx': sub('import "./app.css";', 'import "./app.css";\nimport "./top-menu/top-menu.css";\nimport "./components/VerifyMark.css";'),
};

// [rule, fixture, edits, extra files, expected status, label, other rules that may legitimately drift with it]
const CASES = [
  ['P1', 'clean-static', { [HTML]: sub('<header class="shell-bar"><span class="shell-bar__title">Fixture lab</span></header>', '<header><span>Fixture lab</span></header>') }, {}, 'DRIFT', 'header without .shell-bar'],
  ['P2', 'clean-static', { [HTML]: sub('<div class="banner" role="note" id="banner">Simulated: no real tenant is called.</div>\n<main class="page-frame">\n  <h1>Fixture</h1>', '<main class="page-frame">\n  <h1>Fixture</h1><div class="banner" role="note" id="banner">Simulated: no real tenant is called.</div>') }, {}, 'DRIFT', 'content before the banner'],
  ['P2', 'clean-static', { [HTML]: sub('Simulated: no real tenant is called.</div>', 'Live production tenant.</div>') }, {}, 'DRIFT', 'hardcoded live banner'],
  ['P3', 'clean-static', { [HTML]: sub('<main class="page-frame">', '<main>'), [CSS]: '.shell-bar { background: var(--box-dark); color: var(--on-box); border-bottom: 3px solid transparent; border-image: var(--accent-gradient) 1; }' }, {}, 'DRIFT', 'main without a frame'],
  ['P4', 'clean-static', { [HTML]: sub('<p>Body text.</p>', '<div class="card">c</div>'), [CSS]: append('.card { border: 1px solid var(--border); border-top: 3px solid #ff0000; }') }, {}, 'DRIFT', 'card top edge literal'],
  ['P6', 'clean-static', { [HTML]: sub('<p>Body text.</p>', '<div class="inspector"><div>tree</div></div>') }, {}, 'DRIFT', 'incomplete inspector'],
  ['P7', 'clean-static', { [HTML]: sub('<p>Body text.</p>', '<p><span class="chip chip--ok"></span></p>') }, {}, 'DRIFT', 'chip with no text'],
  ['P7', 'clean-static', { [HTML]: sub('<p>Body text.</p>', '<p><span class="chip chip--ok">ok</span></p>'), [CSS]: append('.chip--ok { background: #00ff00; color: #000; }') }, {}, 'DRIFT', 'chip colour literal'],
  ['P9', 'clean-static', { [HTML]: sub('<button type="button" class="primary">Run</button>', '<button type="button" class="primary">Run</button><button type="button" class="primary">Run too</button>') }, {}, 'DRIFT', 'two primary buttons'],
  ['P9', 'clean-static', { [HTML]: sub('<button type="button" class="primary">Run</button>', '<button type="button">Run</button>') }, {}, 'DRIFT', 'no primary button'],
  ['P10', 'clean-static', { [CSS]: append('button.primary { background: linear-gradient(90deg, #000, #111); }') }, {}, 'DRIFT', 'button gradient literal'],
  ['P10', 'clean-static', { [CSS]: append('button { background: var(--vertical-accent); }') }, {}, 'DRIFT', 'button reads a vertical token'],
  ['P11', 'clean-static', { [HTML]: sub('<p>Body text.</p>', '<div role="dialog" aria-label="Hand rolled">x</div>') }, {}, 'WARN', 'hand-rolled dialog'],
  ['H1', 'clean-static', { [HTML]: sub('<h1>Fixture</h1>', '<h1>Fixture</h1><h1>Again</h1>') }, {}, 'DRIFT', 'two h1'],
  ['H1', 'clean-static', { [HTML]: (s) => s.replace('<main class="page-frame">', '<div class="page-frame">').replace('</main>', '</div>') }, {}, 'DRIFT', 'no main landmark', ['P3']],
  ['H2', 'clean-static', { [HTML]: sub('<p>Body text.</p>', '<h3>Skipped</h3>') }, {}, 'WARN', 'h1 to h3'],
  ['H3', 'clean-static', { [HTML]: sub('<p>Body text.</p>', '<p style="color:#123456">x</p>') }, {}, 'DRIFT', 'inline colour'],
  ['H3', 'clean-static', { [HTML]: sub('<p>Body text.</p>', '<p style="font-size:14px">x</p>') }, {}, 'DRIFT', 'inline font-size'],
  ['T1', 'clean-static', { [CSS]: append('.x { color: #3b82f6; }') }, {}, 'WARN', 'colour literal in own CSS'],
  ['T1', 'clean-static', { [CSS]: append('.x { color: #8000ff; }') }, {}, 'DRIFT', 'purple hex'],
  ['T1', 'clean-static', { [CSS]: append('.x { background: hsl(280 70% 50%); }') }, {}, 'DRIFT', 'purple hsl'],
  // U1 one change, one file (kit round 6, criterion 29; handoff 2a rule 6): judged once the lab vendors ConsumerViews.jsx. A lab on the kit draws its bar
  // with ShellBar, so the fixture's own .shell-bar rules go first (noShellCss); each case then adds exactly one hit.
  ['U1', 'clean-react', U1_KIT_IMPORTS, { ...CV, ...U1_KIT_SHEETS }, 'PASS', 'byte-identical shared top-menu and VerifyMark sheets are not lab-owned overrides', ['P1', 'T5']],
  ['U1', 'clean-react', { ...U1_KIT_IMPORTS, 'web/src/main.jsx': (src) => sub('import "./components/VerifyMark.css";', 'import "./components/VerifyMark.css";\nimport "./top-menu/lab.css";')(U1_KIT_IMPORTS['web/src/main.jsx'](src)) }, { ...CV, ...U1_KIT_SHEETS, 'web/src/top-menu/lab.css': '.agentcol { padding: 0; }\n' }, 'DRIFT', 'an extra lab sheet inside the top-menu folder is judged', ['P1', 'T5']],
  ['U1', 'clean-react', U1_KIT_IMPORTS, { ...CV, ...U1_KIT_SHEETS, 'web/src/top-menu/top-menu.css': `${U1_KIT_SHEETS['web/src/top-menu/top-menu.css']}\n.turn { padding: 0; }\n` }, 'DRIFT', 'a changed byte inside the pinned top-menu sheet loses the exemption', ['P1', 'T5']],
  ['U1', 'clean-react', { 'web/src/app.css': noShellCss, 'web/src/main.jsx': sub('import "./app.css";', 'import "./app.css";\nimport "./top-menu/lab/VerifyMark.css";') }, { ...CV, 'web/src/top-menu/lab/VerifyMark.css': `${U1_KIT_SHEETS['web/src/components/VerifyMark.css']}\n.composer { padding: 0; }\n` }, 'DRIFT', 'a misplaced edited shared VerifyMark sheet does not exempt lab CSS', ['P1', 'T5']],
  ['U1', 'clean-react', { 'web/src/app.css': noShellCss, 'web/src/standalone-ui.css': append('.composer { padding: 0; }') }, CV, 'DRIFT', 'an edited standalone-ui sheet does not bypass U1', ['P1', 'T5', 'V1']],
  // A JSX <style> body is not discovered as CSS by this checker at all (HTML <style> is); changing that parser is outside this U1 fix.
  ['U1', 'clean-react', { 'web/src/app.css': (c) => `${noShellCss(c)}\n.shell-bar { padding: 0; }\n` }, CV, 'DRIFT', 'a lab shell-bar rule outside the vendored folders', ['P1', 'T5']],
  ['U1', 'clean-react', { 'web/src/app.css': (c) => `${noShellCss(c)}\n.top-menu { padding: 0; }\n` }, CV, 'DRIFT', 'a lab top-menu rule outside the vendored folders', ['P1', 'T5']],
  ['U1', 'clean-react', { 'web/src/app.css': (c) => `${noShellCss(c)}\n.ca .turn__said { padding: 0; }\n` }, CV, 'DRIFT', 'a lab rule on the consumer skin (.ca)', ['P1', 'T5']],
  ['U1', 'clean-react', { 'web/src/app.css': (c) => `${noShellCss(c)}\n.site-panel { width: 300px; }\n` }, CV, 'DRIFT', 'a lab rule on the site (.site-*)', ['P1', 'T5']],
  ['U1', 'clean-react', { 'web/src/app.css': noShellCss }, { ...CV, 'web/src/clean/SiteHome.jsx': 'export default function SiteHome() { return null; }\n' }, 'DRIFT', 'a lab copy of SiteHome.jsx outside the vendored folder', ['P1', 'T5']],
  ['U1', 'clean-react', { 'web/src/app.css': noShellCss, 'web/src/pages/Home.jsx': sub('<button type="button" className="primary">Run</button>', '<div data-view="clean"><button type="button" className="primary">Run</button></div>') }, CV, 'DRIFT', 'a lab data-view wrapper', ['P1', 'T5']],
  ['U1', 'clean-react', { 'web/src/app.css': append('.ca .turn__said { padding: 0; }') }, {}, 'PASS', 'not judged before the lab vendors ConsumerViews.jsx (kit round 6)'],
  ['U1', 'clean-react', { 'web/src/app.css': (c) => `${noShellCss(c)}\n.cards .sitemap .turnstile { padding: 0; }\n` }, CV, 'PASS', 'a name that only starts with the same letters is the lab own', ['P1']],
  // K1 token reach (kit round 6 A0, 2026-12-07): advisory, so a finding is a WARN with a count, never a DRIFT.
  ['K1', 'clean-static', { [CSS]: append('.x { font-size: 0.875rem; border-radius: 8px; }') }, {}, 'WARN', 'literal type size and radius in own CSS'],
  ['K1', 'clean-static', { [CSS]: append(':root { --my-r: 8px; }\n.x { border-radius: var(--my-r); }') }, {}, 'WARN', 'a lab custom property holding a literal counts as a literal'],
  ['K1', 'clean-static', { [CSS]: append('.x { fill: var(--my-ink, var(--text)); stroke: #123456; }') }, {}, 'WARN', 'a colour literal on stroke', [], true],
  ['K1', 'clean-react', { 'web/src/main.jsx': sub('import "./app.css";', 'import "./app.css";\nimport "./agent-run/agent-run.css";') }, { 'web/src/agent-run/agent-run.css': '.agentcol { padding: var(--s-0h) var(--zz-new-token); }\n' }, 'WARN', 'a vendored kit sheet reads a token the page\'s standalone-ui.css lacks: re-vendor the two together (A0 review item 14)'],
  ['K1', 'clean-react', { 'web/src/main.jsx': sub('import "./app.css";', 'import "./app.css";\nimport "./agent-run/agent-run.css";') }, { 'web/src/agent-run/agent-run.css': '.agentcol { padding: var(--s-0h) var(--zz-new-token, 4px); }\n' }, 'PASS', 'a vendored kit sheet whose tokens the sheet defines (or that carry a fallback) passes'],
  ['K1', 'clean-static', { [CSS]: append(':root { --my-r: var(--r-md); }\n.x { font-size: var(--fs-sm); border-radius: var(--my-r); color: var(--text); border: 1px solid var(--border); }') }, {}, 'PASS', 'sizes and colours through shared tokens (a lab alias of a token is fine)'],
  ['T4', 'clean-static', { [CSS]: append(':root { --surface: #ffffff; }') }, {}, 'DRIFT', 'a palette token given a literal colour'],
  ['T4', 'clean-static', { [CSS]: append(':root { --th-bg-page-dk: #0b1220; }') }, {}, 'DRIFT', 'a --th-bg-* dark value with a literal'],
  ['T4', 'clean-static', { [CSS]: append(':root { --card: light-dark(#ffffff, #0c2338); }') }, {}, 'DRIFT', 'a light-dark() literal on --card'],
  ['T4', 'clean-static', { [CSS]: append(':root { --panel-dk: #15181d; }') }, {}, 'DRIFT', 'a -dk surface name with a literal'],
  ['T4', 'clean-static', { [CSS]: append('body { background: #101010; }') }, {}, 'DRIFT', 'a literal background on body', [], true],
  ['T4', 'clean-static', { [CSS]: append('#root { background-color: rgb(10 10 10); }') }, {}, 'DRIFT', 'a literal background on #root'],
  ['T4', 'clean-static', { [CSS]: append(':root { --th-bg-page: var(--bg); --surface-note: var(--surface); }') }, {}, 'PASS', 'aliasing a palette token to a shared token is fine'],
  ['T4', 'clean-static', { [CSS]: append(':root { --card: color-mix(in srgb, var(--bg) 90%, var(--text)); }') }, {}, 'PASS', 'color-mix of two shared tokens is fine'],
  ['T4', 'clean-static', { [CSS]: append(':root { --surface: light-dark(var(--a), var(--b)); }') }, {}, 'PASS', 'light-dark of two shared tokens is fine'],
  ['T4', 'clean-static', { [CSS]: append(':root { --bg: var(--a, var(--b)); }') }, {}, 'PASS', 'a var() fallback that is itself a var() is fine'],
  ['T4', 'clean-static', { [CSS]: append(':root { --surface: light-dark(#ffffff, var(--x)); }') }, {}, 'DRIFT', 'light-dark with one literal beside a var()'],
  ['T4', 'clean-static', { [CSS]: append(':root { --card: color-mix(in srgb, #0c2338 90%, var(--bg)); }') }, {}, 'DRIFT', 'color-mix with a literal beside a var()'],
  ['T4', 'clean-static', { [CSS]: append(':root { --bg: var(--a, #fcfcfc); }') }, {}, 'DRIFT', 'a literal fallback inside var()'],
  ['T4', 'clean-static', { [CSS]: append(':root { --surface: white; }') }, {}, 'DRIFT', 'a named colour on a palette token'],
  ['T4', 'clean-static', { [CSS]: append(':root { --border-color: #ffffff; }') }, {}, 'DRIFT', 'a --border-* colour with a literal'],
  ['T4', 'clean-static', { [CSS]: append(':root { --card-shadow: 0 1px 2px rgba(0, 0, 0, 0.3); --text-shadow: 0 0 1px #000000; }') }, {}, 'PASS', 'a shadow token is not a palette'],
  ['T4', 'clean-static', { [CSS]: append(':root { --bg-image: linear-gradient(#ffffff, #eeeeee); --panel-gradient: linear-gradient(#ffffff, #eeeeee); }') }, {}, 'PASS', 'an image or gradient token is not a palette'],
  ['T4', 'clean-static', { [CSS]: append(':root { --border-width: 1px; --card-radius: 8px; }') }, {}, 'PASS', 'width and radius tokens are not a palette'],
  ['T4', 'clean-static', { [CSS]: append('@media (prefers-color-scheme: dark) { :root { --surface: #101010; } }') }, {}, 'DRIFT', 'a literal in a prefers-color-scheme: dark block'],
  ['T4', 'clean-static', { [CSS]: append(':root[data-theme="dark"] { --surface: #101010; }') }, {}, 'DRIFT', 'a literal in a [data-theme=dark] block'],
  ['T4', 'clean-static', { [CSS]: append(':root { background: #000000; }') }, {}, 'DRIFT', 'a literal background on :root'],
  ['T4', 'clean-static', { [CSS]: append('html body { background: #000000; }') }, {}, 'DRIFT', 'a literal background on html body'],
  ['T4', 'clean-static', { [CSS]: append('html[data-theme="dark"] body { background: #000000; }') }, {}, 'DRIFT', 'a literal background on html[data-theme=dark] body'],
  ['T4', 'clean-static', { [CSS]: append('html,body{background:#000000}') }, {}, 'DRIFT', 'a minified html,body list'],
  ['T4', 'clean-static', { [CSS]: append('body:not(.a, .b) { background: #000000; }') }, {}, 'DRIFT', 'a body:not(.a, .b) with a literal background'],
  ['T4', 'clean-static', { [CSS]: append('body { background: linear-gradient(#000000, #111111); }') }, {}, 'DRIFT', 'a gradient shorthand on body'],
  ['T4', 'clean-static', { [CSS]: append('body { background-image: linear-gradient(#000000, #111111); }') }, {}, 'DRIFT', 'a background-image gradient on body'],
  ['T4', 'clean-static', { [CSS]: append('body::before { background: #000000; }') }, {}, 'PASS', 'body::before is a pseudo-element, not the page'],
  ['T4', 'clean-static', { [CSS]: append('html::after { background: #000000; }') }, {}, 'PASS', 'html::after is a pseudo-element, not the page'],
  ['T4', 'clean-static', { [CSS]: append('body:hover { background: #000000; }') }, {}, 'PASS', 'body:hover is a state, not the page'],
  ['T4', 'clean-static', { [CSS]: append('body > main { background: #000000; }') }, {}, 'PASS', 'body > main is not the page background'],
  ['T4', 'clean-static', { [CSS]: append('#root > div { background: #000000; }') }, {}, 'PASS', '#root > div is not the page background'],
  ['T4', 'clean-static', { [CSS]: append('body { background: var(--bg); }') }, {}, 'PASS', 'body reads the shared token'],
  ['T4', 'clean-static', { [CSS]: append(':root { --brand-accent: #123456; }') }, {}, 'PASS', 'a non-palette custom property may hold a literal'],
  ['T4', 'clean-static', { [CSS]: append(':root { --pcard-box-dark: var(--box-dark, #16181f); }') }, {}, 'PASS', 'a --pcard-* box token is not a card surface (whole name segments)'],
  ['T4', 'clean-static', { [CSS]: (x) => `@import url("own/palette.css");\n${x}` }, { 'public/own/palette.css': ':root { --card: #ffffff; }\n' }, 'DRIFT', 'an own imported sheet is judged (the exemption is by directory, not by import)'],
  ['T4', 'clean-static', { [CSS]: (x) => `@import url("rail/palette.css");\n${x}` }, { 'public/rail/palette.css': ':root { --card: #ffffff; }\n' }, 'DRIFT', 'an own sheet in a rail/ directory is judged (no shared copy)'],
  ['T4', 'clean-static', { [CSS]: append(':root { --card-shadow-dark: 0 1px 2px rgba(0, 0, 0, 0.4); --text-shadow-lt: 0 0 1px #000000; }') }, {}, 'PASS', 'a shadow token with a theme suffix is not a palette'],
  ['T4', 'clean-static', { [CSS]: append(':root { --bg-image-dark: linear-gradient(#000000, #111111); --panel-gradient-dk: linear-gradient(#000000, #111111); }') }, {}, 'PASS', 'an image or gradient token with a theme suffix is not a palette'],
  ['T4', 'clean-static', { [CSS]: append(':is(html, body) { background: #000000; }') }, {}, 'DRIFT', ':is(html, body) with a literal background'],
  ['T4', 'clean-static', { [CSS]: append(':where(html) { background-image: linear-gradient(#000000, #111111); }') }, {}, 'DRIFT', ':where(html) with a gradient background-image'],
  ['T4', 'clean-static', { [CSS]: append('[data-theme="dark"] { background: #000000; }') }, {}, 'PASS', 'a bare [data-theme=dark] is not the page'],
  ['T4', 'clean-static', { [CSS]: append('.dark { background: #000000; }') }, {}, 'PASS', 'a bare class (.dark) is not the page'],
  ['T4', 'clean-static', { [CSS]: append(':root { --bg-gradient: linear-gradient(#000000, #222222); }\nbody { background: var(--bg-gradient); }') }, {}, 'DRIFT', 'a custom property read by the page background carries a literal gradient'],
  ['T4', 'clean-static', { [CSS]: append(':root { --bg-gradient: linear-gradient(#000000, #222222); }') }, {}, 'PASS', 'a gradient custom property that no page background reads is exempt'],
  ['T2', 'clean-static', { [CSS]: append('p { font-size: 8px; }') }, {}, 'DRIFT', 'font under 10px', ['T5']],
  ['S1', 'clean-static', { [CSS]: append('.note { border-left: 4px solid var(--status-warn); }') }, {}, 'DRIFT', 'a side stripe over 1px', ['P2']],
  ['T5', 'clean-static', { [CSS]: append('.x { font-size: 0.75rem; }') }, {}, 'DRIFT', 'font under the 13px floor', ['T2']],
  ['C2', 'clean-static', { [HTML]: sub('<p>Body text.</p>', '<span class="chip" data-tone="ok"></span>') }, {}, 'DRIFT', 'a tone chip with no text', ['A1', 'P7']],
  ['P10', 'clean-static', { [CSS]: append('button.selected { background: var(--accent); }') }, {}, 'DRIFT', 'a selected control filled with the accent', []],
  ['A1', 'clean-static', { [HTML]: sub('<p>Body text.</p>', '<input type="text">') }, {}, 'DRIFT', 'unlabelled input'],
  ['A1', 'clean-static', { [HTML]: sub('<p>Body text.</p>', '<button type="button"></button>') }, {}, 'DRIFT', 'empty button'],
  ['A2', 'clean-static', { [CSS]: append('button { outline: none; }') }, {}, 'DRIFT', 'outline none, no replacement'],
  ['A3', 'clean-static', { [HTML]: sub('<p>Body text.</p>', '<img src="x.png">') }, {}, 'DRIFT', 'img without alt'],
  ['J1', 'clean-react', { 'web/src/pages/Home.jsx': sub('<button type="button" className="primary">Run</button>', '<pre>{JSON.stringify({ a: 1 }, null, 2)}</pre><button type="button" className="primary">Run</button>') }, {}, 'DRIFT', 'react: hand-rolled <pre>{JSON.stringify}'],
  ['J1', 'clean-react', { 'web/src/app.css': append('.json-out { max-height: 20rem; overflow: auto; }') }, {}, 'DRIFT', 'react: a JSON pane capped with max-height and overflow'],
  ['J1', 'clean-static', { [CSS]: append('pre { max-height: 300px; }') }, {}, 'WARN', 'a pre capped with max-height (may be a log, not JSON)'],
  ['M1', 'clean-static', { [HTML]: sub('<div class="mode-toggle" role="group" aria-label="Mode"><button type="button" aria-pressed="true">Mock</button><button type="button" aria-pressed="false">Real</button></div>', '') }, {}, 'DRIFT', 'no Mock / Real toggle'],
  ['C1', 'clean-static', { [CSS]: append(':root { --on-accent: #cccccc; }') }, {}, 'DRIFT', 'text on the gradient loses contrast', ['P10']],
  ['V1', 'clean-static', { 'public/standalone-ui.css': append('.drifted { color: var(--text); }') }, {}, 'DRIFT', 'vendored css differs from shared'],
  ['T3', 'clean-static', { [HTML]: sub('<link rel="stylesheet" href="standalone-ui.css">\n', '') }, {}, 'DRIFT', 'no theme css loaded', ['V1']],
  // ---- React fixture: ordering, early-return states, loops
  ['P1', 'clean-react', { 'web/src/AppShell.jsx': sub('<header className="shell-bar">', '<header className="top">') }, {}, 'DRIFT', 'react: legacy header class', ['P3']],
  ['P2', 'clean-react', { 'web/src/AppShell.jsx': sub('      <ModeBanner />\n      <div id="main">{children}</div>', '      <div id="main">{children}</div>\n      <ModeBanner />') }, {}, 'DRIFT', 'react: banner mounted after the view (the {children} slot is the JSX one, not the parameter)'],
  ['P2', 'clean-react', { 'web/src/AppShell.jsx': (src) => `import ModeModal from "./mode-modal/ModeModal";\n${dropBanner(sub('<div id="main">{children}</div>', '<div id="main">{children}</div>\n      <ModeModal mode="mock" />')(src))}` }, {}, 'PASS', 'react: the pinned real-or-mock modal satisfies P2 wherever it is mounted'],
  ['P2', 'clean-react', { 'web/src/AppShell.jsx': (src) => dropBanner(sub('<div id="main">{children}</div>', '<div id="main">{children}</div>\n      <ModeModal mode="mock" />')(src)) }, {}, 'DRIFT', 'react: a ModeModal that is not imported from mode-modal/ModeModal does not satisfy P2'],
  ['P2', 'clean-react', { 'web/src/AppShell.jsx': (src) => `import Pinned from "./components/Pinned";\nfunction ModeModal() { return null; }\n${dropBanner(sub('<div id="main">{children}</div>', '<div id="main">{children}</div>\n      <ModeModal mode="mock" />')(src))}`, 'web/src/components/Pinned.jsx': 'import ModeModal from "../mode-modal/ModeModal";\nexport default ModeModal;\n' }, {}, 'DRIFT', 'react: a local stub does not pass because a file the page reaches imports the pinned component'],
  ['P2', 'clean-react', { 'web/src/AppShell.jsx': (src) => `import ModeModal from "./mode-modal/ModeModal";\n${sub('      <ModeBanner />\n      <div id="main">{children}</div>', '      <ModeBanner />\n      <div id="main">{children}</div>\n      <ModeModal mode="mock" />')(src)}` }, {}, 'WARN', 'react: the modal next to a surviving banner is flagged'],
  ['P9', 'clean-react', { 'web/src/pages/Home.jsx': sub('<button type="button" className="primary">Run</button>', '<button type="button" className="primary">Run</button><button type="button" className="primary">Again</button>') }, {}, 'DRIFT', 'react: two primary buttons'],
  ['P9', 'clean-react', { 'web/src/pages/Other.jsx': sub('<ul>{["x", "y"].map((n) => <li key={n}>{n}</li>)}</ul>', '<ul>{["x", "y"].map((n) => <li key={n}><button type="button" className="primary">{n}</button></li>)}</ul>') }, {}, 'DRIFT', 'react: primary button inside a .map() loop'],
  ['H1', 'clean-react', { 'web/src/pages/Home.jsx': sub('<h1>Home</h1>', '<h1>Home</h1><main>nested</main>') }, {}, 'DRIFT', 'react: a second main outside any early-return state'],
  ['H1', 'clean-react', { 'web/src/pages/Home.jsx': sub('<h1>Home</h1>', '<h1>Home</h1><h1>Again</h1>') }, {}, 'DRIFT', 'react: two h1'],
  ['M1', 'clean-react', { 'web/src/AppShell.jsx': (x) => x.replace('        <ModeToggle />\n', '').replace('import ModeToggle from "./components/ModeToggle";\n', '') }, {}, 'DRIFT', 'react: toggle removed from the shell'],
  ['P10', 'clean-react', { 'web/src/app.css': append('button { color: var(--brand-header-on); }') }, {}, 'DRIFT', 'react: button reads a brand token'],
  ['B1', 'clean-static', { [CSS]: append('.shell-brand__name { font-size: 1.4rem; }') }, {}, 'DRIFT', 'app CSS sets a font-size on .shell-brand*'],
  ['B1', 'clean-static', { [CSS]: append('.other { font-size: 1.4rem; }') }, {}, 'PASS', 'app CSS may set font-size on other selectors'],
  // Y1 auto Story (spec 2026-12-07-auto-story, A4 item 6): judged once the lab vendors story/autoScript.js; then no hand-written Story file or CSS.
  ['Y1', 'clean-react', {}, { ...Y1_AUTO, 'web/src/storyScript.js': 'export const steps = [];\n' }, 'DRIFT', 'a lab storyScript.js beside auto Story'],
  ['Y1', 'clean-react', {}, { ...Y1_AUTO, 'web/src/story-ui/storyWiring.js': 'export const host = {};\n' }, 'DRIFT', 'a lab storyWiring.js in any folder'],
  ['Y1', 'clean-react', {}, { ...Y1_AUTO, 'web/src/StoryRoot.jsx': 'export default function StoryRoot() { return null; }\n' }, 'DRIFT', 'a lab StoryRoot.jsx'],
  ['Y1', 'clean-react', { 'web/src/app.css': append('.story-bub { padding: 0; }') }, Y1_AUTO, 'DRIFT', 'a lab rule on the Story overlay'],
  ['Y1', 'clean-react', {}, { 'web/src/story/autoScript.js': 'export {};\n' }, 'WARN', 'auto Story with no prompt tagged with its Mock outcome'],
  ['Y1', 'clean-react', {}, Y1_AUTO, 'PASS', 'auto Story, tagged prompts and no lab Story code'],
  ['Y1', 'clean-react', {}, { 'web/src/storyScript.js': 'export const steps = [];\n' }, 'PASS', 'a hand-written Story is not judged before the lab vendors autoScript.js'],
  ['Y1', 'clean-react', {}, { ...Y1_AUTO, 'web/src/story/stories.js': 'export const stories = [];\n' }, 'DRIFT', 'a lab file inside the vendored story folder'],
  ['Y1', 'clean-react', {}, { ...Y1_AUTO, 'server/src/story/storySchema.js': 'export const schema = {};\n' }, 'DRIFT', 'a lab file inside the server story folder'],
  ['Y1', 'clean-react', {}, { ...Y1_AUTO, 'server/src/storyRoute.js': 'export const route = (req, res) => res.json(steps);\n' }, 'DRIFT', 'a story route that serves hand-written steps'],
  ['Y1', 'clean-react', {}, { ...Y1_AUTO, 'server/src/story.ts': 'app.get("/api/story", (req, res) => res.json(captions));\n' }, 'DRIFT', 'a server file of any name that serves /api/story with words of its own'],
  ['Y1', 'clean-react', {}, { ...Y1_AUTO, 'server/src/routes/story.js': 'router.get(`/api/story`, (req, res) => res.json(steps));\n' }, 'DRIFT', 'a routes/story.js that serves /api/story by hand'],
  ['Y1', 'clean-react', {}, { ...Y1_AUTO, 'server/src/index.js': 'import { toApi, buildAutoStory } from "./story/autoScript.js";\napp.get("/api/story", (req, res) => res.json(toApi(buildAutoStory({}))));\n' }, 'PASS', 'the server registers /api/story with toApi'],
  ['Y1', 'clean-react', {}, { ...Y1_AUTO, 'server/src/storyRoute.js': 'import { toApi, buildAutoStory } from "./story/autoScript.js";\nexport const storyResponse = () => ({ status: 200, body: toApi(buildAutoStory({})) });\n', 'server/src/app.js': 'import { storyResponse } from "./storyRoute.js";\napp.get("/api/story", (req, res) => { const r = storyResponse(); res.status(r.status).json(r.body); });\n' }, 'PASS', 'a split route: app.js registers /api/story, the module it imports calls toApi'],
  ['Y1', 'clean-react', {}, { ...Y1_AUTO, 'server/src/storyRoute.js': 'import { toApi, buildAutoStory } from "./story/autoScript.js";\nexport const storyResponse = () => toApi(buildAutoStory({}));\n', 'server/src/app.js': 'import captions from "./captions.json";\napp.get("/api/story", (req, res) => res.json(captions));\n' }, 'DRIFT', 'a hand-written /api/story beside an unused storyRoute.js that calls toApi'],
  ['Y1', 'clean-react', {}, { ...Y1_AUTO, 'server/src/app.test.js': 'test("story", async () => { await fetch("/api/story"); });\n', 'server/src/app.spec.ts': 'it("story", () => request("/api/story"));\n' }, 'PASS', 'a server test or spec that fetches /api/story is not a route'],
  ['Y1', 'clean-react', {}, { ...Y1_AUTO, 'web/src/pages/story/storyScript.js': 'export const steps = [];\n' }, 'DRIFT', 'a hand-written storyScript.js in a story/ folder that is not the vendored one'],
  ['Y1', 'clean-react', {}, { ...Y1_AUTO, 'web/public/story/intro.json': '{}\n', 'web/src/assets/story/cover.svg': '<svg/>\n' }, 'PASS', 'a story assets folder outside web/src/story and server/src/story is not judged'],
  ['Y1', 'clean-react', {}, { ...Y1_AUTO, 'server/src/storyRoute.js': 'import { toApi, buildAutoStory } from "./story/autoScript.js";\nexport const route = (req, res) => res.json(toApi(buildAutoStory({})));\n', 'web/src/story/captions.md': '# Step: answer-1\n## Text\nx\n', 'web/src/story/story.css': '.story-bar { color: red; }\n' }, 'PASS', 'a story route that serves toApi, overrides and the vendored sheet'],
];

for (const [rule, fixture, edits, extra, status, label, also = [], ignoreOther = false] of CASES) {
  test(`${rule} ${status}: ${label}`, () => {
    const { drift, warn } = check(make(fixture, edits, extra).app);
    const got = status === 'DRIFT' ? drift : warn;
    if (status === 'PASS') {
      assert.ok(!drift.has(rule) && !warn.has(rule), `${rule} should be ${status}; DRIFT=[${[...drift]}] WARN=[${[...warn]}]`);
      assert.deepEqual([...drift].filter((r) => r !== rule && !also.includes(r)).sort(), [], `only ${rule}${also.length ? ` (and ${also})` : ''} may drift`);
    } else {
      assert.ok(got.has(rule), `${rule} should be ${status}; DRIFT=[${[...drift]}] WARN=[${[...warn]}]`);
      if (status === 'DRIFT') assert.deepEqual([...drift].filter((r) => r !== rule && !also.includes(r)).sort(), [], `only ${rule}${also.length ? ` (and ${also})` : ''} may drift`);
      else if (!ignoreOther) assert.ok(drift.size === 0, `${rule} ${status}: unexpected DRIFT [${[...drift]}]`);
    }
  });
}

test('J1 is advisory for enforcement: an enforced page whose only drift is J1 does not fail', () => {
  const { app } = make('clean-react', { 'web/src/app.css': append('.json-out { max-height: 20rem; overflow: auto; }') });
  try {
    const first = runCheck({ appDirs: [app], allowlist: [], canonicalCss: CANON });
    const keys = first.pages.map((pg) => pg.key);
    assert.ok(first.pages.some((pg) => pg.results.some((r) => r.rule === 'J1' && r.status === 'DRIFT')), 'the mutation must produce J1 DRIFT');
    const enforced = runCheck({ appDirs: [app], allowlist: keys, canonicalCss: CANON });
    assert.equal(enforced.summary.failing, 0, 'J1 alone must not fail an enforced page');
    assert.ok(enforced.pages.every((pg) => pg.enforced && pg.clean));
  } finally {
    fs.rmSync(path.dirname(app), { recursive: true, force: true });
  }
});

test('T4 is advisory for enforcement: an enforced page whose only drift is T4 does not fail', () => {
  const { app } = make('clean-static', { [CSS]: append(':root { --surface: #ffffff; }') });
  try {
    const first = runCheck({ appDirs: [app], allowlist: [], canonicalCss: CANON });
    const keys = first.pages.map((pg) => pg.key);
    assert.ok(first.pages.some((pg) => pg.results.some((r) => r.rule === 'T4' && r.status === 'DRIFT')), 'the mutation must produce T4 DRIFT');
    const enforced = runCheck({ appDirs: [app], allowlist: keys, canonicalCss: CANON });
    assert.equal(enforced.summary.failing, 0, 'T4 alone must not fail an enforced page');
    assert.ok(enforced.pages.every((pg) => pg.enforced && pg.clean));
  } finally {
    fs.rmSync(path.dirname(app), { recursive: true, force: true });
  }
});

/** Run the clean-static fixture with edits and extra files, with the shared/ directory the exemption compares against set to `sharedDir`. */
function t4With(sharedDir, edits, extra) {
  const before = process.env.UI_PATTERNS_SHARED_DIR;
  if (sharedDir === undefined) delete process.env.UI_PATTERNS_SHARED_DIR;
  else process.env.UI_PATTERNS_SHARED_DIR = sharedDir;
  try {
    return check(make('clean-static', edits, extra).app).drift;
  } finally {
    if (before === undefined) delete process.env.UI_PATTERNS_SHARED_DIR;
    else process.env.UI_PATTERNS_SHARED_DIR = before;
  }
}
const importFrom = (file) => (x) => `@import url("${file}");\n${x}`;

test('T4 exempts a sheet only when it is a byte-for-byte copy of a stylesheet under shared/', () => {
  const sharedDir = fs.mkdtempSync(path.join(os.tmpdir(), 'uishared-'));
  fs.mkdirSync(path.join(sharedDir, 'rail'));
  const X = ':root { --card: #ffffff; }\n';
  fs.writeFileSync(path.join(sharedDir, 'rail', 'palette.css'), X);
  try {
    const edits = { [CSS]: importFrom('rail/palette.css') };
    assert.deepEqual([...t4With(sharedDir, edits, { 'public/rail/palette.css': X })], [], 'an identical copy is exempt');
    assert.ok(t4With(sharedDir, edits, { 'public/rail/palette.css': `${X}/* edited */\n` }).has('T4'), 'one changed byte is judged');
    assert.ok(t4With(sharedDir, edits, { 'public/other/palette.css': X, 'public/rail/palette.css': ':root { --surface: #fefefe; }\n' }).has('T4'), 'the same name with other content is judged');
    assert.ok(t4With(path.join(sharedDir, 'missing'), edits, { 'public/rail/palette.css': X }).has('T4'), 'no shared copy found: no exemption');
  } finally {
    fs.rmSync(sharedDir, { recursive: true, force: true });
  }
});

test('T4 on the real shared/privilege-check/privilege-check.css: identical copy exempt, one appended literal judged', () => {
  const real = fs.readFileSync(path.resolve(HERE, '..', 'shared', 'privilege-check', 'privilege-check.css'), 'utf8');
  const edits = { [CSS]: importFrom('privilege-check/privilege-check.css') };
  assert.deepEqual([...t4With(undefined, edits, { 'public/privilege-check/privilege-check.css': real })], []);
  assert.ok(t4With(undefined, edits, { 'public/privilege-check/privilege-check.css': `${real}\n:root { --card: #ffffff; }\n` }).has('T4'), 'a changed copy loses the exemption');
});

test('T4 judges an inline <style> on a page under a directory named rail/ (path segments are not an exemption)', () => {
  const page = fs.readFileSync(path.join(FIX, 'clean-static', 'public', 'index.html'), 'utf8')
    .replace('href="standalone-ui.css"', 'href="../standalone-ui.css"')
    .replace('href="app.css"', 'href="../app.css"')
    .replace('</head>', '<style>:root { --card: #ffffff; }</style>\n</head>');
  const drift = t4With(undefined, {}, { 'public/rail/index.html': page });
  assert.ok(drift.has('T4'), `an inline style under rail/ must be judged; DRIFT=[${[...drift]}]`);
});

// U1 decides "vendored" per sheet by its bytes, not by the folder it sits in (F1), and accepts any version a shared sheet ever had (F2).
const AGENT_RUN_SHARED = fs.readFileSync(path.resolve(HERE, '..', 'shared', 'agent-run', 'agent-run.css'), 'utf8');
const importCss = (...files) => sub('import "./app.css";', `import "./app.css";\n${files.map((f) => `import "./${f}";`).join('\n')}`);
/** U1 results for a clean-react lab on the consumer kit with `extra` files and `imports` (paths under web/src). */
function u1With(extra, imports, sharedDir, withPages = false) {
  const prev = process.env.UI_PATTERNS_SHARED_DIR;
  if (sharedDir) process.env.UI_PATTERNS_SHARED_DIR = sharedDir;
  try {
    const { drift, pages } = check(make('clean-react', { 'web/src/app.css': noShellCss, 'web/src/main.jsx': importCss(...imports) }, { ...CV, ...extra }).app);
    return { drift, u1: pages.map((p) => p.results.find((r) => r.rule === 'U1')), pages: withPages ? pages : undefined };
  } finally {
    if (prev === undefined) delete process.env.UI_PATTERNS_SHARED_DIR;
    else process.env.UI_PATTERNS_SHARED_DIR = prev;
  }
}
/** A throwaway shared/ git repo whose `file` (default top-menu/top-menu.css) had `old` and then `cur`, plus the current shared files U1 reads. */
function sharedRepoWithHistory(old, cur, file = path.join('top-menu', 'top-menu.css')) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'uishared-git-'));
  const git = (...a) => execFileSync('git', ['-C', dir, '-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'commit.gpgsign=false', ...a], { stdio: 'ignore' });
  fs.mkdirSync(path.join(dir, 'top-menu'));
  fs.mkdirSync(path.join(dir, 'agent-run'));
  fs.copyFileSync(CANON, path.join(dir, 'standalone-ui.css'));
  fs.writeFileSync(path.join(dir, 'agent-run', 'agent-run.css'), AGENT_RUN_SHARED);
  fs.writeFileSync(path.join(dir, 'agent-run', 'ConsumerViews.jsx'), CV['web/src/agent-run/ConsumerViews.jsx']);
  git('init', '-q');
  fs.writeFileSync(path.join(dir, file), old);
  git('add', '.');
  git('commit', '-q', '-m', 'old');
  fs.writeFileSync(path.join(dir, file), cur);
  git('add', '.');
  git('commit', '-q', '-m', 'current');
  return dir;
}

test('U1 judges lab CSS in web/src/agent-run/lab.css (a kit-named folder is not an exemption)', () => {
  const { u1 } = u1With({ 'web/src/agent-run/lab.css': '.turn { padding: 0; }\n' }, ['agent-run/lab.css']);
  assert.ok(u1.length && u1.every((r) => r.status === 'DRIFT'), u1.map((r) => `${r.status} ${r.detail}`).join(' | '));
  assert.ok(u1.every((r) => r.locs.some((l) => l.file.endsWith('agent-run/lab.css'))));
});

test('U1 judges lab CSS in web/src/pages/agent-run/x.css (a nested kit-named folder is not an exemption)', () => {
  const { u1 } = u1With({ 'web/src/pages/agent-run/x.css': '.composer { padding: 0; }\n' }, ['pages/agent-run/x.css']);
  assert.ok(u1.length && u1.every((r) => r.status === 'DRIFT'), u1.map((r) => `${r.status} ${r.detail}`).join(' | '));
  assert.ok(u1.every((r) => r.locs.some((l) => l.file.endsWith('pages/agent-run/x.css'))));
});

test('U1 exempts a byte-identical vendored sheet (shared/agent-run/agent-run.css copied into web/src/agent-run)', () => {
  const { u1, drift } = u1With({ 'web/src/agent-run/agent-run.css': AGENT_RUN_SHARED }, ['agent-run/agent-run.css']);
  assert.ok(u1.length && u1.every((r) => r.status === 'PASS'), u1.map((r) => `${r.status} ${r.detail}`).join(' | '));
  assert.ok(!drift.has('P10'), 'the identical kit sheet stays out of the other rules too');
});

test('U1 exempts an older version of shared top-menu.css (any version in the shared history counts)', () => {
  const cur = fs.readFileSync(path.resolve(HERE, '..', 'shared', 'top-menu', 'top-menu.css'), 'utf8');
  const old = `${cur}\n.top-menu__older { padding: 1px; }\n`;
  const sharedDir = sharedRepoWithHistory(old, cur);
  try {
    const { u1 } = u1With({ 'web/src/top-menu/top-menu.css': old }, ['top-menu/top-menu.css'], sharedDir);
    assert.ok(u1.length && u1.every((r) => r.status === 'PASS'), u1.map((r) => `${r.status} ${r.detail}`).join(' | '));
    const never = u1With({ 'web/src/top-menu/top-menu.css': `${cur}\n.top-menu__never { padding: 1px; }\n` }, ['top-menu/top-menu.css'], sharedDir).u1;
    assert.ok(never.every((r) => r.status === 'DRIFT'), 'bytes no version ever had are still judged');
  } finally {
    fs.rmSync(sharedDir, { recursive: true, force: true });
  }
});

test('U1 flags an edited vendored copy with the re-copy message, not "delete this rule"', () => {
  const { u1 } = u1With({ 'web/src/agent-run/agent-run.css': `${AGENT_RUN_SHARED}\n.turn { padding: 0; }\n` }, ['agent-run/agent-run.css']);
  assert.ok(u1.length && u1.every((r) => r.status === 'DRIFT'), u1.map((r) => `${r.status} ${r.detail}`).join(' | '));
  const kitLocs = u1.flatMap((r) => r.locs).filter((l) => l.file.endsWith('agent-run/agent-run.css'));
  assert.ok(kitLocs.length > 0);
  for (const l of kitLocs) {
    assert.match(l.msg, /edited vendored copy: re-copy the kit from shared\//);
    assert.doesNotMatch(l.msg, /delete this rule/);
  }
});

// Code files in kit-named folders are judged like CSS there: vendored only when their bytes equal some version of the same-named shared/ file.
const sharedJsx = (f) => fs.readFileSync(path.resolve(HERE, '..', 'shared', 'agent-run', f), 'utf8');
const locsIn = (results, suffix) => results.flatMap((r) => (r && r.locs) || []).filter((l) => l.file.endsWith(suffix));

test('U1 judges a lab LabX.jsx with a <style> sheet in web/src/agent-run (a kit-named folder is not an exemption for code)', () => {
  const { u1 } = u1With({ 'web/src/agent-run/LabX.jsx': 'export default function LabX() { return (<div><style>{`.turn { padding: 0; }`}</style><p>x</p></div>); }\n' }, ['agent-run/LabX.jsx']);
  assert.ok(u1.some((r) => r.status === 'DRIFT'), u1.map((r) => `${r.status} ${r.detail}`).join(' | '));
  assert.ok(locsIn(u1, 'agent-run/LabX.jsx').length > 0, 'the finding points at the lab file');
});

test('a lab JSX file in web/src/agent-run with className="turn" and an inline style is judged (H3), not skipped as vendored', () => {
  const { pages } = u1With({ 'web/src/agent-run/LabX.jsx': 'export default function LabX() { return (<div className="turn" style={{ padding: 4, color: "#123456" }}>x</div>); }\n' }, ['agent-run/LabX.jsx'], undefined, true);
  const h3 = pages.map((p) => p.results.find((r) => r.rule === 'H3'));
  assert.ok(h3.some((r) => r.status === 'DRIFT'), h3.map((r) => `${r.status} ${r.detail}`).join(' | '));
  assert.ok(locsIn(h3, 'agent-run/LabX.jsx').length > 0);
});

test('U1 exempts a byte-identical vendored shared JSX file (shared/agent-run/ConsumerViews.jsx, which itself writes data-view and SiteHome)', () => {
  const { u1 } = u1With({}, ['agent-run/ConsumerViews.jsx']);
  assert.ok(u1.length && u1.every((r) => r.status === 'PASS'), u1.map((r) => `${r.status} ${r.detail}`).join(' | '));
});

test('U1 exempts an older version of a shared JSX file (any version in the shared history counts)', () => {
  const cur = sharedJsx('ConsumerViews.jsx');
  const old = `${cur}\nexport const olderKitHelper = () => <div data-view="older" />;\n`;
  const sharedDir = sharedRepoWithHistory(old, cur, path.join('agent-run', 'ConsumerViews.jsx'));
  try {
    const { u1 } = u1With({ 'web/src/agent-run/ConsumerViews.jsx': old }, ['agent-run/ConsumerViews.jsx'], sharedDir);
    assert.ok(u1.length && u1.every((r) => r.status === 'PASS'), u1.map((r) => `${r.status} ${r.detail}`).join(' | '));
    const never = u1With({ 'web/src/agent-run/ConsumerViews.jsx': `${cur}\nexport const neverKit = () => <div data-view="never" />;\n` }, ['agent-run/ConsumerViews.jsx'], sharedDir).u1;
    assert.ok(never.length && never.every((r) => r.status === 'DRIFT'), 'bytes no version ever had are judged');
  } finally {
    fs.rmSync(sharedDir, { recursive: true, force: true });
  }
});

test('U1 flags an edited vendored JSX file with the re-copy message, not "delete this rule"', () => {
  const edited = `${sharedJsx('AgentColumn.jsx')}\nexport function LabTweak() { return <style>{\`.turn { padding: 0; }\`}</style>; }\n`;
  const { u1 } = u1With({ 'web/src/agent-run/AgentColumn.jsx': edited }, ['agent-run/AgentColumn.jsx']);
  assert.ok(u1.length && u1.every((r) => r.status === 'DRIFT'), u1.map((r) => `${r.status} ${r.detail}`).join(' | '));
  const kitLocs = locsIn(u1, 'agent-run/AgentColumn.jsx');
  assert.ok(kitLocs.length > 0);
  for (const l of kitLocs) {
    assert.match(l.msg, /edited vendored copy: re-copy the kit from shared\//);
    assert.doesNotMatch(l.msg, /delete this rule/);
  }
  // An edited consumer kit file inside agent-run/ is a copy finding too, with the same message (u1Copies looks inside agent-run/).
  const cv = u1With({ 'web/src/agent-run/ConsumerViews.jsx': `${sharedJsx('ConsumerViews.jsx')}\n// lab edit\n` }, []).u1;
  const cvLocs = locsIn(cv, 'agent-run/ConsumerViews.jsx');
  assert.ok(cvLocs.length > 0 && cvLocs.every((l) => /edited vendored copy: re-copy the kit from shared\//.test(l.msg)), cvLocs.map((l) => l.msg).join(' | '));
});

test('every rule id has at least one mutation test', () => {
  const covered = new Set(CASES.map((c) => c[0]));
  const missing = RULE_IDS.filter((r) => !covered.has(r));
  assert.deepEqual(missing, [], `rules without a mutation test: ${missing}`);
});
