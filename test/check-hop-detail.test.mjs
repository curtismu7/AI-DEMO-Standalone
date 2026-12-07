// scripts/check-hop-detail.sh: a lab's vendored hopDetail.mjs must equal some version of shared/hop-detail/hopDetail.mjs,
// so a lab that weakens redact() is reported (and fails with REPORT=0). Review #1101 round 2, item 5.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const META = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = path.join(META, 'scripts', 'check-hop-detail.sh');
const shared = fs.readFileSync(path.join(META, 'shared', 'hop-detail', 'hopDetail.mjs'), 'utf8');

function lab(name, body, where = 'server/src/vendor') {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'hopcheck-'));
  const dir = path.join(root, name, where);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'hopDetail.mjs'), body);
  return path.join(root, name);
}
const run = (dir, env = {}) => spawnSync('bash', [SCRIPT, dir], { encoding: 'utf8', env: { ...process.env, ...env } });

test('a lab copy equal to the shared hopDetail.mjs is OK', () => {
  assert.ok(fs.existsSync(SCRIPT), 'scripts/check-hop-detail.sh exists');
  const r = run(lab('good-LAB', shared));
  assert.equal(r.status, 0);
  assert.match(r.stdout, /^OK\s+good-LAB hop-detail server\/src\/vendor\/hopDetail\.mjs/m);
});

test('a lab copy with a weakened redact() is reported; REPORT=0 fails', () => {
  assert.ok(fs.existsSync(SCRIPT), 'scripts/check-hop-detail.sh exists');
  const weak = shared.replace('return hide ? redactJwtsInText(s) : s;', 'return s;');
  assert.notEqual(weak, shared, 'the test weakens redact');
  const dir = lab('weak-LAB', weak);
  const r = run(dir);
  assert.equal(r.status, 0, 'report-only by default');
  assert.match(r.stdout, /^DIVERGED \(report\)\s+weak-LAB hop-detail server\/src\/vendor\/hopDetail\.mjs/m);
  assert.equal(run(dir, { REPORT: '0' }).status, 1);
});

test('the shared hop-detail pin matches the shared files', () => {
  const pin = path.join(META, 'shared', 'hop-detail', 'hop-detail.sha256');
  assert.ok(fs.existsSync(pin), 'shared/hop-detail/hop-detail.sha256 exists');
  const r = spawnSync('shasum', ['-a', '256', '-c', '--quiet', 'hop-detail.sha256'], { cwd: path.dirname(pin), encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('CI checks real labs: the agent-standard job checks out every lab on scripts/hop-detail-labs.txt and runs the check on them (#1101 follow-up 4)', () => {
  const list = path.join(META, 'scripts', 'hop-detail-labs.txt');
  assert.ok(fs.existsSync(list), 'scripts/hop-detail-labs.txt lists the labs that vendor hopDetail.mjs');
  const labs = fs.readFileSync(list, 'utf8').split('\n').map((l) => l.replace(/#.*/, '').trim()).filter(Boolean);
  assert.ok(labs.length >= 5, 'the five that diverged on 2026-12-07 at least');
  const modules = fs.readFileSync(path.join(META, '.gitmodules'), 'utf8');
  for (const l of labs) assert.match(modules, new RegExp(`path = standalone/${l}\\n`), `${l} is a submodule`);
  const ci = fs.readFileSync(path.join(META, '.github', 'workflows', 'ci.yml'), 'utf8');
  const job = ci.slice(ci.indexOf('\n  agent-standard:'), ci.indexOf('\n  ', ci.indexOf('check-hop-detail.sh')) + 1 || undefined);
  assert.match(job, /scripts\/hop-detail-labs\.txt[\s\S]*git submodule update --init --depth 1/, 'the job checks out the listed labs');
  assert.match(job, /check-hop-detail\.sh[^\n]*hop-detail-labs/, 'and checks those labs, not an empty standalone/');
});
