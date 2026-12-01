# Shared Story phone placement and accessibility repair

**Date:** 2026-12-01  **Branch:** `fix/story-a11y-hmlab`  **Stakes:** Tier 2, canonical mock/shared code only. **PR:** draft; no merge, owner gate or app sweep.

## What and for whom

Repair the shared defects independently reproduced in the HITL phone/a11y review, so every lab using the canonical components gets a working default Story at 390×844 and valid, readable controls/evidence. The supplied `sample_pick` screenshot shows the pinned bubble and bottom rail covering the PRIVILEGE control; the existing evidence is `/private/var/folders/mr/z8wwjmr13c30csw2p9btb1q00000gp/T/opencode/hmlab-b11-story-phone-final/03-sample_pick.png`.

The scoped shared fixes are:

1. Story mobile bubble placement and reduced-motion CSS. Rectangles, fixed positioning and scrolling must agree. The target is scrolled/focused as needed and the bubble/rail/spotlight fit without obscuring it. Desktop/video geometry, targets and all controls remain intact; no HITL-only override or host layout redesign.
2. StepperBar `Prev`: restore the historical `aria-label="Previous step"` removed by 21e38bf1; that older wording does not contain the visible `Prev`. Remove the redundant override and assert `Prev` is both the visible and accessible name.
3. MovieReel: keep its existing title in the accessible label and restore a separate visible narrative so `title={h.narrative || h.title}` is no longer the only place narrative text appears. Do not change its current `aria-label`; title and narrative are separate text, making the explicit label insufficient for WCAG 2.5.3.
4. Invalid `aria-label` on RunObservability's static summary spans, preserving visible text and meaning.
5. Populated TokenReel badge/receipt contrast is **app-owned and OPEN**: evidence contains three HITL `.tag.tag--mock`, five TokenReel `<dt>` terms and two `.reel__note` nodes. There is no canonical `TokenReel` in `shared/`; do not change unrelated MovieReel colors or HITL files.

## Acceptance criteria

- New focused tests fail against the pre-fix canonical sources for the actual behavior/labels, not only for incidental style/font properties. Existing tests continue to pass.
- Story mobile tests exercise target, bubble, rail and spotlight rectangles and clickability; reduced-motion rules do not override `.story-defer` downstream styles on narrow screens.
- A mock/component real-browser check at 390×844 clicks the target normally, verifies it was neither hidden nor disabled, and confirms bubble/bar/spotlight do not intersect the target. Desktop placement is checked for no regression. Browser screenshots and console/a11y results are recorded in the PR.
- StepperBar, MovieReel and RunObservability tests assert exact old/new accessible names and roles, plus visible MovieReel narrative content. The ten app-owned TokenReel contrast nodes remain explicitly OPEN with their source evidence; this PR makes no color-improvement claim.
- `NEW-UI-2-SWEEP.md` §5 is not started. Only canonical sources/tests and the directly affected mock pins or required package pins are changed; every re-pin is recorded.
- Add minimal standard guidance near existing §11.9, preserving acceptance gates and adding verification plus an unhappy path. The PR records the local gate and Air/CI results, independent review of the actual diff, unresolved owner/app findings and all limitations. Update only the HITL row in `~/Development/UI-STANDARD-STATUS.md`, immediately after re-reading it.

## Unhappy paths and non-goals

- A missing or unmeasurable target must retain the existing skip behavior; a scroll/click rejection must not enable Playwright `force`, remove an overlay, hide a target/control or claim a pass.
- If all non-overlapping bubble placements cannot fit, use the nearest fully visible placement and keep the rail out of the target; report any residual intersection as a failure rather than weakening geometry assertions.
- If a reported component is app-owned or the canonical colors already pass, leave that item OPEN for its owner/builder with exact evidence. No cosmetic/lab-specific fixes and no visual owner approval implied.
- No new dependencies, real provider calls/config copies/credentials, changes to #97's server/files, forced merges, force-push or attribution. No deployment, container, shelf restart or owner process changes.

## Verification plan and done

Run red/green focused tests and the mock suite locally, attempt the required heavier suite via `air-test` once (document fallback), run a real Chromium browser against only our owned/mock component harness or the untouched existing safe HITL server, and stop any owned server by its unique PID. Obtain independent review of `git diff` through the harness subagent facility. Commit explicit files as `curtismu7`, push without force and open a DRAFT PR containing commands/results and unresolved findings. Done means the acceptance criteria are evidenced and the shared PR/status row exist; it does not mean merged, rolled out, or that every #97 finding is fixed.
