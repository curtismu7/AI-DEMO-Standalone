// scripts/check-agent-standard.mjs: criteria 24 to 29, fixture labs for each check including Console-first.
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

// shared/story's web files, as story.sha256 lists them (web/src/story/<file>)
const STORY_WEB = [...new Set(fs.readFileSync(path.join(META, 'shared/story/story.sha256'), 'utf8').split('\n').map((l) => l.trim().split(/\s+/)[1]).filter((f) => f && f.startsWith('web/src/story/')).map((f) => f.slice('web/src/story/'.length)))];

let n = 0;
// A lab that meets 24 to 27; `edit(lab)` then breaks one thing.
function lab(edit = () => {}, name = `fixture-${(n += 1)}-LAB`) {
  const dir = path.join(TMP, name);
  copyKit(dir, 'agent-run', 'shared/agent-run/agent-run.sha256');
  copyKit(dir, 'evidence', 'shared/evidence/evidence.sha256');
  copyKit(dir, 'diagram-kit', 'shared/diagram-kit/diagram-kit.sha256');
  copyKit(dir, 'diagram-kit/animation', 'shared/diagram-kit/animation/animation.sha256');
  copyKit(dir, 'top-menu', 'shared/top-menu/top-menu.sha256', ['TopMenu.jsx', 'pageScroll.js', 'top-menu.css']);
  copyKit(dir, 'story', null, STORY_WEB);   // the kit's ConsumerViews imports ../story/useAutoStory.js (A4): shared/story is vendored with it, every web file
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

test('agent-run with ConsumerViews needs shared/story vendored beside it (ConsumerViews imports ../story/useAutoStory.js)', () => {
  assert.equal(status(GOOD, '24.story'), 'PASS');
  const bad = res(lab(({ rm }) => rm('web/src/story/useAutoStory.js')));
  assert.equal(status(bad, '24.story'), 'FAIL');
  assert.match(rows(bad, '24.story')[0].msg, /web\/src\/story\/useAutoStory\.js/);
});

test('24.story: a stale story folder (an old engine.js beside the new hook) fails, and names the file', () => {
  const stale = res(lab(({ w }) => w('web/src/story/engine.js', '// an older hand-written Story engine\nexport const createStory = () => ({});\n')));
  assert.equal(status(stale, '24.story'), 'FAIL');
  assert.match(rows(stale, '24.story').map((r) => r.msg).join(' '), /engine\.js/);
  const missing = res(lab(({ rm }) => rm('web/src/story/autoHost.js')));
  assert.equal(status(missing, '24.story'), 'FAIL');
  assert.match(rows(missing, '24.story').map((r) => r.msg).join(' '), /autoHost\.js/);
});

test('a lab that meets 24-27 passes every criterion', () => {
  for (const c of ['24', '25', '26', '27']) assert.equal(GOOD.criteria[c].status, 'PASS', `${c}: ${JSON.stringify(GOOD.criteria[c].rows.filter((x) => x.status !== 'PASS'))}`);
});

test('no agent kit: 24-26 are N/A, 27 still checked', () => {
  const r = res(lab(({ dir, app }) => { fs.rmSync(path.join(dir, 'web/src/agent-run'), { recursive: true }); app(() => ''); }));
  for (const c of ['24', '25', '26']) assert.equal(r.criteria[c].status, 'N/A');
  assert.equal(r.criteria['27'].status, 'PASS');
});

test('29.console: an agent lab passes with kit ConsoleViews and fails without Console, with ConsumerViews, or beside it', () => {
  const consoleApp = 'import ConsoleViews from "./agent-run/ConsoleViews.jsx";\nexport default () => <ConsoleViews />;\n';
  const passing = res(lab(({ app }) => app(() => consoleApp)));
  assert.equal(status(passing, '29.console'), 'PASS');
  assert.match(rows(passing, '29.console')[0].msg, /renders the vendored kit ConsoleViews/);
  assert.equal(rows(passing, '29.console')[0].where, 'web/src/App.jsx:2');

  const noConsole = res(lab());
  assert.equal(status(noConsole, '29.console'), 'FAIL');
  assert.match(rows(noConsole, '29.console')[0].msg, /does not render/);

  const consumer = 'import ConsumerViews from "./agent-run/ConsumerViews.jsx";\nexport default () => <ConsumerViews />;\n';
  const consumerOnly = res(lab(({ app }) => app(() => consumer)));
  assert.equal(status(consumerOnly, '29.console'), 'FAIL');
  assert.equal(rows(consumerOnly, '29.console')[0].where, 'web/src/App.jsx:2');
  const besideConsole = res(lab(({ app }) => app(() => 'import ConsoleViews from "./agent-run/ConsoleViews.jsx";\nimport ConsumerViews from "./agent-run/ConsumerViews.jsx";\nexport default () => <><ConsoleViews /><ConsumerViews /></>;\n')));
  assert.equal(status(besideConsole, '29.console'), 'FAIL');
  assert.match(rows(besideConsole, '29.console')[0].msg, /must not render/);
});

test('29.console: N/A without the agent kit; unresolved, edited, local or non-rendered wrappers cannot pass', () => {
  const noKit = res(lab(({ dir, app }) => { fs.rmSync(path.join(dir, 'web/src/agent-run'), { recursive: true }); app(() => ''); }));
  assert.equal(noKit.criteria['29'].status, 'N/A');
  assert.equal(status(noKit, '29.console'), 'N/A');
  assert.equal(rows(GOOD, '29.console')[0].status, 'FAIL');

  for (const [label, text] of [
    ['commented', '// import ConsoleViews from "./agent-run/ConsoleViews.jsx";\n/* <ConsoleViews /> */\nexport default () => null;\n'],
    ['string', 'import ConsoleViews from "./agent-run/ConsoleViews.jsx";\nconst example = "<ConsoleViews />";\nexport default () => null;\n'],
    ['local', 'import ConsoleViews from "./ConsoleViews.jsx";\nexport default () => <ConsoleViews />;\n'],
  ]) {
    const r = res(lab(({ app, w }) => { if (label === 'local') w('web/src/ConsoleViews.jsx', 'export default () => null;\n'); app(() => text); }));
    assert.equal(status(r, '29.console'), 'FAIL', label);
  }
  const edited = res(lab(({ app, w }) => {
    w('web/src/agent-run/ConsoleViews.jsx', 'export default () => null;\n');
    app(() => 'import ConsoleViews from "./agent-run/ConsoleViews.jsx";\nexport default () => <ConsoleViews />;\n');
  }));
  assert.equal(status(edited, '29.console'), 'FAIL');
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
  const missing = res(lab(({ app }) => app((a) => a.replace('<AgentRunLayout agent=', '<div agent='))));
  assert.equal(status(missing, '24.layout'), 'FAIL');
  assert.equal(rows(missing, '24.layout')[0].msg, 'no lab file renders <AgentRunLayout> imported from the kit: no resize, float, own window or Put back');
  const aliased = res(lab(({ app }) => app((a) => a.replaceAll('AgentRunLayout', 'Layout').replace('import Layout from "./agent-run/Layout.jsx"', 'import Layout from "./agent-run/AgentRunLayout.jsx"'))));
  assert.equal(status(aliased, '24.layout'), 'PASS');
  // a lab's own component that happens to be called AgentRunLayout does not count
  const own = res(lab(({ app, w }) => { w('web/src/AgentRunLayout.jsx', 'export default () => null;\n'); app((a) => a.replace('./agent-run/AgentRunLayout.jsx', './AgentRunLayout.jsx')); }));
  assert.equal(status(own, '24.layout'), 'FAIL');
});

test('24.layout: ConsoleViews/ConsumerViews pass only via a vendored wrapper that renders the kit layout', () => {
  for (const view of ['ConsoleViews', 'ConsumerViews']) {
    const app = `import KitView from './agent-run/${view}.jsx';\nexport default () => <KitView />;\n`;
    const viaView = res(lab(({ app: replace }) => replace(() => app)));
    assert.equal(status(viaView, '24.layout'), 'PASS');
    assert.match(rows(viaView, '24.layout')[0].msg, new RegExp(`through the vendored kit ${view}`));
    assert.match(rows(viaView, '24.layout')[0].where, /^web\/src\/App\.jsx:2$/);

    const local = res(lab(({ app: replace, w }) => {
      w('web/src/Views.jsx', `export default function ${view}() { return null; }\n`);
      replace(() => app.replace(`./agent-run/${view}.jsx`, './Views.jsx'));
    }));
    assert.equal(status(local, '24.layout'), 'FAIL');

    const edited = res(lab(({ app: replace, w }) => {
      w(`web/src/agent-run/${view}.jsx`, 'export default () => null;\n');
      replace(() => app);
    }));
    assert.equal(status(edited, '24.layout'), 'FAIL');
  }
  assert.equal(status(GOOD, '24.layout'), 'PASS');
  assert.equal(rows(GOOD, '24.layout')[0].msg, 'renders the kit AgentRunLayout');
  assert.equal(rows(GOOD, '24.layout')[0].where, 'web/src/App.jsx:7');
  const directFirst = res(lab(({ app }) => app((a) => `${a}import ConsoleViews from './agent-run/ConsoleViews.jsx';\nexport const Console = () => <ConsoleViews />;\n`)));
  assert.deepEqual(rows(directFirst, '24.layout'), rows(GOOD, '24.layout'));
  // The wrapper appears in an earlier file, but cannot replace the later file's direct route.
  const directAfterFile = lab(({ w, app }) => {
    w('web/src/AConsole.jsx', 'import ConsoleViews from "./agent-run/ConsoleViews.jsx";\nexport default () => <ConsoleViews />;\n');
    app((a) => a);
  }, 'direct-after-file-LAB');
  assert.deepEqual(rows(res(directAfterFile), '24.layout'), rows(GOOD, '24.layout'));
});

test('24.layout: an edited wrapper retains the vendored-ConsoleViews negative that certifies no direct layout', () => {
  const noLayout = res(lab(({ w, app }) => {
    w('web/src/agent-run/ConsumerViews.jsx', 'export default () => null;\n');
    app(() => 'import KitView from "./agent-run/ConsumerViews.jsx";\nexport default () => <KitView />;\n');
  }));
  assert.equal(status(noLayout, '24.layout'), 'FAIL');
});

test('24.layout: comments, strings and template literals cannot certify a route', () => {
  const commentedOnly = res(lab(({ app }) => app(() => '// import ConsoleViews from "./agent-run/ConsoleViews.jsx";\n/* <ConsoleViews /> */\nexport default () => null;\n')));
  assert.equal(status(commentedOnly, '24.layout'), 'FAIL');
  const directCommentedOnly = res(lab(({ app }) => app(() => 'import AgentRunLayout from "./agent-run/AgentRunLayout.jsx";\n// <AgentRunLayout />\nexport default () => null;\n')));
  assert.equal(status(directCommentedOnly, '24.layout'), 'FAIL');
  for (const [label, text] of [
    ['quoted ConsoleViews layoutProps', 'import ConsoleViews from "./agent-run/ConsoleViews.jsx";\nconst demo = () => "<ConsoleViews layoutProps={{ onStartOver: () => {} }} />";\nexport default () => null;\n'],
    ['direct string', 'import AgentRunLayout from "./agent-run/AgentRunLayout.jsx";\nconst demo = "<AgentRunLayout />";\nexport default () => null;\n'],
    ['direct template', 'import AgentRunLayout from "./agent-run/AgentRunLayout.jsx";\nconst demo = `<AgentRunLayout />`;\nexport default () => null;\n'],
    ['ConsoleViews string', 'import ConsoleViews from "./agent-run/ConsoleViews.jsx";\nconst demo = "<ConsoleViews />";\nexport default () => null;\n'],
    ['ConsoleViews template', 'import ConsoleViews from "./agent-run/ConsoleViews.jsx";\nconst demo = `<ConsoleViews />`;\nexport default () => null;\n'],
    ['quote in template expression', 'import AgentRunLayout from "./agent-run/AgentRunLayout.jsx";\nconst demo = `${"value"} <AgentRunLayout />`;\nexport default () => null;\n'],
    ['direct array-element string', 'import AgentRunLayout from "./agent-run/AgentRunLayout.jsx";\nconst demo = ["<AgentRunLayout />"];\nexport default () => null;\n'],
    ['ConsoleViews array-element string', 'import ConsoleViews from "./agent-run/ConsoleViews.jsx";\nconst demo = ["<ConsoleViews />"];\nexport default () => null;\n'],
    ['direct arrow-return string', 'import AgentRunLayout from "./agent-run/AgentRunLayout.jsx";\nconst example = () => "<AgentRunLayout />";\nexport default () => null;\n'],
    ['ConsoleViews arrow-return string', 'import ConsoleViews from "./agent-run/ConsoleViews.jsx";\nconst example = () => "<ConsoleViews />";\nexport default () => null;\n'],
    ['direct return string', 'import AgentRunLayout from "./agent-run/AgentRunLayout.jsx";\nfunction example() { return "<AgentRunLayout />"; }\nexport default () => null;\n'],
    ['ConsoleViews return string', 'import ConsoleViews from "./agent-run/ConsoleViews.jsx";\nfunction example() { return "<ConsoleViews />"; }\nexport default () => null;\n'],
    ['direct export default string', 'import AgentRunLayout from "./agent-run/AgentRunLayout.jsx";\nexport default "<AgentRunLayout />";\n'],
    ['ConsoleViews export default layoutProps string', 'import ConsoleViews from "./agent-run/ConsoleViews.jsx";\nexport default "<ConsoleViews layoutProps={{ onStartOver: clear }} />";\n'],
    ['direct typeof string', 'import AgentRunLayout from "./agent-run/AgentRunLayout.jsx";\nconst demo = typeof "<AgentRunLayout />";\nexport default () => null;\n'],
    ['ConsoleViews void string', 'import ConsoleViews from "./agent-run/ConsoleViews.jsx";\nconst demo = void "<ConsoleViews />";\nexport default () => null;\n'],
    ['ConsoleViews delete string', 'import ConsoleViews from "./agent-run/ConsoleViews.jsx";\nconst demo = delete "<ConsoleViews />";\nexport default () => null;\n'],
  ]) {
    const r = res(lab(({ app }) => app(() => text)));
    assert.equal(status(r, '24.layout'), 'FAIL', label);
    if (label.includes('layoutProps')) assert.equal(status(r, '25.startover'), 'FAIL', label);
  }
  for (const [label, text, where] of [
    ['direct expression', 'import AgentRunLayout from "./agent-run/AgentRunLayout.jsx";\nexport default () => `${{ nested: true } && <AgentRunLayout agent={{ name: "Pip" }} />}`;\n', 'web/src/App.jsx:2'],
    ['ConsoleViews expression', 'import ConsoleViews from "./agent-run/ConsoleViews.jsx";\nexport default () => `${{ nested: true } && <ConsoleViews />}`;\n', 'web/src/App.jsx:2'],
    ['object lookup on JSX sibling', 'import AgentRunLayout from "./agent-run/AgentRunLayout.jsx";\nexport default ({ tab }) => <><p>The <b>{{ chat: "Chat", history: "Run history" }[tab]}</b> page.</p><AgentRunLayout agent={<span title="Pip" />} other={{ label: `Run ${tab}` }} details={<section className="card"><p>Don\'t lose this</p></section>} /></>;\n', 'web/src/App.jsx:2'],
    ['comment delimiters in array strings', 'import AgentRunLayout from "./agent-run/AgentRunLayout.jsx";\nconst fragments = ["/*", "//"];\nexport default () => <AgentRunLayout />;\n', 'web/src/App.jsx:3'],
  ]) {
    const r = res(lab(({ app }) => app(() => text)));
    assert.equal(status(r, '24.layout'), 'PASS', label);
    assert.equal(rows(r, '24.layout')[0].where, where, label);
  }
});

test('24.layout: an edited wrapper cannot certify itself as a direct kit layout', () => {
  const edited = res(lab(({ w, app }) => {
    w('web/src/agent-run/ConsoleViews.jsx', 'import Layout from "./AgentRunLayout.jsx";\nexport default () => <Layout />;\n// edited\n');
    app(() => 'import ConsoleViews from "./agent-run/ConsoleViews.jsx";\nexport default () => <ConsoleViews />;\n');
  }));
  assert.equal(status(edited, '24.layout'), 'FAIL');
  const goodAlongsideEdited = res(lab(({ w, app }) => {
    w('web/src/agent-run/ConsoleViews.jsx', 'import Layout from "./AgentRunLayout.jsx";\nexport default () => <Layout />;\n// edited\n');
  }));
  assert.equal(rows(goodAlongsideEdited, '24.layout')[0].msg, 'renders the kit AgentRunLayout');
  const small = path.join(TMP, 'vendored-console-LAB');
  const w = (file, text) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); };
  w(path.join(small, 'web/src/agent-run/AgentRunLayout.jsx'), fs.readFileSync(path.join(META, 'shared/agent-run/AgentRunLayout.jsx'), 'utf8'));
  w(path.join(small, 'web/src/agent-run/ConsoleViews.jsx'), 'import Layout from "./AgentRunLayout.jsx";\nexport default () => <Layout />;\n');
  w(path.join(small, 'web/src/App.jsx'), 'import ConsoleViews from "./agent-run/ConsoleViews.jsx";\nexport default () => <ConsoleViews />;\n');
  assert.equal(status(res(small), '24.layout'), 'FAIL', 'a kit-like wrapper is not one of the accepted published layouts');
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

test('25.startover: an onStartOver key in an accepted ConsoleViews/ConsumerViews layoutProps literal passes', () => {
  for (const [view, props] of [['ConsoleViews', '...layoutRest, onStartOver: clear, evidence'], ['ConsumerViews', '...layoutRest, onStartOver']]) {
    const r = res(lab(({ app }) => app(() => `import KitView from './agent-run/${view}.jsx';\nexport default () => <KitView layoutProps={{ ${props} }} />;\n`)));
    assert.equal(status(r, '24.layout'), 'PASS');
    assert.equal(status(r, '25.startover'), 'PASS');
    assert.match(rows(r, '25.startover')[0].msg, new RegExp(`${view} layoutProps`));
  }
  const afterString = res(lab(({ app }) => app(() => `import ConsoleViews from "./agent-run/ConsoleViews.jsx";
const clear = () => {};
export default () => (
  <ConsoleViews layoutProps={{
    note: "excluded, text",
    onStartOver: clear
  }} />
);
`)));
  assert.equal(status(afterString, '25.startover'), 'PASS');
  assert.equal(rows(afterString, '25.startover')[0].where, 'web/src/App.jsx:6');
  for (const props of ['"onStartOver": clear', '["onStartOver"]: clear', 'onStartOver() { clear(); }', '"onStartOver"() { clear(); }', '["onStartOver"]() { clear(); }']) {
    const r = res(lab(({ app }) => app(() => `import ConsoleViews from "./agent-run/ConsoleViews.jsx";\nexport default () => <ConsoleViews layoutProps={{ ${props}, evidence }} />;\n`)));
    assert.equal(status(r, '25.startover'), 'PASS', props);
  }
});

test('25.startover: a ConsoleViews without a start-over key leaves the direct AgentColumn row unchanged', () => {
  const r = res(lab(({ app }) => app((a) => `${a}\nexport const Console = () => <ConsoleViews layoutProps={{ evidence }} />;\n`)));
  assert.deepEqual(rows(r, '25.startover'), rows(GOOD, '25.startover'));
});

test('25.startover: ConsoleViews layoutProps does not accept comments, strings, lookalikes or spreads', () => {
  const cases = [
    ['none', 'evidence'],
    ['comment', '...layoutRest, /* onStartOver: clear */ evidence'],
    ['string value', '...layoutRest, note: "onStartOver: clear"'],
    ['template after escaped interpolation', 'note: `\\${prefix}, onStartOver: clear`, evidence'],
    ['string containing comma', 'note: "excluded, text", evidence'],
    ['key text in an expression', 'enabled: flag ? onStartOver : fallback, evidence'],
    ['regex comma and text', 'pattern: /, onStartOver: clear/, evidence'],
    ['regex escaped bracket', 'pattern: /\\(/, evidence'],
    ['lookalike key', '...layoutRest, notOnStartOver: clear'],
    ['nested key', '...layoutRest, nested: { onStartOver: clear }'],
    ['spread only', '...layoutRest'],
  ];
  for (const [label, props] of cases) {
    const r = res(lab(({ app }) => app(() => `import ConsoleViews from './agent-run/ConsoleViews.jsx';\nexport default () => <ConsoleViews layoutProps={{ ${props} }} />;\n`)));
    assert.equal(status(r, '24.layout'), 'PASS', label);
    assert.equal(status(r, '25.startover'), 'FAIL', label);
  }
  const quotedTag = res(lab(({ app }) => app(() => `import ConsoleViews from './agent-run/ConsoleViews.jsx';\nconst example = '<ConsoleViews layoutProps={{ onStartOver: clear }} />';\nexport default () => null;\n`)));
  assert.equal(status(quotedTag, '25.startover'), 'FAIL');
  const afterRegex = res(lab(({ app }) => app(() => 'import ConsoleViews from "./agent-run/ConsoleViews.jsx";\nexport default () => <ConsoleViews layoutProps={{ pattern: /\\(/, note: `${prefix}, onStartOver: clear`, onStartOver: clear }} />;\n')));
  assert.equal(status(afterRegex, '25.startover'), 'PASS');
});

test('25.startover: an edited ConsoleViews cannot pass through layoutProps', () => {
  const r = res(lab(({ w, app }) => {
    w('web/src/agent-run/ConsoleViews.jsx', 'export default () => null;\n');
    app(() => 'import ConsoleViews from "./agent-run/ConsoleViews.jsx";\nexport default () => <ConsoleViews layoutProps={{ onStartOver: clear }} />;\n');
  }));
  assert.equal(status(r, '24.layout'), 'FAIL');
  assert.equal(status(r, '25.startover'), 'FAIL');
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

test('26.elkjs: a root-only package with the exact pin passes and names package.json', () => {
  const r = res(lab(({ rm, w }) => {
    rm('web/package.json');
    w('package.json', JSON.stringify({ dependencies: { elkjs: '0.12.2' } }));
  }));
  assert.equal(status(r, '26.elkjs'), 'PASS');
  assert.deepEqual(rows(r, '26.elkjs'), [{ status: 'PASS', check: '26.elkjs', msg: 'package.json pins elkjs 0.12.2', where: 'package.json' }]);
});

test('26.elkjs: a root-only package with the wrong version fails and names package.json', () => {
  const r = res(lab(({ rm, w }) => {
    rm('web/package.json');
    w('package.json', JSON.stringify({ dependencies: { elkjs: '^0.12.2' } }));
  }));
  assert.equal(status(r, '26.elkjs'), 'FAIL');
  assert.equal(rows(r, '26.elkjs')[0].msg, 'package.json must pin "elkjs": "0.12.2" exactly (has "^0.12.2")');
  assert.equal(rows(r, '26.elkjs')[0].where, 'package.json');
});

test('26.elkjs: web/package.json wins when both files exist', () => {
  const goodWeb = res(lab(({ w }) => w('package.json', JSON.stringify({ dependencies: { elkjs: '^0.11.0' } }))));
  assert.deepEqual(rows(goodWeb, '26.elkjs'), [{ status: 'PASS', check: '26.elkjs', msg: 'web/package.json pins elkjs 0.12.2', where: 'web/package.json' }]);
  const badWeb = res(lab(({ w }) => {
    w('package.json', JSON.stringify({ dependencies: { elkjs: '0.12.2' } }));
    w('web/package.json', JSON.stringify({ dependencies: { elkjs: '^0.12.2' } }));
  }));
  assert.equal(status(badWeb, '26.elkjs'), 'FAIL');
  assert.equal(rows(badWeb, '26.elkjs')[0].msg, 'web/package.json must pin "elkjs": "0.12.2" exactly (has "^0.12.2")');
  assert.equal(rows(badWeb, '26.elkjs')[0].where, 'web/package.json');
});

test('26.elkjs: with neither package file the root fallback reports none', () => {
  const r = res(lab(({ rm }) => rm('web/package.json')));
  assert.deepEqual(rows(r, '26.elkjs'), [{ status: 'FAIL', check: '26.elkjs', msg: 'package.json must pin "elkjs": "0.12.2" exactly (has none)', where: 'package.json' }]);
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
  // Isolate the intended missing-kit failure: this advisory lab renders Console,
  // rather than also tripping criterion 29, which is not under test here.
  const bad = lab(({ rm, app }) => {
    rm('web/src/top-menu/pageScroll.js');
    app(() => 'import ConsoleViews from "./agent-run/ConsoleViews.jsx";\nexport default () => <ConsoleViews />;\n');
  }, 'bad-LAB');
  const out = [];
  const log = (s) => out.push(s);
  const list = path.join(TMP, 'enforced.txt');
  fs.writeFileSync(list, '# none\n');
  assert.equal(main(['--lab', bad, '--enforced', list], log), 0);
  assert.equal(main(['--lab', bad, '--enforce'], log), 1);
  assert.equal(main(['--lab', GOOD.dir, '--enforced', list], log), 0, '29.console is advisory by default');
  assert.equal(main(['--lab', GOOD.dir, '--enforce'], log), 1, '--enforce holds a ConsoleViews-only failure');
  const consoleFixture = 'import ConsoleViews from "./agent-run/ConsoleViews.jsx";\nimport EvidenceColumn from "./agent-run/EvidenceColumn.jsx";\nconst evidence = <EvidenceColumn onSelect={() => {}} />;\nexport default () => <ConsoleViews evidence={evidence} layoutProps={{ onStartOver: () => {} }} />;\n';
  // A working-tree Console integration has no committed pin history yet. Build
  // one temporary snapshot with every current shared byte for both fixture and
  // version detection. Include every fixture kit dependency (including top-menu),
  // so a valid Console cannot trip unrelated vendoring or cursor failures. Mixing
  // HEAD's layout checks with this kit gives a false result, and copying an
  // uncommitted test alone must not whitewash it either.
  const consoleSnapshot = path.join(TMP, 'console-snapshot');
  fs.mkdirSync(consoleSnapshot);
  execFileSync('git', ['--work-tree', consoleSnapshot, 'checkout', 'HEAD', '--', 'shared'], { cwd: META, stdio: 'ignore' });
  for (const pkg of ['agent-run', 'evidence', 'diagram-kit', 'top-menu']) {
    const files = fs.readdirSync(path.join(META, 'shared', pkg), { recursive: true }).filter((file) => fs.statSync(path.join(META, 'shared', pkg, file)).isFile());
    for (const file of files) {
      const to = path.join(consoleSnapshot, 'shared', pkg, file); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(path.join(META, 'shared', pkg, file), to);
    }
  }
  const consoleFixtureDir = lab(({ app }) => app(() => consoleFixture));
  // Its kit comes from this working tree too; no check mixes an older fixture
  // with newer checker code and kit bytes.
  for (const pkg of ['agent-run', 'evidence', 'diagram-kit', 'top-menu']) {
    fs.rmSync(path.join(consoleFixtureDir, 'web/src', pkg), { recursive: true, force: true });
    fs.cpSync(path.join(META, 'shared', pkg), path.join(consoleFixtureDir, 'web/src', pkg), { recursive: true });
  }
  for (const pin of ['agent-run/agent-run.sha256', 'diagram-kit/diagram-kit.sha256']) {
    fs.copyFileSync(path.join(META, 'shared', pin), path.join(consoleSnapshot, 'shared', pin));
  }
  const consoleHistory = makeHistory(consoleSnapshot);
  const consoleGood = checkLab(consoleFixtureDir, { meta: consoleSnapshot, history: consoleHistory });
  const consoleFailures = Object.values(consoleGood.criteria).flatMap((criterion) => criterion.rows).filter((row) => row.status === 'FAIL');
  assert.deepEqual(consoleFailures, [], 'the valid Console fixture must not carry an unrelated checker failure');
  assert.equal(main(['--lab', consoleGood.dir, '--enforce'], log), 0, `25.startover accepts the kit Console flow with explicit evidence and layoutProps: ${out.slice(-12).join('\n')}`);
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

test('vendored means equal bytes for pinned kit files too: an edited AgentColumn.jsx is scanned as lab code, the vendored one is not', () => {
  const chord = '\nexport function LabTweak() { useTwoButtonScroll(); return null; }\n';
  const edited = res(lab(({ dir }) => fs.appendFileSync(path.join(dir, 'web/src/agent-run/AgentColumn.jsx'), chord)));
  assert.ok(rows(edited, '27.gesture').some((r) => r.status === 'FAIL' && /agent-run\/AgentColumn\.jsx/.test(r.where || '')), JSON.stringify(rows(edited, '27.gesture')));
  // A lab file in the kit folder that no pin names was always scanned; the byte-identical kit stays out.
  const own = res(lab(({ w }) => w('web/src/agent-run/LabX.jsx', `export default function LabX() { return null; }${chord}`)));
  assert.ok(rows(own, '27.gesture').some((r) => r.status === 'FAIL' && /agent-run\/LabX\.jsx/.test(r.where || '')));
  assert.equal(status(GOOD, '27.gesture'), 'PASS');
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

// ---------- criterion 28, one top menu ----------
// A throwaway meta repo whose shared/top-menu has ShellBar.jsx (the marker), so these run whether or not ShellBar is on main.
const META28 = path.join(TMP, 'meta28');
const TM28 = { 'ShellBar.jsx': 'import TopMenu from "./TopMenu.jsx";\nexport default function ShellBar(p) { return <TopMenu {...p} />; }\n', 'TopMenu.jsx': 'export default function TopMenu() { return null; }\n',
  'ReleaseNotes.jsx': 'export default () => null;\n', 'pageScroll.js': 'export const installPageScroll = () => () => {};\n', 'top-menu.css': '.top-menu { display: flex; }\n' };
const SHEET28 = '.shell-bar .tbtn { color: var(--on-box); }\n.page { margin: 0; }\n';
{
  const git = (...a) => execFileSync('git', ['-C', META28, ...a], { stdio: 'ignore' });
  fs.mkdirSync(path.join(META28, 'shared', 'top-menu'), { recursive: true });
  fs.writeFileSync(path.join(META28, 'shared', 'standalone-ui.css'), SHEET28);
  fs.mkdirSync(path.join(META28, 'shared', 'verify-mark'), { recursive: true });
  fs.writeFileSync(path.join(META28, 'shared', 'verify-mark', 'VerifyMark.css'), '.top-menu .verify__badge { gap: 0; }\n');
  const crypto = await import('node:crypto');
  let pin = '';
  for (const [n, t] of Object.entries(TM28)) {
    fs.writeFileSync(path.join(META28, 'shared', 'top-menu', n), t);
    pin += `${crypto.createHash('sha256').update(t).digest('hex')}  ${n}\n`;
  }
  fs.writeFileSync(path.join(META28, 'shared', 'top-menu', 'top-menu.sha256'), pin);
  git('init', '-q');
  git('add', '.');
  git('-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-q', '-m', 'meta with ShellBar');
}
const HISTORY28 = makeHistory(META28);
import * as crypto28 from 'node:crypto';
const require28crypto = () => crypto28;
const BAR = `import ShellBar from "./top-menu/ShellBar.jsx";
export default function App({ s }) {
  return <ShellBar brand={{ mark: "HI", name: "HITL" }} nav={s.nav} mode={s.mode} theme={s.theme} />;
}
`;
function lab28(edit = () => {}, name = `bar-${(n += 1)}-LAB`) {
  const dir = path.join(TMP, name);
  const w = (rel, text) => { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.writeFileSync(path.join(dir, rel), text); };
  for (const [f, t] of Object.entries(TM28)) w(`web/src/top-menu/${f}`, t);
  w('web/src/App.jsx', BAR);
  w('web/src/styles/standalone-ui.css', SHEET28);
  w('web/src/app.css', '.page { padding: 1rem; }\n.popover-card { margin: 0; }\n.sheet-music { margin: 0; }\n');
  edit({ dir, w, app: (f) => w('web/src/App.jsx', f(BAR)) });
  return checkLab(dir, { meta: META28, history: HISTORY28 });
}
const c28 = (r) => r.criteria['28'];

test('28: N/A until the lab vendors ShellBar.jsx; a lab that meets it passes', () => {
  assert.equal(c28(GOOD).status, 'N/A');
  const good = lab28();
  assert.equal(c28(good).status, 'PASS', JSON.stringify(c28(good).rows.filter((x) => x.status !== 'PASS')));
});

test('28.kit: an edited or missing top-menu file fails', () => {
  const edited = lab28(({ dir }) => fs.appendFileSync(path.join(dir, 'web/src/top-menu/TopMenu.jsx'), '// tweak\n'));
  assert.equal(status(edited, '28.kit'), 'FAIL');
  assert.match(rows(edited, '28.kit')[0].msg, /TopMenu\.jsx differs/);
  const missing = lab28(({ dir }) => fs.rmSync(path.join(dir, 'web/src/top-menu/ReleaseNotes.jsx')));
  assert.equal(status(missing, '28.kit'), 'FAIL');
  assert.match(rows(missing, '28.kit')[0].msg, /ReleaseNotes\.jsx missing/);
});

test('28.bar: no ShellBar fails; rendering TopMenu directly fails', () => {
  assert.equal(status(lab28(({ app }) => app((a) => a.replace('<ShellBar ', '<header '))), '28.bar'), 'FAIL');
  const direct = lab28(({ app }) => app((a) => `import TopMenu from "./top-menu/TopMenu.jsx";\n${a}export const Old = () => <TopMenu mode={null} />;\n`));
  assert.equal(status(direct, '28.bar'), 'FAIL');
  assert.deepEqual(rows(direct, '28.bar').filter((x) => x.status === 'FAIL').map((x) => x.where), ['web/src/App.jsx:6']);
  // a tag named only in a comment is not rendered
  const commented = lab28(({ app }) => app((a) => `import TopMenu from "./top-menu/TopMenu.jsx";\n// was <TopMenu/>; we wrap <ShellBar> now\n/* <TopMenu mode={x} /> */\n${a}`));
  assert.equal(status(commented, '28.bar'), 'PASS');
  assert.equal(status(commented, '28.extra'), 'PASS');
});

test('28.bar: a lab that draws its views with the kit ConsumerViews draws the bar through it (criterion 29, 4b)', () => {
  const CV_APP = `import ConsumerViews from "./agent-run/ConsumerViews.jsx";
export default function App({ s }) {
  return <ConsumerViews labId="/x/" shellBar={{ brand: { mark: "HI", name: "HITL" }, mode: s.mode, theme: s.theme }} agent={s.agent} />;
}
`;
  const kit = ({ w }) => { w('web/src/agent-run/AgentColumn.jsx', 'export default function AgentColumn() { return null; }\n'); w('web/src/agent-run/ConsumerViews.jsx', 'export default function ConsumerViews() { return null; }\n'); };
  const viaViews = lab28((x) => { kit(x); x.app(() => CV_APP); });
  assert.equal(status(viaViews, '28.bar'), 'PASS', JSON.stringify(rows(viaViews, '28.bar')));
  assert.match(rows(viaViews, '28.bar')[0].msg, /kit views.*ShellBar/);
  // a lab's own ConsumerViews (not the kit's file) does not count
  const own = lab28((x) => { kit(x); x.app(() => CV_APP.replace('./agent-run/ConsumerViews.jsx', './views/ConsumerViews.jsx')); x.w('web/src/views/ConsumerViews.jsx', 'export default () => null;\n'); });
  assert.equal(status(own, '28.bar'), 'FAIL');
  // a lab that draws ConsumerViews AND its own ShellBar has two bars (4b review item 15)
  const both = lab28((x) => { kit(x); x.app(() => `import ShellBar from "./top-menu/ShellBar.jsx";\n${CV_APP}export const Extra = () => <ShellBar brand={{ mark: "X", name: "X" }} />;\n`); });
  assert.equal(status(both, '28.bar'), 'FAIL');
  assert.match(rows(both, '28.bar').find((r) => r.status === 'FAIL').msg, /second bar|already draws/);
  // ConsoleViews owns the same single kit bar; recognizing it never permits a second one.
  const consoleApp = CV_APP.replaceAll('ConsumerViews', 'ConsoleViews');
  const consoleKit = (x) => { kit(x); x.w('web/src/agent-run/ConsoleViews.jsx', 'export default function ConsoleViews() { return null; }\n'); };
  const viaConsole = lab28((x) => { consoleKit(x); x.app(() => consoleApp); });
  assert.equal(status(viaConsole, '28.bar'), 'PASS');
  assert.match(rows(viaConsole, '28.bar')[0].msg, /kit views/);
  const consoleBoth = lab28((x) => { consoleKit(x); x.app(() => `import ShellBar from "./top-menu/ShellBar.jsx";\n${consoleApp}export const Extra = () => <ShellBar brand={{ mark: "X", name: "X" }} />;\n`); });
  assert.equal(status(consoleBoth, '28.bar'), 'FAIL');
  assert.match(rows(consoleBoth, '28.bar').find((r) => r.status === 'FAIL').msg, /second bar|already draws/);
  // An explicit external header suppresses the kit bar, so the surrounding lab must supply it.
  const externalView = consoleApp.replace('<ConsoleViews ', '<ConsoleViews externalHeader onViewChange={s.publish} ');
  const external = lab28((x) => { consoleKit(x); x.app(() => `import ShellBar from "./top-menu/ShellBar.jsx";\n${externalView}export const Header = ({ s }) => <ShellBar brand={{ mark: "X", name: "X" }} />;\n`); });
  assert.equal(status(external, '28.bar'), 'PASS', JSON.stringify(rows(external, '28.bar')));
  const externalWithoutBar = lab28((x) => { consoleKit(x); x.app(() => externalView); });
  assert.equal(status(externalWithoutBar, '28.bar'), 'FAIL');
  // Explicit false retains the normal internal bar.
  const internal = lab28((x) => { consoleKit(x); x.app(() => consoleApp.replace('<ConsoleViews ', '<ConsoleViews externalHeader={false} ')); });
  assert.equal(status(internal, '28.bar'), 'PASS');
});

test('28.extra: an allowlisted extra passes; a banned, unlisted, select or primary extra fails; children fail', () => {
  const withExtra = (v) => lab28(({ app }) => app((a) => a.replace('theme={s.theme}', `theme={s.theme} extra={${v}}`)));
  assert.equal(status(withExtra('{ node: <WorkspaceSwitch value={s.ws} />, sheet: <WorkspaceSwitch sheet /> }'), '28.extra'), 'PASS');
  // the consumer view switch (criterion 29, 4b) is an allowlisted extra
  assert.equal(status(withExtra('{ node: <ViewSwitch details={s.d} onSwitch={s.go} />, sheet: <ViewSwitch sheet details={s.d} onSwitch={s.go} /> }'), '28.extra'), 'PASS');
  for (const [v, re] of [['<ShelfLink />', /ShelfLink> is banned/], ['<StoryToggle prefix="x" />', /StoryToggle> is banned/], ['<SpeedPicker />', /not an allowlisted extra/],
    ['<select value={s.v} />', /native <select>/], ['<button className="btn primary">Go</button>', /primary class/]]) {
    const r = withExtra(v);
    assert.equal(status(r, '28.extra'), 'FAIL', v);
    assert.match(rows(r, '28.extra').find((x) => x.status === 'FAIL').msg, re);
  }
  assert.equal(status(withExtra('s.extra'), '28.extra'), 'NOTE');
  // attributes after an arrow, nested JSX and a comparison are read correctly
  assert.match(rows(withExtra('<WorkspaceSwitch onChange={(v) => s.set(v)} className="btn primary" />'), '28.extra')[0].msg, /primary class/);
  assert.match(rows(withExtra('<WorkspaceField label={<ShelfLink />} />'), '28.extra')[0].msg, /ShelfLink> is banned/);
  assert.equal(status(withExtra('s.n<s.max && <WorkspaceSwitch />'), '28.extra'), 'PASS');
  // one extra: two different allowlisted controls fail; the same one in node and sheet passes
  assert.match(rows(withExtra('<><WorkspaceSwitch /><WorkspaceField /></>'), '28.extra')[0].msg, /one extra/);
  // an empty close tag is not children
  assert.equal(status(lab28(({ app }) => app((a) => a.replace('theme={s.theme} />', 'theme={s.theme}></ShellBar>'))), '28.extra'), 'PASS');
  const kids = lab28(({ app }) => app((a) => a.replace('theme={s.theme} />', 'theme={s.theme}><nav>Tabs</nav></ShellBar>')));
  assert.match(rows(kids, '28.extra').find((x) => x.status === 'FAIL').msg, /ShellBar has children/);
});

test('28.css: lab CSS on the bar fails with file:line; generic names and the shared sheet copy do not', () => {
  const r = lab28(({ w }) => w('web/src/app.css', '.page { padding: 1rem; }\n\n.shell-bar--std { background: red; }\n.top-menu__row .tbtn--icon { gap: 0; }\n.sheet { top: 0; }\n'));
  const hits = rows(r, '28.css').filter((x) => x.status === 'FAIL');
  assert.deepEqual(hits.map((x) => x.where), ['web/src/app.css:3', 'web/src/app.css:4', 'web/src/app.css:5']);
  // .popover-card, .sheet-music and the byte-equal copy of the shared sheet (which styles .shell-bar .tbtn) pass
  assert.equal(status(lab28(), '28.css'), 'PASS');
  // an edited copy of the sheet is the lab's own CSS
  assert.equal(status(lab28(({ w }) => w('web/src/styles/standalone-ui.css', `${SHEET28}/* lab tweak */\n`)), '28.css'), 'FAIL');
});

test('28: comment markers inside strings do not hide tags', () => {
  const r = lab28(({ app }) => app((a) => `import TopMenu from "./top-menu/TopMenu.jsx";\nconst glob = "web/src/*";\nconst cdn = "//cdn.example/x"; const T = () => <TopMenu />;\n/** doc */\n${a}`));
  assert.deepEqual(rows(r, '28.bar').filter((x) => x.status === 'FAIL').map((x) => x.where), ['web/src/App.jsx:3']);
});

test('28.theme: a second theme control fails; a handler named toggleTheme does not', () => {
  const r = lab28(({ w }) => w('web/src/Theme.jsx', 'export function ThemeToggle() { return <button data-testid="theme-toggle" />; }\n'));
  assert.equal(status(r, '28.theme'), 'FAIL');
  assert.match(rows(r, '28.theme')[0].where, /web\/src\/Theme\.jsx:1/);
  assert.equal(status(lab28(({ w }) => w('web/src/theme.js', 'export const toggleTheme = (t) => t;\n')), '28.theme'), 'PASS');
});

test('28 vendored files: an older accepted kit, an older shared sheet and a vendored shared sheet elsewhere are not lab code', () => {
  // a second meta commit changes ShellBar.jsx, the shared sheet and VerifyMark.css; a lab on the first versions still passes
  const git = (...a) => execFileSync('git', ['-C', META28, ...a], { stdio: 'ignore' });
  const old = Object.fromEntries(['ShellBar.jsx'].map((f) => [f, fs.readFileSync(path.join(META28, 'shared/top-menu', f), 'utf8')]));
  const oldSheet = fs.readFileSync(path.join(META28, 'shared/standalone-ui.css'), 'utf8');
  const oldVm = fs.readFileSync(path.join(META28, 'shared/verify-mark/VerifyMark.css'), 'utf8');
  fs.writeFileSync(path.join(META28, 'shared/top-menu/ShellBar.jsx'), `${old['ShellBar.jsx']}// v2\n`);
  fs.writeFileSync(path.join(META28, 'shared/standalone-ui.css'), `${oldSheet}.sheet { top: 1px; }\n`);
  fs.writeFileSync(path.join(META28, 'shared/verify-mark/VerifyMark.css'), `${oldVm}/* v2 */\n`);
  const crypto = require28crypto();
  const pin = Object.keys(TM28).map((n) => `${crypto.createHash('sha256').update(fs.readFileSync(path.join(META28, 'shared/top-menu', n))).digest('hex')}  ${n}`).join('\n');
  fs.writeFileSync(path.join(META28, 'shared/top-menu/top-menu.sha256'), `${pin}\n`);
  git('add', '.');
  git('-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-q', '-m', 'v2');
  const hist = makeHistory(META28);
  const dir = path.join(TMP, 'bar-old-LAB');
  const w = (rel, text) => { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.writeFileSync(path.join(dir, rel), text); };
  // the kit's own ShellBar renders TopMenu; at the old version it must still count as vendored
  for (const [f, t] of Object.entries(TM28)) w(`web/src/top-menu/${f}`, f === 'ShellBar.jsx' ? `${t}// lab edit\n` : t);
  w('web/src/App.jsx', BAR);
  w('web/src/styles/standalone-ui.css', oldSheet);
  w('web/src/components/VerifyMark.css', oldVm);
  const r = checkLab(dir, { meta: META28, history: hist });
  assert.equal(c28(r).status, 'FAIL', 'the hand-written ShellBar is not a kit version');
  w('web/src/top-menu/ShellBar.jsx', old['ShellBar.jsx']);
  const r2 = checkLab(dir, { meta: META28, history: hist });
  assert.equal(c28(r2).status, 'PASS', JSON.stringify(c28(r2).rows.filter((x) => x.status !== 'PASS')));
});

test('28: the meta checkout without ShellBar.jsx cannot pass a ShellBar lab', () => {
  const noMark = path.join(TMP, 'meta-no-mark');
  fs.mkdirSync(path.join(noMark, 'shared', 'top-menu'), { recursive: true });
  fs.copyFileSync(path.join(META28, 'shared', 'top-menu', 'top-menu.sha256'), path.join(noMark, 'shared', 'top-menu', 'top-menu.sha256'));
  const dir = path.join(TMP, 'bar-nomark-LAB');
  for (const [f, t] of Object.entries(TM28)) { fs.mkdirSync(path.join(dir, 'web/src/top-menu'), { recursive: true }); fs.writeFileSync(path.join(dir, 'web/src/top-menu', f), t); }
  fs.writeFileSync(path.join(dir, 'web/src/App.jsx'), BAR);
  const r = checkLab(dir, { meta: noMark, history: makeHistory(noMark) });
  assert.match(rows(r, '28.kit')[0].msg, /ShellBar\.jsx is not in this meta checkout/);
});
