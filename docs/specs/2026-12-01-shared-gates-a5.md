# Shared gates A5 spec

**Status:** A1–A6 built in the isolated shared packages and mock harness; independent follow-up review has no remaining findings. Owner merge approval is pending. **Owner:** curtismu7. **Scope:** the agreed final-UI standard §1 checks 10–11 and BUILD-MAP rows 2.20–2.30, restricted to shared packages and `agent-ui-mocks`; no lab conversion or fleet vendoring.

## Goal
Close the audited Motion, uncapped-evidence, shared-style, pin, mock-harness and badge-geometry gaps on the isolated `final-ui/shared-gates` branch without changing component APIs or superseding parallel A1/A3 work.

## Acceptance criteria
1. `node scripts/check-motion.mjs .` is green for available web apps; fixtures fail for imports across web and local/shared sources, forbidden direct dependencies, incorrect/missing lock metadata and manifest/lock drift, and pass for an app without Motion that never imports it. npm workspace lock keys are located relative to the lockfile. A dedicated CI job invokes the script.
2. `node --test test/ui-patterns-j1-panes.test.mjs` rejects capped step detail, tools, passports and JSON panes while passing the `passed .box` helper, horizontally scrolling diagrams, ordinary controls and the chat transcript.
3. Evidence, diagram-kit and JSON CSS use shared type tokens at no less than `--fs-xs`, neutral selected/badge treatment with an accent underline where appropriate, no tracked uppercase and no vertical evidence caps. Horizontal Sequence scrolling and existing CSS selectors/APIs stay. JSON nested/hot/alert rows have no wide side stripes.
4. PingSpinner's default source is `branding/ping-logo.png`; the mock imports `agent-run/PingSpinner`. Every changed shared runtime/test asset is copied byte-for-byte to the mocks; the Evidence and agent-run pins regenerate exactly from their headers.
5. The agent-run pin test accepts the intentional shared type tokens; controls' pin header writes `controls.sha256`.
6. `scripts/ui-walk.mjs` detects intersections between `[data-testid^="dk-label-"]` and `.react-flow__node`, and the mock route opens Flow. Focused detector tests plus actual 1600px and 375px runs report no detector overlap (or record precise blockers without claiming a clean walk).

## Unhappy paths
- Motion may be present as a transitive dependency without becoming a direct app declaration. An app using the optional animation imports must declare exactly `14.14.0`, with a valid resolved lock entry. Paths outside or missing from a lock fail rather than being guessed.
- J1 permits `max-height: none`, visible overflow and `overflow-x` on diagrams; vertical caps on JSON/evidence remain findings. Pre-existing generic `<pre>` warnings are not promoted.
- Geometry checks ignore hidden labels/nodes and rectangular containment; any true positive-area intersection is reported, including edge crossings.

## Approved-reference comparison record

The approved pages were served at `http://127.0.0.1:5182/` and exercised in Chromium; the isolated component harness is separately served at `http://127.0.0.1:5181/`. `after-agent-run`, `after-diagram`, `after-dialogs`, and `after-shell` completed their representative interactions. The complete HITL reference's own generic Approve selector did not find its approval action; that is a reference-harness limitation, not a failure of the shared Beat (its isolated approve/deny/receipt/failure/expiry interactions passed). The full-page Story reference is documentation of its effects; the live isolated Story harness supplies the executable comparison.

**A1 — messages and surfaces.** `after-components` and `after-shell` match the component surface rules in `assets/final-ui.css`: token-based chip tones, notices, verdicts, Now lines, cards/key-value pairs/wells/code highlights, numbered steps, neutral selection with an underline, form/error states, and quiet/danger/disabled controls. The isolated harness uses a minimal preview shell, fewer examples, and sample copy rather than reproducing an app. The visible counter remains outside the primary icon controls. **Intentional differences:** no conversion of the approved demo shell, no Tailwind/shadcn/Radix/lucide, and no inline reference page helpers. Test IDs and the existing public component API stay.

**A2 — Flow and moving dot.** `after-agent-run` matches the retained topology/box/passport/drag-and-zoom interaction, hop titles and badges, solid seen/dashed active routes, hop-indexed selection, verdict tones, replay/speed and manual stepping. The implementation uses the established `AgentRun` shell placement rather than the reference's hardcoded dense horizontal five-actor scene; compact canvas layouts remain vertical and use 650px for stability; `FitOpen` preserves existing box/edge passports, `?box=`, `h<hop.n>`, and a 1.5 narrow-passport fit cap. **Intentional differences:** Sequence stays the default, Flow remains opt-in; no duplicate copy of the reference's actor content; reduced motion removes packet/Play/speed but keeps Prev/Next/Reset; motion stays confined to `diagram-kit/animation` at `motion 14.14.0`. The shared reveal also accepts leading skip hops in its first reveal, and a run ending in only skipped hops displays its preceding real hop; these are generic edge cases outside the reference fixture. Dragging preserves known measurements when synchronizing controlled nodes.

**A3 — docked approval Beat.** `after-dialogs`/`after-agent-run` match the request → policy → human → receipt → executed one-container progression, receipt ID/countdown, failed and lapsed outcomes, prompt picker headings, sticky viewport-capped two-column chat at 900px+, transcript-only scroll, Now/composer visible, and evidence-first narrow layout. **Intentional differences:** the isolated card uses `?` instead of the reference's `$300 to savings`; callbacks and extra children are host-owned, including MFA optional non-denial sessions; controlled Executed supersedes an expiry (even if a prior receipt expired), preserving its ID with no Lapsed claim; revisiting an expired receipt renders Lapsed without another expiry notification; reset retains run-phase invariants. The reference full-mock MFA prompt challenge is not duplicated as an indivisible generic component.

**A4 — diagram controls.** `after-diagram` matches keyboard-operable Simulate/Pause, Prev/Next, speed, Reset and a single live `Step N of M` counter; Reset owns the existing callback and rewinds/remounts the isolated preview scene without changing positions. **Intentional differences:** the mock has one compact Browser → Agent → Gateway → Human reviewer scene rather than the reference full topology. It exercises shared controls without Motion/host-specific paths. The counter remains independent of the control group; reduced-motion keeps Prev/Next/Reset/counter while removing timed animation and speed. No application diagram has changed.

**A5 — harness and gates.** These are infrastructure not shown in a reference page: canonical pins, byte-identical mocks, motion manifest/import checks, expected J1 pane exceptions, and label/node geometry. The minimal mock intentionally adds long-name and empty fixtures not in the approved page; fixtures are simulated, with no Real calls or app conversion.

**A6 — live Story effects.** `after-story` and the executable mock match nonblocking target dim/box/caption, data-derived proof counts and origin tag, ordered chapters, manual Back/Next/Exit, light/dark theming, and scrollable overlays. **Intentional differences:** the harness name, caption wording, four-hop simulated fixture, and navigation target geometry differ; the bottom Story overlay shares a measured split with chat composition above the scene rail. Proof sits below the measured visible host header; bubbles/highlight avoid its measured bottom. Grouping requires consecutive matching scene key and label; an ungrouped bubble is a chapter boundary; incoming live host hops can be followed until settled/finished or invalidated. Story's **opening, compare, and closing slides intentionally retain a fixed deep navy panel with light text under both host themes** rather than switching to a light card surface. No magnify/size change, verdict-class change or application conversion was made.

## Final verification evidence

All commands ran locally because the Air was unreachable. Counts exclude no failing test; one unrelated real-`ping-shared` aggregate fixture is skipped when its submodule is absent. The complete run commands are:

```sh
cd agent-ui-mocks/web && npm exec -- vitest run
node --test shared/*/*.test.mjs
node --test test/*.test.mjs scripts/*.test.mjs
```

- **A1 — surfaces:** the complete isolated mock suite passes **437/437 across 18 files**; the shared Node suites pass **221/221**. Token, contrast and structural checks cover the normative `final-ui.css` component rules.
- **A2 — Flow:** the final compact-to-wide regression was red before the synchronization fix (`[0,0,0]` rather than `[0,750,1500]`) and green afterwards; Flow, Story and their related shared suites total **88/88**. The **60/60** Flow/Diagram/Story browser matrix covers all five widths, both themes and both motion settings, with no browser errors.
- **A3 — approval:** all **10** responsive approval cells pass, plus reduced-motion, failure, lapsed, keyboard-deny and focus-return checks. Representative wide/narrow screenshots were inspected.
- **A4 — diagram controls:** keyboard stepping, reset, replay and reduced-motion controls pass in the mock suite and the **60/60** browser matrix. Reset preserves documented position behavior.
- **A5 — pins and gates:** the focused canonical/harness equality, pin, diagram and evidence checks pass **24/24**; `node scripts/check-motion.mjs .` passes with exactly `motion 14.14.0`. Fresh badge/axe walks at 1600px light and 375px dark, both reduced motion, have zero axe findings and zero label/node overlaps. The production mock build succeeds; only Vite's chunk-size warning remains.
- **A6 — Story:** the proof-offset regression was red before the listener-lifecycle fix (`0px` instead of `124px`) and green afterwards. The Story/browser matrices check cleanup and restoration; representative light/dark, narrow, long-name and empty screenshots were inspected.
- **Review:** an independent reviewer examined the actual updated diff for both Flow and Story fixes and reported no remaining findings, including canonical/harness equality. Residual risk is limited to explicit-coordinate and topology-removal layout cases, which have no focused regression tests.

Evidence lives in the session scratchpad, not in the public repo: `final-ui-reference-comparison/`, `final-ui-approved-compare/`, `final-ui-a3-final.log`, `final-a4-a6-browser/`, `final-ui-badge-1600.json`, `final-ui-badge-375.json`, `final-ui-mocks-all-review.log`, `final-ui-shared-postreview.log`, `final-ui-mock-build.log`, `final-ui-review-updated.diff`, `final-ui-mutation-logs/`, and their final run logs. The reviewed canonical `shared/standalone-ui.css` SHA-256 is `b9b8f019e65b4e05ec990c504f5ac612799d8cf23f69d7134276d4f6da83d135`.

**Known baseline limitations:** `scripts/check-ui-standard.sh` cannot compare vendored CSS because lab submodules are not checked out. `node scripts/check-ui-patterns.mjs --require-checkout` remains red from five pre-existing advisory pages with drift and absent allowlisted apps. These are fleet/checkout findings, not regressions introduced by the shared mocks; no lab was converted. Do not run the manifest-generating aggregate suites concurrently in the same worktree: a duplicate invocation raced with the aggregate run and truncated pin files temporarily. Restored pins then passed the focused **24/24** gate.

**Out of scope:** converting labs, editing main or sibling worktrees, replacing component interfaces, broad token-fallback removal, substantial agent-run CSS changes beyond the approved shared rules, deployment and merge without the owner.

## Protected / must not break
Existing uncommitted J1 and pin work, Flow/A3 CSS blocks, selected hop/Node interactions, reduced-motion behaviour and the existing legacy Sequence/Reel/Tokens layouts.

## Verification plan
Run focused Node tests and the mock Vitest suite locally because the Air is unavailable; exercise the new failure fixtures red/green; regenerate pins from their exact header commands; run the dedicated Motion command; run the supported ui-walk invocation for the mock at both widths and record all actual results. Commit locally only after these checks. No push, PR or deployment.
