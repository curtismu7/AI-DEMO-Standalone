// check-mock-text (owner decision 2026-12-07): before a lab captures, its Mock text must pass findLeaks unchanged; flagged labels are
// reworded, findLeaks is never loosened. The runs below are shaped like the pingair-agent-governance, poppy-demo and hitl-mfa-lab
// Mock runs, built here from made-up parts (no lab file is read, no real value is used).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checkMockText } from './check-mock-text.mjs';
import { allowlistRun, scrubRun, isPlaceholderUuid, ScrubError } from './scrub.mjs';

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
  assert.equal(rows['pingair-agent-governance'][0].text, '"tools/list with no token: [redacted] gateway answers 401"', 'the Mock prose is shown, the credential-shaped part hidden');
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

// ---------- Follow-ups 2 (Peer 87): no value is printed, the fallback rule is proven, the use-case message reads plainly ----------
test('Y1 check-mock-text prints path and rule only; Mock prose is shown with credentials hidden; a planted value never reaches stdout or stderr', () => {
  const plant = ['Pl4nted', 'Zz9', 'Qx7Wv'].join('');
  const email = ['plant', 'ed'].join('') + '@' + ['corp', 'real', 'example-co'].join('-') + '.com';
  const host = ['api', 'internal-real', 'net'].join('.');
  const run = { useCase: 'leaky', params: {}, startedAt: START, outcome: 'PERMIT', reply: 'ok', hops: [
    { n: 1, kind: 'tool-call', from: 'agent', to: 'gateway', verdict: 'ok', label: `Agent signs in with password: ${plant}A`,
      request: { method: 'POST', url: `https://${host}/v1/x`, headers: { 'X-Api-Key': `${plant}B`, Authorization: `Bearer ${plant}C` }, note: `mail ${email}` },
      response: { status: 200, body: { owner: email, ref: madeUuid(5) } } },
  ] };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mocktext-'));
  fs.mkdirSync(path.join(dir, 'recordings'));
  fs.writeFileSync(path.join(dir, 'recordings', 'recordings.config.json'), JSON.stringify({ ...CONFIG, realHosts: [host], mockRuns: 'runs.mjs' }));
  fs.writeFileSync(path.join(dir, 'runs.mjs'), `export const mockRuns = () => [${JSON.stringify(run)}];\n`);
  fs.writeFileSync(path.join(dir, 'broken.mjs'), `throw new Error('cannot read ${plant}D from .env');\n`);
  const cli = (cfg) => {
    if (cfg) fs.writeFileSync(path.join(dir, 'recordings', 'recordings.config.json'), JSON.stringify({ ...CONFIG, realHosts: [host], mockRuns: cfg }));
    const r = spawnSync(process.execPath, [path.join(HERE, 'check-mock-text.mjs'), dir], { encoding: 'utf8' });
    return { code: r.status, all: `${r.stdout}\n${r.stderr}` };
  };
  const a = cli();
  assert.equal(a.code, 1, a.all);
  for (const s of [plant, email, host, madeUuid(5)]) assert.ok(!a.all.includes(s), `never printed: ${s.slice(0, 3)}...`);
  assert.match(a.all, /hops\[0\]\.label {2}\[a secret-named value \(credential\)\] {2}"Agent signs in with password: \[redacted\]"/, 'Mock prose is shown, its credential hidden');
  assert.match(a.all, /hops\[0\]\.request\.url {2}\[a Real host\]\n/, 'a host: path and rule only');
  assert.match(a.all, /hops\[0\]\.response\.body\.owner {2}\[an email outside the cast\]\n/, 'an email: path and rule only');
  const b = cli('broken.mjs');
  assert.equal(b.code, 2);
  assert.ok(!b.all.includes(plant), 'an error from the lab module is not echoed');
  fs.rmSync(dir, { recursive: true, force: true });
});

test('Y2 a Mock UUID borrowed as the fallback for an opaque Real value becomes a placeholder UUID (the fallback rule, not the UUID-string rule)', () => {
  const mock = shaped('poppy-demo', true);
  const real = structuredClone(mock); real.hops[0].request.session.payload.jti = 'abc-opaque-1';
  const rec = scrubRun(real, { ...CONFIG, mock, now: () => new Date(START) });
  assert.ok(isPlaceholderUuid(rec.hops[0].request.session.payload.jti));
  assert.ok(!JSON.stringify(rec).includes(madeUuid(7)) && !JSON.stringify(rec).includes('abc-opaque-1'));
});

test('Y4 a use case that is not an id is refused with a message a lab author can act on, without echoing it', () => {
  const run = { ...shaped('hitl-mfa-lab', true), useCase: 'privilege-hitl-hold-approved (UC transfer 600)' };
  assert.throws(() => allowlistRun(run, { ...CONFIG, mock: run }), (e) => e instanceof ScrubError
    && /pass the lab's replay id as useCase \(the key Mock uses to find this run, such as UC8 or book-flight\)/.test(e.message)
    && /1 to 48 letters, digits, dots, dashes or underscores/.test(e.message) && !e.message.includes('UC transfer'));
});
