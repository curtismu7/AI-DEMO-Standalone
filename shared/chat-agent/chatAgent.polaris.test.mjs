// The Polaris leg of the shared agent loop (spec docs/specs/2026-12-07-chat-agent-polaris.md).
// fetch is stubbed in-process (opts.fetchImpl): no key, no network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { agentConfig, turn, AgentError, AGENT_LIMITS, POLARIS_DEFAULT_MODEL } from './chatAgent.js';

const KEY = 'pol-agent-key-DO-NOT-LEAK';
const POL = { POLARIS_LLM_BASE_URL: 'https://gw.example/llm/custom/v1', POLARIS_LLM_VIRTUAL_KEY: KEY };
const TOOL = { name: 'lab_tool', description: 'The lab tool.', input_schema: { type: 'object', properties: { x: { type: 'number' } } }, run: async () => ({ ok: true }) };

// script: each entry is a response body (200) or { status, body } or a function(req) -> either.
function fakeFetch(script) {
  const calls = [];
  const fn = async (url, init) => {
    const req = { url: String(url), headers: init.headers, body: JSON.parse(init.body) };
    calls.push(req);
    let step = script[Math.min(calls.length - 1, script.length - 1)];
    if (typeof step === 'function') step = step(req);
    if (step instanceof Error) throw step;
    const { status = 200, body } = step && 'status' in step ? step : { body: step };
    return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  };
  return { fn, calls };
}
const text = (t) => ({ choices: [{ message: { role: 'assistant', content: t }, finish_reason: 'stop' }] });
const toolCall = (id, name, args) => ({ choices: [{ message: { role: 'assistant', content: null, tool_calls: [{ id, type: 'function', function: { name, arguments: typeof args === 'string' ? args : JSON.stringify(args) } }] }, finish_reason: 'tool_calls' }] });

test('agentConfig: Polaris wins when both variables are set, and no field carries a key', () => {
  const cfg = agentConfig({ ...POL, TI_ANTHROPIC_API_KEY: 'sk-ant-DO-NOT-LEAK' }, { envPrefix: 'TI' });
  assert.equal(cfg.configured, true);
  assert.equal(cfg.provider, 'polaris');
  assert.equal(cfg.model, POLARIS_DEFAULT_MODEL);
  assert.equal(cfg.origin, 'https://gw.example');
  assert.ok(!JSON.stringify(cfg).includes('DO-NOT-LEAK'));
  assert.equal(agentConfig({ ...POL, POLARIS_LLM_MODEL: 'anthropic.Polaris.Model.Smart.High' }).model, 'anthropic.Polaris.Model.Smart.High');
});

test('agentConfig: missing either Polaris variable -> the Anthropic path as before', () => {
  for (const env of [{ POLARIS_LLM_BASE_URL: POL.POLARIS_LLM_BASE_URL }, { POLARIS_LLM_VIRTUAL_KEY: KEY }, {}]) {
    const cfg = agentConfig({ ...env, TI_ANTHROPIC_API_KEY: 'sk-ant' }, { envPrefix: 'TI' });
    assert.equal(cfg.provider, 'anthropic');
    assert.equal(cfg.origin, 'https://api.anthropic.com');
    assert.equal(cfg.configured, true);
  }
});

test('agentConfig: a bad Polaris URL is not configured and does not fall back', () => {
  for (const url of ['ftp://gw.example/v1', 'http://gw.example/v1', 'not a url']) {
    const cfg = agentConfig({ POLARIS_LLM_BASE_URL: url, POLARIS_LLM_VIRTUAL_KEY: KEY, TI_ANTHROPIC_API_KEY: 'sk-ant' }, { envPrefix: 'TI' });
    assert.equal(cfg.configured, false, url);
    assert.equal(cfg.provider, 'polaris');
    assert.match(cfg.reason, /POLARIS_LLM_BASE_URL/);
  }
  assert.equal(agentConfig({ POLARIS_LLM_BASE_URL: 'http://127.0.0.1:8087/v1', POLARIS_LLM_VIRTUAL_KEY: KEY }).configured, true, 'loopback http is allowed');
});

test('turn (Polaris): text answer; the request is OpenAI-shaped with the bearer and the tool as a function', async () => {
  const f = fakeFetch([text('Hello.')]);
  const out = await turn({ message: 'hi', history: [{ role: 'user', text: 'earlier' }, { role: 'assistant', text: 'ok' }] }, { env: POL, runTool: TOOL, system: 'sys', fetchImpl: f.fn });
  assert.equal(out.reply, 'Hello.');
  assert.deepEqual(out.steps, []);
  const r = f.calls[0];
  assert.equal(r.url, 'https://gw.example/llm/custom/v1/chat/completions');
  assert.equal(r.headers.authorization, `Bearer ${KEY}`);
  assert.equal(r.body.model, POLARIS_DEFAULT_MODEL);
  assert.equal(r.body.max_tokens, AGENT_LIMITS.maxTokens);
  assert.deepEqual(r.body.messages, [
    { role: 'system', content: 'sys' }, { role: 'user', content: 'earlier' }, { role: 'assistant', content: 'ok' }, { role: 'user', content: 'hi' },
  ]);
  assert.deepEqual(r.body.tools, [{ type: 'function', function: { name: 'lab_tool', description: 'The lab tool.', parameters: TOOL.input_schema } }]);
});

test('turn (Polaris): a tool call runs the lab tool and the result goes back as a tool message', async () => {
  let seen;
  const f = fakeFetch([toolCall('c1', 'lab_tool', { x: 1 }), text('Done.')]);
  const tool = { ...TOOL, run: async (a) => { seen = a; return { verdict: 'accepted' }; } };
  const out = await turn({ message: 'run it' }, { env: POL, runTool: tool, system: 'sys', fetchImpl: f.fn });
  assert.deepEqual(seen, { x: 1 });
  assert.equal(out.reply, 'Done.');
  assert.equal(out.steps[0].run.verdict, 'accepted');
  const second = f.calls[1].body.messages;
  assert.equal(second.at(-2).tool_calls[0].id, 'c1');
  assert.deepEqual(second.at(-1), { role: 'tool', tool_call_id: 'c1', content: JSON.stringify({ verdict: 'accepted' }) });
});

test('turn (Polaris): unknown tool, lab refusal and bad arguments JSON are ERROR tool messages, not crashes', async () => {
  const f1 = fakeFetch([toolCall('c1', 'other_tool', {}), text('ok.')]);
  assert.equal((await turn({ message: 'go' }, { env: POL, runTool: TOOL, fetchImpl: f1.fn })).reply, 'ok.');
  assert.match(f1.calls[1].body.messages.at(-1).content, /^ERROR: Unknown tool other_tool/);

  const f2 = fakeFetch([toolCall('c1', 'lab_tool', {}), text('reported.')]);
  const refusing = { ...TOOL, run: async () => { throw new AgentError(400, 'bad_tool_args', 'no such issuer'); } };
  const out2 = await turn({ message: 'go' }, { env: POL, runTool: refusing, fetchImpl: f2.fn });
  assert.equal(out2.steps[0].labError, 'bad_tool_args');
  assert.match(f2.calls[1].body.messages.at(-1).content, /^ERROR: The lab refused this run: no such issuer/);

  let ran = false;
  const f3 = fakeFetch([toolCall('c1', 'lab_tool', '{not json'), text('fine.')]);
  const out3 = await turn({ message: 'go' }, { env: POL, runTool: { ...TOOL, run: async () => { ran = true; } }, fetchImpl: f3.fn });
  assert.equal(ran, false);
  assert.equal(out3.reply, 'fine.');
  assert.match(f3.calls[1].body.messages.at(-1).content, /^ERROR: .*arguments/);
});

test('turn (Polaris): the tool-call limit stops the loop honestly', async () => {
  let n = 0;
  const f = fakeFetch([() => toolCall(`c${++n}`, 'lab_tool', {})]);
  const out = await turn({ message: 'go' }, { env: POL, runTool: TOOL, fetchImpl: f.fn });
  assert.equal(out.stopped, 'tool-limit');
  assert.ok(out.steps.length <= AGENT_LIMITS.toolCalls);
  assert.ok(f.calls.length <= AGENT_LIMITS.modelCalls);
});

test('turn (Polaris): a gateway refusal is 502 agent_model_error with its text and never the key', async () => {
  const f = fakeFetch([{ status: 403, body: { error: { message: 'model "x" not allowed for this key', type: 'invalid_request_error' } } }]);
  await assert.rejects(
    () => turn({ message: 'hi' }, { env: POL, runTool: TOOL, fetchImpl: f.fn }),
    (e) => e instanceof AgentError && e.status === 502 && e.code === 'agent_model_error'
      && /403/.test(e.message) && /not allowed for this key/.test(e.message) && !e.message.includes(KEY),
  );
  assert.equal(f.calls.length, 1, 'a 4xx is not retried');
});

test('turn (Polaris): a 5xx or a network error is retried once, then 502', async () => {
  const f = fakeFetch([{ status: 500, body: { error: { message: 'boom' } } }, text('recovered')]);
  assert.equal((await turn({ message: 'hi' }, { env: POL, runTool: TOOL, fetchImpl: f.fn })).reply, 'recovered');
  const g = fakeFetch([new TypeError('fetch failed')]);
  await assert.rejects(() => turn({ message: 'hi' }, { env: POL, runTool: TOOL, fetchImpl: g.fn }),
    (e) => e.status === 502 && e.code === 'agent_model_error' && !e.message.includes(KEY));
  assert.equal(g.calls.length, 2);
});

test('turn (Polaris): without the lab netguard fetch it refuses rather than use global fetch', async () => {
  await assert.rejects(() => turn({ message: 'hi' }, { env: POL, runTool: TOOL }),
    (e) => e instanceof AgentError && e.status === 500 && e.code === 'agent_misconfigured');
});

test('turn (Polaris): a body that fails while being read is a 502 (retried once), never a raw error', async () => {
  let n = 0;
  const slowBody = async () => {
    n += 1;
    return { ok: true, status: 200, text: async () => { const e = new Error('The operation was aborted due to timeout'); e.name = 'TimeoutError'; throw e; } };
  };
  await assert.rejects(() => turn({ message: 'hi' }, { env: POL, runTool: TOOL, fetchImpl: slowBody }),
    (e) => e instanceof AgentError && e.status === 502 && e.code === 'agent_model_error' && /no answer within/.test(e.message));
  assert.equal(n, 2);
});
