# Console progressive diagram and content height spec

**Status:** agreed through owner decisions 2026-12-10; integration;
**Owner:** curtismu7  
**Scope:** AI-DEMO-Standalone PR #1235 only; Tier 2. Merge current `origin/main` by ordinary merge commit, without rebasing or force-pushing. The Claude session performs the eventual merge.

## Goal
Keep PR #1235's still-missing truthful progressive diagram behavior: show a supplied graph at idle, reveal only returned routes, and size the diagram to its contained routes. The diagram remains **on top and full width**, using main's single-column Console and its newer sizing, larger boxes, and placement behavior.

## Acceptance criteria
1. Current `origin/main` is merged with no rebase or force-push. Overlapping layout, fill-to-page-bottom, actor-placement, and larger-box behavior comes from main.
2. Diagram precedes Chat at every width and spans the full Console width. The paired `Diagram and Chat workspace`, its grid placement, and the narrow-screen Chat-first reorder are absent. The persistent mounted agent/draft/run and main's working tracks remain.
3. An idle supplied graph keeps all its neutral actors/routes and authored captions without manufacturing evidence. Revealed returned hops progressively replace matching neutral routes; unrevealed evidence stays sealed and aliases affect geometry, never evidence identity or sender color.
4. Deliberate Pause/Previous/Next/Skip stops survive equivalent records. Answered holds and new same-run responses continue as specified without manufacturing automatic completion.
5. Diagram height uses contained actor and route geometry, including straight, joined and detoured routes, while main's page-bottom column behavior, explicit resize choice, Reset positions and fitting remain operable.
6. The generic nine-actor mock retains its neutral-to-progressive-to-Reset behavior at 375px. Browser proof at 1600×1000 and 375px includes measured diagram/Chat ordering, diagram full width, visible prompt/Send, contained routes, and light/dark screenshots.
7. Canonical and mirrored mock sources/test pins agree. Complete shared/root tests and production build, required guards, an independent full-diff review, and green GitHub CI pass before marking the PR ready.

## Unhappy paths
- Denied, held, failed and skipped outcomes stay truthful; no route or token appears before its evidence is revealed.
- Previous/Next reaches a hold: equivalent records stay stopped; answering that hold releases it. Other deliberate stops do not auto-resume merely because new records arrive.
- Missing/one-dimensional SVG routes and changing content cannot clip routes or leave a stale fitted height.
- Main's fill-height layout must not cover Chat, prompt/Send, evidence panels, or mobile controls.

## Protected / must not break
Main's current Console appearance and behavior except for the retained idle/progressive/content-height changes; single mounted Chat; story, branding, authentication, Real gates, trace/token evidence, preset-fill/Send timing, resizing, sender lanes and ERROR/DENY/HOLD/PERMIT outcomes. No ID-JAG work, other lab integration, deployment, live-tenant action, or merge.

## Verification plan
Inspect merged main against branch behavior before resolving. Run focused regressions and complete local gates on the Air when reachable, build, mocked light/dark desktop/phone browser checks with inspected screenshots, independent review of the exact merge result, then push and wait for green CI. Remove obsolete paired-workspace tests/spec wording rather than renaming them to imply coverage they no longer exercise.
