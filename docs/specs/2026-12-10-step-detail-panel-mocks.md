# Step Detail Panel standard and visual alternatives spec

**Status:** agreed exploration, not adopted **Owner:** curtismu7, 2026-12-10 **Tier:** 1 (canonical mock only)

## Goal
Give the owner comparable Step Detail presentations using the incumbent shared evidence component and real `demo-hop/1` fixtures. The alternatives address the incumbent's dense two-column presentation without discarding any evidence or creating a second application.

## What and for whom
A presenter needs the decision and route first; a technical reviewer needs every stage, claim and payload; a learner needs the sequence and specification explained. One mock comparison page will offer three alternatives and the unmodified incumbent, sharing selected hop, fixtures, theme controls and existing components:

1. **Decision brief:** narrative, verdict, route and key facts first. The filter chain, decision reasons, changes, specification and raw request/response remain available through native disclosures.
2. **Technical workspace:** all evidence visible, with the gateway chain, decision and changes alongside the request/response and specification. No truncation or independent scrolling wells.
3. **Guided walkthrough:** previous/next and a compact run rail make the step's position explicit, followed by the current call, change, explanation and technical evidence. The requests, responses and stages remain available.

The requested priorities are Decision first, Full technical detail, Call sequence clarity and Specification teaching.

## Acceptance criteria
1. A `#step-detail` hash in `agent-ui-mocks/web` opens only these comparisons. It uses `UC1_RUN` and `UC1_DENY_RUN`, not a new data model; switching scenario preserves the same selected hop when possible. The existing mock entry points and canonical `shared/evidence` bytes stay unchanged.
2. Each alternative and the incumbent shows the selected hop's actual title, route, narrative, verdict, call line, Answered by / Decided by where present, gateway stages, decision, changes, redacted request/response with token decoding, and specification. The technical-only lead CallLine is part of its extra all-visible workspace; the incumbent intentionally retains its existing panel rather than calling that variant an exact parity control. Nothing is synthesized or labelled verified; skip samples retain the "did not run" explanation.
3. The three alternatives are visibly and structurally distinct, use existing `--fs-*`, spacing, status, lane, surface and theme tokens, and existing `Tag`, `CallLine` and shared JSON panes. Text does not go below 13px. Color is never the only status indicator, interactive controls have names, disclosures expose their expanded state, and a selected rail row exposes its current step.
4. Focused tests exercise all three renderers with permitted, denied and skipped hops, selection/preference behavior, disclosures and keyboard step navigation. The production build passes; no canonical or lab code changes are needed for these comparison-only selectors and wrappers.
5. Real Chromium checks at desktop and 375px, in light and dark, exercise the alternatives, disclosures, scenario/step selection and long raw data; no horizontal page overflow, clipped controls or runtime errors. Inspect full-page and narrow screenshots. Test local through an isolated mock server; do not use live services.

## Unhappy paths
- Unknown `selected`: render no detail rather than displaying undefined. No hops: show a neutral empty state.
- Missing stages/decision/diff/spec/request/response: show the incumbent's factual fallback or omit optional facts; never invent them.
- Mock secrets and fixture JWT-shaped response content stay behind `recordedDetail` and `JsonView` exactly as the incumbent uses them; no token laundering or new decoded-token implementation.
- Narrow widths: the run rail scrolls horizontally inside its own region, tab labels and route wrap, and the document remains within the viewport. Zoom and disclosure are not required in exploratory mock wrappers but the unchanged incumbent keeps them.
- Switching variants never starts a run or duplicates a JsonView side effect; disclosures and remembered mock preferences follow the same mode, not a tenant or lab.

## Out of scope
No canonical Step Detail redesign or adoption, lab fleet re-vendor, submodule pin, live tenant/Recognize/PingOne call, new app/package, dependency, production hosting or new sign-in picker. No modification of currently deployed labs or unrelated mock files. Design work is comparison only; this document is not an owner-approved shared-kit hierarchy.

## Protected / must not break
Existing `shared/evidence/StepDetailPanel.jsx`, evidence behavior, redaction, decoded token placement, status vocabulary, lane colors, JsonPane, existing mock hashes, and Agent : Evidence layout. Production mocks remain reachable as before. A later adoption must use its own spec, exact shared changes and owner approval.

## Verification plan
Build only after this spec and the owner's priorities are recorded. Keep alternatives inside `agent-ui-mocks/web/src/mocks/`; the only app entry change is a `#step-detail` switch. Prove focused behavior, build, local browser matrix and screenshots; obtain an independent exact-diff review. Keep this exploration unmerged until the owner asks to publish it. Record the rendered findings here. This mock's existing run animation completes before comparison, so an unknown selected hop can only occur transiently; tests cover the renderer directly.
