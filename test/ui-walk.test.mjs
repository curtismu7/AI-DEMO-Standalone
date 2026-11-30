// Wave 1 hard gate 6 (docs/specs/2026-11-29-final-ui-standard.md, 1 criterion 3 and 6a item 6): scripts/ui-walk.mjs
// exists and fails on its own bad fixture, test/fixtures/ui-walk-bad.html.
// Contract this test assumes (the guide leaves the CLI open; keep these or change this test with the script):
//   node scripts/ui-walk.mjs <url or file path> [--out <dir>]
//   - Playwright is never a repo dependency: the script loads it from the package directory in the environment
//     variable UI_WALK_PLAYWRIGHT (a scratchpad install), or from a plain `playwright` import when that resolves.
//   - screenshots go to --out (here a temp dir), never the repo.
//   - it exits non-zero when a gate fails, and its output (stdout or stderr) names the failure.
// The run test is SKIPPED, with the reason printed, when Playwright cannot be found; the existence test always runs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const SCRIPT = path.join(ROOT, 'scripts', 'ui-walk.mjs');
const BAD = path.join(HERE, 'fixtures', 'ui-walk-bad.html');

function playwrightWhere() {
  const env = process.env.UI_WALK_PLAYWRIGHT;
  if (env) return fs.existsSync(env) ? env : null;
  try {
    return createRequire(SCRIPT).resolve('playwright');
  } catch {
    return null;
  }
}
const PW = playwrightWhere();

test('scripts/ui-walk.mjs exists, and so does its bad fixture', () => {
  assert.deepEqual({ script: fs.existsSync(SCRIPT), fixture: fs.existsSync(BAD) }, { script: true, fixture: true });
});

test('ui-walk.mjs exits non-zero on test/fixtures/ui-walk-bad.html and names the failures', {
  skip: PW ? false : 'Playwright not found: set UI_WALK_PLAYWRIGHT to a scratchpad install of the playwright package (never a repo dependency)',
  timeout: 240000,
}, () => {
  assert.ok(fs.existsSync(SCRIPT), 'scripts/ui-walk.mjs does not exist');
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'uiwalk-'));
  try {
    const r = spawnSync(process.execPath, [SCRIPT, BAD, '--out', out], { encoding: 'utf8', timeout: 230000, env: { ...process.env, UI_WALK_PLAYWRIGHT: PW } });
    const text = `${r.stdout}\n${r.stderr}`;
    assert.notEqual(r.status, 0, `ui-walk exited 0 on the bad fixture:\n${text.slice(0, 2000)}`);
    assert.deepEqual(
      { selectedAccent: /selected|aria-pressed|aria-selected|aria-current/i.test(text), redControls: /red control|primary/i.test(text), consoleError: /console/i.test(text) },
      { selectedAccent: true, redControls: true, consoleError: true },
      `output:\n${text.slice(0, 2000)}`,
    );
  } finally {
    fs.rmSync(out, { recursive: true, force: true });
  }
});
