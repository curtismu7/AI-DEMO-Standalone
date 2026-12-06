import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { classifyFile, classifyLab, scanFleet, main } from '../scripts/check-chat-agents.mjs';

const mk = (files) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'chat-guard-'));
  for (const [rel, text] of Object.entries(files)) {
    const p = path.join(root, rel);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, text);
  }
  return root;
};

test('classifyFile: the segment rule never calls /api/agent-graph a chat caller', () => {
  assert.equal(classifyFile('x.jsx', `fetch("/api/agent-graph?q=1")`).callsChat, false);
  assert.equal(classifyFile('x.jsx', `fetch("/api/agentcore-console")`).callsChat, false);
  assert.equal(classifyFile('x.jsx', `post("/api/agent", {message})`).callsChat, true);
  assert.equal(classifyFile('x.jsx', `post("/api/chat/meta")`).callsChat, true);
  assert.equal(classifyFile('x.jsx', `post('/api/chat?full=1')`).callsChat, true);
});

test('classifyFile: an api helper that calls but does not compose is never a finding', () => {
  const f = classifyFile('api.js', `export const postAgent = (m) => call("POST", "/api/agent", { message: m });`);
  assert.equal(f.callsChat, true);
  assert.equal(f.handRolled, false);
});

test('classifyFile: textarea + chat call without the kit is hand-rolled', () => {
  const f = classifyFile('Chat.jsx', `import { useState } from "react";
export default () => <form><textarea/><button onSubmit={() => fetch("/api/chat", {method:"POST"})}/></form>;`);
  assert.equal(f.handRolled, true);
});

test('classifyFile: importing the kit or the panel clears the finding', () => {
  const a = classifyFile('Tab.jsx', `import AgentColumn from './agent-run/AgentColumn.jsx';
export default () => <form><textarea onSubmit={() => post("/api/agent")}/></form>;`);
  assert.equal(a.handRolled, false);
  const b = classifyFile('Tab.jsx', `import ChatPanel from './chat-agent/ChatPanel.jsx';
export default () => <form><textarea onSubmit={() => post("/api/chat")}/></form>;`);
  assert.equal(b.handRolled, false);
});

test('classifyLab: tests never count as the chat', () => {
  const dir = mk({ 'web/src/test/chat.test.jsx': `expect(post("/api/chat")).toBeDefined();` });
  assert.equal(classifyLab(dir).hasChat, false);
});

test('classifyLab: kit lab with evidence column and no extra composer is kit', () => {
  const dir = mk({
    'web/src/agent-run/AgentColumn.jsx': 'export default () => null;',
    'web/src/AgentRunTab.jsx': `import AgentColumn from './agent-run/AgentColumn.jsx';
export default () => <form><textarea onSubmit={() => post("/api/agent")}/></form>;`,
  });
  assert.equal(classifyLab(dir).status, 'kit');
});

test('classifyLab: a second hand-rolled composer beside the kit is kit-plus-extra', () => {
  const dir = mk({
    'web/src/agent-run/AgentColumn.jsx': 'export default () => null;',
    'web/src/AgentRunTab.jsx': `import AgentColumn from './agent-run/AgentColumn.jsx'; export default () => <AgentColumn/>;`,
    'web/src/components/ChatDrawer.jsx': `export default () => <textarea onChange={() => fetch("/api/chat", {method:"POST"})}/>;`,
  });
  assert.equal(classifyLab(dir).status, 'kit-plus-extra');
});

test('scanFleet: a hand-rolled chat fails unless allowlisted, and the reason is kept', () => {
  const root = mk({
    'hand-rolled-LAB/web/src/components/Chat.jsx': `export default () => <textarea onChange={() => fetch("/api/chat", {method:"POST"})}/>;`,
    'tool-lab-LAB/web/src/components/Chat.jsx': `export default () => <textarea onChange={() => fetch("/api/chat", {method:"POST"})}/>;`,
    'kit-lab-LAB/web/src/agent-run/AgentColumn.jsx': 'export default () => null;',
    'kit-lab-LAB/web/src/Tab.jsx': `import AgentColumn from './agent-run/AgentColumn.jsx'; export default () => <form><textarea onSubmit={() => post("/api/agent")}/></form>;`,
    'plain-LAB/web/src/App.jsx': 'export default () => null;',
  });
  const allow = path.join(root, 'allow.txt');
  fs.writeFileSync(allow, '# tools\ntool-lab-LAB owner 2026-12-05: a tester tool, group E\n');
  const r = scanFleet({ root, allowlistFile: allow });
  const by = Object.fromEntries(r.records.map((x) => [x.lab, x]));
  assert.equal(by['hand-rolled-LAB'].status, 'own-ui');
  assert.ok(by['hand-rolled-LAB'].finding.includes('Chat.jsx'));
  assert.equal(by['tool-lab-LAB'].allowlisted, true);
  assert.equal(by['tool-lab-LAB'].finding, null);
  assert.equal(by['kit-lab-LAB'].status, 'kit');
  assert.equal(by['kit-lab-LAB'].finding, null);
  assert.equal(by['plain-LAB'].status, 'no-chat');
  assert.equal(r.summary.findings, 1);
  assert.equal(r.summary.stale, 0);
});

test('scanFleet: a stale allowlist entry (lab converted or chatless) fails the run', () => {
  const root = mk({
    'converted-lab-LAB/web/src/agent-run/AgentColumn.jsx': 'export default () => null;',
    'converted-lab-LAB/web/src/Tab.jsx': `import AgentColumn from './agent-run/AgentColumn.jsx'; export default () => <AgentColumn/>;`,
    'gone-lab-LAB/web/src/App.jsx': 'export default () => null;',
  });
  const allow = path.join(root, 'allow.txt');
  fs.writeFileSync(allow, 'converted-lab-LAB old reason\ngone-lab-LAB old reason\nstill-here-LAB old reason\n');
  const r = scanFleet({ root, allowlistFile: allow });
  assert.deepEqual(r.staleAllowlist.sort(), ['converted-lab-LAB', 'gone-lab-LAB', 'still-here-LAB']);
  assert.equal(r.summary.stale, 3);
  assert.equal(r.summary.findings, 0);
});

test('main: --json machine output parses and exit codes carry the verdict', () => {
  const root = mk({
    'bad-lab-LAB/web/src/Chat.jsx': `export default () => <textarea onChange={() => fetch("/api/chat", {method:"POST"})}/>;`,
  });
  const argv = ['--root', root, '--allowlist', path.join(root, 'none.txt'), '--json'];
  const out = [];
  const orig = console.log; console.log = (l) => out.push(l);
  const code = main(argv); console.log = orig;
  assert.equal(code, 1);
  const parsed = JSON.parse(out.join(''));
  assert.equal(parsed.summary.findings, 1);
  assert.equal(parsed.records[0].status, 'own-ui');
  // allowlisted: still reported, exit 0
  fs.writeFileSync(path.join(root, 'a.txt'), 'bad-lab-LAB temp\n');
  const out2 = []; console.log = (l) => out2.push(l);
  const code2 = main(['--root', root, '--allowlist', path.join(root, 'a.txt'), '--json']);
  console.log = orig;
  assert.equal(code2, 0);
  assert.equal(JSON.parse(out2.join('')).summary.findings, 0);
});
