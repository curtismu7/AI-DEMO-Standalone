# Reclaim Console space for the four working columns

**Status:** Tier 2 implementation specification, 2026-12-11
**Owner:** curtismu7
**Owner request:** "make box (section) around diagram smaller to show more of the lower columns… make more screen space for bottom 4 columns… add completing this to our task list, and standards so every one does it"

## What and for whom

Every Console presenter should reach Preset prompts, Chat, Agent activity and Active tokens without scrolling past teaching decoration or an oversized graph. Keep the required teaching content and all four columns. Reclaim unjustified height, not readability.

Record the task in the lab's spec/handoff before implementing it. Apply this standard to every new or touched Console; scope its code change to the owning shared kit or lab, never an opportunistic fleet rewrite.

## Tasks and acceptance

- [ ] Capture the rendered baseline: the teaching region, diagram section/canvas, actor and label bounds, four-column grid and Chat Send. Compare them after the change in real Chromium, not with a stylesheet assertion alone.
- [ ] Do not stack the title, summary, API guide and four explanations into separate desktop rows. At 1550px and wider use the kit's title/summary beside one row of four compact steps; below that use the compact two-step-row arrangement. Keep all four desktop explanations visible and in native reading/focus order and the API guide collapsed, without shrinking text or removing content.
- [ ] Size the diagram to its actual actors **and** routes with the smallest unclipped surrounding section. Remove local forced diagram intrinsics/minimums that defeat the kit's automatic height. Use available width for legible actors, not a smaller centred diagram or broad unused top/bottom margins.
- [ ] Give recovered vertical space to the four working columns. Chat's complete prompt and Send must remain visible on initial load and after Reset at the supported desktop/laptop sizes, including approximately 800px tall. Evidence stays usable and resizable.
- [ ] Preserve an explicit saved diagram height. Keyboard/pointer resize, double-click restoration, successful Reset, navigation, refusals, evidence and both themes must work. Do not discard a visitor's manual resize or node position when automatic geometry arrives.
- [ ] Check desktop light/dark, wide desktop, an approximately 800px-high laptop and the lab's named compact/tablet size. Check existing phone regressions; only claim new phone acceptance when that UI is changed and exercised at the standard's phone size. Very short screens may grow the page rather than clip teaching, graph, Chat or evidence.
- [ ] Add a failing-first regression for each implementation defect. Inspect the screenshots, console, off-origin Mock requests and applicable UI detector. Record measured evidence and remaining gates in `~/Development/UI-STANDARD-STATUS.md`. Tier 2 exact-diff independent review and exact-head CI still precede publication.

## Unhappy paths and scope

- Long actor/caption text, reply corridors, flags and overlapping route arcs are content, not empty space to crop. Fit their graph or label bounds, with a readable fallback or page growth; do not conceal them to meet a height target.
- An automatic measurement may replace only the unsaved height, never a visitor's saved height. Do not move visitor-dragged boxes or reset explicit evidence sizes.
- The optional `diagramDefaultHeight` sets a supplied graph's unsaved starting desktop height (A2A chooses 200px); later automatic content measurement still applies. Ordinary consumers retain `main`'s 240px desktop and 200px phone behavior; the earlier 160px default was superseded by new `main` during integration.
- An opt-in supplied-graph content fit may use the kit's measured readable actor dimensions and population-aware corridors instead of generic oversized estimates. Existing consumers' fitting remains unchanged. Forward the public `diagramContentFit` and `diagramDefaultHeight` options through all three `ConsoleViews` layers, with saved-height and Reset precedence unchanged.
- Preserve the original diagram data. A host adapter may provide the kit's documented display-only `displayNodes` width/height hints and `displayEdges` position-derived handle/curve records while the canonical graph unchangedly supplies returned route geometry and evidence. Do not change the lab's unrelated full Diagram view.

## Implementation and delivery

Change `shared/agent-run`, its reference mock, docs and pins together; re-vendor only published canonical bytes. A2A separately updates its task checklist, host CSS/adapters, failing-first tests and real-browser evidence. Sibling labs adopt on re-vendor or their own scoped Console work; do not change them here. No Real sign-in, tenant/provider configuration, submodule pin or deployment change.
