# Handoff: one PR per app for the Agent + Evidence standard and the PingAir brand (2026-12-06)

## 0. Who this is for, and when you may start

**For:** a building agent (Kimi Pro, or a Claude agent) that updates **one lab at a time** and cannot ask the author questions. Where this page says "stop", you write the question down and change nothing in that lab (section 2.4).

**Owner:** curtismu7. Owner's words, 2026-12-06: "we started on new Agent and Evidence standard and a sweep (and single app) update so they all match our new standard ... pingair should be updated during our sweep (and single app) updates. ... Each app is its own PR, and its own merge."

**Tier 2.** Colleagues and customers use these labs. So: tests first, the lab's local gate pasted in the PR, an independent review of the diff, and merge only when the owner says "merge N" for that PR.

**What one app's PR does:**
- The lab's demo view becomes the shared **Agent column** (a chat; standard criteria 20, 21, 24, 25) beside the shared **Evidence column** (Sequence, Movie reel, Topology, Tokens, Flow, and the Run record toggle; criterion 26). That view is the landing view.
- Training, teaching and talk-track text leaves the demo view for other tabs.
- If the lab still shows an older airline name, it moves to **PingAir Airlines** from the shared brand file, in the same PR.

**"Done" for one app** means all of this is true:
1. One PR in the lab's repo, from branch `feat/agent-evidence`, with every item of section 3 done or written as `N/A: <reason>` or `PARKED: <what it waits for>`.
2. The lab's full tests pass (shared kit tests included, and `airlineBrand.test.mjs` when the brand applies), with command and counts in the PR.
3. The browser checklist (step 3g) is done in Mock, and you read the screenshots yourself.
4. An independent review has read the diff, and its findings are fixed or answered.
5. The tracker row and the status file row say `PR open` (section 1, rule 12).
6. You have **not** merged. The owner merges.

**The gates. No app starts until all three are open:**
1. The owner has approved **mock v2**: https://local.ping-devops.com:5461/#chat (poppy-demo-LAB branch `mock/evidence-agent-v2`). It is the reference for every lab once approved (standard criterion 26, status line).
2. The owner has approved both **pilots**: `poppy-demo-LAB` and `aeroguard-agent-governance-LAB`. Those two belong to the "Claude (Evidence)" session. Never claim them.
3. **How you know:** open `~/Development/AGENT-UI-SWEEP-TRACKER.md`, section 2 "Order of work". Row **4b**'s Status must say the owner approved mock v2. Row **6** ("Owner review of both pilots") must say the owner approved both. Row **7** ("Fleet") must no longer say `after 6`. If any of the three is not so, stop: write `BLOCKED: gate closed (tracker section 2 rows 4b/6/7)` in your report and change nothing.

## 1. Rules that never bend

Repeat these to any subagent you start.

1. **One worktree per app.** `git -C <lab checkout> fetch origin`, then `git -C <lab checkout> worktree add ~/Development/agent-evidence-wt/<lab> -b feat/agent-evidence origin/main`. Name the folder exactly `<lab>` (the checks find the lab by folder name). The lab checkout is usually `~/Development/AI-DEMO-Standalone/standalone/<lab>`: you only run `fetch` and `worktree add` there, nothing else. Never edit the shared checkout `~/Development/AI-DEMO-Standalone` or its `standalone/<lab>` folders. Ignore `standalone/coding-agents-LAB-cursor-mock/`.
2. **GitHub account `curtismu7` only.** Run `gh auth status | grep Active` before any push. If it is not `curtismu7`, run `gh auth switch --user curtismu7`. Take the repo name from `git -C <lab> remote get-url origin`, not from the folder (`agent-preferences-lab` has no `-LAB`; folder `intent-console-lab-LAB` is repo `intent-console-LAB`).
3. **Commit identity:** `git -c user.name=curtismu7 -c user.email=49688644+curtismu7@users.noreply.github.com commit -m "..."`.
4. **Stage files by name.** Never `git add -A` or `git add .`.
5. **Never** force-push, `git stash`, `pkill -f`, or kill a process by port. Stop only a process you started, by the PID you wrote down. Catch up by merging `origin/main` into your branch. `git fetch` and re-read the PR head right before every push.
6. **No AI attribution anywhere:** no `Co-Authored-By` trailer, no "Generated with ..." line, in commits, PR bodies, comments or files. Run the lab's `scripts/check-no-ai-attribution.sh` (where it has one) before you push.
7. **Mock only, isolated.** Every test run, server and browser run: `T=$(mktemp -d); HOME=$T STANDALONE_ENV=$T/none.env <command>`. The first thing you read from a server you started is `GET /api/info`; it must say `source: mock`. Never switch a lab to Real. Never call a tenant. Never run a take, rehearsal or e2e against a server you did not start (the owner's running labs and the lab-proxy are theirs).
8. **Heavy work goes to the MacBook Air:** `air-test <worktree> -- <command>` (tests, builds, `npm ci`). It syncs only tracked files, so `git add` new files first. On exit 3 (Air unreachable or busy) run locally, one test file at a time with `--testTimeout=60000` for vitest, and write "tests ran locally: Air unreachable" in the PR.
9. **Never rebuild, restart or stop a container.** Docker is OrbStack only. Rebuilding a lab after merge is the owner's step, through the Demo Shelf.
10. **Never merge.** Never mark another agent's PR. Never touch a worktree, branch or uncommitted file you did not create.
11. **Screenshots, logs, diffs and drafts go in `$TMPDIR`** (or your session scratch folder), never in the repo.
12. **Two files to keep current, both loose files outside any repo (edit directly, keep other agents' notes):**
    - The tracker `~/Development/AGENT-UI-SWEEP-TRACKER.md`. Edit it only under the lock. Either write your edit as a small Python script and run `~/Development/agent-ui-sweep-tracker-edit.sh <your-script.py>` (it waits for the lock, runs the script, releases the lock), or follow tracker rule 2 by hand: `mkdir ~/Development/.agent-ui-sweep.lock` (if it fails, wait 10 s and retry), re-read the file, edit, `rmdir ~/Development/.agent-ui-sweep.lock`. Never hold the lock while you build. Never remove a lock you did not take.
    - The status file `~/Development/UI-STANDARD-STATUS.md`: update the lab's row whenever its status changes (global rule 15).
13. **Credentials:** none are needed. If you create or find one, never print it. Queue it: `BW_QUEUE_AGENT="<your name>" ~/.local/bin/bw-queue add --item "<System> - <purpose> (<user>)" --username <U> --uri <URL> --note "<where it lives>" --source env-file|k8s-secret|k8s-configmap --check`, and name the item in your report.
14. **Privilege names:** if the lab's change touches a Privilege door, agent key or policy name (in code, `.env.example`, stories, tests or docs), read `AI-DEMO2/privilege/NAMING-CONVENTION.md` on AI-DEMO2 `main` first. Never rename a Privilege object in this sweep; a rename is `BLOCKED: owner` (privilege-gateway-client-LAB's doors are Privilege objects: never rename them).
15. **Never edit a vendored copy.** Copy from `shared/` at a merged commit and re-pin. A needed change goes into `shared/` through its own meta PR (tracker rule 3), never into a lab.
16. **Read before you build:** `~/Development/STANDALONE-RULES.md`, the lab's `CLAUDE.md`, this page, and the documents section 3 points at. Check the skills list and use the ones that apply (`standalone-demo`, `webapp-testing`, `verification-before-completion`).

## 2. Choosing an app

### 2.1 Which labs

The list is the tracker's section 4 table. Its **Status** column decides:

| Status | Meaning | You do |
|---|---|---|
| `go` (Status `todo`, Survey says `go`) | Already near the agent interface; no function is lost | Build it (section 3). |
| `report-first` | Moving to Agent + Evidence would lose a function. The conflict is written in tracker section 5 | Read the lab's paragraph in section 5. Build only if the owner's answer is written there (or in the row's Notes) and it says how to keep each function. No answer: skip, report it. |
| `skip` | In flight elsewhere (an open PR or another agent's uncommitted work) | Do not touch. Report it. |
| `claimed` by someone else | Another agent owns it | Do not touch, ever. A claim with no update for 24 hours: write `STALE?` in Notes; still do not take it. |

Order: `go` rows top to bottom, then `report-first` rows that have the owner's answer.

Per-lab detail (file and line for the teaching text, vendored kits, hand-edits, open PRs, constraints) is in `~/Development/AGENT-UI-SWEEP-SURVEY-2026-12-06.json`: one object per lab with `lab`, `teachingOnDemoView`, `evidenceColumn`, `vendoredHandEdited`, `openPRs`, `inFlight`, `constraints`, `conflictNotes`. Read your lab's object before you start. It was measured on 2026-12-06: re-check anything it says about PRs.

A lab that is **not** in tracker section 4 but still shows an older airline name gets a brand-only PR, exactly as `docs/HANDOFF-2026-12-05-pingair-swap.md` says (its own branch `feat/pingair-brand` and title). This page does not change that recipe.

### 2.2 Claim it

Under the lock (rule 12): write `<your agent name> <YYYY-MM-DD HH:MM>` in the row's `Claimed by`, set Status `claimed`, add one line at the top of the Progress log (section 6). Status words, in order: `todo`, `claimed`, `building`, `PR open`, `owner review`, `merged`, `pinned`. Side states: `BLOCKED: owner — <question>`, `report-first`, `skip`.

### 2.3 Clash check (before the first edit)

```bash
gh pr list -R curtismu7/<repo> --state open
gh pr diff <n> -R curtismu7/<repo> --name-only      # for each open PR
gh pr list -R curtismu7/AI-DEMO-Standalone --state open
git -C <lab checkout> worktree list; git -C <lab checkout> branch -a
```

- An open lab PR that changes the shell, the chat (`chat/agent-driver`), the agent or evidence files, the vendored kits, `cast.js`/story data, README or talk track: **skip the lab**, write `BLOCKED: in flight, PR #<n>`, and release your claim. Never push to that PR's branch.
- A `palette-rollout-*` or `palette-pins-*` branch: same.
- An open **meta** PR that changes `shared/agent-run`, `shared/evidence`, `shared/diagram-kit`, `shared/hop-detail` or `shared/chat-agent`: wait for it (standard §6b item 1), write `BLOCKED: waits for meta PR #<n>`. Exception: `shared/standalone-ui.css` PR #993 (section 5.1).
- Someone's uncommitted work in a worktree of this lab: skip it; it is theirs.

### 2.4 When you would ask the owner

You cannot ask. Make no change in that lab for that reason. Write `BLOCKED: <reason with file or PR>` and the exact question in the tracker row (Status `BLOCKED: owner — <question>`), in tracker section 5 if it is a conflict, and in your report. Then go to the next lab.

## 3. The one-PR recipe

One worktree, one branch `feat/agent-evidence`, one PR. Do the steps in this order. Commit per step. Set the tracker row to `building` when you start step a.

**Before step a, take a baseline** (save the outputs in `$TMPDIR`; anything already red is reported, not fixed here):
- `node scripts/fleet-drift.mjs --lab <lab> --root ~/Development/AI-DEMO-Standalone/standalone --json` from `~/Development/AI-DEMO-Standalone` (it reads the lab's `origin/main`, not your branch).
- `node scripts/check-ui-patterns.mjs --root ~/Development/agent-evidence-wt --app <lab>` from `~/Development/AI-DEMO-Standalone`.
- The lab's own tests (rule 8). Note the counts.
- Classify the lab (`docs/CONVERT-A-LAB-TO-FINAL-UI.md` step 1): does it have `docs/FINAL-UI-CONVERSION.md`? A shared or own `EvidenceColumn`? Story mode (`web/src/story/`)? A take (`video/take.py`)? A business story (`cast.js`, vertical packs)? A chat of its own?

### a. Re-vendor the merged shared kit, byte for byte

Pick the meta commit once and use it for every package. Name it in the PR.

```bash
git -C ~/Development/AI-DEMO-Standalone fetch origin
git -C ~/Development/AI-DEMO-Standalone rev-parse origin/main     # this is M
```

Copy with a bash script (zsh does not split variables). The file list of each package is on the first line of its pin file (`# ... Re-pin: shasum -a 256 <files>`); copy those files and the pin file itself:

```bash
#!/bin/bash
set -euo pipefail
META=~/Development/AI-DEMO-Standalone; M=<full sha>; W=~/Development/agent-evidence-wt/<lab>
vend() { # <package> <the lab's folder for it> <pin file>
  local files; files=$(git -C "$META" show "$M:shared/$1/$3" | head -1 | sed 's/.*shasum -a 256 //')
  for f in $files "$3"; do mkdir -p "$(dirname "$W/$2/$f")"; git -C "$META" show "$M:shared/$1/$f" > "$W/$2/$f"; done
  for f in $files "$3"; do git -C "$META" show "$M:shared/$1/$f" | cmp - "$W/$2/$f" && echo "equal $2/$f"; done
}
vend agent-run   web/src/agent-run   agent-run.sha256
vend evidence    web/src/evidence    evidence.sha256
vend diagram-kit web/src/diagram-kit diagram-kit.sha256   # only if the lab already vendors diagram-kit
```

Use the folder the lab already has for each package (some labs keep agent-run files in `web/src/components`: `scripts/fleet-drift.mjs` lists anchors). The `cmp` loop is your proof: paste it in the PR, all equal.

Also, from the same `M`:
- **hop-detail** (server side): `hopDetail.mjs` and `hop-catalog.json` into `server/src/vendor/`, byte for byte (`git -C "$META" show "$M:shared/hop-detail/<f>" > server/src/vendor/<f>`). If the lab already carries `hopDetail.test.mjs`, re-copy it where it is. Do not add it otherwise (mock v2 did not; see Open questions).
- **standalone-ui.css:** `git -C "$META" show "$M:shared/standalone-ui.css" > <the lab's vendored sheet path>`, then in the worktree `bash scripts/check-ui-standard.sh --pin`. If the lab's `scripts/check-ui-standard.sh` differs from `shared/check-ui-standard.sh`, re-copy it too (standard change log 2026-12-04). Copy the sheet **as it is on meta main when you start** (section 5.1).
- **chat-agent**, only if the lab uses `ChatPanel`: `ChatPanel.jsx`, `chat-agent.css`, `chat-agent.test.jsx` into `web/src/chat-agent/`, `chatAgent.js` into `server/src/`, `chat-agent.sha256` beside them (`shared/chat-agent/README.md`). Always from `git show "$M:..."`: the shared working tree has carried uncommitted ChatPanel edits (`docs/HANDOFF-2026-12-06-chat-driver-batch2.md` §3).
- **Dependencies of the kit:** `Beat.jsx` needs `shared/error-boundary/ErrorBoundary.jsx` at `../error-boundary/ErrorBoundary`; the evidence step detail needs the vendored `json` (JsonPane) and `floating-dialog`. Compare those with the same `cmp` loop and copy any that differ (standard §4.1: "a re-vendor includes all dependencies"). Copy `branding/ping-logo.png` to `web/public/branding/` too (agent-run README).
- **Packages:** `web/package.json` needs `"elkjs": "0.12.2"` (exact), `"motion": "14.14.0"` (exact) and `@xyflow/react` `^12.12`, with the lockfile in the same commit (agent-run README). Run the install locally, because `air-test` does not bring a changed lockfile back: `npm install --save-exact elkjs@0.12.2 -w web` from the root when the lab uses npm workspaces, else `npm install --save-exact elkjs@0.12.2` in `web/`. Licence: used unmodified under EPL-2.0 (standard §4.7); no other new dependency is allowed without the owner.
- **EPL notice:** add to the README (or a third-party notices file): "This lab includes elkjs 0.12.2 (Eclipse Layout Kernel, https://github.com/kieler/elkjs/tree/0.12.2), used unmodified under the Eclipse Public License 2.0 (https://www.eclipse.org/legal/epl-2.0/)." Example: poppy-demo-LAB `mock/evidence-agent-v2`, README "Third-party notices".
- **DIVERGED:** if a lab copy you are about to overwrite equals no shared version (`git -C "$META" log --all --find-object=<blob sha> -- shared/<package>/<file>` finds nothing), it is a hand-edit. Do not overwrite it: `BLOCKED: DIVERGED <file>` (standard §6b item 3). Known: observability-run-LAB's `agent-run` copies; ai-guard-demo-LAB's stylesheet.

**Check:** the lab's pin tests pass (`agent-run.pin.test`, `web/src/diagram-kit.pin.test.js` and the like), and `npm run build` puts elkjs in its own chunk (a lazy import in `TopologyView.jsx`).

### b. Wire the lab side

Worked example: poppy-demo-LAB commit `424046a` on `mock/evidence-agent-v2` (`git -C <poppy checkout> fetch origin mock/evidence-agent-v2 && git -C <poppy checkout> show 424046a`). Never copy its `web/vite.mock.config.js`: it is a mock aid and never merges.

1. **Agent column is the landing view.** The agent tab is the first and default tab (criterion 21; `docs/CHAT-DRIVER-SWEEP.md` §4 step 7). It is a chat: greeting (`starter`), type box with Send (`composer.kind: "chat"`), Try one `chips` and the All prompts `picker`, both sending at once, one `ask(text)` handler with `caseFor` (criterion 21; `docs/AGENT-RUN-ADOPTION-GUIDE.md` §7 and §8). No Run button unless the lab is a tester with no agent persona. Never add a "More prompts" chip.
2. **Criteria 24 and 25 come from the kit.** Re-vendoring gives dock, resize, float, own window and Put back (24) and the Show each step switch and Start over (25). The lab adds:
   - `onStartOver` on `AgentRunLayout`: stop the run, clear the conversation, the evidence and `composer.history`, pass `generation` to every `Beat`, and end Story when `story` is true. Without it the button stays `aria-disabled`.
   - A lab with holds gives its `Beat` an `onDeny` (or the layout a `denyHeld()`): Start over denies a held call first, never approves (criterion 25).
   - A `labId` only if the lab serves at the origin root with routes (agent-run README, Storage).
3. **Evidence column:** use the shared `EvidenceColumn` with its default `views` (all five, Sequence first). Remove a lab's `views={[...]}` that drops views. Never pass `defaultView="flow"` (only hitl-mfa-lab-LAB has that go). The Run record toggle is in the header, off by default: the lab does nothing. Keep the default "n of N hops" count (criterion 23).
4. **Names in step text:** pass `names` to `enrichHop` for each lane, so the catalog's `{from}`/`{to}` text names the lab's own actors (`shared/hop-detail/README.md`, Rules). Pattern from poppy `server/src/hopsOf.js`: `NAMES = { mock: {...}, real: {...} }` and `enrichHop(raw, CATALOG, {}, { tokens, names })`. A product name uses `{ label: 'PingOne Authorize', article: '' }`. A lane id the lab does not name reads as its `lanes.js` label: `bff` reads "the BFF", so a lab whose `bff` lane is not a BFF must name it.
5. **Plain titles after `enrichHop`** (criterion 22): set `title` after the call, because the catalog titles a tool call "tools/call".
6. **Gateway lane** (criterion 23): every tool call is agent → gateway, then gateway → tool or gateway → agent. Never one agent → tool arrow.
7. **Story and takes:**
   - Every way Story starts sends `window.dispatchEvent(new CustomEvent("story:view", { detail: { on: true } }))`, and `on: false` when it ends (poppy `web/src/StoryRoot.jsx`). Start over during Story ends it.
   - `video/take.py` sends `agent-run:take` after each page load: `page.evaluate("on => window.dispatchEvent(new CustomEvent('agent-run:take', { detail: { on } }))", True)`, and `False` in its `finally` (poppy `video/take.py`).
   - Keep the ids takes drive: `aside.reel-vertical`, `evtab-*`, `frame-<n>`, `movie-reel`, `row-<n>`, `topology-canvas`; or update every take and e2e that uses a changed one in this PR (criterion 26, Protected "Takes keep working").
8. **Delete lab CSS that restyles the kit:** any `.agentcol`, `.evcol`, `.turn`, `.composer` rules of the lab's own (agent-run README), and any rule on the removed reel markup (section 5.6).

### c. Teaching leaves the demo view

Owner rule (criterion 26, "Teaching stays out of the demo's way"; tracker header): talk tracks, training, long explanations and spec text go on the lab's other tabs (a Talk track tab, a Learn tab, or a dialog), never in the agent column or above the evidence. Your lab's list is in the survey's `teachingOnDemoView` and in tracker section 5. Move the text; do not delete it. The chat's greeting stays (criterion 21). The reel's Teach block and the token glossary stay: they live inside their views.

### d. PingAir brand, in the same PR, when the lab still shows an older airline name

**Which labs:** every lab in the tables of `docs/HANDOFF-2026-12-05-pingair-swap.md` §3 **except batch 1's 15 done labs** (agent-identity-academy, ciba-approval-sequence, coding-agents, data-protection, federated-identity, intent-purpose-behaviour, mcp-surface, observability, p1-third-party-exchange, pingcli, pingone-events, privilege-owasp-lab, saas-access, salesforce-privilege, secrets-vault: merged 2026-12-06, meta pin PR #1002). That leaves:
- batch 1's five skipped labs: a2a-lab-LAB, agent-preferences-lab, mcp-gateway-lab-LAB, privilege-google-secrets-LAB, ai-policies-LAB;
- all of batch 2 (JSON vertical or story data), batch 3 (brand in story or flow code) and batch 4 (airguard-LAB, muse-LAB, privilege-a2a-anthropic-demo-LAB: lab text only, with that table's "Leave alone" lists).

The grep (below) decides, not the table. A lab whose grep is already clean skips this step (`N/A: brand already PingAir`).

**Recipe:** follow `docs/HANDOFF-2026-12-05-pingair-swap.md` §1 steps 2 to 8 and §2 Protected, against the spec `docs/specs/2026-12-05-pingair-brand.md` (criteria 1 to 8). In short:
1. Copy the three files from **`1f764b44`**, byte for byte: `for f in airlineBrand.js airlineBrand.test.mjs brand.sha256; do git -C ~/Development/AI-DEMO-Standalone show 1f764b44:shared/brand/$f > server/src/brand/$f; done` (and `web/src/brand/` only if web code cannot import the server copy). Make the lab's test command collect `airlineBrand.test.mjs`; update any test that pins the test script.
2. Replace every literal with `AIRLINE.name` / `AIRLINE.shortName`, `airlineEmail()`, `flightNumber()`, `AIRLINE.loyaltyProgram`, `AIRLINE.host` / `AIRLINE.emailDomain`, using a Python or perl script with an explicit name map (never `sed -i`).
3. JSON data: loader fills the brand from `AIRLINE` (a), or the lab's `{{castBrand}}` token (b), or a kept literal with a test that it equals `AIRLINE.name` (c, listed as an exception).
4. Add `findRetiredNames()` over the rendered airline run to the lab's retired-names test (or add the test). Never drop entries from the lab's own old-name list.
5. Regenerate generated files with the lab's own scripts (`content-pack.json`, `mockTable.json`, talk track, `consoleTable.json`, `data/usecases.json`). Goldens that carry no brand must not change.
6. **Kept ids:** lowercase ids (`airguard-booking-reader`, `APP_REFS.airguard`, `AIRGUARD_ORIGIN`, MCP server names), repo, folder, image, path, port, shelf ids, Privilege and tenant objects, Real-mode payloads, `video/` and `releases/` stay. List each kept one with its reason.
7. Do not edit history: dated specs, `docs/FINAL-UI-CONVERSION.md` entries already written, `CHANGELOG.md` entries.
8. The grep, which must print nothing or only hits you justify one by one:
   `git grep -n -I -E "PingAir|AirGuard|AeroGuard|Larkspur|airguard\.example|SkyMiles|AGA[0-9]" -- . ':!**/brand/**' ':!docs/specs/**' ':!**/FINAL-UI-CONVERSION.md' ':!CHANGELOG.md' ':!video/**' ':!releases/**' ':!README.md' ':!CLAUDE.md' ':!docs/**'`
   Then grep the prose docs separately for the old names only.

### e. Docs and the conversion record

- **A lab with `docs/FINAL-UI-CONVERSION.md`** (tracker "Final UI" = yes): add a dated entry for this update to the record (state `refresh`, `docs/CONVERT-A-LAB-TO-FINAL-UI.md` §6): the meta commit `M`, criteria 24 to 26 met with evidence, what moved off the demo view, the brand, anything parked.
- **A lab without one:** `docs/CHAT-DRIVER-SWEEP.md` decision 3's default is that such a lab gets the shared `agent-run` inside its final-UI conversion, never as a stand-alone vendoring. So this PR is also its conversion: follow `docs/CONVERT-A-LAB-TO-FINAL-UI.md` §4 steps 0 to 12 and write the record from its §8 template. If that is too big for one PR, stop at `BLOCKED: owner — convert first, or Agent + Evidence first?` (this is an open question; see the end).
- README, CLAUDE.md, the talk track and `docs/shelf-entry.json` say what the page now does (agent landing view, five views, where the teaching went, PingAir). Regenerate `content-pack.json`; never hand-edit it. Add the elkjs notice (step a).

### f. Tests (tests first)

Write each new lab test first and see it fail, then make it pass. Paste the failing run, or commit the test first.

- **Lab tests to add or change** (poppy `424046a` has each one): five views by default; Run record off by default; Start over clears (and denies a held call first where the lab has holds); every hop names its own sender and receiver (no `{from}`/`{to}` left in `fact` or `spec`); plain step titles (criterion 22 test in the standard); gateway lane (criterion 23 test). A lab test that reads step titles in the chat must turn Show each step on first, or read them from the evidence (agent-run README, re-vendor notes).
- **Run, on the Air** (rule 8): the lab's full test command, for example `air-test ~/Development/agent-evidence-wt/<lab> -- npm test`. The output must show the vendored kit tests running in the lab (`agentColumnMoves.test.jsx`, `chatControls.test.jsx`, `evidenceFive.test.jsx`, `diagramsFive.test.jsx`, `tokenChain.test.js` among them) and, when step d applied, `airlineBrand.test.mjs` passing. Then `npm run build`.
- **Checks**, from `~/Development/AI-DEMO-Standalone` unless said:
  - `node scripts/check-ui-patterns.mjs --root ~/Development/agent-evidence-wt --app <lab>`: no more DRIFT than the baseline.
  - in the worktree: `STANDALONE_UI_CANONICAL=<file holding "git -C ~/Development/AI-DEMO-Standalone show origin/main:shared/standalone-ui.css"> bash scripts/check-ui-standard.sh`.
  - `bash scripts/check-css.sh <worktree>`, `bash scripts/check-pins.sh <worktree>`, `node scripts/check-shelf-link.mjs --root ~/Development/agent-evidence-wt --app <lab>`.
  - the PingAir grep from step d, and `diff` of your three brand copies against `git show 1f764b44:shared/brand/<f>` (prints nothing).
  - the `cmp` loop from step a (all equal).

### g. Browser check, in Mock

Start the lab's server from your worktree, isolated (rule 7), on a port you checked is free, and its web dev server pointed at it. Confirm `GET /api/info` says `source: mock`. Open it with Playwright (`webapp-testing` skill) at `http://local.ping-devops.com:<port>/` (the name resolves to this Mac). The lab-proxy URL `https://local.ping-devops.com:8443/<lab>/` still serves the old container until the owner rebuilds after merge: say so in the PR (`docs/HANDOFF-2026-12-05-pingair-swap.md` §1 step 8).

Widths 1600, 1100 and 375; dark and light. Read every screenshot yourself. If you cannot view images, write "visual check NOT DONE" in the PR. Compare with mock v2 (https://local.ping-devops.com:5461/#chat).

Checklist (each a line in the PR, PASS or FAIL with what you saw):
- [ ] Lands on the agent chat: greeting, type box, Send, Try one chips, All prompts. No Run button. No teaching text in the agent column or above the evidence.
- [ ] **24:** opens docked; resize bar drags and moves with arrow keys; Float lifts it over the page; pop-out opens it in its own window; **Put back** returns it (button, side tab, closing the window). Under 900px: no float, pop-out or resize bar.
- [ ] **25:** Show each step is off beside the evidence and the reply says "n steps hidden"; on lists the steps. Start over is `aria-disabled` before a run, then clears and puts the cursor in the type box.
- [ ] **26:** five view chips in order (Sequence, Movie reel, Topology, Tokens, Flow); Sequence opens first; Run record toggle off by default.
- [ ] **Sequence standard** (`~/Development/HANDOFF-2026-12-06-sequence-standard-approved.md`): every label inside its box at 1600 and 1100; lane colour on arrows and box outlines only, no fill changes; request line shows the path with the query as `?…`, one line under the arrow.
- [ ] **Movie reel** (`~/Development/HANDOFF-2026-12-06-movie-reel-decisions.md`): the filmstrip wraps (every card visible, no sideways scroll); the method chip is plain text; "If you skip it" is amber; the current card is outlined in its lane colour; on a phone the route stacks with a down arrow; Full screen sits at the right end of the Prev / Play / Next / Speed bar.
- [ ] **Full screen** sits in Sequence's toolbar and the reel's bar, or at the end of the view-tab row for the other views: never on a row of its own (criterion 20).
- [ ] **No red** outside the primary button and refusals. Lanes are coloured.
- [ ] **Topology** draws live: arrows appear as hops are revealed, the newest lit, every arrow drawn after a fresh-page run.
- [ ] **Tokens** shows the token chain (or the "no tokens" sentence with "Decode your own token").
- [ ] Catalog text names the lab's own actors (no "the BFF" where there is none).
- [ ] **A refused run and a held run**, where the lab has them: refusal in the deny colour and hold in the warn colour in Sequence and Topology; reel verdict and Run record word match the banner; nothing reads Allowed; Start over during the hold denies it.
- [ ] Story with Play for me from the default tab reaches every bubble (`shared/story/tools/walk.py`, `play.py`), where the lab has Story.
- [ ] PingAir Airlines on the default page, wrapping (not clipped) at 375, where step d applied.
- [ ] No console errors from the lab. (DiagramKit `ArrowNoLabel` React prop warnings are a known shared-kit defect: list them, do not fix them in the lab.)
- [ ] No sideways scroll at 375.

### h. Independent review

A different reviewer reads the diff, not your summary. Save it: `git -C ~/Development/agent-evidence-wt/<lab> diff origin/main... > $TMPDIR/<lab>-agent-evidence.diff`. A Claude builder starts a fresh subagent (or `/code-review` on the branch) with the diff path, this page and the standard. Fix what it finds (test first), re-run the tests. **Kimi**, or any builder that cannot start a reviewer: write `Independent review: PENDING (diff at <path>)` in the PR and the report; the owner's reviewer does it.

### i. The PR, then stop

- One PR per app, in the lab's repo, from `feat/agent-evidence`. Open it as a draft (tracker rule 9). When the review fixes are in and the body is complete, `gh pr ready <n>`, then stop.
- **Title:** `Agent + Evidence standard (criteria 24-26): <lab>`; add ` + PingAir brand` when step d applied.
- **Body, in this order:**
  1. First line `NOT COMPLETE: parked items below` if anything is parked.
  2. "Tier 2." The meta commit `M` the kit came from; `1f764b44` when the brand applied.
  3. One line per criterion 20, 21, 22, 23, 24, 25, 26 and the Sequence and reel standards, each with its evidence (test name and result, or browser observation).
  4. Brand criteria 1 to 8 of `docs/specs/2026-12-05-pingair-brand.md` with evidence; JSON exceptions; kept ids and strings with reasons.
  5. Where the tests ran (Air or local, and why) and the counts; the `cmp` loop; the check outputs; the expected red (section 5.1) next to the lab's `main` baseline.
  6. What moved off the demo view, and to where.
  7. The browser checklist; screenshot paths in `$TMPDIR` (never committed).
  8. Independent review result or PENDING.
- Then: tracker row Status `PR open` with the PR link, a Progress log line, and the lab's `UI-STANDARD-STATUS.md` row ("Agent + Evidence PR #N open"). Remove your worktree only after the PR is pushed: `git -C <lab checkout> worktree remove ~/Development/agent-evidence-wt/<lab>`. Stop the servers you started, by PID.
- **Each app is its own PR and its own merge.** The owner says "merge N". You never merge.

## 4. After the owner merges an app

Do these only when the owner asks for them. Rebuilding the lab's container is the owner's step.

1. **Meta pin PR** in AI-DEMO-Standalone, from a new worktree on its own branch off `origin/main`. One pin PR per merged app, or one per small batch, as the owner prefers. Per lab: `git update-index --cacheinfo 160000,<full sha of the lab's origin/main>,standalone/<folder>`. No `VERSION` bump unless the owner asks. Commit identity and staging as in section 1.
2. **Chat guard (#964).** If PR #964 (`scripts/check-chat-agents.mjs`) has merged, add the lab to `scripts/chat-agent-enforced.txt` in the same pin PR, and remove the lab's line from `scripts/chat-agent-allowlist.txt` if it has one (a line whose lab now uses the shared chat goes stale and fails the guard). Never list a lab before its chat is merged and pinned: an unconverted lab on the enforced list fails CI. If #964 is still open, add a Progress log line in the tracker naming the lab, so whoever merges #964 adds it.
3. **Check the pin PR's own CI before asking for a merge.** Pinning a lab that carries `docs/FINAL-UI-CONVERSION.md` makes `ui-patterns` enforce V1 and P10 for its pages in the meta repo (`scripts/check-ui-patterns.mjs`, conversion gate). Report the named checks and their results.
4. Tracker row Status `merged`, then `pinned` when the meta pin PR merges; a Progress log line each time. Same for the `UI-STANDARD-STATUS.md` row.

## 5. Traps (each one happened or is written in a source)

1. **The shared sheet may change mid-sweep.** The agent lane colour PR #993 (`shared/standalone-ui.css`, yellow-orange) is **not merged**. Until it merges, copy `standalone-ui.css` from meta `main` as it is. If #993 merges during the sweep, the next app copies the new sheet and adds nothing else for it. A lab with `docs/FINAL-UI-CONVERSION.md` turns red on V1 (its own CI and meta `ui-patterns`) as soon as the shared sheet changes, until it re-vendors: so never ask to merge a converted lab's PR that carries a stale sheet; re-copy it first (standard §6b item 4). Record the expected red beside the lab's `main` baseline in the PR.
2. **A lab-owned EvidenceColumn, reel, diagram-as-Topology or token panel** (aeroguard, airguard, customer-agent, gateway-suite, privilege-gateway-client). Criterion 26 and tracker rule 7: it moves to the shared `EvidenceColumn`; lab-only content goes on other tabs or through `viewContent` and the `lead` slot. A function the shared view cannot do is a gap for the owner: write it in the record and report-first. Never keep a second copy.
3. **A lab with its own chat** (muse-LAB, gateway-suite-LAB, airguard-LAB). Criteria 21 and 24: a lab with its own chat meets the criteria in its own UI. Moving it to the shared kit is report-first. A non-React lab (mcp-demo-client-privilege-LAB, vanilla JS; privilege-a2a-anthropic-demo-LAB, TypeScript) is never ported to React in this sweep (`docs/CHAT-DRIVER-SWEEP.md` §4 step 9).
4. **A lab without an agent** (group D: agent-mcp-door-demo, ciba-approval-sequence, data-protection, jev-lab, personal-agent-demo, mcp-gateway-lab, and others). Adding a persona is the chat-driver recipe (`docs/CHAT-DRIVER-SWEEP.md` §4, persona tables in §6). These are report-first: wait for the owner's answer in tracker section 5.
5. **Video-pinned labs** (poppy-demo-LAB, pf-privilege-obo-LAB): Mock only; never re-record. Update `take.py` only, and keep the ids takes drive (step b7). Released videos are out of scope (standard, Out of scope).
6. **The reel's removed markup** (evidence README, breaking for a re-vendor): `.rl-f`, `.rl-f__st`, `.rl-f__call` are gone; `reel-call-<n>` exists only for the step on the stage; the Run button and the Detailed / Compact buttons are gone. A lab rule on them goes; style `.rl2-thumb[data-verdict]` or `.rl2-verdict[data-state]` instead. A test or take that clicks them changes in the same PR.
7. **Tests that read step titles in the chat** fail after the re-vendor, because Show each step is off beside the evidence. Turn the switch on in the test, or read the titles from the evidence (poppy `AgentRunTab.test.jsx`, "one chip plays the example run").
8. **The controls row changes screenshots and tab order** under every agent header (agent-run README re-vendor notes). Expect it; do not "fix" it.
9. **`bff` and other lane ids need names.** An unnamed id reads as its lane label ("the BFF", "the MCP auth server"). If that is not what the lab's actor is, pass `names` (step b4).
10. **`enrichHop` sets the title from the catalog.** Set the plain title after it (criterion 22; hitl-mfa-lab-LAB #101).
11. **Old take ids:** `mode-select`, `theme-select`, `font-select`, `font-stepper` are gone; a selector guarded by `.count()` fails silently. Run it, do not read it (`docs/CONVERT-A-LAB-TO-FINAL-UI.md` step 3).
12. **DIVERGED copies** are never overwritten (step a). Check the blob against the shared file's full history first: a squash merge can make an old shared version look like a hand-edit.
13. **`fleet-drift.mjs` reads the lab's `origin/main`,** not your branch. Prove your branch with the `cmp` loop.
14. **Air unreachable:** `air-test` exits 3. Run locally, one file at a time, say so in the PR. It has happened all day on 2026-12-06.
15. **No `.env` is not Mock.** A compose `env_file` can default to `~/Development/.env`. Always use the isolated `HOME` and `STANDALONE_ENV` of rule 7 and check `source: mock`.
16. **Shelf Start runs the shared checkout,** not your worktree. Never use the shelf to test your branch.
17. **Teaching on the demo view is easy to miss:** presenter-only asides, a page intro above every tab, a starter blurb with a long explanation. The survey's `teachingOnDemoView` lists each with file and line.
18. **zsh:** variables do not split, `sed -i` and `\b` differ on macOS. Use bash scripts and Python or perl for renames.

## 6. Report, per app

Post one row per app in your report to the owner, and the same facts in the tracker row (Status, PR link, Notes) plus one Progress log line (newest at the top):

| Lab | PR | Tests (where, counts) | Browser check | Brand exceptions | Kept ids | Conflicts / blocked |
|---|---|---|---|---|---|---|
| `<lab>` | `#N` (draft or ready) | `Air` or `local: Air unreachable`; server `n/n`, web `n/n` incl. kit tests, `airlineBrand.test.mjs 8/8` or N/A | PASS, or each FAIL with what you saw; "visual check NOT DONE" if you could not view images | JSON exceptions (4c) and kept strings, or none | each lowercase id kept, with reason | parked items, `BLOCKED:` questions, review PENDING with diff path |

Tracker Progress log line format: `- <YYYY-MM-DD HH:MM> <your agent name>: <lab> PR #N open (Agent + Evidence[ + PingAir]); tests <where> <counts>; review <done|PENDING>; <anything blocked>.`

Never claim an app done without its test output and its browser check.

## Sources

- Standard: `docs/specs/2026-11-29-final-ui-standard.md` (criteria 19 to 26, Unhappy paths, Protected, §3.7, §4.1, §4.7, §6b, change log 2026-12-06).
- Conversion: `docs/CONVERT-A-LAB-TO-FINAL-UI.md`, `docs/AGENT-RUN-ADOPTION-GUIDE.md`.
- Chat: `docs/CHAT-DRIVER-SWEEP.md`, `docs/HANDOFF-2026-12-06-chat-driver-batch2.md`, `shared/chat-agent/README.md`.
- Brand: `docs/HANDOFF-2026-12-05-pingair-swap.md`, `docs/specs/2026-12-05-pingair-brand.md`.
- Kit: `shared/agent-run/README.md`, `shared/evidence/README.md`, `shared/diagram-kit/README.md`, `shared/hop-detail/README.md`.
- Sweep: `~/Development/AGENT-UI-SWEEP-TRACKER.md`, `~/Development/AGENT-UI-SWEEP-SURVEY-2026-12-06.json`, `~/Development/HANDOFF-2026-12-06-sequence-standard-approved.md`, `~/Development/HANDOFF-2026-12-06-movie-reel-decisions.md`.
- Rules: `~/Development/STANDALONE-RULES.md`, `~/Development/UI-STANDARD-STATUS.md`.
- Checks: `scripts/fleet-drift.mjs`, `scripts/check-ui-patterns.mjs` (V1 and P10 enforced once a lab has its record), `scripts/ui-sheet-versions.txt`, PR #964 (`scripts/chat-agent-enforced.txt`, `scripts/chat-agent-allowlist.txt`).
- Worked example: poppy-demo-LAB `mock/evidence-agent-v2` (`ce9f499` re-vendor from `47603d48`, `424046a` lab wiring).

## Open questions (the sources do not settle these; the owner decides)

1. A lab with no `docs/FINAL-UI-CONVERSION.md`: is its Agent + Evidence PR also its full final-UI conversion (the `CHAT-DRIVER-SWEEP.md` decision 3 default, not marked answered), or may it take the kit without converting?
2. `shared/hop-detail/README.md` says the test goes to `server/test/hopDetail.test.mjs`, but the test imports `./hopDetail.mjs` as a sibling, and mock v2 vendored no test. Where should a lab keep it?
3. Labs not in tracker section 4 that still show an older airline name: brand-only PR (as this page says), or wait for their own Agent + Evidence pass?
4. Draft or ready: tracker rule 9 says draft per lab; this page has the builder mark it ready after review. The owner may prefer drafts until they look.
