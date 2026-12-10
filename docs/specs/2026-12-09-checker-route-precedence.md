# Checker layout route precedence and JSX-text regressions

**Status:** draft  **Owner:** curtismu7

## Goal
Finish PR #1222's remaining review findings without changing its accepted ConsoleViews/ConsumerViews proof or `layoutProps.onStartOver` behavior.

## Acceptance criteria
1. When a direct kit `AgentRunLayout` and a vendored Console/Consumer route coexist, `24.layout` reports the direct route's original message and first location. A wrapper-only route still names that wrapper.
2. A lab with no route retains the pre-ConsoleViews message: `no lab file renders <AgentRunLayout> imported from the kit: no resize, float, own window or Put back`.
3. A JSX-looking tag wholly inside a string or template literal cannot certify `24.layout`, including with a real kit import. This applies to the direct route and the vendored Console/Consumer routes.
4. New correction regressions fail on the starting `main` and pass with the fix. The real-source mock assertion guards continuity and may pass on `main`. The old ineffective commented-import assertions are replaced.
5. Compare every result row against current `main` for all 116 `*-LAB` entries and the explicit `agent-ui-mocks` target; report the checked-out/skipped limitation and every real-source change.

## Unhappy paths
- Missing/edited/non-vendored wrappers and local lookalike imports still fail.
- Comments cannot create a route; escaped strings/templates cannot become a route.
- An imported quoted tag must not pass merely because its `layoutProps` text contains `onStartOver`.

## Out of scope
Shared-kit files, runtime UI, criterion 28 and other checker rules, live tenant calls, lab deployments, and any submodule pin. No fix for review item 1: it is already merged and protected.

## Protected / must not break
The real direct route's status/message/location, accepted Console/Consumer routes, and `25.startover` direct-before-wrapper ordering. In particular, `agent-ui-mocks` remains `web/src/mocks/ChatMock.jsx:62`, not `ConsoleMock.jsx:97` or the later direct `TabMock.jsx:70`.

## Verification plan
Save focused failing-before/green-after logs, run all `test/*.test.mjs scripts/*.test.mjs`, compare baseline/current JSON row by row, refresh real a2a-lab-LAB and meridian archived sources, and get an independent exact-diff review. Air SSH now times out after accepting connections, so use the documented local fallback with cached checker history. Open a draft PR after review; no merge without a later explicit `merge N`.
