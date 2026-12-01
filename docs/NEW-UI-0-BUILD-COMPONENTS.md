# New UI, doc 0 of 3: build the missing components

Written for: the building agent (Kimi Pro, GLM or any other). You work alone and cannot ask questions. **Owner:** curtismu7.

The three docs, in the order they are used:
0. **This one:** build the shared components once. One agent only.
1. [`NEW-UI-1-ONE-APP.md`](NEW-UI-1-ONE-APP.md): change one app (HITL first). Needs these components on `main`.
2. [`NEW-UI-2-SWEEP.md`](NEW-UI-2-SWEEP.md): change all apps. Needs one finished app the owner approved.

## The prompt the owner pastes

```
Build the missing shared components of the new UI. In curtismu7/AI-DEMO-Standalone, on main, read docs/NEW-UI-0-BUILD-COMPONENTS.md and follow it. Do not change any app.
Commit and push after each component, one draft PR. Stop and report when done.
You cannot ask questions: write BLOCKED with the question and continue with the next component.
GitHub account curtismu7 only, no AI attribution, own worktree, explicit staging, never force-push, Mock only, never merge. Tests first.
```

## 1. Look at the target first

Serve `docs/final-ui-standard/` (`python3 -m http.server 8650 --bind 127.0.0.1` in that folder) and open:
- `after-hitl-full-app.html`: the whole app, working. Run "Refund $300", approve it, open every evidence view, press Story. **This is the approved look and behaviour.**
- The page named beside each component below.

`docs/final-ui-standard/assets/final-ui.css` holds the normative values. The mock pages are a reference: never copy a page, its script or a `.review` rule into `shared/`.

## 2. What exists already (use it, do not rebuild it)

Palette and tokens; neutral selection; the one-row header (`shared/top-menu`); the mode pop-up (`shared/mode-modal`); Sequence and Movie reel never shown together; dark Story slides and the readable holds. The list with PR numbers is in [`HANDOFF-2026-11-30-final-ui-and-airline.md`](HANDOFF-2026-11-30-final-ui-and-airline.md) section 1A.

## 3. Check before you build

In an up-to-date checkout:

```
git fetch -q origin
for f in shared/agent-run/FlowView.jsx shared/agent-run/FlowControls.jsx shared/agent-run/flowSteps.js shared/agent-run/Beat.jsx \
         shared/diagram-kit/animation/arrowPlayer.js shared/diagram-kit/controls/StepperBar.jsx test/standalone-ui-components.test.mjs \
         shared/evidence/CallLine.jsx shared/agent-run/FullScreen.jsx; do
  git cat-file -e "origin/main:$f" 2>/dev/null && echo "built    $f" || echo "MISSING  $f"; done
git ls-remote --heads origin 'refs/heads/final-ui/*'
gh pr list --repo curtismu7/AI-DEMO-Standalone --state open
```

- **On 2026-12-01 A1 to A6 are on `main` (#836). A7 and A8 are the work that is left**; build them on branch `final-ui/a7-a8`, one draft PR.
- Built: skip that component.
- Branch `final-ui/hitl-pilot-shared` exists and you did not create it: write `BLOCKED: another run has started on that branch` and stop.
- Otherwise: create it from `origin/main` in your own worktree, and open one **draft** PR after the first push.
- If `origin/main` moves in `shared/` while you work, merge it into your branch (never rebase a pushed branch) and rerun the tests.

## 4. The components, in this order

Work through one at a time: failing tests, code, tests pass, look at it in a browser in light and dark at 1600 and 375, commit, push. `BUILD-MAP.md` is [`final-ui-standard/BUILD-MAP.md`](final-ui-standard/BUILD-MAP.md); "handoff" is the file in section 2; "standard" is [`specs/2026-11-29-final-ui-standard.md`](specs/2026-11-29-final-ui-standard.md).

### A1. Messages and surfaces (CSS) — every app needs this
- **Build in** `shared/standalone-ui.css`: `.chip[data-tone]` (word and shape), `.code-tag`, `.notice[data-tone]`, `.verdict[data-verdict]`, `.now`, `.card` and `.kv`, `.well`, `.code .ln.hl`, `.step-num`, `.field-error`, quiet, danger and disabled buttons, starter picks, form fields, the four data states.
- **Spec:** standard 3.1 to 3.5, 3.10; handoff 1B. **Look:** `after-components.html`, `after-shell.html`.
- **Tests:** new `test/standalone-ui-components.test.mjs`; every text-on-tint pair added to `test/palette-contrast.test.mjs`.
- **Trap:** 45 to 76 labs already define `.verdict`, `.chip` and `.step-num`. Key every rule on its data attribute. Keep `[hidden]` the last rule.

### A2. Flow view and the moving dot — apps with an agent run
- **Build in** `shared/agent-run/`: `FlowView.jsx`, `FlowControls.jsx`, `flowSteps.js`; step back and forward in `useRevealedHops.js`; Flow as an opt-in fifth view in `EvidenceColumn.jsx`; the always-mounted verdict line. **In** `shared/diagram-kit/animation/`: `arrowPlayer.js` and `ArrowAnimation.jsx`, promoted from `hitl-mfa-lab-LAB` #88.
- **Spec:** standard 4.1 to 4.4 and 4.6; handoff 1C items 2.1 to 2.10. **Look:** `after-agent-run.html`.
- **Must hold:** the chat row and the dot for a hop appear together; a held hop stops both; one view at a time; default stays Sequence; reduced motion draws the end state; cancelling a run leaves no inline style behind.
- **Only library allowed:** `motion` at exactly `14.14.0`.

### A3. Approval card docked in the chat — apps with an agent run
- **Build in** `shared/agent-run/`: the `beat` slot in `AgentColumn.jsx`, `Beat.jsx` with the approval steps and the receipt countdown, the sticky chat column, the blue group headings in the prompt picker.
- **Spec:** standard 3.9 and 4.5; handoff 1C items 2.11 to 2.18 and "Approval card required tests" (each fails first). **Look:** `after-dialogs.html`, `after-agent-run.html`.
- **Must hold:** one container through every phase; focus goes in, then back to the composer; a failed approve never says it worked; the last chat line is never hidden under the composer; Send is greyed while a card is open, so there is one red button.
- **Trap:** no Tailwind, shadcn, Radix or lucide. Port logic only.

### A4. Diagram control bar — apps with a diagram
- **Build in** `shared/diagram-kit/controls/`: Simulate, Pause, Prev, Next, Speed, Reset, "Step N of M", promoted from privilege-gateway-client's `stepper.js`, `useRunStepper.js`, `StepperBar.jsx`.
- **Spec:** handoff 1D; BUILD-MAP 4.10 and decision D7. **Look:** `after-diagram.html`.
- **Must hold:** Reset restores positions and cancels a running draw; full keyboard use.

### A5. Pins, harness and gates
- The agent-run stylesheet cleanup (2.19 to 2.25), the J1 extension, the `motion` version check, the mocks harness, pins for every package you touched, the badge-overlap walk.
- The mocks harness vendors the shared component packages byte-for-byte with `cp`: never hand-edit a mock copy. `test/agent-ui-mocks-vendored.test.mjs` checks that synchronization, the exact Motion pin, and the component-test globs in `agent-ui-mocks/web/vite.config.js`.
- **Spec:** handoff 1C items 2.19 to 2.30; BUILD-MAP, including "Approval card required tests".

### A6. Live Story effects — apps with Story
- Spotlight, proof counter and chapter rail in live Story. The owner's go for `shared/story` is given (2026-11-30) and `feat/readable-holds` is on `main` (#814), so this may start.
- **Spec:** [`specs/2026-11-30-live-story-effects.md`](specs/2026-11-30-live-story-effects.md), packages S1, S2, S3 and S4 only; S5 and S6 are per app. **Look:** `after-story.html` and Story in `after-hitl-full-app.html`.
- **Change nothing else in `shared/story`.** Open a question instead (handoff section 6) for magnify, text size and the `.verdict` class name.

### A7. The API call line — apps with an agent run
- **Build in** `shared/evidence/`: `CallLine.jsx` (the line) and `calls.js` (which call a hop sent, or answers), used by `StepDetailPanel.jsx`, `SequenceView.jsx` and `MovieReel.jsx`. **In** `shared/agent-run/`: the call bar under every view in `EvidenceColumn.jsx`, the chat's tool row in `AgentColumn.jsx`, the run record's "API call" column where the shared package draws one.
- **Data:** the hop's existing `request` (`{method, url, headers, body}`) and `response` (`{status, ...}`). Add one optional hop field, `answers: <n>`, for a hop that is the answer to hop n. Labs send it; with it missing, pair only when the hop goes back between the same two actors and exactly one unanswered call fits. Otherwise show no pairing. Some labs record `request` as text whose first line is `POST /path`: read that line; show other text as it is.
- **Spec:** standard §1 criterion 19. **Look:** `after-hitl-full-app.html`: run "Refund $120", click each step, then Sequence; run "Refund $300" and look at the hold; run "$2,500".
- **Must hold:** one component draws the line everywhere; nothing is invented; a secret header is a placeholder in every place; a 4xx keeps its status and tone; a long URL wraps; `{}` as a request means "No recorded request".

### A8. Fold the agent, and full screen — apps with an agent run
- **Build in** `shared/agent-run/`: `FullScreen.jsx` (the frame, its bar, focus and inert), fold in `AgentRunLayout.jsx` and `AgentColumn.jsx`, the buttons in `EvidenceColumn.jsx` and `StepDetailPanel.jsx`.
- **Spec:** standard §1 criterion 20. **Look:** `after-hitl-full-app.html`: the arrow in the agent's header, then Full screen on the view and on the detail, then the Details switch; run "Refund $300" while folded.
- **Must hold:** on by default in every lab that uses the layout, with no prop needed, and no existing test id changes; hidden, not unmounted; a hold always opens the column; Answer focuses the card; Escape inside an open dialog or select closes that first; Story and takes work as before; the Flow canvas refits and keeps moved boxes; never the browser's Fullscreen API.

## 5. Rules

- Work only in the meta repo. **Change no app**, no lab, no container, no proxy, no tenant.
- **Do not change `shared/top-menu`, the Mode control or any existing test id, and add no compatibility ids** (owner, 2026-11-30): the old header ids stay gone and each lab moves off them when it is converted. If you think the header needs a change, write `BLOCKED` with the question.
- **When building the component PR itself, do not copy the new files into labs and do not start the fleet re-vendor.** A1 changes `standalone-ui.css` again, so every lab would need a second pass, and a copy without a conversion fails the lab's own tests (tried on 4 labs). Once the required components are merged to `main`, a single-app conversion copies them byte for byte under `NEW-UI-1-ONE-APP.md`; this component-build step alone never authorizes a fleet pass.
- Check `uptime` before heavy runs; use `air-test` when the Air is reachable, and say when you ran locally.
- Tokens only: no hex, no `rgba()`, no font size under 13px, no side stripe over 1px, no all caps, red only for the one primary button and deny.
- Every changed package: README, pin regenerated with the package's own command, tests.
- Never edit `scripts/ui-pattern-converted.txt` and never weaken, skip or delete a test or checker rule.
- The binding decisions D1 to D7 in BUILD-MAP and handoff section 3 are settled. Questions in handoff section 6 are the owner's: write `BLOCKED`.

## 6. Check the whole set before you report

1. `node --test test/*.test.mjs scripts/*.test.mjs` and `node --test shared/*/*.test.mjs` (CI does not run the second), with counts. Say what was red on `main` before you started.
2. `node scripts/check-ui-patterns.mjs --require-checkout`: no failure that `main` does not have. `ui-patterns` is red on `main` because labs carry an older stylesheet; that stays red until the sweep.
3. Break your own code on purpose (remove the hold stop, the focus return, the cap, the reset) and show that a test fails each time.
4. **Where the component provides the named feature**, prove it in a browser on the mocks harness: light and dark; 1600, 1280, 900, 768, 375; keyboard only; reduced motion; a long name; the empty state. **Look at the screenshots.** If you cannot view images, write "visual check NOT DONE". Where there is a production export/import path, execute the production artifact in a browser context with `acceptDownloads: true`; read the actual export/import bytes and use a debugger attached to that same browser when measuring it (§11.10). Where there is saved state or advanced Story tools, review the no-saved-state and returning-user paths and the approved progressive-disclosure/reduced-motion behavior; an unapproved set of default-collapsed tools stays an owner question (§11.11). Otherwise record **N/A:** with the component and missing feature; an applicable but unreached path remains **NOT VERIFIED**, not N/A.
5. **Where provided,** prove the docked chat and rollout geometry, not just component selection (§11.12 to §11.14). A real non-empty run's question, decisive control and composer fit in the first viewport at 1440×900; verify the final outcome without calling partial visibility a complete conclusion. Measure transcript and composer rectangles, then the Story diagram and caption at desktop, tablet and phone widths in full-page screenshots. An inaccessible target or narrowed viewport crop is not proof. A mock without a docked chat or Story records **N/A:** with the missing feature; an incomplete applicable browser run remains **NOT VERIFIED**.
6. Compare each component with its page in section 4 and list every difference.
7. **Update the standard with what you learned.** Follow standard §11.9: record each durable lesson with its evidence, test and unhappy path, or report "no new durable lesson" and why. Keep unresolved questions OPEN or BLOCKED; never present a branch result or builder-reported check as merged acceptance. Apply the evidence limits in §11.15 to §11.17 to this report. Put a standard clarification in this PR when it accurately describes this implementation and changes no owner decision. A contradiction or new owner decision is BLOCKED, not a silent edit. Do not change an app merely to record a lesson.

## 7. Report, then stop

PR link. For each component: built, parked or BLOCKED (with the question), test counts, the command to see it, differences from the mock. List the standard lesson and its evidence, or "no new durable lesson", and every open acceptance question. Then `shasum -a 256 shared/standalone-ui.css`. The owner has it reviewed and merges it. Nothing in any app changes until doc 1.
