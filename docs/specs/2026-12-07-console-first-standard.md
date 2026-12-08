# Console-first: the UI standard (criterion 29, replaces consumer-first)

**Status:** agreed 2026-12-07 (owner). The shared kit does not have it yet; the first job builds it with Poppy.
**Owner:** curtismu7. **Replaces:** `2026-12-07-consumer-first-standard.md` as criterion 29. Criteria 1 to 28 still apply.

## 1. What changes

| View | What the visitor sees | Opens with |
|---|---|---|
| **Console** (default) | Agent and Decision lead, with the lab-specific title, summary and four steps. Teaching, prompts, Agent Activity, Token chain and request flow are collapsed supporting panels | page load |
| **Details** | The Agent + Evidence page, unchanged (criteria 24 to 28), same conversation and run | **Show details** |
| **Classic** | What the lab opened on before, where that differs from Details (for example Poppy's site and full page) | the view switch |

The consumer view is no longer the default and is not built for a lab that does not already have it on `main`.

References (layout and behaviour only; copy no names, hosts or branding):
- The original reference capture: `~/Development/agent-control-demo-capture/` (`DEMO-NOTES.md`, `screenshots/`). Local files, never committed.
- The recovered AI Gateway Suite image and the accepted interaction mock: `docs/console-reference/` and `docs/console-view-mock/index.html`.
- **A2A** at `http://127.0.0.1:7708/#scenario-a2a-handoff` (owner reference 2026-12-08), in Mock with Story off. Read-only comparison: its centered content and proportional request flow. A2A remains the visual reference, not a second component implementation.

## 2. Rules (each is a check; paste evidence in the PR)

- **29.1 One agent.** The chat column is the shared `AgentColumn`, one conversation and run across all views. Switching never re-runs or loses it (test: no new run POST).
- **29.2 Opens on Console.** `?details=1` and `?classic=1` open the others. The tab remembers the last view (sessionStorage, keyed by lab id).
- **29.3 One header** (`ShellBar`). Keep the lab's existing top menu and controls unchanged. The use-case explanation belongs below the menu, never replaces it. Show details and the view switch are neutral controls, reachable below 600px.
- **29.4 Diagram.** The lab's own hops, loaded as data. The use-case header explains the protocol in plain language, followed by a compact four-step summary; an expandable API guide explains the lab's actual endpoints, metadata, tokens and signatures. Actor tooltips explain what each participant does; trace subtitles explain what each actual request is doing. Used edges light as the run reveals them; a refusal marks the node that refused and a banner names the policy or reason. Never light a hop or claim an API call the run did not report. The request flow is collapsed supporting evidence under Agent + Decision by the 2026-12-08 amendment, not a competing primary panel.
- **29.5 Prompts.** The lab's What to type list, grouped by category. Nothing invented.
- **29.6 Trace and tokens.** From the same run record as Details. Every row expands inline and has a pop-out. Tokens show header, claims and raw token (Mock labelled MOCK; client secrets never). A lab with no tokens says so in the panel; nothing is faked.
- **29.7 Step** reveals one entry at a time and sends nothing.
- **29.8 Start over, reload, mode honesty** as before: Start over clears chat and server history; a reload keeps shown text only and re-runs nothing in Real; the mode badge is the mode that runs.
- **29.9 Fits.** Light and dark, 1600px content width (plus the root padding) and 375px. Agent and Decision lead at desktop width and stack in that order on a phone. The supporting request flow is collapsed and preserves its readable two-actor-per-row narrow arrangement and adequate height; do not shrink a desktop-wide graph into unreadable labels. Existing Evidence/Topology keeps its own layout. Discriminate by viewport and diagram role, not Poppy's actor names.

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

A shared `ConsoleViews` in `shared/agent-run/` (pinned with the folder) draws Console, the switch and the three-view wiring, reusing the kit's `AgentColumn`, shared `Decision`, `TopologyView` or diagram kit, `TokensView`, pop-out and reveal hooks. A lab passes the same decision record as Details, data (hops, prompts, brand) and its own plain-language `intro` (summary, four steps, actual API guide, actor/tool explanations) through one shared contract. No lab-owned Console JSX or CSS. Existing top menus are not replaced or restyled. `check-agent-standard` row `29.default` reports a lab without `ConsoleViews` (report-only until converted).

## 4. Rollout

1. Kit plus poppy-demo-LAB.
2. The owner looks at Poppy and says go.
3. Labs already in work (pingair, hitl, jit, ai-policies, ai-control), then a new sweep of every lab with an agent.

gateway-suite-LAB is building a lab-local Console now (its own spec) and moves to the shared one later.
