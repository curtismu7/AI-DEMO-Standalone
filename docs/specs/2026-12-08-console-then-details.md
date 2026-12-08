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
- Title, one-line explanation, four numbered steps, collapsed "Understand the APIs" with `.example` hosts.
- A preset fills the prompt box and sends it at once (owner, 2026-12-08: "We want filled in prompt field and auto submit"); the visitor sees the text land in the box before it runs. Used presets are highlighted. Typing your own prompt still needs Send.
- **Default diagram before the first run** (owner, 2026-12-08: "We have to have a default Diagram so we do not show large blank space on demos"). On load, after Start over and after a mode change, the diagram area draws the lab's own actors and the path between them, never an empty box or a line of text alone. It is visibly "not run yet": no verdicts, tokens, hop numbers or lit edges, and the run's reported steps replace or light it. Chat and presets stay on screen without scrolling at 1600×1000. The same applies to any large diagram area in a demo.
- Only hops, tokens and refusals the run reported. Tokens a lab does not have are stated, never faked.
- Active tokens use the shared token viewer (`TokensView` / `RawToken` from `shared/agent-run`), the same one Details uses (owner, 2026-12-08: "use standard standalone Token viewer"). A lab never ships its own token viewer.
- Activity rows have separate Request and Response disclosures and a pop-out. Columns and diagram resize; activity and tokens collapse; stacked at narrow widths. Start over in the header.
- The agent dock never sets `overflow` or a fixed `max-height` on `.agentcol__dock`: that hides the "Jump to latest" pill (fixed in #1143). Tall content scrolls inside the beat or panel.
- Colours: `2026-12-07-console-first-standard.md` section 2a. Light and dark.
- Real mode is mandatory and stub-tested.

Owner check, 2026-12-08: the title and one-line explanation, the four steps, the API guide, separate Request and Response, and collapsible, resizable activity and token panels are all required; a Console that lacks one is not done. A Console without a default diagram is not done either.

## Agent + Evidence

Unchanged: `docs/UI-STANDARD-START-HERE.md` and criteria 24 to 28.

## Kit

The shared `ConsoleViews` is not on `main` (#1162 was closed). Publishing it comes first; a lab does not hand-build a second one. `check-agent-standard` does not yet check for the Console.
