# Story mode (shared pattern)

> **Scope: AI-DEMO-Standalone apps only, for now.** The target is a `standalone/*-LAB` app: each lab is its own `curtismu7/<name>-LAB` repo and a submodule of AI-DEMO-Standalone, the shared code is vendored from `AI-DEMO-Standalone/shared/story`, and the PR goes in the **lab's** repo. A new standalone app counts once it exists as a `standalone/*-LAB` under the standalone-demo rules. **Out of scope: AI-DEMO2 and any repo that is not a `standalone/*-LAB` lab.** Anything else needs the owner's say-so first: stop and ask. **Rolling it out to more labs: start with `ROLLOUT.md` (the hand-off brief, the candidate labs, the status table).** **Adding it to a lab: follow `ADDING-TO-A-LAB.md`** (the steps, the files to copy, the mistakes already made, the browser tools). This file is the contract.

**Status:** engine built and merged (PR #553); first used in the A2A lab (`privilege-a2a-anthropic-demo-LAB`, the reference implementation). Agreed 2026-11-24 (PR #552 merged) (spec: `docs/specs/2026-11-24-story-mode.md`; each lab keeps its own copy of that spec). Amended 2026-11-24: optional **Play for me** with a speed control. This file is the contract every demo follows once it adopts Story mode. Canonical copy lives here; labs vendor a byte-for-byte copy and pin it.

## What it is
A **Story** mode for any Ping demo: a guided walk-through of the live app with numbered pop-up bubbles and slides. The viewer paces it with **Next**, **Back** and **Exit** (arrow keys and Esc too). **Next/Back never use a timer.** An optional **Play for me** (below) advances on timers, only when the viewer starts it. The demo's recorded video (when it has one) uses the same overlay and the same wording, so the two cannot drift.

## The toggle
- A two-option segmented control, labelled **Demo** and **Story**, placed in the demo's extra shell slot. It never goes inside a vendored menu.
- **Demo is the default.** With Story off, the page is unchanged.
- The choice persists in `localStorage`. `?story=1` also turns it on.
- Story is **independent of Mock/Real**. Story can run in either mode.
- Story loads lazily, so Demo mode does not pay for it.

## The wording file: `captions.md`
One file holds every bubble and slide. Each demo keeps its own `video/captions.md` (or `story/captions.md`) in this shape:

- `# Step: <key>` starts a bubble, with `## Title` and `## Text` sections.
- `# Slide: <key>` starts a slide, with `## Title`, `## Lead`, optional `## Column A: <label>` and `## Column B: <label>` lists, and `## Verdict`.
- **First page title (owner, 2026-11-24; STANDALONE-RULES rule 29):** the `# Opening Slide` has a `## Header` naming what the demo shows (for example "A2A, and A2A with an AWS agent"); the overlay shows it above the slide's title, and the parser refuses an opening slide without one. If a mode shows another slide first (a Mock "this is simulated" note), give that slide the same `## Header`: whatever the viewer sees first carries it, in the live Story and in the video.
- `---` separates sections. Keep each bullet on its own line starting with `- `.
- Live values go in `{braces}`, for example `{status}`, `{tools}`, `{words}`. The page fills them from the DOM.
- Keep slide text to about 40 words (lead, bullets and verdict; the title is not counted): a slide is held up to 15 s, and a viewer can read about 55 words in that time at 220 words per minute. Run `unreadable(doc)` from `hold.js` in a lab test over the parsed captions; it lists every slide that cannot be read in its own hold (a bubble's formula always leaves enough time). The fix is fewer words, never a longer hold.
- Say only what the run proved. The gateway gives no reason for a 401: say so, never claim the cause.
- No internal hostnames, tenant ids, keys or screenshots in the file. The repo is public.

A small Node parser reads the file and serves it at `/api/story`. The app and the video both read that one copy.

## Steps: trigger and target
Each step has a **target** (a CSS selector) and a **trigger**:
- `load`: the page is ready.
- `run-done`: a run finished.
- `frame`: a reel or trace frame appeared.

A **prompt** step pre-fills the exact question. Its bubble says "press Send". The viewer presses Send, and the story continues when the run lands.

A step whose target is missing is **skipped**. The "n of N" counter numbers the **bubbles** only, as the video does (1 to 27); a slide is not numbered (the bar says "Slide"). N counts the bubbles shown so far plus the ones still to come that apply to this run, so it falls as steps are skipped.

Live values (the answer's first sentence, states, challenge parameters) are read by one small page function that uses the same DOM selectors as the video.

## Pacing: Next/Back, and Play for me (amended 2026-11-24)
- **Next/Back/Exit** is the default and has no timers. A bubble stays until the viewer moves on.
- **Play for me** is optional. It sends the pre-filled prompt for the viewer and advances on a per-step hold. It never runs in Demo mode, and it stops on any manual input (click, key, Exit).
- **Speed: slower / normal / faster, plus Pause.** The choice persists in `localStorage` and defaults to Normal.
  - **Normal is an exact match of the video (both read hold.js):** a bubble is held `max(5.0, words x 0.30 + 2.2)` seconds, or the step's own fixed `secs` (for example a prompt step); a slide is held `min(15.0, max(6.0, words x 0.25 + 3.0))` seconds (the ceiling was 10 until 2026-11-30).
  - Slower multiplies every hold by 1.5 and faster by 0.67, but Faster never takes a hold below its reading floor (words x 60 / 220 seconds, and never above the Normal hold), so it shortens the padding and never the reading time. Normal and Slower are the plain formula, and a step with its own fixed seconds has no floor. Pause freezes the current bubble, and resume continues with the time left.
- The hold formulas live in **one shared function** (`shared/story/hold.js`). The video's `take.py` uses it too, so Normal cannot drift from the video. A test computes the shared function and the video's formula over every step and fails on any difference.
- Play never advances on a timer **past a run**: it waits for the step's trigger (`run-done` or `frame`), with a timeout, and stops with a message if the run failed or timed out. It never skips past a failed run.

## Mock mode
Story labels itself **simulated** in Mock and makes **no network calls of its own** (only the lab's own `/api/story` and the lab's own endpoints). Mock wording uses the `sample_*` variants in `captions.md`, so a mock run never reads as a gateway answer. **Check what Mock really does in your lab**: a step that needs something Mock cannot do (in the A2A lab, a question needs a model key even in Mock) is skipped honestly, never faked.

## Slides and screenshots
- Text slides ship as they are.
- Console screenshots are **gitignored** (they show internal hostnames). The public repo ships none.
- A slide renders text-only unless the owner points an optional local `assets/` folder at it.
- The **observability** slide uses the lab's live Run Observability panel (the viewer's own run), not a captured image. If the lab has no panel, the step is skipped or the slide is text-only.

## The parity test
A test checks that every `# Step:` and `# Slide:` key in `captions.md` has a matching step in the demo, and the reverse. A mismatch **fails the build**. It must never fail silently at runtime.

## Files (built 2026-11-24)
| File | Vendor to | What |
|---|---|---|
| `hold.js` | `web/src/story/` **and** `server/src/story/` (same bytes) | the video's hold formulas, the speeds, `bubbleHold`, `slideHold` (ceiling 15 s), `holdMs(secs, speed, floorSecs)`, `readFloorSecs`, `unreadable`. Pure |
| `captions.js` | `server/src/story/` | `parseCaptions(text)` (the wording file -> what `/api/story` serves) and `parity(captions, scriptKeys)`. Pure; the lab reads the file |
| `overlay.js` | `web/src/story/` | the bubbles and slide cards, ported from the video's overlay; text only, no network |
| `proof.js` | `web/src/story/` | the pure checks and counts a video take runs before it draws a compare slide, a basis chip or the proof counter (`compareCheck`, `basisCheck`, `proofCounts`, `proofCells`); no DOM, no network |
| `engine.js` | `web/src/story/` | the walker: steps, triggers, skip, counter, Next/Back/Exit, Play for me, speed, Pause. No DOM: the lab passes a `host` |
| `liveSpotlight.js`, `liveIndicator.js`, `liveIndex.js`, `sceneRail.js` | `web/src/story/` | opt-in live helpers: scroll-safe spotlight; honest executing/talking status; read-only `runHops()`/`engine.current`; scene sections and controls |
| `StoryToggle.jsx`, `StoryBar.jsx`, `story.css` | `web/src/story/` | the Demo / Story control and the Story bar |
| `story.test.jsx` | `web/src/story/` | vitest + Testing Library; runs in the lab |
| `story.sha256`, `checkPin.mjs` | `web/src/story/story.sha256`, `scripts/story-checkPin.mjs` | the pin and its check (`node checkPin.mjs --write` here re-pins) |
| `*.test.mjs` | not vendored | `node --test shared/story/*.test.mjs` (a glob, never a directory) |
| `tools/walk.py`, `tools/play.py` | not vendored | the real-browser checks (walk every step as a viewer at both screen sizes; Play for me, speed, Pause). Run them, then read the screenshots. See `ADDING-TO-A-LAB.md` section 7 |
| `ADDING-TO-A-LAB.md` | not vendored | the runbook for agents adding Story to a lab |
| `ROLLOUT.md` | not vendored | the hand-off for rolling Story out to the other labs: the brief to paste to an agent, the candidate labs and order, the status table |
| `VIDEO.md` | not vendored | the hand-off for re-recording a lab's video for public release on the shared code: the brief to paste, the gates (served wording, page masking, redacted and OCR-checked screenshots), recording both cuts, the checks, the release |

`StoryPanel.jsx` and `fill.js` in this folder are the older talk-track panel (2026-11-13). They are separate from Story mode and are not part of this pin.

## Wiring it into a lab
1. The lab's server reads `captions.md`, runs `parseCaptions`, and serves the result at `GET /api/story` (the page and the video both read that).
2. The lab writes its **script**: one entry per caption key, with the target, trigger and live values (`engine.js` documents the fields). A test calls `parity(captions, { steps, slides, sampleKeys })` and asserts no problems (`sampleKeys` are the Mock wording keys the steps use).
3. The lab's `host` gives the engine `mode()`, `query(selector)`, `mark()` and `waitForRun(marker, timeoutMs)` (the page's own run-finished event), `prefill(step)`, `send(step)`, `switchTab(tab)`, and optionally `assetUrl(name)` and `runStarted(marker)` (true when a run began since `mark()`, so Play never sends a question the viewer already sent). `send` must click the real Send button with a script-made event (not a trusted one), so Play for me never counts as the viewer's own input.
4. The toggle goes in the shell's extra slot. When Story is on, the lab lazy-loads its story module, builds `createStory({ steps, captions, overlay: createOverlay(), host, store: localStorage, prefix })` and renders `<StoryBar story={...} mock={...} />`.
5. Next/Back controls are never awaited by the page: a step that waits for a run only settles when the run ends.

## Live helpers (opt-in)
These are small building blocks for a lab's own Story wiring. They do not change the existing overlay, story controls, captions or run behavior, and add no external stylesheet or motion CSS by themselves. A caller passing `doc` to the indicator injects only its single fixed status strip; the spotlight and scene helpers mutate the DOM only when explicitly called.

- **Read-only current run:** `host.runHops()` optionally returns the hops on screen. `engine.current` is `{ hop, index, hops }`, with shallow-frozen copies of each hop and the list, or `null` when there is no readable non-empty array. `createLiveIndicator({ doc, host, engine, getPhase })` uses `host.onRun(cb)` and/or an engine `subscribe`/`onRun` when supplied; there is no polling. The helper reads, but does not emit, `onRun` changes. `liveIndex(engine, host)` is available without an engine too. A tool or policy hop says **Executing**; only an agent reply/message says **Talking**. An unknown hop never says Talking. With `doc`, one hidden-until-active `.story-live-indicator` is fixed at `top: var(--head-h, 0px)` (or a supplied `top` pixel/header function), reserves `--story-live-indicator-h`, and is removed on destroy. `initialHop` is a host-supplied explicit hop, not stale retained state; `read()` is pure, `refresh()` re-renders.
- **Scroll-safe spotlight:** `createLiveSpotlight({ target, top })` accepts a selector, node or target function. It outlines the target and adds an `aria-hidden`, pointer-transparent dim, re-measured on capture-phase scroll and resize; it never scrolls, focuses, transforms or locks the page. `top` is optional; pass a pixel offset, a function returning one/header bottom, or a header element to clip below the sticky header (reading root `--head-h` is the fallback when an invalid override is supplied). The page keeps all existing scrolling and keyboard behavior. Destroy restores only inline outline properties and classes it added. This is the live dim/box option, not the video's magnifying transform.
- **Scene helpers:** `scenesFromSteps(steps, mode)` groups consecutive eligible bubbles carrying `{ scene: { key, label } }` and ignores slides and hidden/mode-ineligible steps. An eligible ungrouped bubble is a chapter boundary even when the next step reuses the earlier key and label. `sceneAt(scenes, zeroBasedBubblePosition)` yields `{ index, step, steps }` for Next and Back. `sceneSection({ id, title, label })` returns a labelled `.story-scene` with `--head-h` top and `--story-rail-h` bottom scroll margins and no `tabindex`. `sceneRail(...)` builds read-only scene navigation markup; `createSceneControls({ rail, onPrevious, onNext })` supplies Previous, scene disclosure and Next with 44px minimum targets and never moves focus. The page or parent shared CSS supplies appearance and reduced-motion behavior.

Example, with the host deciding what phase means run work is active:

```js
const indicator = createLiveIndicator({
  host,
  engine: story,
  getPhase: () => host.runInFlight() ? 'executing' : 'idle',
});
const off = indicator.subscribe((value) => {
  statusNode.textContent = value?.text || '';
});
const spotlight = createLiveSpotlight({ target: '#approval', top: header });
// On teardown: off(); indicator.destroy(); spotlight.destroy();
```

The host must not pass a callback that sends a run, writes hops or scrolls/focuses a target. A missing, malformed or throwing `runHops` shows no live activity. Existing hosts without `runHops` see no change.

## Vendoring and the pin
1. Canonical code lives in `shared/story/` of AI-DEMO-Standalone.
2. A lab copies it in byte-for-byte, with `cp`, and records the pin (the source commit).
3. The lab's test suite checks every pin (the same way `gatewayReal.js` is pinned).
4. **Never edit the vendored copy in a lab.** Change the canonical copy first, then re-copy and re-pin.

## Process (per demo)
- Tier 1 (lab prototype): rules 1 to 11 of the global CLAUDE.md are enough. Say "Tier 1".
- A demo colleagues or customers use is **Tier 2**: a spec first, a passing test for each fix, the repo's local gate, an independent `/code-review` of the diff, and deploy only after the owner says go.
- One worktree and one PR per demo. Stage files explicitly.
- Browser check (global rule 9): load the page, exercise Story with realistic data and an empty state, and look at a screenshot at 1920x1080 and 1800x1169.

## Checklist for adding Story to a demo
- [ ] `captions.md` written from the demo's own spec and live values, public-safe.
- [ ] Vendored copy and pin added, the pin test passes.
- [ ] Parity test passes.
- [ ] Demo mode unchanged (check with Story off).
- [ ] Story runs in Mock with no network calls, and says "simulated".
- [ ] Story runs in Real and every step's live value matches the page.
- [ ] Play for me reaches the same end state as Next, stops on manual input, and at Normal speed the holds equal the video's (hold test passes).
- [ ] Browser check done, screenshots taken and read.
- [ ] Owner approves the PR before merge.
