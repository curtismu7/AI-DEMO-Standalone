# Console-first: the UI standard (criterion 29, replaces consumer-first)

> **Current standard (2026-12-08):** `docs/specs/2026-12-08-console-then-details.md` (Console first, Show details = Agent + Evidence). It wins where this page differs.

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
- **29.10 Fills the screen** (owner, 2026-12-10: "4 columns not going to bottom of screen"). On a wide window with no saved panel height, all four columns of the working row reach the bottom of the screen (the page's own bottom padding, 44px, is the only gap). No empty band below the columns. The page-bottom measurement remains valid while either evidence panel is open; collapsing one leaves its sibling's measured workspace unchanged, while collapsing both uses the 44px header row. A saved panel height wins; short laptops keep their minimum heights and may scroll; stacked layouts are unchanged. Comes from the shared kit (`useFillHeight` in `shared/agent-run/useConsoleWidths.js`), never from lab CSS. Check in a real browser at a tall window (1600x1000 or larger) with `localStorage` cleared: `.console-grid`'s bottom edge is within 44px of the window height.

## 2a. Look: same colours and style as the reference (owner, 2026-12-07: "the same color as video", "same style, but leave the decision page UI alone")

Applies to the **Console view only**. Details (the decision and evidence page) and Classic keep their UI exactly as it is. For the Console this wins over rule 29.9's palette line and rulebook rule 30.

Light theme, values measured from the reference. Define them once as `--console-*` tokens in `ConsoleViews`' stylesheet, scoped to the Console root so nothing leaks into Details:

| Use | Value |
|---|---|
| main text, user bubble border, node outline | `#051727` |
| Main agent node and user bubble fill | `#051727` / `#16232e`, white text |
| muted text | `#5a6b7d` |
| header, cards, columns, nodes | `#ffffff` |
| page and column-head background | `#f3f5f6`, `#f6f8fa` |
| borders | `#cbd4d9` |
| primary button, brand accent | `#b3282d` (hover `#8f1f24`), soft `#fdf0f0` |
| MCP / link / pop-out icon | `#0369a1` |
| used edge, success | `#1a7f4b`, soft `#e8f5ee` |
| unused edge | `#8794a2` |
| guard block | `#9a3412`, soft `#fff3e8` |

Style: flat white cards with 1px borders and about 8px radius, light page background, small uppercase section labels, four columns joined edge to edge under the diagram card, as in the screenshots. Font: DM Sans if it can be self-hosted (no web font calls; check the licence), otherwise the shared sheet's font. Dark theme: keep the shared dark tokens with the same accent and edge colours, and check contrast. The shared header (`ShellBar`) is not restyled.

Test: a Details screenshot before and after is the same.

## 3. One change, one file

A shared `ConsoleViews` in `shared/agent-run/` (pinned with the folder) draws Console, the switch and the three-view wiring, reusing the kit's `AgentColumn`, `TopologyView` or diagram kit, `TokensView`, pop-out and reveal hooks. A lab passes data (hops, prompts, brand) and one element in `App.jsx`. No lab-owned Console JSX or CSS. `check-agent-standard` row `29.default` reports a lab without `ConsoleViews` (report-only until converted).

## 4. Rollout

1. Kit plus poppy-demo-LAB.
2. The owner looks at Poppy and says go.
3. Labs already in work (pingair, hitl, jit, ai-policies, ai-control), then a new sweep of every lab with an agent.

gateway-suite-LAB is building a lab-local Console now (its own spec) and moves to the shared one later.
