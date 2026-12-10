# Console diagram lane-color repair spec

**Status:** agreed (owner: "it has no color border on boxes nor color lines, which should be in our diagram standard", 2026-12-09) — **Owner:** curtismu7

## Goal
The shared Console request-flow diagram must follow the established diagram palette: every actor has its lane-colored outline and every route its sender's lane stroke. Apply the already-merged #1236 readable fit without a competing layout implementation.

**Agreed scope addition (owner: "it is not filling in the prompt like a user would type it, and then autosubmitting", 2026-12-09):** a Console preset must visibly fill the actual chat input and then automatically submit that exact text through the existing composer Send path. The narrow-screen stacking of Preset prompts is expected, so the standard panel order does not change.

**Exact-diff review additions (2026-12-09):** if a supplied static graph cannot represent every recorded run hop, derive all evidence routes from the hops while retaining its actor identities and descriptions; an empty run retains the neutral supplied graph. An evidence hold that arrives during the 600 ms fill cancels automatic Send without erasing its draft, and blocks ordinary typed Send without hiding ordinary send-busy state. Clearing the hold does not re-arm the cancelled request. These are evidence-preservation and gating repairs, not a layout or palette change.

Unhappy paths: an unmatched hop must not disappear from route labels or actor passports. A refused repeated route keeps its red denial and every revealed request/response. A held composer explains the outstanding approval, accepts neither preset nor native submission, and never resubmits when the hold is answered.
## Acceptance criteria
1. A regression test fails against the pre-fix Console styling and edge data. Actor outlines use the existing lane palette with readable neutral text, not a dark agent fill or one-pixel neutral border: 3px for ordinary actors and the existing 4px light / 3px dark agent treatment.
2. Before a run, after Reset and across mode changes, supplied routes are dashed in their sender's lane. Dashed—not grey—communicates pending; no route implies a successful call, hop label or token that was not reported.
3. Revealed routes are solid sender-lane strokes with matching arrowheads; grouped arrows represent their members without preempting an unshown refusal. Existing red/refusal and amber/hold states and accessible wording win over lane colors.
4. Desktop (1600×1000) and phone (375×812), light and dark, initial and a completed run preserve the readable fit, actor/route colors, collision avoidance, dragging, actor details, fit/reset and diagram resizing. Inspect screenshots and actual browser geometry; do not rely on CSS assertions alone.
5. Canonical `shared/agent-run` and the mock copy match for every changed kit file, and every pin matches its bytes. Tests/builds, local gates and independent exact-diff review precede publication. ID-JAG vendors only a resulting merged shared commit and separately proves its Mock/stubbed-Real flow.
6. A preset fills the visible, focused composer before sending, holds the exact controlled text for the standard agent's existing 600ms fill interval, then submits that same text exactly once. The lab's existing engine records the request and clears or restores the field on success/failure as before. Tests must fail against the direct `onAsk` bypass.
7. Editing the filled prompt cancels automatic submit; Reset/unmount clears a pending preset; busy/held presets remain blocked. A press or view switch cannot create a stale or duplicate submission. Production-browser checks observe the filled field before the request, not only the cleared aftermath.

## Integrated verification — 2026-12-09

The final diff includes main's lane-color and short-window fixes plus this preset correction. Independent exact-diff review found no concrete correctness or regression findings; its static-review limitations are covered by these observed checks.

- Focused component tests: **211/211** across Console mock, Console views, agent moves and chat controls.
- Complete mock suite: **1,181/1,181 across 47 files**. Shared suite: **384/384**. Source/mirror/pin contracts: **9/9**; all **63** pin entries and canonical/mock byte comparisons pass.
- Production build: **581 modules**. The committed-history Gitleaks scan found no leaks; a broader directory scan's lone pre-existing fixture finding was outside this change.
- Fresh production-browser checks passed in desktop/phone and light/dark: exact composer text visible at **14–18 ms**, one Send at **637–648 ms**, with editing, switching and Reset cancellation, no page errors or horizontal overflow. Screenshots were inspected for both layout families.

Publication still requires green CI and merge under the existing owner authorization. Runner consumption must use resulting canonical main bytes, never this worktree address.

## Unhappy paths
- An empty/no-graph run retains the explanatory empty state and invents no actors or edges.
- An unrevealed refused hop does not turn red before its evidence is revealed.
- Long actor names, a narrow canvas or a future grouped route do not clip or claim a verdict.
- Ordinary Details Topology retains its behavior; other Console panel colors are unchanged.
- An interrupted preset, a busy/held run and repeated native presses must not send stale or duplicate protocol requests; a failed request retains its existing failed draft.

## Out of scope
A new graph layout, fit algorithm, color palette or diagram component; colored text/fills; editing a lab's vendored copy first; unrelated styling; live credentials or tenant configuration; deployment or a merge without owner approval.
