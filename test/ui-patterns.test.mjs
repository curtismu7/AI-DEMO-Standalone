// Behaviour of scripts/check-ui-patterns.mjs and its wrapper: allowlist enforcement, exit codes, options, docs.
// Per-rule proofs are in ui-patterns-mutation.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { RULE_IDS, RULES } from '../scripts/check-ui-patterns.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..');
const CHECK = path.join(REPO, 'scripts', 'check-ui-patterns.mjs');
const WRAP = path.join(REPO, 'scripts', 'check-ui-patterns.sh');
const CANON = path.join(REPO, 'shared', 'standalone-ui.css');
const STATIC = path.join(HERE, 'fixtures', 'ui-patterns', 'clean-static');

/** A temp root with `good-LAB` (clean) and `bad-LAB` (two primary buttons: P9), plus an allowlist file. */
function world(allowlist) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'uiroot-'));
  for (const name of ['good-LAB', 'bad-LAB']) {
    fs.cpSync(STATIC, path.join(root, name), { recursive: true });
    fs.copyFileSync(CANON, path.join(root, name, 'public', 'standalone-ui.css'));
  }
  const f = path.join(root, 'bad-LAB', 'public', 'index.html');
  fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('<button type="button" class="primary">Run</button>', '<button type="button" class="primary">Run</button><button type="button" class="primary">Run too</button>'));
  const list = path.join(root, 'allow.txt');
  fs.writeFileSync(list, `# test allowlist\n${allowlist.join('\n')}\n`);
  return { root, list };
}
const run = (w, ...args) => {
  const r = spawnSync('node', [CHECK, '--root', w.root, '--allowlist', w.list, ...args], { encoding: 'utf8' });
  return { code: r.status, out: `${r.stdout}${r.stderr}`, stdout: r.stdout };
};

test('an enforced page with DRIFT fails (exit 1)', () => {
  const w = world(['bad-LAB/index']);
  const r = run(w);
  assert.equal(r.code, 1);
  assert.match(r.out, /ENFORCED FAIL bad-LAB\/index/);
  assert.match(r.out, /P9/);
});

test('an advisory page with DRIFT does not fail (exit 0) and is reported', () => {
  const w = world(['good-LAB/index']);
  const r = run(w);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /DRIFT \[advisory\] bad-LAB\/index/);
  assert.match(r.out, /ENFORCED PASS good-LAB\/index/);
});

test('--strict enforces every page: advisory drift now fails', () => {
  const w = world([]);
  assert.equal(run(w).code, 0);
  const r = run(w, '--strict');
  assert.equal(r.code, 1);
  assert.match(r.out, /ENFORCED FAIL bad-LAB\/index/);
});

test('the summary line states pages, clean, drift, enforced and failing', () => {
  const w = world(['good-LAB/index']);
  const r = run(w);
  assert.match(r.stdout, /^2 pages: 1 clean, 1 with drift; 1 enforced \(0 failing\)/m);
});

test('a stale allowlist entry (page no longer exists in a checked-out app) fails', () => {
  const w = world(['good-LAB/renamed-away']);
  const r = run(w);
  assert.equal(r.code, 1);
  assert.match(r.out, /ALLOWLIST good-LAB\/renamed-away: no such page/);
});

test('an allowlisted app that is not checked out: skipped locally, fails with --require-checkout', () => {
  const w = world(['gone-LAB/index']);
  assert.equal(run(w).code, 0);
  const r = run(w, '--require-checkout');
  assert.equal(r.code, 1);
  assert.match(r.out, /gone-LAB\/index: the app is not checked out/);
});

test('--app limits the run to one app and leaves other apps out of scope', () => {
  const w = world(['bad-LAB/index']);
  const r = run(w, '--app', 'good-LAB');
  assert.equal(r.code, 0, r.out);
  assert.doesNotMatch(r.out, /bad-LAB\/index \(/);
  assert.match(r.stdout, /^1 pages: 1 clean/m);
});

test('--json is machine readable and carries the exit code', () => {
  const w = world(['bad-LAB/index']);
  const r = run(w, '--json');
  assert.equal(r.code, 1);
  const j = JSON.parse(r.stdout);
  assert.equal(j.summary.pages, 2);
  assert.equal(j.summary.failing, 1);
  assert.equal(j.exit, 1);
  assert.ok(j.pages.every((p) => Array.isArray(p.results) && p.results.every((x) => RULE_IDS.includes(x.rule))));
});

test('--list-advisory lists advisory pages with the fewest DRIFT rules first', () => {
  const w = world([]);
  const r = run(w, '--list-advisory');
  assert.equal(r.code, 0);
  const lines = r.stdout.trim().split('\n');
  assert.match(lines[0], /good-LAB\/index.*clean/);
  assert.match(lines[1], /bad-LAB\/index.*P9/);
});

test('--token-reach prints a per-lab count of literal colours, type sizes and radii (K1, advisory: exit 0)', () => {
  const w = world(['good-LAB/index']);
  fs.appendFileSync(path.join(w.root, 'bad-LAB', 'public', 'app.css'), '\n.x { font-size: 0.875rem; border-radius: 8px; color: #123456; }\n:root { --my-r: 8px; }\n.y { border-radius: var(--my-r); }\n');
  const r = run(w, '--token-reach');
  assert.equal(r.code, 0, r.out);
  assert.match(r.stdout, /^4\s+bad-LAB\b/m, r.stdout);
  assert.match(r.stdout, /^0\s+good-LAB\b/m, r.stdout);
  assert.ok(r.stdout.indexOf('bad-LAB') < r.stdout.indexOf('good-LAB'), 'most literals first');
});

test('--rules prints every rule id', () => {
  const r = spawnSync('node', [CHECK, '--rules'], { encoding: 'utf8' });
  for (const id of RULE_IDS) assert.match(r.stdout, new RegExp(`^${id}\\s`, 'm'));
});

test('an unknown option exits 2', () => {
  assert.equal(spawnSync('node', [CHECK, '--nope'], { encoding: 'utf8' }).status, 2);
});

test('an allow comment with a reason lets one finding through and is listed', () => {
  const w = world(['bad-LAB/index']);
  const f = path.join(w.root, 'bad-LAB', 'public', 'index.html');
  fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('<button type="button" class="primary">Run too</button>', '<!-- ui-pattern: allow P9 second action is a destructive confirm, tracked in the backlog -->\n<button type="button" class="primary">Run too</button>'));
  const j = JSON.parse(run(w, '--json').stdout);
  const page = j.pages.find((p) => p.key === 'bad-LAB/index');
  assert.ok(page, 'page found');
  assert.equal(page.clean, true, JSON.stringify(page.drift));
  assert.ok(page.results.some((x) => x.rule === 'ESC'), 'the escape is listed');
});

test('the wrapper scripts/check-ui-patterns.sh calls the checker; --strict is passed through', () => {
  const w = world([]);
  const ok = spawnSync('bash', [WRAP, path.join(w.root, 'good-LAB')], { encoding: 'utf8' });
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.match(ok.stdout, /good-LAB\/index/);
  const bad = spawnSync('bash', [WRAP, path.join(w.root, 'bad-LAB')], { encoding: 'utf8' });
  assert.equal(bad.status, 0, 'advisory by default');
  assert.match(bad.stdout, /DRIFT \[advisory\] bad-LAB\/index/);
  const strict = spawnSync('bash', [WRAP, path.join(w.root, 'bad-LAB'), '--strict'], { encoding: 'utf8' });
  assert.equal(strict.status, 1);
});

test('the real allowlist file is well formed: header comment, one app/page per line, no duplicates', () => {
  const text = fs.readFileSync(path.join(REPO, 'scripts', 'ui-pattern-converted.txt'), 'utf8');
  assert.match(text.split('\n')[0], /^#/, 'starts with a comment');
  assert.match(text, /DRIFT[^\n]*FAIL|fails CI/i, 'the header says what enforcement means');
  const entries = text.split('\n').map((l) => l.replace(/#.*/, '').trim()).filter(Boolean);
  for (const e of entries) assert.match(e, /^[\w.-]+\/[\w.-]+$/, `bad allowlist line: ${e}`);
  assert.equal(new Set(entries).size, entries.length, 'duplicate allowlist line');
});

test('T4 (one palette) is advisory by default and fails an enforced page with T4_ENFORCE=1', () => {
  const w = world(['good-LAB/index']);
  const css = path.join(w.root, 'good-LAB', 'public', 'app.css');
  fs.appendFileSync(css, '\n:root { --surface: #ffffff; }\n');
  const go = (env) => spawnSync('node', [CHECK, '--root', w.root, '--allowlist', w.list], { encoding: 'utf8', env: { ...process.env, ...env } });
  const advisory = go({});
  assert.equal(advisory.status, 0, advisory.stdout + advisory.stderr);
  assert.match(advisory.stdout, /ENFORCED PASS good-LAB\/index/);
  assert.match(advisory.stdout, /DRIFT T4 \(advisory\)/, 'advisory drift is labelled in the per-page output');
  const enforced = go({ T4_ENFORCE: '1' });
  assert.equal(enforced.status, 1, enforced.stdout + enforced.stderr);
  assert.match(enforced.stdout, /ENFORCED FAIL good-LAB\/index/);
  assert.match(enforced.stdout, /T4/);
  assert.doesNotMatch(enforced.stdout, /T4 \(advisory\)/, 'an enforced T4 is not labelled advisory');
});

test('advisory rules print "DRIFT J1" on non-enforced pages and "DRIFT J1 (advisory)" only on enforced pages', () => {
  const css = '\n.json-out { max-height: 20rem; overflow: auto; }\n:root { --surface: #ffffff; }\n';
  const w = world(['good-LAB/index']);
  fs.appendFileSync(path.join(w.root, 'good-LAB', 'public', 'app.css'), css);
  fs.appendFileSync(path.join(w.root, 'bad-LAB', 'public', 'app.css'), css);
  const r = run(w, '--verbose');
  assert.equal(r.code, 0, r.out);
  const section = (header) => {
    const lines = r.stdout.split('\n');
    const i = lines.findIndex((l) => l.startsWith(header));
    assert.ok(i >= 0, `${header} not in the output`);
    const rows = [];
    for (let j = i + 1; j < lines.length && /^\s/.test(lines[j]); j += 1) rows.push(lines[j]);
    return rows;
  };
  const enforcedRows = section('ENFORCED PASS good-LAB/index');
  const advisoryRows = section('DRIFT [advisory] bad-LAB/index');
  assert.ok(enforcedRows.some((l) => /^\s+DRIFT J1 \(advisory\)/.test(l)), 'enforced page: J1 labelled');
  assert.ok(enforcedRows.some((l) => /^\s+DRIFT T4 \(advisory\)/.test(l)), 'enforced page: T4 labelled');
  assert.ok(advisoryRows.some((l) => /^\s+DRIFT J1 /.test(l) && !/\(advisory\)/.test(l)), 'non-enforced page keeps the old "DRIFT J1" token');
  assert.ok(advisoryRows.some((l) => /^\s+DRIFT T4 /.test(l) && !/\(advisory\)/.test(l)), 'non-enforced page keeps the plain "DRIFT T4" token');
});

test('every rule id has a description and is documented in shared/STANDALONE-UI-PATTERNS.md', () => {
  const doc = fs.readFileSync(path.join(REPO, 'shared', 'STANDALONE-UI-PATTERNS.md'), 'utf8');
  for (const id of RULE_IDS) {
    assert.ok(RULES[id] && RULES[id].length > 10, `${id} has a description`);
    assert.match(doc, new RegExp(`\\b${id}\\b`), `${id} is not documented`);
  }
});

// The final-UI rules arrive lab by lab (owner, 2026-12-03): an OLD copy of the shared sheet (V1) and a red selected
// control (P10) block an enforced page only once the lab carries its conversion record, docs/FINAL-UI-CONVERSION.md.
// "Old" means byte-identical to a version the shared sheet really had (scripts/ui-sheet-versions.txt), never a hand edit.
const SHEET_VERSIONS = path.join(REPO, 'scripts', 'ui-sheet-versions.txt');
const sha256 = (text) => crypto.createHash('sha256').update(text).digest('hex');
const PAST = `${fs.readFileSync(CANON, 'utf8')}\n/* an older version */\n`;

function finalUiWorld({ converted = false, css = '\n.tabs button[aria-pressed="true"] { background: var(--accent); }\n', sheet = PAST, record = 'docs/FINAL-UI-CONVERSION.md' } = {}) {
  const w = world(['good-LAB/index']);
  const lab = path.join(w.root, 'good-LAB');
  if (sheet !== null) fs.writeFileSync(path.join(lab, 'public', 'standalone-ui.css'), sheet);
  fs.appendFileSync(path.join(lab, 'public', 'app.css'), css);
  if (converted) { fs.mkdirSync(path.join(lab, path.dirname(record)), { recursive: true }); fs.writeFileSync(path.join(lab, record), '# Final UI conversion\n'); }
  const versions = path.join(w.root, 'versions.txt');
  fs.writeFileSync(versions, `# test list\n${sha256(PAST)}\n`);
  const go = (env = {}) => spawnSync('node', [CHECK, '--root', w.root, '--allowlist', w.list, '--verbose'], { encoding: 'utf8', env: { ...process.env, UI_SHEET_VERSIONS: versions, ...env } });
  return { w, lab, go };
}

test('an unconverted lab: an old shared sheet and a red selected control are reported but do not fail', () => {
  const r = finalUiWorld().go();
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /ENFORCED PASS good-LAB\/index/);
  assert.match(r.stdout, /DRIFT V1 \(advisory until converted\)/);
  assert.match(r.stdout, /DRIFT P10 \(advisory until converted\)/);
});

test('a converted lab: the same two findings fail', () => {
  const r = finalUiWorld({ converted: true }).go();
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /ENFORCED FAIL good-LAB\/index.*V1/);
  assert.match(r.stdout, /ENFORCED FAIL good-LAB\/index.*P10/);
  assert.doesNotMatch(r.stdout, /advisory until converted/);
});

// Grace window (owner, 2026-12-07): after the shared sheet changes, a CONVERTED lab may carry the version just before it for
// 14 days from the date on the current version's line in ui-sheet-versions.txt, so meta can merge and the fleet re-copies
// in its own PR. An older copy, a hand edit, or the previous copy after the window still fails.
function graceWorld({ sheet = PAST, changed = '2026-12-07' } = {}) {
  const x = finalUiWorld({ converted: true, css: '', sheet });
  const versions = path.join(x.w.root, 'versions-grace.txt');
  const OLDER = `${PAST}/* older still */\n`;
  fs.writeFileSync(versions, `# test list\n${sha256(OLDER)}  2026-11-01 a\n${sha256(PAST)}  2026-12-01 b\n${sha256(fs.readFileSync(CANON, 'utf8'))}  ${changed} c\n`);
  return { ...x, OLDER, go: (env = {}) => x.go({ UI_SHEET_VERSIONS: versions, ...env }) };
}

test('grace: a converted lab on the previous shared sheet passes inside 14 days, with a re-copy date', () => {
  const r = graceWorld().go({ UI_SHEET_TODAY: '2026-12-20' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /ENFORCED PASS good-LAB\/index/);
  assert.match(r.stdout, /V1 \(grace: re-copy by 2026-12-21\)/);
});

test('grace: the same copy fails after the window', () => {
  const r = graceWorld().go({ UI_SHEET_TODAY: '2026-12-22' });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /ENFORCED FAIL good-LAB\/index.*V1/);
  assert.doesNotMatch(r.stdout, /grace/);
});

test('grace: a copy older than the previous version fails a converted lab even inside the window', () => {
  const x = graceWorld();
  fs.writeFileSync(path.join(x.lab, 'public', 'standalone-ui.css'), x.OLDER);
  const r = x.go({ UI_SHEET_TODAY: '2026-12-08' });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.doesNotMatch(r.stdout, /grace/);
});

test('grace: a hand-edited sheet fails a converted lab inside the window', () => {
  const r = graceWorld({ sheet: `${fs.readFileSync(CANON, 'utf8')}\nbutton { background: #7b2ff7; }\n` }).go({ UI_SHEET_TODAY: '2026-12-08' });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.doesNotMatch(r.stdout, /grace/);
});

test('grace: an unreadable date gives no grace', () => {
  const r = graceWorld({ changed: 'someday' }).go({ UI_SHEET_TODAY: '2026-12-08' });
  assert.equal(r.status, 1, r.stdout + r.stderr);
});

test('FINAL_ENFORCE=1 fails an unconverted lab too', () => {
  const r = finalUiWorld().go({ FINAL_ENFORCE: '1' });
  assert.equal(r.status, 1, r.stdout + r.stderr);
});

test('a hand-edited shared sheet fails an unconverted lab', () => {
  const r = finalUiWorld({ css: '', sheet: `${fs.readFileSync(CANON, 'utf8')}\nbutton { background: #7b2ff7; }\n` }).go();
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /ENFORCED FAIL good-LAB\/index.*V1/);
  assert.doesNotMatch(r.stdout, /V1 \(advisory until converted\)/);
});

test('a second, hand-written standalone-ui.css beside an old one fails', () => {
  const x = finalUiWorld({ css: '' });
  fs.mkdirSync(path.join(x.lab, 'public', 'x'), { recursive: true });
  fs.writeFileSync(path.join(x.lab, 'public', 'x', 'standalone-ui.css'), 'button { background: #7b2ff7; }\n');
  const html = path.join(x.lab, 'public', 'index.html');
  fs.writeFileSync(html, fs.readFileSync(html, 'utf8').replace(/(<link[^>]*standalone-ui\.css[^>]*>)/, '$1<link rel="stylesheet" href="x/standalone-ui.css">'));
  const r = x.go();
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.doesNotMatch(r.stdout, /V1 \(advisory until converted\)/);
});

test('an unconverted lab still fails on any other button-colour finding, even beside a red selected control', () => {
  const r = finalUiWorld({ sheet: null, css: '\n.tabs button[aria-pressed="true"] { background: var(--accent); }\n.go button { color: #123456; }\n' }).go();
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /ENFORCED FAIL good-LAB\/index.*P10/);
  assert.doesNotMatch(r.stdout, /P10 \(advisory until converted\)/);
});

test('an unconverted lab still fails when a page loads no shared stylesheet at all', () => {
  const x = finalUiWorld({ sheet: null, css: '' });
  const html = path.join(x.lab, 'public', 'index.html');
  fs.writeFileSync(html, fs.readFileSync(html, 'utf8').replace(/<link[^>]*standalone-ui\.css[^>]*>/, ''));
  const r = x.go();
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /ENFORCED FAIL good-LAB\/index.*V1/);
  assert.doesNotMatch(r.stdout, /V1 \(advisory until converted\)/);
});

test('the conversion record counts only at its exact path', () => {
  const r = finalUiWorld({ converted: true, record: 'docs/final-ui-conversion.md' }).go();
  assert.match(r.stdout, /ENFORCED PASS good-LAB\/index/, 'a differently cased name is not the record, on any file system');
});

test('the list of shared sheet versions includes the current one: add its hash when the sheet changes', () => {
  const listed = fs.readFileSync(SHEET_VERSIONS, 'utf8').split('\n').map((l) => l.split(/\s+/)[0]).filter((l) => /^[0-9a-f]{64}$/.test(l));
  assert.ok(listed.includes(sha256(fs.readFileSync(CANON, 'utf8'))), `append ${sha256(fs.readFileSync(CANON, 'utf8'))} to scripts/ui-sheet-versions.txt`);
  assert.ok(listed.length > 5);
});
