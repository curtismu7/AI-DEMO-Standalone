# New UI, doc 1 of 3: change ONE app (HITL, or any other)

Written for: the building agent (Kimi Pro, GLM or any other). You work alone and cannot ask questions. **Owner:** curtismu7. The components come first: [`NEW-UI-0-BUILD-COMPONENTS.md`](NEW-UI-0-BUILD-COMPONENTS.md). Converting many apps is [`NEW-UI-2-SWEEP.md`](NEW-UI-2-SWEEP.md).

## The prompt the owner pastes

Replace `<app>` (for example `hitl-mfa-lab-LAB`).

```
Change <app> to the new UI. In curtismu7/AI-DEMO-Standalone, on main, read docs/NEW-UI-1-ONE-APP.md and follow it. Only this app.
The components must already be on main: if the check in section 3 prints MISSING, stop and say so.
Open a draft PR and report: PR link, what works, what is parked, BLOCKED questions, and the command and URL to see it.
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
9. **Every step shows its API call** (method, URL, status, the whole request and response), and an answer shows the call it answers. The lab sends `request` and `response` on every hop, and `answers` on a hop that is an answer. Standard §1 criterion 19.
10. **The agent folds to the side, and any view or the details can fill the page.** A hold opens the agent again. Standard §1 criterion 20.

An app without an agent run, Story or a business story skips those items. Say "N/A: reason".

## 2. Read, in this order

1. This page.
2. [`CONVERT-A-LAB-TO-FINAL-UI.md`](CONVERT-A-LAB-TO-FINAL-UI.md), the runbook: every step in detail, the rules (section 3), the traps (section 11).
3. [`specs/2026-11-29-final-ui-standard.md`](specs/2026-11-29-final-ui-standard.md), the standard: sections 1 to 5, 9 and 10.
4. **If the app is HITL:** [`HITL-FINAL-UI-TARGET.md`](HITL-FINAL-UI-TARGET.md): owner decisions, what must survive, its acceptance list. Its section 1a step 0 (PR #94) comes before B1. Doc 0 is its steps 1 to 3; section 4 here is its steps 4 to 9.

Where two disagree: the standard, then this page, then the runbook. Report the disagreement.

## 3. The components must be on `main`

```
git fetch -q origin main
for f in shared/agent-run/FlowView.jsx shared/agent-run/FlowControls.jsx shared/agent-run/flowSteps.js shared/agent-run/Beat.jsx \
         shared/diagram-kit/animation/arrowPlayer.js shared/diagram-kit/controls/StepperBar.jsx test/standalone-ui-components.test.mjs \
         shared/evidence/CallLine.jsx shared/agent-run/FullScreen.jsx; do
  git cat-file -e "origin/main:$f" 2>/dev/null && echo "built    $f" || echo "MISSING  $f"; done
```

Any `MISSING`: stop and report it. Never build a component inside an app, and never take one from a branch. The live Story effects are separate: if `shared/story/engine.js` on `main` does not mention `runHops`, do everything else and write `PARKED: live Story effects` for B7.

## 4. The app

One worktree of the lab, named exactly like the lab, on branch `final-ui/convert` (HITL: `final-ui/hitl-pilot`), from the lab's `origin/main`. Copy the shared files byte for byte from the meta repo's `origin/main`. Never change a copy in the lab. **Never copy the shared files without converting:** the new header removed the old test ids, so a bare copy fails every lab's own tests (tried on 4 labs, 2026-11-30).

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
6. Where the app provides export/import, run the production build in a browser with `acceptDownloads: true`; verify the actual import/export bytes and check that exact browser, rather than relying only on the harness (standard §11.10). Where the app has saved state or advanced Story tools, check both the no-saved-state and returning-user entrances, progressive disclosure and reduced-motion default (§11.11). A full Story and real Graph remain covered where provided; anything applicable but not reached is explicitly **NOT VERIFIED**. If a named feature is absent, record **N/A:** with its reason; do not call an applicable unreached path N/A.
7. For apps with a docked chat or Story, follow §11.12 to §11.14 for those views: prove the real run's decisive control and composer fit in the first viewport; probe the composer, current question and active diagram target with geometry and `elementFromPoint`; inspect whole-page screenshots rather than assuming a page-wide class implements a correct slideshow. Keep the canonical `.agentcol__scroll` transcript genuinely scrollable with its native focusable-region behavior and portable help text (§11.13). If the app has neither feature, record **N/A:** with its reason.
8. Report the verification domain honestly (§11.15 to §11.17). Keep full-route HTTP status, exact artifact and scripts, and distinguish axe/geometry findings from reading-order and workflow outcomes. A missing, blank, about:blank, route-blocked or irrelevant screenshot is not coverage.

**Let the owner see it:** your worktree, Mock, a free loopback port the app accepts, no `.env`, `STANDALONE_ENV=/nonexistent/none`, `HOME` in a temp folder, and `GET /api/info` says mock. Put the command and URL in the PR. Never touch the owner's running container or its port.

## 6. Red CI that is not a reason to stop

- **The stylesheet check** (`check-ui-standard.sh`, checker rule V1): the lab's sheet is older than shared `main`. Almost every lab has this, and converting fixes it. It also skips the steps after it, so run those locally.
- **An attribution line in an old commit on `main`.** Never rewrite history, never change the check. (HITL's one such commit is allowed since #96.)

Any other red on the lab's `main`: write `BLOCKED: main is red: <step>` and stop. Any other red on your branch is yours.

## 7. Record what changed in our understanding

Follow standard §11.9 before reporting done. Record reusable implementation or review lessons in the standard with their evidence and unhappy paths, or report "no new durable lesson" and why. Keep app-specific findings in `docs/FINAL-UI-CONVERSION.md`; promote a shared defect to a separate meta-repo draft PR, never a shared-code edit or shared lesson that changes an acceptance rule inside the lab PR. Leave questions and unverified visual acceptance OPEN or BLOCKED. If a shared lesson needs its own PR, link it from the lab PR.

Fetch `origin/main`, save `git diff $(git merge-base origin/main HEAD)...<exact-head>` without merging the base into that head, and give that saved patch to the harness's read-only subagent. The reviewer must not edit files, the reviewed PR, or either repository. **Never** copy provider configuration, API keys, tokens, or credentials into a temporary reviewer configuration or send the diff through an ad-hoc provider API. A provider call or CLI invocation that failed to authenticate is not an independent review. In the PR review and conversion record, record the reviewer identity, exact reviewed head, findings and their resolution; implementation evidence does not become independent evidence merely by being quoted. A shared-file defect gets a separately reviewable canonical fix and failing-first proof—not a vendored-file exception, forced click, or weakened checker.

## 8. Report, then stop

What works, what is parked and why, every BLOCKED question, the lesson and its evidence or "no new durable lesson", PR links, the command and URL to look at it. The owner looks at it and merges. The submodule pin and the container rebuild happen on the owner's word.
