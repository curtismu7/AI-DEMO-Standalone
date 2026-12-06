import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { redact, claimDiff, enrichHop, validateHop, factFor, fillSpec } from './hopDetail.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const catalog = JSON.parse(fs.readFileSync(path.join(here, 'hop-catalog.json'), 'utf8'));
// A fake JWT-shaped string, built at runtime so secret scanners do not flag a literal.
const jwt = ['eyJhbGciOiJFUzI1NiJ9', 'eyJzdWIiOiJhbGV4Lm1vcmdhbiJ9', 'c2lnbmF0dXJlLXNpZ25hdHVyZQ'].join('.');
const raw = (over = {}) => ({ n: 4, kind: 'token-exchange', label: 'Token exchange', from: 'bff', to: 'idp', verdict: 'ok', traceparent: '00-a-b-01',
  request: { method: 'POST', url: 'https://idp.mock.example/as/token', headers: { authorization: `Bearer ${jwt}` }, body: `grant_type=x&subject_token=${jwt}&client_secret=s3cret&scope=balance:read` },
  response: { status: 200, body: { access_token: jwt, scope: 'balance:read' } }, ...over });

test('every catalog entry has a spec with refs or an explicit none', () => {
  for (const [k, e] of Object.entries(catalog.kinds)) {
    assert.ok(e.title && e.fact, `${k} title/fact`);
    const h = enrichHop({ n: 1, kind: k, label: k, from: 'a', to: 'b' }, catalog);
    assert.deepEqual(validateHop(h, catalog), [], k);
  }
});

test('catalog carries no real hosts: only .example/.invalid or spec sites', () => {
  const urls = JSON.stringify(catalog).match(/https?:\/\/[^\s"]+/g) ?? [];
  const ok = /^https:\/\/(www\.rfc-editor\.org|openid\.net|modelcontextprotocol\.io|a2a-protocol\.org|docs\.oasis-open\.org|personalagentprotocol\.org|datatracker\.ietf\.org)\//;
  for (const u of urls) assert.match(u, ok);
  assert.doesNotMatch(JSON.stringify(catalog), /ping-devops|localhost|127\.0\.0\.1/);
});

test('redact: token keys, bearer header, form params, write-only, stray JWTs', () => {
  const r = enrichHop(raw(), catalog);
  assert.equal(r.request.headers.authorization, 'Bearer [redacted-jwt]');
  assert.match(r.request.body, /subject_token=\[redacted\]/);
  assert.match(r.request.body, /client_secret=\[write-only\]/);
  assert.match(r.request.body, /scope=balance:read/);
  assert.equal(r.response.body.access_token, '[redacted]');
  assert.equal(redact(`see ${jwt} here`), 'see [redacted-jwt] here');
  assert.equal(redact({ password: 'x' }).password, '[write-only]');
  assert.ok(!JSON.stringify(r).includes(jwt));
});

test('raw mode (Mock) keeps tokens but still hides secrets', () => {
  const r = enrichHop(raw(), catalog, {}, { tokens: 'raw' });
  assert.ok(r.request.body.includes(jwt));
  assert.equal(r.response.body.access_token, jwt);
  assert.match(r.request.body, /client_secret=\[write-only\]/);
  assert.deepEqual(validateHop(r, catalog, { tokens: 'raw' }), []);
});

test('obligation verdict is valid and gets its own fact', () => {
  const h = enrichHop(raw({ kind: 'authorize-decision', verdict: 'obligation' }), catalog);
  assert.equal(h.fact, 'needs approval');
  assert.deepEqual(validateHop(h, catalog), []);
});

test('review fixes: secrets are write-only in every shape, in both modes', () => {
  for (const mode of ['raw', 'redact']) {
    assert.equal(redact({ authorization: 'Basic Y2xpZW50OnMzY3JldA==' }, '', mode).authorization, 'Basic [write-only]');
    assert.equal(redact('{"client_secret":"s3cret"}', '', mode), '{"client_secret":"[write-only]"}');
    for (const key of ['clientSecret', 'client-secret', 'x-api-key', 'api_key', 'private_key', 'Password']) assert.equal(redact({ [key]: 'v' }, '', mode)[key], '[write-only]', key);
    assert.match(redact('client_secret=abc&scope=x', '', mode), /client_secret=\[write-only\]&scope=x/);
  }
});

test('review fixes: Real mode hides tokens in fragments, header pairs and JSON-string bodies', () => {
  assert.equal(redact('https://app.example/cb#access_token=opaque123&state=s'), 'https://app.example/cb#access_token=[redacted]&state=s');
  assert.deepEqual(redact([['Authorization', 'Bearer opaque']]), [['Authorization', 'Bearer [redacted-jwt]']]);
  assert.equal(redact(JSON.stringify({ access_token: 'opaque' })), '{"access_token":"[redacted]"}');
  assert.equal(redact('https://customer.gateway-lab.integration.example/x'), 'https://customer.gateway-lab.integration.example/x');
});

test('review fixes: deep, cyclic and prototype-shaped input does not throw', () => {
  let deep = {}; const top = deep; for (let i = 0; i < 20000; i++) { deep.a = {}; deep = deep.a; }
  assert.doesNotThrow(() => redact(top));
  const cyc = { a: 1 }; cyc.self = cyc;
  assert.equal(redact(cyc).self, '[cycle]');
  const out = redact(JSON.parse('{"__proto__":{"polluted":1}}'));
  assert.equal(({}).polluted, undefined);
  assert.equal(Object.getPrototypeOf(out), Object.prototype);
  for (const kind of ['constructor', '__proto__', 'toString']) assert.ok(validateHop({ n: 1, kind, from: 'a', to: 'b', title: 't', narrative: 'n', fact: 'f', spec: { none: true, why: 'w', failure: 'f' } }, catalog).some((p) => /no catalog entry/.test(p)), kind);
  assert.equal(enrichHop({ n: 1, kind: '__proto__', from: 'a', to: 'b' }, catalog).spec, undefined);
});

test('review fixes: validateHop reports bad stages and kv instead of throwing', () => {
  const base = enrichHop(raw(), catalog);
  assert.ok(validateHop({ ...base, stages: { a: 1 } }, catalog).includes('stages must be a list'));
  assert.ok(validateHop({ ...base, stages: [null] }, catalog).some((p) => /stage \?/.test(p)));
  assert.ok(validateHop({ ...base, kv: [['only-one']] }, catalog).some((p) => /kv/.test(p)));
});

test('review fixes: enrichHop keeps kv, and spec refs must be https (mutation guards)', () => {
  assert.deepEqual(enrichHop(raw(), catalog, { kv: [['grant_type', 'token-exchange']] }).kv, [['grant_type', 'token-exchange']]);
  const h = enrichHop(raw(), catalog);
  const bad = { ...h, spec: { ...h.spec, refs: [{ label: 'x', url: 'http://www.rfc-editor.org/rfc/rfc8693' }] } };
  assert.ok(validateHop(bad, catalog).some((p) => /https url/.test(p)));
});

test('redact does not mutate the engine hop', () => {
  const h = raw(); enrichHop(h, catalog);
  assert.ok(h.request.body.includes(jwt));
});

test('claimDiff ignores time claims and lists changes', () => {
  const d = claimDiff({ sub: 'u', aud: 'bff', scope: 'a b c d', iat: 1 }, { sub: 'u', aud: 'gw', scope: 'a', act: { sub: 'agent' }, iat: 2 });
  assert.deepEqual(d.changed.sort(), ['act', 'aud', 'scope']);
});

test('fact follows AI-DEMO2 priority', () => {
  const h = enrichHop(raw(), catalog, { before: { scope: 'a b c d' }, after: { scope: 'a', act: { sub: 'agent' } } });
  assert.equal(h.fact, 'scope narrowed 4 → 1');
  const h2 = enrichHop(raw(), catalog, { before: { scope: 'a' }, after: { scope: 'a', act: { sub: 'agent' } } });
  assert.equal(h2.fact, 'act +agent');
  assert.equal(factFor({ verdict: 'deny' }, catalog.kinds['gateway-check']), 'denied');
  assert.equal(enrichHop(raw({ kind: 'gateway-check' }), catalog).fact, 'filter chain passed');
});

test('validateHop catches unknown kinds, bad stages and leftover JWTs', () => {
  assert.ok(validateHop(enrichHop(raw({ kind: 'nope' }), catalog), catalog).some((p) => /no catalog entry/.test(p)));
  const bad = enrichHop(raw(), catalog, { stages: [{ name: 'Audience', result: 'maybe' }] });
  assert.ok(validateHop(bad, catalog).some((p) => /pass\|fail\|skip/.test(p)));
  const leaked = { ...enrichHop(raw(), catalog), response: { body: jwt } };
  assert.ok(validateHop(leaked, catalog).some((p) => /JWT/.test(p)));
  assert.deepEqual(validateHop(enrichHop(raw(), catalog), catalog), []);
});

test('reel depth: the AI-DEMO2 frame and not-in-path kinds have catalog entries', () => {
  for (const k of ['website', 'prompt', 'agent-receive', 'tools-list-challenge', 'tools-list', 'llm-plan', 'tools-call-challenge', 'api-call', 'agent-reply', 'step-up', 'vault-key-inject', 'api-key-swap', 'database-query']) {
    assert.ok(Object.hasOwn(catalog.kinds, k), k);
  }
});

test('a skip hop (listed, did not run) validates with no request or response and says so in its fact', () => {
  const h = enrichHop({ n: 20, kind: 'vault-key-inject', label: 'Vault key', from: 'gateway', to: 'credentials', verdict: 'skip', note: 'OAuth bearer path: no API key is used', request: { method: 'NONE', url: '' } }, catalog);
  assert.deepEqual(validateHop(h, catalog), []);
  assert.equal(h.fact, 'not in this path', 'a skip hop never claims the catalog fact of a hop that ran');
  const bare = enrichHop({ n: 21, kind: 'database-query', label: 'Database', from: 'api', to: 'database', verdict: 'skip' }, catalog);
  assert.deepEqual(validateHop(bare, catalog), []);
  assert.deepEqual(bare.request, {}); assert.deepEqual(bare.response, {});
});

test('privilege-gateway-client kinds: each has a catalog entry, a teaching spec, and validates when enriched', () => {
  for (const k of ['door-picked', 'discover', 'policy-check', 'tool-call', 'verdict']) {
    assert.ok(Object.hasOwn(catalog.kinds, k), `${k} is in the catalog`);
    assert.ok(catalog.kinds[k].spec, `${k} carries a spec`);
    const h = enrichHop({ n: 1, kind: k, label: k, from: 'browser', to: 'privilege', verdict: 'ok', traceparent: '00-a-b-01' }, catalog);
    assert.deepEqual(validateHop(h, catalog), [], k);
    assert.ok(h.fact, `${k} has a fact`);
  }
});

test('error verdict: a hop that could not complete is valid, says "failed" and never "denied"', async () => {
  const h = enrichHop({ n: 3, kind: 'api-call', label: 'API call', from: 'gateway', to: 'api', verdict: 'error', note: 'upstream 502', traceparent: '00-a-b-01' }, catalog);
  assert.deepEqual(validateHop(h, catalog), []);
  assert.equal(h.fact, 'failed');
  assert.notEqual(h.fact, 'denied', 'a failure is not a policy decision');
  const bad = enrichHop({ n: 4, kind: 'api-call', label: 'API call', from: 'gateway', to: 'api', verdict: 'nope', traceparent: '00-a-b-01' }, catalog);
  assert.ok(validateHop(bad, catalog).some((m) => /not ok\|deny\|held\|obligation\|skip\|error/.test(m)), 'an unknown verdict is still refused and the message lists error');
  // evidence/lanes.js imports without a file extension (bundler resolution), so Node cannot load it here: read the tables as text.
  // The behavioural test of verdictWord/verdictState is in shared/evidence/evidence.test.jsx (vitest).
  const lanes = fs.readFileSync(path.join(here, '..', 'evidence', 'lanes.js'), 'utf8');
  assert.match(lanes, /VERDICT_WORD = \{[^}]*\berror: "failed"/, 'the reel says "failed" for an error hop');
  assert.match(lanes, /VERDICT_STATE = \{[^}]*\berror: "bad"/, 'an error hop shows as a bad state');
  assert.match(lanes, /VERDICT_WORD = \{[^}]*\bdeny: "denied"/, 'deny keeps its own word');
  const readme = fs.readFileSync(path.join(here, 'README.md'), 'utf8');
  assert.match(readme, /ok \| deny \| held \| obligation \| skip \| error/, 'README lists the error verdict');
});

// Catalog text names the hop's own sender and receiver (owner, 2026-12-06): {from}/{to} filled from opts.names.
test('fillSpec fills {from} and {to} with "the <name>" from names', () => {
  const s = fillSpec({ mandate: 'From {from}.', why: 'Sent to {to}.', failure: '{from} then {to}.' }, { from: 'bff', to: 'agent' }, { bff: 'BFF', agent: 'agent' });
  assert.deepEqual(s, { mandate: 'From the BFF.', why: 'Sent to the agent.', failure: 'the BFF then the agent.' });
});

test('fillSpec capitalises {From} and {To} for the start of a sentence', () => {
  const s = fillSpec({ why: '{From} hands it to {to}. {To} answers.' }, { from: 'bff', to: 'idp' }, { bff: 'BFF', idp: 'Mock IdP' });
  assert.equal(s.why, 'The BFF hands it to the Mock IdP. The Mock IdP answers.');
});

test('fillSpec defaults a name to the actor id with - and _ as spaces', () => {
  const s = fillSpec({ why: '{From} asks {to}.' }, { from: 'mcp-as', to: 'resource_server' });
  assert.equal(s.why, 'The mcp as asks the resource server.');
  assert.equal(fillSpec({ why: 'to {to}' }, { from: 'a', to: 'constructor' }, {}).why, 'to the constructor', 'an inherited key is not a name');
});

test('fillSpec and enrichHop never mutate the catalog; other fields pass through', () => {
  const before = JSON.stringify(catalog);
  const h = enrichHop({ n: 1, kind: 'prompt', from: 'browser', to: 'agent' }, catalog, {}, { names: { agent: 'Poppy agent' } });
  assert.equal(h.spec.why.includes("words to the Poppy agent."), true);
  assert.equal(h.spec.none, true);
  const r = enrichHop({ n: 2, kind: 'agent-receive', from: 'bff', to: 'agent' }, catalog);
  assert.match(r.spec.why, /^The bff hands the request to the agent, which/);
  assert.equal(JSON.stringify(catalog), before);
  const spec = { why: '{to}', refs: [{ label: 'x', url: 'https://example.invalid/' }] };
  const out = fillSpec(spec, { to: 'api' });
  assert.equal(spec.why, '{to}');
  assert.equal(out.refs, spec.refs);
});

test('catalog spec text uses placeholders, not a fixed actor, for the hop\'s sender and receiver', () => {
  for (const [k, e] of Object.entries(catalog.kinds)) {
    for (const f of ['mandate', 'why', 'failure']) {
      const t = e.spec?.[f];
      if (typeof t !== 'string') continue;
      assert.doesNotMatch(t, /\bBFF\b/, `${k}.spec.${f} names the BFF: use {from}/{to}`);
      for (const m of t.match(/\{[^}]*\}/g) ?? []) assert.ok(['{from}', '{to}', '{From}', '{To}'].includes(m), `${k}.spec.${f}: unknown placeholder ${m}`);
    }
  }
  for (const k of ['website', 'prompt', 'agent-receive']) {
    const h = enrichHop({ n: 1, kind: k, from: 'browser', to: 'agent' }, catalog, {}, { names: { browser: 'browser', agent: 'agent' } });
    for (const f of ['mandate', 'why', 'failure']) assert.doesNotMatch(h.spec[f] ?? '', /[{}]/, `${k}.spec.${f} leaves no placeholder after filling`);
  }
});
