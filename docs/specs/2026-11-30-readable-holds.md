# Readable holds spec

**Status:** draft   **Owner:** curtismu7 (approved the direction 2026-11-30: "trim the wording and relax the cap, both")

## Goal
A viewer can read every Story bubble and slide, in the live Story's Play for me and in the recorded video, without a hold so long that it drags. Today the slide hold is capped at 10 s, so a 93-word slide is shown at about 560 words per minute (wpm), and the Faster speed (x0.67) pushes it to about 830. Reading speed for unfamiliar technical text is about 200 wpm.

## Decisions (owner can change any number in review)
1. **Slide ceiling 10 s -> 15 s.** `slideHold = min(15, max(6, words x 0.25 + 3))`. Bubbles are unchanged (`max(5, words x 0.30 + 2.2)`, about 200 wpm already).
2. **Reading floor `READ_WPM_MAX = 220`.** `readFloorSecs(words) = words x 60 / 220`. Faster may not take a hold below its floor: `holdMs(secs, speed, floorSecs)` = `max(secs x speedFactor, min(floorSecs, secs))`. Faster still shortens the padding, never the reading time. The floor is capped at the Normal hold (owner 2026-11-30), so it never lengthens Normal (the 15 s ceiling stands) or Slower, and Faster is never longer than Normal. A step with its own fixed seconds has no floor (decision 4).
3. **A readability check.** `unreadable(doc)` lists every slide or bubble whose floor is longer than its own Normal hold (a slide of more than 55 words hits the 15 s ceiling below its floor). Those are wording problems: trim the words, do not stretch the hold. A lab runs it as a test over its parsed `captions.md`.
4. **The words counted are the ones the hold already counts** (slide: lead + column lines + verdict, title not counted; bubble: text + fact lines, the existing no-space quirk kept). A step with its own fixed seconds (a prompt step) is skipped.
5. **airguard-LAB:** re-vendor `shared/story`, the recorder applies the floor, and the Real and Mock slides are trimmed to at most 40 words each (13 s).

## Acceptance criteria
1. `node --test shared/story/*.test.mjs` passes. New golden numbers: slide with 40 lead words + the 1-word test verdict = 13.25 s, 80 words = 15.0 s (were 10.0 for both); bubble numbers unchanged.
2. `holdMs(8.2, 'faster', 7)` = 7000; `holdMs(8.2, 'faster', 9)` = 8200 (capped at the hold); `holdMs(8.2, 'faster')` = `round(8.2 x 0.67 x 1000)` (no floor given = old behaviour); `holdMs(8.2, 'slower', 9)` = 12300.
3. `unreadable` returns a 70-word slide and returns nothing for a 40-word slide; it skips a fixed-seconds step.
4. The engine passes the floor: a 40-word slide at Faster holds `max(13.25 x 0.67, 41 x 60 / 220)` = 11.2 s, not 8.9 s; the existing Play tests expect the floor at Faster (engine test).
5. In airguard-LAB: `unreadable` on `/api/captions` is empty for the Mock and Real slides and steps; the recorder test shows `take.py` holds are `max(hold x factor, min(floor, hold))`; `npm test` and the lab's video tests pass.
6. Recording: a Real short take stays within 10% of its 80 s target, or the target is changed with a stated reason.

## Unhappy paths
- A slide with 0 or null words: floor 0, hold unchanged.
- A wording edit that goes over 55 words: the lab test fails and names the key and its wpm.
- `holdMs` called by an old caller with two arguments: no floor, same result as before.
- A lab that has not re-vendored keeps its old `hold.js` and its old (10 s) behaviour; nothing breaks, it just lacks the fix until its next re-vendor.
- Slower and Normal: the floor is capped at `secs`, so it never changes them, however long the text. A 93-word slide holds 15 s at Normal and at Faster, 22.5 s at Slower.

## Out of scope
Per-viewer reading-speed settings; auto-trimming wording; other labs' wording. Their recorders read `hold.js` through `story_bridge`, so re-vendoring lengthens their long slides at Normal and changes the golden numbers their `video/test_story_bridge.py` pins: both are handled in each lab's re-vendor PR (`ADDING-TO-A-LAB.md` section 9); re-recording the other labs.

## Protected / must not break
Normal bubble holds (golden numbers); the no-space quirk; the prompt steps' fixed seconds; the vendored-pin check (`story.sha256` regenerated, labs untouched until re-vendored).

## Verification plan
Node tests here; in airguard-LAB `npm test`, `python3 -m unittest` for the video tests, the captions check against the running lab, then one Real short take for the owner to watch. Independent `/code-review` on each diff. Nothing merges without the owner's "merge N".
