# Shared final-UI components A1–A6

**For:** agent labs adopting the approved final UI. **Tier:** 2; shared-only prototype in draft PR #836. No app, lab, tenant, proxy or container changes.

## What and acceptance criteria

- **A1:** collision-keyed chips, notices, verdicts and supporting surfaces in `shared/standalone-ui.css`; token-only styles, sufficient contrast, `[hidden]` remains last.
- **A2:** opt-in Flow and its controls; the revealed hop and packet agree, holds stop both, Prev/Next preserve skipped-hop detail, reduced motion draws immediately, cancellation restores all borrowed styles. Sequence stays the default.
- **A3:** stable docked Beat with supplied approval steps/receipt countdown; focus enters once and returns to the composer; failed actions stay pending; one red action; Send is unavailable while it is open; last chat content remains visible.
- **A4:** accessible Simulate/Pause/Prev/Next/Speed/Reset controls; Reset cancels drawing and restores positions.
- **A5:** stylesheet cleanup, J1/motion checks, copied mocks, package pins/READMEs, and keyboard/badge-overlap verification.
- **A6:** live-safe spotlight, honest proof counts and chapter rail, limited to S1–S4; recorded-video paths and unrelated Story styling remain unchanged.

Each feature has failing tests first, focused tests pass, its package is pinned/documented, and its checked mock is inspected in a real browser in both themes at 1600 and 375px. Final checks include every specified width, reduced motion, long names, empty state, intentional-mutation failures, combined suites and independent diff review.

## Unhappy paths

Missing edges, unknown actors/outcomes, holds, cancellation and empty runs leave no stale visuals; failed, duplicate, stale or malformed approval answers never claim success; focus survives phases; timer expiry and Reset are clean; Story host/measurement errors warn without crashing and teardown restores all inline/layout state.

## Out of scope

App/lab conversion, re-vendoring, archived legacy controls, top-menu/mode changes, compatibility ids, Real mode, S5/S6, receipt/claim UI, and other Story questions including magnify/text sizing/the overlay verdict class. A6 leaves `.verdict` unchanged rather than making an unsettled renaming decision.
