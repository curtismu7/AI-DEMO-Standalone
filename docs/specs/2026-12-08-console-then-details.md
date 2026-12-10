# The lab UI standard: Console first, Show details = Agent + Evidence

**Owner:** curtismu7. **Owner's words, 2026-12-08:** "we have 2 UI's. Console and Agent + Evidence. All demos first thing user sees is console ui. Then if they hit "Show details" it shows Agent + Evidence. That is the standard."

This replaces every earlier layout statement, including "Agent + Evidence only" (a misreading, #1181), Agent + Decision (#1172) and the consumer view.

## The two UIs

| UI | When | What |
|---|---|---|
| **Console** | the first thing every user sees | Request-flow diagram on top; below it Preset prompts, Chat (Send, Step), Agent activity, Active tokens |
| **Agent + Evidence** | **Show details** | `AgentColumn` left, `EvidenceColumn` right with all five views (Sequence, Movie reel, Topology, Tokens, Flow) and the Decision |

One agent, conversation and run across both: switching never re-runs or loses it.

## Console

- Look and behaviour reference: `docs/console-view-mock/index.html` (open in a browser; `?run=bob`). It is based on the AI Gateway demo the owner chose, as built in Poppy and A2A.
- Title, then the one-line explanation **directly under it, above the four numbered steps**, then the steps, then a collapsed "Understand the APIs" with `.example` hosts (owner, 2026-12-09).
- A preset fills the visible, focused prompt box with its exact text, waits the standard 600 ms fill interval, then uses the existing composer Send once (owner, 2026-12-08: "We want filled in prompt field and auto submit"; corrected 2026-12-09: "it is not filling in the prompt like a user would type it, and then autosubmitting"). Used presets are highlighted. Typing your own prompt still needs Send; editing a filled preset cancels its automatic Send.
- **Default diagram before the first run** (owner, 2026-12-08: "We have to have a default Diagram so we do not show large blank space on demos"). On load, after Start over and after a mode change, the diagram area draws the lab's own actors and the path between them, never an empty box or a line of text alone. It is visibly "not run yet": no verdicts, tokens, hop numbers or lit edges, and the run's reported steps replace or light it. Chat and presets stay on screen without scrolling at 1600×1000. The same applies to any large diagram area in a demo.
- **Diagram size and layout** (owner, 2026-12-09: "this is the new standard"):
  - **Bigger actor boxes using the full width** of the diagram panel; no small, centred diagram in empty margins.
  - **The diagram section as short as possible**: its height follows the diagram it draws, with nothing clipped at its edge. It stays resizable.
  - **The prompt box and Send are fully visible without scrolling**, on first load and after Reset (check 1600×1000, a laptop height of about 800, and 375 px). Compact the mode banners if they push the chat down.
  - The diagram is on screen from load and lights up step by step during a run, not only after it finishes.
  - **Boxes, line labels and the steps toggle** (owner, 2026-12-10: "this is the new standard for all console Diagrams"): white actor boxes with lane-coloured borders, a short what-happens label on every line with room around it, and a "Show steps and API calls" toggle (off by default) for one compact row of step chips with their API calls. Contract: `docs/specs/2026-12-10-console-diagram-standard.md`.
  - **Presenter guidance** (owner, 2026-12-10, "all 3"): each preset shows a title (`C1 · feature`) and a Shows line above its prompt; a Talk track toggle in the header shows the say-lines for the preset picked; the run's result card (outcome word, feature, reason) appears on the Console under the diagram header. Contract: `docs/specs/2026-12-10-console-presenter-guidance.md`.
- Only hops, tokens and refusals the run reported. Tokens a lab does not have are stated, never faked.
- Active tokens use the shared token viewer (`TokensView` / `RawToken` from `shared/agent-run`), the same one Details uses (owner, 2026-12-08: "use standard standalone Token viewer"). A lab never ships its own token viewer.
- Activity rows have separate Request and Response disclosures and a pop-out. Columns and diagram resize; activity and tokens collapse; stacked at narrow widths. Start over in the header.
- The agent dock never sets `overflow` or a fixed `max-height` on `.agentcol__dock`: that hides the "Jump to latest" pill (fixed in #1143). Tall content scrolls inside the beat or panel.
- Colours: `2026-12-07-console-first-standard.md` section 2a. Light and dark.
- Real mode is mandatory and stub-tested.

Owner check, 2026-12-08: the title and one-line explanation, the four steps, the API guide, separate Request and Response, and collapsible, resizable activity and token panels are all required; a Console that lacks one is not done. A Console without a default diagram is not done either. Nor is one whose prompt box and Send need scrolling on first load or after Reset.

### First-viewport standard

- At **1600×1000** and **375×812**, light and dark, before a run and after Reset, the entire Chat prompt and Send button must be visible without an initial page scroll. Chat precedes secondary preset/evidence panels when panels stack on a phone. Do not remove the required title, summary, all four visible step explanations or the collapsed API guide to achieve this.
- The shared diagram defaults to a **240 px desktop / 200 px phone** canvas, preserving a visitor's height choice and the 160–720 px resize range. Consumer diagram minima that would defeat that default are forbidden. At every width the title, one-line summary, four visible guide cards and collapsed API guide stay in that order, in one compact left-aligned column. At 1550 px and wider the four guide cards share one row; smaller desktops keep all four in two rows. Every guide remains visible, and every grid child has an explicit named area: the title must not auto-place into a later diagram row. All four phone explanations remain visible and in their native reading/focus order, without disclosure clicks: below 600 px they stack in one column, each title run into its text, and a lab keeps each explanation to about 45 characters (two lines) so Send stays on the first screen (owner, 2026-12-10).
- No Console style declares text smaller than 13 px (`0.8125rem`), at any width (criterion 10; owner, 2026-12-10). Diagram text scales with the canvas zoom, so a graph fitted to a phone can draw smaller (about 11 px at the 0.85 floor).
- On the Details page the chat comes before the evidence at every width, phones included (owner, 2026-12-10).
- Use available width for readable actors rather than shrinking a graph into illegibility. A generic six-actor desktop layout uses **one row at 240 px centers**; compact non-desktop layouts use two **170 px-centered columns / 60 px row centers**. Compact actor cards retain 150 px maximum width. On a phone the cards are 128 px wide so two columns never overlap, five or six actors use three 100 px columns, and the legend and Reset positions sit just under the canvas, never over an actor (owner, 2026-12-10). Labs supply concise actor descriptions, not copies joined into a single unbroken string. Poppy retains its separately reviewed opt-in geometry.
- Empty Chat reserves the composer rather than a tall blank transcript. Evidence defaults remain **420 px desktop / 600 px stacked**, with independent 200–900 px resizing and collapse. Larger saved evidence grows the working area instead of clipping Chat; long embedded approvals grow stacked Chat, while normal desktop transcripts scroll locally.
- Prove this with real Chromium geometry and inspected screenshots at both widths and both themes, not CSS assertions alone. Measure actor bounds and font sizes, prompt/Send containment, horizontal overflow and phone ordering; then exercise complete and refused runs, Console → Details on the same agent/draft/run, the lab's complete editable Step-through/token workbench, and Mock/stubbed-Real behavior.


Unchanged: `docs/UI-STANDARD-START-HERE.md` and criteria 24 to 28. `scripts/check-agent-standard.mjs` adds static `29.console` evidence for a rendered, vendored kit ConsoleViews and rejects a rendered ConsumerViews; without the agent kit it is N/A. It cannot see first-screen rules or what renders first: browser landing-order, first-viewport and full Console acceptance remain mandatory. Its findings use the existing enforced-list / `--enforce` behavior and are advisory otherwise (see `2026-12-10-check-console-first.md` for the CI effect).

## Kit

`ConsoleViews` is published on `main`: #1195 (merge `c50a3e4`), with the later #1199 passport-layout fix (merge `7ef5533`). #1162 was closed without merging and is not a source to vendor. Re-vendor from a current merged commit through `shared/agent-run/README.md`; a lab does not hand-build a second one. `check-agent-standard` recognises a vendored `ConsoleViews` / `ConsumerViews` that renders the kit layout for `24.layout`; it does not validate all Console behavior. Known static limitations remain: `25.startover` does not inspect `layoutProps.onStartOver`, and `28.bar` does not yet distinguish a normal `ConsoleViews` from its `externalHeader` integration. Supply both `layoutProps.onStartOver` and `shellBar.onReset` as the integration requires: the former controls the Details agent's Start over, the latter the Console header Reset. Each lab must exercise Console, Details, and its Mock and stubbed-Real workflows and disclose UI-detector WARN/DRIFT rather than treating them as final-UI approval.

### Lab-owned shell and extra routes

- Ordinary labs use the shared `ShellBar`. A lab whose persistent application shell already owns it passes `externalHeader` and a stable `onViewChange(view, kitExtra)`. The callback supplies only kit destination controls; App composes its current lab extras before `kitExtra` in its external `ShellBar`. Never feed `kitExtra` back into ConsoleViews' `shellBar.extra`, which would recursively retain stale destinations. The kit does not render a second `ShellBar`. Supply existing navigational return links through the shared `TopMenu.returnTo`; it provides both desktop `return-link` and phone `sheet-return-link`. As with the built-in shell, App shows its outer `demoStory` control only in Details, never Console, and retains ownership of controlled Story/mode props.
- ConsoleViews owns placement only for its own two destinations. If a lab's same mounted agent also appears on extra workflow routes, keep that route host mounted in `App`, report the host using a layout-effect placement callback, and move it without changing its React owner. Only workflow-only routes may hide the host, with both `display:none` and `aria-hidden="true"` so it is visually and keyboard inaccessible. Console and Details never hide the agent. Do not create a second chat, layout or run.
- A typed message requires Send. A preset holds its exact controlled fill for 600 ms and then intentionally invokes the same composer Send once. Editing cancels that automatic Send; Reset, unmount, Show details and busy updates cancel pending work without later refilling or submitting. Failed requests retain their failed draft; Retry restores it for editing and never sends implicitly. Start over uses the existing reset controller without erasing workflow-only pages or reconstructing an otherwise preserved agent.
- Top Menu Reset must also clear an unsent composer draft before the first turn and dispatch the same Start-over bridge from the phone sheet as from the desktop button. Approval-hold denial rules still apply; the lab owns a controlled composer value and clears it in its Start-over callback.
- Evidence records the action's actual source and result: **Local lab**, **Recorded**, **Failed**, **Refused**, a **simulated** gateway, or **Real** as applicable. The global Mock/Real choice alone never proves provenance, a token, an MCP action or a policy verdict. No invented tokens, outcomes or calls.

External-shell details and acceptance checks: `docs/specs/2026-12-08-console-external-shell-adoption.md`.
