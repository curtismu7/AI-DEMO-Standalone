# Console-first: the UI standard (criterion 29, replaces consumer-first)

**Status:** agreed 2026-12-07 (owner). The shared kit does not have it yet; the first job builds it with Poppy.
**Owner:** curtismu7. **Replaces:** `2026-12-07-consumer-first-standard.md` as criterion 29. Criteria 1 to 28 still apply.

## 1. What changes

| View | What the visitor sees | Opens with |
|---|---|---|
| **Console** (default) | Request-flow diagram on top. Below: Preset prompts, Chat (Send, Step), Trace, Active Tokens | page load |
| **Details** | The Agent + Evidence page, unchanged (criteria 24 to 28), same conversation and run | **Show details** |
| **Classic** | What the lab opened on before, where that differs from Details (for example Poppy's site and full page) | the view switch |

The consumer view is no longer the default and is not built for a lab that does not already have it on `main`.

Reference (layout and behaviour only; copy no names, hosts or branding): `~/Development/agent-control-demo-capture/` (`DEMO-NOTES.md`, `screenshots/`). Local files, never committed.

## 2. Rules (each is a check; paste evidence in the PR)

- **29.1 One agent.** The chat column is the shared `AgentColumn`, one conversation and run across all views. Switching never re-runs or loses it (test: no new run POST).
- **29.2 Opens on Console.** `?details=1` and `?classic=1` open the others. The tab remembers the last view (sessionStorage, keyed by lab id).
- **29.3 One header** (`ShellBar`). Show details and the view switch are neutral controls, reachable below 600px.
- **29.4 Diagram.** The lab's own hops, loaded as data. Used edges light as the run reveals them; a refusal marks the node that refused and a banner names the policy or reason. Never light a hop the run did not report.
- **29.5 Prompts.** The lab's What to type list, grouped by category. Nothing invented.
- **29.6 Trace and tokens.** From the same run record as Details. Every row expands inline and has a pop-out. Tokens show header, claims and raw token (Mock labelled MOCK; client secrets never). A lab with no tokens says so in the panel; nothing is faked.
- **29.7 Step** reveals one entry at a time and sends nothing.
- **29.8 Start over, reload, mode honesty** as before: Start over clears chat and server history; a reload keeps shown text only and re-runs nothing in Real; the mode badge is the mode that runs.
- **29.9 Fits.** Light and dark, 1600px and 375px (columns stack), shared tokens only, red only for the primary action and a deny.

## 3. One change, one file

A shared `ConsoleViews` in `shared/agent-run/` (pinned with the folder) draws Console, the switch and the three-view wiring, reusing the kit's `AgentColumn`, `TopologyView` or diagram kit, `TokensView`, pop-out and reveal hooks. A lab passes data (hops, prompts, brand) and one element in `App.jsx`. No lab-owned Console JSX or CSS. `check-agent-standard` row `29.default` reports a lab without `ConsoleViews` (report-only until converted).

## 4. Rollout

1. Kit plus poppy-demo-LAB.
2. The owner looks at Poppy and says go.
3. Labs already in work (pingair, hitl, jit, ai-policies), then a new sweep of every lab with an agent.

gateway-suite-LAB is building a lab-local Console now (its own spec) and moves to the shared one later.
