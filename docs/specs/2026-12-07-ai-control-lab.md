# AI Control lab (ai-control-LAB) spec

**Status:** draft   **Owner:** curtismu7   **Tier:** Demo (rulebook), Tier 2 (colleagues and a live tenant use it)

## Goal
One PingAir demo that shows the main features of **AI Control** (the new name for PingOne Privilege) in one chat, so an SE can show them all in one sitting instead of opening a dozen labs. Owner's words, 2026-12-07: "a new app that shows off the top 10 features of AI control (new name for privilege) ... Use Ping Air, follow all standards. 1 Demo. Look to see we have not already built something close, and reuse ... what we can", then "add CEDAR".

## Decisions already made (owner, 2026-12-07)
| # | Question | Answer |
|---|---|---|
| D1 | Where does it live? | A **new lab**, `ai-control-LAB`. Each chapter's mock logic is **ported (copied) from the source lab** at a named commit, with a "Go deeper" link to that lab. It never calls another lab at run time (the shelf runs at most 10 demos). pingair-airline-LAB is not changed: its conversion is gated on the MA6/MA7 Real takes. |
| D2 | Top 10 or all? | **All 13 features, one chapter each** (14 with C14, D6). The title says "AI Control features", not "top 10". |
| D3 | Who builds? | Claude writes this spec and the handoff; the building agent (Kimi) builds; Claude reviews each PR; only the owner merges. |
| D4 | Naming | UI copy reads **AI Control** (first mention per page: "AI Control (formerly PingOne Privilege)"). A **new door family** `lab-aicontrol-*` is added to `AI-DEMO2/privilege/NAMING-CONVENTION.md`. |
| D5 | Which Real objects are new? | **Only the MCP doors and their keys are new:** `lab-aicontrol-full`, `lab-aicontrol-limited`, `lab-aicontrol-blocked`, `lab-aicontrol-key`, and the policies `lab-aicontrol-full-permit`, `lab-aicontrol-limited-permit` and `lab-aicontrol-key-grant` (all 7 created in the tenant 2026-12-07; gateway nodes agree; live tools/list: full 200, limited the 7 read-only tools, blocked 403). `lab-aicontrol-federated-key` and `lab-aicontrol-federated-key-grant` stay reserved in NAMING-CONVENTION (AI-DEMO2 #3787) but are **not created**: they need a new NonHumanIdentity custodian and a PingFederate client for a `lab-aicontrol-*` audience, so C4 reuses the working federated door `lab-pftoken-full` instead (2026-12-07). Every other chapter's Real path **reuses an object that already works**, by its existing name. |
| D6 | Slack HITL? | **Added as chapter C14** (owner, 2026-12-07: "2 yes", after a Slack HITL consumer-UI prompt reached the ai-control builder). It is built after step 5 is committed. |

## The 14 chapters (one PingAir day)
The chapter's prompt chip runs one agent turn. Evidence shows the hops. Source = where the Mock engine is ported from (read on that lab's `origin/main`).

| # | Chapter | What the viewer sees | Mock source | Real path (existing objects unless marked NEW) |
|---|---|---|---|---|
| C1 | MCP: allow all, allow some, block | The same booking agent against three doors: every tool listed and served; only the 7 read-only tools listed, a write refused; nothing listed, the call refused. | privilege-gateway-client-LAB (`doors.js`, `mockGateway.js`, `realDoor.js`) | NEW `lab-aicontrol-full` / `-limited` / `-blocked` with `lab-aicontrol-key` |
| C2 | Cedar policy | A Cedar `forbid` on one tool refuses that tool, and only that tool. The policy text is shown and the reason is in the refusal. | cedar-in-privilege-LAB (`cedar.js`, `realCases.js`) | `lab-pftoken-full-block-health` (Active), PF token per that lab's `PF_*` / `DOOR_URL` |
| C3 | A2A with AWS | The PingAir agent hands a task to an AWS Bedrock AgentCore partner agent through the gateway; the token chain shows `act`. | privilege-a2a-anthropic-demo-LAB (`aws-agent-mock`, `agent-card.ts`), pingair-airline-LAB MA4 (`a2a.js`) | the existing `aws-agent-*` A2A door of privilege-a2a-anthropic-demo-LAB |
| C4 | Federated identities | An agent authenticates with a JWT from its own identity provider, with no gateway secret; a wrong issuer or audience is refused. | workload-identity-LAB (`issuers.js`, `mockIdp.js`, `realGateway.js`), federated-identity-LAB (`engine.js`) | REUSED: the existing federated door `lab-pftoken-full` (the 2026-11-23 rename of `pftoken`; PingFederate issues its tokens with that audience) with the `PFtoken` NonHumanIdentity and the PingFederate client workload-identity-LAB already uses, set through the same `WI_REAL_*` settings (`WI_REAL_AGENT_APP=lab-pftoken-full`). No new tenant object. Live 2026-12-07: token audience matches, `tools/list` 200 (3 tools). |
| C5 | Intent | The agent's action resolves to a declared intent; an out-of-intent action is refused or held. | intent-console-lab-LAB (`intents.js`, `resolver.js`, `real.js`), intent-purpose-behaviour-LAB (`intent.js`) | console AI Intents read (intent-console-lab-LAB `real.js`); purpose and intent on keys waits for AI-DEMO-Standalone #1096: until then BLOCKED: owner |
| C6 | AI Guard | Enable AI Guard on and off. On: a hostile prompt is inspected and blocked. Off: the same request passes through uninspected, with the console's warning "When disabled, requests pass through uninspected. Not recommended." | ai-guard-demo-LAB (`gateway.js`, `registry.js`), pingair-airline-LAB MA7 | `lab-meridian-llm-guarded-key` (guard on) versus `lab-meridian-llm-key` (no guard) |
| C7 | Content Protection | Every prompt, tool call and tool result is inspected for injection attempts and sensitive data; each detector has its own action (block, redact, log) and the viewer changes it and sees the result change. | data-protection-LAB (`guard.js`, `categories.js`, `pii.js`), ai-guard-demo-LAB (`detectors.js`, `protect.js`, `redaction.js`) | the AI Guard settings on `lab-meridian-llm-guarded-key`; the detector-action editor is Mock-only in Real (it shows the console's current settings read-only) |
| C8 | LLM protection | An external inspector (Model Armor) on the LLM key: the same finding blocks when enforcing and is only logged when monitoring. | privilege-model-armor-LAB (`inspectors.js`, `keyInspector.js`, `guardPath.js`) | `lab-model-armor-llm-key` (`PMA_LLM_VIRTUAL_KEY`) |
| C9 | Model access limits | Allowed models, rate and budget on a key: a disallowed model and the over-limit call are refused with a reason, not a timeout. | pingair-airline-LAB MA2/MA3 (`llm.js`), privilege-rate-limit-LAB (`bucket.js`, `limits.js`) | `lab-meridian-llm-limited-key` |
| C10 | Semantic cache | A repeat question is answered from the cache and never reaches the model; the similarity score against the strictness decides hit or miss. | privilege-semantic-cache-LAB (`cache.js`, `encoder.js`, `realGateway.js`) | `lab-semantic-cache-llm-key` (`PSC_LLM_VIRTUAL_KEY`) |
| C11 | Sidecar | A gateway sidecar on localhost handles part of the call (the Polaris bridge turns an OpenAI-format call into a Polaris model call); the trace shows the sidecar hop. | ai-guard-sidecar-LAB (`sidecar-main.js`, `service.js`), model-gateway-sim | `lab-polaris-llm-key` (`POLARIS_LLM_BASE_URL`, `POLARIS_LLM_VIRTUAL_KEY`, `POLARIS_LLM_MODEL`) |
| C12 | Self-hosted | AI Control's gateway and agents running in the customer's own environment: where each piece runs, and which calls never leave it. | agent-privilege-guide-lab-LAB (Self-Hosted Agents section), ap-self-hosted-lab | read-only console inventory of self-hosted gateways (the operation is found in privilege-api-explorer-LAB's catalog); if none is found, BLOCKED: owner |
| C13 | Personal Agents | AI tools found on employee endpoints by the sensors, then policy turned on safely: audit first, opt-in, scoped enforcement. | personal-agents-LAB (`engine.js`, `fleet.js`, `scenarios.js`) | read-only console inventory of discovered personal agents (OrbStack self-hosted sensors); if none is found, BLOCKED: owner |
| C14 | Slack HITL (human approval) | The agent's transfer is held for a human. The pending hold names the requested action and its expiry. Requester and approver are shown apart, and only the approver can Approve or Deny (self-approval, a weak sign-in, an expired or already-final decision are refused with their reason). The approval reaches the approver as a Slack message with Approve and Deny. After approval, the retry with the approval id is served once; a second call is refused. Site, full-page agent and Show details keep ONE conversation and ONE run, with no second decision call. | ai-policies-LAB (Slack approval channel: in-process stub of `chat.postMessage` + interactive click, and its approval engine), hitl-mfa-lab-LAB (held turn in the shared agent-run kit) | door `opensearch-hitl2`, key `lab-opensearch-hitl-key`, hold `lab-opensearch-hitl-hold` (Active): the held call answers 403 `pending_approval`, is approved in the console or by CIBA, the retry with `X-Procyon-Approval-Id` answers 200 and a second call 403 (`docs/privilege-env-rebuild/HITL-TEST-CASE.md`). **Slack delivery by Privilege itself is NOT verified**: the 2026-12-07 retest (AI-DEMO2 `privilege/SLACK-APPROVALS-RETEST.md`, branch `feature/slack-hitl-notifications`) is outcome C, a stored Slack reference with no receipt seen. In Real the Slack step is labelled UNVERIFIED and shows only what the approval record holds; the lab never posts to Slack itself. Real never approves by itself (the owner approves on the phone or in the console). |

## Acceptance criteria (each one a runnable check)
1. `GET /api/health` returns `demo-health/1`; `GET /api/info` says `source: mock` with no `.env`.
2. `GET /api/chapters` returns exactly 14 chapters, C1-C14, in the order above, each with a `sourceLab` and a `goDeeper` link to that lab's proxy URL.
3. For each chapter, `POST /api/run/<C>` in Mock returns an ordered list of hops with the outcome in the table (C1: three runs, one per door, `served` / `listed 7, write refused` / `refused`). There is one test per chapter.
4. C6 with the guard off returns `uninspected` and the warning text; with it on, the same hostile prompt returns `blocked` at the inspection hop.
5. C7: changing one detector's action from `block` to `redact` changes that run's outcome and the tool result shown; the other detectors keep their action.
5a. C14 in Mock: a held transfer shows the action and expiry. Each of these is refused with its reason: approval by the requester, by a stranger, with too weak a sign-in, after expiry, and a second decision. The approver's Approve serves the retry once and a second call is refused; Deny ends the turn. The same run id is shown on the site, the full-page agent and Show details, and there is exactly one decision call (counted in the test).
5b. C14 in Real with stubs: the held call's 403 `pending_approval` is shown as held, not as an error. No code path approves without a human click. A reload while held does not re-send the call or rebuild the hold (the #1101 fix). The Slack step reads UNVERIFIED.
6. In Real with every upstream stubbed, each chapter calls only its Real object in the table (asserted by host and path in the stub). Each test fails if the chapter's Real branch is removed. If a chapter's settings are missing, its Real run is refused with `live_not_configured` and the setting names (never values).
7. Netguard: in Mock no outbound call leaves the process (self-test); in Real only the hosts of that chapter's settings are allowed, and only during a Real run.
8. UI follows the final UI standard on `main` (`docs/specs/2026-11-29-final-ui-standard.md`): the shared Mock or Real pop-up on open; the one-row header; the **shared Agent column** (chat, criterion 21: chapters are prompt chips, not a use-case list with Run) and the **shared Evidence column** (five views, Sequence default); PingAir brand; `node scripts/check-ui-patterns.mjs` passes for this lab.
9. `node ~/Development/demo-kit-base/scripts/conformance.mjs <repo> --new` has no FAIL; gitleaks is clean; the history scan prints 0.
10. Browser proof through `https://local.ping-devops.com:8443/ai-control/`: all 14 chapters run in Mock, light and dark, at 1600px and 375px; screenshots read.

## Unhappy paths (each needs a check)
- Unknown chapter id: 404 with the list of valid ids.
- A Real run while another Real run is in flight: refused (no parallel Real turns), never queued and re-run by itself.
- A Real object refuses or is missing (401/403/404 from the gateway): the turn shows the gateway's refusal as evidence, not a lab error. `-blocked` answering 403 is the expected outcome, not a failure.
- A Real upstream is slow: timeout at 15 s, shown as `timeout` with the hop that waited; no retry.
- Hostile or long input in the chat (10 kB, HTML, a prompt injection): escaped in the UI, never sent in Mock, and in Real sent only to C6/C7/C8's key.
- Reload in the middle of a held turn: the turn is not brought back (a known shared agent-run bug from #1079: flag it in the PR if still on main).

## Out of scope
- Changing any source lab or pingair-airline-LAB.
- Creating tenant objects (the owner does, after the AI-DEMO2 naming PR).
- Auto Story (`shared/story`) and recordings (`shared/recordings`) until their follow-ups merge.
- The SE k8s mock build (deferred).

## Protected / must not break
- Existing doors, keys and policies used by C2-C14 are only **read or called**, never edited, renamed or deleted.
- Tokens shown raw (Mock tokens labelled MOCK); agent keys, virtual keys and client secrets are never returned, logged or shown. `X-Agent-Access-Key` and `accessKey` are redacted by key in every view.
- Tenant MFA stays on.

## Verification plan
- Tests: `node --test test/*.test.js` (server) and the web tests on the MacBook Air (`air-test`), with counts in the PR.
- Gates: conformance `--new`, `check-ui-patterns.mjs`, gitleaks, history scan, forbidden-strings CI.
- Independent review of the diff (opencode reviewer, then Claude).
- The owner runs the PR's Real check (14 rows) live after creating the D5 objects and running `gw-policy-check.sh opensearch-hitl2 lab-aicontrol-full lab-aicontrol-limited lab-aicontrol-blocked`. Repo creation, the shelf entry, the proxy route, the submodule and the release each wait for the owner's go.
