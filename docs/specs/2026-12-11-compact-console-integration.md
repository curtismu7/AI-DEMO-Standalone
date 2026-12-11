# Compact Console introduction integration spec

**Status:** agreed; implementation and verification in progress  **Owner:** curtismu7

## Goal
Integrate the approved #1330 introduction and Reset corrections onto the `main` that now contains #1331. A2A retains its approved separate navy disclosures; #1331's opt-in `promiseHeader` remains intact for its existing consumers, with no other-lab rollout.

## Acceptance criteria
1. `intro.compact` places More about A2A then How it works beside the title, Understand the APIs under the promise, four complete explanations behind How it works, and the complete API guide behind native disclosures. Phone retains work-first order and 44px controls.
2. `intro.promiseHeader` retains #1331's title, summary, combined guidance/API disclosure and banner behavior without delegating to the A2A compact layout.
3. Ordinary introductions and their empty-API generic fallback are unchanged. Compact Space activates once on keyup; Enter and noncompact disclosures remain native. The promise-header combined guide gets the corresponding regression coverage.
4. Reset/draft retention, `resizeDiagramOnLabReset: false`, complete idle greeting, robust pin diagnostics, and canonical/mock mirrors from #1330 remain intact.
5. New combined-head local gates, production build, exact-head CI, an independent execution-backed full-diff review, and desktop/phone production-browser checks pass before merge. Deploy only canonical A2A from merged `main`, then verify its lab-proxy URL.

## Unhappy paths
- Failed or rejected Reset retains the local run and selected words without submitting.
- Empty and omitted API arrays retain their mode-specific fallback contracts.
- Repeated Space cannot double-toggle; disclosure changes never submit or erase a draft.
- Narrow viewports cannot add horizontal overflow, hide the greeting, or reorder Chat below teaching.
- No change to Real configuration, protocol policy, sibling labs, unrelated containers, or palette tokens.

## Out of scope
No new introduction API or visual redesign, removal of #1331, fleet adoption, submodule update, Real-mode credential or tenant change.

## Verification
Focused failing-first integration tests plus the complete canonical serial gate and build on the fallback host if the Air is unavailable. Rebuild the existing isolated A2A candidate on port 7704 from merged integration code without touching canonical port 7700. Exercise mouse, Enter and complete Space keypresses on compact and promise disclosures, light/dark surfaces, overflow, greeting, height retention, drafts, and a Mock run; inspect screenshots. Fresh exact-diff approval and CI are required again. Post-merge gates and A2A integration/deployment verification follow only after merge.
