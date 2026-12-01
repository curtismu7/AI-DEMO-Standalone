# Video program spec: a fresh start on every lab video, and seven ideas to build into it

**Status:** agreed on decisions D1-D3 and D5 (2026-11-29); all seven ideas built as prototypes (rail and short labels, spotlight, receipt, allow/refuse, claim chips, proof counter, three-length recipes) with mock samples recorded, not yet reviewed by the owner; archive step done; a Real take and `proven` chips not yet tried   **Owner:** Curtis (decides every gate below)
**Written:** 2026-11-29. Mocks: [2026-11-29-video-program-mock.html](2026-11-29-video-program-mock.html) (seven animated frames, open in a browser).
**Branches (first push 2026-11-30; later commits stay local until the merge step):** AI-DEMO-Standalone `feat/video-rail-receipt` (shared overlay, this spec); airguard-LAB `feat/video-chapter-rail` (recorder wiring).

## Goal

Start every lab video again from one improved standard, instead of patching cuts recorded under three generations of rules. The standard keeps what already works (script with sources first, sample before real take, masking and frame review, both enforcement outcomes, no slide over 15 s at Normal, opening header per rule 29) and adds seven things that fix what the 11:32 Meridian Air overview shows: dense unreadable screens, a refusal far from its success, no orientation in a long film, an easy-to-skim observability slide, claims the viewer cannot check, and one length for every audience.

## Decisions (owner, 2026-11-29)

| # | Decision | Answer | State |
|---|---|---|---|
| D1 | What "wipe all videos" covers | **Lab recordings, archive first.** Published releases (A2A x2, Poppy x2, OBO x1) are NOT deleted; Desktop non-lab files (`A&F demo/`, `IMG_1298.mov`, `privilege-owasp-demo.mp4`, `pgc-mock-demo.mp4`) are left alone | **Done 2026-11-29:** 55 files (1.2 GB) moved to `~/Movies/_video-archive-2026-11-29/` with `MANIFEST.txt`; no take was running; nothing deleted |
| D2 | Slide theme | **Keep dark cards.** The written "light by default" applies to the app theme; slide cards are dark | Recorded in `shared/story/VIDEO.md` |
| D3 | Rail default | **On by default** (`RAIL=0` turns it off) | Done in airguard-LAB; each other lab gets it when its take.py adopts the shared bridge |
| D4 | Re-record order | Not asked; default stands: Meridian Air, A2A, Poppy, OBO, HITL, AI Guard, Cedar x2; SPIFFE after its take.py migration | Open, owner may change |
| D5 | Receipt data in Meridian Air | **Roll rule 27 into Meridian first** (its own PR), then adopt the receipt | Not started (see "Next") |

## The fresh start, as steps (each needs its gate)

1. **Inventory frozen.** Table of every video file and release, size, date, lab, whether public (done above; refresh before deleting).
2. **Archive (D1, done).** Local lab files moved to `~/Movies/_video-archive-2026-11-29/` with a manifest. Removing the archive, and deleting any release, are separate steps: a release is deleted only by name, with `gh release delete <tag> --repo curtismu7/<lab> --cleanup-tag`, after the owner says "delete <tag>" in the conversation. Release deletion is not reversible (links break, assets gone unless a local copy exists), so the local copy is archived first.
3. **Trackers reset.** `shared/story/VIDEOS.md` rows become "none recorded; re-record under this spec"; each lab README that links a release drops the link in the same PR as the delete.
4. **Re-record in the D4 order**, one lab per PR, each through the gates in `shared/story/VIDEO.md` (masking, redacted stills, frame review, owner approval of both cuts, then release).

Acceptance (archive step, verified): the D1 folders and files are no longer at their old paths and every one is listed in `MANIFEST.txt` (55 entries); `gh release list` still shows the five published releases. Later, if releases are deleted: `gh release list` for each named lab shows none of the named tags; the archive manifest lists every moved file with its size. Unhappy: a file in use by a running take (check `pgrep -f 'video/take.py|guarded_take'` first, never stop another session's take); a release a colleague link points to (ask before deleting); a Desktop file not matching a lab (leave it).

## The seven ideas

Each: what it is, acceptance criteria (runnable), unhappy paths, cost, state.

### 3. Chapter rail: **built (prototype)**
One segment per scene along the bottom, current scene named with the video's own clock; the same marks written to `chapters.txt`.
- AC1: overlay unit tests pass (rail fills done/current/later, survives captions and slides, clamps, replaces rather than stacks, labels are text). `story.test.jsx`, 56 pass in the Meridian worktree.
- AC2: `REHEARSE=1 ... take.py` (rail on by default; `RAIL=0` off) finishes `ok: true`, `mask_leaks: 0`, `result.json` lists `scenes` with start times and short labels.
- AC3: a still shows the rail with no page text bleeding through, no red box or bubble under it, and the SAMPLE pill above it (read at 2400 px wide: done, `step-04.png` of the rehearsal).
- AC4: `chapters.txt` begins `0:00`, every chapter at least 10 s, at least 3 chapters, else the file is empty. `video/test_chapters.py`, 9 tests.
- Unhappy: a scene with no intro slide uses its id as the label; label longer than 28 characters is cut at a word; fewer than 3 usable chapters writes nothing; the stills cut uses synthetic time (live opening plus held stills), the live cut real time; the rail never takes clicks; it is hidden under every slide card so the opening and closing slides stay clean (rule 29).
- Collision avoided: the live Story bar sits bottom-right at the highest z-index, so the rail is video-only (only `take.py` calls it).
- Default changed to ON on 2026-11-29 (owner). Not yet done: a recorded sample (not a rehearsal), and the 0:00 offset check against a real `ffprobe` of a recorded file.

### 6. Run receipt: **built (prototype)**
The observability slide as a timestamped receipt, each row tagged logged / simulated / reply / not logged, with a total.
- AC1: overlay tests (rows time-ordered, tags and counts right, an unparseable line kept as an untagged row, markup in a log line stays text, a slide with no style is unchanged) and `captions.test.mjs` (`## Style` receipt parsed, unknown style refused).
- AC2: rendered with the real overlay at 1920x1080 (scale 1.3) and 1200x779: whole card and verdict visible, no scroll needed for 6 rows (`receipt-monitor.png`, `receipt-laptop.png`).
- AC3: the receipt adds nothing: every row is a line the lab's builder wrote. Not-logged layers are named in the verdict line and counted in the total only when a line carries that tag.
- Unhappy: no rows at all renders an empty receipt with a zero total (the builder already writes a "No allowed row was recorded" line, which shows untagged); a very long message wraps within its row; times are UTC as the builder writes them.
- Colours use shared tokens with fallbacks (`--surface`, `--text`, `--muted`, `--status-ok`, `--status-warn`, `--status-info`), per the final-UI session's request (it will convert the remaining hex in `overlay.js` in wave 4).
- Not yet done: a lab adopting it (D5), then `## Style` + `receipt` in that lab's observability slide, `style` passed through `story_bridge.slide_payload` (done in Meridian), and the A2A lab's own bridge.

### 1. Spotlight
Dim the app and magnify the region a caption names.
- AC1: with `SPOTLIGHT=1`, a caption with a target draws a dim layer over everything but the target and magnifies it so its text is at least 18 px high on the laptop profile (measured from the still, not assumed).
- AC2: mask leak counter still 0 (the zoom is a CSS transform; nothing re-renders).
- Unhappy: target not found, plain caption; target larger than the viewport, no zoom; target near an edge, the zoom origin is clamped so the region is not cut off; a moving target (the video draws once, so the take must wait for it to settle before drawing).
- Open question: live Story shares the overlay, so this also changes Story captions unless it is opt-in per call. Default opt-in.
- Cost: medium (a `spot` option in `cap()`, a target selector per caption).

### 2. Proof counter: **shared half built (prototype); the take is not wired**
Built 2026-11-30: `overlay.proof({cells, tag, elapsed})` draws a strip along the TOP (the rail owns the bottom); `proof.js` `proofCounts` / `proofCells` compute the cells from a hop list (`ran`, `decision`, `origin` per hop). A null count leaves its cell out; "Logged by the product" never counts a simulated row and exists only in a Real take; a Mock strip is tagged "simulated"; there is no "keys held" cell (decision below stands).
A strip with counts that tick as the film runs.
- AC1: each number is computed from the run's hop list or the product's own log at record time, never typed, and the take refuses to draw a number it cannot compute.
- AC2: "Logged" never counts a simulated row; "not logged" is shown.
- **Open question that blocks it:** "Keys held by the agent: 0" needs an honest source. It cannot be a constant. A candidate is the count of agent requests whose credential is the downstream system's own key (read from the hop request headers, masked); if no such field exists in a lab, that cell is omitted rather than shown as 0.
- Unhappy: Mock runs (every number is labelled simulated); a scene that failed mid-run (counts stop at what was recorded); a counter that would show a value the mask would hide.
- Cost: low to medium.

### 4. Allow | Refuse: **shared half built (prototype); the take is not wired**
Built 2026-11-30: `## Style` / `compare` with `## Left hop` / `## Right hop` in `captions.md` (parser), `overlay.slide({style:'compare', left, right, diff})`, `proof.js` `compareCheck` (left allowed, right refused, both resolved, not the same hop) and `compareDiff` (the pill text, from the records). A refusal with no policy decision is drawn "refused: no policy decision recorded"; a missing field is not drawn.
Same request side by side, with a stamp.
- AC1: a new slide `# Slide: compare` reads two named hop ids from the run; the left must be an allowed outcome and the right a refused one, else the take is not ok.
- AC2: every field shown (tool, amount, key name, response status and reason) is copied from the two hop records; the closing claim says only what the refusal's response carried (the existing "show enforcement both ways" rule).
- Unhappy: either call missing from the run (no slide, take not ok); the refusal is a bare auth failure rather than a policy decision (the slide says so, it never calls it a policy check); a long reason (wraps, not cut).
- Cost: medium (parser slide type, two hop ids, a lab that can run both calls in one session).

### 5. Claim → proof captions: **shared half built (prototype); the take is not wired**
Built 2026-11-30: `## Basis` / `## Source` per step (parser; `# Basis: required` makes an untagged step an error; `spec` needs a versioned citation, `proven` needs a hop id), `overlay.cap({basis})` draws the chip and source, `proof.js` `basisCheck(step, {mode, hops})` refuses `proven` in a Mock take or on a hop not in the run.
Each caption wears a basis chip (proven in this run, from the spec, simulated) and its source.
- AC1: `## Basis` required on every step in labs that opt in; the shared parser refuses an untagged one for those labs and stays lenient for the rest.
- AC2: a `proven` caption must name the hop it rests on; the take checks that hop exists with the expected outcome, else the take is not ok.
- Unhappy: a spec citation without a version (refused); a basis that contradicts the mode (a `proven` tag in a Mock take: refused).
- Cost: medium; the real cost is wording discipline, which the standard already asks for on paper.

### 7. Three lengths from one script: **built in meridian-air-LAB (prototype), short cut recorded**
1:30, 5:00 and 11:30 cuts.
- **Design decision (2026-11-30): one script, three recipes, each its own take (option a), not a cut of the long recording (option b).** The chapter rail is baked into the recorded frames (one segment per recorded scene): cutting scenes out of a recording leaves a rail naming scenes the viewer never sees, and re-drawing it over a cut means re-encoding plus a second rail code path for no gain, because a take costs minutes. A recipe (`video/lengths.py`, `LENGTH=short|medium|full`, default full = unchanged) is a scene set, whether each scene also shows the movie reel, a speed name from the shared `hold.js` (never a number of ours) and, for the short cut, a shorter opening slide (`# Slide: opening-short`, new wording for the owner to approve). Each length passes every gate on its own file.
- Recipes: short = MA1 (permit), MA3 (refusal with its reason), MA6 (a person approves big money), speed faster, no reel step; medium = MA1, MA2, MA3, MA6, MA7, MA10, normal; full = all eleven, normal.
- AC1 (built): `result.json` carries `length`, `speed`, `hold_factor`, `target_s`, `duration_s`, `run_wait_s` (waiting for the lab to answer: reported, not counted) and `net_s`; the take is `ok: false` when `net_s` is outside 10% of the target (full has a Real-only target of 690 s; a mock sample of it is reported, not gated; `SCENES_ONLY` and the detail cuts are not gated). A rehearsal writes `holds_s` and `predicted_s`. `video/test_lengths.py`, 12 tests.
- AC2 (built): no slide over 15 s at Normal (10 s until `2026-11-30-readable-holds.md`; the shared formula, times the speed), and the short opening slide is in `captions.md`.
- Unhappy: a scene that fails in a take makes that take not ok, so no cut that needs it is produced; per-scene start times come from the rail work (idea 3); a short first chapter (the short cut's opening, under 10 s) merges forward so the first scene keeps its name (`chapters.py`, tested), and the short cut's `chapters.txt` has three chapters.
- Evidence: short recorded as a mock SAMPLE at the monitor profile: **91.2 s** (net 90.3 s, target 90 s, `ok: true`, `mask_leaks: 0`; an earlier take 90.5 s); rehearsal predicted 89.5 s. Medium and full were **not recorded**: medium is predicted at 297.5 s (target 300) and full at 508.7 s (the 2026-11-29 mock sample was 508.2 s), both from the shared holds plus a per-scene overhead calibrated on recordings, so the medium figure is an interpolation, not a measurement.
- Open: record a medium take and re-calibrate `SCENE_OVERHEAD_S`; a Real short take (the gate counts the scripted length, so gateway latency does not fail it, but it has not been run); the owner approves the opening-short wording. Cost: medium, and it multiplies the review load by three (three files to review per lab).

## Out of scope
Audio and narration; changing hop data or lab behaviour for a video; translating; publishing anything; changing the final-UI sheets or tokens (another session owns them); AI-DEMO2 videos.

## Protected / must not break
- The existing gates in `shared/story/VIDEO.md` (masking, redacted stills, frame review, owner approval, release only on go).
- Opening slide header (rule 29), observability slide (rule 27), 10-second slide cap, the Movie reel (never the sequence diagram) in Meridian.
- Live Story: the rail and receipt are opt-in; a lab that uses neither renders exactly as before (the overlay's existing tests still pass).
- Pins: a lab's vendored `web/src/story/` never hand-edited; a canonical change is re-vendored with its pin regenerated, one lab per PR, coordinated with the session that owns the shared rollout (no re-vendor pass has been run).
- Other sessions' takes and labs: never stopped.

## Verification plan
- Unit: `node --test shared/story/*.test.mjs`; the vendored `story.test.jsx` in a lab (done in airguard-LAB: 56 pass); `video/test_chapters.py`, `video/test_story_bridge.py` (20 pass), `node --test test/videoBridge.test.js` (4 pass).
- Browser: rehearsal stills of the real Meridian page with the rail (done), receipt renders at both profile sizes (done), then a SAMPLE take per idea, with the contact sheet read before showing the owner.
- Live: a Real take only after the sample is approved; the Air was unreachable this session so tests ran locally (said here, as the rules require).
- Review: `/code-review` on each branch with the diff handed over, before any merge.
- Go-ahead: the owner says "go" in the conversation before any push, merge, release or deletion. Merges of `shared/` waves also wait for the owner, per the final-UI session's request.

## Evidence so far (2026-11-29)
Receipt and rail unit tests green; rehearsal `ok: true`, `mask_leaks: 0`, scenes labelled from the intro-slide titles; stills read at 2400 px; receipt screenshots read at both sizes. Not done: recorded sample, owner review, code review, any push.

## Evidence, ideas 4, 5 and 2 (shared half, 2026-11-30)
Tests: `node --test shared/story/*.test.mjs` 80 pass (new: `proof.test.mjs` 7, `captions.test.mjs` +5); `story.test.jsx` 56 pass in the Meridian lab's vitest from a scratch copy (new: compare 5, basis chip 2, proof counter 4). Mutation checks: 18 deliberate breaks (policy wording, a missing field drawn, an unknown basis kind drawn, a null count drawn, the strip not clamping the red box, destroy not removing the strip, a pill with one half, Mock counted as logged, unknown counts shown as 0, outcome check removed, Mock `proven` allowed, unversioned spec allowed, the one-field text, `# Basis: required` ignored, versionless spec and hop-less proven allowed, compare parsed as columns): each was caught by a test. Screenshots read at 1920x1080 (scale 1.3) and 1200x779 on the real Meridian page: compare slide, a refusal with no policy decision, a bubble with the proven and the spec chip under the proof strip. Not done: no take wiring (Meridian's `take.py`, `story_bridge.py`, `captions.py`), no recorded sample of these three, no `/code-review`.
