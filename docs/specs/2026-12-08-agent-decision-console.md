# Agent + Decision Console spec

> **Do not build this page's layout. Current standard (owner, 2026-12-08):** every lab opens on the **Console**; **Show details** opens **Agent + Evidence** (`docs/specs/2026-12-08-console-then-details.md`). Where this page says otherwise about layout, the standard wins.

**Status:** agreed by owner 2026-12-08 ("Agent based, and using our Decision"; "keep the detail but fix the UI"). **Owner:** curtismu7. Supersedes the four-column/diagram emphasis of criterion 29, not criteria 24–28.

## Goal
Make the default Console a calm agent-led workspace: the shared Agent and the shared Decision are primary. The complete Agent + Evidence Details view remains available without behavioral or visual modification. This changes the shared kit and Poppy, not a Poppy-only interpretation.

## Acceptance criteria (runnable checks)
1. Console renders one persistent AgentColumn beside a Decision panel using the same decision record and shared verdict rendering as Details. Empty runs show no verdict; PERMIT/DENY/other outcomes retain their existing words, styles and explanation; a decision awaiting reveal cannot appear early.
2. Prompts are available within the Agent workspace or a collapsed supporting panel, never a permanent competing fourth column. Agent Activity and Token chain are collapsed supporting evidence below Agent + Decision and reveal only already-shown hops. Existing inline expansion, pop-outs, mask behavior, no-token and no-run states remain.
3. View switches preserve the same mounted agent, draft, conversation, selected hop and reveal. They send no new run request. Start over, Step, Story, mode honesty and Real wiring continue unchanged.
4. The full Details (Agent + Evidence) and Classic trees and styles are not changed by the new default layout. Console CSS is scoped to `.console-view`.
5. The large request-flow diagram and four equal columns are not the default hierarchy. At 1600px Agent and Decision lead; at 375px they stack in that order; light/dark and long text do not overflow the page.
6. Poppy supplies the same `decision` object to Console that it supplies to its current Details EvidenceColumn. Mock and stubbed Real run tests continue to pass.

## Unhappy paths (each needs a check)
- No run or no decision: honest starter, no fabricated outcome or token.
- Refusal/error and hold: existing shared outcome/reason is shown, supporting evidence remains behind its control.
- Masked/unreadable/no tokens: existing truthful fallback; no client-secret or raw-token inference.
- Repeated view/prompt interaction: no remount, replay, duplicate POST or hidden decision reset.
- Long labels/JSON and narrow screens: contained in panels without body overflow.

## Out of scope
A new lab-owned Console, changes to full Details or ai-policies' Decision component, backend/protocol work, extra external requests, live Real tests, deploys, merges or submodule pins.

## Protected / must not break
Authorization and reveal order; mock/real mode honesty; masking; approval and holds; Start over; Story and Classic; all current shared evidence controls; existing uncommitted work in other worktrees.

## Verification plan
Focused canonical and Poppy regression tests red/green, full test/build/doctor/pin/standards/security gates, bounded 1600/375 light/dark Chromium checks for starter/allowed/refusal/long response, and independent exact-diff review. Publish only coordinated draft PRs; owner orchestrates merged-kit re-pin and merge.
