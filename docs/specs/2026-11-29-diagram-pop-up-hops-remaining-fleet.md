# Wiring the remaining kit labs' diagram pop-ups (batches 5+) spec

**Status:** agreed (owner decisions 2026-11-29)   **Owner:** the owner

**Owner decisions 2026-11-29:**
- Class C: **C1** — a url→box table per lab, no engine change.
- Class B plumbing labs: **wire them all** (consistency wins; every lab with hops gets the pop-up).
- Class A: **start batch 5 immediately** with agent-preferences-lab.
- token-workbench-LAB (Class D): **design a diagram for it** — a batch of its own, after B and C.

## Goal

The diagram-kit Passport shows the API calls on a box's arrows (Sent / Received, verdict chips,
request/response through the lab's JsonPane). 15 of 60 kit-vendoring labs are wired. This spec
classifies the remaining 45 and proposes the wiring design per class, so the rest of the fleet is
mechanical work against one convention instead of 45 ad-hoc decisions.

## The three classes (surveyed 2026-11-29, every lab checked by name)

### Class A — box hops exist and already match diagram nodes (1 lab, wiring-ready)

| lab | note |
|---|---|
| `agent-preferences-lab` | 4/4 hop ids (`agent, boundary, prefs, protect`) are diagram nodes; trace.js + PolicyGate + DiagramTab, the exact delegation-lab shape. **No design decision needed — wire it in the first batch-5 PR.** |

### Class B — box hops exist, ids don't match the diagram (10 labs; needs one shared convention)

The hops use *actor* ids from the shared evidence lanes; the diagram uses *place* ids. Two sub-shapes:

- **Near-match rename** (a small HOP_NODE map fixes it): `coding-agents-LAB` (3/5: aiguard→gw?),
  `gateway-claims-LAB` claim-gate (6/10), `intent-purpose-behaviour-LAB` (1/5), `observability-LAB`
  (1/3), `privilege-logging-LAB` (1/8), `pingcli`-style renames already shipped.
- **Different vocabulary** (hops name actors like `browser/lab/mock-store`; the diagram names
  concepts): `agent-identity-academy-LAB`, `agent-privilege-guide-lab-LAB`, `intent-console-lab-LAB`,
  `salesforce-privilege-LAB`, `poppy-demo-LAB`, `poppy-verification-LAB`, `mcp-skills-LAB`.

**Proposed convention (one pattern, every Class-B lab):**

1. The lab's diagram gains a `hopByStep` table in its diagram-studio data: each step already names
   `title/what`; add an optional `hop: "<hop kind or actor pair>"` field the lab's server fills from
   its own hop source (customer-agent's `step.hop` pattern — already proven there and in
   appfire/airguard).
2. Where the data cannot carry it (hops built in the client), the lab keeps a small `hopCalls(run)`
   module (the pingcli pattern: a `HOP_NODE` actor→place map + the walk-and-pair loop). **A mapping
   with no source id is left unwired** — the pop-up shows none rather than an invented call.
3. Every hop a lab wires keeps its own verdict chip; a hop the lab cannot attribute to one arrow is
   not shown (never smeared across the diagram).

### Class C — hops with no box ids at all (label-only `engine.hop(label, request, response)`)

`agent-governance-LAB`, `ai-policies-LAB`, `saas-access-LAB`, `secrets-vault-LAB`,
`data-protection-LAB`, `federated-identity-LAB`, `mcp-surface-LAB` (7 labs; the platform-call class
from the earlier survey).

**Agreed design (C1, owner 2026-11-29):** the hops are platform calls (`controller → aws.api`,
`approver console`, `Workload Scanner poll`) that do not run between diagram boxes. Two options:

- **C1 (recommended): endpoint-derived placement.** Each `engine.hop` call names a URL; a small
  table in the lab maps url-host → diagram box (`aws-account.api → ctl`, `approvals → adm`), the
  same `HOP_NODE` idea one level up. Hops whose host maps nowhere stay unwired. Cost: one table per
  lab (~10 lines), no engine change.
- **C2: add `from`/`to` to `engine.hop`.** touch every call site (8–14 per lab) and the engine
  signature; honest but invasive, and the engine's hops are illustrative ("never sent") so the boxes
  would often be the same one.

### Class D — run data exists but no diagram data (1 lab)

`token-workbench-LAB`: rich hop data (attacker/client/rs/browser/as), no diagram-studio file. Its
hops already render in the evidence views; **out of scope** unless the owner wants a diagram built
(a new design, not a wiring).

### Class E — no run/hop data at all (the rest, ~21 labs)

`ciba-hitl-lab` (colour-lane steps, no wire trace), `pingfederate-LAB`, `pingone-LAB`,
`mcp-auth-conformance-LAB`, `mcp-elicitation-LAB`, `mock-authorize-LAB`, `personal-agent-demo-LAB`,
`pf-array-claims-LAB`, `pingone-events-LAB`, `meridian-a2a-hop-LAB`, `ai-gateway-client-LAB`,
`cimd-LAB`, `idjag-runner-LAB`, `trusted-issuers-LAB`, `wimse-lab-LAB`, `workload-cert-lab-LAB`,
`workload-identity-LAB`, `privilege-bulk-users-LAB`, `privilege-google-secrets-LAB`, the four
model-gateway labs (their GatewayTrace steps are decision records, not box hops — the
privilege-demo event-based pattern applies, but each lab needs its hop→box mapping designed).

**Not wireable without new design work.** Each would need: a run-data source identified, a
hop→box mapping table, and the DiagramTab merge. Out of scope for a mechanical sweep.

## Acceptance criteria (per lab wired)

1. `grep -rl "JsonView=" <lab>/web/src --include="*.jsx" | grep -v diagram-kit` is non-empty, and
   the lab's own test that forbids the bare pane (where one exists) passes.
2. `vitest`, the lab's server suite, and `npm run build` all pass; any pre-existing failure is
   diffed against a stash-baseline run and identical.
3. A hop that maps to no arrow shows nowhere (verified by the lab's test asserting the unwired
   hop's absence, or by the pairing loop's filter, which drops it).
4. The PR body names the mapping table (every entry) so the owner can veto a wrong box.
5. Where the adoption guide applies (cohort A), the lab also satisfies its gate.

## Unhappy paths

- **A hop maps to the wrong box** (a wrong HOP_NODE entry) — mitigated by criterion 4's mapping
  table in the PR body; the reviewer checks each entry against the diagram's labels.
- **Pairing drift** (trail arrows and calls out of order) — the pairing loop is the proven
  pingcli/delegation one; the lab's test asserts the first arrow carries the first call.
- **Renamed repos** (the airguard lesson) — after any repo rename, re-check the meta pin points at
  the merged main, not the pre-rename head (#739 is the precedent).
- **Empty run / no hops** — the pop-up shows Sent/Received · 0 none; no invented call.
- **Real-mode hops without wire detail** (privilege-demo event-based precedent) — the call shows
  the decision record, never invented request/response text.

## Out of scope

- Class D (token-workbench diagram design) and Class E (new run-data sources).
- Changing any engine's hop emitter (unless the owner picks C2).
- The 22 "Tier-B/C kit conversion" labs — the survey confirmed earlier sweeps already converted
  every one; that work no longer exists.

## Protected / must not break

- Rules 24/24b (JsonPane, decoded tokens) — every wired lab passes its own pane rule.
- The kit's sha256 pins — no kit change in this work; all wiring is lab-side.
- Mock/Real toggle and rule 26 (mode never regresses) — each PR's verification includes an
  `/api/info` check after any rebuild, as in batches 1–4.
- The no-invented-data rule: a hop the lab cannot attribute is not shown.

## Verification plan

Per lab: the lab's full suites + build (diffed against a stash-baseline for pre-existing
failures), the PR body carrying the mapping table, and one Playwright pass on the running lab
(expand a box that took part in the run: Sent/Received populated, verdict chip correct, a call
expands to the wire). Meta-repo pin PR after each batch, checks green, owner merges.
All owner decisions are in (header). Build order: agent-preferences (A) → Class B (all 10) → Class C with C1 (7 labs) → token-workbench diagram. Meta pin PR per batch.

## Survey corrections and close-out (2026-11-29, batch 7)

The per-lab wiring work reclassified several labs (the original survey's regex matched test
fixtures and option bags as hop data):

- **poppy-demo-LAB, poppy-verification-LAB**: no run hops at all (the earlier "chat" match was an
  option-bag field). Reclassified to Class E.
- **mcp-skills-LAB**: no run hops (the earlier match was a verifier test fixture). Class E.
- **agent-identity-academy-LAB, agent-privilege-guide-lab-LAB, intent-console-lab-LAB**: their only
  hops are the shared run-observability log queries (browser → lab → mock-store/loki) — the same
  plumbing shape as observability-LAB and privilege-logging-LAB. Their diagrams depict lessons and
  pipelines, not the query path, so the hops have no honest box. **Not wired; the hops already
  render in the RunObservability panel, which is where they belong.**
- **observability-LAB, privilege-logging-LAB**: same finding, confirmed.

**Final state: 26 of 61 kit labs wired** (batches 1–7). The remaining 35 are: Class E labs with no
run/hop data (~20) and labs whose only hops are log-query plumbing with no honest diagram placement
(5, above). No further mechanical wiring exists; any new wiring needs new design work per lab.
