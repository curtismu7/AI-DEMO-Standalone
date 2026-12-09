# Generic compact Console route labels

**Status:** draft — screenshot review in mcp-elicitation-LAB #43 reconciliation  **Owner:** curtismu7

## Goal

Keep a generic two-actor Console diagram readable at 375px. Full protocol titles belong in Details; compact Console uses the existing short hop label and measured route corridors rather than squeezing repeated long titles into one overlapping lane.

## Acceptance criteria

1. Compact fitting routes in generic two-actor runs use each hop's existing short `label` when there is no named compact kind, falling back to its title only when no label exists. Multi-actor narrative labels, ordinary Evidence and supplied graph labels remain unchanged.
2. Repeated generic calls and responses between two neighbouring actors get distinct measured corridors, with no shared straight-arrow lane. Ranking uses hop numbers in the already-drawn prefix, so cloned hops and newly revealed future hops cannot move existing routes. Existing Poppy-specific compact geometry and labels remain byte-for-byte equivalent in behavior.
3. Reissued mcp-elicitation local-SDK run at 375px in light/dark has readable short captions and actor boxes, no overlapping full titles, and no clipping of route/label bounds. Desktop remains unchanged in actor geometry; compact generic routes are improved.

## Unhappy paths

- Unrevealed future routes remain unlabelled; selecting a route still reveals only recorded details and sends no request.
- Missing labels use a meaningful title, never become an empty selected control.
- Unknown actor pairs keep safe ordinary routing; an unrelated lab cannot be assigned Poppy handles.

## Protected / out of scope

No CSS, protocol, token, actor, diagram content, layout or viewport modifications; no unrelated code or lab-local vendored edit. No live tenant/gateway, deployment, credentials, submodule-pin or fleet rollout.

## Verification plan

Add focused pure-helper regressions for generic captions and route distinctness before implementation, including cloned hops, future-hop stability and unrelated narrative labels. Run full shared mock suite, Node gates, build/pin/mirror/security and exact-diff independent review. Re-vendor only merged canonical bytes into the existing lab candidate, rebuild its fresh no-env container and inspect 1600/375 light/dark screenshots and route bounds before lab merge.
