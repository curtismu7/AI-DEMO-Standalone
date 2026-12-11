# Selected Preset Prompt highlight spec

**Status:** agreed, locally implemented pending verification **Owner:** curtismu7 **Tier:** 2

Owner's words, 2026-12-10: "The hgihtlight color for selected Preset Prompts should be a new standard. Add it to the docs and tell everyone."

## Goal

Give a selected or previously run Console Preset Prompt a clear, reusable blue selection treatment. Announce the standard to lab maintainers and future building agents through the shared starting guide, normative standard, adoption runbook and handoff template.

## Acceptance criteria

1. A `.console-prompt` with `aria-pressed="true"` uses `--selected-prompt-bg` (the existing light-blue/lavender `--info-bg` palette) and `--selected-prompt-border` (the existing `--status-info` palette), with a blue left indicator, the existing dark-theme selection underline, bold type and visible focus. It never uses the denial/primary soft red fill. A used prompt also displays the non-color **↻ Run again** affordance without changing its accessible name or enabling a second submission.
2. The kit-owned `console.css` defines both semantic aliases in light, system-dark and explicit-dark palettes without changing the global `standalone-ui.css` version. The existing AA palette gate resolves those component aliases in all three themes: text on selection fill >=4.5:1; selection border against surrounding surface and selection fill >=3:1.
3. `ConsoleViews.test.jsx` proves draft-selected and used prompts, including busy prompts, retain `aria-pressed` behavior; the shared and mock CSS carry the same token-based rules. The original functional and layout browser harnesses keep their separate contracts.
4. Real Chromium at desktop and phone widths checks an unselected, draft-selected and previously run prompt in light and dark, including its computed colors, focus indicator and non-color selected cue; screenshots are inspected.
5. Canonical, mock and Ping Air copies are byte-identical after re-vendoring and their pins pass. Documentation names the standard as applying on the next ordinary kit re-vendor, without claiming a fleet conversion is already done.

## Unhappy paths

- Busy/held/reset-pending controls retain selection while honoring the existing deliberate Send and confirmation behavior.
- System dark and explicit dark must agree; neither falls back to a light-only color or denial red.
- A long prompt wraps without affecting deliberate Send or requiring color alone to identify selection.
- No new tokens enter the palette without paired AA tests.

## Out of scope

No dependencies, unrelated Console sizing/layout changes, other agents' branches/worktrees, direct edits in other laboratories, deployment, parent submodule pins, commits/PRs/merges or live gateway calls without separate owner approval. No change to generic selected tabs/toggles. No email/team broadcast is available.

## Protected

Four teaching steps, Understand the APIs, greeting, denial evidence, key scrubbing, Real refusal/export contract, preset typewriter/600ms lifecycle, Reset/revision semantics and all existing layout/default-size safeguards.

## Verification plan

Stage the exact pre-existing candidate and test-only additions; demonstrate the new assertions fail on the old selection CSS, then pass on the new CSS. Run focused and full Node 26 tests, builds, pins and applicable UI/static gates. Re-vendor the approved canonical bytes into the assigned Ping Air worktree, run its applicable gates and real Chromium mock/stubbed-Real checks. Independent exact-diff review precedes any publication request. Full forbidden-strings coverage, a configured live gateway and unrelated pre-existing CSS/drift findings remain explicitly reported limitations. Owner approval gates every commit, PR and merge.
