# Console diagram standard spec

**Status:** approved (owner approved the light and dark mocks, 2026-12-10: "I approve mocks"; numbered-line and step-strip clarification: "Update the diagram standard every line needs numbers for steps. and I do not see the boxes (steps) below the diagram that we added to the standard (is it it there?)", 2026-12-10)  **Owner:** curtismu7

Owner's words, 2026-12-10: "use this diagram as the basis for a new diagram standard"; "I like the 5 boxes below image showing result but must be much shorter way less screen space. Also add text to the lines and make sure there is spacing for them. Make them short description of what is happening. The 5 boxes should show API calls as well"; "Mock A. but make it collapsable with toggle (remember simplicity in console ui)"; "Make boxes with white background and colored borders"; "this is the new standard for all console Diagrams".

Visual reference: `docs/console-diagram-standard/mock.html` (open in a browser; it shows the light and dark diagram together, each with its own steps toggle, shown on). Screenshots of the target, with the toggle on: `docs/console-diagram-standard/light.png` and `dark.png`. The data in the mock is hitl-mfa-lab's five-step refund run.

## Goal
Every Console diagram (the `Request flow` panel that `ConsoleViews` draws with the shared `TopologyView`) reads as a short story without any extra clicks: white actor boxes with coloured borders, and on every line a short label that says what happens. The step-by-step results with their API calls sit in a single compact row that is hidden by default and shown with one toggle, so the Console stays simple.

## The standard
1. **Actor boxes:** white fill (`#fff`) in light **and** dark theme, a 2.5 px border in the actor's lane colour (the existing lane colours: agent amber, authorize/gateway green, human blue, etc.), dark text (`#14202c`), the actor's short code or role under the name in the mono font, 9 px corner radius, a faint shadow. The dark theme keeps the dark canvas; only the boxes are white.
2. **A numbered step label on every line (owner clarification, 2026-12-10):** each revealed non-skip step carries its own visible pill: the step number in a circle in the line's colour, then a **short description of what happens** in plain English (at most about 28 characters, e.g. "refund $300", "over $250: needs a person", "hold, ask a person", "approved", "retry with the receipt"). Not the protocol name, not the API path.
   - **Every reported step number is visible on its own line label.** If two steps use the same pair of actors, draw separate parallel lines and separate numbered labels: never collapse them into one line or a combined label such as `steps 2, 4`. A self-loop also carries its own number and label.
   - Each pill has a coloured 1.2 px border in the line's colour and the canvas-label background (`--surface` light, `--surface-2` dark).
   - **Spacing:** at least 12 px clear between any pill and any actor box, and between two pills. Routes and actor positions leave room for the pill; a pill never sits on a box or on another pill (the existing `EdgeLabels` collision handling, plus wider actor gaps where needed). A self-loop (an actor checking itself, e.g. "Ask the policy") draws as a loop above the box with its pill above the loop.
   - Routes not yet revealed stay grey without a number or result: the diagram never invents a step or outcome. Once a step is reported, its own line gets its actual number and caption.
3. **Required step boxes below the diagram ("Show steps and API calls"):** a toggle switch at the right of the diagram's header row, labelled **Show steps and API calls**. **Off by default** on load, after Start over and after a mode change; the visitor's choice is remembered per lab in `localStorage` like the diagram height. These are the numbered result boxes from the approved mock, not the existing Activity list or an optional replacement for it.
   - When on, the numbered result boxes appear **directly below the diagram canvas and its controls**, one per **revealed** step (never a step the run did not report). The same step numbers appear on both the line pills and these boxes.
   - When off, the numbered line pills remain visible; only the result/API-call strip is hidden. On first load the visitor can see the toggle and knows where the result boxes will appear.
   - A chip: a left border in the step's colour; row 1 = the numbered circle, the step's plain-English title, and its status as a word plus a shape (`✓ done`, `◷ held`, `✕ refused`, `… working`); row 2 = the step's API call in the mono font, from the hop's own request line (method and path, JSON-RPC method and tool, or function call), cut with an ellipsis, the full text in the chip's tooltip and accessible name.
   - Chip height at most 56 px. Desktop: the chips share one row (minimum 180 px each); more chips than fit scroll sideways inside the row, never wrap to a second row. Phone (< 600 px): one chip per line.
   - Clicking a chip selects that step everywhere, exactly like clicking its line label.
   - No API call is invented: a hop with no request line shows its title only.
4. **Text size:** nothing under 13 px at zoom 1 (Console criterion 10). Diagram text may scale with the canvas zoom as today.
   **4a. Box size (owner, 2026-12-10: "diagram way to large", with a reference of about 155×65 px boxes):** an actor box is drawn at its own size, about 190×70 CSS px with a 14 px name, and never larger. Every fit is at most 1:1. A taller canvas (dragged, or filling the screen) adds space around the graph; it never enlarges boxes, lines or labels. A narrow or short canvas may still draw them smaller.
5. **Unchanged:** the default (not yet run) diagram, the 240 px desktop / 200 px phone default canvas height and its resize handle, the first-viewport rule (prompt and Send visible at 1600×1000, about 800 high and 375×812), lane colours, Details/Evidence views, Mock and Real behaviour. With the strip off, the Console's height is what it is today; with it on, the diagram panel grows by the strip only.

## Acceptance criteria (each one a runnable check)
1. Kit unit test: with a supplied graph and revealed hops, every actor node renders with a white fill and a border in its lane colour, in light and dark theme.
2. Kit unit test: every revealed non-skip hop gets its own visible line and label whose text is the hop's short caption (`hop.caption`, else the kit's existing short caption), with its own number; unrevealed hops get no number or label. A repeated route tests that two reported steps produce two separate lines and labels, not a combined route label.
3. Kit unit test: the toggle is present, labelled "Show steps and API calls", unchecked on first render, after Start over and after a Mock/Real switch; checking it shows the required result boxes **below the canvas**, one per revealed non-skip hop with the same step number, title, status word and request line; unchecking hides only the strip and keeps the numbered line pills; the state survives a remount through `localStorage`. A skipped hop gets neither a numbered line pill nor a result box.
4. Kit unit test: a revealed non-skip hop without a request line renders a chip with no API row (no placeholder text).
5. Browser geometry (1600×1000, 1440×900, 375×812; light and dark; after a full run): no pill rectangle intersects an actor box or another pill (≥ 12 px gap); every pill and box is inside the canvas; minimum computed font size in the diagram panel ≥ 13 px; with the toggle on, the numbered result boxes are directly below the canvas, are visibly present, share numbers with their line pills, and the chip row height ≤ 56 px at desktop widths. Include a repeated-actor route and assert every reported line number, not just the number of unique actor pairs.
6. First-viewport check from `2026-12-08-console-then-details.md` still passes with the toggle off.
7. A Real-mode run with every upstream stubbed shows the same labels and chips, with token values redacted in the API row.

## Unhappy paths
- No run yet: the default diagram, no pills, the toggle shown but the strip empty with "Steps appear here when the run reports them."
- A refused step: its pill and chip carry the refused status word and shape; red only for the deny.
- A held step: `◷ held` until the approval resolves; the strip updates in place.
- A very long caption supplied by a lab: cut at about 28 characters with an ellipsis, full text in the tooltip; the lab is asked (section 2 of the handoff) to supply a shorter caption.
- Many steps (> 8): the chip row scrolls sideways; the diagram does not grow taller.
- A run that repeats the same pair of actors: separate parallel lines and separate numbered pills preserve every step; the strip also lists each step. No combined `steps 2, 4` shortcut is acceptable even if it is the older behavior.

## Current gap

As confirmed on 2026-12-10, the current shared Console renders neither the **Show steps and API calls** toggle nor the numbered result boxes below the canvas. Those boxes exist in the approved visual mock, not in the shipped shared component. The previous repeated-route aggregate (`steps 2, 4`) also must not substitute for one visible number per reported step line. A diagram-standard implementation is not complete while either gap remains.

## Out of scope
The Details view (Sequence, Movie reel, Topology, Tokens, Flow), the Flow view's own step cards, actor layout algorithms beyond what spacing needs, new colours, lab chapter content other than short captions, live Real runs.

## Protected / must not break
First-viewport standard, default diagram, resize handle, lane colours, `poppyFlow` behaviour, supplied-graph labels, Real-mode safeguards, kit pins.

## Verification plan
Kit tests and the browser geometry above on the kit PR; per lab, the lab's own tests, the first-viewport check and a light/dark, desktop/phone screenshot read by the builder; the owner's live look closes each lab.
