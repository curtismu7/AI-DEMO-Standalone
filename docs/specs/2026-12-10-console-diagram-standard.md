# Console diagram standard spec

**Status:** approved (owner approved the light and dark mocks, 2026-12-10: "I approve mocks")  **Owner:** curtismu7

Owner's words, 2026-12-10: "use this diagram as the basis for a new diagram standard"; "I like the 5 boxes below image showing result but must be much shorter way less screen space. Also add text to the lines and make sure there is spacing for them. Make them short description of what is happening. The 5 boxes should show API calls as well"; "Mock A. but make it collapsable with toggle (remember simplicity in console ui)"; "Make boxes with white background and colored borders"; "this is the new standard for all console Diagrams".

Visual reference: `docs/console-diagram-standard/mock.html` (open in a browser; it shows the light and dark diagram together, each with its own steps toggle, shown on). Screenshots of the target, with the toggle on: `docs/console-diagram-standard/light.png` and `dark.png`. The data in the mock is hitl-mfa-lab's five-step refund run.

## Goal
Every Console diagram (the `Request flow` panel that `ConsoleViews` draws with the shared `TopologyView`) reads as a short story without any extra clicks: white actor boxes with coloured borders, and on every line a short label that says what happens. The step-by-step results with their API calls sit in a single compact row that is hidden by default and shown with one toggle, so the Console stays simple.

## The standard
1. **Actor boxes:** white fill (`#fff`) in light **and** dark theme, a 2.5 px border in the actor's lane colour (the existing lane colours: agent amber, authorize/gateway green, human blue, etc.), dark text (`#14202c`), the actor's short code or role under the name in the mono font, 9 px corner radius, a faint shadow. The dark theme keeps the dark canvas; only the boxes are white.
2. **Labels on every line:** each revealed line carries a pill: the step number in a circle in the line's colour, then a **short description of what happens** in plain English (at most about 28 characters, e.g. "refund $300", "over $250: needs a person", "hold, ask a person", "approved", "retry with the receipt"). Not the protocol name, not the API path.
   - Each pill has a coloured 1.2 px border in the line's colour and the canvas-label background (`--surface` light, `--surface-2` dark).
   - **Spacing:** at least 12 px clear between any pill and any actor box, and between two pills. Routes and actor positions leave room for the pill; a pill never sits on a box or on another pill (the existing `EdgeLabels` collision handling, plus wider actor gaps where needed). A self-loop (an actor checking itself, e.g. "Ask the policy") draws as a loop above the box with its pill above the loop.
   - Lines not yet revealed stay grey without a pill, as today.
3. **Step strip ("Show steps and API calls"):** a toggle switch at the right of the diagram's header row, labelled **Show steps and API calls**. **Off by default** on load, after Start over and after a mode change; the visitor's choice is remembered per lab in `localStorage` like the diagram height.
   - When on, one row of chips appears directly under the canvas, one chip per **revealed** step (never a step the run did not report).
   - A chip: a left border in the step's colour; row 1 = the numbered circle, the step's plain-English title, and its status as a word plus a shape (`✓ done`, `◷ held`, `✕ refused`, `… working`); row 2 = the step's API call in the mono font, from the hop's own request line (method and path, JSON-RPC method and tool, or function call), cut with an ellipsis, the full text in the chip's tooltip and accessible name.
   - Chip height at most 56 px. Desktop: the chips share one row (minimum 180 px each); more chips than fit scroll sideways inside the row, never wrap to a second row. Phone (< 600 px): one chip per line.
   - Clicking a chip selects that step everywhere, exactly like clicking its line label.
   - No API call is invented: a hop with no request line shows its title only.
4. **Text size:** nothing under 13 px at zoom 1 (Console criterion 10). Diagram text may scale with the canvas zoom as today.
   **4a. Box size (owner, 2026-12-10: "diagram way to large", with a reference of about 155×65 px boxes):** an actor box is drawn at its own size, about 190×70 CSS px with a 14 px name, and never larger. Every fit is at most 1:1. A taller canvas (dragged, or filling the screen) adds space around the graph; it never enlarges boxes, lines or labels. A narrow or short canvas may still draw them smaller.
5. **Unchanged:** the default (not yet run) diagram, the 240 px desktop / 200 px phone default canvas height and its resize handle, the first-viewport rule (prompt and Send visible at 1600×1000, about 800 high and 375×812), lane colours, Details/Evidence views, Mock and Real behaviour. With the strip off, the Console's height is what it is today; with it on, the diagram panel grows by the strip only.

## Acceptance criteria (each one a runnable check)
1. Kit unit test: with a supplied graph and revealed hops, every actor node renders with a white fill and a border in its lane colour, in light and dark theme.
2. Kit unit test: every revealed non-skip hop gets a label whose text is the hop's short caption (`hop.caption`, else the kit's existing short caption), with its number; unrevealed hops get none.
3. Kit unit test: the toggle is present, labelled "Show steps and API calls", unchecked on first render, after Start over and after a Mock/Real switch; checking it shows one chip per revealed hop with the hop's title, status word and request line; unchecking hides the strip; the state survives a remount through `localStorage`.
4. Kit unit test: a hop without a request line renders a chip with no API row (no placeholder text).
5. Browser geometry (1600×1000, 1440×900, 375×812; light and dark; after a full run): no pill rectangle intersects an actor box or another pill (≥ 12 px gap); every pill and box is inside the canvas; minimum computed font size in the diagram panel ≥ 13 px; with the toggle on, the chip row height ≤ 56 px at desktop widths.
6. First-viewport check from `2026-12-08-console-then-details.md` still passes with the toggle off.
7. A Real-mode run with every upstream stubbed shows the same labels and chips, with token values redacted in the API row.

## Unhappy paths
- No run yet: the default diagram, no pills, the toggle shown but the strip empty with "Steps appear here when the run reports them."
- A refused step: its pill and chip carry the refused status word and shape; red only for the deny.
- A held step: `◷ held` until the approval resolves; the strip updates in place.
- A very long caption supplied by a lab: cut at about 28 characters with an ellipsis, full text in the tooltip; the lab is asked (section 2 of the handoff) to supply a shorter caption.
- Many steps (> 8): the chip row scrolls sideways; the diagram does not grow taller.
- A run that repeats the same pair of actors: the existing repeated-route rule stays ("· steps 2, 4"); the strip still lists each step.

## Out of scope
The Details view (Sequence, Movie reel, Topology, Tokens, Flow), the Flow view's own step cards, actor layout algorithms beyond what spacing needs, new colours, lab chapter content other than short captions, live Real runs.

## Protected / must not break
First-viewport standard, default diagram, resize handle, lane colours, `poppyFlow` behaviour, supplied-graph labels, Real-mode safeguards, kit pins.

## Verification plan
Kit tests and the browser geometry above on the kit PR; per lab, the lab's own tests, the first-viewport check and a light/dark, desktop/phone screenshot read by the builder; the owner's live look closes each lab.
