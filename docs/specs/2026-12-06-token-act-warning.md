# The token chain warns when a token should carry `act` and does not

Owner decision 2026-12-06 (airguard-LAB conflict report, Q6): add the warning to the shared kit, not to one lab.

## What and for whom
airguard-LAB's own Tokens view says "NO act claim" when a token should name the agent acting for the user (RFC 8693 `act`) and does not. That check is the point of several of its scenes. The shared token chain (criterion 26) shows an `act` chain when one exists, but says nothing when one is missing, so airguard would lose the check when it moves to the shared Evidence column. Every agent lab that issues delegated tokens gets the same check.

## Contract
- `EvidenceColumn` and `TokensView` take an optional `expectAct(token)`. The lab decides; the kit never guesses. `token` is the chain entry (`role`, `payload`, `header`, `raw`, `seen`, `firstHop`, `masked`, `unreadable`). For a masked or unreadable token `payload` is null, so a lab decides by `role` or `firstHop` (or reads `payload?.`); an `expectAct` that throws counts as "not expected".
- `tokenChain.js` exports `actCheck(token, expectAct)`, which returns one of:
  - `null`: no `expectAct`, it is not a function, it returned falsy, or it threw. No mark on the card.
  - `"present"`: `act` is an object naming an actor (`sub` or `client_id`, a non-empty string or a finite number; the acting chain uses the same rule). Nothing new on the card; the acting chain shows as today.
  - `"missing"`: the token is decoded and `act` is absent, or names no actor (not an object, `{}`, a blank `sub`).
  - `"unchecked"`: the token is masked or unreadable, so the page cannot read its claims.
- The card shows, for `missing`: "No act claim: this token should name the agent acting for the user, and it does not." For `unchecked`: "Should carry an act claim; this page cannot read the token, so it is not checked." The token's detail repeats the line. Colours: `missing` uses the warning tint (`--warn-bg`) with a 1px `--status-warn` edge (the tint alone matches the card), and `unchecked` a 1px dashed outline in the muted text colour. On a `missing` card the acting chain is not shown, so a nameless `act` never reads "acting chain: alice → ?" beside "No act claim". Red stays for refusals only (owner rule). The words carry the meaning, never the colour alone.

## Acceptance
1. With no `expectAct`, the Tokens view renders exactly as before.
2. A decoded token the lab expects to carry `act`: no `act` gives the missing line; a valid `act` gives no line; `act: {}` or `act: { sub: "" }` gives the missing line.
2a. A numeric actor (`act: { client_id: 12345 }`) is present. Beside the missing line, nested actors that are named still show in the acting chain (`act: { act: { sub: "agent-1" } }`); a chain that names no one is hidden.
3. A masked token the lab expects to carry `act` gives the unchecked line, never "missing".
4. An `expectAct` that throws, or is not a function, gives no line and no crash.
5. `EvidenceColumn` passes `expectAct` through to the Tokens view.

## Out of scope
Verifying signatures; deciding by itself which tokens need `act`; changing airguard (it adopts this in its conversion).

## Amendment, kit round 4 (owner 2026-12-06)

`"present"` now needs `act.sub` to be a non-blank string (RFC 8693 names the actor in `sub`). Like aeroguard-agent-governance-LAB's server (`server/src/real.js` `actOf`), an `act` that PingOne serialized as a JSON string is read as that object; unlike it, a whitespace-only `sub` is blank (the owner's "non-blank"). `act: { sub: 5 }`, `{ sub: "" }`, `{ sub: " " }`, `{ client_id: "agent-app" }` and `{ client_id: 12345 }` are `"missing"`; `{ sub: "agent" }` is `"present"`. This replaces "`sub` or `client_id`, a non-empty string or a finite number" in the present rule and acceptance 2a. The acting chain is display only and keeps showing a `client_id` or numeric actor beside the missing line. When `act` is there but names no actor in `act.sub`, the missing line reads "No actor in act.sub: this token has an act claim, but it does not name the agent acting for the user in act.sub (RFC 8693)." instead of "No act claim". Test: `shared/agent-run/tokenAct.test.jsx`.
