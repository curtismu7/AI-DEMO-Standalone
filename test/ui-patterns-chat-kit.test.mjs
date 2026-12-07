// P9 and the family chat kit (rule 31): the shared chat panel's composer is the interface's
// primary action, so a page whose only non-vendored buttons are the kit's starters + Send has
// exactly one primary — the Send — and must not fail P9's "no primary action" branch. The kit
// is vendored byte-for-byte (chat-agent/ChatPanel.jsx), so a Send/starter mark counts only when
// it comes from that imported file. A lab that adds its own button to that page WITHOUT a primary
// of its own still fails: the escape hatch is for the kit's composer, not for lab-owned buttons.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runCheck } from '../scripts/check-ui-patterns.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REACT = path.join(HERE, 'fixtures', 'ui-patterns', 'clean-react');
const SHARED = path.join(HERE, '..', 'shared');

const CHAT_DIR = path.join(SHARED, 'chat-agent');

/** A lab whose Home page mounts the vendored chat panel above the fixture's own content.
 *  `homeEdits` maps Home.jsx text -> text, to vary the page under test. */
function chatLab(homeEdits = (s) => s) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'chatkit-'));
  const lab = path.join(root, 'chat-lab');
  fs.cpSync(REACT, lab, { recursive: true });
  const src = path.join(lab, 'web', 'src');
  fs.cpSync(CHAT_DIR, path.join(src, 'chat-agent'), { recursive: true });
  // The chat replaces the page's own primary: the fixture Home keeps its Run button unless
  // the caller's edit removes it — the default here drops it, the kit's Send is the only action.
  const home = path.join(src, 'pages', 'Home.jsx');
  let text = fs.readFileSync(home, 'utf8').replace('<button type="button" className="primary">Run</button>',
    '<ChatPanel mode="mock" starters={["a"]} note={{ mock: "SIMULATED." }} onSend={() => {}} />');
  text = `import ChatPanel from "../chat-agent/ChatPanel";\n` + homeEdits(text);
  fs.writeFileSync(home, text);
  return lab;
}

function p9For(lab) {
  const res = runCheck({ appDirs: [lab], allowlist: [], canonicalCss: path.join(SHARED, 'standalone-ui.css') });
  const page = res.pages.find((p) => p.id === 'home');
  assert.ok(page, 'home page not discovered');
  return page.results.find((r) => r.rule === 'P9');
}

test('P9: a page whose only action buttons are the chat kit composer passes (the Send is the primary)', () => {
  const p9 = p9For(chatLab());
  assert.equal(p9.status, 'PASS', `expected PASS, got ${p9.status}: ${p9.detail}`);
});

test('P9: a lab-owned button cannot forge the kit marks without importing the kit', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'chatkit-forgery-'));
  const lab = path.join(root, 'forgery-lab');
  fs.cpSync(REACT, lab, { recursive: true });
  const home = path.join(lab, 'web', 'src', 'pages', 'Home.jsx');
  const src = fs.readFileSync(home, 'utf8');
  assert.ok(src.includes('<button type="button" className="primary">Run</button>'), 'fixture Run button changed');
  fs.writeFileSync(home, src.replace('<button type="button" className="primary">Run</button>',
    '<button type="button" data-testid="chat-send" className="chat-agent__starter">Send</button>'));
  const p9 = p9For(lab);
  assert.equal(p9.status, 'DRIFT', `expected DRIFT, got ${p9.status}: ${p9.detail}`);
});

// The following two are regression boundary pins, not failing-first mutants: both already
// drifted before the kit exemption. They prove the exemption does not weaken ordinary P9 rules.
test('P9: the kit exemption does not launder a lab button without a primary into a pass', () => {
  // Add a plain (non-primary) lab button next to the chat: the page now has a lab action with
  // no primary anywhere — the kit's Send covers the composer, not the lab's own button.
  const p9 = p9For(chatLab((s) => s.replace('<p>{HINT} {SHORT.join(",")}</p>',
    '<p>{HINT} {SHORT.join(",")}</p><button type="button">Clear</button>')));
  assert.equal(p9.status, 'DRIFT', `expected DRIFT, got ${p9.status}: ${p9.detail}`);
});

test('P9: two lab primaries beside the chat still fail (the kit does not multiply primaries)', () => {
  const p9 = p9For(chatLab((s) => s.replace('<p>{HINT} {SHORT.join(",")}</p>',
    '<p>{HINT} {SHORT.join(",")}</p><button type="button" className="primary">Run</button><button type="button" className="primary">Run too</button>')));
  assert.equal(p9.status, 'DRIFT', `expected DRIFT, got ${p9.status}: ${p9.detail}`);
});
