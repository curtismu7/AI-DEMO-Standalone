# Console measured-caption refit

**Status:** draft — owner-facing PR, Tier 2. **Scope:** the shared diagram kit and Console fitter, stacked on PR #1274 head `fd2b93bb`; the lab vendors the reviewed result without changing its submodule or contacting a live tenant.

## Goal
A caption placed using estimated dimensions must not invalidate the already-published fit when its real dimensions arrive. Keep the current Console's actor, reveal, refusal, run and evidence behavior.

## Activity disclosure correction (2026-12-12)

An expanded Activity row's established summary button must expose **Collapse step N**, and a collapsed row **Expand step N**; `aria-expanded` must agree. Preserve the existing controlled interaction and evidence. A regression must fail against the former always-Expand label and pass after the correction, without changing pin-only fitting code.

## Compact introduction and Agent status (owner clarification, 2026-12-11)

The shared Console uses the owner's Option C: title, summary, **Understand the APIs** and **How it works** stay visible; the complete four-step explanation appears only while **How it works** is expanded. Both disclosures work with a keyboard and the API guide may open independently. No instructional content is deleted.

The Agent's visible `now-line` status banner is removed in Console, Details and other Agent presentations to reclaim working space. Its existing screen-reader-only announcement, conversation replies, approval controls, status tags, Console progress/refusal summary and hop evidence remain unchanged; no refusal or outcome calculation is rewritten.

Acceptance extends to a mounted Agent test proving the banner is absent in both views while accessible announcements survive. These canonical/shared changes reach other labs only through their individually reviewed canonical re-vendors, never a blanket unverified fleet claim.

## Acceptance
1. `EdgeLabels` reports final visible-caption bounds in graph space, excluding hidden placeholders. Repeated equivalent renders and viewport zoom produce no new measurement; a changed measured size or position produces one.
2. `ConsoleRouteFit` fits once for a route/key, exactly once more when measured caption geometry changes, and not for an unchanged key or callback identity alone. A stale viewport write cannot publish `data-fit=true`.
3. Final actors, captions, routes and overlays are contained at desktop and phone sizes in both themes, or the root reports `data-fit=false`. The readable floor remains 13px.
4. Existing Console and diagram-kit suites, production builds and production-preview browser scenarios pass. An independent reviewer receives the exact final diff.
5. At both themes' 375×812 runs, the measured diagram may use its unclipped auto height (up to 420px), Chat stays first and complete prompt/Send stay in the initial viewport; Preset prompts, Activity and Tokens remain as the subsequent independently resizable stack. The complete working grid's first-viewport containment remains a desktop assertion, not a requirement to collapse phone evidence (owner clarification, 2026-12-12).

## Unhappy paths
- Empty/revealing routes: preserve current no-caption and reveal behavior.
- Repeated size observation with equivalent graph bounds: no refit loop.
- Changed bounds during a pending fit: cancel its publication; only a current fit settles the key.
- Unresolvable geometry: finite attempts and `data-fit=false`, never a sub-readable success.
- No ResizeObserver: retain rendering and fall back to `data-fit=false` instead of inventing success.

## Out of scope
Deployment, merging, lab submodule edits, live Real runs, credentials and Privilege objects. Lab-only positions are not promoted to canonical without fresh acceptance.

## Verification
Focused Vitest regressions first; then the full relevant suites/builds; then Chromium production-preview happy and self-loop runs, refusals/reset, themes, phone and desktop with screenshots and console errors. Owner authorization remains required for any live verification.
