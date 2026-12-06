// scripts/check-agent-standard.mjs: criteria 24 to 27, one passing and one failing fixture lab per check.
// The passing lab copies the kits from this checkout's shared/ (so it is always the current version).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { checkLab, jsxTags, cssSelectors, parsePin, main, makeHistory } from '../scripts/check-agent-standard.mjs';

const META = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-standard-'));

const pinFiles = (pin) => [...parsePin(fs.readFileSync(path.join(META, pin), 'utf8')).keys()];
const copyKit = (lab, pkg, pin, files = pinFiles(pin)) => {
  for (const f of files) {
    const to = path.join(lab, 'web', 'src', pkg, f);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(path.join(META, 'shared', pkg, f), to);
  }
};

const APP = `import AgentRunLayout from "./agent-run/AgentRunLayout.jsx";
import AgentColumn from "./agent-run/AgentColumn.jsx";
import EvidenceColumn from "./agent-run/EvidenceColumn.jsx";
import TopMenu from "./top-menu/TopMenu.jsx";
export default function App({ hops, live }) {
  const evidence = <EvidenceColumn hops={hops} shown={live.shown} onSelect={(n) => live.pick(n > 1 ? n : 1)} />;
  return <><TopMenu /><AgentRunLayout agent={<AgentColumn agent={{ name: "Pip" }} />} evidence={evidence} onStartOver={() => live.reset()} /></>;
}
`;

let n = 0;
// A lab that meets 24 to 27; `edit(lab)` then breaks one thing.
function lab(edit = () => {}, name = `fixture-${(n += 1)}-LAB`) {
  const dir = path.join(TMP, name);
  copyKit(dir, 'agent-run', 'shared/agent-run/agent-run.sha256');
  copyKit(dir, 'evidence', 'shared/evidence/evidence.sha256');
  copyKit(dir, 'diagram-kit', 'shared/diagram-kit/diagram-kit.sha256');
  copyKit(dir, 'diagram-kit/animation', 'shared/diagram-kit/animation/animation.sha256');
  copyKit(dir, 'top-menu', 'shared/top-menu/top-menu.sha256', ['TopMenu.jsx', 'pageScroll.js', 'top-menu.css']);
  const w = (rel, text) => { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.writeFileSync(path.join(dir, rel), text); };
  w('web/src/App.jsx', APP);
  w('web/src/app.css', '.page { padding: 1rem; }\n');
  w('web/package.json', JSON.stringify({ dependencies: { elkjs: '0.12.2' } }));
  w('README.md', '# Fixture LAB\n\nThis lab includes elkjs 0.12.2, used unmodified under the Eclipse Public License 2.0 (EPL-2.0).\n');
  edit({ dir, w, rm: (rel) => fs.rmSync(path.join(dir, rel), { force: true }), app: (f) => w('web/src/App.jsx', f(APP)) });
  return dir;
}
const HISTORY = makeHistory(META); // one git history read for every fixture
const res = (dir) => checkLab(dir, { meta: META, history: HISTORY });
const rows = (r, check) => Object.values(r.criteria).flatMap((c) => c.rows).filter((x) => x.check === check);
const status = (r, check) => { const s = rows(r, check).map((x) => x.status); return s.includes('FAIL') ? 'FAIL' : s[0]; };

const GOOD = res(lab());

test('a lab that meets 24-27 passes every criterion', () => {
  for (const c of ['24', '25', '26', '27']) assert.equal(GOOD.criteria[c].status, 'PASS', `${c}: ${JSON.stringify(GOOD.criteria[c].rows.filter((x) => x.status !== 'PASS'))}`);
});

test('no agent kit: 24-26 are N/A, 27 still checked', () => {
  const r = res(lab(({ dir, app }) => { fs.rmSync(path.join(dir, 'web/src/agent-run'), { recursive: true }); app(() => ''); }));
  for (const c of ['24', '25', '26']) assert.equal(r.criteria[c].status, 'N/A');
  assert.equal(r.criteria['27'].status, 'PASS');
});

test('no TopMenu: 27 is N/A; no web/src: skipped', () => {
  assert.equal(res(lab(({ dir }) => fs.rmSync(path.join(dir, 'web/src/top-menu'), { recursive: true }))).criteria['27'].status, 'N/A');
  const empty = path.join(TMP, 'empty-LAB');
  fs.mkdirSync(empty);
  assert.match(res(empty).skipped, /no web\/src/);
});

test('24.kit / 25.kit: a hand-edited or missing agent-run file fails', () => {
  const edited = res(lab(({ dir }) => fs.appendFileSync(path.join(dir, 'web/src/agent-run/AgentColumn.jsx'), '\n// tweak\n')));
  assert.equal(status(edited, '24.kit'), 'FAIL');
  assert.equal(status(edited, '25.kit'), 'FAIL');
  assert.match(rows(edited, '24.kit')[0].msg, /AgentColumn\.jsx differs/);
  const old = res(lab(({ rm }) => rm('web/src/agent-run/useAgentPlacement.js')));
  assert.match(rows(old, '24.kit')[0].msg, /useAgentPlacement\.js missing/);
  assert.equal(status(GOOD, '24.kit'), 'PASS');
});

test('24.layout: no kit AgentRunLayout fails; an aliased import passes', () => {
  assert.equal(status(res(lab(({ app }) => app((a) => a.replace('<AgentRunLayout agent=', '<div agent=')))), '24.layout'), 'FAIL');
  const aliased = res(lab(({ app }) => app((a) => a.replaceAll('AgentRunLayout', 'Layout').replace('import Layout from "./agent-run/Layout.jsx"', 'import Layout from "./agent-run/AgentRunLayout.jsx"'))));
  assert.equal(status(aliased, '24.layout'), 'PASS');
  // a lab's own component that happens to be called AgentRunLayout does not count
  const own = res(lab(({ app, w }) => { w('web/src/AgentRunLayout.jsx', 'export default () => null;\n'); app((a) => a.replace('./agent-run/AgentRunLayout.jsx', './AgentRunLayout.jsx')); }));
  assert.equal(status(own, '24.layout'), 'FAIL');
});

test('24.css: lab CSS on the placement UI fails, with file:line', () => {
  const r = res(lab(({ w }) => w('web/src/app.css', '.page { padding: 0; }\n/* .agentcol-split in a comment is fine */\n.work .agentcol-split { display: none; }\n')));
  assert.equal(status(r, '24.css'), 'FAIL');
  assert.equal(rows(r, '24.css')[0].where, 'web/src/app.css:3');
  assert.equal(status(GOOD, '24.css'), 'PASS');
});

test('25.startover: no onStartOver fails; on AgentColumn passes', () => {
  assert.equal(status(res(lab(({ app }) => app((a) => a.replace(' onStartOver={() => live.reset()}', '')))), '25.startover'), 'FAIL');
  const onColumn = res(lab(({ app }) => app((a) => a.replace(' onStartOver={() => live.reset()}', '').replace('agent={{ name: "Pip" }}', 'agent={{ name: "Pip" }} onStartOver={reset}'))));
  assert.equal(status(onColumn, '25.startover'), 'PASS');
});

test('25.css: lab CSS on Start over or the steps switch fails', () => {
  assert.equal(status(res(lab(({ w }) => w('web/src/app.css', '@media (max-width: 600px) { .agentcol__startover { display: none } }\n'))), '25.css'), 'FAIL');
  assert.equal(status(GOOD, '25.css'), 'PASS');
});

test('26.kit: an older or edited evidence / diagram-kit fails', () => {
  assert.equal(status(res(lab(({ rm }) => rm('web/src/evidence/RunRecord.jsx'))), '26.kit'), 'FAIL');
  assert.equal(status(res(lab(({ dir }) => fs.appendFileSync(path.join(dir, 'web/src/diagram-kit/diagramKit.js'), '\n'))), '26.kit'), 'FAIL');
  assert.equal(status(GOOD, '26.kit'), 'PASS');
});

test('26.column: an evidence column of the lab\'s own fails', () => {
  const r = res(lab(({ app, w }) => { w('web/src/EvidenceColumn.jsx', 'export default () => null;\n'); app((a) => a.replace('./agent-run/EvidenceColumn.jsx', './EvidenceColumn.jsx')); }));
  assert.equal(status(r, '26.column'), 'FAIL');
});

test('26.views: a list that drops views fails; all five (literal or const) passes', () => {
  const drop = res(lab(({ app }) => app((a) => a.replace('<EvidenceColumn hops', '<EvidenceColumn views={["sequence", "reel", "topology"]} hops'))));
  assert.equal(status(drop, '26.views'), 'FAIL');
  assert.equal(rows(drop, '26.views')[0].where, 'web/src/App.jsx:6');
  const dynamic = res(lab(({ app }) => app((a) => a.replace('<EvidenceColumn hops', '<EvidenceColumn views={tabs.filter(Boolean)} hops'))));
  assert.equal(status(dynamic, '26.views'), 'FAIL');
  const five = res(lab(({ app }) => app((a) => a.replace('export default', 'const VIEWS = ["sequence", "reel", "topology", "tokens", "flow"];\nexport default')
    .replace('<EvidenceColumn hops', '<EvidenceColumn views={VIEWS} hops'))));
  assert.equal(status(five, '26.views'), 'PASS');
});

test('26.default: defaultView="flow" fails except on hitl-mfa-lab-LAB; "sequence" passes', () => {
  const flow = (a) => a.replace('<EvidenceColumn hops', '<EvidenceColumn defaultView="flow" hops');
  assert.equal(status(res(lab(({ app }) => app(flow))), '26.default'), 'FAIL');
  assert.equal(status(res(lab(({ app }) => app(flow), 'hitl-mfa-lab-LAB')), '26.default'), 'PASS');
  assert.equal(status(res(lab(({ app }) => app((a) => a.replace('<EvidenceColumn hops', '<EvidenceColumn view="topology" hops')))), '26.default'), 'FAIL');
  assert.equal(status(res(lab(({ app }) => app((a) => a.replace('<EvidenceColumn hops', "<EvidenceColumn defaultView={'sequence'} hops")))), '26.default'), 'PASS');
});

test('26.record: forcing the Run record on fails', () => {
  const r = res(lab(({ w }) => w('web/src/boot.js', 'localStorage.setItem("cal.ev.record:fixture", "on");\n')));
  assert.equal(status(r, '26.record'), 'FAIL');
  assert.equal(rows(r, '26.record')[0].where, 'web/src/boot.js:1');
  assert.equal(rows(GOOD, '26.record').length, 0);
});

test('26.elkjs and 26.notice: a range or no notice fails', () => {
  assert.equal(status(res(lab(({ w }) => w('web/package.json', JSON.stringify({ dependencies: { elkjs: '^0.12.2' } })))), '26.elkjs'), 'FAIL');
  assert.equal(status(res(lab(({ w }) => w('README.md', '# Fixture LAB\n'))), '26.notice'), 'FAIL');
  assert.equal(status(GOOD, '26.elkjs'), 'PASS');
  assert.equal(status(GOOD, '26.notice'), 'PASS');
});

test('27.kit: TopMenu without pageScroll.js fails', () => {
  const r = res(lab(({ rm }) => rm('web/src/top-menu/pageScroll.js')));
  assert.equal(status(r, '27.kit'), 'FAIL');
  assert.match(rows(r, '27.kit')[0].msg, /pageScroll\.js missing/);
});

test('27.gesture: a lab-own two-button handler fails; the vendored kit and tests do not count', () => {
  const r = res(lab(({ w }) => w('web/src/useTwoButtonScroll.js', 'export function useTwoButtonScroll() {\n  return (e) => e.buttons === 3;\n}\n')));
  assert.equal(status(r, '27.gesture'), 'FAIL');
  assert.deepEqual(rows(r, '27.gesture').map((x) => x.where), ['web/src/useTwoButtonScroll.js:1', 'web/src/useTwoButtonScroll.js:2']);
  assert.equal(status(res(lab(({ w }) => w('web/src/Canvas.test.jsx', 'expect(el.className).not.toContain("canvas--grabbing");\n'))), '27.gesture'), 'PASS');
  assert.equal(status(GOOD, '27.gesture'), 'PASS');
});

test('27.cursor: a lab CSS rule for the chord fails', () => {
  assert.equal(status(res(lab(({ w }) => w('web/src/app.css', 'html.rds-armed .canvas { cursor: grab; }\n'))), '27.cursor'), 'FAIL');
  assert.equal(status(res(lab(({ w }) => w('web/src/app.css', '.canvas--grabbing { cursor: grabbing; }\n'))), '27.cursor'), 'FAIL');
});

test('jsxTags reads multi-line tags with arrows, strings and nested braces', () => {
  const t = jsxTags('<X a="1 > 2"\n  b={(n) => n > 1 ? { k: "}" } : null}\n  {...rest}\n  c />', 'X');
  assert.equal(t.length, 1);
  assert.deepEqual(t[0].attrs.map((a) => [a.name, a.line]), [['a', 1], ['b', 2], ['c', 4]]);
  assert.equal(t[0].spread, true);
});

test('cssSelectors skips at-rules and comments and keeps lines', () => {
  assert.deepEqual(cssSelectors('/* .x { } */\n@media (a) {\n  .y, .z { a: b; }\n}\n'), [{ sel: '.y, .z', line: 3 }]);
});

test('main: advisory exits 0, --enforce and the enforced list exit 1, --require-checkout fails a missing held lab', () => {
  const bad = lab(({ rm }) => rm('web/src/top-menu/pageScroll.js'), 'bad-LAB');
  const out = [];
  const log = (s) => out.push(s);
  const list = path.join(TMP, 'enforced.txt');
  fs.writeFileSync(list, '# none\n');
  assert.equal(main(['--lab', bad, '--enforced', list], log), 0);
  assert.equal(main(['--lab', bad, '--enforce'], log), 1);
  assert.equal(main(['--lab', GOOD.dir, '--enforce'], log), 0);
  fs.writeFileSync(list, 'bad-LAB\n');
  assert.equal(main(['--root', TMP, '--lab', 'bad-LAB', '--enforced', list], log), 1);
  fs.writeFileSync(list, 'not-here-LAB\n');
  const emptyRoot = fs.mkdtempSync(path.join(TMP, 'root-'));
  assert.equal(main(['--root', emptyRoot, '--enforced', list], log), 0);
  assert.equal(main(['--root', emptyRoot, '--enforced', list, '--require-checkout'], log), 1);
  assert.ok(out.some((l) => /held lab not checked out: not-here-LAB/.test(l)));
});

test('jsxTags: an apostrophe in a comment or in JSX text does not swallow the next props or tags', () => {
  const text = '<E onPick={() => {\n  // don\'t keep\n  pick(n);\n}} views={["sequence"]} />\n<E a={ok && <p>Don\'t</p>} defaultView="flow" />';
  const t = jsxTags(text, 'E');
  assert.equal(t.length, 2);
  assert.deepEqual(t[0].attrs.map((a) => a.name), ['onPick', 'views']);
  assert.deepEqual(t[1].attrs.map((a) => a.name), ['a', 'defaultView']);
});

test('27.gesture: the masked chord test `(e.buttons & 3) === 3` in lab code fails', () => {
  assert.equal(status(res(lab(({ w }) => w('web/src/chord.js', 'export const on = (e) => (e.buttons & 3) === 3;\n'))), '27.gesture'), 'FAIL');
});

test('vendored means equal bytes: a same-named file in web/src/<pkg> with other bytes is scanned', () => {
  const r = res(lab(({ w }) => w('web/src/story/story.css', '.agentcol-split { display: none; }\n')));
  assert.equal(status(r, '24.css'), 'FAIL');
});

test('25.css: a lab class that merely contains start-over is not the kit control', () => {
  assert.equal(status(res(lab(({ w }) => w('web/src/app.css', '.wizard-start-over { color: red; }\n'))), '25.css'), 'PASS');
});

test('25.startover: a spread onto the kit tag is a NOTE, not a FAIL', () => {
  const r = res(lab(({ app }) => app((a) => a.replace(' onStartOver={() => live.reset()}', ' {...rest}'))));
  assert.equal(status(r, '25.startover'), 'NOTE');
});

// Needs full history (the meta CI agent-standard job fetches it; the shallow test job skips this).
const shallow = (() => { try { return execFileSync('git', ['-C', META, 'rev-parse', '--is-shallow-repository'], { encoding: 'utf8' }).trim() !== 'false'; } catch { return true; } })();
test('24.kit history: a version from before the marker fails, an older one since the marker passes', { skip: shallow && 'shallow clone' }, () => {
  const git = (...a) => execFileSync('git', ['-C', META, ...a], { encoding: 'buffer', maxBuffer: 64 << 20 });
  const mark = git('log', '--diff-filter=A', '--format=%H', '--', 'shared/agent-run/useAgentPlacement.js').toString().trim().split('\n').pop();
  const vend = (commit) => (ctx) => {
    const dir = path.join(ctx.dir, 'web/src/agent-run');
    fs.rmSync(dir, { recursive: true });
    for (const f of parsePin(git('show', `${commit}:shared/agent-run/agent-run.sha256`).toString()).keys()) {
      fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
      fs.writeFileSync(path.join(dir, f), git('show', `${commit}:shared/agent-run/${f}`));
    }
  };
  assert.equal(status(res(lab(vend(`${mark}^`))), '24.kit'), 'FAIL');
  assert.equal(status(res(lab(vend(mark))), '24.kit'), 'PASS');
  // a commit that has the newer evidence work but not the agent column (#989's branch before #987) is no 24 version
  const side = git('log', '--diff-filter=A', '--format=%H', '--', 'shared/evidence/RunRecord.jsx').toString().trim().split('\n').pop();
  try { git('cat-file', '-e', `${side}:shared/agent-run/useAgentPlacement.js`); } catch { assert.equal(status(res(lab(vend(side))), '24.kit'), 'FAIL'); }
});
