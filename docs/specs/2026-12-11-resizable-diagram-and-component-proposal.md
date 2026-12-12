# Resizable diagram and component-reuse proposal

**Status:** reference implementation built and locally verified; Tier 2 pilot not started
**Owner:** reference-app direction confirmed; owner decides any later Tier 2 shared-kit pilot
**Scope:** the A2A migration-reference artifact and a read-only inventory of the incumbent shared components

## Reference presentation

The mock now keeps guidance and actor/layout controls in compact header disclosures. An opt-in **Requests** view shows returned exchanges below the Diagram; actor selection filters its evidence cards, which link to the existing numbered route and Agent activity rows. Only the selected numbered route is emphasized; its matching Agent activity row explains the exchange and exposes its API evidence. Chat contains concise user/agent messages and a **Why this result?** disclosure. The enlarged greeting, bottom provenance strip, redundant activity tab, boxed activity summaries, and visible completion banners are removed while accessible run state remains.

## Goal

Make this artifact the reference for subsequent lab migrations. Deliver genuine diagram resizing and explicit reusable contracts that preserve domain data and evidence. Make it suitable as the source for a future shared-kit pilot without pretending already-tested local HTML is an adopted production component library.

## Acceptance criteria

1. Dragging the bottom diagram grip changes the compact map's CSS height within usable bounds, without moving actors, changing run evidence, or entering Arrange layout.
2. Focusing the grip and pressing Up/Down changes height in 20px steps; Shift+arrow uses 60px; Home returns to the compact 180px default.
3. The grip has an accessible name, current height value, visible focus, pointer capture, and cancellation handling. All nine actor positions and six run records remain intact after resizing and Reset.
4. Fit actors, the existing compact/full-view toggle, fullscreen, phone scrolling, and the full diagram's actor navigation still work. Resizing returns from fitted view to the readable compact scale.
5. Desktop/phone light/dark browser checks confirm sizing, no document overflow, and no script errors or issuer traffic. An inspected screenshot demonstrates a changed height.
6. The component inventory compares actual shared-kit implementations, not filenames alone. It states which gaps have three repeated consumers, which consumers belong in a pilot, and what stays domain-specific.

## Unhappy paths

- Pointer cancellation retains the last valid height, never an invalid or zero-height map.
- Minimum/maximum and viewport bounds prevent an invisible map or an offscreen document.
- Storage denial falls back to the default height; only a numeric height is saved.
- Rollback to Fit or fullscreen does not leave a stale grip value or resize state.

## Out of scope

- Shared-kit edits, production migrations, deployment, new dependencies, credentials, Real authorization calls, and a second design system.
- Percentage widths, arbitrary 2D map dragging, actor repositioning through the grip, or replacing SVG with React Flow in this mock.
- Claiming measured migration-time savings before a timed Tier 2 pilot.

## Protected / must not break

Four Console columns, nine actors, six hops, inline API/claims evidence, unverifiable example tokens, layout persistence/coordinate data, DENY semantics, themes, text sizes, mobile behavior, Talk track, and full Diagram simulation.

## Verification plan

Run a failing Playwright reproduction before the fix: ordinary pointer drag and Up/Down leave height at 180px. Implement the mock-only interaction and rerun it plus the four-case browser matrix, layout tests, `node --check`, and screenshot inspection. Write the component inventory/proposal with exact file evidence and a small pilot sequence. Later production extraction requires explicit Tier 2 authorization, one pilot, regression tests, local gate, independent review, and further approval before merge/deploy.
