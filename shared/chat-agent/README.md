# chat-agent: the family's one chat interface (Rule 31)

For a lab where a presenter drives the lab's own flow **conversationally**: a message in, the lab runs
what it always runs (its engine, its mint, its gateway), and the agent answers with what the lab
decided — the same verdict, log line and evidence labels the page's buttons produce. One component and
one server agent, so every lab that has a chat shows the same thing the same way.

**The two truths this component enforces (the reason it exists as a shared rule):**
1. **Mock chat never calls a model.** The interpreter is the lab's own offline code; netguard's
   mock-attempt count stays 0 across chat turns. A "simulated agent" that phoned an API would break rule 1.
2. **Every claim in a reply is the lab's own output, labelled.** The reply quotes the verdict/log line the
   lab produced (with its evidence label where the lab has one); the agent never paraphrases product
   wording into its own voice, and never claims a check the lab did not run.

## Files

| File | Vendor to | Who vendors it | What |
|---|---|---|---|
| `ChatPanel.jsx` | `web/src/chat-agent/ChatPanel.jsx` | every lab with a chat | the panel: the note, starters, the log, the input. Imports nothing lab-specific; `visible` is injected via `safeText` prop-import (see below) |
| `PingSpinner.jsx`, `ping-spinner.css` | `web/src/chat-agent/` | every lab | byte-equal copies of `shared/agent-run`'s dancing Ping mark (`spinner-copy.test.mjs` keeps them equal); the panel shows it in the agent's row while a send waits on the agent |
| `branding/ping-logo.png` | `web/src/chat-agent/branding/` (pinned) AND `web/public/branding/ping-logo.png` | every lab | the official mark the spinner loads from `branding/ping-logo.png`; without the public copy the mark is hidden |
| `chat-agent.css` | `web/src/chat-agent/chat-agent.css` | every lab | tokens only (rule 30), light and dark, usable at 375px |
| `chat-agent.test.jsx` | `web/src/chat-agent/chat-agent.test.jsx` | every lab | vitest + Testing Library; runs in the lab |
| `chatAgent.js` | `server/src/chatAgent.js` | labs with Real chat | the key-optional Claude loop: `agentConfig`, `turn`, `AgentError`, `DEFAULT_AGENT_MODEL`, `POLARIS_DEFAULT_MODEL`, `CHAT_LIMITS`. Polaris through Privilege when `POLARIS_LLM_*` is set, else Anthropic. The lab passes its own `runTool` (the lab's one tool: name, description, schema, `run`) |
| `chat-agent.sha256` | beside the files | every lab | byte-for-byte pin, like `gateway-trace.sha256` |
| `chatMock.js`, `chatRoutes.js` | — | NOT vendored | the lab writes these: the interpreter is the lab's flow, the routes are the lab's API style. `chatRoutes.js` in a lab is ~40 lines mounting `POST /api/chat` + `GET /api/chat/meta` |

Vendor byte-for-byte; never hand-edit. The lab's pin test hashes each vendored file against
`chat-agent.sha256` (same shape as the `gateway-trace` pin test).

## The contract

**Server** (the lab mounts, in its own `app.js`):

```
POST /api/chat   { message, history? }            → { mode, reply, run?, steps?, stopped? }
                 errors: 400 {error:'bad_message'} | 503 {error:'agent_not_configured'} | 502 {error:'agent_model_error'}
GET  /api/chat/meta                               → { mode, agent: { configured, model, reason }, limits: { messageChars } }
```

- `mode` in the response is the mode that ran (the mode shown is the mode that runs, rule 19).
- **Mock** (`getMode() !== 'real'`): the lab's interpreter maps the message to its own flow and returns
  `{ mode:'mock', reply, run? }`. No model, no network; netguard untouched.
- **Real**: `chatAgent.turn` runs the Claude loop with the lab's one tool, on one of two providers
  (`agentConfig().provider`, spec `docs/specs/2026-12-07-chat-agent-polaris.md`):
  - **Polaris** (default when set): `POLARIS_LLM_BASE_URL` + `POLARIS_LLM_VIRTUAL_KEY` (+ optional
    `POLARIS_LLM_MODEL`, default `anthropic.Polaris.Model.Smart.Medium`), from the shared
    `~/Development/.env`. OpenAI chat completions through the Privilege gateway's custom key
    `lab-polaris-llm-key`, which holds the real Polaris key. The lab passes `fetchImpl` (its netguard fetch).
  - **Anthropic** (fallback): `<PREFIX>_ANTHROPIC_API_KEY` from the lab `.env`, as before.
  Either key is write-only: never returned, logged or traced. Neither set: `503 agent_not_configured`
  with the how-to. A malformed `POLARIS_LLM_BASE_URL` is `configured:false`, never a silent fallback.
- **Limits** (enforced server-side): message ≤ 2000 chars, history ≤ 40 messages / 12 kB, ≤ 6 tool calls
  and ≤ 8 model calls per turn, 30 s model timeout. A long message is `400 bad_message`, never a crash.
- **Netguard**: the model origin (`agentConfig().origin`: the gateway host for Polaris,
  `https://api.anthropic.com` otherwise) is allowed for the duration of a Real turn only (host allowance,
  released in `finally`); Mock accounting is unchanged.

**Web** (`ChatPanel`): props `{ mode, meta?, starters, onSend? }` — the lab passes its current mode
(string: `'mock' | 'real'`), optionally pre-fetched meta, its own starter prompts, and (tests only) a send
override. The panel renders: the honest note (SIMULATED vs REAL, per the current mode), the key-missing
how-to in Real, the starters when empty, the message log with each run's chip (verdict/status, stage, the
lab's extra line), the dancing Ping mark in the agent's row while a send is pending, and the input + send. All text through the lab's `visible()`/safeText; never HTML.

## Adding it to a lab

1. Vendor the files byte-for-byte + the pin (copy `branding/ping-logo.png` to `web/public/branding/` too); add the pin test (`assert.deepEqual(checkPin(labRoot), [])`).
2. Write the lab's `chatMock.js` (the interpreter over the lab's flow — the lab's own words and labels)
   and its ~40-line `chatRoutes.js` (mode split, limits, key check, netguard allowance).
3. For Real, pass the lab's `runTool` to `chatAgent.turn` and add `<PREFIX>_ANTHROPIC_API_KEY` /
   `<PREFIX>_AGENT_MODEL` to `.env.example` (both empty by default).
4. Tests: Mock offline (netguard 0 across turns), same-result-as-the-button for the same input,
   refusal quoting with labels, unknown-input help, 400 on a long/empty message, 503 + how-to without a
   key, meta never carrying the key; the pin test; a browser pass at 1280 and 375, light and dark.

## Reference labs

`trusted-issuers-LAB` (the interpreter drives the check engine; refusal texts carry evidence labels) and
`workload-identity-LAB` (the interpreter drives the mint → gateway flow; the reply quotes the door's log
line). `privilege-gateway-client-LAB` is the ancestor of this pattern (its chat predates the shared
component and keeps its own richer history handling; migrate it opportunistically, not in a sweep).
