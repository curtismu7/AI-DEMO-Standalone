# HITL MFA Lab: the approved final UI target

**Status:** agreed (owner, 2026-11-30, in chat). **Owner:** curtismu7. **Tier:** 2. **Written for:** the building agent (Kimi Pro, GLM or any other) that works alone and cannot ask questions. **Start from [`NEW-UI-0-BUILD-COMPONENTS.md`](NEW-UI-0-BUILD-COMPONENTS.md), then [`NEW-UI-1-ONE-APP.md`](NEW-UI-1-ONE-APP.md); this page holds what is special to HITL.** It takes `hitl-mfa-lab-LAB` from today to the new UI, including the shared pieces that do not exist yet.

**Reference:** `docs/final-ui-standard/after-hitl-full-app.html`. Open it, pick "Refund $300", approve it, then press Story. Serve the folder (`python3 -m http.server 8650 --bind 127.0.0.1`).

The standard (`docs/specs/2026-11-29-final-ui-standard.md`) and the runbook (`docs/CONVERT-A-LAB-TO-FINAL-UI.md`) still rule. This page only says what is specific to HITL. Where the mock and the standard disagree, the standard wins, except for the decisions in section 1.

## 1. Decided by the owner for this lab
1. The mock's layout and behaviour are the target.
2. **Flow is the default evidence view.** `EvidenceColumn` gets `views` including `"flow"` and `defaultView="flow"`. Every other lab keeps Sequence.
3. **The airline story is refunds:** an AirGuard Airlines agent refunds a passenger, and a person says yes above the bar.

Not decided by that approval: any question in section 6 of the handoff (including question 4, magnify or not: the mock does not magnify, so question 4 stays open) and the glossary rows in §9.4 of the standard.

## 1a. Build it start to finish

**Read, in this order:** this page; the runbook `docs/CONVERT-A-LAB-TO-FINAL-UI.md` (its section 3 rules bind you); `docs/HANDOFF-2026-11-30-final-ui-and-airline.md` sections 1B, 1C, 1D, 1E and 3 (what each shared piece is); the standard `docs/specs/2026-11-29-final-ui-standard.md` sections 1 to 5, 9 and 10.

**You build the missing shared pieces too.** The owner wants one app finished first, to test. So for this pilot "park it as BLOCKED" in section 2 does not apply to tracks B, C and D: build them, in shared, then use them here. **`shared/story`: the owner said yes (2026-11-30), on one condition:** the video session's branch `feat/readable-holds` (hold.js, engine.js, the pin) is merged to `main` first. Check: `gh pr list --repo curtismu7/AI-DEMO-Standalone --head feat/readable-holds --state merged` prints a row. If it does not, write `PARKED: waits for feat/readable-holds` for Story and do everything else. When it does, start from that `main`, build track E, and change nothing else in `shared/story`.

**Check before building.** Run `git fetch`, then search `origin/main`, open PRs and remote branches for each piece. If someone has built it, use theirs and say so.

**Where the work goes.** Two repos, one branch each, so the owner can see the whole app before anything merges:

| Repo | Branch, from its `origin/main` | Holds |
|---|---|---|
| `curtismu7/AI-DEMO-Standalone` | `final-ui/hitl-pilot-shared` | shared pieces only, with their tests and pins |
| `curtismu7/hitl-mfa-lab-LAB` | `final-ui/hitl-pilot` | the lab: copies vendored byte for byte from the branch above, and lab code |

Each in its own worktree. Commit per step, push after each step, explicit staging, never force-push. Open both PRs as **drafts**. Never merge.

| Step | Repo | Build | Done when |
|---|---|---|---|
| 0 | lab | Branch from `origin/main`. If PR #94 is still open, merge its branch `fix/agent-run-story` into yours (it merges cleanly, checked 2026-11-30) | the lab's tests pass |
| 1 | shared | Track B: the chip, notice, verdict, Now line, card and well CSS | its tests, `palette-contrast`, checker: no new failures |
| 2 | shared | Track C: Flow view, beat slot, approval card, verdict line, controls, pins | Map tests, and the mocks harness renders it |
| 3 | shared | Track D7: the diagram control bar | its tests |
| 4 | lab | Vendor all of it, re-pin, header, palette, chips, notices (rows 1 to 3) | lab tests, build, doctor |
| 5 | lab | AirGuard Airlines (section 4) | the default page says it |
| 6 | lab | Agent run, Flow by default, docked beats, API calls, fold and full screen (rows 4 to 7, 12 and 13) | section 6 checks 1 to 4 |
| 7 | lab | Transfer gate, Diagram, Talk track (rows 8 to 10) | section 3 checklist |
| 8 | both | Story (row 11), once `feat/readable-holds` is on `main` (section 1a) | section 6 check 6 |
| 9 | lab | Everything in section 6 | evidence in the PR |

Stop and report after step 3 and after step 7, with both PR links, so the owner can look. If a step cannot be finished, push what is done, write `BLOCKED:` with the question, and continue with the next step that does not depend on it.

**How the owner looks at it.** Run your copy in Mock from your worktree, on a free port from 7681 to 7689 (the lab accepts 7680 to 7689 only, and 7680 is the owner's), with no `.env` in the worktree, `STANDALONE_ENV=/nonexistent/none` and `HOME` set to a temp folder. Confirm `GET /api/info` says mock, and put the command and the port in the PR. The owner's container on 7680 is rebuilt only on the owner's word.

**CI that is red before you start, and is not yours (checked 2026-11-30):**
- `build` fails on `main` at the stylesheet check: the lab's `standalone-ui.css` is older than shared `main`. That step also hides the build and doctor steps after it, so run those locally. It stays red on your branch until the shared branch merges, because CI compares with shared `main`.
- `secrets` fails on `main` because commit `67d1661` (the #88 squash) carries an attribution trailer. Never rewrite history and never change that check; it is the owner's decision. Your own commits must add none.

Anything else red is yours.

**When the owner approves the look:** they merge the shared PR first, then you re-vendor from `main` (bytes must be identical), re-pin, and they merge the lab PR. The shared CSS change makes other labs red at their own stylesheet check until each is re-vendored. Say so in the shared PR.

**Never:** merge; force-push; edit a vendored copy in the lab; add Tailwind, shadcn, Radix or lucide; switch a mode or call a tenant; touch another agent's worktree, branch or container; kill by port or name; print or read a secret or `.env`; write an AI attribution anywhere; use a GitHub account other than `curtismu7`; put names, emails or home-folder paths in a repo.

## 2. What to build, taken from the mock
Each row names the shared piece. If it is not on `main`, it comes from your shared branch (section 1a). Never build a lab-local substitute.

| # | In the mock | Comes from |
|---|---|---|
| 1 | One-row header: tabs, Mode, Demo or Story, Present, Help, View, Shelf. Selected is a neutral fill, a red underline and bold | shared `top-menu` (done) |
| 2 | The mode modal on open; "Got it" is not red | shared `mode-modal` (done) |
| 3 | Chips, notices, verdict banner, Now line, cards, wells with the deciding line marked | W3 (track B) |
| 4 | Chat column: sticky at 900px and wider, only the transcript scrolls, composer always visible. Quick prompts and the grouped picker (blue headings). After a run, "Try next" | wave 2 (track C, 2.11) |
| 5 | Chat drives the flow: the tool-call row and the packet for a hop appear together; a held hop stops both | wave 2 (2.1 to 2.10) |
| 6 | **The beat is docked in the chat** on Agent run, for every kind: consent, MFA code, CIBA, PingID push, Privilege hold (two steps: release, then PingID). Same container through every phase; focus goes in, then back to the composer | wave 2 (2.11, 2.12, 2.14) |
| 7 | Five evidence views, **one at a time**. Step rail and one detail card with Hop or Box. Replay, Pause, Prev, Next, speed | wave 2 |
| 8 | Transfer gate: pick, or set the bands and call; the approval opens in `FloatingDialog` `noBackdrop` beside the flow and the flow narrows so nothing is covered (1100px and wider); below 600px a bottom sheet | track F |
| 9 | Diagram: control bar, boxes that move and open, Reset positions | D7 (track D) |
| 10 | Talk track: beats, each with a "Run" link to its scenario | track F; handoff question 7 decides the fleet, not this lab |
| 11 | Story: dark opening and closing slides; spotlight that leaves the page scrollable; proof counter under the header, hidden until a run has hops; chapter rail under the Story bar; "Your turn" is an amber chip, no blink; Next is not red, so Approve stays the only red | track E (S5), once `feat/readable-holds` is on `main` |
| 12 | The API call on every step (call bar, detail, rail, Sequence, chat row, run record); an answer shows the call it answers. The routes are the lab's own (`server/src/trace.js`); the policy runs in process, so its step says "No API call" | A7, standard §1 criterion 19 |
| 13 | The agent folds to the side; a view or the details fill the page; a hold opens the agent; Answer from full screen | A8, standard §1 criterion 20 |

Below 900px the evidence comes first and the dock is fixed to the bottom, in front of the page.

## 3. What the mock does not draw and you must keep
The mock is not a feature list. These work in HITL today and must work after:
- **Real mode** (#95: every scenario's own call goes to the real door with its own amount). The mock's locked Real button is a mock shortcut. Never relabel a simulated run as Real, and never turn a 4xx into ALLOWED.
- The Mock and Real mode control with its 409 behaviour, Reset, the pack selector, workspace isolation.
- Run observability, gateway trace, token reel, hop detail with RFC references, copy buttons, save run, VerifyMark, return link, Shelf link, PingID setup, the phone dialog, the help dialog, `?box=` and tab hashes.
- All eight scenarios and their ids: `HITL MFA CIBA PUSH DENY PRIVILEGE REPLAY BOUND`. The mock adds a ninth, `$120 ALLOW`. Add it only if `policyData.js` and its tests stay honest (it is a permit in the same engine).
- The receipt rules: one use, bound to its amount, expiry. The shared approval card's countdown and stepper (BUILD-MAP D2).
- The sentence that says human beats run only in the Transfer gate tab becomes false when row 6 lands: remove it in that PR, not before.

## 4. Airline words
- Follow the canonical vocabulary in `docs/specs/2026-11-28-airline-default-fleet.md`: brand AirGuard Airlines, host `airguard`, its cast names. **The mock's people and agent name (Jordan Lee, Dana Whitfield, refunds agent) are sample text, not names to copy.** The story (a refund to a passenger) is what was approved.
- The tool stays `create_transfer`. Tenant objects and Privilege names stay. Real mode is untouched.
- The brand must be **visible on the default page** (the mock shows it in the page intro and the chat header). A flipped default that no page shows is not done.
- The video is released: change the Mock cast and defaults only. Re-recording is the owner's step.

## 5. Order
Section 1a. A later fleet conversion of other agent-run labs starts at its step 4, because the shared pieces will be on `main`.

## 6. Acceptance (evidence in each PR)
1. Every scenario ends in the verdict its lesson states, in Mock, driven in a browser. Approve and Deny both tried wherever there is a beat; a wrong MFA code shows its error and keeps the beat open.
2. Exactly one evidence view is visible at any time. Switching view mid-run keeps the run going.
3. Hop numbers in the chat, the step rail, the flow and the sequence agree.
4. One solid-red control per state: Send when idle, the beat's approve while held (Send greyed), never two.
5. 1600, 1440, 1024, 900, 768 and 375px, light and dark: no horizontal page scroll, header at most 64px, nothing under the dock or the Story bar, the last chat line fully visible above the composer.
6. Story from Start to Finish in **light** and dark, with the run answered by the visitor; Back and Exit work; the page scrolls under the dim.
7. Keyboard only: run, answer, walk the steps, open and close Help, Reset (Cancel has the focus).
8. Reduced motion: arrows drawn, no packet, run still completes.
9. Section 3's list checked off one by one. The lab's own tests, `doctor`, content pack and talk-track drift tests pass.
10. Screenshots read by the builder, not only taken.

## 7. Traps the mock hit (do not repeat)
- The chat column's height must come from where it starts on the page, not only from the viewport. Otherwise the sticky composer covers the last message.
- The approval line belongs after the held hop, not after the last hop.
- The header stops fitting one row below about 880px. The shared header handles this; do not add a lab media query.
- The gate's floating approval covered the flow it belongs to until the flow made room for it.
- Two red buttons (Approve and Story's Next) on one screen.
- A diagram edge drawn behind an unrelated box reads as a connection. Move the box.
