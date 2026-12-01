# A7/A8: recorded API call lines and an agent fold/full-screen frame

**Status:** one-page implementation spec, 2026-12-01. Tier 2 shared-component work for `docs/NEW-UI-0-BUILD-COMPONENTS.md`, A7 and A8. Build once in `shared/`; do not convert a lab, re-vendor the fleet, change a tenant, or merge this work.

## What and for whom

Builders and adopters of standalone agent-run labs need the final-UI treatment of the existing evidence without interpreting or embellishing a run. A7 supplies one small recorded-call line wherever the shared UI discusses a hop. A8 lets an agent-run reader recover the evidence width or inspect one view/detail in-page while retaining live agent state.

Reuse the existing components, tokens, language, Story/takes DOM, test IDs and Flow state. These are extensions to the established final UI, not a new visual direction.

## Acceptance criteria

### A7 — recorded call lines

- Add `shared/evidence/calls.js` and `CallLine.jsx`, with `StepDetailPanel`, `SequenceView`, `MovieReel`, the `EvidenceColumn` call bar and the `AgentColumn` tool row using that one component/derivation. Add it to a shared run-record API-call column only where shared code owns such a column; otherwise record N/A.
- Derive the label from recorded request data only. Prefer `{ method, url }`; for textual requests, prefer a first line matching an HTTP method plus `/path`, otherwise display the supplied text as-is. Do not infer calls from narrative, construct hosts, invent status, or read live provider/config state.
- Handle absent and `{}` requests distinctly from text/object evidence; `{}` reads **No recorded request**. Redact secret headers and sensitive JSON/form/URL values (including `code_verifier`) with a placeholder in lines, detail records and copied output. Apply the same recursive scrub to serialized strings nested in objects/arrays; retain benign recorded token values. Render only valid recorded integer HTTP statuses 100–599. Wrap long URLs, retain textual 4xx status and danger/warn tone, and keep the selected hop's fact available in the reel.
- Support explicit `answers: <n>` reverse pairing. Without it, pair only a reverse hop between the same two actors when exactly one outstanding same-actor call fits. Never pair an ambiguous call, self-hop, unrelated actor, unrelated path or narrative-only match. Gap-only adjacent requests remain unpaired.
- Keep Sequence as the default, one evidence view at a time, and all current public props/test IDs. Mocks copies are produced byte-for-byte by script, not edited directly.
- Add independent A7 behaviour tests, pin/README updates and focused CSS/pin/synchronization checks. Existing evidence tests owned by another builder remain untouched. A recorded `turn.call` outranks the singleton inspector fallback so older answers keep their own tool request; compact method/path text wraps (`overflow-wrap: anywhere; word-break: break-word; white-space: pre-wrap`) rather than clipping. Browser follow-up exposed both defects; their narrow reproductions do not change other layout rules.

### A8 — agent fold and in-page full screen

- `AgentRunLayout` folds by default with no prop, using an accessible `AgentColumn` header control. Folding hides but never unmounts its run/completes/composer state. The evidence grid reflows without browser Fullscreen API.
- Any hold/approval opens the agent column. `Answer` both opens it and focuses the actual decisive approval control; ordinary sends/evidence selection do not unfold. Closing a fold or full screen restores focus to its invoking control where possible.
- Sequence/reel/topology/tokens/flow script and details inspect in-page with one reusable `FullScreen` frame. Include the Details switch in full screen; keep the ordinary selected detail below other views. A selected detail is shown beside the view from 1000px, below it below 1000px. Story exits via the existing `story:view` event and opens the agent; `active={false}` exits on a tab change.
- The frame has a dialog name, close control and a focus trap; Tab/Shift+Tab wrap, Escape closes it, and background content is inert with a no-native-inert fallback. An open select/pop-up/dialog dismisses itself first, not the frame. No full-screen nesting or browser fullscreen.
- Preserve Story, takes, Flow positions and run tokens. Do not change Story/takes DOM or use story CSS beyond the existing layout. Flow must remeasure on return without replacing stored node positions. Cancel/drag geometry has no new unsanctioned animation or positional CSS animation.
- Touch 44px targets, long labels/URLs wrap or scroll appropriately, no horizontal page scroll, and tokens only. No font below 13px, color literals or uppercase transform.

## Unhappy paths

Missing/empty/text request; placeholders and secrets; explicit missing answer; competing possible answers; 4xx; long and foreign-language URLs; no selected hop; empty view; fold while a run continues; hold while folded; already-open frame followed by hold; Escape while an inner pop-up/select is open; focus-invoker removed; missing `inert`; tab/Shift+Tab at both ends; reduced motion; narrow and wide layouts; Flow moved boxes.

## Tests and evidence

First add focused failing tests, then implement. Run A7 and A8 tests separately; preserve unrelated builder tests. Use existing harness dependencies (no install/new dependency). Deferred heavy full-suite/build commands stay explicitly NOT RUN while local load exceeds 60 and the Air is unreachable. Never describe those as passed.

Before this PR can be accepted: browser-check the real copied mocks at 1600, 1280, 900, 768 and 375, light/dark, keyboard and reduced motion where available. Inspect screenshots and record measured layout, A7 data cases, A8 focus/inert/hold/takes/Flow cases. Applicable but unreached checks are NOT VERIFIED, not N/A. Full mock review, independent exact base-to-head diff review and lab conversion/re-vendor/gate work remain outside this implementation claim.

Browser-defect follow-up (2026-12-01): direct `ToolCallLine`/`AgentColumn` derivation now consumes an optional per-turn `call` record rather than giving every artifact the latest selected inspector hop; unassociated newest-turn fallback is explicitly bounded. `ChatMock` retains the actual request **to** MCP per answer. Compact call lines retain method/path with narrow-safe wrapping. Both exact per-turn and compact CSS regressions failed before their fixes.

Latest implementation results (2026-12-01, exact-head review pending): final complete mock suite **21 files / 492 tests passed**, including all A7/A8/Flow/evidence regressions. CSS, both regenerated pin guards, CSS-filter guard and byte-for-byte canonical-mock synchronization **10/10 passed**; `git diff --check` is clean. The protected `shared/evidence/evidence.test.jsx` remains unchanged. The separate a11y builder's later `MovieReel.jsx`/`evidence.css` narrative and accessible-name work must survive a subsequent narrow merge.

This follow-up adds no payload serialization: recursive redaction handles JSON embedded in objects/arrays and escaped JSON strings, including escaped `Authorization` and `code_verifier`, while preserving outer whitespace and benign recorded `access_token`, `actor_token` and `subject_token`. A direct six-level JSON-string redaction benchmark took 7 ms for a 48,277-byte controlled fixture in Chromium; the redundant JSON-decoding branches were removed. Strict status tokens, null-safe pairing, newest-only inspector fallback and controlled Topology positions have direct regressions; same-cast replay preserves Topology positions while a changed cast or `runKey` intentionally recomputes layout and dragged nodes determine connector geometry.

Chromium verification on the final implementation is **152/152 passed** (149 primary + 3 supplemental), with screenshots inspected at desktop, laptop, 900px, tablet, 375px and in Topology. It covers 1600, 1280, 900, 768 and 375 widths in light/dark; reduced motion, keyboard/focus/inert, full-screen and overflow behavior; live-call association and two consecutive narrative-only replies without inherited calls; the real shared `JsonPane` and `CopyButton` clipboard with six nested escaped JSON levels; malformed/valid recorded statuses; and actual Topology mouse dragging, selection, full-screen refit, container resizing and return. Evidence: `a7-a8-browser-final7.log`, `a7-a8-review-artifacts/report.json` and screenshots in the same review-artifacts scratch directory. A six-level redaction case leaves no controlled secret in displayed or copied output while retaining benign recorded token values.

The OS-native select popup is not opened or automated: DOM code cannot reliably observe its Escape timing, so only focused closed-select behavior is claimed. Production build is **NOT RUN** (Air unreachable; local load above 60). Independent exact-patch review remains **NOT VERIFIED**. The browser Fullscreen API is intentionally not used. The unrelated fleet-wide `ui-patterns` P10/T5/S1/V1 CI drift remains outside this patch; no earlier CI result is represented as acceptance of this head.

Earlier baseline: A7 `callLine.test.jsx` and protected `evidence.test.jsx` **43/43 passed**; A8 `fullScreen.test.jsx`, `agent-run.test.jsx`, `beat.test.jsx` and `evidenceColumn.test.jsx` **189/189 passed**. Direct `AgentColumn` usage retains its expanded default; `AgentRunLayout` alone opts into the standard initially-folded default. The reel frame button remains unchanged—including its exact text—and the recorded call line appears separately in its tile. Unrelated CI items remain Cedar PR #38's FlowView spacing expectation, the canonical app-owned a11y contrast gap and pre-existing portal UI-pattern drift; this PR does not modify those areas.

## Scope and non-goals

Only `shared/evidence`, `shared/agent-run`, their CSS/README/pins/new tests, canonical mock script/copies, this spec and necessary A7/A8 mock fixture controls. No lab modification/conversion, external credentials, visual approval, app deployment, browser fullscreen, standard-owner decision rewrite, or fleet sweep. Leave unrelated Story/a11y/run-observability files and other builders' worktrees alone.
