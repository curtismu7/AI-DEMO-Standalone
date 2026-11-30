# Convert a lab to the final UI standard: one app, or a sweep

**Status:** agreed process (owner, 2026-11-30). **Owner:** curtismu7.

Written for: an implementing agent (GLM 5.3, or any other) that does the whole conversion alone and cannot ask the author questions. Read all of sections 1 to 3 before you touch a lab. Everything you need is in this repo; where something is missing, section 5 says what to do.

## 1. Two ways to be asked, one set of directions

| The owner says | Mode | You do |
|---|---|---|
| "Convert `<lab>`" | **Single** | The whole conversion (section 4) on that one lab. Open one PR. Stop and report. |
| "Sweep" (all labs, or a list) | **Sweep** | Section 4 on one lab at a time, in the order of section 6. After each lab, write its row in the sweep report. Never two labs at once. |
| "Convert `<lab>`, build what is missing" | **Single, with builds** | As single, plus section 5 for every component the lab needs that is not on `main` yet. |

A sweep is the single conversion repeated. The steps, checks and evidence are identical, so a lab converted alone and a lab converted in a sweep end up the same.

The owner converts apps as they update them. A lab the owner names is converted when named; do not start a lab the owner did not name or list.

## 2. Read first, in this order

1. `docs/specs/2026-11-29-final-ui-standard.md`: the contract (§1 acceptance criteria and "Takes keep working", §2 tokens, §3 components including 3.8 Story and video, 3.9 picker headings and 3.10 class names, §4 the Flow view, §5 header, §6 and 6b rollout, §9 the Ping names glossary).
2. `docs/final-ui-standard/`: the mock pack. `assets/final-ui.css` holds the normative values; the `after-*.html` pages show every component in light and dark (`after-story.html` shows the Story and video effects).
3. `docs/final-ui-standard/BUILD-MAP.md`: for every component, whether it exists, what to reuse, what to build, and the binding owner decisions D1 to D7.
4. `docs/AGENT-RUN-ADOPTION-GUIDE.md`: the agent-run tab (sections 2 to 15).
5. `shared/story/ADDING-TO-A-LAB.md` and `shared/story/VIDEO-ROLLOUT.md`: Story mode and the video recorder.
6. `docs/specs/2026-11-28-airline-default-fleet.md`: the airline default (AirGuard Airlines).
7. `docs/specs/2026-11-29-one-palette.md` and `shared/STANDALONE-UI-PATTERNS.md`: the palette and the page patterns.
8. `~/Development/STANDALONE-RULES.md` (rules 2, 5, 9, 10, 17, 19, 24, 27, 29, 30): the standalone rulebook. If it disagrees with a document above, the rulebook wins; say so in your report.

## 3. Rules that hold for every step

- **GitHub account `curtismu7` only.** Run `gh auth status | grep Active` before any push.
- **No AI attribution anywhere**: no `Co-Authored-By`, no "Generated with" line, in commits, PR bodies or files.
- **A worktree for every edit**, on its own branch, off the lab's `origin/main`: `git -C <lab checkout> worktree add <path> -b <branch> origin/main`. Never edit the shared checkout. Stage files explicitly; never `git add -A`. Never force-push; catch up by merging `origin/main` into your branch.
- **Never merge.** Open the PR and stop. The owner merges, on the words "merge N".
- **Mock only.** Never switch a lab to Real and never call a tenant. Run a lab's server with an isolated `HOME`, on a port you checked is free; stop only the process you started, by the PID you recorded.
- **Never edit a vendored copy** (`standalone-ui.css`, `top-menu`, `mode-modal`, `story`, `agent-run`, `evidence`, `json`, `diagram-kit`, `floating-dialog`, `th-bridge`). Copy from `shared/` and regenerate the pin. If a vendored file needs a change, the change goes into `shared/` (section 5).
- **Test output:** every fix needs a test that fails without the fix and passes with it. Commit the failing test first, or show the failing run in the PR body.
- **Evidence before claims.** Paste real commands and counts. Say plainly what you could not run.
- **Verify in a real browser** at 1600 and 375 pixels, in light and dark, with a long name and an empty state, and read every screenshot yourself. Screenshots and logs go outside the repo.
- **Secrets:** never read, print or commit a `.env` or a token. If you create or find a credential, tell the owner to save it in Bitwarden (item, user, where the value lives) and never print the value.
- **Heavy test runs** go to the MacBook Air with `air-test` when it is reachable; otherwise run locally with long timeouts and say which you did.
- **Tier 2 review:** every PR gets an independent review of its diff before the owner is asked to merge. Give the reviewer the diff, not your summary.

## 4. The conversion, step by step

One commit (or a few) per step, in this order. Each step ends with a check. A step that does not apply is recorded as "N/A: reason" in the conversion record (section 8), never skipped silently.

### Step 0. Claim it and take a baseline
- `gh pr list --repo curtismu7/<lab> --state open`. If an open PR already changes the same files, stop and ask the owner.
- Check for a conversion record (`docs/FINAL-UI-CONVERSION.md` in the lab). If it exists and `node scripts/fleet-drift.mjs --lab <lab>` shows only BEHIND files, this is a refresh: do step 2 (re-vendor) and re-run the checks, nothing else.
- Make the worktree. Run the lab's own tests and `scripts/check-css.sh` and `scripts/check-ui-standard.sh` from the lab root. Record what is already red: a red you did not cause is not yours to fix in this PR, but it is reported.
- Take "before" screenshots outside the repo (1600 and 375, light and dark).

### Step 1. Classify the lab
Write these down; the rest of the steps depend on them.
- **Has an agent run?** Chat pattern, runner pattern, or none (`AGENT-RUN-ADOPTION-GUIDE.md` section 2).
- **Has a business story?** If yes, the airline default applies (step 8). Protocol, token, diagram, tool and launcher labs have none.
- **Has Story mode?** (`web/src/story/`, `GET /api/story`.)
- **Has a video recorder?** (`video/take.py`.)
- **Does it draw actors?** (lanes, diagram boxes, evidence).
- **Is it held?** The airline spec and the owner's notes name labs that stop for a decision (a released video, a tenant object). Held means ask first.

### Step 2. Palette and the shared stylesheet
- Re-vendor the shared files the lab carries: `node scripts/revendor-all.mjs --lab <lab> --root <folder holding the lab's worktree> --apply` from a clean meta-repo worktree. **It only moves files changed since its `--since` ref**, so afterwards run `node scripts/fleet-drift.mjs --lab <lab>` and copy every file that is still BEHIND by hand (byte for byte) and regenerate its pin.
- A file reported DIVERGED means the lab edited a vendored file. Do not overwrite it. Stop and ask the owner.
- The lab defines no palette of its own (rule T4): no `--bg`, `--surface*`, `--panel*`, `--card*`, `--th-bg-*`, `--control-bg` and no literal colour on `html`, `body` or `#root`. A lab with its own `--th-*` diagram palette gets it through `shared/th-bridge/th-bridge.css`.
- Replace lab CSS that duplicates a shared component (chips, notices, verdict banner, cards, key-value, wells, code, step numbers) with the shared one **once it exists** (`BUILD-MAP.md`; the W3 component CSS). Until it does, leave the lab's rule in place and record it as parked.
- Selection is the neutral pattern (a `--surface-2` fill, a bold weight, a `--accent-line` underline). Red fills only the primary button and a deny. No side stripe wider than 1px (S1). Text never below 13px and rem only in shared components (T5). A toned chip always carries a word (C2). No all-caps or tracked labels.
- **Check:** `bash scripts/check-css.sh` and `bash scripts/check-ui-standard.sh` in the lab; the lab's own tests; `node scripts/check-ui-patterns.mjs` for the lab's pages has no new DRIFT.

### Step 3. Header
- The shared `top-menu` with the lab's tabs passed as `children` (the nav slot): one row from 900px up, a neutral Mock | Real switch, "Present", one View menu (theme and text size), a phone menu sheet below 600px.
- Remove any second theme or text-size control in the lab. The header View menu is the only one.
- **Test ids changed.** `mode-select`, `theme-select`, `font-select` and `font-stepper` are gone. Update every test, e2e script and `video/take.py` that uses them to the new controls (`mode-seg`; theme through the View menu or `data-theme`). There are no compatibility ids.
- **Check:** the lab's e2e passes; at 375 the bar shows the brand, Mode and the Menu button, and the sheet holds the nav.

### Step 4. Mode modal
- The lab shows the shared `ModeModal`, not a simulation banner (rule 2). The MOCK and REAL lines are honest: they say what is simulated and what is not (see `shared/mode-modal/ROLLOUT.md` and the "modal line" traps in section 11).
- **Check:** the modal opens on first load, closes with "Got it" and Escape, and the lab has a test that its Mock lines are true.

### Step 5. Agent run (when the lab has one, or is meant to)
- Follow `AGENT-RUN-ADOPTION-GUIDE.md` for the pattern step 1 chose. The shared `EvidenceColumn` is vendored; the lab keeps its own panels in the slots.
- Rules the standard adds (§1 acceptance criteria 13 to 16, and §4 for the Flow view), each needing a test:
  - Sequence and Movie reel are never on screen together.
  - Every view draws from the revealed slice, one hop per tick; the header reads "n of N hops" while drawing.
  - A retry after a hold joins the same run (same `runKey`) and never restarts at hop 1; the approve controls appear when the held hop is drawn.
  - The verdict banner comes from the call's HTTP status and error: a 4xx is never ALLOWED. A run is labelled REAL only when its hops came from a real call.
  - Human beats dock in the chat (the beat slot), never over the flow.
  - The Flow view is opt-in; when the lab wants it, use the shared FlowView (build it if missing: section 5).
- **Check:** the guide's section 12 browser walk and section 14 definition of done, pasted in the PR, plus a test for each rule in the list above.

### Step 6. Story mode (when the lab has it)
- Vendor the current `shared/story` (every file that differs, including `proof.js`) and regenerate `story.sha256`.
- The Story wiring opens the tab its targets live on (never rely on the default tab), waits until the page has drawn a run's result before it moves on, announces one run per viewer action, and has a prompt step for every page action the video's take performs between two bubbles.
- The live Story effects the owner decided on (spotlight, proof counter, chapter rail on in Story mode) are in `docs/specs/2026-11-29-final-ui-standard.md` section 3.8. If the shared overlay does not draw them yet, they are a component to build (section 5); record the step as parked until they exist.
- **Check:** walk Story with "Play for me" from the default tab to the final verdict, in light and dark, and read the screenshots.

### Step 7. Ping product names
- Actor and component labels use the official Ping name, never a generic role word. The glossary is section 9 of the standard. The label comes from `shared/evidence/lanes.js`; a lab overrides a label for one actor in its own data, never by editing the shared file.
- A glossary row marked **owner must confirm** is not applied. List the rows you could not apply in the PR.
- **Check:** a test (or a recorded grep over the rendered text) that the retired words ("broker", "Mock IdP" where the lab shows PingOne, a lone "Gateway") are gone from the default run.

### Step 8. Airline default (business-story labs only)
- Follow the airline spec: `DEFAULT_VERTICAL` and the web default are `airlines`, a fresh run shows AirGuard Airlines, the three older packs still work, the retired brands are gone from the default text, generated files are regenerated.
- A lab already done says so in its conversion record. Re-check it; do not redo it.

### Step 9. Video recorder and e2e (when the lab has them)
- Update `video/take.py` and the e2e for every id, tab, default view and header control that moved (steps 3, 5, 6). A take opens the exact route it films and pre-dismisses the mode modal.
- **Check:** a rehearsal (`REHEARSE=1 SAMPLE=1 REHEARSE_SHOTS=<dir>`, per `shared/story/VIDEO-ROLLOUT.md` step 6), result `ok: true` and `mask_leaks: 0`, and read the stills. If a take cannot run in Mock, say why.
- Do not record, publish or release a video. That is a separate step the owner approves.

### Step 10. Docs and registry
- README, CLAUDE.md, `content-pack.json` (rebuilt, not hand-edited) and the shelf entry say the same thing the page does.
- Add or update the conversion record (section 8).

### Step 11. Verify
Paste in the PR body:
1. the lab's tests (command and counts), `check-css.sh`, `check-ui-standard.sh`, and `node scripts/fleet-drift.mjs --lab <lab>` (nothing BEHIND or DIVERGED that you could fix);
2. `bash scripts/check-pins.sh <lab dir>`;
3. the browser walk: 1600 and 375, light and dark, empty state and a long name, with what you saw;
4. `REHEARSE=1` for a lab with a take;
5. the expected red (V1 and similar) next to the lab's `main` baseline, if the lab's CI downloads the canonical sheet.

### Step 12. PR and report
- One PR per lab, titled `final-ui: convert <lab>`. The body is the definition of done in section 8 with evidence beside each line, and a "Parked" list (steps that wait on a component, with the component's PR number).
- Ask for the independent review (section 3). Fix real findings, then stop.
- Report to the owner: the PR number, what is done, what is parked and why, and any decision you need.
- **After the owner merges:** the meta-repo pin PR (bump the lab's submodule pointer) is a separate small PR, also opened on the owner's go. The owner rebuilds the running container through the Demo Shelf tile; you never restart a container.

## 5. When a component is missing: build it

The conversion needs components that are not all on `main` yet (the W3 component CSS, the Flow view, the beat slot, the live Story effects, the diagram control bar). When a step needs one, do this, in this order:

1. **Check it really is missing.** Look in `shared/` on `origin/main`; look in `BUILD-MAP.md` for its row (decision REUSE, EXTEND, PROMOTE or BUILD, the source to start from, the work package, and the binding owner decisions); and run `gh pr list --repo curtismu7/AI-DEMO-Standalone --state open` so you do not build something another agent is already building.
2. **Build it in `shared/` of the meta repo, never inside the lab.** One worktree, one branch and one PR per component group, titled `final-ui wave N: <component>`. Follow the contract in the standard (sections 3 and 4) and the work package in `BUILD-MAP.md`:
   - tests first (each fails before the code exists);
   - tokens only, keyed on a data attribute when the class name is common (`.verdict[data-verdict]`, not `.verdict`: 45 to 76 labs already define their own `.verdict`, `.chip` and `.step-num`);
   - its README, its pin file (regenerated with the package's own command), and the `agent-ui-mocks/web` harness synced by copy;
   - a browser check against the matching mock page in `docs/final-ui-standard/`.
3. **Independent review, then stop.** The component PR waits for the owner's "merge N" like every other PR. Say which labs are waiting for it.
4. **Meanwhile, do every other step of the conversion** and record the one that needs the component as "parked: waits for PR #N". Never copy the component into the lab to avoid waiting, and never edit a vendored copy.
5. **After the component merges,** re-vendor it into the lab (step 2's commands, every file that differs) and finish the parked step.

When the owner says "build the missing components first", build them in the order the standard's rollout table gives (W3 component CSS, then the wave 2 packages in `BUILD-MAP.md` phases 1 to 5, then the wave 4 leftovers), each its own PR.

## 6. Sweep mode

**Input:** the owner's list, or "all". Skip, and say you skipped, labs that are not checked out and labs the owner marked held.

**Order (unless the owner gives one):**
1. `hitl-mfa-lab-LAB` and `customer-agent-LAB`, the two pilots, first.
2. Labs with an agent run tab and Story mode.
3. Labs with a business story and no agent run.
4. Everything else, alphabetically.

**Per lab:** classify it (step 1). Run `node scripts/fleet-drift.mjs --lab <lab>` and read its conversion record:
- converted and nothing BEHIND: skip, report "current";
- converted and BEHIND: refresh (step 0's shortcut);
- not converted: the full conversion.

**One lab at a time.** Finish a lab (PR open, review done, report row written) before you start the next. A lab does not wait for the owner to merge the previous one, unless it needs a shared component that has not merged: then park the steps that need it, finish the rest, and continue with the next lab.

**Stop the sweep and ask the owner** when: a lab's `main` is red before you start; a vendored file is DIVERGED; an open PR touches your files; a decision in section 7 comes up; or two labs in a row fail the same check (that points at a shared defect, not a lab one).

**The sweep report** is one markdown file outside the repo, rewritten after each lab:

| Lab | State | Steps done | Parked (waits for) | PR | Blockers or decisions needed | Evidence |
|---|---|---|---|---|---|---|

Resume a sweep from that file and `git`, never from memory. The report is also the answer to "where are we".

## 7. Stop and ask the owner (never guess)

- A glossary row marked "owner must confirm", or a name you are not sure of.
- A DIVERGED vendored file, or a hand-vendored stylesheet (ai-guard-demo-LAB and observability-run-LAB are known cases).
- A lab with a released video, a tenant object, a protocol scope, or a "held" mark.
- Anything that would change Real mode, a credential, a tenant object, or a Privilege object name (`privilege/NAMING-CONVENTION.md`).
- A new dependency (say why it is needed, that it is maintained, its licence and advisories).
- Two documents that disagree.
- An open PR from someone else on the same files.
- A test you would have to delete or weaken to make the change pass.

## 8. Definition of done, and the conversion record

Copy this into the PR body with evidence beside each line. Also commit it as `docs/FINAL-UI-CONVERSION.md` in the lab, so a later sweep can see what was converted and when.

```
# Final UI conversion: <lab>
Date: <yyyy-mm-dd>   Standard: docs/specs/2026-11-29-final-ui-standard.md @ <meta commit>   PR: <url>
Classification: agent run <chat|runner|none> · business story <yes|no> · Story <yes|no> · take <yes|no>

- [ ] 2 Palette and shared sheet: pins current, no own palette, no DIVERGED     evidence:
- [ ] 3 Header: shared top-menu, one View menu, test ids moved                    evidence:
- [ ] 4 Mode modal with honest lines                                              evidence:
- [ ] 5 Agent run per the guide and the standard's rules                          evidence:   (or N/A: reason)
- [ ] 6 Story: current overlay, wiring, effects                                   evidence:   (or N/A: reason)
- [ ] 7 Ping names applied; owner-must-confirm rows listed                        evidence:
- [ ] 8 Airline default (AirGuard Airlines)                                       evidence:   (or N/A: reason)
- [ ] 9 Take and e2e updated, REHEARSE=1 ok                                       evidence:   (or N/A: reason)
- [ ] 10 README, CLAUDE.md, content-pack, shelf entry match                       evidence:
- [ ] 11 Tests, css and ui-standard checks, pins, fleet-drift: results pasted
- [ ] Browser: 1600 and 375, light and dark, empty and long name, screenshots read
- [ ] Independent review done, findings fixed

Parked (step, component, PR number):
Decisions the owner still owes:
Expected red (and the lab's main baseline):
```

## 9. Kickoff prompts (the owner pastes one)

**One lab:**
```
You are converting <lab> to the final UI standard in the Ping demo family.
Read docs/CONVERT-A-LAB-TO-FINAL-UI.md in curtismu7/AI-DEMO-Standalone first, then everything it lists in section 2.
Mode: single. Convert only <lab>. Build any missing shared component the way section 5 says (own PR each, never inside the lab).
Tests first, curtismu7 only, no AI attribution, never force-push, never edit a vendored copy, Mock only, never merge.
Open the PR, get the independent review, then report: PR number, what is done, what is parked, and every decision you need.
```

**A sweep:**
```
You are sweeping the Ping demo labs to the final UI standard, one lab at a time.
Read docs/CONVERT-A-LAB-TO-FINAL-UI.md in curtismu7/AI-DEMO-Standalone first, then everything it lists in section 2.
Mode: sweep, list: <all | the labs>. Follow section 6 for order, one-at-a-time, the stop conditions and the sweep report.
Same rules as a single conversion. Never merge. After each lab, rewrite the sweep report and continue unless a stop condition applies.
```

## 10. If something here is out of date

This runbook points at documents instead of copying them, so most changes land in those documents. If a command or a path here no longer works, fix it in the same PR as the conversion that found it, and say so in the report. The standard wins over this runbook; the rulebook wins over both.

## 11. Traps (all happened)

- **`revendor-all.mjs` moves only files changed since `--since`.** A file last changed earlier never moves. Always run `fleet-drift.mjs --lab` afterwards and copy every file that is still BEHIND.
- **A vendored package can gain a file.** `shared/story` now has `proof.js`; a pin list from before that is wrong. Regenerate pins with the package's own command.
- **Lab CI downloads the canonical sheet from the meta repo's `main`.** When the sheet changes, a lab's CI goes red until it re-vendors. Merging a lab on a stale sheet makes its main red.
- **Class-name collisions:** labs define `.verdict`, `.chip`, `.step-num`, `.card-grid` and `.notice` themselves. A new unscoped shared rule leaks into them (hitl drew a box around a Story slide's verdict).
- **Modal lines overclaim.** "Nothing leaves" and "Real is blocked" were wrong in 35 labs: `netguard` refuses only non-loopback hosts, routes often ignore the mode, a global mode flip is unsafe under concurrency, and buttons may send fixed sample text. Pin a Mock line with a server test that uses the real `netguard`.
- **Do not let the page lie about Real.** hitl's Agent run tab ran the mock engine and labelled it "REAL gateway". A 4xx became ALLOWED.
- **A default-tab change breaks Story and the take.** Agent run became hitl's default tab and Story stalled on an empty page.
- **A single-file bind mount goes stale** when `git pull` replaces the file (the running hitl container could not read `captions.md`). Rebuild from the lab's own repo at merged `main`.
- **Worktree remotes may map only `main`.** Fetch a branch explicitly: `+refs/heads/<b>:refs/remotes/origin/<b>`.
- **zsh does not word-split variables** and `git show "$c:path"` breaks in zsh; write `"${c}:path"` and use arrays. `sed -i` and `\b` differ on macOS; use Python or perl.
- **Another agent may move `main` or push to your branch.** `git fetch` and re-read the PR head right before every push.
- **Do not adopt another agent's worktree or uncommitted work** without the owner's yes. Agents that are not Claude sessions do not show up in any listing.
- **A passing grep is not a passing page.** Read the screenshots.
