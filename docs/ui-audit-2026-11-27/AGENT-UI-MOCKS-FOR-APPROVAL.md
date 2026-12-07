# Agent-run UI: mocks (owner picked the tab, 2026-11-28; nothing in any lab has changed)

> **Superseded in part (2026-12-02):** this document calls the approval lab (hitl-mfa-lab) a "runner". That is no longer the rule: any lab with an agent is a chat, and a hold waits inside the chat (standard criterion 21; `AGENT-RUN-ADOPTION-GUIDE.md` section 8). One Run button is only for a tester or tool with no agent.

**Owner decisions, this session:** Mock 2's tab pattern is THE pattern; **"Agent run" is the first and default tab on every lab that gets it**; existing tabs stay after it; evidence views are **Sequence, Movie reel, Topology, Tokens**; the reel, toolbar and chips are toned down like the sequence diagram. Mock 1 is now the same tab pattern for a chat lab (chat composer); Mock 2 for a runner lab (Run button, approval hold). The "Needs your decision" list at the bottom is partly answered; what is left is marked.

**Gate change to note:** the rollout plan's gate "default route unchanged" no longer holds by decision. Each lab's PR must update tests that assumed the old default tab and add one that every old tab still opens.

(Sections below are from the first round and kept for the record.)

Tier 2 (colleagues depend on the labs). Branch `feat/agent-ui-mocks`, worktree `AI-DEMO-Standalone-wt/agent-ui-mocks`, based on `audit/ui-consistency-2026-11-27` (PR #695).
Live while the dev server runs: `http://localhost:5201/#1` (Mock 1) and `#2` (Mock 2); `#e` is Mock E v2 as adopted. Screenshots: `agentui-m*.png` in this folder.

Governing documents: `UI-STANDARD.md` (Mock E v2), `AGENT-TAB-ROLLOUT-PLAN.md`, `shared/STANDALONE-UI-PATTERNS.md`, rulebook rules 17, 19, 22, 24, 24b, 25, 26, 27.

## The two documents disagree: this needs one answer

| | UI-STANDARD.md | AGENT-TAB-ROLLOUT-PLAN.md |
|---|---|---|
| Where the run lives | the same page as the chat, "no new tabs" | a new additive tab |
| Old evidence views | "kill the old bits" | "nothing is deleted" until the owner retires them |

The mocks answer it with a rule, not a single choice:

- **Mock 1, replace the page.** For a lab whose page is already an agent chat plus a separate evidence page (customer-agent, meridian-air, appfire, ai-demo-standalone). The two pages become one. Every lab panel stays (the real `JsonPane` result panel is shown mounted under the reel).
- **Mock 2, one new tab.** For a lab that has its own pages and no chat (hitl-mfa, id-jag, delegation, obo class). Default tab and every existing page unchanged; only "Agent run" is added. The left column is a use-case picker with one Run button; a hold waits for a person inside the turn (Approve / Decline), which is the pattern `verdict: "held"` already supports.

## What is built (reusable, canonical in `shared/agent-run/`)

| File | Job |
|---|---|
| `AgentColumn.jsx` | header, starter or turns, chips, composer. `composer.kind` is `"chat"` (prompt + Send) or `"run"` (one Run button). A turn can carry `extra` (the approval card). |
| `EvidenceColumn.jsx` | verdict banner, Sequence / Movie reel chips, ONE live `SequenceView` (`castHops`), `StepDetailPanel`, one-row reel, and `children`: the lab's own panels stay mounted. |
| `AgentRunLayout.jsx` | the two-column frame. |
| `useRevealedHops.js` | live reveal, pause on a `held` hop and `resume`, instant in test mode and under reduced motion. Replaces the copy-per-lab hook. |
| `agent-run.css` | tokens only, self-contained (replaces copying `app.css` by hand). |

They sit beside `shared/evidence/` and import it by sibling path, so a lab vendors `web/src/agent-run/` next to `web/src/evidence/`. The mock vendors them exactly that way. They are not pinned yet: the `.sha256` pin, the canonical-first PR and the lab tests come after approval.

## How functionality is guarded (a gate per lab, not a hope)

1. Before touching a lab, list its pages, panels, routes, test ids and tests (a one-table inventory in the lab's PR).
2. Replace only when every item has a home: either the agent column, the evidence column, or `EvidenceColumn` children. Otherwise use the tab.
3. The lab's existing tests stay green; one new test per lab: default route unchanged and old pages intact (tab), or every old panel present (replace).
4. Mock and Real are untouched: the Mock/Real toggle stays in the header (rules 19 and 26), and the hops come from the engine as before.
5. Labs with no run engine are excluded (rollout plan cohort D); labs that only draw diagrams get it only when their engine can name hops.

## Defects found while building

- **Reel overflow (also in the adopted Mock E):** `.reel-vertical { max-height: 120px }` made the movie-reel frames spill out of the evidence card, so anything placed after the reel was overlapped. Fixed in `agent-ui-mocks/web/src/app.css` and `agent-run.css`. `UI-STANDARD.md` still says "reel ~120px": the wording should become "one row".
- **`card--bad` had no style anywhere:** a refusal banner had no red edge. Defined in `agent-run.css`.
- **A kept lab panel showed data from a hop that never ran** (a skipped hop's response): fixed in the mock by showing only `verdict: "ok"` results; labs must do the same.
- Mock E's "Movie reel" chip did nothing useful: it is now a show/hide toggle for the strip.

## Checked in a real browser (Playwright, 1600x950 and 375 wide)

Start state with lanes drawn; live run; done / refused banners; held, then Approve and Decline; an old tab opening unchanged; no console errors; no horizontal overflow at 375px. Not yet run: `check-ui-standard.sh`, `check-ui-patterns.mjs`, `check-top-menu.sh` (they run per lab when a lab is converted), dark theme pass, and the lab test suites.

## Needs your decision (1 and 2 answered: one pattern, the tab; 3 and 4 still open)

1. Approve the replace-or-tab rule above (Mock 1 for chat labs, Mock 2 for runner labs)? Or one pattern only?
2. Tab name: "Agent run" (used in Mock 2) or another?
3. Pilot lab: customer-agent-LAB (replace) and hitl-mfa-lab (tab), or quieter ones first?
4. In Mock 2, should Present mode auto-open the Agent run tab?
5. Fixtures reuse the Meridian cast; real labs show their own actors and text. Fine for approval?
