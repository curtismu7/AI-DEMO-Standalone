// P9 on a page with no primary action: a notice's own recovery button (Dismiss, Try again) is not a page action.
// The app shell renders the notices on every page, so counting their buttons made each read-only page drift with
// "button(s) but none is the primary action" (privilege-model-armor-LAB Agent/Stories/Limits, 2026-12-05).
// A notice is a non-landmark element with class "notice" or role alert/status that holds exactly one button.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runCheck } from '../scripts/check-ui-patterns.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CANON = path.resolve(HERE, '..', 'shared', 'standalone-ui.css');

const INDEX = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Notice fixture</title></head>
<body><div id="root"></div><script type="module" src="/src/main.jsx"></script></body>
</html>
`;
const MAIN = `import { createRoot } from "react-dom/client";
import App from "./App";
import "./standalone-ui.css";

createRoot(document.getElementById("root")).render(<App />);
`;
const NOTICE = `export function Notice({ tone = "info", children, action }) {
  return (
    <div className="notice" data-tone={tone} role={tone === "error" ? "alert" : "status"}>
      <div className="notice__body">{children}</div>
      {action && <span className="notice__act">{action}</span>}
    </div>
  );
}
`;
const APP = `import { useState } from "react";
import { Notice } from "./Notice";
import Run from "./pages/Run";
import Read from "./pages/Read";

export default function App() {
  const [tab, setTab] = useState("run");
  const [forgotten, setForgotten] = useState(false);
  const [error, setError] = useState(null);
  return (
    <div className="app">
      <header className="shell-bar">
        <span className="shell-bar__title">Notice fixture</span>
        <nav>
          <a href="#run" aria-current={tab === "run" ? "page" : undefined} onClick={() => setTab("run")}>Run</a>
          <a href="#read" aria-current={tab === "read" ? "page" : undefined} onClick={() => setTab("read")}>Read</a>
        </nav>
      </header>
      <main className="page">
        {forgotten && (
          <div className="reset-note" role="status">
            <p>The server forgot this workspace.</p>
            <button type="button" onClick={() => setForgotten(false)}>Dismiss</button>
          </div>
        )}
        {error && (
          <Notice tone="error" action={<button type="button" onClick={() => setError(null)}>Try again</button>}>
            Could not load the lab.
          </Notice>
        )}
        {tab === "run" && <Run />}
        {tab === "read" && <Read />}
      </main>
    </div>
  );
}
`;
const RUN = `export default function Run() {
  return (
    <section>
      <h2>Run</h2>
      <button type="button" className="primary">Run the story</button>
    </section>
  );
}
`;
const READ = `export default function Read() {
  return (
    <section>
      <h2>Read</h2>
      <p>Read-only: nothing on this page moves the story.</p>
    </section>
  );
}
`;

/** P9 row per page id for the fixture, with `edits` (file -> fn of its text) applied. */
function judge(edits = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'uinotice-'));
  const app = path.join(dir, 'notice-lab');
  const files = { 'index.html': INDEX, 'src/main.jsx': MAIN, 'src/Notice.jsx': NOTICE, 'src/App.jsx': APP, 'src/pages/Run.jsx': RUN, 'src/pages/Read.jsx': READ };
  try {
    for (const [rel, text] of Object.entries(files)) {
      const p = path.join(app, 'web', rel);
      fs.mkdirSync(path.dirname(p), { recursive: true });
      const out = edits[rel] ? edits[rel](text) : text;
      if (edits[rel]) assert.notEqual(out, text, `edit of ${rel} changed nothing`);
      fs.writeFileSync(p, out);
    }
    fs.copyFileSync(CANON, path.join(app, 'web', 'src', 'standalone-ui.css'));
    const res = runCheck({ appDirs: [app], allowlist: [], canonicalCss: CANON });
    return Object.fromEntries(res.pages.map((p) => [p.id, p.results.find((r) => r.rule === 'P9')]));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
const replaceOnce = (from, to) => (s) => {
  assert.ok(s.includes(from), `fixture does not contain ${JSON.stringify(from)}`);
  return s.replace(from, to);
};

test('a read-only page is not drifted by the notices\' own buttons (role=status Dismiss, .notice Try again)', () => {
  const r = judge();
  assert.deepEqual(Object.keys(r).sort(), ['read', 'run']);
  assert.equal(r.run.status, 'PASS', r.run.detail);
  assert.equal(r.read.status, 'INFO', r.read.detail);
});

test('a role=alert live region\'s button is a notice button too', () => {
  const r = judge({ 'src/App.jsx': replaceOnce('<div className="reset-note" role="status">', '<div className="field-error" role="alert">') });
  assert.equal(r.read.status, 'INFO', r.read.detail);
});

test('a role written as an expression is read (no notice class)', () => {
  const r = judge({ 'src/Notice.jsx': replaceOnce('<div className="notice" data-tone={tone}', '<div className="box" data-tone={tone}') });
  assert.equal(r.read.status, 'INFO', r.read.detail);
});

test('a region with two buttons is page content, not a notice (Approve / Deny)', () => {
  const r = judge({ 'src/App.jsx': replaceOnce('<button type="button" onClick={() => setForgotten(false)}>Dismiss</button>', '<button type="button">Approve</button>\n            <button type="button">Deny</button>') });
  assert.equal(r.read.status, 'DRIFT', r.read.detail);
  assert.match(r.read.detail, /^2 button/);
});

test('a form or section with a status role is page content', () => {
  for (const tag of ['form', 'section']) {
    const r = judge({ 'src/pages/Read.jsx': replaceOnce('<p>Read-only', `<${tag} role="status"><button type="submit">Save</button></${tag}>\n      <p>Read-only`) });
    assert.equal(r.read.status, 'DRIFT', `${tag}: ${r.read.detail}`);
  }
});

test('a real page button with no primary still drifts', () => {
  const r = judge({ 'src/pages/Read.jsx': replaceOnce('<p>Read-only', '<button type="button">Export</button>\n      <p>Read-only') });
  assert.equal(r.read.status, 'DRIFT', r.read.detail);
  assert.match(r.read.detail, /none is the primary action/);
  assert.match(r.read.detail, /^1 button/, 'only the page button is counted, not the notice buttons');
});

test('a button outside any notice in the shell\'s main content still counts', () => {
  const r = judge({ 'src/App.jsx': replaceOnce('<div className="reset-note" role="status">', '<div className="reset-note">') });
  assert.equal(r.read.status, 'DRIFT', r.read.detail);
});
