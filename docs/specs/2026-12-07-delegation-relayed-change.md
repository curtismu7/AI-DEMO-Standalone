# Delegation lab: a change made for someone else is held for its owner (spec)

**Status:** draft   **Owner:** curtismu7   **Lab:** `delegation-lab-LAB`   **Tier 2** (colleagues demo this lab)

## Goal

Add one scenario to the delegation lab: a passenger asks the agent to change a record that belongs to **another** passenger (a companion's meal request). The token's subject is the requester, not the record's owner, so policy **holds** the call and asks the owner to confirm on their own device (a mock CIBA-style request). The owner approves and it goes through, or declines and it is denied. The requester cannot confirm for the owner, and neither can the agent.

Why now: a 2026-12-07 study of shared agent memory (Taylor Ortiz, "Tracing loss in shared agent memory", anothercodingblog.com) found that an agent missed a change relayed by someone else about twice as often as a change made directly (17% vs 8%). It proposed holding relayed changes until the owner confirms; the study did not test that. This scenario shows the identity version of that fix: the token says whose request it is, and policy acts on it.

## Design (defaults chosen; the owner can change any before the build)

- **D1. New tool** `castOwnerTool` (a cast token in every pack): airlines `update_meal_request`; the retail, health and finance packs (they share `BANK_TOOLS`) `update_contact_details`. It writes a record owned by a named passenger, given in a new call field `forUser`. When `forUser` is omitted, it means the token's `sub`.
- **D2. New directory member** `companionUser`, in `privileged` (Standard tier). `demoUser` and `premiumUser` are unchanged.
- **D3. Decision order** (added to `evaluatePolicy`, after the tier guard, before PERMIT): when the tool is `castOwnerTool` and `forUser` ≠ `token.sub`:
  - `forUser` not in the directory → **DENY** `unknown_owner`;
  - otherwise → **HOLD** `owner_confirmation_required`, naming the owner.
  When `forUser` = `sub` → PERMIT (your own record). The gateway chain check and the group gate still run first, unchanged: a requester outside `privileged` is denied by the group gate before any hold.
- **D4. The hold** lives in the **workspace store** (`workspaces.js`): at most one pending hold per workspace, `{ id, requester, owner, tool, actor, createdAt }`. A second relayed call while one is pending → **409** `hold_pending`.
- **D5. Confirming:** `POST /api/hold/:id` with `{ approve: boolean, as: <user> }`.
  - `as` ≠ the hold's owner → **403** `not_owner`, and the hold stays pending.
  - approve → **PERMIT** `owner_confirmed`; the run record names both people (`requestedBy`, `confirmedBy`).
  - decline → **DENY** `owner_declined`.
  - an unknown or already-answered id → **404** `no_such_hold`.
  On the page, the held card shows **Approve as `<owner>`** and **Decline as `<owner>`**, labelled "simulated owner device". The Mock chat also accepts "companionUser approves" or "companionUser declines".
- **D6. Reset and Start over deny a pending hold first** (template section 3 rule), then clear it.
- **D7. Hops** (lab-owned `trace.js` and `hopsOf.js`; the vendored contract already has these kinds and the `held` verdict): `tool-held` (verdict `held`), `ciba-authorize` (the owner is asked), then on the answer `ciba-poll` (approved), followed by `tool-dispatched`, or `tool-refused` (declined). The decision `outcome` is `"HOLD"`, which the vendored `EvidenceColumn` already renders.
- **D8. Real mode:** the Real chat agent's one tool, `run_delegation_flow` in `chatRoutes.js`, gains `forUser`. It has **no** approve argument: the model can never confirm for the owner. The system prompt says a held call waits for the owner. The tool is built per request with `req.workspaceId` (the vendored loop calls `run(args)` with no context, so the closure must carry the workspace).
- **D9. Honesty:** the new fact is `status: 'inferred'`, with source "this lab's rule; not enforced live in AI-DEMO2". The study goes in `content-pack.json` `sources` with `status: 'read'` and `checked: '2026-12-07'`.

## Acceptance criteria (each a test)

1. `evaluatePolicy` with `tool=castOwnerTool`, `sub=demoUser` and `forUser=companionUser` returns `HOLD` / `owner_confirmation_required`. With `forUser=demoUser` it returns `PERMIT`.
2. `POST /api/tool` for that relayed call answers **202** with `{ decision: 'HOLD', hold: { id, owner: 'companionUser' } }` and hops ending `tool-held` (held) → `ciba-authorize`.
3. `POST /api/hold/:id {approve:true, as:'companionUser'}` → 200 PERMIT `owner_confirmed`, and the run in `GET /api/runs` carries `requestedBy: demoUser` and `confirmedBy: companionUser`.
4. Same call with `approve:false` → DENY `owner_declined`.
5. `as:'demoUser'` (the requester) → 403 `not_owner`, and the hold stays pending (a follow-up approve by the owner still works).
6. The scenario appears in `GET /api/scenarios` as number 8, with `expected: 'HOLD'` and a `then` of PERMIT after approval. `docs/talk-track.md` and `content-pack.json` are regenerated, and the drift tests pass.
7. Mock chat: "change my companion's meal request" → the reply names the hold and the owner, and the run's decision is HOLD. "companionUser approves" → PERMIT.
8. Real chat, with the SDK stubbed (`opts.sdk`): the model calls `run_delegation_flow {tool: castOwnerTool, forUser: 'companionUser'}` → the tool result is HOLD, and the hold is in **this request's** workspace. This test fails if the Real branch of `/api/chat` is removed.
9. Every pack fills `castOwnerTool` (the existing undefined-token test passes with the new token).
10. Browser: in the agent column, the relayed prompt shows the HOLD card with the two owner buttons. Approve turns it to PERMIT, and the evidence views show the held hop and the owner hops. Checked at 1600 px and 375 px, light and dark.

## Unhappy paths (each a test)

- `forUser` not in the directory → DENY `unknown_owner`, and no hold is created.
- A requester outside `privileged` → DENY `group_entitlement`, and no hold (the group gate runs first).
- A rogue actor → gateway 401 `unauthorized_actor`, and no hold.
- A second relayed call while a hold is pending → 409 `hold_pending`.
- Approving twice, or a made-up id → 404 `no_such_hold`.
- Reset with a pending hold → the hold is recorded as DENY `reset_while_held`, then cleared.
- A hold in workspace A cannot be answered from workspace B → 404.
- Hostile input: `forUser` longer than `LIMITS.clientId`, or with control characters → clipped and cleaned like `userSub`. Non-boolean `approve` → 400.

## Out of scope

Story mode for this lab (the wording draft waits for a separate Story PR); any real CIBA, real directory or tenant object; changing any vendored copy (`agent-run`, `hop-detail`, `chat-agent`, `evidence`); other labs.

## Must not break

The existing seven scenarios and their decisions; the decision order (gateway, group gate, tier, then the new owner rule); Demo-mode chat replies for existing prompts; netguard at zero attempts in Mock; `POST /api/mode` shape; the pins.

## Verification plan

Server and web tests on the Air (`air-test`), counts in the PR. Browser check through `https://local.ping-devops.com:8443/delegation-lab/` (or a local port the builder started), screenshots read. An independent review of the diff. The owner runs the Real check (section 3 of the handoff) and says "merge N".
