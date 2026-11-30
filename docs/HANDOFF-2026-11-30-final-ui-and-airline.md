# Handoff: the final UI standard and the AirGuard Airlines default, for the implementing agent (2026-11-30)

Written for: the GLM 5.3 agent (or any implementing agent) that does the building, alone, either **one app at a time** or as a **sweep**. This page is the entry point. It says what is done, what is left, in what order, which document governs each piece, what the owner has decided, and what you must not decide. The detail lives in the documents it links; read them, do not work from this summary alone.

**Owner:** curtismu7. **Who builds:** you. The coordinating session writes and keeps these documents; it does not build lab changes.

## 1. How the owner will start you

| The owner says | You do | Governing document |
|---|---|---|
| "Convert `<lab>`" | The whole conversion of one lab, one PR | `docs/CONVERT-A-LAB-TO-FINAL-UI.md` (sections 3 and 4) |
| "Sweep" (all, or a list) | The same, one lab at a time, with the sweep report | the runbook, section 6 |
| "Airline only: `<lab>`" or "Airline sweep" | Only the AirGuard Airlines default (runbook steps 0, 1, 8, 10, 11, 12) | the runbook, section 1; `docs/specs/2026-11-28-airline-default-fleet.md` |
| "Convert `<lab>`, build what is missing" | As single, plus building the shared components the lab needs | the runbook, section 5; `docs/final-ui-standard/BUILD-MAP.md` |
| "Build the missing components first" | Shared components only, in the order of section 4 below | `BUILD-MAP.md`; the standard |
| "Build the live Story effects" | Packages S1 to S6 | `docs/specs/2026-11-30-live-story-effects.md` |

Do only what the owner named. If a kickoff is ambiguous, write the question at the top of your report and do nothing irreversible.

## 2. Read first, in this order

1. `docs/CONVERT-A-LAB-TO-FINAL-UI.md`: the runbook. Its section 3 (rules, and what to do when you would "ask") holds for everything here.
2. `docs/specs/2026-11-29-final-ui-standard.md`: the contract. §1 acceptance criteria and "Takes keep working", §2 tokens, §3 components (3.8 Story and video, 3.9 picker headings, 3.10 class names), §4 Flow view, §5 header, §6 and 6b rollout, §9 Ping names, §10 the airline default.
3. `docs/final-ui-standard/` (the mock pack; `assets/final-ui.css` holds the values) and `docs/final-ui-standard/BUILD-MAP.md` (what exists, what to build, decisions D1 to D7).
4. `docs/specs/2026-11-28-airline-default-fleet.md`: the airline vocabulary, acceptance checks, the 2026-11-30 decisions and the "Remaining work" table (25 labs).
5. `docs/specs/2026-11-30-live-story-effects.md`: spotlight, proof counter and chapter rail in live Story.
6. `docs/AGENT-RUN-ADOPTION-GUIDE.md`, `shared/story/ADDING-TO-A-LAB.md`, `shared/story/VIDEO-ROLLOUT.md`, `docs/specs/2026-11-29-one-palette.md`, `shared/th-bridge/README.md`.
7. `~/Development/STANDALONE-RULES.md` (the rulebook; the runbook's section 2 item 8 says when the standard wins over it).

## 3. Where things stand (2026-11-30)

**On `main` (merged):**

| PR | What |
|---|---|
| #741, #758, #759, #760, #47 | One palette, rule T4, rollout scripts, the privilege-demo pilot (wave 0) |
| #775, #781 | Wave 1: tokens, neutral selection, contrast gate, checker rules S1/T5/C2/P10, the hard gates (`ui-walk.mjs`, `check-pins.sh`, the allowlist guard, structure tests) |
| #782 | Wave 4: one-row header with the nav slot, mode modal restyle, story overlay tokens |
| #784 | The video program, shared half: chapter rail, run receipt, spotlight, compare, claim chips, `proof.js`, the light-theme slide fix |
| #788 | Standard rules of 2026-11-29/30 (evidence views, live reveal, honest labels, Story wiring, takes, picker headings, class names, the Ping names glossary) |
| #789 | `scripts/fleet-drift.mjs` (report-only drift of vendored packages) |
| #793 | The conversion runbook and the build map |
| #794 | The Story and video mock page (`after-story.html`) and the live Story decisions |
| #795 | The live Story effects spec |

**Not built yet (shared components):**
1. **W3 component CSS** in `shared/standalone-ui.css`: `.chip[data-tone]`, `.code-tag`, `.notice[data-tone]`, `.verdict`, `.now`, `.card`/`.card-grid`, `.well`, `.code .ln.hl`, `.step-num` (standard §3.2 to §3.5). **The last planned change to the stylesheet before the fleet re-vendor pass.**
2. **Wave 2** (`BUILD-MAP.md` sections 1 and 2): the Flow view and its animation layer, the Flow controls, the beat slot and the shared approval card (D1, D2), the verdict JSX and status line, the `.evcol` chips, the JsonPane region, type and caps in the shared components, the picker group headings (§3.9), the J1 extension, the motion version check, the mocks harness.
3. **Wave 4 leftovers:** the shared diagram control bar (D7, `BUILD-MAP.md` 4.10); the top-menu, mode-modal and story pin tests and `check-top-menu.sh --pin` (4.11).
4. **Live Story effects** (packages S1 to S6 of the live Story spec).
5. **A per-lab label override for `shared/evidence/lanes.js`** so labs can show Ping product names: waits for the owner (standard §9.4 question 2).

**Labs:**
- No lab has been converted under the runbook yet (no lab has `docs/FINAL-UI-CONVERSION.md`).
- **hitl-mfa-lab-LAB PR #94** (Agent run and Story fixes, built and reviewed) is open; its CI shows `build` and `secrets` red, cause not yet verified. Do not convert hitl until #94 is merged or closed.
- **Airline default:** 50 labs done, 41 have no business story, **25 remain** (the airline spec's "Remaining work" table).
- **Two airline PRs are already open** from a build the owner stopped: agent-preferences-lab-LAB #32 and privilege-google-secrets-LAB #13. Unpushed local work for agent-mcp-door-demo and intent-console also exists in a worktree you must not adopt. Ask the owner (as a `BLOCKED` question) what to do with these before converting those four labs.
- Many labs have open `palette-rollout-*` PRs from a fleet re-vendor runner that has stopped. They are **in flight** for the runbook (section 6): do not push to them.

## 4. The order of work

Unless the owner says otherwise:

1. **Airline only** (it does not re-vendor stylesheets, so it does not wait for W3): the 25 labs in the airline spec's table, one at a time, group A first, then B, C, D, and hitl last (after #94).
2. **Shared components, when the owner says "build"**: W3 component CSS, then wave 2 (`BUILD-MAP.md` phases 1 to 5), then the wave 4 leftovers, then the live Story effects (S1 to S3 in `shared/story` need the owner's go, because another session owns that folder).
3. **Full conversions** (the runbook, single or sweep), pilots first (`hitl-mfa-lab-LAB`, `customer-agent-LAB`). A sweep waits for the W3 component CSS before it re-vendors any stylesheet (the runbook, section 6). Steps that need an unmerged component are parked, never faked.

## 5. Owner decisions on record (binding; do not re-open)

**2026-11-29:** the Flow view is an opt-in fifth view; a soft glow on the packet; `motion@14.14.0` lives in shared; red is only the primary button and deny; the waiting card is navy with an amber edge (`--warn-bg: var(--surface-2)` in both themes); Transfer gate, Diagram and Talk track are their own pages; one theme control (the header View menu); slide cards stay dark in both themes; the chapter rail is on by default in the video; BUILD-MAP decisions D1 to D7 (sticky chat column, a shared approval stepper, a separate motion check script, beam rules in Flow only, a pin for `shared/evidence`, a TopMenu nav slot, the shared diagram control bar).

**2026-11-30:**
- Sequence and Movie reel are never on screen together; every view updates live; a retry after a hold continues the same run; the verdict comes from the HTTP status; a run is labelled REAL only when its hops are real (standard §1 criteria 13 to 16).
- Group headings in pickers and menus are blue (`--link`), never grey (standard §3.9).
- New shared rules are keyed on data attributes (standard §3.10).
- Actor labels use Ping product names (standard §9; rows marked "owner must confirm" are not applied).
- Live Story mode shows the spotlight, the proof counter and the chapter rail (standard §3.8; the live Story spec).
- Wave 4's removed test ids get no compatibility ids: each lab's take and e2e move to the new controls in the same PR, with a rehearsal.
- AirGuard Airlines everywhere a lab has a business story, including observability-run, aeroguard-agent-governance, p1az-inspector and meridian-a2a-hop (Mock cast only); mcp-resource-server defaults to airlines; **AI-DEMO2 keeps Super Banking** (standard §10, the airline spec).
- You (GLM 5.3) build; sweep or one app at a time.

## 6. Open questions only the owner answers

Write each as a `BLOCKED` question when it affects your lab; never decide it:

1. The glossary rows marked "owner must confirm" (standard §9.4), and the per-lab label override (§9.4 question 2).
2. px sizes and all-caps in the Story overlay, against the type rules (standard §3.8).
3. Prefixing the overlay's `.verdict` class (`story-verdict`).
4. Whether "dim and box without magnify" is acceptable for the live spotlight if the follow-the-target zoom is not stable (live Story spec §9).
5. The nine colour tokens exempt from the contrast test but not in the guide (`--flow-beam-idle`, `--node-rest`, `--on-accent-border`, `--phone-wall-1/2/3`, `--primary-edge`, `--shadow-ink`, `--shell-edge`).
6. ai-guard-demo-LAB's hand-vendored stylesheet and observability-run-LAB's edited agent-run files: who owns them, and which copy wins.
7. What to do with agent-preferences-lab-LAB #32, privilege-google-secrets-LAB #13 and the unpushed airline work for agent-mcp-door-demo and intent-console.
8. Who runs the fleet re-vendor pass (§6b), and when.

## 7. Boundaries

- **`shared/story/`** belongs to the Claude session `ai-demo-standalone-aa`. Do not edit it without the owner's go (it asked for a heads-up).
- **The fleet re-vendor pass** has no owner right now. Do not run `scripts/rollout-palette.mjs` across the fleet; per-lab copying inside a conversion is fine (the runbook's step 2).
- **AI-DEMO2** is out of scope and read-only.
- **Running containers** are the owner's (the Demo Shelf). You never restart one.
- **Other agents' branches, worktrees and PRs**: never push to, adopt or close them.
- **Merging**: never. The owner merges on "merge N".

## 8. Kickoff prompts (the owner pastes one)

**One lab, full conversion:**
```
You are converting <lab> to the final UI standard. Read docs/HANDOFF-2026-11-30-final-ui-and-airline.md in curtismu7/AI-DEMO-Standalone first, then the runbook docs/CONVERT-A-LAB-TO-FINAL-UI.md and everything it lists.
Mode: single. Convert only <lab>. You cannot ask questions: where the runbook says stop and ask, write BLOCKED with the question and change nothing in that lab.
curtismu7 only, no AI attribution, own worktree, explicit staging, never force-push, never edit a vendored copy, Mock only, never merge.
Open the PR, save the diff for the owner's reviewer, then report: PR, done, parked, BLOCKED questions.
```

**Airline sweep:**
```
You are giving labs the AirGuard Airlines default, one lab at a time. Read docs/HANDOFF-2026-11-30-final-ui-and-airline.md in curtismu7/AI-DEMO-Standalone first,
then docs/specs/2026-11-28-airline-default-fleet.md (all of it, including "Decisions (owner, 2026-11-30)" and "Remaining work") and the runbook's sections 1, 3, 4 (steps 0, 1, 8, 10, 11, 12) and 6.
Mode: airline sweep over the "Remaining work" table, in its group order; hitl-mfa-lab-LAB last and only after its PR #94 is merged. One PR per lab, titled "AirGuard Airlines is the default vertical".
Check each lab's open PRs first: agent-preferences-lab-LAB #32 and privilege-google-secrets-LAB #13 already exist; treat those labs as in-flight and report them.
Same rules as a conversion. A blocked lab gets a row and you go on. Never merge.
```

**Full sweep:**
```
You are sweeping the Ping demo labs to the final UI standard, one lab at a time. Read docs/HANDOFF-2026-11-30-final-ui-and-airline.md in curtismu7/AI-DEMO-Standalone first, then the runbook and everything it lists.
Mode: sweep, list: <all | the labs>. Follow the runbook's section 6: the W3 gate before the first lab, the order, the states, one at a time, the stops and the sweep report. A sweep never builds components. Never merge.
```

**Build the missing components:**
```
You are building the shared components the final UI standard still lacks. Read docs/HANDOFF-2026-11-30-final-ui-and-airline.md in curtismu7/AI-DEMO-Standalone first, then docs/final-ui-standard/BUILD-MAP.md, the standard, and the runbook's sections 3 and 5.
Build in this order, one PR per component group, tests first: W3 component CSS; then wave 2 (BUILD-MAP phases 1 to 5); then the wave 4 leftovers. Do not touch shared/story without the owner's go.
curtismu7 only, no AI attribution, own worktree, explicit staging, never force-push, Mock only, never merge. After each PR: report the PR, the evidence, and which labs it unblocks.
```
