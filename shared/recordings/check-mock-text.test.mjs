// check-mock-text (owner decision 2026-12-07): before a lab captures, its Mock text must pass findLeaks unchanged; flagged labels are
// reworded, findLeaks is never loosened. The runs below are shaped like the pingair-agent-governance, poppy-demo and hitl-mfa-lab
// Mock runs, built here from made-up parts (no lab file is read, no real value is used).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checkMockText } from './check-mock-text.mjs';
import { allowlistRun, scrubRun, isPlaceholderUuid } from './scrub.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const START = Date.UTC(2026, 11, 7, 15);
const CONFIG = { cast: [], realHosts: ['gw.internal-real.net'], extraClaims: [] };
// A made-up UUID, built at run time so no scanner reads a literal.
const madeUuid = (d) => [`${d}`.repeat(8), `${d}`.repeat(4), `4${d}${d}${d}`, `9${d}${d}${d}`, `${d}`.repeat(12)].join('-');

// What each lab's Mock run carries today (the wording findLeaks refuses), and the reworded wording that passes.
const shaped = (lab, reworded) => {
  const hop = (n, kind, from, to, extra) => ({ n, kind, from, to, verdict: 'ok', ...extra });
  if (lab === 'pingair-agent-governance') {
    return { useCase: lab, params: { flight: 'PGA214' }, startedAt: START, outcome: 'CONSTRAINED', reply: 'Booked.', hops: [
      hop(1, 'tools-list-challenge', 'agent', 'gateway', { label: reworded ? 'tools/list without credentials, so the gateway answers 401' : 'tools/list with no token: the gateway answers 401',
        request: { method: 'POST', url: 'https://gateway.pingair.example/mcp' }, response: { status: 401 } }),
      hop(2, 'api-key-swap', 'gateway', 'api', { label: 'API-key path', spec: { refs: [{ title: reworded ? 'Bearer-token usage (RFC 6750)' : 'Bearer tokens', url: 'https://www.rfc-editor.org/rfc/rfc6750' }] } }),
    ] };
  }
  if (lab === 'poppy-demo') {
    return { useCase: lab, params: {}, startedAt: START, outcome: 'PERMIT', reply: 'Done.', hops: [
      hop(1, 'poppy-session-call', 'agent', 'api', {
        spec: { mandate: reworded ? 'Each call carries the access token and a Poppy-Session header, a JWT the delegated key signs.' : 'Each call carries the access token as a Bearer and a Poppy-Session: a JWT the delegated key signs.' },
        request: { method: 'POST', url: 'https://api.poppy.example/v1/orders', session: { payload: { jti: madeUuid(7) } } } }),
    ] };
  }
  return { useCase: lab, params: { amount: 600 }, startedAt: START, outcome: 'PERMIT', reply: 'Held, then approved.', hops: [
    hop(1, 'tool-call', 'agent', 'authorize', { request: { text: `POST https://gateway.airguard.example/mcp/tool\nAuthorization: Bearer ${reworded ? '[redacted]' : '<MOCK token>'}\ncontent-type: application/json` } }),
  ] };
};
const LABS = ['pingair-agent-governance', 'poppy-demo', 'hitl-mfa-lab'];

test('X1 check-mock-text lists each Mock string findLeaks refuses, with its path and rule; reworded Mock text passes', () => {
  const rows = Object.fromEntries(LABS.map((lab) => [lab, checkMockText([shaped(lab, false)], CONFIG)]));
  assert.deepEqual(rows['pingair-agent-governance'].map((r) => [r.where, r.rule]), [
    ['recording.hops[0].label', 'a secret-named value (credential)'],
    ['recording.hops[0].title', 'a secret-named value (credential)'],
    ['recording.hops[1].spec.refs[0].title', 'a bearer token (credential)'],
  ]);
  assert.equal(rows['pingair-agent-governance'][0].text, '"tools/list with no token: the gateway answers 401"', 'the Mock string is shown, to reword it');
  assert.deepEqual(rows['poppy-demo'].map((r) => [r.where, r.rule]), [['recording.hops[0].spec.mandate', 'a secret-named value (credential)']]);
  assert.deepEqual(rows['hitl-mfa-lab'].map((r) => [r.where, r.rule]), [['recording.hops[0].request.text', 'a credential header (credential)']]);
  for (const lab of LABS) assert.deepEqual(checkMockText([shaped(lab, true)], CONFIG), [], `${lab} reworded`);
});

test('X2 a Mock UUID never reaches a recording: kept or borrowed as the fallback, it becomes a placeholder UUID', () => {
  const mock = shaped('poppy-demo', true);
  const same = allowlistRun(structuredClone(mock), { ...CONFIG, mock });
  assert.ok(isPlaceholderUuid(same.hops[0].request.session.payload.jti), 'equal to the Mock value');
  const real = structuredClone(mock); real.hops[0].request.session.payload.jti = madeUuid(3);
  const rec = scrubRun(real, { ...CONFIG, mock, now: () => new Date(START) });
  assert.ok(isPlaceholderUuid(rec.hops[0].request.session.payload.jti), 'the Mock value borrowed for a Real one');
  assert.ok(!JSON.stringify(rec).includes(madeUuid(7)) && !JSON.stringify(rec).includes(madeUuid(3)));
});

test('X3 the CLI reads the lab config and its mockRuns module, prints each refusal and exits 1; reworded, it exits 0', () => {
  for (const reworded of [false, true]) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mocktext-'));
    fs.mkdirSync(path.join(dir, 'recordings'));
    fs.writeFileSync(path.join(dir, 'recordings', 'recordings.config.json'), JSON.stringify({ ...CONFIG, mockRuns: 'mock-runs.json.mjs' }));
    fs.writeFileSync(path.join(dir, 'mock-runs.json.mjs'), `export const mockRuns = () => ${JSON.stringify(LABS.map((l) => shaped(l, reworded)))};\n`);
    let out = ''; let code = 0;
    try { out = execFileSync(process.execPath, [path.join(HERE, 'check-mock-text.mjs'), dir], { encoding: 'utf8' }); } catch (e) { out = e.stdout; code = e.status; }
    if (reworded) { assert.equal(code, 0, out); assert.match(out, /3 Mock run\(s\) pass/); } else {
      assert.equal(code, 1);
      assert.match(out, /pingair-agent-governance {2}recording\.hops\[0\]\.label {2}\[a secret-named value \(credential\)\] {2}"tools\/list with no token/);
      assert.match(out, /5 refused in 3 Mock run\(s\)/);
    }
    fs.rmSync(dir, { recursive: true, force: true });
  }
  assert.throws(() => execFileSync(process.execPath, [path.join(HERE, 'check-mock-text.mjs')], { stdio: 'pipe' }), (e) => e.status === 2);
});
