# New UI, doc 1 of 2: change ONE app (HITL, or any other)

Written for: the building agent (Kimi Pro, GLM or any other). You work alone and cannot ask questions. **Owner:** curtismu7. Converting many apps is doc 2: [`NEW-UI-2-SWEEP.md`](NEW-UI-2-SWEEP.md).

## The prompt the owner pastes

Replace `<app>` (for example `hitl-mfa-lab-LAB`).

```
Change <app> to the new UI. In curtismu7/AI-DEMO-Standalone, on main, read docs/NEW-UI-1-ONE-APP.md and follow it. Only this app.
Build the shared pieces that are missing first, then stop and report (part A). After I say "continue", convert the app (part B).
shared/story: only after feat/readable-holds is on main (section 3); otherwise park it.
You cannot ask questions: write BLOCKED with the question and continue with the next step that does not depend on it.
GitHub account curtismu7 only, no AI attribution, own worktrees, explicit staging, never force-push, never edit a vendored copy in a lab, Mock only, never merge. Tests first.
```

## 1. What "the new UI" is

Open `docs/final-ui-standard/after-hitl-full-app.html` (serve that folder: `python3 -m http.server 8650 --bind 127.0.0.1`). Run "Refund $300", approve it, press Story. That is the approved look and behaviour. An app is converted when all of this is true:

1. **Header:** one row, at most 64px. Tabs, Mock or Real, Present, Help, one View menu (theme, text size), Shelf. A phone menu on small screens.
2. **Opens on the mode pop-up**, not a banner. "Got it" is not red.
3. **Colour:** one palette, light and dark. Red means the one primary button, or a refusal. Selected means a neutral fill, a red underline and bold.
4. **Messages:** chips (a word and a shape), notices, the verdict banner, the Now line, cards, wells with the deciding line marked. No side stripes, no text under 13px, no capitals for labels.
5. **Agent run** (apps that have one): chat on the left, evidence on the right; the chat and the diagram move together; approvals dock in the chat and never cover the flow; five evidence views, **one at a time**.
6. **Story** (apps that have it): dark slides in both themes, "Your turn" in amber. Live spotlight, proof counter and chapter rail only once `shared/story` has them.
7. **Words:** Ping product names; AirGuard Airlines visible on the default page of any app with a business story; no "H2 2026" labels.
8. **Nothing lost:** every feature, tab, scenario, link, test id consumer, Real mode path and recorder the app has today still works.

An app without an agent run, Story or a business story skips those items. Say "N/A: reason".

## 2. Read, in this order

1. This page.
2. [`CONVERT-A-LAB-TO-FINAL-UI.md`](CONVERT-A-LAB-TO-FINAL-UI.md), the runbook: every step in detail, the rules (section 3), the traps (section 11).
3. [`specs/2026-11-29-final-ui-standard.md`](specs/2026-11-29-final-ui-standard.md), the standard: sections 1 to 5, 9 and 10.
4. **If the app is HITL:** [`HITL-FINAL-UI-TARGET.md`](HITL-FINAL-UI-TARGET.md): owner decisions, what must survive, its acceptance list. Its section 1a step 0 (PR #94) comes before B1. Parts A and B here are its steps 1 to 3 and 4 to 9.
5. For part A: [`HANDOFF-2026-11-30-final-ui-and-airline.md`](HANDOFF-2026-11-30-final-ui-and-airline.md) sections 1B, 1C, 1D and 3, and `final-ui-standard/BUILD-MAP.md`.

Where two disagree: the standard, then this page, then the runbook. Report the disagreement.

## 3. Part A: the shared pieces

Run this in an up-to-date checkout of the meta repo:

```
git fetch -q origin main
for f in shared/agent-run/FlowView.jsx shared/agent-run/FlowControls.jsx shared/agent-run/flowSteps.js shared/agent-run/Beat.jsx \
         shared/diagram-kit/animation/arrowPlayer.js shared/diagram-kit/controls/StepperBar.jsx test/standalone-ui-components.test.mjs; do
  git cat-file -e "origin/main:$f" 2>/dev/null && echo "built    $f" || echo "MISSING  $f"; done
git ls-remote --heads origin 'refs/heads/final-ui/*'
gh pr list --repo curtismu7/AI-DEMO-Standalone --state open
```

- **All built:** skip to part B.
- **Branch `final-ui/hitl-pilot-shared` exists:** another run has started. Read it and continue it only if the owner's prompt says so; otherwise write `BLOCKED: shared pieces in progress on that branch`.
- **Missing, and no branch:** build them, once, on branch `final-ui/hitl-pilot-shared` from `origin/main`, as one **draft** PR with one commit per piece, in this order:

| # | Piece | Where it is specified |
|---|---|---|
| A1 | Chips, notices, verdict banner, Now line, cards, wells, forms and buttons (CSS) | handoff 1B, standard 3.1 to 3.5 and 3.10 |
| A2 | Flow view, its controls and the moving dot; step back and forward; the verdict line | handoff 1C, standard 4.1 to 4.4 |
| A3 | Approval card docked in the chat; sticky chat column; blue picker headings | handoff 1C, standard 3.9 and 4.5 |
| A4 | Diagram control bar | handoff 1D |
| A5 | Pins, harness and tests for all of it | handoff 1C, 2.26 to 2.30 |

Tests first for each piece. Tokens only. Rules keyed on data attributes, never bare `.chip` or `.verdict`. Add no library except `motion` at exactly `14.14.0`.

**`shared/story`: the owner said yes (2026-11-30), on one condition:** the video session's branch `feat/readable-holds` (hold.js, engine.js, the pin) is merged to `main` first. Check: `gh pr list --repo curtismu7/AI-DEMO-Standalone --head feat/readable-holds --state merged` prints a row. If it does not, write `PARKED: waits for feat/readable-holds` for Story and do everything else. When it does, start from that `main`, build track E, and change nothing else in `shared/story`. It is its own commit, after A5.

Then **stop and report**: the PR link, the test counts, what is BLOCKED, and the command to see the harness page.

## 4. Part B: the app

One worktree of the lab, named exactly like the lab, on branch `final-ui/convert` (HITL: `final-ui/hitl-pilot`), from the lab's `origin/main`. Copy the shared files byte for byte from `origin/main`, or from `final-ui/hitl-pilot-shared` while it is not merged (say which in the PR). Never change a copy in the lab.

| # | Do | Runbook |
|---|---|---|
| B0 | Check nobody else is on it; note what is already red; list every feature the app has today (tabs, scenarios, buttons, test ids, routes, Real mode, recorder) | 0, 1 |
| B1 | Palette and vendored files, with pins | 2 |
| B2 | Header; remove any second theme or text-size control; move old test ids | 3 |
| B3 | Mode pop-up with true lines | 4 |
| B4 | Chips, notices, verdict, Now line, cards, wells; selection; type | 2e, 2f |
| B5 | Agent run, Flow, docked approvals, one view at a time. **Flow is the default in HITL only**; every other app stays on Sequence | 5 |
| B6 | The app's other tabs | handoff 1F |
| B7 | Story | 6 |
| B8 | Ping names, real feature names, AirGuard Airlines | 7, 8 |
| B9 | Recorder and browser tests moved to the new ids | 9 |
| B10 | README, CLAUDE.md, content pack, talk track, `docs/FINAL-UI-CONVERSION.md` | 10, 8 |
| B11 | Verify (section 5), then the **draft** PR and the report | 11, 12 |

Commit and push after each row.

## 5. Verify, with evidence in the PR

1. The lab's own tests, build, doctor, content-pack and talk-track checks, run locally: CI can stop before them.
2. In a real browser, on your own Mock copy: every scenario to its verdict; both answers of every approval; every tab and view; Story from start to finish; keyboard only; reduced motion.
3. 1600, 1280, 900, 768 and 375px, light and dark. No sideways scroll, nothing hidden under a sticky bar, one red button at a time. **Look at the screenshots.** If you cannot view images, write "visual check NOT DONE".
4. The feature list from B0, ticked off one by one.
5. The default page shows the words "AirGuard Airlines" (apps with a business story): read it from the page, not from the code.

**Let the owner see it:** your worktree, Mock, a free loopback port the app accepts, no `.env`, `STANDALONE_ENV=/nonexistent/none`, `HOME` in a temp folder, and `GET /api/info` says mock. Put the command and URL in the PR. Never touch the owner's running container or its port.

## 6. Red CI that is not a reason to stop

- **The stylesheet check** (`check-ui-standard.sh`, checker rule V1): the lab's sheet is older than shared `main`. Almost every lab has this. Converting fixes it once the shared PR is on `main`. It also skips the steps after it, so run those locally.
- **An attribution line in an old commit on `main`** (HITL: `67d1661`). Never rewrite history, never change the check.

Any other red on the lab's `main`: write `BLOCKED: main is red: <step>` and stop. Any other red on your branch is yours.

## 7. Report, then stop

What works, what is parked and why, every BLOCKED question, PR links, the command and URL to look at it. The owner merges shared first, then the lab. After the shared merge, copy again from `main` and prove the bytes are equal. The submodule pin and the container rebuild happen on the owner's word.
