# ConsoleViews review follow-up spec

**Status:** agreed   **Owner:** demo owner

## Goal
Verify each review finding against the merged ConsoleViews kit, correcting reproducible defects without changing unrelated kits or adopting a lab. Presets follow the approved spec: fill the controlled composer and auto-submit that same text.

## Acceptance criteria
1. Regression tests fail before each production fix and pass afterward.
2. Preset dispatch is once per available press; busy presses send nothing. Mock and recorded Real runs preserve the behavior across view switches and remounts.
3. Console Chat, Jump to latest, tall parked content and a folded/floating agent remain usable at desktop and phone sizes; it has no overlapping stacked panels.
4. Details retains standard layout, FullScreen's original child structure and the agent's docked/pop-out skin.
5. Optional prompts, shellBar and layoutProps have safe defaults. Real wiring uses `mode: { value, onChange }`.
6. Evidence stays revealed-only. A self-hop refusal names the refusal record's node consistently; a partially revealed tokenless run says so without claiming the whole run has no tokens.
7. No revealed refusal is announced as completed. Token Step selection retains the associated token and the pop-out uses `expectAct`.
8. Console default names are actor-neutral; an optional supplied graph can own its actor wording.
9. Start over goes through the wired Top Menu Reset, not a duplicate agent button. A floating or popped-out agent stays in its same persistent tree.
10. Exact final sources have independent review. Shared/mirror pinned files match; focused and full tests, build and Chromium pass.

## Unhappy paths
- Repeated preset presses while a request/reveal is busy.
- An earlier denial followed by a later revealed hop; a self-hop denial.
- No run, partial run, future token, masked token, omitting optional props.
- Tall parked forms, folded or floating agents, narrow viewport, remount, pop-out.

## Out of scope
No lab adoption, live tenant/Real requests, deployment, merge, dependency changes or unrelated styling redesign.

## Protected
Existing AgentColumn, Details layout, FullScreen modal opt-in, reveal controller, recorded/stubbed evidence, immediate preset submit, Step beside Send, persistent mounted agent and per-panel heights.

## Finding dispositions

1. **Preset fill only / duplicate presses — fixed.** `ConsoleViews` commits the fill, then invokes `onAsk(text)` exactly once, never Send as well. `ConsoleMock`'s run-key dispatch guard covers reveal gaps and synchronous bursts. Unit, same-batch recorded Mock/Real lifecycle and normal-motion Chromium checks cover busy, completion reuse, switching, typed Send/refill, reset and remount.
2. **Details width / universal FullScreen wrapper — fixed.** Only the Console modal receives the body wrapper; standard FullScreen keeps its direct child. Browser Details stays below 900px at 1600px viewport and its persisted width does not constrain Chat.
3. **Tall parked content clips Send — fixed.** The dock and parked slots shrink inside their tracks, oversized parked content scrolls, and Chat keeps a 10rem minimum. 1600×900 and 375×812 computed geometry and screenshots verify Send and no page overflow.
4. **Jump to latest anchored to page — fixed.** The Console dock is the relative anchor; the absolute pill remains above it in the tall-content phone probe.
5. **Folded Details agent disappears in Console — fixed.** Console temporarily unfolds the same mounted agent without changing the saved Details preference. Browser checks verify Chat and later Details fold recovery.
6. **Real mode README contract — fixed.** The documented TopMenu control is `mode: { value, onChange }`; the recorded harness supplies the same contract.
7. **Lab-specific actor names — fixed.** Defaults use the neutral actor registry; caller-supplied graph labels remain intact.
8. **Self-hop refusal node mismatch — fixed.** The refusal derives from revealed hops including self-hops, with `from === to` resolving the same node.
9. **Partial token reveal overclaim — fixed.** The empty-panel copy distinguishes unrevealed tokens and a tokenless complete reveal; future/masked evidence remains sealed.
10. **Refusal reclassified as complete — fixed.** Any revealed deny/error retains run-stopped status at the actual refusal rather than becoming a later completion.
11. **Pop-out skin regression — no change needed.** `ConsumerViewContext` deliberately keeps the standard Details skin in both destinations. FullScreen preserves the standard caller structure; Chromium verifies the pop-out draft and return to the page unchanged.
12. **Token Step selection/pop-out expectation — fixed.** Step switches to the associated revealed token; pop-out forwards `expectAct` from the supplied run.
13. **Optional props crash — fixed.** Empty prompt, shell and layout defaults render without a supplied prompt list, shell or layout object.
14. **Start over location — intentional non-change.** Top Menu Reset remains the single Start over control, including the phone sheet; no duplicate agent button is restored. Floating and pop-out positioning remain outside the Console-only CSS reset.

The original review's dark-theme evidence was not verified then. This follow-up checks the existing dark palette and CSS contract without redesigning it.

## Verification plan
Focused Vitest regressions first, then full mock suite, Node checks and production build locally one command at a time (Air unavailable). Chromium screenshots and computed geometry for tall form, pills, fold, skin, widths and stacking. Push a separate draft follow-up PR because #1195 was merged before this request; never merge or deploy it.

## Accepted evidence

- Detached `c50a3e4c` sources, current focused tests: 17 failed / 95 passed (including 200px and collapsed 44px evidence); current focused 112/112 passed. Both same-batch Mock and recorded-Real lifecycle regressions independently fail on baseline.
- Full component suite 46 files / 1,111 tests passed; earlier repository Node 837 passed plus one environment-dependent skip and shared Node 380/380. Final production Vite build passed with the existing large-chunk warning.
- Chromium on the intended worktree and confirmed server title passed desktop/phone, normal/reduced motion, 200px/44px evidence, tall-content, jump-pill, fold/float/pop-out, Details/Reset and dark-theme checks. Normal-motion Mock and recorded Real each produced one busy-burst turn and two after intentional completion reuse; external requests: none. Results from misrouted ports 5199–5201 are excluded.
- Shared sources, tests and the 63-entry hash manifest match byte for byte with the mirror. No manifest/lockfile, lab, tenant or submodule changes.
