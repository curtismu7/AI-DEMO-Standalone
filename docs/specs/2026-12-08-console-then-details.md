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
- Title, then the **bold explanation directly under it, above the four numbered steps**, then the steps, then a collapsed "Understand the APIs" (owner, 2026-12-09). Each `intro.apis[].example` request appears directly beneath its own item's description; items without a supplied request invent none, and examples must not introduce hosts the lab does not use.
- A preset fills the prompt box and sends it at once (owner, 2026-12-08: "We want filled in prompt field and auto submit"); the visitor sees the text land in the box before it runs. Used presets are highlighted. Typing your own prompt still needs Send.
- **Compact diagram (owner, 2026-12-09):** its outer canvas starts at **120px** and resizes by keyboard or pointer through **120–720px**. The one-row legend and Reset positions sit inside it; the remaining painted area fits the actors and routes from the run or supplied topology. **Default diagram before the first run** (owner, 2026-12-08: "We have to have a default Diagram so we do not show large blank space on demos"). On load, after Start over and after a mode change, the diagram area draws the lab's own actors and the path between them, never an empty box or a line of text alone. It is visibly "not run yet": no verdicts, tokens, hop numbers or lit edges, and the run's reported steps replace or light it. Chat and presets stay on screen without scrolling at 1600×1000. The same applies to any large diagram area in a demo.
- **Diagram size and layout** (owner, 2026-12-09: "this is the new standard"):
  - **Bigger actor boxes using the full width** of the diagram panel; no small, centred diagram in empty margins.
  - **The diagram section as short as possible**: its height follows the diagram it draws, with nothing clipped at its edge. It stays resizable.
  - **The prompt box and Send are fully visible without scrolling**, on first load and after Reset (check 1600×1000, a laptop height of about 800, and 375 px). Compact the mode banners if they push the chat down.
  - The diagram is on screen from load and lights up step by step during a run, not only after it finishes.
- Only hops, tokens and refusals the run reported. Tokens a lab does not have are stated, never faked.
- Active tokens use the shared token viewer (`TokensView` / `RawToken` from `shared/agent-run`), the same one Details uses (owner, 2026-12-08: "use standard standalone Token viewer"). A lab never ships its own token viewer.
- Activity rows have separate Request and Response disclosures and a pop-out. Columns and diagram resize; activity and tokens collapse; stacked at narrow widths. Start over in the header.
- The agent dock never sets `overflow` or a fixed `max-height` on `.agentcol__dock`: that hides the "Jump to latest" pill (fixed in #1143). Tall content scrolls inside the beat or panel.
- Colours: `2026-12-07-console-first-standard.md` section 2a. Light and dark.
- Real mode is mandatory and stub-tested.

Owner check, 2026-12-08: the title and one-line explanation, the four steps, the API guide, separate Request and Response, and collapsible, resizable activity and token panels are all required; a Console that lacks one is not done. A Console without a default diagram is not done either. Nor is one whose prompt box and Send need scrolling on first load or after Reset.

## Agent + Evidence

Unchanged: `docs/UI-STANDARD-START-HERE.md` and criteria 24 to 28.

## Kit

`ConsoleViews` is published on `main`: #1195 (merge `c50a3e4`), with the later #1199 passport-layout fix (merge `7ef5533`). #1162 was closed without merging and is not a source to vendor. Re-vendor from a current merged commit through `shared/agent-run/README.md`; a lab does not hand-build a second one. `check-agent-standard` recognises a vendored `ConsoleViews` / `ConsumerViews` that renders the kit layout for `24.layout`; it does not validate all Console behavior. Known static limitations remain: `25.startover` does not inspect `layoutProps.onStartOver`, and `28.bar` does not yet distinguish a normal `ConsoleViews` from its `externalHeader` integration. Supply both `layoutProps.onStartOver` and `shellBar.onReset` as the integration requires: the former controls the Details agent's Start over, the latter the Console header Reset. Each lab must exercise Console, Details, and its Mock and stubbed-Real workflows and disclose UI-detector WARN/DRIFT rather than treating them as final-UI approval.

### Lab-owned shell and extra routes

- Ordinary labs use the shared `ShellBar`. A lab whose persistent application shell already owns it passes `externalHeader` and a stable `onViewChange(view, kitExtra)`. The callback supplies only kit destination controls; App composes its current lab extras before `kitExtra` in its external `ShellBar`. Never feed `kitExtra` back into ConsoleViews' `shellBar.extra`, which would recursively retain stale destinations. The kit does not render a second `ShellBar`. Supply existing navigational return links through the shared `TopMenu.returnTo`; it provides both desktop `return-link` and phone `sheet-return-link`. As with the built-in shell, App shows its outer `demoStory` control only in Details, never Console, and retains ownership of controlled Story/mode props.
- ConsoleViews owns placement only for its own two destinations. If a lab's same mounted agent also appears on extra workflow routes, keep that route host mounted in `App`, report the host using a layout-effect placement callback, and move it without changing its React owner. Only workflow-only routes may hide the host, with both `display:none` and `aria-hidden="true"` so it is visually and keyboard inaccessible. Console and Details never hide the agent. Do not create a second chat, layout or run.
- A typed message requires Send. A preset first publishes its controlled fill and then intentionally dispatches once. Failed requests retain their failed draft; Retry restores it for editing and never sends implicitly. Start over uses the existing reset controller without erasing workflow-only pages or reconstructing an otherwise preserved agent.
- Top Menu Reset must also clear an unsent composer draft before the first turn and dispatch the same Start-over bridge from the phone sheet as from the desktop button. Approval-hold denial rules still apply; the lab owns a controlled composer value and clears it in its Start-over callback.
- Evidence records the action's actual source and result: **Local lab**, **Recorded**, **Failed**, **Refused**, a **simulated** gateway, or **Real** as applicable. The global Mock/Real choice alone never proves provenance, a token, an MCP action or a policy verdict. No invented tokens, outcomes or calls.

External-shell details and acceptance checks: `docs/specs/2026-12-08-console-external-shell-adoption.md`.
