# Show Details spec

**Status:** local candidate verification passed; final-diff review and fresh CI required before merge

**Owner:** Curtis Muir

## Goal

Add the A2A lab's **Show details** action to the mock's dropdown. A presenter moves from the current Console run to a read-only Agent + Evidence page without rerunning a request or losing the conversation. This is a local static HTML adaptation, not a React import or production integration.

## Acceptance criteria (each one a runnable check)

1. **Lab tools → Show details** opens a page with an Agent summary, the current prompt/result, and Evidence containing **Sequence**, **Movie reel**, **Topology**, **Tokens**, and **Flow** tabs. The corresponding dropdown action becomes **Console view** and returns to the unchanged run.
2. Sequence expands each of the six returned hops into its explanation, API call, response, and claims; it preserves the existing illustrative evidence and PA 218 booking reference.
3. Movie reel replays the existing records with Play/Pause, step selection, and details, without sending another request. Topology displays the named actors and gateway; Tokens displays the illustrative unverified token chain; Flow explains the permit/deny decision.
4. Empty and unmatched-prompt states show no invented completed run. Denials preserve the refusal reason and unchanged booking, and no itinerary appears after refusal.
5. Keyboard tabs support Left/Right/Home/End, all buttons are labelled, and desktop/phone layouts have no page-level horizontal overflow in either theme.

## Unhappy paths (each needs a check too)

- No run / unmatched prompt: show the empty state and preserve the Console warning; no synthetic evidence.
- Repeated Show details / Console view: no duplicate request, timer, or conversation entry.
- Deny: reuse only the existing terminal refusal record; do not continue into successful hops.
- Movie reel: leaving the page stops its timer; reopening starts paused at the first record.
- Pending navigation: going to Diagram or Talk during a run does not cancel it; completion stays on the chosen destination and return shows the original single request and result, with Send/Step re-enabled.
- Actor Requests: each of the six returned records selects successfully with three populated evidence panes and no `undefined`; scope/chain refusals have no successful specialist claims, while registry refusal retains its exchanged token.
- Short viewport: automatic clamping does not persist over a saved larger height; growing the viewport restores it. Deliberate keyboard/pointer resizing still persists the new choice.
- Presenter Talk: drag, resize, second-window pop-out, return and Close leave the run unchanged.

## Out of scope

Real-mode calls, credentials, dependencies, changing preset results, live token verification, or production framework migration.

## Protected / must not break

Four-column responsive Console, diagram and actor request inspector, keyboard/pointer resizing and persistence, both themes, main/floating Talk track, and existing unmatched-input behavior.

## Verification plan

Run inline-module `node --check`, all three local Node test files, `python3 agent-ui-mocks/show-details.playwright.py`, and `git diff --check`. In Chromium at 1920, 1050, 390 and 320px, test permitted, denied, pending and empty/unmatched runs; every evidence tab; keyboard/history navigation; return-state preservation; explicitly selected Light/Dark themes; evidence width; overflow; and page errors. Inspect desktop and phone screenshots. **14/14 Node tests passed locally and on the Air** after syncing only the seven dependency-free source/test files; the standard `air-test` wrapper cannot run this package-less repository root. The maintained Chromium suite passed **443/443**, including continuous diagram pointer dragging and rejected stale specialist-token responses on scope/chain refusals. The prior 434-check run covered the earlier candidate on the current candidate, including keyboard-selected phone tabs scrolling fully into view. Inline-module `node --check` and `git diff --check` are required after the exact final source is staged; the earlier 258-check result applies only to the earlier revision. Independent final-diff review and fresh CI on the resulting commit remain merge gates. The owner authorized a focused PR/merge and local-preview deployment; no lab, tenant or cluster deployment is included.
