// shared/agent-run is vendored into a lab byte for byte (agent-run.sha256), like evidence/ and diagram-kit/, so the UI-pattern rules do not judge it.
// Its stylesheet deliberately tints the evidence column's pressed chips and `.primary` with --accent-soft (UI-STANDARD amendment, owner 2026-11-28);
// judged as the lab's own CSS, P10 flagged that on every ENFORCED lab that vendored it (hitl-mfa-lab-LAB gate, diagram, talk).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runCheck } from '../scripts/check-ui-patterns.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REACT = path.join(HERE, 'fixtures', 'ui-patterns', 'clean-react');
const CANON = path.resolve(HERE, '..', 'shared', 'standalone-ui.css');
const AGENT_RUN_CSS = path.resolve(HERE, '..', 'shared', 'agent-run', 'agent-run.css');

/** A clean lab that imports the real agent-run.css from `dir` (a folder under web/src). */
function p10Statuses(dir) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'arvend-'));
  try {
    const app = path.join(root, 'x-LAB');
    fs.cpSync(REACT, app, { recursive: true });
    const src = path.join(app, 'web', 'src');
    fs.copyFileSync(CANON, path.join(src, 'standalone-ui.css'));
    fs.mkdirSync(path.join(src, dir), { recursive: true });
    fs.copyFileSync(AGENT_RUN_CSS, path.join(src, dir, 'agent-run.css'));
    const main = path.join(src, 'main.jsx');
    fs.writeFileSync(main, fs.readFileSync(main, 'utf8').replace('import "./app.css";', `import "./app.css";\nimport "./${dir}/agent-run.css";`));
    const res = runCheck({ appDirs: [app], allowlist: [], canonicalCss: CANON });
    return res.pages.map((p) => p.results.find((r) => r.rule === 'P10').status);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

test('the vendored agent-run/agent-run.css is not judged by P10', () => {
  const s = p10Statuses('agent-run');
  assert.ok(s.length > 0);
  assert.ok(s.every((x) => x === 'PASS'), s.join(', '));
});

test('the same stylesheet in a folder that is NOT vendored is still judged (the filter is by the registered folder, nothing wider)', () => {
  const s = p10Statuses('panels');
  assert.ok(s.includes('DRIFT'), s.join(', '));
});
