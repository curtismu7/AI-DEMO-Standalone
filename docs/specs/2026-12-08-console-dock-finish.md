# Console dock cap repair spec

**Status:** draft   **Owner:** curtismu7

## Goal
Remove the post-#1200 fixed Console dock height cap that conflicts with `2026-12-08-console-then-details.md`, while preserving a usable conversation, locally scrollable parked content, and the absolutely positioned **Jump to latest** control. Owner-approved browser-follow-up scope: put the Console scope on the persistent agent's existing `AgentRunLayout` host, because `AgentSlot` moves that host outside the page's `.console-view`; surrender the scope in Details.

## Acceptance criteria
1. The Console dock regression is run against current production CSS first and fails because `.agentcol__dock` still has a `max-height`.
2. The Console-scoped dock has no `max-height` or `overflow` declaration (the browser's default visible overflow retains Jump to latest), retains `position: relative`, and parked `.agentcol__beat` / `.agentcol__panel` content retains `max-height: calc(100dvh - 16rem); overflow-y: auto`.
3. A failing-first DOM regression proves that the mounted host carries Console scope and loses it in Details without remounting; component regressions cover tall approvals and stacked Chat. The shared mock-agent suite and production build pass. Canonical and mock-agent kit copies and their manifests match byte for byte.
4. Real Chromium checks at desktop and 375px show Send and Jump to latest hit targets, local scrolling of a tall approval, usable collapsed Chat, no stacked-panel overlap, and preserved Details behavior. Screenshots and geometry are retained outside the repository.
5. An independent reviewer receives the exact final diff and reports no unresolved correctness or regression findings. A replacement PR is draft, unmerged and undeployed.

## Unhappy paths
- A long or hostile approval must scroll in its own parked slot rather than clip Send, Jump to latest or the next stacked panel.
- A collapsed evidence workspace and a phone viewport must not reduce Chat below its existing minimums.
- With no pending approval, the dock must retain its existing compact layout; this repair adds no new state or behavior.

## Out of scope
Gateway-suite re-vendoring or PR changes, submodule pins, lab adoption, the separate signed-out Send-disabled presentation concern, live Real/tenant calls, deployment, or merging a PR.

## Protected / must not break
The persistent agent across Console and Details, Details' original layout and pop-out/fold skin, revealed-only evidence, the conversation minimum, and Jump to latest's visible overflow. Preserve every other agent's uncommitted work.

## Verification plan
Run the focused regression before and after the two-declaration CSS repair, then the full agent-run tests and mock production build sequentially (local fallback while the Air is unavailable). Exercise the mock with a deterministic tall parked approval in native Playwright Chromium at desktop and 375px, record screenshots and hit-target/overflow geometry, then request independent exact-diff review. No publication or deployment without the owner's explicit go-ahead.
