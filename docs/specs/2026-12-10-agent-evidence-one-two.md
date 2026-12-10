# Agent + Evidence 1:2 layout and sign-in recovery spec

**Status:** implemented, independently reviewed and all final gates passed  **Owner:** curtismu7, 2026-12-10  **Tier:** 2

## Goal
On the desktop Agent + Evidence page, Evidence gets twice the Agent's default width, and Agent uses a useful viewport-height panel instead of its content alone. A prompt that needs sign-in must explain that in its reply and offer an action that opens the lab's pi.flow sign-in modal.

## Acceptance criteria
1. With no saved width, the desktop AgentRunLayout measures its work area's content width excluding the inter-column gap and gives Agent one third, clamped to the existing 320–760px limits. At 1468px of work width with a 12px gap, Agent is 485px and Evidence receives the remaining 971px (rounding aside). Saved widths still clamp and restore normally, and Reset restores the ratio.
2. An ordinary docked desktop Agent panel fills at most the viewport minus its existing edge margins. Only its transcript scrolls; the composer and approval dock remain visible. Floating, own-window and Console layouts retain their size rules. Below 900px the existing stacked Evidence-before-Agent reading order and natural height remain.
3. The standard documents that a prompt sent while signed out returns an explanatory agent reply with a **Sign in** action wired to the same pi.flow modal as the header. It never silently drops the run and never introduces a redirect login. Mock may use its supported simulated sign-in.
4. Real Chromium exercise at desktop and phone sizes, light and dark, checks empty and populated transcripts, no horizontal overflow, the composer, viewport ratio and manual resize/reset. Screenshots are inspected. Existing component/layout tests and the repository's scope-appropriate gates run sequentially because the Air is unavailable.

## Unhappy paths
- Small desktop: Agent retains its 320px minimum; wide screens: Agent caps at 760px. Either limit can intentionally break the exact 1:2 ratio.
- Saved narrow/wide widths: keep the visitor's choice and re-clamp on resize.
- Short viewport: the panel stays bounded by the available viewport; its transcript takes the remaining space.
- Signed out: the returned message and sign-in action remain keyboard-accessible; no automatic retry occurs after authentication.
- Floating or own-window Agent: existing explicit dimension and viewport bounds win.

## Out of scope
No lab re-vendor, submodule pin, deployment, live tenant/Recognize/PingOne call, new sign-in client, automatic replay after sign-in, or change to Console's independent grid.

## Protected / must not break
Agent mounting, chat/run continuity, approval behavior, prompt fill/send, manually saved widths, float/pop-out and keyboard resize; phone reading order and Console geometry; pi.flow-only human sign-in.

## Verification plan
Failing-first placement and layout contract checks, shared mock component tests/build, scoped style/pin checks, real Chromium screenshots and measured geometry, independent exact-diff review, then a normal curtismu7 draft PR and exact-head CI. No merge or deployment without the owner's later explicit approval.

## Verification record
- Failing-first placement/layout regressions: 7 failed, 46 passed before the implementation. After the exact-ratio formula and all review fixes, the final complete mock suite passes 47 files / 1,206 tests. The final production Vite build passes; its existing chunk-size warning remains. An intervening suite run under concurrent local load timed out one unrelated route-fit test, which passes in isolation and in this final complete run.
- Real CSS/pin/byte synchronization checks pass 7/7. The final repository-wide `node --test test/*.test.mjs` on the exact implementation passes 654 / skips 1 / fails 0 (297.9 seconds). The skip is the absent `ping-shared` submodule. An earlier full run under concurrent local test load failed one timing-sensitive `agent-standard` case (653 pass / 1 fail / 1 skip); its direct rerun passed in isolation before this final clean gate. The Air was unavailable, so verification ran locally and sequentially apart from that overlapped diagnostic run; no dependency or lockfile changed.
- Chromium: 32 checks pass with no page errors at desktop and phone sizes in light/dark, with empty/populated transcripts, saved manual width/reload/Reset, float/pop-out/fold, composer access and no horizontal overflow. Ordinary desktop measures 503px Agent / 1005px Evidence at 1600×1000 and 396px / 792px at 1280×800. Explicit desktop and phone assertions confirm the computed 12px work-area gap; the phone assertion failed before the fixture was synchronized with the follow-up review fix and passed afterward. The 760px cap is exercised at a wider viewport with only the fixture's frame widened in browser state. At a short viewport the composer becomes visible through normal sticky-page scrolling; this is the existing navigation behavior, not an additional geometry change.
- Independent review found a blocked-pop-up flex-wrap regression and incomplete cap wording. Both are fixed: the notice takes a full row while Agent/Evidence remain side by side below it, and docs acknowledge both 320px and 760px caps. Follow-up review found the two-column class scoping had removed the gap on phone, floating and popped-out layouts; `.work` now owns the gap token in every placement, with explicit browser geometry assertions. A new Console predicate regression test first failed under the harness's default narrow setting, was given an explicit desktop media response, then caught Console itself carrying the two-column class. The predicate now requires Details as well as a wide dock. The exact formula replaces the truncated-percentage compensation, avoiding gap-dependent rounding drift. The final independent review of these fixes reported no concrete regressions.
- Evidence lives outside the repo: `/private/var/folders/mr/z8wwjmr13c30csw2p9btb1q00000gp/T/opencode/agent-one-two-browser.py`, `agent-one-two-browser-report.json` and seven inspected screenshots (`agent-one-two-*`).
- Remaining boundaries: prompt-picker fleet findings are source/container provenance/HTTP-probe observations, not fleet browser certification. This layout fixture has no standard picker; component tests supply the 600ms/single-submit evidence. The mock has no lab-specific pi.flow recovery flow, so the documented response-level Sign-in modal requirement was not runtime-verified here. No live tenant/Recognize calls, lab re-vendors, submodule edits, deployments or unrelated container changes occurred.
