# Purpose and intent on the lab agent keys and doors spec

**Status:** draft   **Owner:** Curtis (decides; gives the go for every tenant write)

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
   `forbid (principal, action == Action::"mcp:Invoke", resource) when { context.app == "<door>" && context.purpose.declared && !context.purpose.conforms };`
   `context.purpose.declared` is named by the console's own notice; `conforms` comes from `AGENT-PRIVILEGE-ENFORCEMENT-GUIDE.md`. A key with no purpose is never refused by it.
2. **Purpose per key = what its grant already allows**, so declaring it changes nothing for the labs: `Apps` = the doors in its grant, `Targets` = the grant's tool list (empty when the grant is `.*`), `Methods` empty (a Methods list might refuse `initialize` or `ping`; untested).
3. **The demo beat: one new key whose purpose is narrower than its grant.** `lab-banking-purpose-key`: granted `lab-banking-full` (all tools), purpose `Targets` = the 7 read-only tools. A read is served; `transfer_funds` passes the grant and is refused by the gate, with the reason "outside declared purpose". This keeps `-full` meaning all tools.
4. **Intent on doors:** pilot doors get the full 25. **Intent on keys (owner: both):** each pilot key gets its own selection equal to its door's, except one contrast key (see D3). Note for the talk track: a key's own selection replaces the door's completely, so a later change to the door does not reach that key.

## Pilot, then rollout
- **Pilot:** doors `lab-banking-full`, `-limited`, `-blocked`, `-hitl`; their keys plus `lab-banking-purpose-key`; gate `lab-banking-full-purpose`.
- **Rollout after the pilot passes:** the other `lab-*` MCP keys and doors (`lab-opensearch-hitl-key`, `lab-obo-pf-key`, `lab-pftoken-key`, `lab-spiffe-issuer-key`, `lab-a2a-*-key`, `lab-agent`, `agg-*`), one gate per door that needs a purpose demo.
- **Not touched:** provider and LLM-only keys (`anthropic`, `openai`, `groq`, `ollama`, `llama.cpp`, `local`, `LM-Stuidio`, `meta.llama3-2-3b-instruct`, `google`, `lab-*-llm-*-key`, `pgc-agent-llm`), leftovers (`tmp-pf-route-c-key`, `audit-test`), core keys (`meridian-agent`, `muse-agent`, `pftoken-wl`, `langchain-caller`, `aws-agent-caller`).

## Acceptance criteria
1. `GET agentaccesskeys/default/<pilot key>` shows a non-null `PurposeProfile` matching the Design 2 table; each key's virtual key hash is unchanged.
2. `GET applications/default/<pilot door>` shows `McpAppConfig.AIIntentConfig.IntentIDs` with 25 ids.
3. `lab-banking-full-purpose` exists and is `Active` only after V2 passes.
4. Through the gateway with `lab-banking-purpose-key`: `get_investment_accounts` → served; `transfer_funds` → refused, and the refusal names the purpose gate (not the grant).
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

## Decisions for the owner
- **D1 Naming:** gate `lab-banking-full-purpose` (`<door>-purpose`, no tool word, because it covers every tool) and key `lab-banking-purpose-key`. Both extend `AI-DEMO2/privilege/NAMING-CONVENTION.md`: that change goes in an AI-DEMO2 PR before the objects are created.
- **D2 A new key for the beat** (recommended) or narrow `lab-banking-full-key`'s purpose instead (breaks "full = all tools" for every lab using it).
- **D3 Contrast key for intent:** give `lab-banking-limited-key` its own selection of the 12 Acting intents only, to show "the key's list replaces the door's"? Or keep every key equal to its door.

## Verification plan
- **V1 Script:** `docs/privilege-env-rebuild/scripts/step21_purpose_intent.py`, dry run by default, `--apply`, backups mode 600, read-back of every object; key values never printed.
- **V2 Candidate:** create the gate as a Candidate and run criteria 4 and 5. The gateway log must show "would have returned deny" only for `transfer_funds` with `lab-banking-purpose-key`.
- **V3 Active:** with the owner's go, make the gate Active, re-run criteria 4 to 6, and check criterion 7 in the console.
- Live calls use Real mode; the owner gives the go before V2 and V3.
