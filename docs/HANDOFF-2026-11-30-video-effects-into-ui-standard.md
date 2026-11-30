# Handoff: add the new video and Story effects to the final UI standard, and roll them through the apps

Written for: the session that owns the final UI standard (`docs/specs/2026-11-29-final-ui-standard.md`), and the agents it hands waves to.
**From:** the video-program session, 2026-11-30. **Decided by:** curtismu7 ("add these to our UI standard, update the apps to it, and add them to the Story toggle on each app").
**Visual reference (open in a browser):** `docs/specs/2026-11-29-video-program-mock.html` (seven animated frames, `#i1` to `#i7`). The receipt is `#i6`. These are mocks of the intent; the real overlay renders are described below.

## 1. What exists, and where it is (merged to `main` in #784, commit 30878dac)

Everything is in `shared/story/` (vendored byte for byte into each lab's `web/src/story/`, pinned by `story.sha256`). All of it is **opt-in per call**, so a lab that uses none of it renders as before. All new CSS uses tokens only (no hex, no rgba).

| # | Effect | What the viewer sees | API (overlay unless noted) | Wording (`captions.md`) | Status |
|---|---|---|---|---|---|
| 1 | **Spotlight** | Everything but the target is dimmed (80%), the target is magnified up to 1.7x, red box on it | `cap({..., spot: true \| max})` | none yet | Built; verified in the **video** on Meridian (stills read). Never run in live Story |
| 2 | **Proof counter** | A strip along the top of the screen with counts that grow as the run goes (hops run, allowed, refused, not run); a SIMULATED tag in Mock | `proof({cells, tag, elapsed})`; pure helpers `proofCounts(hops, mode)`, `proofCells(counts)` in `proof.js` | none | Built; video only. A cell whose value cannot be computed is left out, never shown as 0. **No "keys held by the agent" cell: it has no honest data source** |
| 3 | **Chapter rail** | A bar along the bottom: one segment per scene, current scene named, the video's own clock | `rail({scenes, index, step, steps, elapsed})` | none | Built; **video only** by decision (the live Story bar sits bottom-right at the top z-index) |
| 4 | **Allow \| Refuse** | Two halves, ALLOWED left, REFUSED right, the same fields side by side, a "what differs" pill | `slide({style:'compare', left, right, diff})`; `compareCheck`, `compareDiff` in `proof.js` | `# Slide: <key>` with `## Style` = `compare`, `## Left hop`, `## Right hop` | Built; video only. The overlay does not resolve hops: the caller passes resolved records |
| 5 | **Claim chips** | A chip in the bubble: proven in this run / from the spec / simulated, with its source | `cap({..., basis:{kind, source}})`; `basisCheck(step, {mode, hops})` | `## Basis` and `## Source` on a `# Step:`; `# Basis: required` makes it mandatory | Built; video only. `proven` is refused in a Mock run and when the named hop is missing; `spec` needs a versioned citation |
| 6 | **Run receipt** | The observability slide as a tilted paper receipt beside the headline: timestamped rows, origin tags (logged / simulated / reply / not logged), a total | `slide({style:'receipt', ...})` (rows come from the slide's column lines) | `## Style` = `receipt` on the slide; lines `HH:MM:SS  layer  [tag]  message` | Built; video only (the lab builds the lines from its rule-27 record) |
| 7 | **Three lengths** | 1:30, 5:00, 11:30 cuts | lab recorder (`LENGTH=short\|medium\|full`), not the overlay | `opening-short` slide | Meridian only; video only |
| - | **Dark slide cards** | Slide cards stay dark; the app stays light | `story.css` / overlay CSS | n/a | On `main`. Since #782 the card briefly became `var(--surface)` under white text (white on white in the light theme); fixed in #784. **The standard must say: slide cards are dark** (owner decision 2026-11-29, D2) |

Spec with acceptance criteria and unhappy paths for all seven: `docs/specs/2026-11-29-video-program.md`. Rollout of the video side: `shared/story/VIDEO-ROLLOUT.md`. Standards for recording: `shared/story/VIDEO.md`.

## 2. What to add to the UI standard

Add a section "Story and video effects" to `docs/specs/2026-11-29-final-ui-standard.md` (and a mock page `docs/final-ui-standard/after-story.html`, reusing `assets/final-ui.css`) that states, for each effect: the tokens it reads, its z-order, its placement rule, its states, and its acceptance check. The facts to encode:

1. **Z-order (overlay):** slide cards (z+6) > bubble (z+5) = chapter rail (z+5, drawn before the bubble so the bubble stays on top) > highlight and dim (z+4) > page. The Story bar is z+7. The proof strip is above the page and below the bubble.
2. **Edges the overlay treats as the viewport edge:** the chapter rail (bottom) and the proof strip (top). A highlight and a bubble never sit under them; a target is scrolled clear of them.
3. **Tokens read:** `--box-dark`, `--on-box`, `--accent`, `--danger-text`, `--status-ok`, `--status-warn`, `--status-info`, `--surface`, `--text`, `--muted`, `--shadow-ink`, `--border`. The overlay has **no fallbacks** since #782: a page that loads no tokens (a raw JSON page such as `/.well-known/jwks.json`) renders a caption transparent. Rule for the standard: a caption is only drawn on a page that loads the shared token sheet.
4. **Receipt colours:** the tag colours are semantic (logged = ok, simulated = warn, reply = info, not logged = muted), never red. Add the receipt's text/background pairs to `test/palette-contrast.test.mjs`, and the dark-card pairs (title, lead, column headings, verdict on `color-mix(--box-dark 90%, --on-box)`), which the contrast test does not cover today.
5. **Motion:** none of these animate except the rail's fill and the spotlight's instant zoom; nothing blinks (the "Your turn" prompt is already amber with no blink since #782).
6. **Honesty rules the standard should name** (they are the point of the effects): a receipt row is only a line the lab recorded; `logged` is never used for a simulated row; a proven chip needs a hop that exists in the run; a counter never shows a number it cannot compute.
7. **Checker gates worth adding:** no hex/rgba in `shared/story/overlay.js` and `story.css`; every vendored `shared/story` file hashes to `main` (the existing pin); a lab's `captions.md` that uses `## Style` passes `parseCaptions`.

## 3. Add them to the Story toggle on each app (this is the part nobody has built)

Today live Story calls `overlay.cap({ n, total, title, text, target, lines, prefer, place })` (`shared/story/engine.js` line ~160) and `overlay.slide({...cap, image})` (~152). **None of the new fields reach the overlay in live Story.** What each effect needs there:

| Effect in live Story | What has to change | Open decision for the owner |
|---|---|---|
| Claim chips | `engine.js` passes `basis: s.basis` to `cap` (the parser already returns it). `proven` additionally needs the host to expose the run's hops so `basisCheck` can run | Default on for labs that tag their steps |
| Spotlight | a step field for it (a `## Spot` in `captions.md` or a script flag) passed as `spot` | **Risk:** the zoom is a transform on `<body>` plus `overflow:hidden` on `<html>`, so the viewer cannot scroll while a spotlight is up, and the page may be interactive in live Story. Probably off by default in live, on in video. Needs a decision, and an interaction test |
| Proof counter | host contract: `runHops()` returning `{id, ran, decision, origin}`; `engine.js` calls `proof()` after each run | **Placement:** in the video the strip covers the app header. In a live app that hides Mode, Present and the Story toggle. It needs a top offset (a new overlay option) so it sits under the shell header, or a different placement |
| Chapter rail | not planned: the Story bar already shows step N of M | Decide whether the Story bar should list chapters, or keep the rail video-only (current decision) |
| Receipt and Allow\|Refuse | host contract: the host supplies resolved hops (`hopById(id)`) and the lab's run-observability lines; the parser output already carries `style`, `leftHop`, `rightHop` | Both need a finished run on the page; define the "no run yet" state |
| Three lengths | n/a for live; the Story equivalent would be a short and a full path | Out of scope unless the owner wants it |

Then, per app (one worktree, one PR per lab, owner approves, merge on "merge N"): re-vendor `shared/story` from `main` (note `proof.js` is a **new vendored file**, so the pin list changed), regenerate `web/src/story/story.sha256`, run the lab's pin check and story tests, extend the lab's host with the contract above, tag steps in `captions.md`, and verify in a real browser in the **light** theme (the dark-card regression is a light-theme bug) with a long name and an empty state, reading the screenshots.

## 4. Order and cautions

- The fleet re-vendor of `shared/standalone-ui.css` waits for the W3 component CSS (your own plan). Re-vendor `shared/story` separately: story is final on `main`.
- `ui-patterns` and the labs' `check-ui-standard.sh` are red on `main` for CSS drift (V1) until the fleet pass; the lab `airguard-LAB` also has an empty `forbidden-strings` secret. Not caused by these effects.
- Only **airguard-LAB** has the recorder wiring (PRs #25 rule 27 merged, #26 video recorder open). Every other lab needs the checklist in `shared/story/VIDEO-ROLLOUT.md` for video, and section 3 above for live Story.
- hitl-mfa-lab renders its verdict line inside its own boxed `.verdict` class: a lab CSS rule collides with the overlay's class name. Worth a class prefix in the overlay (`story-verdict`) when the owner agrees.
- Not verified: any of this inside a **live** Story session; a Real-mode video take; `proven` chips (they only exist in a Real take).

## 5. Where the code and evidence are

- Canonical: `shared/story/{overlay,captions,proof,engine}.js`, `story.test.jsx`, `proof.test.mjs`, `captions.test.mjs` (81 node tests; 74 jsdom tests when run in a lab).
- Reference lab recorder (video side): `standalone/airguard-LAB/video/` (`take.py`, `chapters.py`, `receipt.py`, `proof_inputs.py`, `lengths.py`).
- Recorded samples (mock): the all-effects stills cut (7:03) and the 1:30 short cut live in the session scratchpad of the video session; re-record from the lab to regenerate.
