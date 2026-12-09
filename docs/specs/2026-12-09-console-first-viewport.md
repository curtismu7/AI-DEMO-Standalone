# Console fit-to-content idle run graph and paired workspace spec

**Status:** agreed through owner feedback
**Owner:** curtismu7
**Scope:** follow-up to merged id-jag-standalone-LAB #54/#56 and shared #1218/#1220/#1228/#1229; Tier 2; independent exact-head review and CI before an owner merge decision. Includes the shared reveal-controller continuation needed when a downstream adapter publishes hops before the run completes; the adapter implementation remains lab-owned.

## Goal
A Console shows its supplied graph from load and progressively lights actual returned/revealed run steps. Desktop Diagram and Chat share a compact workspace so the prompt and Send are initially visible; narrow layouts put Chat before the fitted, content-height diagram. The agreed four-area lower working row uses five CSS tracks: fixed 260px Preset prompts, one 12px splitter, Agent activity, a second 12px splitter, and Active tokens, each evidence track at least 270px. The two splitters total 24px; no layout dimension changes under review.

## Acceptance criteria
1. With `graph` and no reported hops, draw the graph's nodes and idle edges. No empty-run replacement removes the graph. No tokens, evidence entries or outcomes are invented.
2. Once a lab publishes a returned hop through its existing reveal controller, only its matching edge and reached actor light up; no end-of-run-only gate exists. Unmatched supplied routes remain neutral. `actorAliases` maps geometry only, never evidence or verdicts. Aborted, denied, held and skipped requests cannot invent a successful hop.
3. A wide Console with Chat renders Diagram + Chat side by side, then a five-track row with 260px prompts, two 12px evidence splitters and two `minmax(270px, …)` evidence tracks. Activity and Tokens are explicitly placed in tracks 3 and 5; no absent Chat splitter may auto-place Activity on the reserved 12px track. The existing seven-track resizing remains available when pairing is disabled; all existing height/collapse resizing remains available. When both paired evidence panels collapse, that working row falls to 44px.
4. Diagram actors retain 240px layout spacing and grow generically up to 190px, with compact half-width actors on phones. Initial canvas height derives from complete route geometry, bounded at 160–720px (compact maps may exceed the former 420px cap), and fits routes below actors; the visitor can explicitly resize it. Illustrative initial browser heights: ID-JAG idle about 210px, Poppy about 280px. A generic nine-actor supplied graph must also keep readable actors and contained routes/labels at 375×812 startup, not shrink into a host-caption row. No lab-specific widths, IDs or positions enter the shared component.
5. Title → lead sentence → four steps → collapsed API guide remains in DOM and visual order. The same mounted Chat appears once, before the diagram at narrow widths, and Console ↔ Details keeps the conversation/run.
6. Full shared mock suite, production build, synchronization and pin checks pass on the final form. The downstream lab verifies prompt and Send initially and after Reset at 1600×1000, 1600×800 and 375px, in light and dark, with measured actor/route/input/Send rectangles during idle, progressive and completed runs. A separate shared nine-actor startup browser measurement at 375×812 in light and dark checks the actual rendered route canvas and all actor/route/caption rectangles; three-actor or ID-JAG/Poppy evidence cannot substitute for it.

## Unhappy paths
- Unsupplied graph and no run: retain neutral ask-for-input text; never invent actors.
- Denied/failed/skipped run: preserve actual verdicts and route geometry, without coloring the prompt as success.
- Layout load, resize and visitor movement: fit idempotently, preserve reset and drag behavior, and stop asynchronous fitting after unmount.
- Compact layouts: choose readable compact geometry, never off-canvas routes or encroaching actor cards.

## Out of scope
Adapter implementation, diagram documents, lab banners/intro, deployment, restart, live tenant calls and merging.

## Verification plan
Reproduce the missing idle graph and fixed-height excess before editing. Add product regressions before fixes. Use native browser geometry with the lab's real graph in the downstream PR for requested light/dark, idle/active/after-run and 1600x1000/1600x800/375 screenshots, and inspect them. Independent review of the exact complete shared range; merge only after owner approval.
