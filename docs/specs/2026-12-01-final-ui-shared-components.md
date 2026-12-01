# Final UI shared components spec

**Status:** draft **Owner:** curtismu7

## Goal
Build the missing approved final-UI primitives in the meta repository so a lab can adopt Flow, docked human decisions, diagram controls, shared messages, shared story scenes and honest live-run indicators.

The governing specification is `docs/specs/2026-11-29-final-ui-standard.md` (including the binding decisions in `docs/final-ui-standard/BUILD-MAP.md`). Follow `docs/NEW-UI-0-BUILD-COMPONENTS.md`; change no app, lab, tenant or deployment.

## Acceptance criteria (each one a runnable check)
1. A1: shared data-attributed status chips, notices, verdicts, cards, fields, data states, and token-based control styles match the approved examples. `node --test test/standalone-ui-components.test.mjs test/palette-contrast.test.mjs test/standalone-ui-structure.test.mjs` passes.
2. A2: Flow is an opt-in fifth view, defaults remain unchanged, playback is tied to revealed hops, and cancellation and reduced motion leave a correct static diagram. `agent-ui-mocks/web` vitest tests cover the selectors, hold/replay behavior and cleanup.
3. A3: the chat keeps a single approval container across phases, manages focus, blocks duplicate submission, reports failure honestly and expires a receipt as Lapsed. `motion` is pinned to exactly 14.14.0 and used only by the shared animation package.
4. A4: shared diagram controls provide an accessible toolbar, step navigation, speed, pause/play, and reset that cancels animation and restores positions. Tests cover boundaries and terminal hops.
5. A5: all test harness copies are byte-for-byte equal to shared files; every changed package has a regenerated pin, README and pin test. J1 and the new motion checker accept valid fixtures and reject violations.
6. A6: shared story scenes expose an optional `runHops` host contract, scroll-safe live spotlight, header-offset indicator and chapter navigation; cleanup restores the page. `node --test shared/story/*.test.mjs` and the mocks' Story tests pass.
7. Aggregate check: `node --test test/*.test.mjs scripts/*.test.mjs` and `node --test shared/*/*.test.mjs` complete; a failure already present on main is recorded separately, not hidden.
8. Browser: the mocks and shared examples run at 1600, 1280, 900, 768 and 375 pixels in light and dark; keyboard, reduced motion, long names and empty states are inspected. No lab is run in Real mode.

## Unhappy paths (each needs a check too)
- No hops, unknown actors, self hops, terminal or unanswered holds, duplicate commands, failed approvals and stale async responses.
- Missing or late SVG paths, drag during drawing, reset, unmount and a new run cancel without leftover inline styles.
- Invalid expiry, expired countdown, failed polling, malformed configuration, closed cards and storage failures preserve the correct state and focus.
- Missing `runHops`, host exceptions, missing targets and `prefers-reduced-motion` leave no overlay or stray page styles.

## Out of scope
- Any change to `standalone/`, including `coding-agents-LAB`, fleet re-vendoring, Real calls, tenant or secrets.
- Changes to `shared/top-menu`, the Mode control, existing test ids, video recorders or video-only effects.
- Tailwind, shadcn, Radix, lucide, speculative features or owner-open questions outside the approved contract.

## How we will know we are done
Tests for each behavior fail before implementation and pass afterward; mutation checks verify they detect regressions. The draft PR contains the real test counts, baseline failures, browser evidence and component differences; independent review receives the actual diff. No merge.
