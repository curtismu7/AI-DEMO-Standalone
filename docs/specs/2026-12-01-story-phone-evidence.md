# Compact Story evidence captions

**Status:** exact-head source review and applicable CI passed; production evidence ready for separate owner visual approval. **Owner:** curtismu7. **Tier:** 2.

## Goal
On a phone, keep a Story's entire caption readable without covering a small evidence element its narration describes, or the Story controls. Small evidence means a non-interactive target at most 120 CSS px tall, measured on each redraw; taller informational panels and native controls are not reclassified as evidence. Reuse the renderer's existing keyboard-scrollable reading-card presentation; do not add a lab-private placement API. This repairs production intersections rejected in HITL's visual review and does not request release authorization.

## Acceptance criteria
1. A new centered-phone regression with a small evidence target between the proof strip and Story bar fails without the source repair. After repair, measured paragraphs, highlight, and Story bar have zero intersection.
2. The constrained caption is a focusable named region containing every original title, paragraph, and fact line. End/Home/arrow keyboard reading and focus/scroll-position preservation use the existing mechanism.
3. Desktop and non-follow/video captions remain unclipped. Ordinary actionable-phone prompts retain their existing press-target geometry. A disconnected target remains absence, never `scrollIntoView` failure.
4. Complete canonical Story tests pass. HITL re-vendors the exact committed files and has a matching pin. Its production Mock 390×844 walk verifies held request, push, approval receipt, and block reason through normal controls, including both original push/approve caption beats.
5. Populated observability axe has no prohibited lane labels. No success claim substitutes for a fresh production screenshot/geometry inspection or the owner's visual approval.

## Unhappy paths
- An evidence element whose card, highlight, and controls cannot coexist must receive a bounded readable card, not have narration removed, controls force-clicked, or layout resized outside the phone branch.
- If the available card band is under 100 CSS px, retain the existing renderer path and report the limitation rather than invent a generic anchor or conceal the residual. At 390×300, a 134px proof strip and 49px Story bar leave only a 117px fact band: an isolated Chromium fixture verifies its 85px fact sits at 150px, while the existing caption has insufficient band and still overlaps that fact. This is an explicit remaining ultra-short-viewport limitation, not a claim of full caption/evidence clearance.
- A missing/disconnected evidence target must leave placement unchanged and safe. A viewport resize after Story construction must read live geometry.

## Out of scope
No Real/tenant run, recording, deployment, Docker publication, submodule pin, fleet re-vendor sweep, privileged policy change, or unrelated canonical work. No merge is authorized. Existing unrelated canonical #865 remains unchanged. Safari, real-device, native-fullscreen, and screen-reader approval require their own evidence.

## Protected / must not break
Caption wording and beats, ordinary controls and style ownership, A7 `CallLine`/`.ev-call` wrapping, desktop/Real behavior, run/public APIs, exact shared-file pins, and both Story Exit/Escape and Back controls.

## Verification plan
Failing-first canonical regression and matching complete Story suite; HITL focused wiring/Story/observability tests, production build and pin; isolated local Mock production browser matrix with screenshots, zero measured intersections, expected designed holds and ordinary actions. Independent exact-diff review and GitHub CI precede any owner approval request. Any later merge/release step is a separate owner decision.

## Boundary follow-up (added after owner visual review)
A newly discovered phone `sample_boundary` defect was outside the placement math: the fixed approval sheet reopens over `[data-testid=block]` at the boundary beat, so ordinary scrolling cannot expose the narrated reason. The minimal fix is shared-engine await (`await host.send(s)` in Play) + a HITL `before` hook on the Mock-phone boundary caption that clicks the dialog's own Dismiss, after the engine's existing run-done wait completes. Desktop and Real boundary steps keep their prior behavior; captions and recorder are unchanged. Failing-first tests: one canonical engine test (`Play waits for an async press action before advancing`), two HITL wiring tests (phone-only `before`, awaitable boundary press). The new canonical engine bytes are re-vendored into `agent-ui-mocks/web/src/story/` and `hitl-mfa-lab-LAB-wt/final-ui-pilot/web/src/story/` with pins regenerated; mock `agent-ui-mocks-vendored.test.mjs` confirms byte sync. The exact-head review also found that Next or Back during the awaited send could advance a second time. The hold now carries its generation and, after the send, requires the same generation and unpaused playing state before advancing. A failing-first regression covers Pause, manual input, Next, and Back.

Final canonical head `63a1f4858816f917671c621f61ec7cb93595e851` has an independent no-findings source review. CI run `46821530999` passes test, mocks, gh-labs-drift, lab-proxy-config, forbidden-strings, and gitleaks; unrelated fleet ui-patterns remains red. Complete verification is **105 canonical Story**, **438 root passes/1 skip** on the focused root run, **618 passes/1 skip** on the completed root-plus-scripts run, and **511 mock** tests plus both production builds, with local fallback disclosed. A targeted ordinary Play production walk reaches the boundary, pauses through its own control, dismisses the fixed sheet using its ordinary Dismiss, and leaves the block reason fully visible with zero caption intersection; the complete manual phone and desktop walks each finish 10 bubbles/4 slides. Exact scratch record: `boundary-play-final/report.json` and `boundary-play-paused.png`, including the keyboard-scrolled concluding caption frame. Owner visual approval is still pending; these checks do not waive it.
