# Show Details spec

**Status:** built and verified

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

## Out of scope

Real-mode calls, credentials, dependencies, changing preset results, live token verification, or production framework migration.

## Protected / must not break

Four-column responsive Console, diagram and actor request inspector, keyboard/pointer resizing and persistence, both themes, main/floating Talk track, and existing unmatched-input behavior.

## Verification plan

Run inline-module `node --check`, all three local Node test files, `python3 agent-ui-mocks/show-details.playwright.py`, and `git diff --check`. In Chromium at 1920, 1050, 390 and 320px, test permitted, denied, pending and empty/unmatched runs; every evidence tab; keyboard/history navigation; return-state preservation; explicitly selected Light/Dark themes; evidence width; overflow; and page errors. Inspect desktop and phone screenshots. **Latest result: 258 checks passed.** The owner authorized a focused PR/merge and local-preview deployment; no lab, tenant or cluster deployment is included.
