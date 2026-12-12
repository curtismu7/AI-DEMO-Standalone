# Console v2 kit spec

**Status:** agreed 2026-12-12 (Q1–Q4 answered below).   **Owner:** curtismu7

Owner's words, 2026-12-12: "draft the A spec and handoff", where A was "finish the kit first: one Console v2 kit PR that closes everything in §1.6 of `docs/HANDOFF-2026-12-12-complete-agent-app-ui.md`, then make it the one base commit for the fleet."

## Goal

Today every agent-app conversion hits the same gaps in `shared/agent-run`. Each session either stops with `BLOCKED: kit` or works around the kit in its own way, and the labs drift apart. This change ships one shared-kit release that renders everything §1.6 of the complete-UI handoff lists as missing. Labs then reach the target with **props and data only**. The merged commit becomes the single kit base for every later lab conversion.

It builds the kit parts of the agreed `docs/specs/2026-12-10-console-presenter-guidance.md` (labelled presets, Talk panel, result card) and does not redefine them.

## Capabilities and interfaces

All new props are optional. A lab that passes none of them renders exactly as it does at base, except K9 and K10, which change for every lab on its next re-vendor.

| # | Capability | Interface (on `ConsoleViews` unless stated) | Rule |
|---|---|---|---|
| K1 | Labelled presets | prompt row `{ id, category, title?, shows?, text, info?, talk? }` | Presenter-guidance §1: bold title, **Shows:** line, then the muted prompt text. A row without `title`/`shows` renders as today. **↻ Run again** stays outside the accessible name. |
| K2 | Prompt **i** | rendered when a row has `info` | A sibling button (never nested in the run button), named **About &lt;title or text&gt;**, test id `console-prompt-info-<id>`. Opens a shared `FloatingDialog` titled with the prompt title that shows `info` (and `talk` when present). Escape or Close returns focus to the **i**. It never requests a preset and works while busy or held. |
| K3 | Talk panel | presenter-guidance §2 (`TopMenu` T4) | As agreed there: off by default, remembered per lab, at most 4 lines, never pushes Send below the fold. |
| K4 | Result card | presenter-guidance §3; reads `run.decision` | One line under the diagram header, from the same `bannerOf` decision as Details. Hidden before a run and after Reset. |
| K5 | Returned-record column | `run.records = { heading, emptyText, body? }` | `heading` replaces the hard-coded "Token chain" title, count label and dialog label. `emptyText` replaces all three token-specific empty strings (`run.emptyTokens` stays as an alias). `body(evidenceHops)` replaces `TokensView` for token-free apps. Defaults are unchanged. The saved-height storage key stays `"Active Tokens"`, so saved sizes survive. |
| K6 | Selected-hop explanation | `intro.explainSelected(hop, { runKey })` | Called only for the one Activity row that is both `run.selected` and expanded. Its output renders inside that row's expanded region, never in a summary or `aria-label`. A throw or null renders the canonical fallback: *Inspect this hop's returned request and response; no further behavior is inferred.* `intro.step` keeps its current behavior (deprecated; the agent-standard gate flags it later). |
| K7 | External preset bridge | `presetRef` (a React ref that `ConsoleViews` fills) `{ request({ id } \| { text }) → { ok, reason } }` | Goes through the existing `requestPreset` → `AgentPresetContext` → mounted composer path, so visible fill, the 600 ms timer and the single Send are unchanged. Refused with a reason (never queued) while busy, held, Reset is pending or a preset is already pending. An unknown `id` is refused. Visibility on the full Diagram follows **Q2**. |
| K8 | Story to and from the full Diagram | `story.destination = { current, go(dest) }` | `ConsoleViews` maps console→`site`, details→`details`, and any lab destination id to itself. `shared/story` records the entry destination and Exit restores it. Unknown ids fall back to `site`. Entering or leaving dispatches nothing and answers no hold. |
| K9 | Order and guide | Console DOM and CSS | DOM order equals visual order at every width. No CSS `order` and no `display: contents` interleaving of working panels with the diagram or intro. At ≤900px (the existing `stacked` breakpoint) the kit renders Chat → Preset prompts → Agent activity → returned records in the DOM. Guide layout follows **Q1**. |
| K10 | Chat hint | `.console-chat__hint` | "Send runs the message. Step reveals one entry." becomes **"Enter sends · Shift+Enter adds a line."** |

## Acceptance criteria (each a test in `agent-ui-mocks/web`, kit copies byte-identical to `shared/`)

1. **K1:** a row with `title` + `shows` renders both lines above the text, and the accessible name contains all three. A row without them renders text only. A long `shows` truncates with the full text in `title`.
2. **K2:** for every row with `info`: activating **i** opens its own dialog, dispatch spy = 0, no `requestPreset`; Escape and Close each return focus to that **i**. It also works while busy and while held.
3. **K3, K4:** presenter-guidance acceptance criteria 1–3, unchanged.
4. **K5:** with `records` it shows the custom heading, count label, dialog label, empty text and `body`, and no "Token"/"Active tokens" text anywhere in the column. Without it, the rendered output is identical to base. A saved height from base is still applied.
5. **K6:** given three revealed rows with row 2 selected and expanded, the spy is called only with row 2 and the current `runKey`; rows 1 and 3 have no explanation text in their DOM or `aria-label`. Collapsing row 2 removes the text. A new `runKey` with the same `hop.n` does not call the callback with the stale hop. A throw renders the fallback.
6. **K7:** `request({ id })` fills the mounted composer visibly and the engine spy counts exactly 1 after the timer. A second request while pending, busy, held or resetting returns `ok: false` with a reason, and the spy stays at 1. Reset during the fill cancels it. An unknown id returns `ok: false`.
7. **K8:** Story entered from console, details and `diagram` exits back to the same destination each time, with dispatch 0 and hold answers 0, and the draft unchanged.
8. **K9:** at 1600, 900 and 375 px, DOM order and Tab order match the visual order (checked in Playwright with `getBoundingClientRect` and focus traversal). `console.css` contains no `order:` on working panels.
9. **K10:** the hint text is exact, and no "Step" text remains in the Chat head.
10. **Regression:** every existing test in `agent-ui-mocks/web` passes, with only the K10 string assertion changed. `node checkPin.mjs --write` has regenerated the manifest, `diff -r shared/agent-run agent-ui-mocks/web/src/agent-run` shows only the README and helper exceptions it shows at base, and `check-ui-patterns`, `check-agent-standard` and `check-no-ai-attribution` are green.
11. **Browser:** the `ConsoleMock` harness, wired with every new prop and fixture, is checked at 1600×1000, about 1440×900 and 375×812 in light and dark. The prompt box and Send sit fully in the first viewport on load and after Reset (subject to **Q4**), no horizontal overflow, minimum text 13px, screenshots read.

## Unhappy paths

- **i** or Story actions while busy or held: allowed, no dispatch, no hold answer.
- The bridge called during a fill, a Reset or a held run: refused with a reason and never queued for later.
- Double activation or Enter key repeat on a preset, **i** or the bridge: at most one dispatch.
- A stale selection after a new run, or a removed hop: no explanation and no dialog.
- `records.body` or `explainSelected` throws: an error boundary or fallback renders, and the Console stays usable.
- Very long titles, `shows`, `info` and headings wrap or truncate without horizontal overflow at 375px.
- Reduced motion: the fill is instant and the single Send is still one dispatch.

## Out of scope

- The Story run/reveal `busy` boundary (complete-UI handoff §4). The current `autoHost` contract stands and is not changed here.
- A full-Diagram page component, `correlate()`, a `useAgentRun` controller, new gate rules, and rebuilding the reference mock on the kit. These get separate specs.
- Any lab re-vendor, any pin or submodule bump, palette or global-sheet changes, Details view changes.

## Protected

One mounted `AgentColumn`; the Reset coordinator and `AgentPresetContext` semantics in `shared/agent-run/README.md` (the "Console Reset prerequisite" item); the 600 ms fill timer; saved width and height keys; the selected-preset blue tokens; the `shared/` and `agent-ui-mocks/web/src/agent-run` copies staying byte-identical and pinned.

## Base and sequencing

Base is `origin/main` at build start, after the owner settles the overlapping open PRs (**Q3**): #1303, #1308, #1310, #1311, #1320, #1321, #1325, #1330, #1334. They all touch `ConsoleViews.jsx`, `console.css` or the manifest. When this merges, a follow-up PR (not part of this one) records the merge SHA as the fleet kit base and deletes the closed gaps from the complete-UI handoff §1.6, §5.3 and §6, and from template rule 23.

## Verification plan

Tests first, on the Air: `air-test <worktree>/agent-ui-mocks/web -- npm test`. Then the repo checks above, a Playwright run of `ConsoleMock` in the builder's scratch folder, an independent review of the exact diff, and a draft PR. Merge only on the owner's explicit `merge N` with the rule-10 gate. Tier 2: every later lab depends on this kit.

## Owner decisions (2026-12-12: "take your recommendations on all four")

- **Q1. Guide layout:** the 12-12 standard wins. Four always-visible guide cards above a collapsed API guide are the default. The compact promise banner (#1330, `2026-12-11-compact-promise-header.md`) may remain only as an opt-in.
- **Q2. Diagram prompt fill:** the full-Diagram route hosts the same mounted agent through the existing host-placement mechanism (`2026-12-08-console-external-shell-adoption.md`), so the K7 fill and Send are visible on the Diagram. There is no "Sent to Chat" echo variant.
- **Q3. Open Console PRs:** land #1303, #1308, #1310, #1320 and #1334 first. #1330 lands only as an opt-in per Q1, or is closed. The drafts #1321 and #1325 are folded in or closed. `shared/agent-run` is then frozen until this change merges. Each merge still needs its own `merge N` and the rule-10 gate. The builder stays BLOCKED until those PRs are merged or closed.
- **Q4. First-screen fit:** the builder measures first. If the prompt box and Send do not fit at 1600×1000 with the guide cards and a 240px diagram, the diagram starts at its 160px minimum on first load. The prompt box and Send are never pushed below the fold.
