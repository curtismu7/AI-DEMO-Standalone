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
- A preset only fills the box; Send runs it. Used presets are highlighted.
- Only hops, tokens and refusals the run reported. Tokens a lab does not have are stated, never faked.
- Activity rows have separate Request and Response disclosures and a pop-out. Columns and diagram resize; activity and tokens collapse; stacked at narrow widths. Start over in the header.
- Colours: `2026-12-07-console-first-standard.md` section 2a. Light and dark.
- Real mode is mandatory and stub-tested.

## Agent + Evidence

Unchanged: `docs/UI-STANDARD-START-HERE.md` and criteria 24 to 28.

## Kit

The shared `ConsoleViews` is not on `main` (#1162 was closed). Publishing it comes first; a lab does not hand-build a second one. `check-agent-standard` does not yet check for the Console.
