# Handoff: build and roll out the final UI standard (2026-11-30)

**Start pages for the building agent:** [build the components](NEW-UI-0-BUILD-COMPONENTS.md), then [one app](NEW-UI-1-ONE-APP.md) or [a sweep of all apps](NEW-UI-2-SWEEP.md). This page is the detailed list behind them.

**The new UI is the job.** The AirGuard Airlines default is a short side task at the end (section 9).

Written for: the building agent (Kimi Pro, GLM 5.3 or any other) that builds alone, either **one app at a time** or as a **sweep**, and cannot ask the author questions. This page is the entry point: every UI work item, its spec section, its status, its gate, the order, the decisions, and what you must not decide. The detail lives in the documents it links. Read them; do not build from this summary alone.

**Owner:** curtismu7. **Who builds:** you. The coordinating session writes these documents; it does not build lab changes. This file supersedes `~/Development/HANDOFF-2026-11-29-final-ui-standard.md` and `~/Development/HANDOFF-2026-11-30-final-ui-missing-components.md`; where they disagree with this file, this file wins.

## 0. How the owner starts you

| The owner says | Track | Kickoff (section 8) |
|---|---|---|
| "Build the W3 component CSS" | B below | 8.1 |
| "Build wave 2" (or one package of it) | C | 8.2 |
| "Build the wave 4 leftovers" | D | 8.3 |
| "Build the live Story effects" | E | 8.4 |
| "Update the standards documents" | H | 8.5 |
| **"Build HITL"** (the first test app) | `docs/HITL-FINAL-UI-TARGET.md` | 8.6b |
| "Convert `<lab>`" | the runbook, one lab | 8.6 |
| "Sweep" (all, or a list) | the runbook, section 6 | 8.7 |
| "Airline only: `<lab>`" or "Airline sweep" | section 9 | 8.8 |

Do only what the owner named. If a kickoff is ambiguous, put the question at the top of your report and do nothing irreversible.

## 1. The UI work, item by item

Status is as of 2026-11-30 on `main`. **Spec** is a section of `docs/specs/2026-11-29-final-ui-standard.md`. **Mock** is a page in `docs/final-ui-standard/`. **Map** is a row of `docs/final-ui-standard/BUILD-MAP.md`.

### A. Done in shared (do not rebuild; keep green)

| Item | Spec | PR |
|---|---|---|
| One palette, tokens incl. `--link`, `--accent-line`, `--hairline`, `--status-deny`, the tints, `--flow-*`, `--on-box-*`, the type, spacing and motion scales | §2 | #741, #758, #775 |
| Neutral selection (red never fills a selection); P10 | §3.1 | #775, #781 |
| Checker rules S1, T5, C2 (advisory), the §6a hard gates (`palette-contrast`, mutation cases, structure test, `ui-walk.mjs`, `check-pins.sh`, the allowlist guard, the `check-css` guard) | §6a | #781 |
| `[hidden]` last, `.kv` one-column only below 600px, `::selection`, caret, scrollbar, link rule | §2.4 | #775, #781 |
| One-row header with the nav slot (`children`), Mock \| Real segmented, Present, **one View menu** (theme and text size), phone menu sheet; mode modal restyle | §5 | #782 |
| Story overlay on tokens, amber "Your turn" (no blink), dark slide cards in both themes; video chapter rail, receipt, spotlight, compare, claim chips, `proof.js` | §3.8 | #782, #784 |
| Sequence and reel never together (shared `EvidenceColumn`) | §1 criterion 13 | `40adb4e7` |
| The fleet drift report | §6b | #789 |

The only remaining work for these is **in each lab** (the runbook): re-vendor, move to the shared header and remove any second theme or text-size control, move takes and e2e off the removed ids.

### B. W3 component CSS (not built; owner assigned it to you on 2026-11-30, as its own PR)
The **last planned change to `shared/standalone-ui.css`** before the fleet re-vendor pass. One PR, branch off `origin/main`.
- **Components (spec §3.2 to §3.5; values from `assets/final-ui.css`):** `.chip[data-tone]` (word plus shape, never colour alone) and `.code-tag`; `.notice[data-tone]` (ok, info, warn, deny, empty, error; a 1px full edge and a tint, no side stripe; copy rule "what happened, then what to do"; `role=alert` only for error, `role=status` for the rest, none for empty); `.verdict[data-verdict]` and `.now` (a hairline box, a bold key word, plain text; replaces `.agentcol__now` and the lab-local `.flow-now`; under D1 it lives in the chat dock); `.card`, `.card__head`, `.card-grid`, `.kv` inside cards; `.well`; `.code .ln.hl`; `.step-num` (tokens only, no `#fff`); the `.field-error` restyle (text under the field, `aria-describedby`, `aria-invalid=true`).
- **Also not built and in this PR, or ask the owner (BLOCKED) whether it is separate:** the §3.1 button variants and the `after-components.html` pieces: `button.quiet` (text in `--link`), `button.danger` (`--danger-text` on `--control-bg`), disabled = `--surface-2` and `--muted` with `aria-disabled=true` plus `aria-describedby` for the reason (stays focusable), a loading ring, `.pick` starter buttons, form fields with hint, error and disabled, and the four data states of one region (skeleton shaped like rows, empty, error, full).
- **Rules:** key every rule on its data attribute (`.verdict[data-verdict]`, not `.verdict`): 45 to 76 labs already define `.verdict`, `.chip`, `.step-num`, `.card-grid` and `.notice` (spec §3.10). On a tint, secondary text is `--text-body`, never `--muted`. Keep `[hidden]` last.
- **Tests first:** a new `test/standalone-ui-components.test.mjs` (each selector exists, is keyed on its data attribute, reads tokens only, no side border over 1px, no font-size under 0.8125rem); every new text-on-tint pair added to `test/palette-contrast.test.mjs` PAIRS in both themes; `node scripts/ui-walk.mjs --compare` against `after-components.html` and `after-shell.html` at 1600 and 375, light and dark.
- **Optional:** stricter contrast tests (the missing §2.3 pairs, alpha compositing, mock parity, a resolver fix for flat `rgb()`) are on branch `final-ui/w1-tests` (`885f378e`). Adopt the extra pairs if they pass; if one conflicts, ask the owner.
- **When it merges,** give the owner `shasum -a 256 shared/standalone-ui.css`: the fleet re-vendor pass (spec §6b) waits for it.

### C. Wave 2 (not built; every Map row 2.1 to 2.31 is open)
Build in the Map's phases: **H1** (mocks sync and harness), then **A to G and CSS** in parallel, then **I and J**, then **K**, then **L**. Each file has one owner package (Map §2). The binding decisions D1 to D5 apply (section 3).
- **2.1** animation layer promoted from hitl PR #88 into `shared/diagram-kit/animation/` (edge and box selectors as props, pulse 1.06/420ms, tones `--status-ok/deny/warn` and `--flow-info`, a selector pin test, `motion` exactly `14.14.0`).
- **2.2** `flowSteps.js` and the tone mapping (ok, deny and error, held and obligation, info). **2.3** `FlowView.jsx` (vertical below 600px; idle boxes dimmed by fill, never opacity; a 3px ring outside a 2px gap; rings only on the deciding and end nodes after a run; arrowheads in the tone colour). **2.4** `FlowControls.jsx` (Replay, Pause/Play, Prev, Next, Speed 0.5x/1x/2x as `setSpeed(650/factor)`; `role=toolbar`; keyboard operable; reduced motion hides Replay and Play). **2.5** `useRevealedHops` `stepBack()`/`stepForward()`. **2.6** EvidenceColumn `flow`, `runKey`, `flowControls`. **2.7** the reel-strip opt-out (Flow uses it as its step rail). **2.8** the verdict JSX and an always-mounted `role=status` verdict line (labs delete their late-mounting live regions). **2.9** the stale-evidence guard (from customer-agent; 4 tests to port). **2.10** `governanceOf` reads `hop.basis` ("Inferred by this lab", never "Ping checked").
- **2.11** the beat slot in `AgentColumn` (D1: a sticky column at 900px and wider, only `.turns` scrolls, the Now line in the dock; focus moves into the beat and returns to the composer). **2.12** `Beat.jsx` with the shared approval stepper (D2) and a receipt countdown to "Lapsed", ported as logic only from closed hitl #87 (no Tailwind, shadcn, Radix, lucide, `cn` or `@/` imports). **2.13** the stepper is shared (D2). **2.14** human-beat bodies stay lab content. **2.15** FloatingDialog CSS (1px edges, rem). **2.16** JsonPane focusable region and hot rows. **2.17** StepDetailPanel `hot` prop. **2.18** SequenceView narrow-label overlap.
- **2.19 to 2.24** the agent-run stylesheet: `.step-num`, neutral `.evcol` chips and step markers, beams and arrowheads and quiet badges (Flow only, D4), type in rem with the 13px floor, no caps or tracked uppercase, the `.approval` side stripe to a 1px edge. **2.25** PingSpinner relative logo path. **2.26** the J1 extension (step detail, tool lists, passports, JSON panes; new test file). **2.27** the `motion` version check as a separate meta script (D3). **2.28** the agent-ui-mocks harness (copy-sync, vitest include globs, `motion` pinned, matchMedia and WAAPI stubs, `test/agent-ui-mocks-vendored.test.mjs`). **2.29** pins and pin tests (an `animation.sha256`, the diagram-kit test learns subfolders, the agent-run regen command, a pin for `shared/evidence` per D5). **2.30** the badge-overlap walk. **2.31** reuse as is.
- **Picker group headings (spec §3.9, owner 2026-11-30; goes with package CSS):** inside `@supports (appearance: base-select)`, `select.wtt__select, select.wtt__select::picker(select) { appearance: base-select }`; `::picker(select)` gets `background: var(--surface)` and a 1px `var(--border)`; `optgroup` gets `color: var(--link)`, weight 700, `--fs-sm`; `optgroup option` gets `color: var(--text)` at 400; hover and focus `--surface-2`; the checked option uses the neutral selection. Check `select.agentcol__suggest` and apply the same if it has groups. Tests: the rule exists, uses tokens only, sits inside `@supports`; `--link` on `--surface` in PAIRS both themes. (The class `agentcol__picker` in the older handoff does not exist.)
- **Approval card required tests (Map, last section), each failing first.** Wave 2: (2) a failed Approve, Deny or respond never reports success, buttons lock while the call runs, an MFA challenge does not pretend to send a deny; (4) when a push poll fails, a second Approve only re-polls; (5) "Let it expire" checks its result; (6) a malformed config answer shows an error with "Try again"; (7) a stale answer after Start over is ignored (a generation counter); (11) a11y: `role=status`, focus held across phase changes without re-keying, Enter submits a code, the radio method selector uses arrow keys, a slider has a name and `aria-valuetext`; (12) an error boundary around the card. Rewrite them against the plain-CSS card.

### D. Wave 4 leftovers (not built)
- **D7, the shared diagram control bar** (Map 4.10; mock `after-diagram.html`): Simulate, Pause/Play, Prev, Next, Speed, Reset (restores positions and cancels a running draw), "Step N of M". Promote privilege-gateway-client's `stepper.js`, `useRunStepper.js`, `StepperBar.jsx` into `shared/diagram-kit/controls/`; the legacy `DiagramControls` family is the list of what to replace, not a base. Teach `test/diagram-kit.test.mjs` the subfolder (after wave 2's WP-A, which edits the same test).
- **4.11 gates:** `test/top-menu-pin.test.mjs`, `test/mode-modal-pin.test.mjs`, `test/story-pin.test.mjs` (read-only on `shared/story`); implement or drop `check-top-menu.sh --pin`; vendor `mode-modal/`, `story/` and `th-bridge/` into the mocks with a page that mounts the header, the mode modal and the overlay.

### E. Live Story effects (not built; `docs/specs/2026-11-30-live-story-effects.md`)
The spotlight, proof counter and chapter rail in live Story mode (owner 2026-11-30). **S1** overlay (a live spotlight that keeps the page scrollable, falling back to dim and box without magnify; `proof({ top })` under the shell header; `--story-rail-h` with the Story bar above the rail) and **S2** engine (`spot`, `host.runHops()`, `step.scene`, clearing on Exit, finish and destroy) go in ONE meta PR with **S3** (docs and pin). Then **S4** (the mocks story harness), then the owner merges, then **S5** (the hitl pilot), then **S6** (every other Story lab through the runbook's step 6). Its §4 has 11 acceptance criteria; the light theme is the one that matters. **The owner's go for `shared/story` is given (2026-11-30), once `feat/readable-holds` is on `main`.** Gates to add with it: no hex or `rgba()` in `overlay.js` and `story.css`; every vendored `shared/story` file hashes to `main`; a `captions.md` using `## Style` passes `parseCaptions`; the dark-card pairs (title, lead, column headings, verdict) and the receipt tag pairs join `palette-contrast` PAIRS.

### F. Lab-owned tabs (the hitl pattern; mock pages `after-transfer-gate.html`, `after-diagram.html`, `after-talk-track.html`)
These are **tabs of a lab**, each shown on its own mock page; they are not new routes or new apps. hitl-mfa-lab-LAB is the reference; any lab with the same kind of tab follows it in its conversion.
- **Transfer gate:** human beats open in FloatingDialog `noBackdrop` beside the flow (never a backdrop over it; spec §4.5), and below 600px as a bottom sheet with the flow scrolled into view above it. A selected scenario chip uses the neutral pattern; a running pick shows a "Running" chip. Step numbers are a neutral ring, not red discs. Hop badges sit clear of the boxes (the kit's `EdgeLabels`). The Now line is a hairline box with a state chip. In the MFA beat, Verify is the one red button.
- **Diagram:** the D7 control bar (track D), boxes that open their details, Reset.
- **Talk track:** the presenter's script in beats with a one-beat-at-a-time Present mode. Whether every lab with a talk track gets this is an **owner question** (section 6).

### G. Wave 5: lab-owned CSS (in each conversion, once W3 is on `main`)
Chip dialects to retire: `.pill.yes|partial|no`, `.ro-chip[data-outcome]`, `.ev-pill`, `.story-chip`, `.dk-call-verdict`, `.wtt__chip`, `.jform__chip` (keep its layout, take the tones) and VerifyMark's chip (keep the component). Message classes to replace with `.notice[data-tone]`: `app-error`, `ro-error`, `pgc-error`, `error`, `empty-state`, `ev-empty`. Side stripes in labs (privilege-gateway-client 7, privilege-demo 3, and the others the checker lists). Caps to remove (privilege-gateway-client 820px, privilege-demo 420px). run-observability's italic "missing". `--th-*` palettes through th-bridge. After the wave, S1, T5, C2 and J1 move from advisory to enforced, **on the owner's go only**.

### H. Standards documents (spec §7, acceptance criterion 12; not done)
Each component PR updates the §7 documents its wave touches, in the same PR or a linked docs PR. Every RETIRE document gets a "Superseded by" line at the top.
- **In this repo (yours):** `docs/ui-audit-2026-11-27/UI-STANDARD.md` (banner becomes the mode modal; Flow as the opt-in fifth view; chat-drives-flow; the verdict status line; the beat slot; **D1 supersedes amendment 3, the tall column**); `docs/AGENT-RUN-ADOPTION-GUIDE.md` (the stale "#724 not merged" line; the banner lines go; §13 gains `--control-bg`, `--accent-line`, the neutral selection and the 13px floor); `shared/STANDALONE-UI-PATTERNS.md` (mode modal not banner; chips §3.2; notices §3.3; Flow §4; P12 header order and P13 empty state adopted; rules P10, S1, T5, C2, J1); `shared/ui-standard-mock.html` (REPLACE with a pointer to the mock pack); `shared/ui-standard-proposal-mock.html` and `docs/ui-audit-2026-11-27/REPORT.md` (P12, P13 adopted; P14 dead); `shared/DEMO-STANDARD-MOCKS.md` (SUPERSEDED: "build from `shared/agent-run`"); the old component mocks (palette and selection); `docs/ui-audit-2026-11-27/AGENT-TAB-ROLLOUT-PLAN.md` (Agent run is the default tab); `UI-RELAYOUT-PATTERN.md` (tokens in `.step-num`); `shared/agent-run/README.md` and `shared/diagram-kit/README.md` (new props, Flow, the animation folder, the beat slot); `docs/specs/2026-11-29-one-palette.md` (agent-run in scope); `scripts/check-ui-patterns.mjs` and `scripts/check-css.sh` (rule 30 enforcement).
- **Outside the repo (the owner's files; list them in your report, do not edit):** `~/Development/STANDALONE-RULES.md` (rule 30 status; add rule 31 "Flow and colour meaning", and update its section 3 "selected = filled accent", which is superseded); `STANDALONE-RULES-FOR-AGENTS.md` (RETIRE); `STANDALONE-STANDARD.md`, `STANDALONE-CSS-STANDARD.md`, `STANDALONE-README-STANDARD.md` (UPDATE); the `standalone-demo` skill summary; the old handoffs listed as RETIRE in §7.

### I. Labs (the runbook)
- **Proved on a real lab:** a2a-lab-LAB (#41, 2026-11-30) is the first conversion and the worked example for palette, header, type and selection. It also found two defects in the shared header (fixed in #801).
- **Still missing from §6a:** `test/ui-patterns-final-ui.test.mjs` (the S1, T5, C2 and P10 fixtures) is not on `main`. A version is on branch `final-ui/w1-tests`; add it with track B.
- **Pilots first:** `hitl-mfa-lab-LAB` (by section J, which builds the shared pieces it needs and takes in PR #94) and `customer-agent-LAB`. They need wave 2 for their agent-run steps; until it merges, those steps park.
- Then conversions and sweeps by the runbook (`docs/CONVERT-A-LAB-TO-FINAL-UI.md`). No lab has a `docs/FINAL-UI-CONVERSION.md` yet.

### J. HITL, the first pilot: the approved target
The owner approved a working mock of the whole lab (2026-11-30). Build to [`docs/HITL-FINAL-UI-TARGET.md`](HITL-FINAL-UI-TARGET.md): what is normative, what in the mock is not, what HITL has today that the mock does not draw and that must survive, the order, and the acceptance checks. Visual reference: `docs/final-ui-standard/after-hitl-full-app.html`. The same assembly (chat drives the flow, the beat docked in the chat, one evidence view at a time, the Story strip and rail) is the pattern for every other agent-run lab.

## 2. UI rules every PR is checked against

- Exactly **one solid-red control per idle view** (Send or Run); nothing in `.evcol` is primary (criterion 3; `ui-walk.mjs`). Red is the primary button and deny, nothing else.
- **Selection is neutral:** `--surface-2`, bold, an `--accent-line` underline (`--on-box-line` on the dark bar).
- **No side stripe** wider than 1px (S1). **No text under 13px**; rem only in shared components (T5). **No all-caps, tracked capitals or italics** (§3.6, §3.7). **A toned chip always carries a word** (C2): word plus shape, never colour alone.
- **Only the chat transcript scrolls**: no `max-height` on step detail, tool lists, passports or JSON panes (J1). Anything that scrolls sideways has `tabindex=0 role=region aria-label`.
- **Reduced motion:** no packet and no draw-in, the end state shows at once, Replay and Play are hidden, Prev and Next stay (§4.3, criterion 6e).
- **Targets 44px below 600px** (34 to 38px on desktop). **Contrast AA** in both themes; on a tint, secondary text is `--text-body`.
- **New shared rules are keyed on a data attribute** (§3.10). **Tokens only**: no hex, no `rgba()`, no literal colour on `html`, `body`, `#root`.
- **Sequence and reel never together; every view live; a retry continues the same run; the verdict comes from the HTTP status; REAL only when the hops are real** (criteria 13 to 16).
- **Takes keep working:** a change to an id, tab, default view or header control moves the take and e2e in the same PR, with a rehearsal.
- **Ping product names** for actors (§9; rows marked "owner must confirm" are not applied).
- **A feature has a real name, never a release label** (§9.5): no "H2 2026" in anything a visitor can see. 23 labs; the real names are in its table. Done in each conversion (runbook step 7), or as its own small PR when the owner says so.

## 3. Binding decisions (do not re-open)

**2026-11-29 (owner):** the Flow view is an opt-in fifth view; a soft glow on the packet; `motion@14.14.0` lives in shared; red is only the primary button and deny; the waiting card is navy with an amber edge (`--warn-bg: var(--surface-2)` in both themes; brown was rejected); Transfer gate, Diagram and Talk track are lab tabs, each with its own mock page; one theme control, the header View menu (built in #782; only lab work remains); slide cards stay dark in both themes; the chapter rail is on by default in the video. **Standard §8 (adopted):** the Impeccable trials (the stale-evidence guard into the shared column, neutral selection fleet-wide, a 1px border instead of side stripes, 44px targets below 600px; rejected: the 110ch `.intro`, and committing `PRODUCT.md` or `.impeccable/` into labs) and the Hallmark rules (accent under 5% of the viewport, word plus shape, 120/220/420ms motion, three weights, the 13px floor, no eyebrows or tracked capitals, hairline before card, four data states; not adopted: no-glow). Never install Hallmark into a lab.

**2026-11-30 (owner):** BUILD-MAP **D1** sticky chat column (supersedes UI-STANDARD amendment 3), **D2** the approval stepper is shared, **D3** a separate motion check script, **D4** beam and badge rules in Flow only, **D5** a pin for `shared/evidence`, **D6** the TopMenu nav slot (built), **D7** the shared diagram control bar in wave 4. Criteria 13 to 16 (above). Picker headings blue (§3.9). Class names keyed on data attributes (§3.10). Ping names (§9). Live Story effects on in Story mode (§3.8). Wave 4's removed test ids get no compatibility ids. The airline default (§10, section 9 here). **You build; sweep or one app at a time.**

**2026-11-30 (owner), HITL:** the whole-app mock is approved as the target; **Flow is the default evidence view in `hitl-mfa-lab-LAB`** (the per-lab go that §1 decision 1 asks for; every other lab still defaults to Sequence); HITL's airline story is an agent that **refunds passengers**.

## 4. Order of UI work

Unless the owner says otherwise:
1. **B. W3 component CSS** (assigned to you).
2. **C. Wave 2**, phase by phase (H1; A to G and CSS; I and J; K; L), each PR with its **H** docs.
3. **D. Wave 4 leftovers.**
4. **E. Live Story effects** (the owner's go is given, 2026-11-30; it starts once `feat/readable-holds` is on `main`).
5. **I. The pilots**, then conversions and sweeps, with **G** inside each conversion.

The airline side task (section 9) does not re-vendor stylesheets, so the owner may run it in parallel.

## 5. Read first

1. `docs/CONVERT-A-LAB-TO-FINAL-UI.md` (the runbook). Its section 3 (rules, and what to do when you would "ask") holds for everything here.
2. `docs/specs/2026-11-29-final-ui-standard.md`: §1 (contract, criteria 1 to 16, "Takes keep working"), §2, §3.1 to §3.10, §4.1 to §4.6, §5, §6, **§6a** (the gates every PR keeps green), §6b, **§7** (the documents table), **§8** (adopted rules), §9, §10.
3. `docs/final-ui-standard/` (every `after-*.html` page, `DESIGN-BRIEF.md`, `assets/final-ui.css` for the values) and `docs/final-ui-standard/BUILD-MAP.md`.
4. `docs/specs/2026-11-30-live-story-effects.md`, `docs/specs/2026-11-29-video-program.md`, `shared/story/VIDEO.md`.
5. `docs/AGENT-RUN-ADOPTION-GUIDE.md`, `shared/story/ADDING-TO-A-LAB.md`, `docs/specs/2026-11-29-one-palette.md`, `shared/th-bridge/README.md`.
6. `~/Development/STANDALONE-RULES.md` (the runbook's section 2 item 8 says when the standard wins over it).

**Stale on `main` until track H lands:** `docs/AGENT-RUN-ADOPTION-GUIDE.md` and `docs/ui-audit-2026-11-27/UI-STANDARD.md` still describe a simulation banner as the first content element and the amendment 3 "tall column" (`height: max(840px, calc(200vh - 392px))`). Both are superseded: rule 2 says the mode modal, not a banner; D1 says a sticky `.agentcol` with `max-height: calc(100dvh - 2*var(--s-4))`, only `.turns` scrolling, and the Now line in the dock. Where they disagree with the standard or BUILD-MAP, the standard and BUILD-MAP win; say so in the PR.

**Withdrawn instruction:** do **not** build the `lanes.js` per-lab label override (`actorOf(id, overrides)` or `actors.override.js`), and do not rename any shared label, until the owner answers §9.4 question 2. The older missing-components handoff said to build it; that is withdrawn.

## 6. Questions only the owner answers

Write each as a `BLOCKED` question when it affects your work; never decide it:
1. The glossary rows marked "owner must confirm" (§9.4) and the per-lab label override (§9.4 question 2).
2. px sizes and all-caps in the Story overlay against the type rules (§3.8).
3. Prefixing the overlay's `.verdict` class (`story-verdict`).
4. Whether "dim and box without magnify" is acceptable for the live spotlight if the follow-the-target zoom is not stable (live Story spec §9).
5. The nine colour tokens exempt from the contrast test but not in the guide: `--flow-beam-idle`, `--node-rest`, `--on-accent-border`, `--phone-wall-1/2/3`, `--primary-edge`, `--shadow-ink`, `--shell-edge`.
6. Whether the §3.1 buttons, forms and data states go in the W3 PR or a separate one.
7. Whether every lab with a talk track gets the Talk track tab (track F).
8. ai-guard-demo-LAB's hand-vendored stylesheet and observability-run-LAB's edited agent-run files: which copy wins.
9. Who runs the fleet re-vendor pass (§6b), and when.

## 7. Boundaries, PR body, and traps

**Boundaries:** `shared/story/`: the owner's go for track E is given (2026-11-30), once the video session's `feat/readable-holds` is on `main`; any other change there still needs the owner. The fleet re-vendor pass has no owner: never run `scripts/rollout-palette.mjs` across the fleet. AI-DEMO2 is out of scope and read-only. Running containers are the owner's (the Demo Shelf). Never push to, adopt or close another agent's branch, worktree or PR (the 107 `palette-rollout-*` PRs were closed on 2026-11-30 as out of date; their branches remain, do not build on them). **Never merge.**

**Each component PR body:** an acceptance table (# | criterion | test | fails on `main`, quoting the expected and received values, never an import error | passes here); one mutation run per new test; the gate output with counts; the browser matrix (1600 and 375, light and dark, reduced motion on and off) with screenshot paths and every difference from the mock explained; the expected red (V1, `check-ui-standard.sh`, each lab's CI) next to `main`'s baseline; the independent review marked PENDING with the diff saved (you cannot review your own diff).

**For the owner, once, before the first build:** add deny rules for `Bash(gh pr merge:*)`, `Bash(gh api *merge*)` and `Bash(git push * main)` in the implementing session's settings. Then, on each PR, open the mock page and the branch build side by side at 1600, dark.

**Traps this design already hit:**
1. `overflow: hidden` on the chat column breaks the sticky dock; only `.turns` scrolls.
2. `--muted` on a status tint fails AA in dark; use `--text-body`.
3. The page `--focus` is 2.3:1 on the navy bar; `.shell-bar :focus-visible` uses `--on-box` (already on `main`; keep it).
4. A component's `display` beats `[hidden]`; `[hidden]` stays the last rule with matching specificity.
5. Sideways scrollers need `tabindex=0 role=region aria-label`, the chat transcript included.
6. Amber or red mixed into navy turns grey or violet: waiting is option A; dark deny keeps `--accent-soft`.
7. React Flow draws no edges in jsdom: test the animation player against a hand-built fake diagram (hitl #88's `arrowPlayer.test.js`).
8. Edge ids differ by view (Topology `h${n}`, the lab diagram `e${i}`): selectors are props.
9. Motion v14 rejects a spring across three keyframes: use a timed tween, or WAAPI for pulses.
10. A fresh run's edges reach the DOM a frame late: wait a few frames before skipping an arrow.
11. The kit's marching-dash animation beats an animated `stroke-dashoffset`: draw with inline styles and `animation: none`, and give every style back.
12. A hop badge at a fixed point lands on a box on narrow canvases: use the kit's `EdgeLabels`/`placeLabels`.
13. Never copy the mock's review bar (`.review*`) or vendor `final-ui.css` whole into a lab.
14. `node_modules` symlinks show as untracked: never stage them.
15. Under load vitest times out at random: re-run serially with `--testTimeout=60000`; paste 3 serial runs before you call a failure load.
16. Chrome caches the old bundle after a rebuild: hard reload before you judge.
17. hitl's `video/test_story_bridge.py` already fails on `main` under load: not your regression; say so.
18. A shared lab may have been left in Real by someone else: never switch it; run your own Mock copy on a free port.
19. `agent-ui-mocks/web/src/*` are copies of `shared/`: re-vendor them by copy, never edit by hand.
20. The runbook's section 11 traps (fleet-drift reads `origin/main`; revendor-all only moves files changed since `--since`; `check-pins.sh` accepts any historical pin; class collisions; overclaiming modal lines; a take that points at the owner's lab).

## 8. Kickoff prompts (the owner pastes one)

Every prompt starts the same way:
```
Read docs/HANDOFF-2026-11-30-final-ui-and-airline.md in curtismu7/AI-DEMO-Standalone first, then the runbook docs/CONVERT-A-LAB-TO-FINAL-UI.md (its section 3 rules apply to you), then what section 5 of the handoff lists. You cannot ask questions: write BLOCKED with the question and change nothing for that item.
curtismu7 only, no AI attribution, own worktree, explicit staging, never force-push, never edit a vendored copy, Mock only, never merge. Tests first. Open the PR, save the diff for the owner's reviewer, report: PR, evidence, what it unblocks, BLOCKED questions.
```
Then add one of these:

- **8.1 W3:** `Build track B (W3 component CSS) as one PR. Ask (BLOCKED) whether the §3.1 buttons, forms and data states go in it if you are unsure.`
- **8.2 Wave 2:** `Build track C, phase <H1 | A-G and CSS | I and J | K | L> (or package <WP-x>), one PR per package, with its track H documents.`
- **8.3 Wave 4 leftovers:** `Build track D (D7 control bar, then the 4.11 pin tests), one PR each.`
- **8.4 Live Story:** `Build track E: S1+S2+S3 as one meta PR. shared/story: only after feat/readable-holds is on main.`
- **8.5 Documents:** `Do track H for the in-repo documents of waves <list>; list the owner's out-of-repo files in your report.`
- **8.6 One lab:** `Convert <lab> (the runbook, single mode).`
- **8.6b HITL, start to finish (the first test app):** `Build docs/HITL-FINAL-UI-TARGET.md from section 1a, step 0 to step <3 | 7 | 9>. shared/story: only after feat/readable-holds is on main.`
- **8.7 Sweep:** `Sweep <all | the labs> (the runbook, section 6). A sweep never builds components.`
- **8.8 Airline:** `Airline sweep (section 9 of this handoff).`

## 9. Side task: the AirGuard Airlines default

Every lab with a business story defaults to AirGuard Airlines (spec §10; detail, vocabulary and checks in `docs/specs/2026-11-28-airline-default-fleet.md`). As of 2026-11-30: 52 labs done, 41 with no business story, **23 remain** (that spec's "Remaining work" table, with what to change in each). The owner's 2026-11-30 decisions include the formerly held labs (observability-run, aeroguard-agent-governance, p1az-inspector, meridian-a2a-hop as Mock cast only) and mcp-resource-server defaulting to airlines; **AI-DEMO2 keeps Super Banking**. Work the table in its group order, one PR per lab ("AirGuard Airlines is the default vertical"), the runbook's steps 0, 1, 8, 10, 11, 12 only; hitl-mfa-lab last, after its PR #94. Nothing is in flight now; check for an open airline PR first and report it if there is one. **A flipped default is not enough: open the page and see AirGuard Airlines on it** (agent-preferences and privilege-google-secrets passed their tests and a review without it). It re-vendors no stylesheet, so it can run beside the UI work.
