// Wave 1 hard gate 2 (docs/specs/2026-11-29-final-ui-standard.md, section 6a item 2): pass and fail fixtures for the
// checker rules the final UI standard adds or extends in scripts/check-ui-patterns.mjs:
//   S1  no border-left / border-right (or its logical twin) wider than 1px, in lab CSS AND in vendored shared sheets
//       (S1 ignores isVendoredPath, so a folder named agent-run is judged too). Advisory. (guide 1 criterion 5, 3.3)
//   T5  no font-size under 0.8125rem (13px) in lab or shared CSS, and no px font-size in a shared component
//       (a vendored folder). Advisory; the enforced T2 (10px floor) stays. (guide 1 criterion 10)
//   C2  every .chip[data-tone] has visible text: empty, icon-only or glyph-only chips drift. Advisory; P7 unchanged.
//       (guide 1 criterion 4)
//   P10 (extended) a pressed or selected button must not have an accent background (--accent, --accent-deep,
//       --accent-gradient, a literal #d20e0f, or a color-mix() of --accent); the neutral pattern with --accent-line
//       passes. (guide 3.1)
// It also pins that S1, T5 and C2 are advisory (an enforced page whose only drift is one of them still passes) and
// that T2, P7 and P9 are unchanged (same wording, still enforced).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runCheck, RULES, RULE_IDS } from '../scripts/check-ui-patterns.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FIX = path.join(HERE, 'fixtures', 'ui-patterns');
const CANON = path.resolve(HERE, '..', 'shared', 'standalone-ui.css');
const CSS_DIR = { 'clean-static': 'public', 'clean-react': 'web/src' };
const HTML = 'public/index.html';
const CSS = 'public/app.css';
const HOME = 'web/src/pages/Home.jsx';
const MAIN = 'web/src/main.jsx';

function make(name, edits = {}, extra = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'uifinal-'));
  const app = path.join(dir, name);
  fs.cpSync(path.join(FIX, name), app, { recursive: true });
  fs.copyFileSync(CANON, path.join(app, CSS_DIR[name], 'standalone-ui.css'));
  for (const [file, text] of Object.entries(extra)) {
    const p = path.join(app, file);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, text);
  }
  for (const [file, fn] of Object.entries(edits)) {
    const p = path.join(app, file);
    const before = fs.readFileSync(p, 'utf8');
    const after = fn(before);
    assert.notEqual(after, before, `edit of ${file} changed nothing`);
    fs.writeFileSync(p, after);
  }
  return app;
}
const sub = (from, to) => (s) => {
  assert.ok(s.includes(from), `fixture does not contain ${JSON.stringify(from)}`);
  return s.replace(from, to);
};
const append = (text) => (s) => `${s}\n${text}\n`;
/** Import a stylesheet from the react fixture's entry. */
const importCss = (rel) => sub('import "./app.css";', `import "./app.css";\nimport "./${rel}";`);
const chipHtml = (chip) => ({ [HTML]: sub('<p>Body text.</p>', `<p>Body text. ${chip}</p>`) });

/** Status of `rule` on every page of the app (undefined when the checker has no such rule yet). */
function statuses(app, rule, opts = {}) {
  try {
    const res = runCheck({ appDirs: [app], allowlist: [], canonicalCss: CANON, ...opts });
    return res.pages.map((p) => p.results.find((r) => r.rule === rule)?.status);
  } finally {
    fs.rmSync(path.dirname(app), { recursive: true, force: true });
  }
}
/** The worst status of `rule` across pages: DRIFT > WARN > anything else (PASS / INFO) > undefined. */
function worst(list) {
  if (list.includes('DRIFT')) return 'DRIFT';
  if (list.includes('WARN')) return 'WARN';
  if (list.some((s) => s !== undefined)) return 'PASS';
  return undefined;
}

// [rule, expected (DRIFT | PASS), label, fixture, edits, extra files]
const CASES = [
  // ---- S1: side stripes
  ['S1', 'DRIFT', 'border-left 4px in lab CSS', 'clean-static', { [CSS]: append('.note { border-left: 4px solid var(--accent); }') }],
  ['S1', 'DRIFT', 'border-right 3px in lab CSS', 'clean-static', { [CSS]: append('.note { border-right: 3px solid var(--border); }') }],
  ['S1', 'DRIFT', 'border-left-width 2px', 'clean-static', { [CSS]: append('.note { border-left-width: 2px; border-left-style: solid; }') }],
  ['S1', 'DRIFT', 'border-inline-start 4px (the logical twin)', 'clean-static', { [CSS]: append('.note { border-inline-start: 4px solid var(--focus); }') }],
  ['S1', 'DRIFT', 'border-width with a 4px left side', 'clean-static', { [CSS]: append('.note { border-style: solid; border-width: 1px 1px 1px 4px; }') }],
  ['S1', 'DRIFT', 'a width read through a custom property (var(--stripe) = 10px)', 'clean-static', { [CSS]: append(':root { --stripe: 10px; }\n.note { border-left-width: var(--stripe); }') }],
  ['S1', 'DRIFT', 'a side stripe in a vendored folder named agent-run (S1 ignores isVendoredPath)', 'clean-react', { [MAIN]: importCss('agent-run/agent-run.css') }, { 'web/src/agent-run/agent-run.css': '.evcol__hot { border-left: 3px solid var(--status-info); }\n' }],
  ['S1', 'DRIFT', 'a side stripe in a vendored folder named evidence', 'clean-react', { [MAIN]: importCss('evidence/evidence.css') }, { 'web/src/evidence/evidence.css': '.ev-row { border-right: 2px solid var(--border); }\n' }],
  ['S1', 'PASS', 'a 1px side border', 'clean-static', { [CSS]: append('.note { border-left: 1px solid var(--border); }') }],
  ['S1', 'PASS', 'a side border colour only', 'clean-static', { [CSS]: append('.note { border: 1px solid var(--border); border-left-color: var(--focus); }') }],
  ['S1', 'PASS', 'a full border over 1px (not a side stripe)', 'clean-static', { [CSS]: append('.note { border: 2px solid var(--border); }') }],
  ['S1', 'PASS', 'border-left: 0', 'clean-static', { [CSS]: append('.note { border-left: 0; }') }],
  ['S1', 'PASS', 'a 1px side border in a vendored agent-run folder', 'clean-react', { [MAIN]: importCss('agent-run/agent-run.css') }, { 'web/src/agent-run/agent-run.css': '.evcol__hot { border-left: 1px solid var(--status-info); }\n' }],
  // ---- T5: 13px floor, rem in shared components
  ['T5', 'DRIFT', 'font-size 0.75rem (12px) in lab CSS', 'clean-static', { [CSS]: append('.cap { font-size: 0.75rem; }') }],
  ['T5', 'DRIFT', 'font-size 12px in lab CSS', 'clean-static', { [CSS]: append('.cap { font-size: 12px; }') }],
  ['T5', 'DRIFT', 'a font shorthand at 0.7rem', 'clean-static', { [CSS]: append('.cap { font: 600 0.7rem/1 var(--font-primary); }') }],
  ['T5', 'DRIFT', 'a font-size read through a custom property under 13px', 'clean-static', { [CSS]: append(':root { --cap-size: 0.6875rem; }\n.cap { font-size: var(--cap-size); }') }],
  ['T5', 'DRIFT', 'a px font-size in a shared component (vendored agent-run folder), even at 14px', 'clean-react', { [MAIN]: importCss('agent-run/agent-run.css') }, { 'web/src/agent-run/agent-run.css': '.agentcol__name { font-size: 14px; }\n' }],
  ['T5', 'DRIFT', 'text under 13px in a shared component (vendored evidence folder)', 'clean-react', { [MAIN]: importCss('evidence/evidence.css') }, { 'web/src/evidence/evidence.css': '.ev-tag { font-size: 0.66rem; }\n' }],
  ['T5', 'PASS', 'font-size 0.8125rem (the floor)', 'clean-static', { [CSS]: append('.cap { font-size: 0.8125rem; }') }],
  ['T5', 'PASS', 'a px font-size of 14px in the lab own CSS (px is only banned in shared components)', 'clean-static', { [CSS]: append('.cap { font-size: 14px; }') }],
  ['T5', 'PASS', 'a rem font-size at or over the floor in a shared component', 'clean-react', { [MAIN]: importCss('agent-run/agent-run.css') }, { 'web/src/agent-run/agent-run.css': '.agentcol__name { font-size: 0.875rem; }\n' }],
  // ---- C2: chips carry visible text
  ['C2', 'DRIFT', 'an empty .chip[data-tone]', 'clean-static', chipHtml('<span class="chip" data-tone="ok"></span>')],
  ['C2', 'DRIFT', 'an icon-only .chip[data-tone] (aria-hidden svg)', 'clean-static', chipHtml('<span class="chip" data-tone="deny"><svg class="ic" aria-hidden="true"><use href="#x"></use></svg></span>')],
  ['C2', 'DRIFT', 'an icon-only chip named only by aria-label (not visible text)', 'clean-static', chipHtml('<span class="chip" data-tone="wait" aria-label="Waiting"><svg class="ic" aria-hidden="true"></svg></span>')],
  ['C2', 'DRIFT', 'a glyph-only chip (a tick, no word)', 'clean-static', chipHtml('<span class="chip" data-tone="ok">✓</span>')],
  ['C2', 'PASS', 'a chip with a word', 'clean-static', chipHtml('<span class="chip" data-tone="ok">Allowed</span>')],
  ['C2', 'PASS', 'a chip with an icon and a word', 'clean-static', chipHtml('<span class="chip" data-tone="wait"><svg class="ic" aria-hidden="true"></svg>Waiting</span>')],
  ['C2', 'PASS', 'react: a chip whose text is an expression', 'clean-react', { [HOME]: sub('<button type="button" className="primary">Run</button>', '<span className="chip" data-tone="info">{SHORT[0]}</span><button type="button" className="primary">Run</button>') }],
  // ---- P10: selection is never on the accent family
  ['P10', 'DRIFT', 'button[aria-pressed=true] on var(--accent)', 'clean-static', { [CSS]: append('button[aria-pressed="true"] { background: var(--accent); color: var(--on-accent); }') }],
  ['P10', 'DRIFT', 'button[aria-selected=true] on var(--accent-gradient)', 'clean-static', { [CSS]: append('button[aria-selected="true"] { background: var(--accent-gradient); }') }],
  ['P10', 'DRIFT', 'a pressed button on var(--accent-deep) (background-color)', 'clean-static', { [CSS]: append('.mode-toggle button[aria-pressed="true"] { background-color: var(--accent-deep); }') }],
  ['P10', 'DRIFT', 'a selected button on a color-mix() of --accent', 'clean-static', { [CSS]: append('button.tab[aria-selected="true"] { background: color-mix(in srgb, var(--accent) 20%, var(--surface)); }') }],
  ['P10', 'DRIFT', 'a pressed button on the literal Ping Red #d20e0f', 'clean-static', { [CSS]: append('button[aria-pressed="true"] { background: #d20e0f; }') }],
  ['P10', 'PASS', 'the neutral selected pattern with --accent-line (guide 3.1)', 'clean-static', { [CSS]: append('button[aria-selected="true"], button[aria-pressed="true"] { background: var(--surface-2); color: var(--text); font-weight: 700; box-shadow: inset 0 -3px 0 var(--accent-line); border-color: var(--text); }') }],
  ['P10', 'PASS', 'the primary button keeps the gradient (not a selection)', 'clean-static', { [CSS]: append('button.primary { background: var(--accent-gradient); color: var(--on-accent); }') }],
];

for (const [rule, want, label, fixture, edits, extra = {}] of CASES) {
  test(`${rule} ${want}: ${label}`, () => {
    const got = worst(statuses(make(fixture, edits, extra), rule));
    assert.equal(got, want, `${rule} on "${label}"`);
  });
}

test('S1, T5 and C2 are rule ids of the checker', () => {
  assert.deepEqual(['S1', 'T5', 'C2'].filter((r) => !RULE_IDS.includes(r)), []);
});

/** An enforced page whose only DRIFT is `rule` does not fail (advisory), or does fail (enforced). */
function enforcement(rule, fixture, edits, extra = {}) {
  const app = make(fixture, edits, extra);
  try {
    const first = runCheck({ appDirs: [app], allowlist: [], canonicalCss: CANON });
    const drift = [...new Set(first.pages.flatMap((p) => p.results.filter((r) => r.status === 'DRIFT').map((r) => r.rule)))].sort();
    const enforced = runCheck({ appDirs: [app], allowlist: first.pages.map((p) => p.key), canonicalCss: CANON });
    return { drift, failing: enforced.summary.failing };
  } finally {
    fs.rmSync(path.dirname(app), { recursive: true, force: true });
  }
}

const ADVISORY = [
  ['S1', 'clean-static', { [CSS]: append('.note { border-left: 4px solid var(--border); }') }],
  ['T5', 'clean-static', { [CSS]: append('.cap { font-size: 0.75rem; }') }],
  ['C2', 'clean-static', chipHtml('<span class="chip" data-tone="ok">✓</span>')],
];
for (const [rule, fixture, edits] of ADVISORY) {
  test(`${rule} is advisory (in ADVISORY_RULES): an enforced page whose only drift is ${rule} does not fail`, () => {
    const { drift, failing } = enforcement(rule, fixture, edits);
    assert.deepEqual({ drift, failing }, { drift: [rule], failing: 0 });
  });
}

// ---- T2, P7 and P9 are unchanged: same wording, still enforced (they fail an enforced page).
const UNCHANGED = {
  T2: 'font-size floor of 10px',
  P7: 'chips carry text and a semantic tone class from tokens, never colour alone',
  P9: 'exactly one primary button per view state, judged where components are used (a dialog is its own state)',
};
test('T2, P7 and P9 keep their wording', () => {
  assert.deepEqual({ T2: RULES.T2, P7: RULES.P7, P9: RULES.P9 }, UNCHANGED);
});
const ENFORCED = [
  ['T2', 'clean-static', { [CSS]: append('p { font-size: 8px; }') }],
  ['P7', 'clean-static', { [HTML]: sub('<p>Body text.</p>', '<p><span class="chip chip--ok"></span></p>') }],
  ['P9', 'clean-static', { [HTML]: sub('<button type="button" class="primary">Run</button>', '<button type="button" class="primary">Run</button><button type="button" class="primary">Run too</button>') }],
];
for (const [rule, fixture, edits] of ENFORCED) {
  test(`${rule} is still enforced: an enforced page with ${rule} DRIFT fails`, () => {
    const { drift, failing } = enforcement(rule, fixture, edits);
    assert.ok(drift.includes(rule), `the edit must produce ${rule} DRIFT; DRIFT=[${drift}]`);
    assert.ok(failing > 0, `${rule} must fail an enforced page; failing=${failing}`);
  });
}
