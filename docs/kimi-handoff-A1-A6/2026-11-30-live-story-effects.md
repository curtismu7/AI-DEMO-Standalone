# Live Story effects: spotlight, proof counter and chapter rail in Story mode

**Status:** agreed (owner, 2026-11-30, in chat). **Owner:** curtismu7. **Tier:** 2 (colleagues use these labs; a shared change reaches every Story lab).

Written for: implementing agents (builders and reviewers) who did not see the design conversation. Read sections 1 to 4 before touching code. Section 5 splits the work into packages. Section 6 lists the checks every package needs. Section 10 is the prompt the owner pastes.

## 1. Goal

Three effects that exist today only in the recorded video are drawn in **live Story mode** (the Demo | Story toggle in each lab):

| Effect | What the viewer sees live |
|---|---|
| **Spotlight** | Everything but the step's target is dimmed, the target is magnified and boxed in red. The viewer can still scroll and use the page. |
| **Proof counter** | A strip of counts (hops run, allowed, refused, not run) under the shell header, growing as the run goes. A "Simulated" tag in Mock. |
| **Chapter rail** | A bar at the bottom: one segment per scene, the current scene named, the progress through the current scene. The Story bar sits above it. |

The decision is in `docs/specs/2026-11-29-final-ui-standard.md` section 3.8 and the mock page `docs/final-ui-standard/after-story.html` is the visual reference (light and dark). **Not in scope:** the receipt, Allow | Refuse, claim chips and three lengths. They stay video-only until the owner decides.

## 2. What exists today (verified on `main`, 2026-11-30)

All in `shared/story/`, vendored byte for byte into each lab's `web/src/story/` and pinned by `story.sha256`. Never edit a lab's copy.

- **`overlay.js`** `createOverlay({ scale = 1, follow = true, doc })`. Live Story uses the defaults (`follow: true`: it re-measures on scroll and resize); the video uses `follow: false`.
  - `cap({ n, total, title, text, target, lines, prefer, place, spot, basis })`: the bubble and highlight. `spot: true | number` already dims and magnifies.
  - `proof({ cells, tag, elapsed })`: the strip. It is `position: fixed; left: 0; right: 0; top: 0`, so in a live app **it covers the shell header**. `draw()` already treats its bottom edge as the top of the viewport.
  - `rail({ scenes: [{ key, label, weight }], index, step, steps, elapsed })`: the bar. `position: fixed; bottom: 0`. `draw()` treats its top edge as the bottom of the viewport.
  - Layers: slide cards z+6, bubble and rail z+5, highlight and dim z+4, the Story bar z+7 (`OVERLAY_Z = 2147483640`).
- **The spotlight today** scales `<body>` with a CSS transform around the target and sets `overflow: hidden` on `<html>` (`zoomTo`, `unzoom`). That stops the viewer scrolling while it is up. It was built for a recorded page nobody touches.
- **`StoryBar.jsx` / `story.css`**: `.story-bar { position: fixed; right: 14px; bottom: 12px; z-index: 2147483647 }`. It does not know the rail exists, so a live rail would sit under it.
- **`engine.js`** `createStory({ steps, captions, overlay, host, store, prefix })`. It calls `overlay.cap({ n, total, title, text, target, lines, prefer, place })` (line about 160) and `overlay.slide(...)`. **It passes none of `spot`, `basis`, `proof` or `rail`.** The host contract today: `mode()`, `query()`, `mark()`, `waitForRun()`, `prefill()`, `send()`, `switchTab()`, `assetUrl()`, and optionally `runStarted()`, `runInFlight()`, `onRun()`.
- **`proof.js`** `proofCounts(hops, mode)` and `proofCells(counts)`: pure. A count the data cannot support is `null` and its cell is left out, never drawn as 0. A hop is `{ ran, decision, origin }` (`decision`: `'allowed' | 'refused' | null`; `origin`: `'logged' | 'simulated' | ...`).
- **A lab's wiring**, for example `hitl-mfa-lab-LAB/web/src/StoryRoot.jsx` and `storyWiring.js`: `createOverlay()`, `createHost(...)`, `buildSteps(...)`, `createStory(...)`, then `<StoryBar />`.

## 3. Design

### 3.1 Spotlight in live Story (overlay.js)
- A step opts in with a `spot` field in the lab's script (`storyScript.js`), passed by the engine to `overlay.cap`. Layout and behaviour belong in the script; the wording stays in `captions.md`. No wording change.
- **The page stays scrollable and usable.** Remove the `overflow: hidden` on `<html>` in live mode (`follow: true`). The dim is a `box-shadow` on the highlight and must have `pointer-events: none`.
- **The zoom follows the target.** With scrolling allowed the target moves, so the transform is recomputed on the same scroll and resize listener the highlight already uses (`reflow`). `unzoom` restores `transform`, `transform-origin` and `overflow` on `<body>` and `<html>` **exactly** as they were, on Next, Back, Exit, Play ending and `destroy()`.
- **If the follow-the-target zoom jitters or fights the page's own layout** (sticky headers, fixed docks, a page that is itself scaled), fall back to: live spotlight = the dim and the red box without the magnify, magnify stays video-only. Do not ship a version where the page cannot scroll. Report which you shipped and why.
- The video path (`follow: false`) must not change: same transform, same overflow lock, same output.

### 3.2 Proof counter in live Story (overlay.js, engine.js, host)
- **Placement:** `proof({ cells, tag, top })`. `top` is a number of pixels or a function returning one (the bottom of the shell header). The strip is `position: fixed; top: <top>px`. Mode, Present, the View menu and the Story toggle stay visible. The shell header can change height (the container query, the 375px menu sheet, 200% text), so the offset is re-read on resize and when the header's size changes.
- **Data:** the host gains an optional `runHops()` returning the hops of the run on screen. After a run settles (the same moment `waitForRun` resolves ok) and whenever `host.onRun` fires, the engine computes `proofCells(proofCounts(host.runHops(), host.mode()))` and calls `overlay.proof`. A host with no `runHops` never shows the strip.
- **Honesty rules (from `docs/specs/2026-11-29-video-program.md`):** a cell whose value cannot be computed is left out; there is no "keys held by the agent" cell (it has no honest data source); `Logged by the product` never counts in Mock.
- **When:** the strip appears once the run has at least one hop. It is removed on Exit, on `finish()`, and when `runHops()` returns nothing (a Reset). It must not cover a target: `draw()` already scrolls targets clear of it.
- **Live is not the video:** no `elapsed` live.

### 3.3 Chapter rail in live Story (overlay.js, StoryBar, engine.js)
- **Scenes** come from the script. A step may carry `scene: { key, label }`; consecutive steps with the same `scene.key` form one scene. The engine builds `scenes` (weight = its eligible bubble steps), and on every bubble calls `overlay.rail({ scenes, index, step, steps })`, where `index` is the current scene and `step / steps` is the progress inside it. A lab with no `scene` fields shows no rail.
- **No clock live.** `rail()` takes no `elapsed` live; the label line reads "Scene 3 of 6 · Policy decides" only. (Today `elapsed` is already optional.)
- **The Story bar sits above the rail.** The overlay sets a CSS custom property `--story-rail-h` on `<html>` to the rail's height while it is up and removes it when it goes. `story.css` becomes `bottom: calc(12px + var(--story-rail-h, 0px))`. Nothing else in the bar changes.
- **The rail must not hide the app's own bottom dock** (the agent column composer, the Now line). `draw()` already treats the rail as the bottom edge for targets. For fixed docks, while the rail is up the overlay adds `padding-bottom: var(--story-rail-h)` to `<html>`. Test it on a lab with a docked composer.
- A slide card hides the rail (it is drawn under cards), so the opening and closing slides stay clean (rule 29).
- Back, Next, skipped steps (a missing target) and a step that is `when()`-hidden must keep `index` and `step` correct.

### 3.4 What stays the same
- Every effect is opt-in per call. A lab that uses none renders as before. The recorded video is unchanged (`follow: false` paths, `elapsed` still shown there).
- The overlay reads only tokens from `standalone-ui.css`: no hex, no `rgba()` literal, no `var()` hex fallback. A change to `overlay.js` or `story.css` regenerates `story.sha256` in the same commit (`node shared/story/checkPin.mjs --write`).
- Reduced motion: nothing here animates except the rail's fill; keep it off under `prefers-reduced-motion`.

## 4. Acceptance criteria (each is a check; paste evidence in the PR)

1. **Spotlight scrolls.** With a spotlight up in a jsdom test and in a browser, `wheel` and arrow keys scroll the page; the highlight and magnified target follow; `html` has no `overflow: hidden`; the dim has `pointer-events: none`.
2. **Spotlight restores.** After Next, Back, Exit, `finish()` and `destroy()`, `body.style.transform`, `body.style.transformOrigin` and `html.style.overflow` equal their values before the story started (a test that records them first).
3. **Video path unchanged.** `createOverlay({ follow: false })` output and the video spotlight (transform plus overflow lock) are byte-identical in the existing tests; those tests still pass untouched.
4. **Proof strip sits under the header.** With `top` set to the header's bottom, the strip's top equals it and the header is not covered; resizing the window or changing the header height moves the strip (a test with a stubbed measurement and a browser check at 1600 and 375).
5. **Proof counts are honest.** The counts equal `proofCounts(runHops(), mode)`; a host without `runHops` shows no strip; zero hops shows no strip; a cell with no data is absent; in Mock the tag reads Simulated and "Logged by the product" is absent.
6. **Proof updates.** After a run settles the strip appears; after Reset (hops go away) it is removed; after Exit it is removed.
7. **Rail progress.** Next and Back move `index` and `step` correctly across scene boundaries; a skipped step and a `when()`-hidden step keep the numbers right; a lab with no `scene` fields shows no rail.
8. **Story bar above the rail.** While the rail is up `--story-rail-h` is set and the bar's bottom clears the rail; when the rail goes the property is removed and the bar returns to `bottom: 12px`.
9. **Slides hide the rail,** and the rail returns on the next bubble.
10. **No hex or `rgba()`** in `overlay.js` and `story.css` (the existing check stays green), `story.sha256` regenerated, `checkPin` and the lab pin tests pass.
11. **Browser, light and dark, 1600 and 375:** every effect on a real lab (the pilot, section 5), with a long lab name and the empty state (no run yet), screenshots read. The dark-card regression of 2026-11-30 was a light-theme bug, so light is the one that matters.

### Unhappy paths (each needs a test or a recorded browser check)
- `runHops()` throws or returns a non-array: no strip, no crash, a warning in `story.state().warnings`.
- `top` is a function that throws or returns `NaN`: fall back to 0 and warn.
- The target of a spotlight step is missing at show time: the step is skipped as today; no dim is left on the page.
- Exit mid-spotlight, mid-run, or mid-slide: nothing is left behind (no dim, no strip, no rail, no custom property, no padding).
- Window resize and a header that wraps to two rows: the strip and the bubble re-measure.
- A page that scrolls inside a container, not the window: the highlight follows (the existing capture-phase scroll listener) and the spotlight does not lock the container.
- Two stories started in a row (a Mock | Real switch reloads the page, but a lab can restart Story): no duplicate strip or rail.
- `prefers-reduced-motion`: no rail fill animation.

## 5. Work packages

Each file has one owner package. Packages S1 and S2 are one PR in the meta repo because they change the same pinned folder.

| Package | Owns | What | Tests (write first; each fails before the code) |
|---|---|---|---|
| **S1 overlay** | `shared/story/overlay.js`, `shared/story/story.css` | 3.1 live-safe spotlight, 3.2 `top` option and its re-measure, 3.3 `--story-rail-h` and the bar offset and html padding, `elapsed` optional on both | New tests in `shared/story/story.test.jsx` (jsdom): criteria 1, 2, 3, 4, 8 and the overlay-side unhappy paths |
| **S2 engine** | `shared/story/engine.js` | Pass `spot` to `cap`; call `proof()` from `host.runHops()` after a run settles and on `host.onRun`; build `scenes` from `step.scene` and call `rail()` per bubble; clear all three on Exit, `finish()` and `destroy()`; guard every host call with `safe()` | New tests in `shared/story/engine.test.mjs`: criteria 5, 6, 7, 9 and the engine-side unhappy paths |
| **S3 docs and pin** | `shared/story/README.md`, `ADDING-TO-A-LAB.md`, `ROLLOUT.md`, `story.sha256` | The new host members (`runHops`, `headerBottom` or `top`), the `scene` and `spot` step fields, a worked example, the new pin list. Regenerate the pin with `node shared/story/checkPin.mjs --write` | `shared/story/docs.test.mjs` stays green; criterion 10 |
| **S4 mocks harness** | `agent-ui-mocks/web/src/story/` | Sync by copy from `shared/story` (never by hand) and extend the mock page that mounts the overlay | The mocks' vitest suite; the Playwright walk of the mocks |
| **S5 pilot lab** | `hitl-mfa-lab-LAB` (its own repo, its own PR) | Re-vendor `shared/story`; `runHops()` from the Agent run tab's current hops; `top` from the shell header; `scene` fields and a few `spot: true` steps in `storyScript.js`; keep every existing Story test green | The lab's story tests; criterion 11 on the real lab in Mock |
| **S6 the other Story labs** | each lab | The conversion runbook, step 6 (`docs/CONVERT-A-LAB-TO-FINAL-UI.md`), one lab at a time | Per lab, as the runbook says |

**Order:** S1 and S2 (one PR, with S3 in the same PR), then S4, then the owner merges, then S5, then S6. S5 can be built against the unmerged shared PR in a scratch branch to prove the contract, but it opens only after the shared PR merges.

### Boundaries
- **`shared/story/` belongs to the Claude session `ai-demo-standalone-aa`.** It has asked for a heads-up before any change there. The owner tells it who builds S1 to S3; do not start them without the owner saying so.
- **Do not re-vendor a lab** other than the pilot. The fleet re-vendor pass belongs to whoever the owner names, and waits for the W3 stylesheet.
- Do not touch the video recorder or the video-only effects.

## 6. Verification plan

- Per package: the commands in the table, run as CI runs them: `node --test --test-timeout=900000 test/*.test.mjs scripts/*.test.mjs` for the meta repo, plus the vitest suite of the mocks for S4 and the lab's own suites for S5. Paste real counts.
- Browser: `scripts/ui-walk.mjs` from a scratch Playwright install (never a repo dependency) on the mock page and on the pilot lab in **Mock** only, at 1600 and 375, light and dark, reduced motion on and off. Read every screenshot. Record what you saw.
- Independent review of each diff before the owner is asked to merge. Give the reviewer the diff, not your summary.
- Nothing is merged, deployed or recorded without the owner's words in the conversation. The owner rebuilds running containers through the Demo Shelf.

## 7. Out of scope
- Receipt, Allow | Refuse, claim chips, three lengths (video only until decided).
- Any change to the video recorder, `take.py`, `chapters.py` or the recorded cuts.
- Real mode behaviour. Mock only.
- Re-skinning the Story bar or the bubble.

## 8. Protected: must not break
- `createOverlay({ follow: false })` and the video output.
- Rule 29 (the first and last frame are slides) and the slide-card dark look in both themes.
- Tokens only; the pin; `ui-patterns-story-vendored.test.mjs`; the lab pin tests.
- Keyboard: arrows and Esc in `StoryBar`, and "any manual input stops Play".

## 9. Open questions for the owner (do not decide them)
1. **px sizes and all-caps in the overlay** against the 13px floor and the no-caps rule (the standard's section 3.8 lists it). This work does not change that; it only must not make it worse.
2. **Prefix the overlay's `.verdict` class** (`story-verdict`) because a lab's own global `.verdict` rule leaks into it. A small separate change, owner's call.
3. **If follow-the-target zoom is not stable** (section 3.1), is "dim and box without magnify" acceptable live?

## 10. Kickoff prompt (the owner pastes this to the agent)

```
You are building live Story effects (spotlight, proof counter, chapter rail in Story mode) for the Ping demo labs.
Read, in order: docs/specs/2026-11-30-live-story-effects.md in curtismu7/AI-DEMO-Standalone, then docs/specs/2026-11-29-final-ui-standard.md section 3.8,
docs/final-ui-standard/after-story.html (the visual reference), shared/story/README.md and shared/story/ADDING-TO-A-LAB.md.
Start with packages S1 + S2 + S3 as ONE meta-repo PR (shared/story). Tests first (each fails before the code). The owner has not yet told the session that owns
shared/story (ai-demo-standalone-aa) who builds this, so ask the owner to confirm before you edit shared/story.
curtismu7 only, no AI attribution, own worktree, explicit staging, never force-push, never edit a vendored copy, Mock only, never merge.
Open the PR, get the independent review, then report the PR number, the evidence for each acceptance criterion in section 4, and every decision you need.
```
