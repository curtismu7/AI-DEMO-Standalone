# Agent-run pilot: customer-agent-LAB (chat) and hitl-mfa-lab (runner) spec

> **Superseded in part (2026-12-02):** this document calls the approval lab (hitl-mfa-lab) a "runner". That is no longer the rule: any lab with an agent is a chat, and a hold waits inside the chat (standard criterion 21; `AGENT-RUN-ADOPTION-GUIDE.md` section 8). One Run button is only for a tester or tool with no agent.

**Status:** agreed on decisions 1–3 (owner answered 2026-11-28: shared first then replace; reuse hitl controls; push PR #724); building   **Owner:** curtismu7   **Tier:** 2 (colleagues and the SE cluster use these labs; spec, tests, independent review, owner go before any merge or deploy)

Inputs: `docs/ui-audit-2026-11-27/UI-STANDARD.md` (updated 2026-11-28), `AGENT-TAB-ROLLOUT-PLAN.md`, `shared/agent-run/README.md`, the approved mocks (`agent-ui-mocks/web`, `#1` chat, `#2` runner).

## Goal
Make the first two real labs follow the agent-run standard: "Agent run" is the first and default tab, the agent column on the left, the evidence column on the right with four views (Sequence, Movie reel, Topology, Tokens), the live hop-by-hop reveal, the quiet look. Nothing a lab does today is lost. These two pilots prove the reusable components (`shared/agent-run/`) before the rest of the fleet.

## What the labs are today (measured 2026-11-28)

| | customer-agent-LAB | hitl-mfa-lab |
|---|---|---|
| Role in the standard | chat pattern (#1) | runner pattern (#2) |
| Default tab | **already "Agent"** (first in `BASE_NAV`) | "Transfer gate" (tabs: Transfer gate, Diagram, Talk track) |
| Columns | **already** the agent + evidence columns (its own, richer than `shared/agent-run`: Setup sidebar, 87 use cases, What to type groups, hand-off card, go deeper, Why list, hop-source tags, Quick Config, full-page evidence, run history) | none: `PolicyGate` (833 lines) with bands editor, consent modal, MFA modal, CIBA phone, Privilege approval, `LiveFlow`, `TokenReel` |
| Four views | **already** Sequence / Movie reel / Topology (its `DiagramView`) / Tokens (its `TokenView`), chosen by Quick Config | own `LiveFlow` diagram and `TokenReel` cards; no shared evidence components vendored |
| Hop format | `demo-hop/1`, enriched, evidence components vendored | **not `demo-hop/1`**: `buildHops` (server/src/trace.js) returns `{n, from, to, label, request: text, response: text}`; actors `policy`, `approver`, `human`, `transfer`, `pingid` are unknown to `shared/evidence/lanes.js`; no `kind`, `verdict`, `title`, `narrative`, spec |
| Live reveal | **open PR #56** (`feat/agent-run-tab`: `useRevealedHops`, spinner, smaller view buttons); CI: e2e FAILING (a `locator.click` timeout), build/test/doctor/image pass | none |

Consequence: customer-agent-LAB must NOT have its columns replaced by the shared ones (that would drop features). It adopts only what it lacks. hitl-mfa-lab is a cohort B conversion (engine work first), the largest part of this spec.

## Requirements added by the owner during the build (2026-11-28)
1. **One interface everywhere:** every agent-based demo has the same agent interface, so moving from one demo to another looks and behaves the same. Labs differ only in data and in their own panels (slots). Enforced by fleet check AR1 (a lab with an agent-run view vendors `agent-run/` with a matching pin and defines no `.agentcol` / `.evcol` rules).
2. **All agents have:** Up / Down arrow walks prior prompts; a drop-down of possible prompts for the use case just selected; the dancing Ping mark while waiting. Built into `shared/agent-run/AgentColumn`, tested in `agent-run.test.jsx`.
3. **"Same theme, AirGuard aligns"** — read as: the AI Guard demos (ai-guard-demo-LAB, ai-guard-sidecar-LAB) wear the same theme and the same agent interface. UNCONFIRMED: ask the owner (they are scenario / gateway demos, closer to the runner pattern; or did "AirGuard" mean meridian-air-LAB?).
4. **customer-agent-LAB (owner answer to Decision 1):** build the shared components first, then replace the lab's own columns with them. The shared components therefore have to be a superset of the lab's columns (slots for its Turn, starters, What-to-type groups, go deeper, Why list, hop sources, hand-off summary, Quick Config views, full-page button, run panel), with its test ids kept.
6. **Seven more built-in features (owner "do all 7", from the AI-DEMO2 survey):** Now line, smart scroll with a Jump-to-latest pill, Try next chips (with a stops group), Save run and Replay, a copy button on replies, a governance line, an accessible Send / Run. Built in `shared/agent-run`, tested (96 tests incl. evidence), see `shared/agent-run/README.md`.
5. **Canonical `shared/evidence` first:** `SequenceView` gains `castHops` and `actorStrip={false}` (backwards compatible, tests added); customer-agent-LAB's `evidence/` is older than the canonical and has path edits, so it re-vendors before the swap.

## Work, in order

**0. Canonical first (AI-DEMO-Standalone, one PR):** `shared/agent-run/` (components, README, css, pin), the quiet-look CSS, the reel-strip fix; plus for hitl: hop-catalog entries and `lanes.js` actors for the policy-gate / human-approval / CIBA / PingID / transfer kinds (hop-detail README: "add catalog entries for its own kinds first"). Evidence pins change, so every lab that vendors `shared/evidence` re-vendors in its own later PR, not here.

**1. customer-agent-LAB (small):** land PR #56 (fix its failing e2e first); then adopt only the delta it lacks, as the lab's own CSS/markup, from `agent-run.css`: quiet toolbar/chip/reel/lane colours, `castHops` on its `SequenceView` (no jump), the verdict banner, the reel as a one-row strip if not already. Keep every existing column, panel, Quick Config option and test.

**2. hitl-mfa-lab (large):**
 a. Server: map `buildHops` output to `demo-hop/1` (new `hopsOf(run)`; same decisions, same text; request/response bodies carried through the existing redaction; mock tokens raw and labelled, Real redacted; refusals and holds are hops with verdicts `deny`/`held`; steps not taken listed as `skip`). The old `hops` field stays in the API response so `PolicyGate`, `LiveFlow`, `TokenReel` and the run-observability rows keep working.
 b. Web: vendor `shared/evidence`, `agent-run`, `json` (already pinned), `diagram-kit` (already). New "Agent run" tab, FIRST and default; "Transfer gate", "Diagram", "Talk track" stay after it unchanged. Hash `#gate` still opens Transfer gate; handoff links (`#scenario-*`) still land on the scenario.
 c. The Agent run tab shows runs of the same engine and the same human beats (see Decision 2), through `AgentColumn` (use-case chips + Run, approval card for hold/consent/MFA/CIBA/Privilege) and `EvidenceColumn` (four views). Existing `LiveFlow`/`TokenReel` stay on the Transfer gate tab.

## Acceptance criteria (each a check)
1. customer-agent-LAB: `npm test` (server + web) and `npm run e2e` pass, including #56's live reveal; a new test asserts the four views, Quick Config options and the "Agent" default tab are unchanged; PR #56's e2e failure is fixed with the cause named.
2. hitl-mfa-lab: `npm test` passes; new server tests: `hopsOf` for each decision (PERMIT, HITL, STEP_UP p1mfa / pingid-push / ciba / privilege, DENY) gives valid `demo-hop/1` (checked with `shared/hop-detail` validator) and the old `hops` field is byte-identical to before.
3. hitl-mfa-lab web: a test that the default tab is "Agent run", `#gate` opens Transfer gate, every old tab opens and still runs the same scenario with the same result (golden comparison on the verdict, receipt and hop count per decision).
4. Browser (Playwright, 1600x950 and 375): start state with lanes drawn and nothing run; live run (no layout jump); each of the four views; a held run waits for the human and resumes; deny shows REFUSED; no console errors; no horizontal overflow; light and dark.
5. Repo checks pass in each lab: vendored pins, `check-ui-standard.sh`, `check-css.sh`, `check-ui-patterns.mjs`, `check-top-menu.sh`, doctor; run on the Air (`air-test`).
6. `conformance.mjs` still green for both labs; the Mock/Real toggle present and behaving as before (`GET /api/info` `source` / `realAvailable` unchanged after rebuild).

## Unhappy paths (each needs a check)
- No run yet / no hops: empty states, lanes drawn, no crash in any view (Topology and Tokens say what to do).
- Real mode with a refusal, a network failure or a Privilege `pending_approval`: becomes a hop with a verdict; "not run" steps listed, never mock-mixed (rule 19); real tokens redacted on the server.
- A human beat never answered (CIBA 300 s, push 60 s, Privilege 120 s open): the run shows the timeout verdict, the Run button works again.
- Reset, a mode switch or a vertical change mid-run: the run is dropped, no stale hops shown (`gen` counter pattern).
- Double-click on Run / two runs in a row: one run at a time, no duplicate receipt (a receipt is single-use).
- Hostile input (long `said` text, control characters, credential shapes): rendered as text only, masked as today.
- Reduced motion / test mode: every hop shown at once.

## Out of scope
Any other lab; retiring any existing tab or panel; changes to `PolicyGate` behaviour, the decision contract, the bands, receipts or TTLs; deploys, shelf or hosted changes; making the existing `LiveFlow`/`TokenReel` shared; Story mode changes.

## Protected / must not break
The decision contract (DENY > STEP_UP > HITL, receipts single-use and amount-bound); the Privilege path where the lab makes no PingID/PingOne call; rule 4 (mock tokens raw and labelled, secrets never); rules 19 and 26 (Mock/Real toggle, `.env` beside compose, no silent Mock); rule 22 (TopMenu pinned); rules 24/24b (JsonPane for all JSON); rule 25 (GatewayTrace) and 27 (run observability) panels stay; Story mode and handoff links (`#scenario-*`, return link); no `localhost` URLs in shipped text; no AI attribution; GitHub account `curtismu7`.

## Decisions needed from the owner (build waits)
1. **customer-agent-LAB:** keep its own richer columns and adopt only the delta (recommended), or replace them with `shared/agent-run` (loses features until the shared components grow slots for each)?
2. **hitl-mfa-lab, where do the human beats live?** (a) the Agent run tab only SHOWS runs and starts the standard scenarios, while the consent / MFA / CIBA phone / Privilege controls stay in their existing components, mounted in the agent column (reuse, recommended); or (b) rebuild the beats as approval cards in the agent column (duplicates 833 lines of tested behaviour).
3. **Branch plan:** the canonical PR (step 0) depends on PR #695 (the audit branch). Push `feat/agent-ui-mocks` and open its PR now, or hold everything local until the mocks are signed off?

## Verification plan
Tests on the Air (`air-test`); Playwright drive per the criteria; each lab gets its own worktree on a branch off its `origin/main` (customer-agent from PR #56's branch); independent `/code-review` on each diff before merge; nothing merged or deployed until the owner says go in this conversation; credentials: none created.
