# Convert a lab to the final UI standard: one app, or a sweep

**Status:** historical background; use the complete canonical handoff for new work. **Owner:** curtismu7.

> **Updated handoff ready:** start with `docs/HANDOFF-2026-12-12-complete-agent-app-ui.md`. This runbook predates the complete Console/Story/Diagram/evidence contract and is not an alternative start path. The old A2A-specific reusable migration and its halt are superseded. Preserve the useful inventory, collision-check, evidence and browser lessons below only as background; the complete handoff and current specifications govern implementation and acceptance.

**Historical start pages (background only):** [build the components](NEW-UI-0-BUILD-COMPONENTS.md), then [one app](NEW-UI-1-ONE-APP.md) or [a sweep](NEW-UI-2-SWEEP.md). This runbook is the detail behind both. Where it says the component PRs are separate, or that nothing is built in single mode without the owner's words, the start page's instructions apply.

Written for: an implementing agent (GLM 5.3, or any other) that does the conversion alone and **cannot ask the author questions**. Read sections 1 to 3 before you touch a lab. Everything you need is in this repo; where something is missing, section 5 says what to do, and section 3 says what to do when you would normally "ask".

## 1. Two ways to be asked, one set of directions

| The owner says | Mode | You do |
|---|---|---|
| "Convert `<lab>`" | **Single** | The whole conversion (section 4) on that one lab. Open one PR. End with the report. |
| "Sweep" (all labs, or a list) | **Sweep** | Section 4 on one lab at a time, in the order of section 6, writing a row per lab in the sweep report. Never two labs at once. |
| "Convert `<lab>`, build what is missing" | **Single, with builds** | As single, plus section 5 for each component the lab needs that is not on `main`. |
| "Airline only: `<lab>`" or "Airline sweep" | **Airline only** | Steps 0, 1, 8, 10, 11 and 12 only: the AirGuard Airlines default (standard §10, the airline spec's "Remaining work" table). The other steps are recorded as "not in this pass". |

A sweep is the single conversion repeated, so a lab converted alone and a lab converted in a sweep end up the same. **A sweep never builds components** (section 6); only a single conversion that the owner marked "build what is missing", or an explicit "build the missing components first", does.

The owner converts apps as they update them. Convert only a lab the owner named or listed.

If the owner's kickoff prompt tells you to read this file from `main` and it is not there yet, read it from the branch `docs/convert-a-lab`.

## 2. Read first, in this order

1. `docs/specs/2026-11-29-final-ui-standard.md`: the contract (§1 acceptance criteria and "Takes keep working", §2 tokens, §3 components including 3.8 Story and video, 3.9 picker headings and 3.10 class names, §4 the Flow view, §5 header, §6 and 6b rollout, §9 the Ping names glossary).
2. `docs/complete-agent-ui-reference/README.md`: actual reference-mock images of the full Console/Details/Diagram/workflow/Talk content inventory, plus the explicit target exceptions. This is not per-lab acceptance. Then `docs/final-ui-standard/`: the earlier mock pack. `assets/final-ui.css` holds the normative values; the `after-*.html` pages show every component in light and dark (`after-story.html` shows the Story and video effects).
3. `docs/final-ui-standard/BUILD-MAP.md`: for every component, whether it exists, what to reuse, what to build, and the binding owner decisions D1 to D7.
4. `docs/AGENT-RUN-ADOPTION-GUIDE.md`: the agent-run tab (sections 2 to 15).
5. `shared/story/ADDING-TO-A-LAB.md`, `shared/story/VIDEO-ROLLOUT.md` and `shared/story/tools/` (`walk.py`, `play.py`): Story mode and the video recorder.
6. `docs/specs/2026-11-28-airline-default-fleet.md`: the airline default (AirGuard Airlines).
7. `docs/specs/2026-11-29-one-palette.md`, `shared/th-bridge/README.md` and `shared/STANDALONE-UI-PATTERNS.md`: the palette, the `--th-*` bridge and the page patterns.
8. `~/Development/STANDALONE-RULES.md` (rules 2, 5, 9, 10, 17, 19, 24, 27, 29, 30): the standalone rulebook. **The rulebook wins over a document above, except where the standard's section 7 table marks the rulebook "UPDATE" and the standard states a newer owner decision.** Known case: selection is neutral (a `--surface-2` fill, bold, an `--accent-line` underline; red is the primary button and deny only), not "filled accent" as the rulebook's section 3 still says. **The selected Console Preset Prompt is the named blue exception (owner, 2026-12-10):** `--selected-prompt-bg` (light-blue/lavender `--info-bg`) and `--selected-prompt-border` (`--status-info`), a 4px blue left indicator, bold type and existing focus/dark underline; used prompts add **↻ Run again**. Re-vendor the kit, whose `console.css` owns these aliases without changing the global palette version; never add a lab colour rule. Generic tabs/toggles stay neutral. See `docs/specs/2026-12-10-selected-preset-highlight.md`. Where two documents disagree, follow the rule above and say so in the PR.

## 3. Rules that hold for every step

- **GitHub account `curtismu7` only.** Run `gh auth status | grep Active` before any push; if `cmuir_pingcorp` is active, run `gh auth switch --user curtismu7` first.
- **No AI attribution anywhere**: no `Co-Authored-By`, no "Generated with" line, in commits, PR bodies or files. Run the lab's `scripts/check-no-ai-attribution.sh` before you push.
- **A worktree for every edit**, on its own branch, off the lab's `origin/main`: `git -C <lab checkout> fetch origin` first, then `git -C <lab checkout> worktree add <scratch>/<lab>-conv/<lab> -b <branch> origin/main`. Name the directory exactly `<lab>` (the re-vendor tools look it up by name). Never edit the shared checkout. Stage files explicitly; never `git add -A`.
- **Never force-push, never `git stash`, never `pkill`, never kill a process by port, never push to a branch you did not create.** Catch up by merging `origin/main` into your branch. `git fetch` and re-read the PR head right before every push.
- **Never touch a worktree, branch or uncommitted file you did not create.** Other agents work in this repo and some do not show up in any listing. A lab checkout with uncommitted tracked changes is someone else's: the re-vendor tools skip it, and so do you.
- **Never merge.** Open the PR and stop. The owner merges, on the words "merge N".
- **Mock only.** Never switch a lab to Real and never call a tenant. Run a lab's server with an isolated `HOME`, `STANDALONE_ENV=/nonexistent/none` and no `.env`, on a port you checked is free; stop only the process you started, by the PID you recorded. The first thing you read from your server is `GET /api/info`, and it must say `source: mock`.
- **Never run a take, rehearsal, sample or e2e against a server you did not start.** The owner's running labs (for example `127.0.0.1:7680`, or the lab-proxy URL) are theirs, and a rehearsal can flip a lab's mode.
- **Docker is OrbStack only.** Never `open -a Docker`. Never restart, rebuild or stop a container; the owner does that through the Demo Shelf.
- **Never edit a vendored copy** (`standalone-ui.css`, `top-menu`, `mode-modal`, `story`, `agent-run`, `evidence`, `json`, `diagram-kit`, `floating-dialog`, `th-bridge`). Copy from `shared/` and regenerate the pin. If a vendored file needs a change, the change goes into `shared/` (section 5).
- **Every fix needs a test that fails without the fix and passes with it.** Commit the failing test first, or show the failing run in the PR body.
- **Evidence before claims.** Paste real commands and counts. Say plainly what you could not run.
- **Secrets:** never read, print or commit a `.env` or a token. If you create or find a credential, tell the owner to save it in Bitwarden (item, user, where the value lives) and never print the value.
- **Heavy test runs:** use `air-test <worktree> -- <command>` when the MacBook Air is reachable (it syncs tracked files only, so `git add` new files first); fall back to local only when it exits 3, with long timeouts, and say which you did.
- **Name Tier 2 in the PR** (colleagues use these labs): spec first, a failing test with every fix, the local gate, independent review, merge on the owner's go.

### When you would normally "ask the owner"

You cannot ask. Wherever this runbook says **stop and ask**, do this instead:
1. Make **no change** in that lab for the blocked reason: no edit, no push, no PR.
2. Write the lab's row as `BLOCKED: <the reason, with the PR number or file>` in your report, with the exact question the owner has to answer.
3. **Single mode:** end the run with the report. **Sweep mode:** go on to the next lab (section 6 lists the few stops that end the whole sweep).

**You cannot review your own diff.** Independent review means a different reviewer. Save the diff (`gh pr diff <n>` to your scratch folder), tick the box as `PENDING: needs the owner's reviewer`, and put the PR number and the diff path at the top of your report. The PR is not done until the owner reports the review is finished.

## 4. The conversion, step by step

One commit (or a few) per step, in this order. Each step ends with a check. A step that does not apply is recorded as "N/A: reason" in the conversion record (section 8). A step that waits for something is recorded as "PARKED: waits for <what>", never skipped silently.

Where a command below runs matters. The **meta checkout** is `~/Development/AI-DEMO-Standalone` (read-only for you: run scripts from it, never edit in it). The **lab worktree** is your worktree of the lab. `<labs root>` is the folder that holds your lab worktree, named exactly `<lab>`.

### Step 0. Claim it, check it is free, and take a baseline
- **Is anyone else on this lab?** `gh pr list --repo curtismu7/<lab> --state open`. For each open PR run `gh pr view <n> --json files` and intersect its files with what steps 2 to 6 would edit. If they overlap, or the PR's branch is named `palette-rollout-*` or `palette-pins-*` (a fleet re-vendor in flight), the lab is **blocked**: write `BLOCKED: in flight, PR #<n>` and stop for this lab. Never push to or merge into such a branch.
- **Is a shared change about to land?** `gh pr list --repo curtismu7/AI-DEMO-Standalone --state open`. If an open meta PR changes a package this conversion vendors (`standalone-ui.css`, `story`, `top-menu`, `mode-modal`, `agent-run`), the standard's rule 6b.1 says wait: write `BLOCKED: waits for meta PR #<n>`.
- **Is there a conversion record?** Look for `docs/FINAL-UI-CONVERSION.md` in the lab. If it exists, this is a refresh (section 6).
- **Baseline, from the meta checkout, saved to your scratch folder:**
  - `node scripts/fleet-drift.mjs --lab <lab> --root <the shared standalone folder>` (it reads the lab's `origin/main`, not your worktree);
  - `node scripts/check-ui-patterns.mjs --root <labs root> --app <lab>` ("no new DRIFT" later means no more rule hits than this baseline);
  - `bash scripts/check-css.sh <lab worktree>` and `bash scripts/check-pins.sh <lab worktree>`.
  - In the lab worktree: the lab's own tests, and `STANDALONE_UI_CANONICAL=<a file you wrote with "git -C <meta checkout> show origin/main:shared/standalone-ui.css"> bash scripts/check-ui-standard.sh` (without the variable it compares with the shared checkout, which can be behind `origin/main`).
  - Record what is already red. A red you did not cause is reported, not fixed in this PR. If the lab's `main` CI is red before you start, look at which step: the stylesheet check (V1) and an attribution line in an old commit are known and do not stop you (`docs/NEW-UI-1-ONE-APP.md` section 6; run the skipped steps locally). For any other red write `BLOCKED: main is red` unless the owner told you to proceed.
- "Before" screenshots, outside the repo (1600 and 375, light and dark), if you can view images; otherwise say "visual check NOT DONE".

### Step 1. Classify the lab
Decide from the files, not from the name. Write it down; the rest depends on it.
- **Agent run:** `web/src/agent-run/EvidenceColumn.jsx` or an `AgentRunTab` means yes. Whether it gets the tab (`AGENT-RUN-ADOPTION-GUIDE.md` section 2), then chat (sections 7 and 8) or, for a tester or tool with no agent, one Run button. Any lab with an agent is a chat, even if it was built as a runner: the runner pattern is only for a tester or tool with no agent (standard criterion 21, owner 2026-12-02).
- **Business story:** vertical packs (`cast.js`, `DEFAULT_VERTICAL`) or story text about a business. If yes, step 8 applies. Protocol, token, diagram, tool and launcher labs have none.
- **Story mode:** `web/src/story/` and `GET /api/story`.
- **Video recorder:** `video/take.py`.
- **Draws actors:** lanes, diagram boxes, evidence.
- **Held:** the airline spec and the owner's notes name labs that wait for a decision (a released video, a tenant object). Held means `BLOCKED`.

### Step 2. Palette and the shared packages
**2a. Find what is stale.** For every package the lab carries (look for a folder named like it, or its anchor files; `scripts/fleet-drift.mjs` lists them), compare **every** vendored file with the shared file, byte for byte:
`cmp <lab worktree>/<path> <meta checkout>/shared/<package>/<file>`.
Read the baseline from step 0 only to learn where to look: it reads `origin/main`, so it **cannot show your branch**. Your proof is the `cmp` loop (all equal) pasted in the PR.

**2b. Copy.** `cp` each BEHIND file and each MISSING file over from `shared/`, byte for byte.
- A MISSING file is copied only for a package the lab already vendors (for example `proof.js`, `fill.js`, `checkPin.mjs`, `StoryPanel.jsx` for `story`).
- Do **not** use `scripts/revendor-all.mjs` to find what is stale: it moves only files changed since its `--since` ref (the default is `origin/main`, so with no `--since` it does nothing), requires your worktree to sit at `<labs root>/<lab>` with a clean tracked tree, and never adds a file the lab lacks. It is fine for a fleet pass; here use the loop above.
- **DIVERGED.** Before you stop, `git diff --no-index` the lab file against the shared one. A one-line re-export shim (a2a's `web/src/components/Json.jsx`, on the lab's current `main`) is lab-owned and not a divergence. A real edit to a vendored file is `BLOCKED: DIVERGED <file>`: do not overwrite it. (ai-guard-demo-LAB hand-vendored its stylesheet and is a known case.) Before calling a file DIVERGED, search that copy's blob across all canonical versions with `git log --all --find-object=<blob sha> -- shared/<package>/<file>`; record the matching commit and classify a legitimate older shared version as BEHIND, including a side branch before a squash merge (standard §6b item 2).

**2c. Regenerate the pins.** Each package has its own pin format and command. Use the package's own instructions, never hand-edited hashes, and run the lab's own pin test and paste its pass:

| Package | Where the pin command is | The lab's check |
|---|---|---|
| `top-menu`, `mode-modal` | `shared/<package>/README.md` and `ROLLOUT.md` | `check-top-menu.sh` (meta) and the lab's tests |
| `story` | `shared/story/README.md` ("Vendoring and the pin") and `checkPin.mjs` | the lab's story pin test |
| `agent-run` | `shared/agent-run/README.md` (regenerate command) | the lab's `agent-run.pin.test` |
| `standalone-ui.css` | `scripts/check-ui-standard.sh --pin` in the lab | `check-ui-standard.sh` with the variable from step 0 |

**2d. No palette of your own** (rule T4): no `--bg`, `--surface*`, `--panel*`, `--card*`, `--th-bg-*`, `--control-bg`, and no literal colour on `html`, `body` or `#root`. A lab that defines its own `--th-*` hex pairs (hitl's `tokens.css` is one) follows `shared/th-bridge/README.md`: copy and pin `th-bridge.css`, import it after the shared sheet, delete the pairs, and `git grep -nE 'var\(--th-[a-z-]+-(lt|dk)\)'` finds nothing. Then a light and a dark screenshot. If the README conflicts with the standard, write `BLOCKED` with the conflict.

**2e. Shared components.** Replace lab CSS that duplicates a shared component (chips, notices, verdict banner, cards, key-value, wells, code, step numbers) with the shared one **once it exists on `main`** (`BUILD-MAP.md`; the W3 component CSS). Until it does, leave the lab's rule in place and record `PARKED: waits for the W3 component CSS`.

**2f. The look rules.** Selection is the neutral pattern. Red fills only the primary button and a deny. No side stripe wider than 1px (S1). Text never below 13px, and rem only in shared components (T5). A toned chip always carries a word (C2). No all-caps or tracked labels.

**2g. Audit the finished page, not just its shared packages.** Inspect computed text/fill pairs on lab-filled diagram boxes in both themes and re-run axe on the entire composed page, including host ARIA roles/landmarks (standard §11.19 and §11.20). Repair lab-owned CSS only; a shared defect gets its own canonical fix. Leave tests requiring the supported semantics and keep the browser/keyboard evidence.

**2h. Presets type, Mock pauses (criterion 21, owner 2026-12-10).** Clicking a preset types it into the box and then sends it; a Mock run answers after about 0.9 s; Real has no added delay. Check both in a real browser, not only in tests.

**Check:** the `cmp` loop all equal; the pin tests pass; `check-css.sh`, `check-ui-standard.sh` and the lab's tests pass or are no worse than the baseline; `check-ui-patterns` has no more DRIFT than the baseline. Do not edit `scripts/ui-pattern-converted.txt`; list the pages you believe are ready for it in the PR.

### Step 3. Header
- **Criterion 28 (2026-12-06) replaces this step once `ShellBar.jsx` is on main.** Then follow the sweep handoff's step b10 (`docs/HANDOFF-2026-12-06-agent-evidence-sweep.md`): draw the bar with `ShellBar`, pass tabs as `nav` (not `children`), pass `shelfUrl` or `shelf` (no `<ShelfLink/>` child), and delete the lab's bar CSS. Until then, the lines below apply.
- The shared `top-menu` with the lab's tabs passed as `children` (the nav slot): one row from 900px up, a neutral Mock | Real switch, "Present", one View menu (theme and text size), and a phone menu sheet below 600px (see standard §5 for what the phone bar shows; verify it in the browser and report what you see).
- Remove any second theme or text-size control in the lab. The header View menu is the only one.
- **The Shelf link stays** (owner, 2026-12-03; it went missing in privilege-semantic-cache-LAB #13). Keep a lab's existing `<ShelfLink/>` child or `shelfUrl`; otherwise pass `shelf` to TopMenu (`shelf={{ headers: () => ({ ... }) }}` when the lab's tests require its headers on every request), never both. The server must answer `GET /api/shelf`: vendor `shared/shelf-link-server/shelfLink.js` and call `mountShelfRoute(router)` where it is missing, and set `SHELF_URL: ${SHELF_URL:-https://local.ping-devops.com:8443/demo-shelf}` in the compose file (a container cannot read `~/Development/.env`). **Check:** `node scripts/check-shelf-link.mjs --root <labs root> --app <lab>` prints `OK`, and the browser shows Shelf in the bar (an icon from 600 to 1199px, in the phone menu below 600px).
- **Test ids changed.** The bare `mode-select`, `theme-select`, `font-select` and `font-stepper` are gone. The new ones are `mode-seg`, `mode-mock`, `mode-real`, `view-menu`, `view-pop`, `menu-button`, `menu-sheet`, and, inside the View menu, `<prefix>-theme-<value>`, `<prefix>-font-<size>` and `<prefix>-font-stepper`. Grep the lab's tests, e2e and `video/take.py` for the old bare ids (`git grep -nE 'mode-select|theme-select|font-select|font-stepper'`) and move every hit. A selector that is guarded by `.count()` fails silently, so check by running it, not by reading it. There are no compatibility ids.
- **Check:** the lab's e2e passes; the browser check in step 11.

### Step 4. Mode modal
- The lab shows the shared `ModeModal`, not a simulation banner (rule 2). The MOCK and REAL lines are honest: they say what is simulated and what is not (see `shared/mode-modal/ROLLOUT.md` and the "modal lines overclaim" trap in section 11 of this runbook).
- **Check:** the modal opens on first load, closes with "Got it" and Escape, and the lab has a test that its Mock lines are true.
- **Check the mode itself** (standard §1 criterion 17): find where the header's choice is turned into the lab's own word (`git grep -nE "['\"]real['\"] *\? *['\"]"`), and test that choosing Real sends the request down the real path, with a fake gateway on loopback. Do not change what Real does in a conversion: if it is the wrong path, write `BLOCKED: header Real runs <word>`. One exception (owner, 2026-12-01; standard §5): a lab whose server makes no real call at all offers Mock only, and what its engine did in Real stays reachable in Mock, labelled. Prove it has none from the server code, not from the pop-up line; if you are not sure, keep Real and write `BLOCKED: is there a real call?`. A lab with any real call keeps Real.

### Step 5. Agent run (when the lab has one, or is meant to)
- Follow `AGENT-RUN-ADOPTION-GUIDE.md` for the pattern step 1 chose. The shared `EvidenceColumn` is vendored; the lab keeps its own panels in the slots.
- Rules the standard adds (§1 acceptance criteria 13 to 16, and §4 for the Flow view), each needing a test:
  - Sequence and Movie reel are never on screen together.
  - Every view draws from the revealed slice, one hop per tick; the header reads "n of N hops" while drawing.
  - A retry after a hold joins the same run (same `runKey`) and never restarts at hop 1; the approve controls appear when the held hop is drawn.
  - The verdict banner comes from the call's HTTP status and error: a 4xx is never ALLOWED. A run is labelled REAL only when its hops came from a real call.
  - A lab with an agent is a chat (criterion 21): greeting, type box with Send, Try one chips and All prompts that send, the visitor's words as the turn; no Run button. Tests: `AGENT-RUN-ADOPTION-GUIDE.md` section 11.
  - Every step title is plain English (criterion 22): never `tools/call`, a function name, a path or `snake_case`; the method stays on the call line. Test that every hop the engine emits has such a title.
  - Every tool call passes through the gateway lane (criterion 23): agent → gateway, then gateway → tool or gateway → agent, never one agent → tool arrow; the header keeps the default "n of N hops". Test it on an allowed and a refused use case.
  - Human beats dock in the chat (the beat slot), never over the flow. The beat slot is a wave 2 component: until it is on `main`, park that item (`PARKED: waits for the beat slot`). Once shared, D1 replaces amendment 3's tall column: at 900px and wider the column is sticky with `max-height: calc(100dvh - 2 * var(--s-4))`; only the transcript scrolls and Beat/Now/composer remain in its dock.
- Wave 4 diagrams use the shared D7 package in `web/src/diagram-kit/controls/`: `useRunStepper(hops, verdictId, onReset)` plus `StepperBar`. Reset stops the walk, and the single `onReset` callback cancels a running draw and restores the initial box positions. Vendor its stylesheet and regenerate `controls.sha256` using its header. It is independent of Motion, React Flow and the optional animation package.
- **A lab without animation does not add Motion.** Check actual `motion`, `motion/react` and `framer-motion` imports; TopologyView alone does not imply the optional `diagram-kit/animation/` package. Do not remove a real runtime dependency or add Motion just to satisfy a check. The current error in `check-motion-version.mjs` for a proven non-user is an **OPEN** checker defect: record it with the main baseline, not as full green, and fix the checker separately (standard §4.6 and §11.18).
- **First screen (owner, 2026-12-09):** the Console opens with the whole chat prompt box and Send visible without scrolling, bigger full-width actor boxes, the shortest diagram section that clips nothing, and the one-line explanation directly under the title. Test it with real browser geometry (prompt and Send inside the viewport on load and after Reset) at 1600×1000, about 800 high, and 375×812, light and dark. Never hand-edit the vendored kit to get there: a size change goes into `shared/agent-run` through its own PR. Rules: `docs/specs/2026-12-08-console-then-details.md`, "Diagram size and layout".
- **Selected Preset Prompts (owner, 2026-12-10):** after re-vendoring the `agent-run` kit (without changing the global palette version), check a draft-selected prompt and a used prompt in light and dark at desktop and 375px. The light-blue/lavender fill, blue full border and 4px left indicator, bold text and **↻ Run again** cue are selection; they neither deny nor submit twice. The `aria-pressed`, 600ms/typewriter, busy lock and deliberate-Send contracts still hold. Never add a lab-local Prompt colour override. Contract and AA checks: `docs/specs/2026-12-10-selected-preset-highlight.md`, `test/palette-contrast.test.mjs`, `ConsoleViews.test.jsx`.
- **Console diagram (owner, 2026-12-10: "this is the new standard for all console Diagrams"):** white actor boxes with lane-coloured borders, a short what-happens label on every line (about 28 characters, at least 12 px clear of boxes and other labels; supply a short `caption` on the lab's hops where needed), and the **Show steps and API calls** toggle, off by default. It comes from the vendored kit: re-vendor `shared/agent-run`, never hand-build or restyle it in the lab. If the kit change is not on `main` yet, write `PARKED: waits for the Console diagram kit` and carry on. Contract and checks: `docs/specs/2026-12-10-console-diagram-standard.md`; look: `docs/console-diagram-standard/mock.html`.
- **The Flow view stays off** unless the owner named this lab and said to turn it on (so far: `hitl-mfa-lab-LAB`). The lab keeps Sequence as its default.
- Lab-specific items in `BUILD-MAP.md` (for example hitl's stranded-receipt server bug) are wave 3 work and need the owner's go. Do not fix them unless you were told to.
- **Check:** the guide's section 12 browser walk and section 14 definition of done, pasted in the PR, plus a test for each rule in the list above.

### Step 6. Story mode (when the lab has it)
- Vendor the current `shared/story` (every file that differs, including `proof.js`) through step 2.
- The Story wiring opens the tab its targets live on (never rely on the default tab), waits until the page has drawn a run's result before it moves on, announces one run per viewer action, and has a prompt step for every page action the video's take performs between two bubbles.
- The live Story effects the owner decided on (spotlight, proof counter, chapter rail on in Story mode) are specified in `docs/specs/2026-11-30-live-story-effects.md`. Until the shared overlay draws them, record `PARKED: waits for the live Story effects`.
- **Check:** walk Story with "Play for me" from the default tab to the final verdict, in light and dark (`shared/story/tools/walk.py` and `play.py`), and read the screenshots.

### Step 7. Ping product names
- Actor and component labels use the official Ping name, never a generic role word. The glossary is section 9 of the standard.
- **Apply names only where the lab owns the text:** its diagram JSON, `captions.md`, story text, README and UI strings.
- **Labels that come from the vendored `shared/evidence/lanes.js`** ("Mock IdP", "Gateway", "Authorize", "Privilege gateway" and the rest) **wait for the owner's decision on §9.4 question 2** (a per-lab label override is not built). Do not edit the vendored file and do not invent an override. List each as `PARKED: owner decision 9.4-2`.
- A glossary row marked **owner must confirm** is not applied; list it.
- **No release label names a feature** (standard §9.5): no "H2 2026" or "release tab" anywhere a visitor can see. Use the real names in its table; a citation keeps its deck, slide and release date. Ids such as `#h2` stay.
- **Postman and MCP visitors count too.** Rename those visitor-facing names as well as JSX, then regenerate and run the Postman collection check (standard §9.5). For cimd, set the spec's source folder name to `MCP gateway simulation`, keep its `mockOnly: true` (the generator adds the suffix) and use `MCP gateway simulation (MOCK ONLY)` for the companion MCP tool title.
- **Check:** a test, or a recorded grep over the lab-owned rendered text, that the retired words ("broker", and a lone "Gateway" where the lab shows the AI Gateway) are gone from the default run.

### Step 8. Airline default (business-story labs only)
- Follow the airline spec: `DEFAULT_VERTICAL` and the web default are `airlines`, a fresh run shows AirGuard Airlines, the three older packs still work, the retired brands are gone from the default text, generated files are regenerated.
- A lab already done says so in its conversion record. Re-check it; do not redo it.

### Step 9. Video recorder and e2e (when the lab has them)
- Update `video/take.py` and the e2e for every id, tab, default view and header control that moved (steps 3, 5, 6). A take opens the exact route it films and pre-dismisses the mode modal.
- **Point the take at your own server.** Set the take's base-URL variable (hitl: `APP_URL`) to the isolated Mock server you started, and confirm `GET /api/info` there says `source: mock`. Never run a take, rehearsal or sample against `127.0.0.1:7680`, the lab-proxy, or any lab you did not start. Never set `REHEARSE_REAL`. If the take has no base-URL override, say so and park this step.
- **Check:** a rehearsal (`REHEARSE=1 SAMPLE=1 REHEARSE_SHOTS=<dir>`, per `shared/story/VIDEO-ROLLOUT.md` step 6), result `ok: true` and `mask_leaks: 0` (a result that has no `mask_leaks` field: say so), and read the stills. If a take cannot run in Mock, say why.
- Do not record, publish or release a video. That is a separate step the owner approves.

### Step 10. Docs and registry
- README, CLAUDE.md, `content-pack.json` (rebuilt, not hand-edited) and the shelf entry say the same thing the page does.
- Inventory the shelf entry and existing tags as part of the release plan. Once the new UI is implemented, verified, independently accepted and authorized for release, follow criterion 32 of `docs/specs/2026-11-29-final-ui-standard.md`: retain all applicable existing tags and add the shelf tag id `new-ui`, displayed **New UI**. A documented, partial, blocked or unreviewed candidate does not get it.
- The lab's `docs/shelf-entry.json` and the Demo Shelf's `data/demos.json` registration are separate changes. Prepare the former in the lab; update the latter and the shelf taxonomy in an isolated Demo Shelf worktree only with the owner's separate release authorization. Run the shelf registry/tag tests and inspect the resulting entry; do not change the shared proxy, container or running registry data without authorization.
- Add or update the conversion record (section 8).

### Step 11. Verify
Paste in the PR body:
1. the lab's tests (command and counts); `check-css.sh`, `check-pins.sh`, `check-ui-patterns` and `check-shelf-link.mjs --app <lab>` from the meta checkout; `check-ui-standard.sh` with the variable from step 0; the `cmp` loop from step 2 (all equal);
2. the browser walk. Run `node scripts/ui-walk.mjs <url> --width 1600x950|375x812 --theme light|dark --json <scratch>/walk.json` from a scratch folder where you ran `npm i playwright axe-core` (never add them to a repo), and the Story walk (`shared/story/tools/walk.py`). Cover light and dark, 1600 and 375, the empty state and a long name. **Read the screenshots yourself.** If you cannot view images, write "visual check NOT DONE" in the PR and the report: the DOM checks do not replace it. Give the owner URLs in the lab-proxy form (`https://local.ping-devops.com:8443/<lab>/`), never `127.0.0.1`;
3. the rehearsal for a lab with a take (step 9);
4. the expected red (V1 and similar) next to the lab's `main` baseline, if the lab's CI downloads the canonical sheet.

### Step 12. PR and report
- One PR per lab, titled `final-ui: convert <lab>`. The body is the definition of done in section 8 with evidence beside each line. If anything is parked, the **first line says "NOT COMPLETE: parked items below"**, and the owner decides whether to merge it as it is.
- Save the diff for the independent review (section 3) and mark the review `PENDING`.
- Report to the owner: the PR number, what is done, what is parked and why, every `BLOCKED` question, and the diff path.
- **After the owner merges:** the meta-repo pin PR (bump the lab's submodule pointer) is a separate small PR, also opened on the owner's go. The owner rebuilds the running container through the Demo Shelf tile.
- Remove your own scratch worktrees once the PR is pushed, and stop only servers you started.

## 5. When a component is missing: build it (single mode with builds, or when the owner says so)

The conversion needs components that are not all on `main` yet (the W3 component CSS, the Flow view, the beat slot, the live Story effects, the diagram control bar). When the owner has asked you to build, do this, in this order:

1. **Check it really is missing.** Look in `shared/` on `origin/main`; look in `BUILD-MAP.md` for its row (decision REUSE, EXTEND, PROMOTE or BUILD, the source to start from, the work package and the binding owner decisions); run `gh pr list --repo curtismu7/AI-DEMO-Standalone --state open` so you do not build something another agent is already building. If someone is, write `PARKED: waits for PR #<n>`.
2. **Build it in `shared/` of the meta repo, never inside the lab.** One worktree, one branch and one PR per component group, titled `final-ui wave N: <component>`. Follow the contract in the standard (§3 and §4) and the work package in `BUILD-MAP.md`:
   - tests first (each fails before the code exists);
   - tokens only, keyed on a data attribute when the class name is common (`.verdict[data-verdict]`, not `.verdict`: 45 to 76 labs already define their own `.verdict`, `.chip` and `.step-num`);
   - its README, its pin file (regenerated with the package's own command), and the `agent-ui-mocks/web` harness synced by copy;
   - a browser check against the matching mock page in `docs/final-ui-standard/`.
3. **Independent review (pending, section 3), then stop.** The component PR waits for the owner's "merge N". Say which labs are waiting for it.
4. **Meanwhile, do every other step of the conversion** and record the one that needs the component as `PARKED: waits for PR #N`. Never copy the component into the lab to avoid waiting, and never edit a vendored copy.
5. **After the component merges,** copy it into the lab (step 2, every file that differs) and finish the parked step.

When the owner says "build the missing components first", build them in the order the standard's rollout table gives (W3 component CSS, then the wave 2 packages in `BUILD-MAP.md` phases 1 to 5, then the wave 4 leftovers), each its own PR. `shared/story/` belongs to another session that asked for a heads-up: before you edit it, tell the owner.

## 6. Sweep mode

**Input:** the owner's list, or "all". Skip, and say you skipped, labs that are not checked out and labs the owner marked held.

**Before the first lab:** list the open meta PRs that touch `shared/` (`gh pr list --repo curtismu7/AI-DEMO-Standalone --state open`). The W3 component CSS is the last planned change to `standalone-ui.css` before the fleet re-vendor pass (standard §6 status), and the standard's rule 6b.1 says one pass on the final `main`. **If that PR is not merged and a conversion step would re-vendor `standalone-ui.css`, stop the sweep and report "the fleet pass waits for the W3 component CSS".** Continue only if the owner says to convert now. A sweep never builds components: a step that needs an unmerged one is `PARKED: waits for PR #N`.

**Order (unless the owner says "in this order"; otherwise sort the owner's list by this key):**
1. `hitl-mfa-lab-LAB` and `customer-agent-LAB`, the two pilots. (The pilots also need wave 2; where it is not merged, their agent-run steps park.)
2. Labs with an agent run **and** Story mode.
3. Labs with a business story and no agent run.
4. Everything else.

Within a group, alphabetical by lab name. Decide the group from the files (step 1), not from the lab's name.

**State of a lab, decided before you start it** (use exactly these words in the report):

| State | Meaning | You do |
|---|---|---|
| `current` | A conversion record exists, nothing BEHIND or MISSING, no Parked lines | Skip. |
| `refresh` | A record exists; some files are BEHIND or MISSING | Copy them (step 2), then read `git diff <the record's meta commit>..origin/main -- docs/specs/2026-11-29-final-ui-standard.md docs/final-ui-standard/` and check any new rule. |
| `partial` | A record exists with Parked lines | Finish the parked steps whose component PRs have merged. |
| `full` | No record | The whole conversion. |
| `in-flight` | An open PR on the same files, or a `palette-rollout-*` / `palette-pins-*` branch | Do not touch. Report it. |
| `blocked` | Red `main` for a reason not listed in `NEW-UI-1-ONE-APP.md` section 6, DIVERGED file, held lab, owner-must-confirm | Do not touch. Report the question. |
| `skipped` | Not checked out, or not named by the owner | Report it. |

**One lab at a time.** Finish a lab (PR open, diff saved, report row written) before you start the next. A lab does not wait for the owner to merge the previous one, unless it needs a shared component that has not merged: then park the steps that need it, finish the rest, and continue.

**A blocked lab does not stop the sweep.** `in-flight` and `blocked` labs get a row and you move on. Known case: `ai-guard-demo-LAB` hand-vendored its stylesheet (it also differs in `top-menu.css` and `ReleaseNotes.jsx`): it is `blocked` for the owner and is never touched.

**Stop the whole sweep and write the report** only when: two labs in a row fail the same check (that points at a shared defect, not a lab one); the meta repo's `main` moves or goes red under you; or `git` or `gh` authentication fails.

**The sweep report** is one markdown file outside the repo: `~/Development/sweep-reports/final-ui-sweep-<yyyy-mm-dd>.md`. At the start, if today's file exists, read it and continue after the last finished row. Rewrite it after every lab:

| Lab | State | Steps done | Parked (waits for) | PR | Blocked (the question) | Evidence |
|---|---|---|---|---|---|---|

The report is also the answer to "where are we". Resume from it and from `git`, never from memory.

## 7. Stop and ask the owner (never guess)

Each of these becomes a `BLOCKED:` row (section 3), not a guess:

- A glossary row marked "owner must confirm", or a name you are not sure of.
- A DIVERGED vendored file that is a real edit, or a hand-vendored stylesheet.
- A lab with a released video, a tenant object, a protocol scope, or a "held" mark.
- Anything that would change Real mode, a credential, a tenant object, or a Privilege object name (`privilege/NAMING-CONVENTION.md`).
- A new dependency (say why it is needed, that it is maintained, its licence and advisories).
- Two documents that disagree, after applying the rule in section 2 item 8.
- An open PR from someone else on the same files.
- A test you would have to delete or weaken to make the change pass.
- A server bug or lab-specific item in `BUILD-MAP.md` that you were not told to fix.

## 8. Definition of done, and the conversion record

Copy this into the PR body with evidence beside each line. Also commit it as `docs/FINAL-UI-CONVERSION.md` in the lab, so a later sweep can see what was converted and when.

```
# Final UI conversion: <lab>
Date: <yyyy-mm-dd>   Standard: docs/specs/2026-11-29-final-ui-standard.md @ <meta commit>   PR: <url>
Classification: agent run <chat|runner (no agent only)|none> · business story <yes|no> · Story <yes|no> · take <yes|no>
State at the end: <complete | NOT COMPLETE: parked items below>

- [ ] 2 Palette and shared packages: cmp loop all equal, pins regenerated, pin tests pass, no DIVERGED   evidence:
- [ ] 3 Header: shared top-menu, one View menu, test ids moved, Shelf link (check-shelf-link OK)   evidence:
- [ ] 4 Mode modal with honest lines                                              evidence:
- [ ] 5 Agent run per the guide and the standard's rules                          evidence:   (or N/A: reason)
- [ ] 6 Story: current overlay, wiring, effects                                   evidence:   (or N/A: reason)
- [ ] 7 Ping names applied where the lab owns the text; parked rows listed        evidence:
- [ ] 8 Airline default (AirGuard Airlines)                                       evidence:   (or N/A: reason)
- [ ] 9 Take and e2e updated, rehearsal ok on my own Mock server                  evidence:   (or N/A: reason)
- [ ] 10 README, CLAUDE.md, content-pack, shelf entry match                       evidence:
- [ ] Shelf entry/tag inventory complete; New UI prepared only if eligible, published only with owner release approval   evidence:
- [ ] 11 Tests, css, pins, ui-patterns and ui-standard results pasted
- [ ] Browser: 1600 and 375, light and dark, empty and long name, screenshots read (or "visual check NOT DONE")
- [ ] Independent review: PENDING (diff saved at <path>)

Parked (step, what it waits for, PR number):
Blocked (the question for the owner):
Expected red (and the lab's main baseline):
```

## 9. Kickoff prompts (the owner pastes one)

**One lab:**
```
You are converting <lab> to the final UI standard in the Ping demo family.
Read docs/CONVERT-A-LAB-TO-FINAL-UI.md in curtismu7/AI-DEMO-Standalone first (from branch docs/convert-a-lab until it is on main), then everything it lists in section 2.
Mode: single. Convert only <lab>. <Add: "Build what is missing" only if the owner wants components built; section 5.>
You cannot ask questions: where the runbook says stop and ask, write BLOCKED with the question and change nothing in that lab.
Tests first, curtismu7 only, no AI attribution, never force-push, never edit a vendored copy, Mock only, never merge.
Open the PR, save the diff for the owner's reviewer, then report: PR number, what is done, what is parked, every BLOCKED question.
```

**A sweep:**
```
You are sweeping the Ping demo labs to the final UI standard, one lab at a time.
Read docs/CONVERT-A-LAB-TO-FINAL-UI.md in curtismu7/AI-DEMO-Standalone first (from branch docs/convert-a-lab until it is on main), then everything it lists in section 2.
Mode: sweep, list: <all | the labs>. Follow section 6: the W3 gate before the first lab, the order, the states, one at a time, the stops, and the sweep report file.
A sweep never builds components. A blocked lab gets a row and you go on. Never merge.
```

## 10. If something here is out of date

This runbook points at documents instead of copying them, so most changes land in those documents. If a command or a path here no longer works, fix it in the same PR as the conversion that found it, and say so in the report. The standard wins over this runbook; the rulebook wins over both, except as section 2 item 8 says.

## 11. Traps (all happened)

- **`fleet-drift.mjs` reads each lab's `origin/main`, not your worktree,** and from a meta worktree its submodules are empty: pass `--root <the shared standalone folder>`. Use it for the starting state; prove your own branch with the `cmp` loop.
- **`revendor-all.mjs` moves only files changed since `--since`** (default `origin/main`, so it does nothing without one). A file last changed earlier never moves.
- **A vendored package can gain a file.** `shared/story` now has `proof.js`; a pin list from before that is wrong.
- **`check-pins.sh` proves only that a pin matches some historical shared pin,** not that the lab is current. hitl printed OK for every package while five were behind.
- **Lab CI downloads the canonical sheet from the meta repo's `main`.** When the sheet changes, a lab's CI goes red until it re-vendors. Merging a lab on a stale sheet makes its main red.
- **Class-name collisions:** labs define `.verdict`, `.chip`, `.step-num`, `.card-grid` and `.notice` themselves. A new unscoped shared rule leaks into them (hitl drew a box around a Story slide's verdict).
- **Modal lines overclaim.** "Nothing leaves" and "Real is blocked" were wrong in 35 labs: `netguard` refuses only non-loopback hosts, routes often ignore the mode, a global mode flip is unsafe under concurrency, and buttons may send fixed sample text. Pin a Mock line with a server test that uses the real `netguard`.
- **Do not let the page lie about Real.** hitl's Agent run tab ran the mock engine and labelled it "REAL gateway". A 4xx became ALLOWED.
- **A default-tab change breaks Story and the take.** Agent run became hitl's default tab and Story stalled on an empty page.
- **A take points at the owner's running lab by default** (hitl: `127.0.0.1:7680`), and a rehearsal posts a mode change there. Always override the base URL.
- **A single-file bind mount goes stale** when `git pull` replaces the file (the running hitl container could not read `captions.md`). The owner rebuilds from the lab's own repo at merged `main`.
- **Worktree remotes may map only `main`.** Fetch a branch explicitly: `+refs/heads/<b>:refs/remotes/origin/<b>`.
- **zsh does not word-split variables,** and `git show "$c:path"` breaks in zsh; write `"${c}:path"` and use arrays. `sed -i` and `\b` differ on macOS; use Python or perl.
- **Another agent may move `main` or push to your branch.** `git fetch` and re-read the PR head right before every push.
- **A passing grep is not a passing page.** Read the screenshots.
- **The Shelf link disappears without a red check** (privilege-semantic-cache-LAB #13, 2026-12-03): TopMenu shows it only when the lab passes `shelf`, `shelfUrl` or a `<ShelfLink/>` child, and nothing failed when it went. A grep for `ShelfLink` matches the vendored TopMenu's own comment, so use `check-shelf-link.mjs`, which skips comments and vendored copies.
- **From the first conversion (a2a-lab-LAB #41, 2026-11-30):**
  - A lab class named like a shared one is restyled by it: `.seg` used for a row of buttons became a grey box. Rename the lab's class.
  - The lab's `app.css` loads after the shared sheet, so a lab `.shell-nav { display: flex }` beats the shared rule that hides the tabs on a phone. Put the lab's layout under `@container shell`.
  - TopMenu draws its `children` in the bar **and** in the phone sheet. Keep the tabs at the left of the bar yourself, pass a second copy as `children`, and hide that copy in `.top-menu__row`. Other controls (VerifyMark, ReturnLink) go in `extra`. The header hides the vertical select below 600px, so the sheet copy carries the verticals too.
  - Set `html { font-size: var(--fs, 16px); }` and put the lab's type on the rem scale, or Text size does nothing. Remove any script that writes `data-theme` when the OS theme changes: it overrides the visitor's choice.
  - Walk 900 and 1280 as well as 1600 and 375: the blank buttons and the second header row showed only there.
  - `git grep -E` with `\b` misses matches on this Mac; leave it out.
