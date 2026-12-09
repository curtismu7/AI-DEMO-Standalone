# Console diagram lane-color repair spec

**Status:** agreed (owner: "it has no color border on boxes nor color lines, which should be in our diagram standard", 2026-12-09) — **Owner:** curtismu7

## Goal
The shared Console request-flow diagram must follow the established diagram palette: every actor has its lane-colored outline and every route its sender's lane stroke. Apply the already-merged #1236 readable fit without a competing layout implementation.

## Acceptance criteria
1. A regression test fails against the pre-fix Console styling and edge data. Actor outlines use the existing lane palette with readable neutral text, not a dark agent fill or one-pixel neutral border: 3px for ordinary actors and the existing 4px light / 3px dark agent treatment.
2. Before a run, after Reset and across mode changes, supplied routes are dashed in their sender's lane. Dashed—not grey—communicates pending; no route implies a successful call, hop label or token that was not reported.
3. Revealed routes are solid sender-lane strokes with matching arrowheads; grouped arrows represent their members without preempting an unshown refusal. Existing red/refusal and amber/hold states and accessible wording win over lane colors.
4. Desktop (1600×1000) and phone (375×812), light and dark, initial and a completed run preserve the readable fit, actor/route colors, collision avoidance, dragging, actor details, fit/reset and diagram resizing. Inspect screenshots and actual browser geometry; do not rely on CSS assertions alone.
5. Canonical `shared/agent-run` and the mock copy match for every changed kit file, and every pin matches its bytes. Tests/builds, local gates and independent exact-diff review precede publication. ID-JAG vendors only a resulting merged shared commit and separately proves its Mock/stubbed-Real flow.

## Unhappy paths
- An empty/no-graph run retains the explanatory empty state and invents no actors or edges.
- An unrevealed refused hop does not turn red before its evidence is revealed.
- Long actor names, a narrow canvas or a future grouped route do not clip or claim a verdict.
- Ordinary Details Topology retains its behavior; other Console panel colors are unchanged.

## Out of scope
A new graph layout, fit algorithm, color palette or diagram component; colored text/fills; editing a lab's vendored copy first; unrelated styling; live credentials or tenant configuration; deployment or a merge without owner approval.
