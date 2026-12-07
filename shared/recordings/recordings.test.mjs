// Recorded Real runs (spec docs/specs/2026-12-07-recorded-real-runs.md): acceptance criteria 1, 2, 3 (replay side) and 4.
// Every token, id and address below is built at run time from made-up parts, so no secret scanner reads a literal.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { scrubRun, allowlistRun, findLeaks, ScrubError, RECORDED_KID, BAD_SIGNATURE, isPlaceholderUuid, NOT_KEPT, REPLY_PLACEHOLDER, WRITE_ONLY_KEYS, TOKEN_KEY_SET } from './scrub.mjs';
import { checkRecordings } from './check-recordings.mjs';
import { loadRecordings } from './replay.mjs';
import { createCapture } from './capture.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = (payload, header = { alg: 'RS256', typ: 'JWT', kid: 'k-live-7' }) => [b64(header), b64(payload), Buffer.from('a-real-looking-signature-bytes').toString('base64url')].join('.');
const decode = (t) => { const [h, p, s] = t.split('.'); return { h: JSON.parse(Buffer.from(h, 'base64url')), p: JSON.parse(Buffer.from(p, 'base64url')), s }; };
const JWT_RE = /eyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]*/g;

const ENV_ID = ['3f1c2a9e', '7b4d', '4e21', '9a6c', '5d8e2f1b3c4a'].join('-');
const USER_ID = ['a91b7c3d', '2e4f', '4a5b', '8c6d', '7e8f9a0b1c2d'].join('-');
const PERSON = ['dana', 'whitfield'].join('.') + '@' + ['corp', 'example-real', 'com'].join('.');
const AUTH_HOST = `auth.pingone.com`;
const START = Date.UTC(2026, 11, 7, 15, 0, 0);
const CAST = [{ name: 'Emma Hartley', email: 'emma.hartley@pingair.example' }, { name: 'Sam Okafor', email: 'sam.okafor@pingair.example' }];
// mock: the lab's made-up run for the same use case; its params are what the allowlist keeps (so replay still matches the Mock chips).
// The Mock run vouches for the values it shows itself (round 6): the scope, the lab's tier claim and the tool it calls.
const MOCK_UC8 = {
  params: { flight: 'PGA214', cabin: 'business' }, outcome: 'PERMIT', reply: 'Booked on PGA214.',
  hops: [
    { kind: 'token', response: { status: 200, body: { access_token: jwt({ scope: 'flights:book', tenant_tier: 'gold' }), token_type: 'Bearer' } } },
    { kind: 'gateway', tool: 'book_flight', request: { method: 'POST', url: 'https://gw.example/mcp', body: { method: 'tools/call', params: { name: 'book_flight' } } }, response: { status: 200, body: { decision: 'PERMIT' } } },
  ],
};
// A Mock run whose tool name holds a forbidden string: the allowlist keeps it, the second layer must refuse.
const MOCK_FORBIDDEN_TOOL = { ...MOCK_UC8, hops: [...MOCK_UC8.hops, { kind: 'mcp', tool: 'zztopsecret_org_tool' }] };
const OPTS = { cast: CAST, realHosts: ['gw.se-cluster.internal-real.net'], now: () => new Date(START + 60_000), mock: MOCK_UC8 };

function rawRun() {
  const sec = Math.floor(START / 1000);
  const access = jwt({ iss: `https://${AUTH_HOST}/${ENV_ID}/as`, aud: ['https://mcp.example'], sub: USER_ID, scope: 'flights:book', client_id: ENV_ID,
    act: { sub: 'agent-client-9', act: { sub: USER_ID, secret_note: 'drop me' } }, email: PERSON, given_name: 'Dana', env: ENV_ID, exp: sec + 3600, iat: sec, auth_time: sec - 30, custom_unknown: 'x' });
  const idToken = jwt({ iss: `https://${AUTH_HOST}/${ENV_ID}/as`, sub: USER_ID, aud: 'web', iat: sec, exp: sec + 300, name: 'Dana Whitfield' });
  return {
    useCase: 'UC8', params: { flight: 'PGA214', cabin: 'business' }, startedAt: START, labVersion: '1.4.0', outcome: 'PERMIT',
    reply: 'Done, Dana Whitfield: booked on PGA214. A receipt went to ' + PERSON + '.',
    hops: [
      { id: 1, kind: 'token', at: START + 120, request: { method: 'POST', url: `https://${AUTH_HOST}/${ENV_ID}/as/token`, headers: [['Content-Type', 'application/x-www-form-urlencoded']],
        body: `grant_type=client_credentials&client_id=${ENV_ID}&client_secret=s3cr3t-value-9` }, response: { status: 200, body: { access_token: access, id_token: idToken, token_type: 'Bearer', refresh_token: 'opaque-refresh-123', session_id: 'sess-4471' } } },
      { id: 2, kind: 'gateway', at: new Date(START + 450).toISOString(), request: { method: 'POST', url: 'https://gw.se-cluster.internal-real.net/mcp', headers: { Authorization: `Bearer ${access}`, 'X-Forwarded-For': '10.42.7.19' } },
        response: { status: 200, body: JSON.stringify({ decision: 'PERMIT', user: { name: 'Dana Whitfield', email: PERSON, id: USER_ID } }) } },
    ],
  };
}

// ---------- Criterion 1: the scrubber ----------
test('AC1 a real-shaped run comes out re-issued, faked and write-only, with stable fakes', () => {
  const rec = scrubRun(rawRun(), OPTS);
  const text = JSON.stringify(rec);
  assert.equal(rec.format, 'recording/1');
  assert.equal(rec.useCase, 'UC8');
  assert.deepEqual(rec.params, { flight: 'PGA214', cabin: 'business' });
  assert.equal(rec.recordedAt, '2026-12-07');
  assert.equal(rec.labVersion, '1.4.0');
  assert.equal(rec.outcome, 'PERMIT');
  assert.deepEqual(findLeaks(rec, OPTS), []);
  // every token is re-issued: kid recorded, the invalid signature, allow-listed claims only
  const tokens = text.match(JWT_RE);
  assert.ok(tokens.length >= 3, 'access token in the body and the header, the id token');
  for (const t of tokens) {
    const { h, p, s } = decode(t);
    assert.equal(h.kid, RECORDED_KID);
    assert.equal(h.alg, 'RS256');
    assert.equal(s, BAD_SIGNATURE);
    assert.equal(Buffer.from(s, 'base64url').toString(), 'recorded-not-valid');
    for (const k of Object.keys(p)) assert.ok(['iss', 'aud', 'scope', 'scp', 'act', 'may_act', 'client_id', 'azp', 'sub', 'exp', 'iat', 'nbf', 'auth_time', 'amr', 'acr', 'cnf', 'authorization_details', 'token_type'].includes(k), `claim ${k} kept`);
  }
  const access = decode(rec.hops[0].response.body.access_token).p;
  assert.equal(access.custom_unknown, undefined, 'an unknown claim is dropped');
  assert.equal(access.email, undefined);
  assert.equal(access.act.act.secret_note, undefined, 'act is allow-listed recursively');
  assert.equal(access.scope, 'flights:book');
  assert.ok(isPlaceholderUuid(access.sub));
  assert.equal(access.act.act.sub, access.sub, 'the same sub keeps the same fake');
  assert.equal(access.client_id, '00000000-0000-4000-8000-000000000001', 'the first id seen (the environment) is fake 1');
  assert.equal(access.iss, 'https://auth.pingone.example/00000000-0000-4000-8000-000000000001/as');
  // times relative to the run's start
  assert.equal(access.iat, 0);
  assert.equal(access.exp, 3600);
  assert.equal(access.auth_time, -30);
  assert.equal(rec.hops[0].at, 120);
  assert.equal(rec.hops[1].at, '+450ms');
  assert.equal(rec.times, 'relative');
  // the header copy of the token is the same re-issued token
  assert.equal(rec.hops[1].request.headers.Authorization, `Bearer ${rec.hops[0].response.body.access_token}`);
  // secrets write-only, opaque tokens hidden, ids and addresses faked
  assert.match(rec.hops[0].request.body, /client_secret=\[write-only\]/);
  assert.equal(rec.hops[0].response.body.refresh_token, '[redacted]');
  assert.match(rec.hops[0].response.body.session_id, /^session-\d+$/);
  assert.equal(rec.hops[1].request.headers['X-Forwarded-For'], NOT_KEPT, 'an address is not on the allowlist');
  assert.equal(rec.hops[1].request.url, 'https://gateway.example/mcp');
  const body = JSON.parse(rec.hops[1].response.body);
  // allowlist (owner, 2026-12-07): an email, a name and an opaque id are not kept; the reply is the Mock run's reply
  // a name and an email (its key is not on the fixed list either) are not kept; a UUID becomes a placeholder UUID (round 6)
  assert.deepEqual(Object.values(body.user).slice(0, 2), [NOT_KEPT, NOT_KEPT]);
  assert.equal(body.user.name, NOT_KEPT);
  assert.ok(isPlaceholderUuid(body.user.id));
  assert.equal(body.decision, 'PERMIT');
  assert.equal(rec.reply, MOCK_UC8.reply);
  assert.equal(scrubRun(rawRun(), { ...OPTS, mock: { ...MOCK_UC8, reply: undefined } }).reply, REPLY_PLACEHOLDER, 'with no Mock reply, the placeholder sentence');
  for (const real of [ENV_ID, USER_ID, PERSON, 'Dana', AUTH_HOST, 'internal-real', '10.42.7.19', 's3cr3t', 'k-live-7', 'sess-4471']) assert.ok(!text.includes(real), `${real} is gone`);
});

test('AC1 an input the scrubber cannot judge never reaches the recording: a token inside a base64 blob; findLeaks still flags one planted', () => {
  const raw = rawRun();
  const blob = Buffer.from(`state=${jwt({ sub: 'x', iat: 1 })}`).toString('base64');
  raw.hops[1].response.body = { blob };
  assert.deepEqual(Object.values(scrubRun(raw, OPTS).hops[1].response.body), [NOT_KEPT], 'the allowlist drops the blob whole, key and value');
  const raw2 = rawRun();
  raw2.hops[0].response.body.weird = 'eyJ-not-a-token-but-starts-like-one';
  const rec2 = scrubRun(raw2, OPTS);
  assert.ok(!JSON.stringify(rec2).includes('eyJ-not-a-token') && Object.values(rec2.hops[0].response.body).includes(NOT_KEPT), 'an unknown key and its value both go');
  const planted = scrubRun(rawRun(), OPTS);
  planted.hops[1].response.body = { blob };
  assert.ok(findLeaks(planted, OPTS).some((l) => /encoded blob/.test(l)), 'the second layer still flags it');
});

test('AC1 a forbidden string left after scrubbing refuses without printing it', () => {
  // The allowlist keeps a tool name the Mock run vouches for, so a forbidden one can survive it: the second layer refuses the capture.
  const raw = rawRun();
  raw.hops[1].tool = 'zztopsecret_org_tool';
  assert.throws(() => scrubRun(raw, { ...OPTS, mock: MOCK_FORBIDDEN_TOOL, forbidden: ['zztopsecret_org'] }), (e) => e instanceof ScrubError && /forbidden string/.test(e.message) && !e.message.includes('zztopsecret'));
});

test('AC1 extra claims per lab are kept; a run still in flight cannot be recorded', () => {
  const raw = rawRun();
  raw.hops[0].response.body.access_token = jwt({ sub: USER_ID, iat: Math.floor(START / 1000), tenant_tier: 'gold' });
  const rec = scrubRun(raw, { ...OPTS, extraClaims: ['tenant_tier'] });
  assert.equal(decode(rec.hops[0].response.body.access_token).p.tenant_tier, 'gold');
  assert.throws(() => scrubRun({ ...rawRun(), inFlight: true }, OPTS), /in flight/);
});

// ---------- Criterion 2: the CI scan ----------
const writeRec = (dir, name, obj) => { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, name), typeof obj === 'string' ? obj : JSON.stringify(obj, null, 2)); };
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'recordings-'));

test('AC2 check-recordings passes the scrubber output and fails each planted leak', () => {
  const good = scrubRun(rawRun(), OPTS);
  const now = new Date(START + 86400000);
  assert.deepEqual(checkRecordings([{ file: 'uc8.json', text: JSON.stringify(good) }], { ...OPTS, now }).fails, []);
  const plant = (fn) => { const r = structuredClone(good); fn(r); return checkRecordings([{ file: 'uc8.json', text: JSON.stringify(r) }], { ...OPTS, now }).fails; };
  assert.match(plant((r) => { r.reply += ` ${USER_ID}`; }).join(), /UUID/);
  assert.match(plant((r) => { r.reply += ` ${PERSON}`; }).join(), /email/);
  assert.match(plant((r) => { r.hops[0].response.body.extra = jwt({ sub: 'x' }); }).join(), /not re-issued/);
  assert.match(plant((r) => { r.hops[1].request.url = `https://${AUTH_HOST}/x`; }).join(), /Real host/);
  assert.match(plant((r) => { r.hops[1].request.url = 'https://gw.se-cluster.internal-real.net/x'; }).join(), /Real host/);
  assert.match(checkRecordings([{ file: 'bad.json', text: '{ nope' }], OPTS).fails.join(), /not valid JSON/);
});

test('AC2 the CLI: exit 1 on a leak, 0 on clean files and on no folder; the age warning never fails', () => {
  const cli = path.join(HERE, 'check-recordings.mjs');
  const run = (args, env = {}) => { try { return { code: 0, out: execFileSync(process.execPath, [cli, ...args], { encoding: 'utf8', env: { ...process.env, ...env } }) }; } catch (e) { return { code: e.status, out: `${e.stdout}${e.stderr}` }; } };
  const lab = tmp();
  assert.equal(run([path.join(lab, 'recordings')]).code, 0, 'no recordings folder passes');
  const dir = path.join(lab, 'recordings');
  writeRec(dir, 'recordings.config.json', { cast: CAST, realHosts: OPTS.realHosts });
  const rec = scrubRun(rawRun(), OPTS);
  writeRec(dir, 'uc8.json', rec);
  const clean = run([dir, '--now', '2026-12-08']);
  assert.equal(clean.code, 0, clean.out);
  const old = run([dir, '--now', '2027-02-25']); // 80 days later
  assert.equal(old.code, 0, old.out);
  assert.match(old.out, /expires in 10 days/);
  writeRec(dir, 'uc9.json', { ...rec, useCase: 'UC9', reply: `${rec.reply} ${USER_ID}` });
  const leak = run([dir, '--now', '2026-12-08']);
  assert.equal(leak.code, 1);
  assert.match(leak.out, /uc9\.json/);
  // forbidden strings come from the environment, and the hit is never printed
  fs.rmSync(path.join(dir, 'uc9.json'));
  writeRec(dir, 'uc10.json', { ...rec, useCase: 'UC10', reply: 'note QQ-HIDDEN-NAME' });
  const fb = run([dir, '--now', '2026-12-08'], { FORBIDDEN_STRINGS: 'QQ-HIDDEN-NAME\n' });
  assert.equal(fb.code, 1);
  assert.ok(!fb.out.includes('QQ-HIDDEN-NAME'));
});

// ---------- Criterion 3 (replay side) and the 90-day rule ----------
function labWith(recs, files = {}) {
  const dir = path.join(tmp(), 'recordings');
  writeRec(dir, 'recordings.config.json', { cast: CAST, realHosts: OPTS.realHosts });
  for (const r of recs) writeRec(dir, `${r.useCase.toLowerCase()}.json`, r);
  for (const [n, t] of Object.entries(files)) writeRec(dir, n, t);
  return dir;
}
const day = (n) => new Date(START + n * 86400000 + 3600000);

test('AC3 an exact (useCase, params) match replays the recorded hops, labelled; anything else is the made-up run', () => {
  const rec = scrubRun(rawRun(), OPTS);
  const dir = labWith([rec], { 'uc5.json': '{ corrupt' });
  const rp = loadRecordings({ dir, labVersion: '1.4.0', now: () => day(1), env: {} });
  const run = rp.find('UC8', { cabin: 'business', flight: 'PGA214' });
  assert.ok(run, 'key order does not matter');
  assert.equal(run.source, 'recorded');
  assert.equal(run.outcome, 'PERMIT');
  assert.equal(run.recordedAt, '2026-12-07');
  for (const h of run.hops) { assert.equal(h.source, 'recorded'); assert.equal(h.recordedAt, '2026-12-07'); }
  // times shifted to now: an exp reads as valid again
  const nowSec = Math.floor(day(1).getTime() / 1000);
  const p = decode(run.hops[0].response.body.access_token).p;
  assert.equal(p.iat, nowSec);
  assert.equal(p.exp, nowSec + 3600);
  assert.equal(decode(run.hops[0].response.body.access_token).s, BAD_SIGNATURE);
  assert.equal(run.hops[0].at, day(1).getTime() + 120);
  assert.equal(run.hops[1].at, new Date(day(1).getTime() + 450).toISOString());
  assert.equal(rp.find('UC8', { flight: 'PGA214', cabin: 'economy' }), null);
  assert.equal(rp.find('UC7', {}), null);
  assert.equal(rp.find('UC5', {}), null);
  assert.ok(rp.doctorChecks().some((c) => c.level === 'info' && /uc5\.json/.test(c.detail) && /not valid JSON/.test(c.detail)), 'the corrupt file is reported, never fatal');
  assert.ok(rp.doctorChecks().every((c) => c.level !== 'fail'));
  const off = loadRecordings({ dir, labVersion: '1.4.0', now: () => day(1), env: { MOCK_RECORDINGS: 'off' } });
  assert.equal(off.find('UC8', rec.params), null);
  assert.match(off.doctorChecks().map((c) => c.detail).join(), /MOCK_RECORDINGS=off/);
});

test('AC3 stale: a lab version change or more than 90 days gives the made-up run and the doctor says why; day 76+ warns', () => {
  const rec = scrubRun(rawRun(), OPTS);
  const dir = labWith([rec]);
  const at = (n, labVersion = '1.4.0') => loadRecordings({ dir, labVersion, now: () => day(n), env: {} });
  assert.ok(at(89).find('UC8', rec.params), '89 days replays');
  const d91 = at(91);
  assert.equal(d91.find('UC8', rec.params), null, '91 days falls back');
  assert.match(d91.doctorChecks().map((c) => c.detail).join('\n'), /re-record UC8: older than 90 days \(91 days\)/);
  const d80 = at(80);
  assert.ok(d80.find('UC8', rec.params), '80 days replays');
  assert.match(d80.doctorChecks().map((c) => c.detail).join('\n'), /UC8 recording expires in 10 days/);
  assert.equal(at(75).doctorChecks().filter((c) => /expires/.test(c.detail)).length, 0, 'no warning before day 76');
  const v = at(1, '1.5.0');
  assert.equal(v.find('UC8', rec.params), null);
  assert.match(v.doctorChecks().map((c) => c.detail).join('\n'), /re-record UC8: recorded on lab version 1\.4\.0, the lab is 1\.5\.0/);
});

test('AC3 a recording that would leak is not replayed', () => {
  const rec = scrubRun(rawRun(), OPTS);
  const dir = labWith([{ ...rec, reply: `${rec.reply} ${PERSON}` }]);
  const rp = loadRecordings({ dir, labVersion: '1.4.0', now: () => day(1), env: {} });
  assert.equal(rp.find('UC8', rec.params), null);
  assert.match(rp.doctorChecks().map((c) => c.detail).join(), /email/);
});

// ---------- Criterion 4: capture ----------
function spyFs() {
  const calls = [];
  const names = ['writeFileSync', 'writeFile', 'appendFileSync', 'appendFile', 'createWriteStream', 'mkdirSync', 'renameSync', 'copyFileSync'];
  const saved = names.map((n) => [n, fs[n]]);
  for (const n of names) fs[n] = (...a) => { calls.push(n); throw new Error(`fs.${n} called`); };
  const savedP = { writeFile: fs.promises.writeFile, appendFile: fs.promises.appendFile };
  fs.promises.writeFile = async () => { calls.push('promises.writeFile'); throw new Error('write'); };
  fs.promises.appendFile = async () => { calls.push('promises.appendFile'); throw new Error('append'); };
  return { calls, restore: () => { for (const [n, f] of saved) fs[n] = f; Object.assign(fs.promises, savedP); } };
}

test('AC4 the capture route is 404 in Mock and in hosted', async () => {
  for (const [mode, hosted] of [['mock', false], ['real', true], ['mock', true]]) {
    const cap = createCapture({ mode: () => mode, hosted: () => hosted, scrub: OPTS });
    cap.hold('UC8', rawRun());
    const r = await cap.handle({ method: 'POST', body: { useCase: 'UC8' } });
    assert.equal(r.status, 404, `${mode} hosted=${hosted}`);
    assert.ok(!JSON.stringify(r.body).includes('eyJ'));
  }
});

test('AC4 in Real it returns the scrubbed file as a download and writes nothing to disk', async () => {
  const cap = createCapture({ mode: () => 'real', hosted: () => false, scrub: OPTS });
  const logs = [];
  const saved = ['log', 'info', 'warn', 'error', 'debug'].map((n) => [n, console[n]]);
  for (const [n] of saved) console[n] = (...a) => logs.push(a.join(' '));
  const spy = spyFs();
  let r;
  try {
    cap.hold('UC8', rawRun());
    r = await cap.handle({ method: 'POST', body: { useCase: 'UC8' } });
  } finally { spy.restore(); for (const [n, f] of saved) console[n] = f; }
  assert.deepEqual(spy.calls, [], 'no file system write');
  assert.equal(r.status, 200);
  assert.equal(r.headers['Content-Type'], 'application/json; charset=utf-8');
  assert.equal(r.headers['Content-Disposition'], 'attachment; filename="uc8.json"');
  assert.equal(r.headers['Cache-Control'], 'no-store');
  const rec = JSON.parse(r.body);
  assert.equal(rec.format, 'recording/1');
  assert.deepEqual(findLeaks(rec, OPTS), []);
  assert.ok(!logs.join('\n').includes('eyJ') && !logs.join('\n').includes(USER_ID), 'nothing raw is logged');
});

test('AC4 the raw run is gone after Start over or a restart; a run in flight, an unknown use case or a scrub miss give no file', async () => {
  const mk = () => createCapture({ mode: () => 'real', hosted: () => false, scrub: OPTS });
  const cap = mk();
  cap.hold('UC8', rawRun());
  assert.equal(cap.has('UC8'), true);
  cap.clear();
  assert.equal(cap.has('UC8'), false);
  assert.equal((await cap.handle({ method: 'POST', body: { useCase: 'UC8' } })).status, 404);
  cap.hold('UC8', rawRun());
  assert.equal(mk().has('UC8'), false, 'a new process (restart) holds nothing');
  cap.hold('UC9', { ...rawRun(), useCase: 'UC9', inFlight: true });
  assert.equal((await cap.handle({ method: 'POST', body: { useCase: 'UC9' } })).status, 409);
  assert.equal((await cap.handle({ method: 'POST', body: {} })).status, 400);
  assert.equal((await cap.handle({ method: 'GET', body: { useCase: 'UC8' } })).status, 405);
  const bad = rawRun();
  bad.hops[1].tool = 'zztopsecret_org_tool';
  const capF = createCapture({ mode: () => 'real', hosted: () => false, scrub: { ...OPTS, mock: MOCK_FORBIDDEN_TOOL, forbidden: ['zztopsecret_org'] } });
  capF.hold('UC8', bad);
  const r = await capF.handle({ method: 'POST', body: { useCase: 'UC8' } });
  assert.equal(r.status, 422);
  assert.match(r.body.error, /refused/);
  assert.equal(r.headers['Content-Disposition'], undefined, 'no download');
});

// ---------- Review fixes (2026-12-07): each case failed before its fix ----------
import { EventEmitter } from 'node:events';
import { createMasker } from '../run-observability/runObservability.js';

const withBody = (body) => { const r = rawRun(); r.hops[1].response.body = body; return r; };

test('R1 a secret under a non-string value is write-only, and findLeaks flags it if one gets through', () => {
  const rec = scrubRun(withBody({ private_key: { kty: 'RSA', d: 'priv-exp-AbCdEf123456' }, client_secret: ['s3cr3t-in-array'], password: 12345678, refresh_token: { value: 'opaque-r-1' } }), OPTS);
  const b = rec.hops[1].response.body;
  assert.equal(b.private_key, '[write-only]');
  assert.equal(b.client_secret, '[write-only]');
  assert.equal(b.password, '[write-only]');
  assert.equal(b.refresh_token, '[redacted]');
  for (const planted of [{ private_key: { kty: 'RSA', d: 'x' } }, { client_secret: ['s'] }, { password: 12345678 }, { refresh_token: { value: 'opaque' } }]) {
    const bad = structuredClone(rec);
    bad.hops[1].response.body = planted;
    assert.ok(findLeaks(bad, OPTS).some((l) => /secret|credential/.test(l)), JSON.stringify(Object.keys(planted)));
  }
});

test('R2 a percent-encoded email is scrubbed, and findLeaks finds one in a planted recording', () => {
  const enc = encodeURIComponent(PERSON); // dana.whitfield%40corp.example-real.com
  const raw = rawRun();
  raw.hops[0].request.url += `?login_hint=${enc}`;
  const rec = scrubRun(raw, OPTS);
  assert.ok(!JSON.stringify(rec).includes(enc));
  assert.match(rec.hops[0].request.url, /login_hint=\[redacted\]$/, 'every query value goes; the name stays');
  const bad = structuredClone(rec);
  bad.reply += ` ?login_hint=${enc}`;
  assert.ok(findLeaks(bad, OPTS).some((l) => /email/.test(l)));
});

test('R3 opaque credentials: Google and AWS headers, a Node rawHeaders array, Bearer <opaque> in text, and each masker pattern', () => {
  const rec = scrubRun(withBody({ headers: { 'x-goog-api-key': 'AIzaSyD-made-up-key-1234567890abcdefghij', 'x-amz-security-token': 'FwoGZXIvYXdzEMadeUp1234567890' },
    rawHeaders: ['Cookie', 'PF=madeupcookievalue123', 'X-Api-Key', 'sk-ant-madeup-0123456789abcdef', 'Accept', 'application/json'], note: 'retry with Bearer opaqueTokenValue123456 later' }), OPTS);
  const b = rec.hops[1].response.body;
  const text = JSON.stringify(b);
  for (const s of ['AIzaSy', 'FwoGZX', 'madeupcookie', 'sk-ant', 'opaqueTokenValue']) assert.ok(!text.includes(s), s);
  assert.equal(b.rawHeaders[4], 'Accept');
  assert.equal(b.rawHeaders[5], 'application/json');
  // every credential sample the run-observability masker hides, scrub hides too, and findLeaks flags it raw
  const samples = ['authorization: Basic dXNlcjpwYXNzd29yZA==', 'cookie: JSESSIONID=abc123def456', 'Bearer abcdefghijkl123', ['sk', 'live', 'abcdefgh12345678'].join('_'), 'sk-abcdefgh12345678', 'xoxb-1234567890-abcdefgh', 'ghp_abcdefghijklmnopqrstuvwx1234', 'AKIA' + 'ABCDEFGHIJKLMNOP', 'client_secret=hunter2hunter2', 'api_key: "k-123456789"', 'x-goog-api-key: AIzaSyD-made-up-key-1234567890abcdefghij'];
  const { mask } = createMasker();
  for (const s of samples) {
    if (!s.startsWith('x-goog')) assert.notEqual(mask(s), s, `the masker hides ${s}`);
    const out = scrubRun({ ...rawRun(), reply: `see ${s} here` }, OPTS).reply;
    assert.ok(findLeaks({ format: 'recording/1', useCase: 'X', params: {}, recordedAt: '2026-12-07', hops: [{ n: s }] }, OPTS).length > 0, `findLeaks flags ${s}`);
    assert.deepEqual(findLeaks({ format: 'recording/1', useCase: 'X', params: {}, recordedAt: '2026-12-07', hops: [{ n: out }] }, OPTS), [], `scrubbed ${s} -> ${out}`);
  }
});

test('R4 ping-devops.com and procyon.ai are Real hosts; check-recordings fails a folder with no realHosts', () => {
  const raw = rawRun();
  raw.hops[1].request.url = 'https://local.ping-devops.com:8443/x';
  raw.reply += ' via api.procyon.ai';
  const rec = scrubRun(raw, OPTS);
  assert.ok(!JSON.stringify(rec).includes('ping-devops') && !JSON.stringify(rec).includes('procyon'));
  for (const h of ['https://local.ping-devops.com/x', 'https://api.procyon.ai/x']) {
    const bad = structuredClone(rec); bad.hops[1].request.url = h;
    assert.ok(findLeaks(bad, OPTS).some((l) => /Real host/.test(l)), h);
  }
  const text = JSON.stringify(rec);
  assert.match(checkRecordings([{ file: 'uc8.json', text }], { cast: CAST, realHosts: [] }).fails.join(), /realHosts/);
  assert.match(checkRecordings([{ file: 'uc8.json', text }], { cast: CAST }).fails.join(), /realHosts/);
});

test('R5 non-UUID identifiers get stable fakes: sub, act.sub, client_id, azp; a name under a user key becomes the persona', () => {
  const sec = Math.floor(START / 1000);
  const raw = rawRun();
  raw.hops[0].response.body.access_token = jwt({ sub: 'cmuir', client_id: 'ai-demo-client', azp: 'ai-demo-client', act: { sub: 'agent-bot-7' }, iat: sec, authorization_details: [{ type: 'booking', user: 'Dana Whitfield' }] });
  raw.reply = 'Done for cmuir via ai-demo-client.';
  // the RAR type is kept because the Mock run's token carries it
  const mock = { ...MOCK_UC8, hops: [{ kind: 'token', response: { body: { access_token: jwt({ authorization_details: [{ type: 'booking' }] }) } } }, ...MOCK_UC8.hops] };
  const rec = scrubRun(raw, { ...OPTS, mock });
  const p = decode(rec.hops[0].response.body.access_token).p;
  for (const k of ['sub', 'client_id', 'azp']) assert.ok(isPlaceholderUuid(p[k]), `${k}=${p[k]}`);
  assert.equal(p.client_id, p.azp, 'the same value keeps the same fake');
  assert.ok(isPlaceholderUuid(p.act.sub));
  assert.equal(p.authorization_details[0].user, NOT_KEPT);
  assert.equal(p.authorization_details[0].type, 'booking');
  assert.ok(!JSON.stringify(rec).includes('cmuir') && !JSON.stringify(rec).includes('ai-demo-client') && !JSON.stringify(rec).includes('agent-bot-7'));
  const bad = structuredClone(rec); bad.hops[0].response.body.extra = { sub: 'cmuir' };
  assert.ok(findLeaks(bad, OPTS).some((l) => /identifier/.test(l)));
});

test('R6 a base64 blob of UTF-8 text is decoded and scanned', () => {
  const blob = Buffer.from(`café — reçu pour ${PERSON}`, 'utf8').toString('base64');
  assert.deepEqual(Object.values(scrubRun(withBody({ blob }), OPTS).hops[1].response.body), [NOT_KEPT], 'the allowlist drops it whole');
  const planted = scrubRun(rawRun(), OPTS);
  planted.hops[1].response.body = { blob };
  assert.ok(findLeaks(planted, OPTS).some((l) => /encoded blob/.test(l)), 'the second layer decodes and scans it');
});

test('R7 a capture body over 16 KB answers 413, never hangs', async () => {
  const cap = createCapture({ mode: () => 'real', hosted: () => false, scrub: OPTS });
  const req = new EventEmitter();
  req.method = 'POST';
  req.destroy = () => {};
  req.resume = () => {};
  const out = {};
  const res = { writeHead: (s, h) => { out.status = s; out.headers = h; }, end: (b) => { out.body = b; } };
  const done = cap.route(req, res);
  req.emit('data', Buffer.alloc(17000, 'a'));
  req.emit('end');
  const t = await Promise.race([done.then(() => 'answered'), new Promise((r) => setTimeout(() => r('hung'), 500))]);
  assert.equal(t, 'answered');
  assert.equal(out.status, 413);
});

test('R8 replay ignores a recording file over the size cap, with the reason', () => {
  const rec = scrubRun(rawRun(), OPTS);
  const dir = labWith([rec], { 'uc9.json': JSON.stringify({ ...rec, useCase: 'UC9', reply: 'x'.repeat(2_200_000) }) });
  const rp = loadRecordings({ dir, labVersion: '1.4.0', now: () => day(1), env: {} });
  assert.equal(rp.find('UC9', rec.params), null);
  assert.match(rp.doctorChecks().map((c) => c.detail).join('\n'), /uc9\.json: too large/);
  assert.ok(rp.find('UC8', rec.params));
});

// ---------- Second review (2026-12-07): each case failed before its fix ----------
import { MAX_FILE_BYTES } from './replay.mjs';

test('S1 a tool name and a header name are not people: params.name and {name,value} names survive, the value is still redacted', () => {
  const raw = rawRun();
  const key = 'sk-' + 'abcdefgh12345678';
  raw.hops[1].request.body = { jsonrpc: '2.0', method: 'tools/call', params: { name: 'get_balance', arguments: { account: 'checking' } } };
  raw.hops[1].request.headers = [{ name: 'x-api-key', value: key }, { name: 'Accept', value: 'application/json' }];
  raw.reply = 'Tool: get_balance. I used get_balance for Dana Whitfield.';
  // the tool name is kept because the Mock run calls the same tool; this Mock run has no reply
  const mock = { params: MOCK_UC8.params, hops: [MOCK_UC8.hops[0], { kind: 'gateway', tool: 'get_balance' }] };
  const rec = scrubRun(raw, { ...OPTS, mock });
  assert.equal(rec.hops[1].request.body.params.name, 'get_balance');
  assert.equal(rec.hops[1].request.headers[0].name, 'x-api-key');
  assert.equal(rec.hops[1].request.headers[1].name, 'Accept');
  assert.ok(!JSON.stringify(rec).includes(key), 'the header value is redacted');
  assert.equal(rec.reply, REPLY_PLACEHOLDER, 'a Real reply is never committed');
  // a person's name under a user object (and in an id token) still becomes the persona
  assert.ok(!JSON.stringify(rec).includes('Whitfield'));
});

test('S2 pwd, passphrase, passWord, otp, pin and mfa_code are secret keys; spinner and opinion are not', () => {
  const body = { pwd: 'hunter2-x', passphrase: 'correct horse', passWord: 'p4ss-x', otp: '123456', pin: '4321', mfa_code: '998877', spinner: 'on', opinion: 'fine' };
  const rec = scrubRun(withBody(body), OPTS);
  const b = rec.hops[1].response.body;
  for (const k of ['pwd', 'passphrase', 'passWord', 'otp', 'pin', 'mfa_code']) assert.equal(b[k], '[write-only]', k);
  // round 6: not a secret, but not on the allowlist either: the key is renamed and the value is not kept
  assert.ok(!Object.hasOwn(b, 'spinner') && !Object.hasOwn(b, 'opinion'), 'unknown keys are renamed');
  assert.deepEqual(Object.values(b).filter((v) => v !== '[write-only]'), [NOT_KEPT, NOT_KEPT]);
  for (const [k, v] of Object.entries(body).slice(0, 6)) {
    const bad = structuredClone(rec); bad.hops[1].response.body[k] = v;
    assert.ok(findLeaks(bad, OPTS).some((l) => /credential/.test(l)), `findLeaks flags ${k}`);
    assert.ok(checkRecordings([{ file: 'uc8.json', text: JSON.stringify(bad) }], OPTS).fails.length > 0, `check-recordings fails ${k}`);
  }
});

test('S3 header shapes: HAR {name, value} objects and a flat string array under headers', () => {
  const opaque = 'FQoG' + 'dYXdzEJr-opaque-session-value-1';
  for (const headers of [[{ name: 'x-amz-security-token', value: opaque }], ['x-amz-security-token', opaque, 'Accept', 'application/json']]) {
    const raw = rawRun();
    raw.hops[1].request.headers = headers;
    const rec = scrubRun(raw, OPTS);
    assert.ok(!JSON.stringify(rec).includes(opaque), JSON.stringify(rec.hops[1].request.headers));
    assert.ok(JSON.stringify(rec.hops[1].request.headers).includes('x-amz-security-token'));
    const bad = structuredClone(rec); bad.hops[1].request.headers = headers;
    assert.ok(findLeaks(bad, OPTS).some((l) => /credential/.test(l)), `findLeaks flags ${JSON.stringify(headers).slice(0, 40)}`);
  }
});

test('S4 an email percent-encoded more than once is scrubbed and found', () => {
  const twice = PERSON.replace('@', '%252540');
  const raw = rawRun();
  raw.hops[1].request.url = `https://mcp.example/cb?login_hint=${twice}`;
  const rec = scrubRun(raw, OPTS);
  assert.ok(!JSON.stringify(rec).includes('whitfield'), rec.hops[1].request.url);
  const bad = structuredClone(rec); bad.hops[1].request.url = `https://mcp.example/cb?login_hint=${twice}`;
  assert.ok(findLeaks(bad, OPTS).some((l) => /email/.test(l)));
});

test('S5 an empty realHosts is refused by the scrubber, the capture route and replay', async () => {
  for (const realHosts of [[], undefined, ['  ']]) {
    assert.throws(() => scrubRun(rawRun(), { ...OPTS, realHosts }), (e) => e instanceof ScrubError && /realHosts/.test(e.message));
  }
  const cap = createCapture({ mode: () => 'real', hosted: () => false, scrub: { ...OPTS, realHosts: [] } });
  cap.hold('UC8', rawRun());
  const r = await cap.handle({ method: 'POST', body: { useCase: 'UC8' } });
  assert.equal(r.status, 422);
  assert.match(r.body.error, /realHosts/);
  const rec = scrubRun(rawRun(), OPTS);
  const dir = labWith([rec]);
  writeRec(dir, 'recordings.config.json', { cast: CAST, realHosts: [] });
  const rp = loadRecordings({ dir, labVersion: '1.4.0', now: () => day(1), env: {} });
  assert.equal(rp.find('UC8', rec.params), null);
  assert.match(rp.doctorChecks().map((c) => c.detail).join('\n'), /realHosts/);
});

test('S6 crafted input cannot stall the scan: linear time, a 32 KB string cap, a 256 KB file cap', () => {
  const crafted = ['a.', 'a@', '%41', 'eyJ', 'a-', 'Bearer ', 'aaaa.aaaa@', 'x'].map((p) => p.repeat(Math.ceil(8000 / p.length)).slice(0, 8000));
  const rec = scrubRun(rawRun(), OPTS);
  const big = structuredClone(rec);
  big.hops.push({ id: 3, kind: 'note', notes: [...crafted, ...crafted.slice(0, 2)] }); // ten strings of 8 KB: 80 KB, each under the per-string cap
  let t = performance.now();
  findLeaks(big, OPTS);
  assert.ok(performance.now() - t < 1000, `findLeaks on 80 KB of crafted text took ${Math.round(performance.now() - t)} ms`);
  const raw = rawRun();
  raw.hops.push({ id: 3, kind: 'note', notes: [...crafted, ...crafted.slice(0, 2)] });
  t = performance.now();
  try { scrubRun(raw, OPTS); } catch (e) { assert.ok(e instanceof ScrubError); }
  assert.ok(performance.now() - t < 1000, `scrubRun on 80 KB of crafted text took ${Math.round(performance.now() - t)} ms`);
  // runs that start a token over and over (eyJeyJ...), each just under the per-string cap: 180 KB in all
  const rawJwtish = rawRun(); rawJwtish.hops.push({ id: 3, kind: 'note', notes: Array.from({ length: 6 }, () => 'eyJ'.repeat(10000)) });
  t = performance.now();
  try { scrubRun(rawJwtish, OPTS); } catch (e) { assert.ok(e instanceof ScrubError); }
  assert.ok(performance.now() - t < 1000, `scrubRun on 180 KB of eyJ runs took ${Math.round(performance.now() - t)} ms`);
  // one string over 32 KB is a leak in a recording and is dropped from a raw run
  const long = structuredClone(rec); long.reply = 'word '.repeat(7000);
  assert.ok(findLeaks(long, OPTS).some((l) => /too long to scan/.test(l)));
  const rawLong = rawRun(); rawLong.hops[1].response.body = 'word '.repeat(7000);
  assert.ok(!JSON.stringify(scrubRun(rawLong, OPTS)).includes('word word word'));
  // a raw run over 256 KB is refused; replay's file cap is 256 KB
  const rawHuge = rawRun(); rawHuge.hops.push(...Array.from({ length: 40 }, (_, i) => ({ id: 10 + i, kind: 'note', note: 'z '.repeat(4000) })));
  assert.throws(() => scrubRun(rawHuge, OPTS), (e) => e instanceof ScrubError && /too large/.test(e.message));
  assert.equal(MAX_FILE_BYTES, 256 * 1024);
});

// ---------- Third review (2026-12-07, code review at 44a2d1fb): each case failed before its fix ----------
test('T1 a session or device field that holds an object or a boolean does not refuse the capture', () => {
  const rec = scrubRun(withBody({ session: { status: 'active', expires_in: 300 }, device: { type: 'phone' }, sid: true }), OPTS);
  // round 6: a type off the fixed list that the Mock run does not show is not kept
  assert.deepEqual(rec.hops[1].response.body.device, { type: NOT_KEPT });
  assert.deepEqual(rec.hops[1].response.body.session, { status: 'active', expires_in: 300 });
  assert.equal(rec.hops[1].response.body.sid, true);
  const bad = structuredClone(rec); bad.hops[1].response.body.session = 'sess-4471';
  assert.ok(findLeaks(bad, OPTS).some((l) => /session/.test(l)), 'a real session id string is still a leak');
});

test('T2 replay shifts only the times the scrubber rebased: small offsets and epoch seconds stay as recorded', () => {
  const sec = Math.floor(START / 1000);
  const raw = rawRun();
  raw.hops.push({ id: 3, kind: 'note', at: START + 500, t: 350, start: 0, end: 42, ts: sec });
  const rec = scrubRun(raw, OPTS);
  const rp = loadRecordings({ dir: labWith([rec]), labVersion: '1.4.0', now: () => day(1), env: {} });
  const hop = rp.find('UC8', rec.params).hops[2];
  assert.equal(hop.at, day(1).getTime() + 500);
  assert.deepEqual([hop.t, hop.start, hop.end, hop.ts], [350, 0, 42, sec]);
});

test('T3 a cast name in the run stays itself, so the recorded params still match the Mock params', () => {
  const raw = rawRun();
  raw.params = { flight: 'PGA214', cabin: 'business', passenger: 'Emma Hartley' };
  raw.reply += ' Passenger: Emma Hartley.';
  raw.hops.push({ id: 3, kind: 'booking', response: { status: 200, body: { passenger: { name: 'Emma Hartley' }, booker: { given_name: 'Dana' } } } });
  // the Mock run for the same params shows the passenger key; 'booker' it does not show
  const mock = { ...MOCK_UC8, params: { ...MOCK_UC8.params, passenger: 'Emma Hartley' }, hops: [...MOCK_UC8.hops, { kind: 'booking', response: { body: { passenger: { name: 'Emma Hartley' } } } }] };
  const rec = scrubRun(raw, { ...OPTS, mock });
  assert.deepEqual(rec.hops[2].response.body.passenger, { name: 'Emma Hartley' });
  assert.equal(rec.params.passenger, 'Emma Hartley');
  assert.ok(!JSON.stringify(rec.hops[2]).includes('Dana') && !Object.hasOwn(rec.hops[2].response.body, 'booker'));
  assert.ok(!JSON.stringify(rec).includes('Whitfield'));
  const rp = loadRecordings({ dir: labWith([rec]), labVersion: '1.4.0', now: () => day(1), env: {} });
  assert.ok(rp.find('UC8', { flight: 'PGA214', cabin: 'business', passenger: 'Emma Hartley' }));
});

test('T7 token-type and token-count fields are shown, not redacted; the token values still are', () => {
  const types = { subject_token_type: 'urn:ietf:params:oauth:token-type:access_token', actor_token_type: 'urn:ietf:params:oauth:token-type:id_token',
    requested_token_type: 'urn:ietf:params:oauth:token-type:access_token', issued_token_type: 'urn:ietf:params:oauth:token-type:access_token' };
  const usage = { prompt_tokens: 12, completion_tokens: 30, total_tokens: 42, cached_tokens: 0 };
  const rec = scrubRun(withBody({ ...types, usage, subject_token: ['opaque', 'subject', '1'].join('-'), actor_token: ['opaque', 'actor', '1'].join('-') }), OPTS);
  const b = rec.hops[1].response.body;
  for (const [k, v] of Object.entries(types)) assert.equal(b[k], v, k);
  assert.deepEqual(b.usage, usage);
  assert.equal(b.subject_token, '[redacted]');
  assert.equal(b.actor_token, '[redacted]');
});

// ---------- Round 4 review (2026-12-07, re-review at c861436e): each case failed before its fix; one test per shape ----------
import { createHash } from 'node:crypto';

const made = (...p) => p.join('-'); // made-up values, built at run time
const bareRun = ({ hops = [], reply = 'Done.', params = { flight: 'PGA214' } } = {}) => ({
  useCase: 'UC8', params, startedAt: START, labVersion: '1.4.0', outcome: 'PERMIT', reply,
  hops: [{ id: 1, kind: 'gateway', at: START + 10, request: { method: 'POST', url: 'https://mcp.example/mcp' }, response: { status: 200, body: { ok: true } } }, ...hops],
});
const planted = (hop) => ({ format: 'recording/1', useCase: 'X', params: {}, recordedAt: '2026-12-07', relTimes: [], hops: [hop] });
const flagged = (hop) => findLeaks(planted(hop), OPTS).length > 0;
const AGENT_KEY = made('agk', 'm4deUpValue7Qx9');

test('U1a the Privilege agent key as an object key: X-Agent-Access-Key, accessKey, agentKey, Ocp-Apim-Subscription-Key', () => {
  const keys = ['X-Agent-Access-Key', 'accessKey', 'agentKey', 'Ocp-Apim-Subscription-Key'];
  const rec = scrubRun(bareRun({ hops: [{ id: 2, kind: 'call', request: { headers: Object.fromEntries(keys.map((k, i) => [k, `${AGENT_KEY}${i}`])) } }] }), OPTS);
  assert.ok(!JSON.stringify(rec).includes(AGENT_KEY));
  for (const k of keys) assert.ok(flagged({ request: { headers: { [k]: AGENT_KEY } } }), `findLeaks flags ${k}`);
});

test('U1b the agent key in a flat header array', () => {
  const rec = scrubRun(bareRun({ hops: [{ id: 2, kind: 'call', request: { headers: ['X-Agent-Access-Key', AGENT_KEY, 'Accept', 'application/json'] } }] }), OPTS);
  assert.ok(!JSON.stringify(rec).includes(AGENT_KEY));
  assert.ok(flagged({ request: { headers: ['X-Agent-Access-Key', AGENT_KEY] } }));
});

test('U1c the agent key as a text line', () => {
  for (const line of [`X-Agent-Access-Key: ${AGENT_KEY}`, `Ocp-Apim-Subscription-Key: ${AGENT_KEY}`, `agentKey=${AGENT_KEY}`]) {
    const rec = scrubRun(bareRun({ hops: [{ id: 2, kind: 'note', note: `sent ${line}` }] }), OPTS);
    assert.ok(!JSON.stringify(rec).includes(AGENT_KEY), line);
    assert.ok(flagged({ note: `sent ${line}` }), `findLeaks flags ${line}`);
  }
});

const DANA = ['Dana', 'Whitfield'].join(' ');
test('U2a a name claim that is the only copy: the id token name is swapped in the reply', () => {
  const sec = Math.floor(START / 1000);
  const idToken = jwt({ iss: 'https://auth.pingone.example/as', sub: 'p-1', aud: 'web', iat: sec, exp: sec + 300, name: DANA });
  const rec = scrubRun(bareRun({ hops: [{ id: 2, kind: 'token', response: { body: { id_token: idToken } } }], reply: `Hello ${DANA}` }), OPTS);
  assert.ok(!JSON.stringify(rec).includes('Whitfield'), rec.reply);
});

test('U2b {id, name} with no person wrapper: a person-looking name beside an id is a person', () => {
  const rec = scrubRun(bareRun({ hops: [{ id: 2, kind: 'api', response: { body: { id: 'u-17', name: DANA } } }], reply: `Booked for ${DANA}.` }), OPTS);
  assert.ok(!JSON.stringify(rec).includes('Whitfield'));
  const prod = scrubRun(bareRun({ hops: [{ id: 2, kind: 'api', response: { body: { id: 'f-1', name: 'Chicago to Denver' } } }] }), OPTS);
  assert.equal(prod.hops[1].response.body.name, NOT_KEPT, 'free text is not kept; it is not swapped for a persona either');
});

test('U2c tools/call arguments.name is a person; the tool name is not', () => {
  const rec = scrubRun(bareRun({ hops: [{ id: 2, kind: 'tool-call', request: { body: { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'book_flight', arguments: { name: DANA, seat: '4A' } } } } }] }), OPTS);
  assert.equal(rec.hops[1].request.body.params.name, 'book_flight');
  assert.ok(!JSON.stringify(rec).includes('Whitfield'));
});

test('U2d a real name in params is swapped, so it never reaches the replay match key', () => {
  const rec = scrubRun(bareRun({ params: { flight: 'PGA214', passenger: DANA } }), OPTS);
  assert.ok(!JSON.stringify(rec).includes('Whitfield'), JSON.stringify(rec.params));
});

test('U2e person-prefixed *_name keys and PingOne name.formatted / given / family', () => {
  const body = { customer_name: DANA, passenger_name: 'Ravi Kapoor', name: { formatted: 'Lena Moreau', given: 'Lena', family: 'Moreau' } };
  const rec = scrubRun(bareRun({ hops: [{ id: 2, kind: 'api', response: { body } }], reply: 'Thanks Lena, Ravi and Dana.' }), OPTS);
  const text = JSON.stringify(rec);
  for (const n of ['Whitfield', 'Kapoor', 'Moreau', 'Lena', 'Ravi']) assert.ok(!text.includes(n), n);
});

test('U2f findLeaks has a name check: a person key outside the cast, or a collected name that survives', () => {
  assert.ok(findLeaks(planted({ response: { body: { given_name: 'Ravi' } } }), OPTS).some((l) => /person name/.test(l)));
  assert.ok(findLeaks(planted({ response: { body: { user: { name: DANA } } } }), OPTS).some((l) => /person name/.test(l)));
  assert.deepEqual(findLeaks(planted({ response: { body: { user: { name: 'Emma Hartley' }, given_name: 'Sam' } } }), OPTS), []);
  assert.ok(findLeaks(planted({ note: `Hi ${DANA}` }), { ...OPTS, names: [DANA] }).some((l) => /person name/.test(l)));
});

const OPAQUE = made('opq', 'R7mDeUpV4lue9');
test('U3a Postman {key, value}: the value is judged by key; the key (a header name) stays', () => {
  const rec = scrubRun(bareRun({ hops: [{ id: 2, kind: 'call', request: { header: [{ key: 'x-api-key', value: OPAQUE }, { key: 'Accept', value: 'application/json' }] } }] }), OPTS);
  assert.ok(!JSON.stringify(rec).includes(OPAQUE));
  assert.equal(rec.hops[1].request.header[0].key, 'x-api-key');
  assert.ok(flagged({ request: { header: [{ key: 'x-api-key', value: OPAQUE }] } }));
});

test('U3b a split {type: "Bearer", value}', () => {
  const rec = scrubRun(bareRun({ hops: [{ id: 2, kind: 'call', request: { auth: { type: 'Bearer', value: OPAQUE } } }] }), OPTS);
  assert.ok(!JSON.stringify(rec).includes(OPAQUE));
  assert.ok(flagged({ request: { auth: { type: 'Bearer', value: OPAQUE } } }));
});

test('U3c {name: "password", val}', () => {
  const rec = scrubRun(bareRun({ hops: [{ id: 2, kind: 'form', request: { fields: [{ name: 'password', val: OPAQUE }] } }] }), OPTS);
  assert.ok(!JSON.stringify(rec).includes(OPAQUE));
  assert.ok(flagged({ request: { fields: [{ name: 'password', val: OPAQUE }] } }));
});

test('U3d ?key=<opaque> in a URL', () => {
  const url = `https://maps.example/api?q=den&key=${OPAQUE}`;
  const rec = scrubRun(bareRun({ hops: [{ id: 2, kind: 'call', request: { url } }] }), OPTS);
  assert.ok(!JSON.stringify(rec).includes(OPAQUE), rec.hops[1].request.url);
  assert.ok(flagged({ request: { url } }));
});

test('U3e X-Amz-Signature in a presigned URL', () => {
  const sig = 'a1b2c3d4'.repeat(8);
  const url = `https://bucket.s3.example/receipt.pdf?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Expires=300&X-Amz-Signature=${sig}`;
  const rec = scrubRun(bareRun({ hops: [{ id: 2, kind: 'call', request: { url } }] }), OPTS);
  assert.ok(!JSON.stringify(rec).includes(sig), rec.hops[1].request.url);
  assert.ok(flagged({ request: { url } }));
});

test('U3f text "token: <opaque>"', () => {
  const rec = scrubRun(bareRun({ hops: [{ id: 2, kind: 'note', note: `got token: ${OPAQUE}` }] }), OPTS);
  assert.ok(!JSON.stringify(rec).includes(OPAQUE));
  assert.ok(flagged({ note: `got token: ${OPAQUE}` }));
});

test('U3g bare key, signature and x_amz_signature fields', () => {
  for (const k of ['key', 'signature', 'x_amz_signature']) {
    const rec = scrubRun(bareRun({ hops: [{ id: 2, kind: 'api', response: { body: { [k]: OPAQUE } } }] }), OPTS);
    assert.ok(!JSON.stringify(rec).includes(OPAQUE), k);
    assert.ok(flagged({ response: { body: { [k]: OPAQUE } } }), `findLeaks flags ${k}`);
  }
});

test('U4a token types are kept only when they are a URN or Bearer / DPoP / N_A', () => {
  const body = { subject_token_type: OPAQUE, token_type: `${OPAQUE}x`, actor_token_type: 'urn:ietf:params:oauth:token-type:id_token', issued_token_type: 'N_A', requested_token_type: 'urn:ietf:params:oauth:token-type:access_token' };
  const rec = scrubRun(bareRun({ hops: [{ id: 2, kind: 'token', response: { body } }] }), OPTS);
  const b = rec.hops[1].response.body;
  assert.ok(!JSON.stringify(rec).includes(OPAQUE));
  assert.equal(b.actor_token_type, body.actor_token_type);
  assert.equal(b.issued_token_type, 'N_A');
  assert.ok(flagged({ response: { body: { subject_token_type: OPAQUE } } }));
});

test('U4b token counts are kept only as numbers; tokens: { access } is a secret', () => {
  const body = { tokens: { access: OPAQUE }, usage: { prompt_tokens: 12, total_tokens: 40, prompt_tokens_details: { cached_tokens: 0 } }, completion_tokens: `${OPAQUE}y` };
  const rec = scrubRun(bareRun({ hops: [{ id: 2, kind: 'llm', response: { body } }] }), OPTS);
  assert.ok(!JSON.stringify(rec).includes(OPAQUE));
  assert.deepEqual(rec.hops[1].response.body.usage, body.usage);
  assert.ok(flagged({ response: { body: { tokens: { access: OPAQUE } } } }));
});

test('U5 two recordings with the same use case and params: replay warns and keeps one; check-recordings fails', () => {
  const rec = scrubRun(rawRun(), OPTS);
  const dir = labWith([rec], { 'uc8-again.json': JSON.stringify({ ...rec, reply: 'the other one' }) });
  const rp = loadRecordings({ dir, labVersion: '1.4.0', now: () => day(1), env: {} });
  assert.match(rp.doctorChecks().map((c) => c.detail).join('\n'), /same use case and params/);
  assert.equal(rp.list().length, 1);
  const files = ['uc8.json', 'uc8-again.json'].map((f) => ({ file: f, text: fs.readFileSync(path.join(dir, f), 'utf8') }));
  assert.match(checkRecordings(files, { ...OPTS, now: day(1) }).fails.join('\n'), /same use case and params/);
});

test('U6 three thousand names are swapped in well under the old 7.7 s (one pass per string)', () => {
  const word = (i) => `Zq${String.fromCharCode(97 + (i % 26))}${String.fromCharCode(97 + (Math.floor(i / 26) % 26))}${String.fromCharCode(97 + (Math.floor(i / 676) % 26))}`;
  const people = Array.from({ length: 3000 }, (_, i) => ({ given_name: word(i) }));
  const raw = bareRun({ hops: [{ id: 2, kind: 'api', response: { body: { people } } }], reply: people.slice(0, 500).map((p) => p.given_name).join(', ') });
  const t = performance.now();
  const rec = scrubRun(raw, OPTS);
  const ms = performance.now() - t;
  assert.ok(ms < 2000, `scrubRun with 3000 names took ${Math.round(ms)} ms`);
  assert.ok(!rec.reply.includes('Zq'), rec.reply.slice(0, 80));
});

test('U7 scrub.mjs imports nothing from hop-detail (no vendor path to agree on); its copied key sets still cover hop-detail\'s', async () => {
  const src = fs.readFileSync(path.join(HERE, 'scrub.mjs'), 'utf8');
  assert.doesNotMatch(src, /^import .*hop-detail/m);
  const hd = await import('../hop-detail/hopDetail.mjs');
  for (const k of hd.WRITE_ONLY) assert.ok(WRITE_ONLY_KEYS.has(k), `write-only ${k}`);
  for (const k of hd.TOKEN_KEYS) assert.ok(TOKEN_KEY_SET.has(k), `token key ${k}`);
  const pin = fs.readFileSync(path.join(HERE, 'recordings.sha256'), 'utf8');
  assert.doesNotMatch(pin, /hop-detail/, 'nothing from hop-detail is pinned here any more');
});

test('U8 a time inside a JSON-string body is listed in relTimes and shifted on replay', () => {
  const raw = rawRun();
  raw.hops.push({ id: 3, kind: 'note', response: { body: JSON.stringify({ ts: START + 700, t: 5 }) } });
  const rec = scrubRun(raw, OPTS);
  assert.ok(rec.relTimes.some((p) => p.includes('#')), JSON.stringify(rec.relTimes));
  const rp = loadRecordings({ dir: labWith([rec]), labVersion: '1.4.0', now: () => day(1), env: {} });
  const body = JSON.parse(rp.find('UC8', rec.params).hops[2].response.body);
  assert.deepEqual(body, { ts: day(1).getTime() + 700, t: 5 });
});

// ---------- Allowlist (owner decision 2026-12-07): each shape from review rounds 4 and 5 comes out scrubbed by the allowlist ALONE ----------
// allowlistRun is scrubRun without the second layer (findLeaks, the denylist): these pass with the denylist out of the picture.
test('V1 every round-4/5 shape is scrubbed by the allowlist alone (denylist disabled): keys, headers, names, prose, blobs, PEM, cloud keys, IBAN, phone', async () => {
  const util = await import('node:util');
  const K = ['Zq9', 'Lm4', 'Xw7', 'Pv2', 'Rt8', 'Hy3'].join('');
  const NAME = ['Dana', 'Whitfield'].join(' ');
  const IBAN = ['DE89', '3704', '0044', '0532', '0130', '00'].join('');
  const PHONE = ['+1', '415', '555', '0199'].join(' ');
  const ASIA = ['AS', 'IA', 'ABCDEFGH', 'IJKLMNOP'].join('');
  const b64s = (s) => Buffer.from(s).toString('base64');
  const pem = ['-----BEGIN PRIVATE KEY-----', `MIIEv${K}AAA`, '-----END PRIVATE KEY-----'].join('\n');
  const opts = { cast: CAST, realHosts: ['gw.internal-real.net'] };
  const run = (hop, extra = {}) => ({ useCase: 'uc', params: {}, startedAt: START, labVersion: '1', outcome: 'PERMIT', hops: [{ n: 1, kind: 'api-call', at: START, ...hop }], reply: 'done', ...extra });
  const cases = [
    ['?agentAccessKey= in a URL', { request: { url: `https://gw.example/mcp?agentAccessKey=${K}` } }, K],
    ['AgentAccessKey= in text', { note: `sent AgentAccessKey=${K}` }, K],
    ['util.inspect { agentAccessKey }', { response: { body: { log: util.inspect({ agentAccessKey: K }) } } }, K],
    ['privilegeAgentKey', { response: { body: { privilegeAgentKey: K } } }, K],
    ['a form body agentAccessKey=k&x=1', { request: { body: `agentAccessKey=${K}&x=1` } }, K],
    ['agent key: k (a label with a space)', { response: { body: { log: `agent key: ${K}` } } }, K],
    ['flat header array under req_headers', { request: { req_headers: ['X-Agent-Access-Key', K] } }, K],
    ['flat header array under httpHeaders', { request: { httpHeaders: ['X-Agent-Access-Key', K] } }, K],
    ['flat header array under header', { request: { header: ['x-agent-access-key', K] } }, K],
    ['{k, v} pairs', { request: { headers: [{ k: 'X-Agent-Access-Key', v: K }] } }, K],
    ['{header, value} pairs', { request: { headers: [{ header: 'X-Agent-Access-Key', value: K }] } }, K],
    ['{field, value} pairs', { request: { fields: [{ field: 'agentKey', value: K }] } }, K],
    ['preferred_name', { response: { body: { preferred_name: NAME } } }, 'Whitfield'],
    ['legal_name', { response: { body: { legal_name: NAME } } }, 'Whitfield'],
    ['surname / lastname / firstname', { response: { body: { surname: 'Whitfield', lastname: 'Whitfield', firstname: 'Dana' } } }, 'Whitfield'],
    ['fullname', { response: { body: { fullname: NAME } } }, 'Whitfield'],
    ['{name, tier} tool result with no id', { response: { body: { result: { name: NAME, tier: 'Gold' } } } }, 'Whitfield'],
    ['creditorName in a re-issued JWT', { response: { body: { access_token: jwt({ sub: 'u1', authorization_details: [{ type: 'payment_initiation', creditorName: NAME, creditorAccount: { iban: IBAN } }] }) } } }, 'Whitfield'],
    ['beneficiary.name in a re-issued JWT', { response: { body: { access_token: jwt({ sub: 'u1', authorization_details: [{ type: 'x', beneficiary: { name: NAME } }] }) } } }, 'Whitfield'],
    ['a name in the act claim', { response: { body: { access_token: jwt({ sub: 'u1', act: { sub: 'agent', name: NAME } }) } } }, 'Whitfield'],
    ['a name as sub', { response: { body: { access_token: jwt({ sub: NAME }) } } }, 'Whitfield'],
    ['an upper-case name', { response: { body: { holder_label: NAME.toUpperCase() } } }, 'WHITFIELD', { reply: `Hello ${NAME.toUpperCase()}` }],
    ['a base64 name', { response: { body: { blob: b64s(`user ${NAME} signed in ok`) } } }, 'Whitfield'],
    ['prose "Customer name: ..."', { response: { body: { log: `Customer name: ${NAME}` } } }, 'Whitfield'],
    ['params.query prose', {}, 'Whitfield', { params: { query: `book for ${NAME}` } }],
    ['a Real reply', {}, 'Whitfield', { reply: `Booked for ${NAME}` }],
    ['a PEM block', { response: { body: { err: `key=${pem}` } } }, `MIIEv${K}`],
    ['an ASIA key', { response: { body: { log: `using ${ASIA}` } } }, ASIA],
    ['a bare ya29. token', { response: { body: { log: `got ya29.${K}${K}` } } }, `ya29.${K}`],
    ['github_pat_', { response: { body: { log: `github_pat_11${K}${K}${K}` } } }, `github_pat_11${K}`],
    ['?code= in a URL', { request: { url: `https://app.example/cb?code=${K}&state=s` } }, K],
    ['pw= in text', { response: { body: { log: `pw=${K}` } } }, K],
    ['userPassword= in text', { response: { body: { log: `userPassword=${K}` } } }, K],
    ['an IBAN', { response: { body: { result: { iban: IBAN } } } }, IBAN],
    ['a phone number', { response: { body: { result: { phone: PHONE } } } }, '555 0199'],
    ['an IBAN and a phone in prose', { response: { body: { text: `Pay ${IBAN}, call ${PHONE}` } } }, '555 0199'],
  ];
  const deep = (rec) => { let s = JSON.stringify(rec); for (const t of s.match(JWT_RE) || []) s += JSON.stringify(decode(t).p); return s; };
  for (const [label, hop, needle, extra] of cases) {
    const rec = allowlistRun(run(hop, extra), opts);
    const out = deep(rec);
    assert.ok(!out.includes(needle), `${label}: ${needle} survives`);
    assert.ok(!out.toLowerCase().includes('whitfield'), `${label}: a name part survives`);
    assert.ok(!out.includes(K), `${label}: the key survives`);
  }
});

test('V2 the allowlist keeps what the views render: verdicts, kinds, status codes, claim and scope names, token types, counts, tool names, cast values', () => {
  const access = jwt({ iss: 'https://idp.mock.example/as', sub: 'u-1', aud: 'https://mcp.pingair.example', scope: 'openid flights:book', act: { sub: 'agent-9' }, exp: Math.floor(START / 1000) + 300, iat: Math.floor(START / 1000), token_type: 'Bearer' });
  const raw = { useCase: 'UC8', params: { flight: 'PGA214', cabin: 'business' }, startedAt: START, labVersion: '1', outcome: 'CONSTRAINED', reply: 'real words',
    hops: [{ n: 1, kind: 'tool-dispatched', from: 'agent', to: 'mcp', verdict: 'ok', tool: 'book_airline_flight', at: START + 5, traceparent: '00-abc-def-01',
      stages: [{ name: 'real stage text', result: 'pass' }], decision: { outcome: 'PERMIT', by: 'a person', reasons: ['why'] },
      request: { method: 'POST', url: 'https://gw.internal-real.net/mcp/tools?agentKey=zz', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${access}` },
        body: { jsonrpc: '2.0', method: 'tools/call', params: { name: 'book_airline_flight', arguments: { flight: 'PGA9', passenger: 'Emma Hartley' } } } },
      response: { status: 403, body: { error: 'access_denied', decision: 'DENY', usage: { input_tokens: 12, output_tokens: 3 }, issued_token_type: 'urn:ietf:params:oauth:token-type:access_token', isError: true } } }] };
  const mock = { params: { flight: 'PGA214', cabin: 'business' }, reply: 'The Mock reply for UC8.', hops: [{ kind: 'tool-dispatched', tool: 'book_airline_flight', request: { body: { params: { arguments: { flight: 'PGA214', passenger: 'Sam Okafor' } } } }, label: 'Tool dispatched', stages: [{ name: 'Policy', result: 'pass' }], decision: { by: 'policy', reasons: ['Mock reason'] } },
    { kind: 'token', response: { body: { scope: 'openid flights:book' } } }] };
  const rec = allowlistRun(raw, { cast: CAST, realHosts: ['gw.internal-real.net'], mock });
  const h = rec.hops[0];
  assert.deepEqual([h.kind, h.from, h.to, h.verdict, h.tool, h.label], ['tool-dispatched', 'agent', 'mcp', 'ok', 'book_airline_flight', 'Tool dispatched']);
  assert.equal(h.at, 5);
  assert.deepEqual(h.stages, [{ name: 'Policy', result: 'pass' }]);
  assert.deepEqual(h.decision, { outcome: 'PERMIT', by: 'policy', reasons: ['Mock reason'] });
  assert.equal(h.request.method, 'POST');
  assert.equal(h.request.url, 'https://gateway.example/mcp/tools?agentKey=[redacted]');
  assert.equal(h.request.headers['Content-Type'], 'application/json');
  // a value the Mock run does not vouch for becomes the Mock value at the same place (PGA9 -> PGA214); a cast value stays
  assert.deepEqual(h.request.body.params, { name: 'book_airline_flight', arguments: { flight: 'PGA214', passenger: 'Emma Hartley' } });
  assert.equal(h.request.body.method, 'tools/call');
  assert.deepEqual(h.response.body, { error: 'access_denied', decision: 'DENY', usage: { input_tokens: 12, output_tokens: 3 }, issued_token_type: 'urn:ietf:params:oauth:token-type:access_token', isError: true });
  assert.equal(h.response.status, 403);
  const p = decode(h.request.headers.Authorization.split(' ')[1]).p;
  assert.equal(p.scope, 'openid flights:book');
  assert.equal(p.aud, 'https://mcp.pingair.example');
  assert.equal(p.token_type, 'Bearer');
  assert.ok(isPlaceholderUuid(p.sub) && isPlaceholderUuid(p.act.sub));
  assert.deepEqual([p.iat, p.exp], [0, 300]);
  assert.deepEqual(rec.params, { flight: 'PGA214', cabin: 'business' }, 'params equal to the Mock params are kept, so replay still matches');
  assert.equal(rec.reply, 'The Mock reply for UC8.', 'the Mock reply for the same use case replaces the Real prose');
  assert.equal(rec.outcome, 'CONSTRAINED');
  assert.deepEqual(findLeaks(rec, { cast: CAST, realHosts: ['gw.internal-real.net'] }), []);
});

// ---------- Round 6 (Peer 87 review of a9720f1e): a value is kept only when a fixed list or the Mock run vouches for it ----------
const R6 = (() => {
  const KL = ['Zq', 'Lm', 'Xw', 'Pv', 'Rt', 'Hy', 'Ab', 'Cd'].join('');
  const K = ['Zq9', 'Lm4', 'Xw7', 'Pv2', 'Rt', 'Hy'].join('');
  const PHONE = Number(['415', '555', '0199'].join(''));
  const OTP = Number(['482', '913'].join(''));
  const opts = { cast: CAST, realHosts: ['gw.internal-real.net'], extraClaims: ['tier'] };
  const run = (hop, extra = {}) => ({ useCase: 'uc', params: {}, startedAt: START, labVersion: '1.0.0', outcome: 'PERMIT', hops: [{ n: 1, kind: 'api-call', from: 'agent', to: 'api', at: START, ...hop }], reply: 'done', ...extra });
  const body = (b) => ({ response: { status: 200, body: b } });
  const deep = (rec) => { let s = JSON.stringify(rec); for (const t of s.match(JWT_RE) || []) s += JSON.stringify(decode(t).p); return s; };
  return { KL, K, PHONE, OTP, opts, run, body, deep };
})();

test('W1 B-1: a 2-element array keeps its first entry only as a header name under a header-ish key (tuples, also inside a JSON string)', () => {
  const { K, opts, run, body, deep } = R6;
  for (const [label, b, needle] of [
    ['name tuple', { passengers: [['Whitfield', 'Dana']] }, /whitfield/i],
    ['key tuple', { creds: [[K, 'primary']] }, K],
    ['ids tuple', { rows: [['dana_whitfield', 3]] }, /whitfield/i],
    ['JSON string of tuples', JSON.stringify({ rows: [[K, 1]] }), K],
  ]) {
    const out = deep(allowlistRun(run(body(b)), opts));
    assert.ok(typeof needle === 'string' ? !out.includes(needle) : !needle.test(out), `${label}: ${out}`);
  }
  const kept = allowlistRun(run({ request: { headers: [['Content-Type', 'application/json'], ['X-Agent-Access-Key', K]] } }), opts).hops[0].request.headers;
  assert.deepEqual(kept, [['Content-Type', 'application/json'], ['X-Agent-Access-Key', '[write-only]']], 'header tuples keep their names');
});

test('W2 B-2: a URL path segment is kept only from a fixed route-word list or when the Mock hop has it at that place (url, iss/aud/htu, authorization_details.locations)', () => {
  const { KL, opts, run, body, deep } = R6;
  const tok = (p) => jwt({ sub: 'u1', ...p });
  for (const [label, hop] of [
    ['url path name', { request: { method: 'GET', url: 'https://gw.example/users/dana.whitfield/profile' } }],
    ['url path capital name', { request: { url: 'https://gw.example/users/Whitfield' } }],
    ['url path letters key', { request: { url: `https://gw.example/keys/${KL}` } }],
    ['iss path', body({ access_token: tok({ iss: 'https://idp.example/users/whitfield' }) })],
    ['aud path', body({ access_token: tok({ aud: `https://api.example/keys/${KL}` }) })],
    ['htu path', body({ access_token: tok({ htu: 'https://api.example/users/whitfield' }) })],
    ['authorization_details.locations', body({ access_token: tok({ authorization_details: [{ type: 'x', locations: ['https://bank.example/acct/whitfield'] }] }) })],
  ]) {
    const out = deep(allowlistRun(run(hop), opts));
    assert.ok(!/whitfield/i.test(out) && !out.includes(KL), `${label}: ${out}`);
  }
  const fixed = allowlistRun(run({ request: { url: 'https://idp.example/as/token' } }), opts).hops[0].request.url;
  assert.equal(fixed, 'https://idp.example/as/token', 'fixed route words stay');
  const mock = { hops: [{ kind: 'api-call', request: { url: 'https://gw.example/trips/upcoming' } }] };
  assert.equal(allowlistRun(run({ request: { url: 'https://gw.example/trips/upcoming' } }), { ...opts, mock }).hops[0].request.url, 'https://gw.example/trips/upcoming', 'the Mock hop vouches for its own segments');
  assert.equal(allowlistRun(run({ request: { url: 'https://gw.example/trips/upcoming' } }), opts).hops[0].request.url, 'https://gw.example/:id/:id', 'without a Mock run only the fixed list applies');
});

test('W3 shape rules are bounded: status, error, type, decision, outcome, action, name, method, scope, amr, content_type, kind, from/to and keys need a fixed list or the Mock run', () => {
  const { KL, opts, run, body, deep } = R6;
  const tok = (p) => jwt({ sub: 'u1', ...p });
  const cases = [
    ['status snake', body({ status: 'dana_whitfield' })], ['error word', body({ error: 'whitfield' })], ['type letters', body({ type: KL })],
    ['type dotted', body({ type: 'Dana.Whitfield' })], ['decision upper', body({ decision: 'WHITFIELD' })], ['name snake', body({ user: { name: 'dana_whitfield' } })],
    ['action snake', body({ action: 'dana_whitfield' })], ['hop.tool word', { tool: 'Whitfield', ...body({ owner: { name: 'Whitfield' } }) }],
    ['method dotted', body({ method: 'dana.whitfield' })], ['scope name', body({ scope: 'openid dana.whitfield' })], ['scope letters', body({ scope: KL })],
    ['kv key', { kv: [['Dana_Whitfield', 'x']] }], ['form field name', { request: { body: 'Dana_Whitfield=1&x=2' } }],
    ['header pair name', { request: { headers: [{ name: 'Whitfield', value: 'x' }] } }], ['header object key', { request: { headers: { 'X-User-Whitfield': 'v' } } }],
    ['object key person', body({ accounts: { DanaWhitfield: { balance: 1 } } })], ['object key letters', body({ keys: { [KL]: true } })],
    ['query name', { request: { url: 'https://gw.example/x?dana_whitfield=1' } }],
    ['amr word', body({ id_token: tok({ amr: ['whitfield'] }) })], ['extraClaims word', body({ id_token: tok({ tier: 'Whitfield' }) })],
    ['from/to word', { from: 'whitfield', to: 'agent' }], ['kind word', { kind: 'dana-whitfield' }],
    ['authorization_details actions', body({ access_token: tok({ authorization_details: [{ type: 'x', actions: ['dana_whitfield'] }] }) })],
    ['authorization_details type', body({ access_token: tok({ authorization_details: [{ type: KL }] }) })],
    ['content_type', body({ content_type: 'text/dana.whitfield' })],
    ['params key', {}, { params: { dana_whitfield: 'x' } }], ['useCase prose', {}, { useCase: 'book for Dana Whitfield' }],
    ['labVersion prose', {}, { labVersion: 'Dana Whitfield' }], ['outcome upper', {}, { outcome: 'WHITFIELD' }],
  ];
  for (const [label, hop, extra] of cases) {
    let out;
    try { out = deep(allowlistRun(run(hop, extra), opts)); } catch (e) { assert.ok(e instanceof ScrubError, `${label}: ${e.message}`); continue; }
    assert.ok(!/whitfield/i.test(out) && !out.includes(KL), `${label}: ${out.slice(0, 300)}`);
  }
  // The same words are kept when the Mock run uses them under the same key (they are the Mock's made-up values, not Real ones).
  const mock = { hops: [{ kind: 'api-call', tool: 'lookup_trip', response: { body: { status: 'checked_in', type: 'itinerary', fare_class: 'flex' } } }] };
  const r = allowlistRun(run({ tool: 'lookup_trip', ...body({ status: 'checked_in', type: 'itinerary', fare_class: 'flex' }) }), { ...opts, mock }).hops[0];
  assert.deepEqual([r.tool, r.response.body.status, r.response.body.type, r.response.body.fare_class], ['lookup_trip', 'checked_in', 'itinerary', 'flex']);
  const fixed = allowlistRun(run(body({ status: 'pending_approval', error: 'access_denied', decision: 'PERMIT', content_type: 'application/json', scope: 'openid profile' })), opts).hops[0].response.body;
  assert.deepEqual(fixed, { status: 'pending_approval', error: 'access_denied', decision: 'PERMIT', content_type: 'application/json', scope: 'openid profile' }, 'fixed lists stay');
});

test('W4 numbers have ranges: status and code 100-599, n and answers small, counts and expires_in as they are, anything else the Mock value or 0', () => {
  const { PHONE, OTP, opts, run, body } = R6;
  const out = allowlistRun(run({ answers: PHONE, ...body({ code: OTP, status_code: PHONE, value: PHONE, expires_in: 300, usage: { input_tokens: 12 } }) }, {}), opts);
  const h = out.hops[0];
  assert.equal(h.answers, undefined);
  assert.deepEqual(h.response.body, { code: 0, status_code: 0, value: 0, expires_in: 300, usage: { input_tokens: 12 } });
  assert.equal(h.response.status, 200);
  assert.equal(allowlistRun(run({ n: PHONE }), opts).hops[0].n, 1, 'a huge n becomes the position');
  const mock = { hops: [{ kind: 'api-call', response: { body: { seats: 2 } } }] };
  assert.equal(allowlistRun(run(body({ seats: 9 })), { ...opts, mock }).hops[0].response.body.seats, 2, 'the Mock value stands in');
});

test('W5 a long value is cut off before any value rule: a 300-character status or snake name is not kept', () => {
  const { opts, run, body } = R6;
  const b = allowlistRun(run(body({ status: 'a'.repeat(300), name: `a_${'b'.repeat(300)}` })), opts).hops[0].response.body;
  assert.deepEqual(b, { status: NOT_KEPT, name: NOT_KEPT });
  // The cap comes before the vouching rules: a long value the cast list or the Mock run vouches for is still not kept.
  const longStatus = `pending_${'c'.repeat(300)}`;
  const longName = `Emma ${'d'.repeat(300)}`;
  const mock = { hops: [{ kind: 'api-call', response: { body: {} } }, { kind: 'policy-check', response: { body: { status: longStatus } } }] };
  const c = allowlistRun(run(body({ status: longStatus, passenger: longName })), { ...opts, cast: [{ name: longName }], mock }).hops[0].response.body;
  assert.equal(c.status, NOT_KEPT, 'the Mock run shows it, but it is too long');
  assert.ok(!JSON.stringify(c).includes(longName), 'a cast value, but too long');
});
