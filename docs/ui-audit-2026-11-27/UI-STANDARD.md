# The agent-run UI standard (Mock E v2)

**Status: adopted as the fleet standard, 2026-11-28. Owner approved the Mock E v2 design in this session.**
Reference implementation: `mock-e/web/` in this branch (`audit/ui-consistency-2026-11-27`, PR #695), live at `http://localhost:5199/` while the mock dev server runs.
Fleet reference (real engine): appfire-agent-governance-LAB — same layout, and cohort A labs are being converted per `AGENT-TAB-ROLLOUT-PLAN.md`.

## What this is

One standard page layout and behaviour for every standalone `-LAB` demo where an agent runs use cases. Replaces the old "separate Agent run tab" idea (reverted on customer-agent-LAB, commit `2912d98`) — the evidence lives on the same page as the chat, no second tab, no second page.

The design = **appfire-agent-governance's layout** (agent column + evidence column) wearing the **Ping standalone UI standard** (navy shell-bar, Ping red, shared TopMenu), with **one live sequence diagram** that fills in hop by hop during the run.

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
  - Foot: "What to type" prompt chips (`wtt__chip`), always visible.
  - Composer pinned at the bottom (input + Send). While running, show the dancing-Ping `PingSpinner` in the agent turn, not a text placeholder.
- **Evidence column (right, flexible):**
  - Header: "2 · Evidence" + hop count ("8 hops" / "nothing run yet").
  - Verdict banner after the run: ALLOWED / REFUSED with the one-line reason.
  - View tabs, small: **Sequence** and **Movie reel** (Topology / Tokens optional per lab). Chips, not big buttons.
  - **ONE live `SequenceView`** — the real shared component — that fills in hop by hop as the run progresses. It is drawn from the start with all actor lanes in place (`castHops` prop, below), so nothing appears or shifts when hops land.
  - Below the diagram: `StepDetailPanel` (capped ~380px, scrolls internally) and the reel as a **one-row horizontal strip**.

### 3. Behaviour rules

- **No jump**: the actor ladder is drawn before the first hop. Compute the cast from the whole run, not the revealed slice: `SequenceView` accepts `castHops` (default = `hops`, backwards compatible). No separate actor-chip strip above the diagram — the diagram's own lanes are the only actor display.
- **Live reveal**: hops are revealed on a timer; `useRevealedHops` (customer-agent-LAB `web/src/components/`) is the reference. In test mode (`import.meta.env.MODE === "test"`) and for `prefers-reduced-motion`, reveal instantly or jsdom tests stall at hop 1.
- **Detail follows selection**: clicking a hop, actor or reel frame opens the same `StepDetailPanel`; selection is shared across sequence, reel and detail.
- **Bottom stays tight**: reel = horizontal strip (~120px), step detail = capped box. The whole run fits one screen at 1600×950.
- **Reply from evidence only**: the agent's chat reply is derived from the run's hops/verdict (customer-agent rule: nothing the engine did not produce).

## How to convert a lab (checklist)

1. **Gate**: vendor `shared/evidence/` (SequenceView, MovieReel, StepDetailPanel, Tag, evidence.css, lanes.js) and `shared/top-menu/` — byte-for-byte, with `.sha256` pins. If the lab's engine does not emit `demo-hop/1` yet, fix that first (see cohort B in `AGENT-TAB-ROLLOUT-PLAN.md`).
2. **Shell**: `shell-bar` + TopMenu + banner (copy from mock-e `App.jsx`).
3. **Columns**: copy the `agentcol` / `evcol` markup from mock-e `App.jsx` and the CSS from mock-e `app.css` (it is self-contained; lab css only adds tokens).
4. **Live reveal**: add `useRevealedHops.js` + `PingSpinner.jsx`/`ping-spinner.css` + `web/public/branding/ping-logo.png` from customer-agent-LAB (PR #56); wire `hops={live.shown}`.
5. **castHops**: pass the full run's hops as `castHops` so the lanes never move.
6. **Kill the old bits**: any separate evidence page/tab, any actor-chip strip, any hand-drawn diagram, any stacked vertical reel.
7. **Verify**: lab unit tests pass; Playwright drive — start state (lanes drawn, nothing run), live run (hops fill in, no layout jump), done state (verdict banner, one screen, no overflow); screenshot into this folder.

## Do-not-break contract

- Shared evidence components stay unmodified (pins must match); lab-specific behaviour goes in lab CSS/App, never in the vendored component.
- Existing routes/tests: a conversion may not break the lab's own tests; expect `sequence-empty` → never visible (castHops draws lanes), and test-mode instant reveal.
- No new tabs, no `localhost` URLs (lab-proxy origins only), no hardcoded secrets.

## Provenance

- Owner directives this session: real components only; ONE sequence diagram, live; Ping standard shell; agent must "look like an agent"; no new tab; small view chips; setup sidebar collapsed with chevron; sequence full width, no jump; "just show sequence diagram" (no chip strip); appfire layout, Ping skin; tight bottom.
- Mock E iterations: `a7b43f47` → `22f51a71` → `62c04008` (this branch).
- Screenshots: `mock-v2-start.png` (start, lanes drawn), `mock-v2-run.png` (appfire layout, live), `mock-tight.png` (final, one screen).
