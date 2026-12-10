# Shared Console: six finishing fixes

Date: 2026-12-10. Branch: `fix/console-final-kit`, based on `fix/console-audit-kit`; #1259 merged during implementation, with later `main` fitting work also incorporated. The PR targets `main`. Tier 2, shared-kit behavior and UI.

## What and for whom

Finish the existing shared Console kit for labs that supply their own run and actor graph. The first preset and the empty/Reset state must explain the same working surface; a completed test matrix must not look like a failed run. The lab-facing Console remains a compact teaching surface, and Show details continues to use the unchanged shared evidence views.

Canonical edits are limited to `shared/agent-run`, its byte-identical mirror in `agent-ui-mocks/web/src/agent-run`, and the existing pin manifests. `shared/evidence/SequenceView.jsx` is not modified. Poppy’s opt-in actor rendering and routing behavior, and the 13px minimum visible text size, are preserved.

## Ordered acceptance criteria

1. **Empty and Reset graph.** With no run hops, supplied actors and supplied routes still render. Without a supplied graph, the idle single-actor diagram is no taller than 60px (one compact actor row); there is no oversized blank canvas. Reset restores the relevant supplied or unconfigured state. CIMD's current older adapter supplies no graph until a tester run is active; this shared fix does not silently invent an idle cast for that consumer.
2. **Repeated supplied routes.** Three or more recorded hops on one directed actor pair share one labelled route/group and stack their revealed captions/operations. All original hops remain individually available in Agent activity. An intact supplied graph’s actor descriptions and valid geometry survive. Existing generic grouping and Poppy-specific geometry remain covered by their regressions.
3. **Overall run decision.** A visible, overall-status banner uses `runProgress`: overall PERMIT/completion is the primary result even when a hop records an expected denial. That expected denial remains in per-hop evidence and may have explanatory secondary text. Overall DENY remains the primary refused result. Progress is not announced complete before every route is revealed.
4. **Sequence labels.** At 1600px, actor names and step labels in the Sequence view are fully drawn and not clipped. The correction is an `agent-run` hook/style only; text remains at least 13px and horizontal scrolling remains available when genuine content exceeds a narrow panel.
5. **Intro order.** The summary sits directly beneath the Console title, above the four journey steps at every target width. The optional API guide does not move between summary and journey.
6. **First viewport.** At 1600×1000, 1440×900 and 375×812, initial load and Reset keep the preset prompt **Run the teaching-server tester**, the prompt input and Send wholly within the first viewport, without horizontal overflow.

## Unhappy paths

- No run/graph, deferred evidence, evidence errors, partially revealed runs, overall denial and expected per-hop denial must retain truthful empty/loading/error/refusal evidence.
- Repeated hops must not merge distinct directions, skip/self-hop handling, or discard per-hop decisions.
- Reset must not synthesize route evidence, and a visitor-supplied narrow panel may scroll rather than shrink text below 13px.
- Long titles, long labels, light/dark themes and the smallest supported phone must not clip or obscure controls.

## Verification and out of scope

Add failing-first component/topology regressions before implementation. Prove numeric geometry and inspect screenshots for every relevant initial/run/Reset state at all three viewport sizes in light and dark, using CIMD Mock only and the teaching-server preset. Run focused and complete kit tests/builds, the pin checks and the design detector. Obtain an independent review of the exact diff, then publish a draft PR and mark ready only after exact-head green CI.

### Measured limitations at head `e0bfe51b` — not accepted

CIMD Mock at 375×812 does **not** satisfy criterion 6 in either theme: initial and Reset preset bottom 1197.828px, prompt-input bottom 1103.094px and Send bottom 1105.094px versus the 812px viewport, with document width 425px versus 375px. Desktop initial/Reset containment and page widths pass at the two target desktop sizes. The supplied consumer stays unchanged; this records the unresolved phone layout rather than hiding content.

At 1600px all 18 Sequence step labels paint inside the intrinsic 1,195px SVG with 16px text and no label-box clipping. The initially visible 528px panel exposes only a horizontally scrollable subregion—not full initial visibility—and that limitation remains at narrower panels. Criterion 4 is scoped to intrinsic painting; initial full-panel visibility is not claimed.

No Poppy behavior changes, edits to `shared/evidence`, lab-source edits, live tenant/Real calls, credentials, deployments, submodule pins, force-push, merge or unrelated cleanup. CIMD is read-only; its older vendored baseline is distinguished from final canonical-kit verification. No new dependencies.
