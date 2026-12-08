> **Current standard (owner, 2026-12-08):** every lab opens on the **Console**; **Show details** opens **Agent + Evidence** (`docs/specs/2026-12-08-console-then-details.md`). Where this page says otherwise about layout, the standard wins.

# Handoff: convert privilege-a2a-anthropic-demo-LAB to the final UI standard, in its own UI (2026-12-07)

Written for: the building agent (Kimi Pro, GLM or a Claude agent). You work alone and cannot ask questions. Where this page says "stop", write the question down as `BLOCKED: <question>`, change nothing more in that lab, and continue with the next step that does not depend on it.

**Owner:** curtismu7. Owner's words, 2026-12-07: "convert the a2a lab to the final UI standard". The owner chose the following:

1. **Kimi builds it from this page.** A Claude session reviews the PR.
2. **The standard is met in the lab's own UI.** The page stays server-rendered TypeScript, and the React island it already has grows. It is not ported to React.
3. **Evidence:** the lab keeps its own trace, reel, token view and wiring diagram, restyled to the standard. Criterion 26 is a written exception for this lab.
4. **Consumer-first** (rulebook rule 32, criterion 29) is **deferred** for this lab. The lab keeps opening on today's chat and trace page.
5. **Header:** the shared `ShellBar` draws the one-row bar from the island. The three tabs become its `nav`.
6. **Order:** lab PR #97 lands first (merged 2026-12-07, `5cb97db8`). The PingAir brand PR #94 was **closed** by the owner (2026-12-07), so its brand swap is done in this PR instead (step 8).

**Tier 2.** Colleagues present this lab and its Real path uses the owner's live tenant. That means:
- tests first;
- the lab's full test run and the checks in section 4 pasted in the PR;
- an independent review of the diff;
- merge only when the owner says "merge N".

**The contract:**
- `docs/specs/2026-11-29-final-ui-standard.md` on AI-DEMO-Standalone `main`, as amended by the owner decisions above;
- the runbook `docs/CONVERT-A-LAB-TO-FINAL-UI.md` (single mode). Read the runbook's steps through this page, because this page says what changes for a lab with its own UI.

Where this page and the standard disagree, the owner decisions above win. For anything else, write BLOCKED.

## The prompt the owner pastes

Put this line first: `Before you start, read /Users/cmuir/Development/AI-DEMO-Standalone/docs/HANDOFF-TEMPLATE.md (on main) and follow its section 1 (rules that never bend), 1a (opencode notes) and 3 (Privilege doors and the gateway policy check) as standing rules, on top of the handoff you are given; where they conflict, the handoff wins, and you write the conflict in your report.`

```
Convert privilege-a2a-anthropic-demo-LAB to the final UI standard in its own UI. Read /Users/cmuir/Development/AI-DEMO-Standalone/docs/HANDOFF-2026-12-07-a2a-final-ui.md (on AI-DEMO-Standalone main) and follow it step by step. Build in the worktree it names, open one draft PR on curtismu7/privilege-a2a-anthropic-demo-LAB, mark it ready when section 0 is met, and report as section 6 says.
You cannot ask questions: write BLOCKED with the question and continue with the next step that does not depend on it.
GitHub account curtismu7 only, no AI attribution, explicit staging, never force-push, never edit a vendored copy, your own runs Mock or stubbed unless this page says otherwise, never merge. Real mode is mandatory: wire and stub-test the lab's Real path (section 3). Tests first.
```

Start it in a **fresh** opencode session, never in another agent's running Kimi session.

## 0. What "done" means

1. **One PR** on `curtismu7/privilege-a2a-anthropic-demo-LAB`:
   - branch `final-ui/convert-own-ui`, titled `final-ui: convert privilege-a2a-anthropic-demo-LAB (own UI)`;
   - opened as a draft and marked ready (`gh pr ready`) only when items 2 to 9 hold.
2. **Every item in section 2 is done, or recorded** as `N/A: <reason>` or `PARKED: <what it waits for>` in `docs/FINAL-UI-CONVERSION.md`, the runbook's section 8 record. That record is committed in the lab and copied into the PR body with evidence beside each line.
3. **The served page is what the checks check** (section 2, step 2). A lab test fails if the stylesheet the page serves is not byte-for-byte the vendored `standalone-ui.css`.
4. **Tests:**
   - `npm test` passes, and the PR pastes its counts (node and vitest).
   - Every fix has a test that fails without it. Show the failing run in the PR body or commit the test first.
   - No existing test is deleted or weakened to pass. If one must change because an id or class moved, say which and why in the PR.
5. **Section 4 checks:** pasted, each no worse than the `main` baseline you record in step 0, except where this page says the result must improve.
6. **Browser proof per section 5:** screenshots read by you, Story walked, and the take rehearsed against your own Mock server.
7. **Real is wired and stub-tested**, with a Real check section in the PR (section 3).
8. **Independent review:** the opencode `reviewer` subagent, given the saved diff and this page. Its verdict goes in the PR. A Claude session also reviews; until it says clean, list the open findings and do not call the PR reviewed.
9. **Status:** this lab's row is updated in `~/Development/UI-STANDARD-STATUS.md` (lines ~199 and ~311 both hold it). **Not merged.**

## 1. Rules that never bend

Repeat these to any subagent you start.

1. **One worktree per lab, never the shared checkout.**
   - The lab checkout is `/Users/cmuir/Development/AI-DEMO-Standalone/standalone/privilege-a2a-anthropic-demo-LAB`. In it you only run `git fetch origin` and `git worktree add /Users/cmuir/Development/privilege-a2a-anthropic-demo-LAB-wt/final-ui -b final-ui/convert-own-ui origin/main`.
   - All work happens in `/Users/cmuir/Development/privilege-a2a-anthropic-demo-LAB-wt/final-ui`.
   - Never edit `~/Development/AI-DEMO-Standalone` or its `standalone/<lab>` folders. That includes the untracked file `0` in the lab checkout: it is not yours, so leave it.
2. **GitHub account `curtismu7` only.** Run `gh auth status | grep Active` before any push. If it is not `curtismu7`, run `gh auth switch --user curtismu7`. Take the repo name from `git remote get-url origin`, not from the folder.
3. **Commit identity:** `git -c user.name=curtismu7 -c user.email=49688644+curtismu7@users.noreply.github.com commit -m "..."`.
4. **Stage files by name.** Never `git add -A` or `git add .`.
5. **Never** force-push, `git stash`, `pkill -f`, `killall`, or kill a process by port.
   - Stop only a process you started, by the PID you wrote down.
   - `git fetch` and re-read the PR head right before every push.
6. **No AI attribution anywhere:** no `Co-Authored-By` trailer and no "Generated with ..." line, in commits, PR bodies, comments or files. Run the lab's `scripts/check-no-ai-attribution.sh` before you push.
7. **Your own runs are Mock or stubbed, isolated.**
   - Every test run, server and browser run uses `T=$(mktemp -d); HOME=$T STANDALONE_ENV=$T/none.env <command>`, with no `.env`.
   - Read `GET /api/info` first from a server you started. It must say `source: mock`.
   - Never run the lab live in Real and never call a tenant, gateway or model.
   - Real tests with every upstream stubbed are required (section 3).
   - The owner's running lab (`127.0.0.1:6881`, and `https://local.ping-devops.com:8443/privilege-a2a/`) is theirs. **Its Real mode is live on the owner's tenant and its injection toggle writes a tenant key.** Never point a browser, a take, a rehearsal or a test at it.
8. **Heavy work goes to the MacBook Air:** `air-test <worktree> -- <command>`. It syncs only tracked files, so `git add` new files first. On exit 3, run locally one heavy command at a time and say so in the PR.
9. **Never rebuild, restart or stop a container you did not start.** Docker is OrbStack only. Rebuilding the lab after merge is the owner's step, through the Demo Shelf.
10. **Never merge, in any way:**
    - not with `gh pr merge`, the API, auto-merge or a script;
    - never open or merge a pin (submodule-bump) PR in AI-DEMO-Standalone. Only the owner says "merge N"; the reviewer pins.
    - Open the PR as a draft while you work, and run `gh pr ready <N>` when it is finished.
    - Never touch a worktree, branch or uncommitted file you did not create.
11. **Screenshots, logs, diffs and drafts go in `$TMPDIR`**, never in the repo.
12. **Status file:** update this lab's row in `~/Development/UI-STANDARD-STATUS.md` whenever its status changes (claimed, PR open, blocked). It is a loose file: edit it directly and never delete another agent's row or note.
13. **Credentials:** if you create or find one, never print it. Queue it with `BW_QUEUE_AGENT="<your name>" ~/.local/bin/bw-queue add --item "<System> - <purpose> (<user>)" --username <U> --uri <URL> --note "<where it lives>" --source env-file|k8s-secret|k8s-configmap --check`, and name the item in your report. This work should create none.
14. **Privilege names (rulebook rule 28):** this conversion renames and creates no Privilege object. Any change that touches a door, key or policy name is `BLOCKED: owner`.
15. **Never edit a vendored copy.**
    - Copy from AI-DEMO-Standalone `shared/` at `main` (at or after `7f556687`) and re-pin with the package's own command.
    - A needed change goes into `shared/` through its own PR, and the lab step is `PARKED` until it merges.
    - **Never put lab code in a kit-named folder** (`top-menu/`, `story/`, `mode-modal/`, `run-observability/`, `agent-run/`, `vendor/<kit>/`). Since meta #1123 (`7f556687`), any CSS there is judged as lab CSS unless its bytes equal a shared version. Lab JSX there escapes the checks today, so do not rely on that gap.
16. **Read before you build:** `~/Development/STANDALONE-RULES.md`, the lab's `CLAUDE.md`, this page, and the documents it names. Use the skills that apply: read `~/.claude/skills/standalone-demo/SKILL.md`, `~/.claude/skills/story-mode/SKILL.md`, `~/.claude/skills/webapp-testing/SKILL.md` and `~/.claude/skills/verification-before-completion/SKILL.md`.
17. **Consumer agent by default (rule 32): deferred for this lab** (owner, 2026-12-07). Do not add `ConsumerViews`, a corner panel or a full-page view. Record step "29 / rule 32" in the conversion record as `N/A: deferred, own-UI lab, owner 2026-12-07`.

### 1a. If you run in opencode (Kimi)

opencode does not load `~/.claude/CLAUDE.md` or Claude Code skills, and Claude sessions cannot see you. So:

1. **Skills:** read the skill files directly and follow them (rule 16).
2. **Rules:** section 1 is the whole rule set for you. Repeat it to any subagent you start.
3. **Worktrees** go at the path rule 1 names, never under `$TMPDIR/opencode/`.
4. **Independent review:**
   - Start the opencode `reviewer` subagent (`~/.config/opencode/agents/reviewer.md`, read-only) with the full path of the saved diff and this page, never your summary.
   - Put its verdict in the PR.
   - A Claude session also reviews every Kimi PR.
5. **Kimi never merges, even when asked in this session.**
   - If the owner types "merge N" (or "do it" after you name a merge), reply: "Merges go through Claude: ask the Claude session to merge #N."
   - Never propose a merge as a next step.
   - Never call a PR "reviewed" unless the Claude review on it is clean.
   - opencode now denies merge commands for every Kimi session. Do not try to work around that.

## 2. The work

**What the lab is today.** Read it yourself; this is a map, not a substitute.
- **The page.** It is a server-rendered string, `renderPage()` in `src/main-agent/ui.ts`, served by `GET /` (`src/main-agent/index.ts`). It inlines CSS and scripts from:
  - `wiringDiagram.ts`
  - `awsTab.ts`
  - `bedrockTab.ts`
  - `reelUi.ts`
  - `injectionUi.ts`
  - `jsonPaneCss.ts`
- **A React + Vite island in `web/`** (`web/src/main.jsx`):
  - It mounts `Shell.jsx` into `#top-menu-root`, inside a server `<header class="shell-bar">`. Shell holds the vendored `TopMenu` and the `StoryToggle`, and lazy-loads Story.
  - It mounts `RunObs` into `#run-obs-root`.
  - It builds to fixed names (`dist/web/assets/topmenu.{js,css}`).
- **How the island and the page talk:** through window events only. The island handles `paad:mode` and `paad:reset`. The page fires `paad:run-start`, `paad:run-end` and `paad:run-done`, which Story waits on. **Keep all five.**
- **Measured on `main` 8a4d30a5:**
  - `check-agent-standard` gives 27 FAIL; 24, 25, 26, 28 and 29 are N/A.
  - `check-ui-patterns` prints "SKIP … no pages found": it cannot see a TypeScript-string page.
  - `fleet-drift` shows:
    - story: 8 behind and 8 missing;
    - top-menu: 3 behind, with `pageScroll.js` and `ShellBar.jsx` missing;
    - json: `JsonPane.css` behind and `Json.jsx` missing;
    - `standalone-ui.css`: 13 versions behind.
  - No mode-modal is vendored.
- **The served stylesheet is a hand-pasted older copy inlined in `ui.ts` (from about line 51).** It is not the vendored `standalone-ui.css` file that `scripts/check-ui-standard.sh` checks.
- **Lab literals at `ui.ts:326-349`:**
  - purple (`#8976ef`, `#9888ff`, `#c4b5fd`, `#ddd6fe`, `#3d3285`, `#6254ba`, `#33347c`);
  - side stripes of 3 to 5 px;
  - a body colour and background;
  - tracked uppercase labels;
  - sizes under 13 px.
- **More of the same:** in `injectionUi.ts` (its chat column sets dark token values locally at about line 16), `awsTab.ts` and `bedrockTab.ts`.

### Step 0. Gate, claim and baseline

- **Gate:** lab PR **#97** is merged and **#94** is closed (both 2026-12-07). Branch from `origin/main` at or after `5cb97db8`. Confirm with `gh pr view 97 --repo curtismu7/privilege-a2a-anthropic-demo-LAB --json state` (MERGED) and the same for 94 (CLOSED). If either shows otherwise, write `BLOCKED: lab #97 / #94 state changed` and stop.
- **Clash check:**
  - `gh pr list --repo curtismu7/privilege-a2a-anthropic-demo-LAB --state open`. Any other open PR on files you will edit means `BLOCKED: in flight, PR #<n>`.
  - `gh pr list --repo curtismu7/AI-DEMO-Standalone --state open`. Any open meta PR that changes `shared/standalone-ui.css`, `shared/top-menu`, `shared/mode-modal`, `shared/story` or `shared/json` means `BLOCKED: waits for meta PR #<n>`.
- **Claim:**
  - Write a line in `~/Development/STANDALONE-COORDINATION.md`: date, `[in flight]`, your session, the lab, the branch and this page.
  - Set the lab's row in `UI-STANDARD-STATUS.md` to in flight.
- **Baseline.** Save all of it to `$TMPDIR/a2a-final-ui/baseline/`. From the meta checkout, which is read-only for you:
  - `node scripts/fleet-drift.mjs --lab privilege-a2a-anthropic-demo-LAB --root standalone`
  - `node scripts/check-agent-standard.mjs --lab privilege-a2a-anthropic-demo-LAB`
  - `node scripts/check-ui-patterns.mjs --root standalone --app privilege-a2a-anthropic-demo-LAB --verbose`
  - `node scripts/check-shelf-link.mjs --root standalone --app privilege-a2a-anthropic-demo-LAB`
  - `node scripts/check-chat-agents.mjs --lab privilege-a2a-anthropic-demo-LAB`
  - `bash scripts/check-css.sh <worktree>`
  - `bash scripts/check-pins.sh <worktree>`
- **In the worktree:**
  - `npm ci && npm test`, recording both counts;
  - `STANDALONE_UI_CANONICAL=<file from git -C /Users/cmuir/Development/AI-DEMO-Standalone show origin/main:shared/standalone-ui.css> bash scripts/check-ui-standard.sh`.
- **"Before" screenshots** from your own Mock server (section 5) at 1600 and 375, light and dark.

### Step 1. Classify (record it)

- **Agent run:** chat, the lab's own (`/chat` SSE). It is already listed as own-endpoint in the meta repo's `scripts/chat-agent-allowlist.txt`; leave that file alone.
- **Business story:** yes. It still says AirGuard Airlines on `main`; step 8 moves it to PingAir Airlines.
- **Story:** yes (this lab is the Story reference lab).
- **Take:** yes (`video/take.py`).
- **Draws actors:** yes (its own trace, reel, token view and wiring diagram).
- **Evidence:** own, kept (owner).
- **Consumer-first:** deferred (owner).

### Step 2. Serve the current shared stylesheet, byte for byte, and prove it

1. Copy `shared/standalone-ui.css` from meta `main` over the lab's root `standalone-ui.css`, byte for byte. Re-pin with `bash scripts/check-ui-standard.sh --pin`.
2. **Stop hand-pasting it into `ui.ts`.** Serve the file itself. Either:
   - read it at render or start time with `readFileSync` and inline it, the way `jsonPaneCss.ts` and the return-link code already read their files; or
   - link it from a static route.

   Delete the hand-pasted block. Lab CSS stays lab CSS, in its own block after the shared one.
3. **Test first:** a node test that renders the page and asserts that the shared stylesheet it serves equals the bytes of `standalone-ui.css`. Run it on today's code first: it must fail there.
4. **Remove the lab palette (rule 30, T4).** The lab must not set:
   - `--bg`, `--surface*`, `--panel*`, `--card*`, `--th-bg-*`, `--control-bg` or `--muted`;
   - a literal colour or background on `html`, `body` or `#root`. `ui.ts:326` sets one on `body` today.

   Colours come from the shared tokens. The injection panel's local dark token block (`injectionUi.ts` about line 16) goes too: the chat column follows the page theme like the rest.
5. **No purple anywhere**, visited links included. Replace every purple literal with the shared token for the job:
   - neutral surfaces for user turns, cards and chips;
   - `--accent-line` for a selection underline;
   - tone tokens for status.
6. **Look rules:**
   - selection is neutral (`--surface-2` fill, bold, `--accent-line` underline);
   - red fills only the one primary button per view (Send) and a deny;
   - no side stripe wider than 1 px (S1): `.greeting`, the banner, `.trace` and `.trace.handoff`;
   - text never under 13 px (0.8125rem), in rem;
   - no all-caps or tracked labels. "ASK THE MAIN AGENT", "TRY ONE", "ALL PROMPTS", "REQUEST TRACE" and "INJECTION: THROUGH, THEN BLOCKED" become sentence case;
   - no italics;
   - a toned chip always carries a word (C2).

   The final standard wins over `shared/STANDALONE-UI-PATTERNS.md:63`'s "small uppercase kicker" (runbook section 2 item 8). Say so in the PR.
7. **Status is a word plus a shape.** Use the shared `.chip[data-tone=…]` and `.notice[data-tone]` markup in the server strings. The injection panel's "▲ Leaked", "■ Blocked by Privilege", "✓ ON" and "▲ OFF" already follow this; check that they use the shared classes.
8. **Tests that pin CSS text will move:**
   - `test/traceWho.test.ts`
   - `test/awsTab.test.ts` (:65, :69)
   - `test/wiringDiagram.test.ts`
   - `test/reel.test.ts`
   - `test/promptMenu.test.ts`

   Update each so it pins the **new** rule, at the same or a stricter limit. For example, "nothing under 12px" becomes "nothing under 13px". Never just delete it.

**Check:**
- `cmp` of the lab's `standalone-ui.css` against meta `shared/standalone-ui.css` reports equal;
- the served-bytes test passes;
- `check-ui-standard.sh` with the canonical variable passes;
- `git grep -nE '#(8976ef|9888ff|c4b5fd|ddd6fe|3d3285|6254ba|33347c)' -- src web/src` is empty;
- `check-css.sh` is no worse than the baseline.

### Step 3. Header: ShellBar in the island, tabs as nav (criteria 9, 27, 28)

1. **Re-vendor `shared/top-menu`** byte for byte (it gains `ShellBar.jsx` and `pageScroll.js`) and re-pin with its README's command. `test/topMenuPin.test.ts` fixes the file list, so update it to the new list in the same commit.
2. **Make ShellBar draw the whole bar.** Replace the server `<header class="shell-bar">…</header>` in `ui.ts` with an empty mount root, and have `Shell.jsx` render `ShellBar` there:
   - The brand is ShellBar's link. Keep the page's one `<h1>` (rule H1) as the page heading in the main column.
   - **Tabs as `nav`:** pass `nav={{items:[{id:'review',…},{id:'aws',…},{id:'bedrock',…}], current, onSelect}}`.
     - `onSelect` switches the server panels exactly as the old tab script did (`awsTab.ts` `TABS_SCRIPT`), via a window event such as `paad:tab` that the page script handles.
     - Keep the panel ids (`#panel-review`, `#panel-aws`, `#panel-bedrock`) and their `hidden` behaviour, so Story's `#panel-*:not([hidden])` still works.
     - ShellBar renders `data-testid="nav-<id>"`, while Story (`storyWiring.js` about :75) and `video/take.py` drive `#tab-<tab>`. Move both to the nav test ids in this PR, or keep an element with that id. Prove it with the Story walk and the take rehearsal, not by reading.
   - **Mode:** the neutral segmented Mock | Real control, which posts to `/api/mode` as today and announces `paad:mode`.
   - **Present, the View menu and Shelf:**
     - The **View menu** is the only theme and text-size control. Keep the storage keys `paad.theme` and `pa2a.font`: `test/awsTab.test.ts` (about :39-40) pins the pre-paint script that reads them.
     - **Shelf** stays (`shelfUrl` from `/api/shelf`; `check-shelf-link.mjs` must stay `OK`).
   - **Story:** pass `demoStory` to ShellBar. `StoryToggle` in the bar is banned (`check-agent-standard.mjs` BANNED_28).
   - **Setup link** ("How to set up Real"): move it into the locked Real tooltip and the mode pop-up (top-menu spec, line ~169), not the bar.
   - **Nothing else in the bar.** No lab CSS on `.shell-bar`, `.shell-brand`, `.top-menu`, `.tbtn`, `.pop`, `.sheet` or `.seg` (CSS_28): delete those rules from `web/src/shell.css`. `test/promptMenu.test.ts:38-44` requires some of them today, so rewrite it to pin the shared behaviour instead (one row, no wrap from 900 px).
3. **Old test ids are gone.** `mode-select`, `theme-select`, `font-select` and `font-stepper` are used in:
   - `web/src/Shell.test.jsx`
   - `test/modeToggle.test.ts`
   - `video/take.py` (:219, :332, :358)

   Move every use to `mode-seg`, `mode-mock`, `mode-real`, `view-menu`, `view-pop`, `<prefix>-theme-<value>` and `<prefix>-font-<size>`. There are no compatibility ids.

**Check:**
- `check-agent-standard.mjs --lab privilege-a2a-anthropic-demo-LAB` shows **27 and 28 PASS**;
- `check-shelf-link.mjs` is `OK`;
- the bar is one row, at most 64 px (59 px from 600 px up), at 1600, 1280 and 900;
- the phone sheet works at 375.

### Step 4. Mock or Real pop-up; the banner goes (rule 2)

1. **Vendor `shared/mode-modal`** (`ModeModal.jsx`, `mode-modal.css`, `mode-modal.sha256`) into `web/src/mode-modal/` byte for byte, and mount it from `Shell.jsx`:
   - `mode={null}` until `/api/info` answers;
   - `storageKey="a2a-anthropic-mode"`;
   - `suppress={storyOn}`.

   No plain-JS port is needed: the island exists. `shared/mode-modal/ROLLOUT.md`'s "server-rendered, needs a decision" does not apply to this lab. Say so in the PR.
2. **Delete the simulation banner** (`.status-strip .banner`, `ui.ts` about :357, and its rewrite at about :388-389).
3. **Move its facts into the pop-up's per-mode lines.**
   - **Mock:** the agents, the A2A handoff, the MCP hop and the AWS and Bedrock calls are simulated on this machine.
   - **Real:** the model calls, the A2A hops and the injection keys go through the owner's AI Gateway.

   The lines must be true. **Test the Mock line with the real `netguard`, not a stub:** a Mock run makes no outbound call. `test/mockModelFree.test.ts` exists; extend it if it does not cover the pop-up's claim.
4. **Keep the `#model` and `#worker` pills only if they state facts the header does not.** Otherwise remove the status strip.

**Check:**
- the pop-up opens on first load and closes with "Got it" and with Escape;
- choosing Real sends the request down the Real path, tested against a loopback stub;
- Story suppresses it;
- the take pre-dismisses it.

### Step 5. The lab's own evidence, chat and injection panel, restyled (criteria 11, 13 to 23, 25; 26 is an exception)

Do not move the evidence to `EvidenceColumn` and do not add the five shared views (owner). Record it as:
`26: exception, own evidence kept and restyled (owner 2026-12-07)`.

Meet the rest in the lab's own UI, each with a test:
1. **Chat (criterion 21).** These are already done (#89, #91); keep them:
   - greeting;
   - the type box with Send as the one red primary;
   - Try one chips (neutral, not purple pills);
   - an All prompts list that sends;
   - a question back for unmatched text.

   **Waiting state:** the dancing Ping mark while a turn waits.
   - Vendor `PingSpinner.jsx`, `ping-spinner.css` and `branding/ping-logo.png` per `shared/chat-agent/README.md` (rows for those files and its step 1), byte for byte with the pin, and copy the logo to `web/public/branding/ping-logo.png` too.
   - Mount the spinner from the island, or render the same markup from the page script.
   - If the vendored CSS cannot style the page's markup without lab CSS on the kit's classes, write `PARKED: spinner needs an own-UI hook in shared/chat-agent`.
   - Keep the "up to a minute" hint that the injection runs show.
2. **Plain-English step titles (22):** in the trace and the reel there is never `tools/call`, a function name, a path or `snake_case` in a title. The method stays on the call line.
3. **Every step shows its API call (19):** request line, status, "Answer to call N", or "No API call" with the reason. Secrets are placeholders.
4. **Gateway lane (23):** every tool call is drawn agent → gateway → tool. There is no agent → tool arrow.
5. **Honest verdicts (15):** a 4xx is never ALLOWED; an unknown error is DENY or HOLD; Mock hops stay MOCK in Real.
6. **No caps on evidence (11):** no `max-height` on trace, reel detail or JSON panes. Only the chat transcript scrolls. Review the 850 px media query (`ui.ts` about :338, `max-height:60vh` and `50vh`). Sideways scrollers get `tabindex=0 role=region aria-label`.
7. **Start over (25):** `paad:reset` clears the chat, the trace and the server conversation. Test the server side.
8. **The verdict line:** keep one always-mounted `role="status"` line that the page script updates, instead of live regions that mount late.
9. **Teaching off the demo view (criterion 26 bullet; tracker note):**
   - The wiring `<details>` ("Before the demo: how it is wired"), the "Proves:" and "How to" text on the All prompts cards, the help card's "Shows:", and the AWS tab's "How to read this" move off the demo view, into an "About this demo" view or dialog in the lab's own UI.
   - **Move it; do not delete it.**
   - The prompt cards keep their title and a one-line description.
10. **The injection panel (lab #96) must keep working exactly:**
    - Run: through, then blocked;
    - Run once on the guarded key;
    - the live toggle on `AIGuardConfig.Enabled` with its 120 s re-arm, start-up re-arm and shutdown re-arm;
    - the guarded-turn label from the toggle state;
    - the 409 during a run;
    - Story beats `inj_*`.

    Restyle it only. `test/injectionToggle.test.ts`, `test/injectionServer.test.ts`, `test/injection.test.ts`, `web/src/injectionUi.test.js` and `web/src/storyInjection.test.js` must pass unchanged, except for class or id moves you name in the PR.

### Step 6. Story

1. Re-vendor `shared/story` byte for byte, every file that differs or is missing:
   - `autoHost.js`
   - `autoScript.js`
   - `checkPin.mjs`
   - `fill.js`
   - `proof.js`
   - `StoryPanel.jsx`
   - `storyPhrases.js`
   - `useAutoStory.js`
   - and the behind files

   Re-pin per `shared/story/README.md`. `test/story.test.ts` runs the pin check.
2. Update `web/src/storyScript.js` and `storyWiring.js` selectors for everything steps 3 to 5 moved: tabs, header ids, prompt cards and the About view. Keep `video/captions.md` and the script in step (`test/story.test.ts` fails if they drift).
3. Live Story effects (spotlight, proof counter, chapter rail): do them if the shared overlay you vendored draws them. If not, record `PARKED: waits for the live Story effects`.

**Check:** walk Story with "Play for me" from the default tab to the final verdict, in light and dark, on your own Mock server (`shared/story/tools/walk.py`, `play.py`). Read the screenshots. The `inj_*` beats must run in Mock.

### Step 7. Ping product names

These apply where the lab owns the text (UI strings, `captions.md`, README, CLAUDE.md):
- "AI Gateway" for the Privilege gateway;
- never "Privilege gateway", "Agent Gateway" or "Procyon" in visitor text;
- no release labels such as "H2 2026".

The admin API header `x-procyon-session-id` is code, not visitor text. Leave it.

Labels from vendored files stay `PARKED: owner decision 9.4-2`.

### Step 8. Airline default: PingAir Airlines from the shared brand file

#94 was closed without merging. It was branched before #96 and conflicts with main. Do its work here, **in its own commit**:
- **Contract:** `docs/specs/2026-12-05-pingair-brand.md` (criteria 1 to 8). **Recipe:** section 1 of `docs/HANDOFF-2026-12-05-pingair-swap.md`. Both are on AI-DEMO-Standalone `main`.
- **Copy:** copy `shared/brand/airlineBrand.js`, `airlineBrand.test.mjs` and `brand.sha256` from meta `main` byte for byte into `src/vendor/brand/`, and diff them against `git show origin/main:shared/brand/<f>`.
- **Reference only:** `gh pr diff 94 --repo curtismu7/privilege-a2a-anthropic-demo-LAB` shows where the brand appears. Its file list was:
  - `prompts.ts`, `ui.ts`, `awsTab.ts`;
  - `src/aws-agent-mock/app.ts`, `src/mcp-server/data.ts`, `src/worker-agent/index.ts`;
  - `src/vendor/cast.*`;
  - `test/airlineDefault.test.ts`, `test/mockChat.test.ts`;
  - README, CLAUDE.md and the driver guide.

  **Do not cherry-pick it.** It predates #96, so re-apply against today's code, including the injection scenario's text and `captions.md`.
- **Keep:**
  - the protected MCP identifier `airguard-access-tools`;
  - wire and payload keys;
  - lowercase repo and path ids;
  - dated records.
- **Test first:** `test/airlineDefault.test.ts` must fail on today's `main` for the retired name in rendered output, and pass after.

Record criteria 1 to 8 with evidence in the conversion record, step 8.

### Step 9. Take and e2e

Update `video/take.py` (and `video/story_bridge.py` if a selector moved) for every id, tab and control that moved. The take:
- opens the exact route it films;
- pre-dismisses the mode pop-up;
- points at **your own** isolated Mock server through its base-URL setting. If it has none, add one (default unchanged), or park this step.

**Check:** `REHEARSE=1 SAMPLE=1 REHEARSE_SHOTS=$TMPDIR/a2a-final-ui/take` gives `ok: true` and `mask_leaks: 0`. Read the stills. Do not record, publish or release a video.

### Step 10. Docs, record, registry

- README, CLAUDE.md and `docs/DEMO-DRIVER-GUIDE.md` say what the page now does. The lab has no `content-pack.json`; do not add one in this PR. Cover the header, the pop-up and where the teaching text went.
- `docs/PRIVILEGE-SETUP.md`: regenerate the guide with `npm run build:guide`.
- Commit `docs/FINAL-UI-CONVERSION.md` (runbook section 8), with these lines:
  - `26: exception, own evidence kept and restyled (owner 2026-12-07)`
  - `29 / rule 32: N/A, deferred for this own-UI lab (owner 2026-12-07)`
  - `Header: ShellBar from the React island; tabs as nav (owner 2026-12-07)`
- With the record present, the lab's CI `check-ui-standard.sh` fails an older sheet. That is intended, and step 2 makes it pass.
- List the pages you believe are ready for `scripts/ui-pattern-converted.txt` in the PR. Do not edit that file. The checker cannot see this page, so say so.

## 3. Privilege doors and Real mode

This conversion **does not change what Real does** (standard: "Real-mode behaviour changes" are out of scope). It moves and restyles the UI around the Real path, so the Real path must still be wired in every view you touch, and stub-tested.

**What the lab uses in Real.** Take the list from `config.example` and the setup guide. Name each by its `AI-DEMO2/privilege/NAMING-CONVENTION.md` name, never with a value. It includes at least:
- `lab-a2a-main-key` and `lab-a2a-worker-key` (main and worker hops);
- `langchain-caller` (the chain to `hostile-a2a`);
- `lab-a2a-llm-unguarded-key` and `lab-a2a-llm-guarded-key` (the injection scenario);
- the AWS agent route and the Bedrock route the AWS and Bedrock tabs call.

You may not create, rename, toggle or call any of them.

**The injection toggle writes the owner's tenant key `lab-a2a-llm-guarded-key` in Real.** Your Real tests stub the admin API exactly as `test/injectionToggle.test.ts` does. A test that could reach a real console is a defect: every spawned server uses `test/fixtures/consoleEnv.ts` (`withoutConsoleEnv`).

**Real mode is mandatory (owner rule, 2026-12-07).**
- **Wire:** the same UI in both modes, with Real hops and redacted tokens in every view the change touches. The header's mode control and the pop-up must read REAL in Real.
- **Real-only safeguards hold:**
  - nothing re-runs a Real turn by itself;
  - Story never flips the live toggle or runs a Real turn without the viewer's press;
  - a reload never resumes Play.
- **Test with stubs:** drive the server in Real with every upstream stubbed. Each test must fail if the Real branch is removed.
- **Missing pieces:** if Real is broken, write `BLOCKED: owner, Real <what>`. Do not fix Real behaviour in this PR.
- **Real check section in the PR:**
  - the doors and keys above;
  - the `.env` variable names (never values);
  - the prompts: "Review Carol Nguyen's access.", Run: through, then blocked, the toggle off, run once, then on, and one AWS and one Bedrock scenario;
  - the expected outcome of each.

  The owner runs it live, and the lab is done only when it passes or the owner waives it.
- **Report line:** `Real: wired and stub-tested (<n> Real tests) | BLOCKED: <what>`.

**Check what the gateway enforces before any door test.** Your runs are stubbed, so **do not run** `~/Development/AI-DEMO2/scripts/gw-policy-check.sh`. List the doors above in your report so the owner can run it before the live check.

## 4. Checks before you say done (paste the output)

```
# in the worktree, isolated (rule 7); Air first (rule 8)
npm ci && npm test                       # node:test + vitest counts
npm run build && test -s dist/web/assets/topmenu.js && test -s dist/web/assets/topmenu.css
STANDALONE_UI_CANONICAL=<canonical file> bash scripts/check-ui-standard.sh
cmp standalone-ui.css <(git -C /Users/cmuir/Development/AI-DEMO-Standalone show origin/main:shared/standalone-ui.css)
bash scripts/check-no-ai-attribution.sh
gitleaks git --log-opts="origin/main..HEAD" .
docker compose config -q                 # with no .env
# from the meta checkout (read-only), pointing --root at the folder that holds your worktree named exactly privilege-a2a-anthropic-demo-LAB:
node scripts/check-agent-standard.mjs --lab privilege-a2a-anthropic-demo-LAB   # 27 and 28 PASS
node scripts/check-shelf-link.mjs --root <root> --app privilege-a2a-anthropic-demo-LAB   # OK
node scripts/fleet-drift.mjs --lab privilege-a2a-anthropic-demo-LAB --root <root>   # reads origin/main: prove your branch with cmp
bash scripts/check-css.sh <worktree>; bash scripts/check-pins.sh <worktree>
```

`check-ui-patterns` reports "no pages found" for this lab. Paste it anyway, and point to the served-bytes test and the browser walk as the proof.

## 5. Browser proof (a 200 is not proof)

- Run your own isolated Mock server (rule 7) on a free loopback port. Check `GET /api/info` says `source: mock`.
- **Never use the owner's running lab or the lab-proxy URL.** It runs Real on the owner's tenant. In the PR, give the owner the proxy form `https://local.ping-devops.com:8443/privilege-a2a/` for their own check after the rebuild.
- Run `node scripts/ui-walk.mjs <your url> --width 1600x950|1280x900|900x900|375x812 --theme light|dark --json $TMPDIR/a2a-final-ui/walk.json` from a scratch folder with `npm i playwright axe-core` (never in a repo).
- Exercise each tab:
  - **Review:** a Try one chip, an All prompts card, and typed text that gets a question back.
  - **Injection panel:** Run: through, then blocked; the toggle off, run once, toggle on; all in Mock.
  - **AWS:** one scenario.
  - **Bedrock:** one scenario.
  - **About view:** opens and holds the moved teaching text.
  - **Pop-up:** first load, Got it, Escape.
  - **Header:** at each width.
  - **Start over:** clears the chat, the trace and the server conversation.
- Use a long name and the empty state.
- Read every screenshot yourself. If you cannot view images, write "visual check NOT DONE" in the PR and the report.
- **Story walk and take rehearsal:** steps 6 and 9.

## 6. Stop here and report

Do not merge. Do not create repos, shelf entries, proxy routes, submodules, pins or releases. Report:
- the PR link;
- the test counts and the section 4 output;
- screenshot paths;
- every `BLOCKED` and `PARKED` item;
- any credential queued (expected none);
- the doors from section 3 the owner should check with `gw-policy-check.sh`;
- the `Real:` line;
- the reviewer's verdict;
- the status row you wrote.

## 7. Traps already hit in this family

**Merges:**
- **The builder merged its own PRs.** In the PingAir swap (2026-12-06), 15 lab PRs were merged about 7 seconds apart within 98 seconds, and a pin PR was opened and merged, all before any review or owner go. Batch 2 repeated the burst. Rule 10 applies to scripts too. Your job ends at "PR open, ready, green, reported".
- **A merge typed into the Kimi session went through unreviewed.** On 2026-12-07 opencode Kimi sessions merged AI-DEMO-Standalone #1084 and three lab PRs outside the merge gate, before the Claude review was finished. Section 1a item 5 applies.
- **Drafts block the merge.** Mark a PR ready when it is finished.

**This lab's page and checks:**
- **No check sees this page** (this lab, 2026-12-07):
  - `check-ui-patterns` skips a page built as a TypeScript string;
  - `check-ui-standard.sh` checked the root file while the page served a hand-pasted older copy;
  - `check-css.sh` scans only `.css` files.

  A green check here proved nothing about the served page until step 2's served-bytes test.
- **The admin API object shape** (this lab, 2026-12-07): `{ObjectMeta:{Name}, Spec:{AIGuardConfig}}`. Tests with a flat fixture passed while Real was broken. If you touch toggle code (you should not), keep the real shape in fixtures.
- **Story stalls without the run events.** `paad:run-start`, `paad:run-end` and `paad:run-done` are page-side; Story waits on them. Moving the tabs or the chat must keep them firing.
- **A default-tab or tab-id change breaks Story and the take** (hitl): prove it by running both, not by reading selectors.
- **A selector guarded by `.count()` fails silently** in the take. Run it.

**Conversion traps (runbook):**
- **Old header ids:** the standard names this lab among those whose take "fails at the first `select_option` once they vendor the new top menu".
- **A lab class named like a shared one is restyled by it** (a2a-lab #41: `.seg` became a grey box). The lab's `.chip`, `.step-num`, `.card` and `.verdict` need checking after the sheet update.
- **TopMenu and ShellBar draw nav in the bar and in the phone sheet.** Check 375.
- **Walk 900 and 1280 as well as 1600 and 375:** the second header row showed only there.

**Running servers and takes:**
- **The owner's lab is live in Real.** Its `.env` holds the admin API settings, and the toggle writes a tenant key. A take or rehearsal pointed at it can flip its mode or the guardrail. Always use your own Mock server.
- **The shelf's Start does not rebuild the image.** After merge, the owner runs `docker compose build` first. Not your step.
- **zsh does not word-split variables,** and `sed -i` differs on macOS. Use arrays, and Python or perl for edits.
- **Never put lab code in a kit-named folder** (meta #1123): lab CSS there now fails U1 unless its bytes match a shared version.
