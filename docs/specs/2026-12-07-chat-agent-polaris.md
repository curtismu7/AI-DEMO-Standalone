# Shared chat agent: Polaris through Privilege as the default Real model

**Status:** draft   **Owner:** curtismu7   **Tier:** 2 (colleague-facing labs; carries an agent key)

## Goal
Real chat in the labs that use `shared/chat-agent/chatAgent.js` answers through Polaris (Ping's Claude
gateway) via the Privilege LLM gateway's custom key `lab-polaris-llm-key`, when the Polaris settings are
present. Without them, the current Anthropic path works exactly as today (owner, 2026-12-07: default,
keep the old one as fallback).

## Design
- `agentConfig(env, opts)` picks the provider. **Polaris** when `POLARIS_LLM_BASE_URL` and
  `POLARIS_LLM_VIRTUAL_KEY` are both non-empty and the URL is `https:` (or `http:` on loopback); the model is
  `POLARIS_LLM_MODEL`, else `anthropic.Polaris.Model.Smart.Medium`. Otherwise **Anthropic**, unchanged
  (`<PREFIX>_ANTHROPIC_API_KEY`, `<PREFIX>_AGENT_MODEL`). It returns `{ configured, model, provider,
  origin, reason? }`, never a key. `origin` is the one host the lab's netguard must allow for the turn.
- `turn()` runs the same loop, limits and step shape for both. The Polaris leg uses the lab's netguard fetch
  (`fetchImpl`, required: without it the call is refused with `500 agent_misconfigured`, never sent by global fetch) to `POST <base>/chat/completions`, bearer = the agent
  key, the lab's one tool as an OpenAI function, tool results as `role:"tool"` messages (a refused run is
  sent as text starting `ERROR:`; OpenAI has no `is_error`). 30 s timeout per call, one retry on a network
  error or 5xx, as the SDK path does. No new dependency.
- A lab whose Polaris settings are present but invalid (bad URL) reports `configured:false` with the reason;
  it does not silently fall back to Anthropic, so the page never shows one provider and runs another.
- Labs: replace the fixed `MODEL_ORIGIN` with `cfg.origin`, pass `fetchImpl`, and let the Polaris variables
  reach the server (compose `environment`/overlay and any settings allow-list). The page's Real note names
  the provider and model from `/api/chat/meta`.

## Acceptance criteria
1. `node --test shared/chat-agent/*.test.mjs` passes, including new tests with a stubbed `fetchImpl`:
   text answer; one tool call -> lab tool runs -> result fed back as `role:"tool"` -> final text; unknown tool
   and lab refusal become `ERROR:` tool messages; tool-call limit; HTTP 403/500 -> `502 agent_model_error`
   whose message carries the gateway's error text and never the key; bad JSON in `arguments` -> tool error,
   no crash; no `fetchImpl` -> 500 `agent_misconfigured`; a body that times out while being read -> 502.
2. `agentConfig`: Polaris wins when both variables are set; missing either -> Anthropic as today; `ftp:` or
   non-loopback `http:` -> `configured:false`; no returned field contains either key.
3. Each of the five labs re-vendors byte-for-byte; its pin test passes; its own suite passes.
4. Live, privilege-demo and workload-identity in Real with only the Polaris variables set: a chat message
   that needs the lab's tool returns a reply quoting the lab's result, `/api/chat/meta` shows the Polaris
   model, and the gateway's bridge log shows the calls. With Polaris unset and an Anthropic key set, the old
   path still answers.
5. Mock chat makes no network call (netguard `attempts: 0`), in all five labs.

## Unhappy paths
Polaris down / 5xx -> 502 with the reason, page shows it. Key not allowed for the model -> 502 with the
gateway's 403 text. Slow -> 30 s timeout -> 502. Model asks for an unknown tool -> tool error, loop continues.

## Out of scope
The settings-only labs (mcp-demo-client-privilege, demo-shelf, A2A), the other Anthropic-SDK labs (poppy,
privilege-gateway-client, coding-agents), streaming in the chat panel, a provider picker in the UI.

## Protected
Mock never calls a model (rule 1); the key is write-only; netguard allows only the active origin and only
for the turn; the three mock-only labs' behaviour is unchanged.
