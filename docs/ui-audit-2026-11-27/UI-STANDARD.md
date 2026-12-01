# The agent-run UI standard (Mock E v2)

**Status: adopted as the fleet standard, 2026-11-28. Owner approved the Mock E v2 design in this session.**
**Update 2026-11-28 (owner, later): the run lives in a tab, and "Agent run" is the FIRST and DEFAULT tab on every lab that gets it; the lab's existing tabs stay after it, unchanged. The evidence column has four views: Sequence, Movie reel, Topology, Tokens. The components are `shared/agent-run/` (README there). This replaces "no new tab" and "kill the old bits" below; nothing is removed from a lab.**
**Amended 2026-11-28 (second owner pass, this document): evidence starter in the right column, prompt picker dropdown, agent column twice as tall.**
Reference implementation: `agent-ui-mocks/web/` in this branch (`audit/ui-consistency-2026-11-27`, PR #695), live at `http://localhost:5199/` while the mock dev server runs.
Fleet reference (real engine): aeroguard-agent-governance-LAB — same layout, and cohort A labs are being converted per `AGENT-TAB-ROLLOUT-PLAN.md`. The three amendments below are implemented there first (evidence starter, wtt dropdown, tall column) and are the contract for every conversion.

## What this is

One standard page layout and behaviour for every standalone `-LAB` demo where an agent runs use cases. It is the lab's first tab ("Agent run"); the evidence lives next to the chat or the Run button inside that tab, so there is no separate evidence page to visit. (Before the 2026-11-28 update this section said "no second tab"; the owner chose the tab.)

The design = **aeroguard-agent-governance's layout** (agent column + evidence column) wearing the **Ping standalone UI standard** (navy shell-bar, Ping red, shared TopMenu), with **one live sequence diagram** that fills in hop by hop during the run.

## The standard, piece by piece

### 1. Page shell (Ping standard, non-negotiable)

- `shell-bar` + shared `TopMenu` (Mode, Present, Talk track, Help, Reset, Theme, Text size) — vendored `shared/top-menu/`, not hand-rolled.
- Simulation banner directly under the shell: "SIMULATED, Mock mode: …" (or the real-mode equivalent).
- Ping red accent, standalone-ui.css design tokens. No app-specific brand colours.

### 2. Two columns (the appfire arrangement)

`work` is a flex row; both columns are bordered cards:

- **Agent column (left, ~380–470px, sticky):**
  - Header: agent avatar + "`<agent>` acting for `<user>` · `<company>`" + status tag (Ready / Running / Done).
  - Body (scrolls): first open = starter screen ("1 · `<agent>` at `<company>`" + one-line explainer); after a run = chat turns (You / AI, agent reply derived from the run — never invented, see customer-agent rule).
  - Foot: "What to type" prompt picker — see amendment 2 below.
  - Composer pinned at the bottom (input + Send). While running, show the dancing-Ping `PingSpinner` in the agent turn, not a text placeholder.
  - **Height (amendment 3): the column is TWICE the window-derived height it used to be** — `height: max(840px, calc(200vh - 392px))` at ≥900px, scrolling with the page, the transcript scrolling inside it, and the composer pinned to the window's bottom edge while the column is in view. The old cap (`max-height: max(420px, calc(100vh - 196px))`, sticky to the top) is retired. Below 900px the column sizes to its content as before.
  - **Superseded by owner decision D1 (2026-11-30, wave 2 A3 / `shared/agent-run/Beat.jsx`):** at ≥900px `.agentcol` is **sticky** — `position: sticky; top: var(--s-4); max-height: calc(100dvh - 2 * var(--s-4))` — and only the transcript scrolls, so the dock stays on screen; the amendment-3 height remains in `agent-run.css` only as the column's minimum height (capped on every real viewport by the new max-height). **The Now line moves into the dock** (`.agentcol__now.now`), and the dock gains the **beat slot**: `<AgentColumn beat={<Beat/>}>` docks the human approval card above the Now line and the composer, focus moves into it and back to the composer, and Send / Run are greyed with an explained reason while a card is open (one red button at a time). Below 900px the evidence column comes first (`order: -1`) and the dock sticks to the bottom of the screen. Starter prompts collapse to one row once the chat is talking. Never `overflow: hidden` on `.agentcol`.
- **Evidence column (right, flexible):**
  - Header: "2 · Evidence" + hop count ("8 hops" / "nothing run yet").
  - **Never blank (amendment 1): even before the first run the column shows its starter state** — a starter card (kicker "What you will see after the first run", the cast of six actor tiles — browser, PingOne, agent, gateway, authorize, MCP tool — using the shared `--lane-*` colours and `.ev-ini` initials) plus, under the view tabs, each embedded view's starter line ("The sequence diagram draws here: …" / "The movie reel fills here: …" / "The delegation chain draws here: …" / "The tokens of a run appear here raw and decoded: …"). The tabs stay clickable, so the visitor sees what is coming before anything has run. Reference: aeroguard-agent-governance-LAB `EvidenceColumn.jsx` (`evidence-starter`, `sequence-starter`, `reel-starter`, `tokens-starter`) and `.ev-starter*` CSS.
  - Verdict banner after the run: ALLOWED / REFUSED with the one-line reason.
  - View chips, small, one active at a time: **Sequence** (default), **Movie reel**, **Topology**, **Tokens**. A lab with nothing to show in a view drops that chip (`views` prop). Pressed chips use the soft accent tint, not solid red.
  - **Topology** is the shared `diagram-kit` (React Flow), drawn from the run's hops, or from the lab's diagram-studio document by name (rule 17). **Tokens** shows the tokens issued in order and what each exchange changed, through the shared `JsonPane`.
  - **ONE live `SequenceView`** — the real shared component — that fills in hop by hop as the run progresses. It is drawn from the start with all actor lanes in place (`castHops` prop, below), so nothing appears or shifts when hops land.
  - Below the view: `StepDetailPanel` (capped ~380px, scrolls internally) and the reel as a **one-row horizontal strip** (hidden while Movie reel is the active view). The strip is not height-capped (a 120px cap clipped the frames out of the card).

### 2b. Prompt picker (amendment 2)

"What to type" renders as a **dropdown** above the composer, not a wall of chips:

- A collapsed `<select>` (or equivalent disclosure control) labelled "Prompts · `<vertical>`"; opening it lists every prompt for the active vertical (grouped by walkthrough step where the lab has one).
- Picking an entry fills the composer and sends it the same way a chip click did (fill → visible flash → the same send path) — the chips' `typeAndSend` behaviour, re-pointed at the dropdown.
- In Presenter mode the dropdown narrows to the current walkthrough step's prompts, with the Next-step button beside it (the existing `promptsOfStep` behaviour, unchanged, just presented in the dropdown).
- The composer stays always-visible under the dropdown; the dropdown replaces the scrolling chip list so the agent column's foot stays one row tall.

### 2c. Evidence starter (amendment 1, detail)

- **The four view tabs (Sequence, Movie reel, Topology, Tokens) are all shown from the start**, and each has a starter line so no panel is ever empty:
  - Sequence: "The sequence diagram draws here: one lane per actor, one arrow per hop of the run."
  - Movie reel: "The movie reel fills here: one numbered frame per hop, click a frame for the actual call."
  - Topology: "The delegation chain draws here: sign-in to consent to exchange to gateway to tool."
  - Tokens: "The tokens of a run appear here raw and decoded: user, agent, delegated. Client secrets and passwords never reach this page."
- The starter card sits above the tabs and is removed the moment a run starts (the running indicator replaces it; the decision card replaces it on completion).
- Actor tiles use `ACTORS` from the shared `lanes.js` — six fixed ids (browser, pingone, agent, gateway, authorize, mcp), `.ev-ini` initials, `--lane-*` top border. Never hand-rolled tiles.

### 3. Behaviour rules

- **No jump**: the actor ladder is drawn before the first hop. Compute the cast from the whole run, not the revealed slice: `SequenceView` accepts `castHops` (default = `hops`, backwards compatible). No separate actor-chip strip above the diagram — the diagram's own lanes are the only actor display.
- **Live reveal**: hops are revealed on a timer; `useRevealedHops` (customer-agent-LAB `web/src/components/`) is the reference. In test mode (`import.meta.env.MODE === "test"`) and for `prefers-reduced-motion`, reveal instantly or jsdom tests stall at hop 1.
- **Detail follows selection**: clicking a hop, actor or reel frame opens the same `StepDetailPanel`; selection is shared across sequence, reel and detail.
- **Bottom stays tight**: reel = one-row horizontal strip, step detail = capped box.
- **Reply from evidence only**: the agent's chat reply is derived from the run's hops/verdict (customer-agent rule: nothing the engine did not produce).

## How to convert a lab (checklist)

1. **Gate**: vendor `shared/evidence/` (SequenceView, MovieReel, StepDetailPanel, Tag, evidence.css, lanes.js) and `shared/top-menu/` — byte-for-byte, with `.sha256` pins. If the lab's engine does not emit `demo-hop/1` yet, fix that first (see cohort B in `AGENT-TAB-ROLLOUT-PLAN.md`).
2. **Shell**: `shell-bar` + TopMenu + banner (copy from mock-e `App.jsx`).
3. **Columns**: copy the `agentcol` / `evcol` markup from mock-e `App.jsx` and the CSS from mock-e `app.css` (it is self-contained; lab css only adds tokens).
4. **Live reveal**: add `useRevealedHops.js` + `PingSpinner.jsx`/`ping-spinner.css` + `web/public/branding/ping-logo.png` from customer-agent-LAB (PR #56); wire `hops={live.shown}`.
5. **castHops**: pass the full run's hops as `castHops` so the lanes never move.
6. **Replace only the duplicates**: any actor-chip strip, hand-drawn diagram, stacked vertical reel, blank evidence column before the first run (starter card and starter lines instead), chip-wall prompt list (dropdown instead) or short agent column (twice-tall rule) goes. The lab's existing pages and panels stay (existing tabs after "Agent run"; lab panels in `EvidenceColumn` children).
7. **Verify**: lab unit tests pass; Playwright drive — start state (lanes drawn, evidence starter visible, prompt dropdown lists the vertical's prompts, agent column tall with composer pinned), live run (hops fill in, no layout jump, starter card gone), done state (verdict banner, one screen, no overflow); screenshot into this folder.

## Do-not-break contract

- Shared evidence components stay unmodified (pins must match); lab-specific behaviour goes in lab CSS/App, never in the vendored component.
- Existing routes/tests: a conversion may not break the lab's own tests; expect `sequence-empty` → never visible (castHops draws lanes), and test-mode instant reveal.
- "Agent run" is the default tab; every other tab, route and panel stays reachable. No `localhost` URLs (lab-proxy origins only), no hardcoded secrets. The lab's tests that assumed the old default tab are updated in the same PR, and one new test asserts every old tab still opens.
- The tall agent column's height rule is pinned by test (appfire `web/src/layout.test.js`): `height: max(840px, calc(200vh - 392px))` at ≥900px, transcript scrolls inside, composer sticky to the bottom, below 900px content-sized. A conversion copies the rule, not the numbers blindly — the test pins the numbers. **Under D1 (2026-11-30) treat that height as a minimum only, with the sticky, viewport-capped column above; the shared `agent-run.test.jsx` amendment-3 pin is left untouched and a later block in `agent-run.css` adds the D1 rule.**

## Provenance

- Owner directives this session: real components only; ONE sequence diagram, live; Ping standard shell; agent must "look like an agent"; no new tab; small view chips; setup sidebar collapsed with chevron; sequence full width, no jump; "just show sequence diagram" (no chip strip); appfire layout, Ping skin; tight bottom.
- Owner directives, second pass (2026-11-28): "the agent should be taller (twice as tall)"; "add dropdown to show prompts"; "show the movie reel, topology, tokens, sequence in the right column (even if just starter) so the page is not so blank".
- Mock E iterations: `a7b43f47` → `22f51a71` → `62c04008` (this branch).
- Amendments implemented first in aeroguard-agent-governance-LAB (PR #76 follow-up): `.ev-starter*` CSS, `evidence-starter`/`*-starter` test ids, tall `agentcol` (height rule in layout.css), prompt picker.
- Screenshots: `mock-v2-start.png` (start, lanes drawn), `mock-v2-run.png` (appfire layout, live), `mock-tight.png` (final, one screen).
