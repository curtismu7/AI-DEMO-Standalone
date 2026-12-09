# Console first viewport, progressive graph and paired workspace spec

**Status:** agreed through owner feedback; combined with merged PR #1243 during integration
**Owner:** curtismu7
**Scope:** follow-up to merged id-jag-standalone-LAB #54/#56 and shared #1218/#1220/#1228/#1229/#1243; Tier 2; independent exact-head review and CI before an owner merge decision. Includes the shared reveal-controller continuation needed when a downstream adapter publishes hops before the run completes; the adapter implementation remains lab-owned.

## Goal
A Console shows its supplied graph from load and progressively lights actual returned/revealed run steps. The request flow explains the agent without consuming the starting viewport: compact teaching content and paired desktop Diagram/Chat leave the actual Chat prompt and Send visible. Narrow layouts put Chat before the fitted, content-height diagram. Use available width for readable labels rather than shrinking a graph to tiny text.

The paired lower working row uses five CSS tracks: fixed 260px Preset prompts, one 12px splitter, Agent activity, a second 12px splitter, and Active tokens, each evidence track at least 270px. The two splitters total 24px. Unpaired layouts retain the seven-track Chat/evidence workspace.

## Acceptance criteria
1. With `graph` and no reported hops, draw the graph's nodes and idle edges. No empty-run replacement removes the graph. No tokens, evidence entries or outcomes are invented. Empty-state actors/routes remain visible, and the desktop idle note shares the legend row while phones retain a separate third grid row.
2. Once a lab publishes a returned hop through its existing reveal controller, only its matching edge and reached actor light up; no end-of-run-only gate exists. Unmatched supplied routes remain neutral. `actorAliases` maps geometry only, never evidence or verdicts. Aborted, denied, held and skipped requests cannot invent a successful hop. Supplied neutral captions use authored edge `label`/`title`; revealed multi-actor hops retain narrative captions.
3. A wide paired Console renders Diagram + Chat side by side, then a five-track row with 260px prompts, two 12px evidence splitters and two `minmax(270px, …)` evidence tracks. Activity and Tokens are explicitly placed in tracks 3 and 5; no absent Chat splitter may auto-place Activity on the reserved 12px track. The existing seven-track resizing remains available when pairing is disabled; all existing height/collapse resizing remains available. When both paired evidence panels collapse, that working row falls to 44px.
4. Diagram actors retain 240px desktop layout spacing and are capped at 190px. Desktop six-actor supplied graphs use three columns at 240px spacing and 88px row pitch. When a measured paired desktop canvas cannot contain that default row, use the largest snake column count that fits (minimum two), at the same spacing; the unmeasured/jsdom fallback remains unchanged. Dense generic phone graphs use three columns at 120px spacing with 80–84px CSS actor cards and 12px names; secondary captions are hidden only there. Poppy's four-actor phone geometry and the existing 212px three-actor content-height contract remain unchanged.
5. Paired supplied graphs use a content-fitted 160px minimum. Compact content fitting is bounded at 720px and non-compact fitting at 420px. Unpaired defaults remain 180px/300px short-wide and 280px/340px tall-wide. A generic nine-actor supplied graph has 412px content height and keeps readable actors and contained routes/labels at 375×812 startup, not shrunk into a host-caption row. No lab-specific widths, IDs or positions enter the shared component.
6. Preserve PR #1243's readable-fit floor, actor-label refit transaction key and non-overlapping supplied-graph placement. Measured phone actor names are at least 10px after fitting (0.85 zoom floor) where that standard applies. Below the readable fit floor the UI reports `data-fit="false"` rather than claiming success or reducing text further. Long supplied subtitles use lab data and visible separators.
7. Diagram resizing remains available. A visitor-selected height persists per lab and wins over automatic content fitting; double-click/Enter clears that explicit choice and restores content fitting. Preserve Reset positions, drag behavior, route-aware fitting and cancellation of stale asynchronous fits.
8. Title → lead sentence → four steps → collapsed API guide remains in DOM and visual order. PR #1243's compact desktop introduction is retained: 2×2 guide cards below 1550px and four cards beside the API guide at ≥1550px. Phone keeps four numbered headings and all explanations visible in compact two-column cards. The same mounted Chat appears once, before the diagram at narrow widths, and Console ↔ Details keeps the conversation/run. The external phone ShellBar keeps its menu without redundant brand/nav chrome.
9. Browser assertions require nonzero two-dimensional route bounds, including straight or horizontal Bézier routes. Generic nine-actor browser acceptance measures actors, routes, labels and captions at 375×812 in light and dark. The downstream lab verifies prompt and Send initially and after Reset at 1600×1000, 1600×800 and 375px, in light and dark, with measured actor/route/input/Send rectangles during idle, progressive and completed runs.
10. Full shared mock suite, production build, synchronization and pin checks pass on the final merged form. Independent review covers the complete merge result, not only the pre-merge branch.

## Unhappy paths
- Unsupplied graph and no run: retain neutral ask-for-input text; never invent actors.
- Denied/failed/skipped run: preserve actual verdicts and route geometry, without coloring the prompt as success.
- Evidence unavailable: do not infer token counts or expose prepared evidence.
- Layout load, resize and visitor movement: fit idempotently, preserve reset and drag behavior, and stop asynchronous fitting after unmount.
- Compact layouts: choose readable compact geometry, never off-canvas routes or encroaching actor cards.
- The compact Console never auto-scrolls the document through the AgentColumn's sticky dock; transcript scrolling remains local.
- Phone menu/keyboard: all four journey explanations remain visible and Show details remains accessible; no focus trap or reading-order inversion.
- Resolved non-2xx Reset preserves the existing draft, completed evidence and announcement. A failed in-flight Reset releases the turn as cancelled so a new prompt can start; Step through shows the same reset error. Once Reset succeeds, an unavailable catalog refresh leaves all three views reset and must not falsely claim evidence preservation.

## Protected / must not break
The single mounted agent/draft/run across Console and Details, redacted Console/Details, editable seven-hop Step through, Mock/stubbed Real behavior, run observability, gateway traces, resizable diagram, Reset and selector accessibility, preset fill/Send timing, sender-lane coloring and truthful ERROR/DENY/HOLD/PERMIT outcomes.

## Out of scope
Adapter implementation, diagram documents, lab banners/intro, deployment, restart, live tenant calls, A2A integration changes and merging without explicit owner approval. Other labs adopt the exact merged standard through their own reviewed re-vendor.

## Verification plan
Reproduce the missing idle graph and fixed-height excess before editing. Add product regressions before fixes. Use native browser geometry with the lab's real graph in the downstream PR for requested light/dark, idle/active/after-run and 1600x1000/1600x800/375 screenshots, and inspect them. Run focused and full shared/consumer gates, the generic nine-actor shared browser proof, synchronization/pin checks and an independent exact-head review of the complete merge result. Merge only after green GitHub CI and explicit owner approval.
