# Remove the redundant Flow detail selector

**Tier:** 2 · **Owner:** curtismu7 · **Request:** remove the non-standard Hop / Box control from the diagram.

## What and for whom

Presenters inspect a Flow run through two already-clear actions: select a hop for its request/response details, or open an actor for its own raw evidence. The additional Hop / Box selector duplicates those paths and is not part of the approved diagram UI.

## Acceptance criteria

1. A selected hop's existing `StepDetailPanel` stays available without a Hop / Box selector.
2. Actor boxes still open their own details. No layout, animation, evidence or reveal behavior changes.
3. No now-dead detail-mode state remains.
4. A regression test fails with the selector present and passes after removal.

## Unhappy paths

- A selected actor's detail can already be open when its hop is selected; closing the actor's detail does not remove the hop detail.
- Reset and a new run still close actor details as before.
- With no selected hop there remains no detail panel.

## Out of scope / gate

No other diagram controls, lab-specific change, live tenant or Real gateway call, credential creation, fleet re-vendor, submodule pin or deployment. Keep exact shared/mock mirror bytes and refreshed pins. Publish and merge only under the owner's explicit authorization after independent exact-diff review and green checks on that same head.
