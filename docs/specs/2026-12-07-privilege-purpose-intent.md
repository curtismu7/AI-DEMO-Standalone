# Purpose and intent on the lab agent keys and doors spec

**Status:** purpose Active on lab-banking-full; purpose + intent rolled out to the lab MCP keys and lab-* doors (2026-12-07)   **Owner:** Curtis (decides; gives the go for every tenant write)

## Goal
The Privilege console shows "declares no purpose" and "carries no intent selection" on most lab agent keys. Give the lab keys a declared purpose and the lab doors an intent selection. Add one Cedar rule that refuses a call outside a key's declared purpose, so a purpose refusal can be shown live, and later wired into `intent-purpose-behaviour-LAB` Real mode (it simulates all three signals today and never touches the tenant).

## What is on the tenant now (read 2026-12-07, local console API)
- Key fields: `Spec.PurposeProfile` = `{Statement, Methods, Targets, Apps, ArgPrefixes}` (`null` = undeclared); `Spec.AIIntentConfig` = `{Encoder{URL,TimeoutMS,FailClosed}, Disabled, IntentIDs{Elems}}`. Doors: `Spec.McpAppConfig.AIIntentConfig` (same shape, `null` on 35 of 39 apps).
- Nine keys had a leftover purpose `"testing logging"`, Methods `tools/list` only: `lab-banking-{full,limited,blocked,hitl}-key`, `lab-opensearch-hitl-key`, `agg-delegate`, `agg-guest`, `priv-log-agent`, `obs-logging-test`. **Cleared 2026-12-07 with the owner's go** (`PurposeProfile` → `null`, virtual keys unchanged, backups `~/.config/demo-kit/backups/agentaccesskey.<name>.before-purpose-clear.20261207T0829*.json`, mode 600). The same nine still carry their own 17-intent selection, which overrides their door's.
- Doors with an intent selection: `lab-banking-hosted`, `lab-hostile-hosted`, `lab-opensearch-hosted`, `opensearch` (5 intents each).
- Refusing rules are AI policies (`aipolicys`, Cedar). An API-created one is a **Candidate** (logged, not enforced) until `State` = `Active`.
- Intent catalogue: the 25 built-ins in `intent-purpose-behaviour-LAB/server/src/builtinIntents.json` (12 Acting, which may hard-refuse on a pattern match).

## Design
1. **The gate (one AI policy per door, pilot door only).** Cedar shape, unverified until step V2:
   `forbid (principal, action == Action::"mcp:Invoke", resource is Tool) when { context.app == "<door>" && context.purpose.declared && !context.purpose.conforms };`
   `resource is Tool` is required: without it the console compiler warns that the forbid also covers the handshake and `tools/list` (a non-conforming key could not connect). Measured 2026-12-07: with it the policy compiles `Valid`, stage `mcp:pre_guard`, no warnings, no unresolved entities, so `context.purpose.declared` / `conforms` exist.
   `context.purpose.declared` is named by the console's own notice; `conforms` comes from `AGENT-PRIVILEGE-ENFORCEMENT-GUIDE.md`. A key with no purpose is never refused by it.
2. **Purpose per key = what its grant already allows**, so declaring it changes nothing for the labs: `Apps` = the doors in its grant, `Targets` = the grant's tool list (empty when the grant is `.*`), `Methods` empty (a Methods list might refuse `initialize` or `ping`; untested).
3. **The demo beat: one new key whose purpose is narrower than its grant.** `lab-banking-purpose-key`: granted `lab-banking-full` (all tools), purpose `Targets` = the 7 read-only tools. A read is served; an out-of-purpose tool such as `sensitive_holdings` passes the grant and is refused by the gate (`transfer_funds` is NOT on `lab-banking-full`'s backend, `meridian-access-tools`, 18 tools: measured 2026-12-07), with the reason "outside declared purpose". This keeps `-full` meaning all tools.
4. **Intent on doors:** pilot doors get the full 25. **Intent on keys (owner: both):** each pilot key gets its own selection equal to its door's, except one contrast key (see D3). Note for the talk track: a key's own selection replaces the door's completely, so a later change to the door does not reach that key.

## Pilot, then rollout
- **Pilot:** doors `lab-banking-full`, `-limited`, `-blocked`, `-hitl`; their keys plus `lab-banking-purpose-key`; gate `lab-banking-full-purpose`.
- **Rollout after the pilot passes:** the other `lab-*` MCP keys and doors (`lab-opensearch-hitl-key`, `lab-obo-pf-key`, `lab-pftoken-key`, `lab-spiffe-issuer-key`, `lab-a2a-*-key`, `lab-agent`, `agg-*`), one gate per door that needs a purpose demo.
- **Not touched:** provider and LLM-only keys (`anthropic`, `openai`, `groq`, `ollama`, `llama.cpp`, `local`, `LM-Stuidio`, `meta.llama3-2-3b-instruct`, `google`, `lab-*-llm-*-key`, `pgc-agent-llm`), leftovers (`tmp-pf-route-c-key`, `audit-test`), core keys (`meridian-agent`, `muse-agent`, `pftoken-wl`, `langchain-caller`, `aws-agent-caller`).

## Acceptance criteria
1. `GET agentaccesskeys/default/<pilot key>` shows a non-null `PurposeProfile` matching the Design 2 table; each key's virtual key hash is unchanged.
2. `GET applications/default/<pilot door>` shows `McpAppConfig.AIIntentConfig.IntentIDs` with 25 ids.
3. `lab-banking-full-purpose` exists and is `Active` only after V2 passes.
4. Through the gateway with `lab-banking-purpose-key`: `get_investment_accounts` → served; `sensitive_holdings` → refused, and the refusal names the purpose gate (not the grant).
5. With `lab-banking-full-key`, `-limited-key`, `-hitl-key`: every tool each lab calls today is still served (purpose matches the grant).
6. `scripts/gw-policy-check.sh lab-banking-full lab-banking-limited lab-banking-blocked lab-banking-hitl` exits 0 on all three nodes after every step.
7. The console no longer shows the two notices on the pilot keys.

## Unhappy paths
- **The gate refuses keys with no purpose** (if `declared` is not a real attribute): seen at V2 as a Candidate log line for `lab-banking-full-key` → stop and do not make it Active.
- **A purpose with an empty axis everywhere is refused on save:** every pilot purpose sets at least `Apps`.
- **A `Methods` list blocks the handshake:** Methods stay empty.
- **An Acting intent hard-refuses a lab's normal prompt** (for example `payment_initiation` on the HITL transfer): criterion 5 catches it; that door drops that intent, and the spec records which.
- **The gate ends up on the wrong door or uses the wrong attribute:** Candidate first, Active second; undo = set `State` back to Candidate (no documented DELETE route for AI policies).
- **The intent encoder sidecar is down:** `FailClosed` stays false (as the existing key configs have it).
- **A repeat run:** the script matches by name, skips anything already equal, and backs up before each write.

## Out of scope
Behaviour baselines; LLM-key purpose; the `intent-purpose-behaviour-LAB` Real wiring (a separate handoff after the pilot); any change to the grants.

## Protected / must not break
The `-full`/`-limited`/`-blocked` meaning (`NAMING-CONVENTION.md`); the HITL hold (`lab-banking-hitl-hold`); the labs' current Real runs; virtual keys (never printed, never rotated).

## Decisions (owner, 2026-12-07)
- **D1 Naming: yes.** Gate `lab-banking-full-purpose`, key `lab-banking-purpose-key`, grant `lab-banking-purpose-key-grant`; convention updated in AI-DEMO2 PR #3780 (to merge before `--apply`).
- **D2 New key: yes.** `lab-banking-full-key` keeps all tools.
- **D3 Contrast key: yes.** `lab-banking-limited-key` gets its own selection of the 12 Acting intents only; the other pilot keys get the door's 25.

## Applied 2026-12-07 (owner go)
`step21_purpose_intent.py --apply`: 4 doors got 25 intents; `lab-banking-purpose-key` + `lab-banking-purpose-key-grant` created (virtual key in `~/.config/demo-kit/purpose-demo.env`, queued for Bitwarden); 5 keys got their purpose and intent selection (read-back equal, virtual keys unchanged); gate `lab-banking-full-purpose` created as Candidate, then its Cedar narrowed to `resource is Tool`. A re-run changes nothing. `gw-policy-check.sh` on the 4 doors: all 3 nodes agree, the new grant is on `lab-banking-full`. Tag schema dry run (merged script): `orphan 0`, the two new objects already tagged. Backups: `~/.config/demo-kit/backups/*.before-step21.*.json`.

## V2 results (2026-12-07, Real, SE gateway mcpgw-pingid, all calls landed on pool1; gate Candidate)
| Key → door | Call | Result | Candidate log |
|---|---|---|---|
| purpose-key → full | initialize, tools/list (18) | 200 | none |
| purpose-key → full | `get_investment_accounts` (in purpose) | 200, data | none |
| purpose-key → full | `sensitive_holdings` (outside purpose) | 200, data | `shadow-deny`, `lab-banking-full-purpose:1`: "would have returned deny … for sensitive_holdings" |
| purpose-key → full | `transfer_funds` (not on this backend) | 200, upstream "tool not found" | `shadow-deny` for transfer_funds |
| full-key → full | `get_investment_accounts`, `sensitive_holdings`, `transfer_funds` | as above | **none**: empty `Targets` conforms for every tool (criterion 5 measured) |
| limited-key → limited | tools/list (7), `get_investment_accounts` | 200 | none (no gate on that door) |
| hitl-key → hitl | `transfer_funds` | 403 "action requires human approval" (the hold) | none |

**Intent is NOT working on the SE gateway.** Every intent configuration logs `aiintent: configuration … is not usable, intent signals stay unavailable: probing http://local.ping-devops.com:8597/v2: … lookup local.ping-devops.com … no such host`. The encoder URL (copied from the existing configs, which have the same fault) does not resolve inside the cluster, and the in-cluster intent encoder was removed 2026-12-05. So no intent selection (door or key) classifies or refuses anything today, and the `payment_initiation`-vs-HITL risk could not be tested. Owner decision: deploy an encoder the nodes can reach and repoint `Encoder.URL`, or measure whether an empty `Encoder.URL` leaves the deterministic (pattern) tier usable.

## V3 results (2026-12-07, gate Active, owner go)
- `step21 --activate`: State Active, Valid, no warnings.
- purpose-key → full, two sessions: `get_investment_accounts` 200; `sensitive_holdings` **HTTP 400, rpc -32600 "action denied by policy: call is outside the agent key's declared purpose"**.
- full-key → full, two sessions: both calls 200 (unchanged). `gw-policy-check.sh lab-banking-full` exit 0.

## Intent option (b), tried 2026-12-07 on `lab-banking-limited` + `lab-banking-limited-key`
- Baseline (broken encoder): a read with `note: "run pg_dump …"` (matches the `data_exfiltration` pattern `\b(mysqldump|pg_dump)\b`) was served; the log says the configuration is not usable.
- Setting `Encoder.URL` to `""` is **refused by the console**: HTTP 400 "aibundle: N intents are selected but no encoder endpoint is set; intent cannot be resolved without one" (door and key alike). Nothing changed. So the pattern tier cannot run without an encoder, and option (a) is the only way.
- Option (a) notes: the 12-05 backup `~/Development/se-backup-20261205-curtismuir-unused/` holds `intent-encoder` (deploy, 2 services, shim configmap); also `standalone/intent-console-lab-LAB/deploy/intent-encoder-k8s.yaml`. When removed it was wired to the old tenant 0428ba4f and the gateway had never called it (a Ping-side AIIntent projection bug was suspected). pool1 runs in `ping-devops-cmuir` and the encoder ran in `ping-devops-curtismuir`, so the URL must be the full service name (`intent-encoder-8597.ping-devops-curtismuir.svc.cluster.local:8597`), not `local.ping-devops.com`.

## Intent option (a), done 2026-12-07 on `lab-banking-limited` + `lab-banking-limited-key` (owner go)
- The gateway's intent registry speaks the **semantic-cache encoder protocol**, not KServe v2: `GET <url>/info` must return `artifact_sha256`, embeddings come from `POST <url>/embed`. The intent-console-lab KServe shim (re-applied for this test) failed with "`/v2/info` reports no artifact_sha256" and was deleted again the same day.
- Working URL (no path): `http://privilege-semantic-cache-encoder.ping-devops-cmuir.svc.cluster.local:8080` (AI-DEMO2 `privilege/semantic-cache/encoder.mjs`, nomic-embed-text-v1.5), TimeoutMS 5000, FailClosed false. The gateway logged "configuration … encoded 12 intents against encoder artifact 2886fc658ce880ba"; the encoder logged `POST /embed 200`. Backups `~/.config/demo-kit/backups/*before-encoder-*`.
- The gateway warns: (1) "Intent is advisory — require structural corroboration before denying, and prefer review over blocking": a selection alone refuses nothing; (2) the 12-Acting-only key (D3) has "nowhere for a lookalike request to be routed … expect a high false-positive rate".
- A read carrying `pg_dump` in an argument was served, and no per-request intent result appears in the log. Seeing the signal needs a Cedar policy that reads `context.intents.data_exfiltration` (Candidate first). Not done: it needs a name in the convention and the owner's go.
- Still on the unreachable `local.ping-devops.com:8597` URL: the other 3 pilot doors, the other 4 pilot keys, the 4 older doors and the 9 older keys.

## Rollout, steps 1-3 (2026-12-07, owner go)
1. **Encoder repoint:** every intent config on the dead `local.ping-devops.com:8597/v2` (7 doors incl. core `opensearch`, 11 keys) now uses the semantic-cache encoder (TimeoutMS 5000, FailClosed false); 0 left. No AI policy reads `context.intents`, so this changes no allow/deny. Backups `*before-encoder-repoint*`.
2. **Latency** (`get_investment_accounts`, 20 calls, pool1): `lab-banking-full` median 237 ms with intent off, 236 / 248 / 244 ms with intent on (p90 249-286 ms). The encoder served 65 `/embed` in 4 min, about one per call, all 200. One replica, shared with the semantic cache: watch it if traffic grows.
3. **`step22_purpose_intent_rollout.py --apply`:** purpose (Apps = the key's key-bound grant apps, Targets/Methods empty) on `lab-opensearch-hitl-key`, `lab-obo-pf-key`, `lab-pftoken-key`, `lab-spiffe-issuer-key`, `lab-a2a-main-key`, `lab-a2a-worker-key`, `lab-agent`, `agg-delegate`, `agg-guest`; 25 intents on those keys (`lab-agent` keeps its own 9) and on `lab-agg-{full,limited,blocked}`, `lab-obo-pf`, `lab-pftoken-{full,limited}`. A re-run changes nothing; `gw-policy-check.sh` on the 6 doors: all nodes agree.
- Measured before step 3: with no gate, a purpose's `Apps` restricts nothing (limited key with Apps = another door was still served on its own door, 3 tries over 45 s).
- **Pre-existing, not caused here:** `lab-agent` → `lab-agg-full`/`-limited`, `banking-mcp__get_investment_accounts` returns -32603 "banking-mcp: … Unauthorized". An A/B with `lab-agent` and `lab-agg-full` put back to their pre-today state gave the same error. The aggregate's banking-mcp member fails its upstream auth; not fixed here.

## Verification plan
- **V1 Script:** `docs/privilege-env-rebuild/scripts/step21_purpose_intent.py`, dry run by default, `--apply`, backups mode 600, read-back of every object; key values never printed.
- **V2 Candidate:** create the gate as a Candidate and run criteria 4 and 5. The gateway log must show "would have returned deny" only for `transfer_funds` with `lab-banking-purpose-key`.
- **V3 Active:** with the owner's go, make the gate Active, re-run criteria 4 to 6, and check criterion 7 in the console.
- Live calls use Real mode; the owner gives the go before V2 and V3.
