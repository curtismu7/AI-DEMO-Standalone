# Console kit CIMD repair spec

**Status:** agreed   **Owner:** curtismu7

## Goal
Correct four reproducible shared-Console defects found by cimd-LAB: unreadable repeated request arrows, a passing matrix announced as refused, stacked desktop Details columns, and two different header brands. Keep ordinary evidence views and other labs' behavior compatible.

## Acceptance criteria (runnable checks)
1. An 18-hop Console flow with repeated directed routes renders one arrow per request/response corridor and one caption per corridor listing its member steps and distinct operation labels (grouped three+ hops; unique/pairs keep their captions). Group selection targets its first hop; every hop remains selectable in Activity. Future reveal does not move a painted corridor or expose pending members; a revealed refused/held member sets the corridor's guard/warning status. Ordinary Details Topology is unchanged.
2. `runProgress` accepts an explicit run decision. PERMIT/ok/complete means a fully revealed run is complete even when an expected refused hop appears; DENY/deny/refused/error means refused. Without a run decision, the existing revealed-refusal, hold and partial-reveal behavior remains. The visible refusal explanation remains evidence for its hop, not a fabricated overall verdict.
3. At viewport widths of 900px and above, including 1600px, Details `.work` keeps Agent and Evidence on the same row. Below 900px the existing stacking remains. Browser geometry verifies both widths.
4. Switching Console → Details → Console leaves one ShellBar, the same caller-supplied brand, and the same shell treatment. Demo | Story remains Details-only and the mounted agent/draft remains intact.
5. Each new regression fails against the untouched production sources. Shared sources and tests then pass, the `agent-ui-mocks` mirror is byte-identical, both SHA-256 manifests are current, focused/full component and Node tests and the production build pass, and the exact final diff has clean independent review. The PR becomes ready only with green CI and stays unmerged.

## Unhappy paths
- Empty, partial and fully revealed runs; expected denial, true denial, transport error, hold and absent decision.
- Repeated hops with different labels, alternating/recurring routes, self-hops, skipped hops, unique hops and pending future routes.
- Desktop persisted widths, below-900px stacking, phone shell controls and external-header adoption.

## Out of scope
No cimd-LAB adapter edit or pin, fleet re-vendor, deployment, merge, dependency change, live tenant/Real request, or redesign of the separately disclosed topology-portal bounds. Ordinary Evidence rendering is not grouped.

## Protected / must not break
The desktop dock has no height cap (owner 2026-12-09, Part A); evidence reveal order, masking, actual hop records, one mounted agent, external-shell behavior from #1213, Demo | Story ownership, five Details evidence views and legacy run-progress fallbacks remain.

## Verification plan
Commit this spec, mirror the regression tests before production changes and record the focused red run. Implement only the four fixes, mirror `shared/agent-run`, re-pin shared and mock manifests, then run local sequential focused/full tests, Node checks and build (Air unavailable). Exercise the production mock in Chromium at 1600px and phone width with an 18-hop flow and explicit passing/refused decisions; inspect screenshots and geometry. Obtain independent exact-diff review and green GitHub CI before marking ready; no merge or deployment.
