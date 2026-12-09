# Console C6/C14 and stacked-panel geometry follow-up

**Status:** Tier 2 implementation candidate  **Owner:** curtismu7

## What and for whom
Repair the shared kit so ai-control-LAB's long C14 approval, C6 Chapter controls and ordinary composer are reachable at 1600px and 375px. The kit's transparent `.work` host must never consume the entire Chat track or layer over Activity/Tokens. Preserve the persistent agent, draft/run identity and the #1143 Jump-to-latest guard.

## Acceptance criteria
1. Native Chromium at 1600px and 375px: tall approval actions, Send, composer Step and a panel-placeable Chapter-control fixture are clickable at their actual centers; no Chat content intersects Activity, Tokens or the next stacked panel.
2. Conversation owns its own bounded scrolling. Oversized approval/panel content scrolls in its slot; neither clips nor covers the composer. `.agentcol__dock` has no clipped overflow or fixed `max-height`; Jump to latest remains visible and native-clickable.
3. Reproduce before fixing and add failing-first regressions which fail with the pre-fix styles and pass after. Synchronize canonical/mocks bytes and regenerate pins.
4. Existing main already supplies `externalHeader`/`onViewChange`; retain that API. Do not add a second controlled-destination API.
5. Run full mocked component tests/build and the repository gate, obtain independent exact-diff review, publish a DRAFT PR only. Lab re-vending is a separate provisional local commit that must re-pin after merge.

## Unhappy paths
- Empty and small/collapsed-evidence workspaces retain usable Chat and composer minimums.
- Very long approval text cannot move Send off-screen or overlap lower evidence.
- Stacked panels retain their own useful height; a later turn leaves the visitor's draft and reading position intact.
- Desktop non-Console docks and the shared Generic Details host retain #1215 behavior.

## Out of scope
No new shell/router, agent or run engine, lab-owned CSS override, live Real/tenant/gateway/credential/Slack call, deployment, merge or PR-ready transition. No unrelated neutral-graph or Story changes.
