# Handoff: the consumer-first agent becomes the UI standard, and every sweep lab moves to it at once (2026-12-07)

Written for: the building agents (Kimi Pro in opencode, GLM, or a Claude agent). You work alone and cannot ask questions. Where this page says "stop", write the question down as `BLOCKED: <question>`, change nothing more in that lab, and continue with the next step that does not depend on it.

**Owner:** curtismu7. Owner's words, 2026-12-07: "I need a handoff doc so that we can start to add this new interface to our UI standard and we can update the existing apps that were part of our sweep, to use this as the new UI. We want to update all apps at the same time."

**Tier 2.** Colleagues demo these labs. Tests come first, each PR carries the lab's full test output, an independent review of the diff, and nothing merges until the owner says "merge N".

**The contract:** this page, plus the reference build in curtismu7/pingair-agent-governance-LAB **PR #101** (draft, branch `mock/clean-first`). Where the page and the reference disagree, the page wins, and you write `BLOCKED` with the difference.

## The prompt the owner pastes

```
Read docs/HANDOFF-2026-12-07-consumer-agent-ui.md on AI-DEMO-Standalone main. Check section 0's gates first: if a gate is not OPEN, report "BLOCKED: gate closed" and change nothing.
Phase A (shared kit + standard) is one Claude agent's job. Phase B is one PR per lab, all labs in parallel, each in its own worktree, after Phase A has merged.
Take the lab named in your claim row in ~/Development/AGENT-UI-SWEEP-TRACKER.md section 4c. Report the PR link, test counts, the checks' output, screenshot paths and every BLOCKED item.
You cannot ask questions: write BLOCKED with the question and continue with the next step that does not depend on it.
GitHub account curtismu7 only, no AI attribution, explicit staging, never force-push, never edit a vendored copy, Mock only, never merge. Tests first.
```

## 0. Gates and what "done" means

**Gates (all must be OPEN; the owner opens them in `~/Development/AGENT-UI-SWEEP-TRACKER.md`):**

| Gate | What | Status |
|---|---|---|
| G1 | Owner approves the look in PR #101 (https://local.ping-devops.com:8447/ while it runs; screenshots in the PR) | OPEN when the owner says so |
| G2 | Owner answers section 0a (D1 to D3) | OPEN when answered |
| G3 | Phase A merged: the standard (A1) and kit round 5 (A2) on AI-DEMO-Standalone `main` | OPEN when both merge |

**Done for Phase A:** two PRs on AI-DEMO-Standalone (A1 standard text, A2 kit round 5), each with tests and an independent review, not merged.

**Done for Phase B, per lab:**
1. One draft PR from branch `feat/consumer-agent` against the lab's `main`, marked ready when items 2 to 6 hold.
2. The kit re-vendored byte for byte from the A2 merge commit, pins re-checked.
3. The lab opens on its **site** with the agent docked in a corner panel; **Expand** gives the full-page chat; **Show details** gives today's agent + evidence page on the same run; **Consumer view** returns.
4. Full test suite green, counts pasted in the PR; e2e green; ui-patterns, gitleaks and forbidden-strings green.
5. Section 5's browser checklist done in Mock, light and dark, 1600px and 375px; screenshots read by you.
6. The lab's row updated in `~/Development/UI-STANDARD-STATUS.md` and in the tracker. Not merged.

**All at once (owner):** every Phase B PR is opened in the same wave, from the same A2 commit, so the fleet changes in one step. The owner merges them; then one meta PR bumps every submodule pin together (Claude, after the last lab merges).

### 0a. Owner decisions needed before G2 (recommendation first)

- **D1, which labs.** Recommended: the **three labs that finished the Agent + Evidence sweep** (they carry the criteria 24 to 26 kit: Show each step, Start over, float): `poppy-demo-LAB`, `hitl-mfa-lab-LAB`, `pingair-agent-governance-LAB`. The five sweep labs still blocked (`agent-session-guard-LAB`, `cedar-in-privilege-LAB`, `jit-lab-LAB`, `mcp-elicitation-LAB`, `verify-transactions-LAB`) take the consumer UI inside their own sweep PR, from the A2 commit, instead of the older kit. Alternative: hold the wave until those five are through.
- **D2, a site for every lab.** Recommended: yes. Each lab gets a small home page for its brand and vertical (section 2, B3), filled only with prompts from its own What to type list. Alternative: labs with no natural "site" open on the full-page chat (the site step is skipped).
- **D3, PR #101.** Recommended: it stays a draft as the reference and is closed when pingair-agent-governance's Phase B PR lands (that PR re-vendors the kit and replaces the lab-local copies #101 added).

## 1. Rules that never bend

Repeat these to any subagent you start.

1. **One worktree per lab, never the shared checkout.** `git -C <lab checkout> fetch origin`, then `git -C <lab checkout> worktree add <path> -b feat/consumer-agent origin/main`. In the lab checkout you only run `fetch` and `worktree add`. Never edit `~/Development/AI-DEMO-Standalone` or its `standalone/<lab>` folders.
2. **GitHub account `curtismu7` only.** Run `gh auth status | grep Active` before any push. If it is not `curtismu7`, run `gh auth switch --user curtismu7`. Take the repo name from `git remote get-url origin`, not from the folder (pingair-agent-governance's folder is still `aeroguard-agent-governance-LAB` in places).
3. **Commit identity:** `git -c user.name=curtismu7 -c user.email=49688644+curtismu7@users.noreply.github.com commit -m "..."`.
4. **Stage files by name.** Never `git add -A` or `git add .`.
5. **Never** force-push, `git stash`, `pkill -f`, or kill a process by port. Stop only a process you started, by the PID you wrote down. `git fetch` and re-read the PR head right before every push.
6. **No AI attribution anywhere:** no `Co-Authored-By` trailer and no "Generated with ..." line, in commits, PR bodies, comments or files.
7. **Mock only, isolated.** Every test run, server and browser run: `T=$(mktemp -d); HOME=$T STANDALONE_ENV=$T/none.env <command>`. Read `GET /api/info` first from a server you started; it must say `source: mock`. Never switch a lab to Real and never call a tenant.
8. **Heavy work goes to the MacBook Air:** `air-test <worktree> -- <command>`. It syncs only tracked files, so `git add` new files first. On exit 3, run locally one heavy command at a time and say so in the PR.
9. **Never rebuild, restart or stop a container you did not start.** Docker is OrbStack only. Rebuilding a lab after merge is the owner's step, through the Demo Shelf.
10. **Never merge.** Never touch a worktree, branch or uncommitted file you did not create.
11. **Screenshots, logs, diffs and drafts go in `$TMPDIR`**, never in the repo.
12. **Status file:** update the lab's row in `~/Development/UI-STANDARD-STATUS.md` whenever its status changes. It is a loose file: edit it directly and never delete another agent's row or note.
13. **Credentials:** if you create or find one, never print it. Queue it with `BW_QUEUE_AGENT="<your name>" ~/.local/bin/bw-queue add --item "<System> - <purpose> (<user>)" --username <U> --uri <URL> --note "<where it lives>" --source env-file|k8s-secret|k8s-configmap --check`, and name the item in your report.
14. **Privilege names (rulebook rule 28):** this work renames and creates no Privilege object. If a change seems to need one, it is `BLOCKED: owner`.
15. **Never edit a vendored copy.** Phase B copies `shared/agent-run` from the A2 merge commit and re-pins. A change the kit needs goes into `shared/` through its own PR (write `BLOCKED: kit` and stop that step).
16. **Read before you build:** `~/Development/STANDALONE-RULES.md`, the lab's `CLAUDE.md`, this page, `shared/agent-run/README.md`, and `docs/specs/2026-11-29-final-ui-standard.md`. Use the skills that apply (`standalone-demo`, `webapp-testing`, `verification-before-completion`).
17. **Edit the tracker only through** `~/Development/agent-ui-sweep-tracker-edit.sh <python-file>` (the python file names the tracker path itself).

### 1a. If you run in opencode (Kimi)

opencode does not load `~/.claude/CLAUDE.md` or Claude Code skills, and Claude sessions cannot see you. So:

1. **Skills:** read the skill files directly and follow them: `~/.claude/skills/standalone-demo/SKILL.md`, `~/.claude/skills/webapp-testing/SKILL.md`, `~/.claude/skills/verification-before-completion/SKILL.md`.
2. **Rules:** section 1 is the whole rule set for you. Repeat it to any subagent you start.
3. **Worktrees** go at the path this page names, never under `$TMPDIR/opencode/`.
4. **Independent review:** start the opencode `reviewer` subagent (`~/.config/opencode/agents/reviewer.md`, read-only) with the full path of the saved diff and this page, never your summary. Put its verdict in the PR. A Claude session also reviews every Kimi PR.

## 2. The work

### What the visitor gets (the standard, in one paragraph)

The page opens like a consumer product. The lab's **site** (its brand, two or three things a customer would do, and an "Ask the assistant" button) has the agent docked in a **corner panel**. The agent looks and behaves like a consumer assistant (ChatGPT, Gemini, Muse). It greets the visitor by name, offers three suggestions, shows the **dancing red Ping mark** as its avatar while it works, then answers in plain words. It never shows step lists, outcome tags or "N steps hidden" unless the visitor turns on **Show each step**, and that switch starts **off**. **Expand** opens the same agent on a full page. **Show details** opens today's agent + evidence page (five views, step detail, everything from criteria 24 to 28) on the **same conversation and the same run**, with nothing run again. **Consumer view** goes back. There is **one agent**: one `AgentColumn`, one conversation, one run state, and the consumer look is a skin plus a different page around it. Light and dark are one setting, and the details page follows it. A **reload keeps the conversation**. In Mock the last run is rebuilt so the evidence is there; in Real nothing runs again.

### Reference build (read it, do not copy it blind)

curtismu7/pingair-agent-governance-LAB PR #101, branch `mock/clean-first`. Its lab-local files are the prototype of what Phase A moves into the kit:

| Reference file (PR #101) | Becomes (Phase A, `shared/agent-run/`) |
|---|---|
| `web/src/clean/Consumer.jsx` (`ThemeSwitch`, `ConsumerBar`, `ConsumerStarter`) | `Consumer.jsx` |
| `web/src/clean/Site.jsx` (airline home + corner panel + launcher) | `SiteHome.jsx`, generic, driven by the lab's `site` object (B3) |
| `web/src/clean/consumer.css` (`.ca` skin, `.site*`, panel, Ping avatar, `ca-back`) | `consumer.css` |
| `web/src/components/Turn.jsx` (`stepsNode`, `thinking`, avatar mark, restored reply) | `DefaultTurn` in `AgentColumn.jsx` gains the same |
| `web/src/resume.js` (+ reply text) and App.jsx's Mock rebuild | `chatResume.js` (text-only store) + a lab `rebuild` callback |
| App.jsx `clean` / `look` / `panelOpen` state, `aag-view` memory, `VITE_START_VIEW` | `useStartView.js` |

### Phase A (one Claude agent; AI-DEMO-Standalone; two PRs)

**A1. The standard text (docs PR).** In `docs/specs/2026-11-29-final-ui-standard.md`, add **criterion 29, "Consumer first, one agent"**: the paragraph above as the rule, plus these checkable lines:
- the page opens on the site (or, per D2, the full-page chat), never on the details page, unless `VITE_START_VIEW=details` is set for that lab;
- one `AgentColumn` element serves every view, and switching views never re-runs, re-mounts the run state or loses the conversation;
- Show each step starts off everywhere (it replaces criterion 25's "on where there is no evidence column"); Story and takes still turn it on while they run;
- with the steps off, a turn shows only the dancing Ping mark and "Working on it…" until the run has been revealed, then the answer; no outcome tag, Now/Done line, narrowed tag or hidden-steps note in the consumer views (the details page keeps them);
- the agent's avatar is the official Ping mark (`branding/ping-logo.png`), and it dances only while that turn works (still under reduced motion);
- every site button sends a prompt that exists in the lab's What to type list, and a missing prompt hides its button;
- the details header has **Consumer view** in the accent colour; the site, the full page and the details page share one light/dark setting;
- a reload keeps the conversation as shown text only (never a run, a token or a request); Mock rebuilds the last run in place; Real never re-runs a turn and never reopens a hold.
Add a change-log line at the top, a §5 pointer to the reference PR, and update `docs/final-ui-standard/BUILD-MAP.md`. Spec only: no lab is held to 29 until A2 merges.

**A2. Kit round 5 (code PR, `shared/agent-run/`).** Build these, each with tests beside them, then re-pin `agent-run.sha256` (every line, not `tail -n +2`):
1. `Consumer.jsx`: `ThemeSwitch`, `ConsumerBar({ brand, modeLabel, theme, onTheme, onDetails, onShrink })`, `ConsumerStarter({ user, prompts, onPick, busy, greeting })`.
2. `SiteHome.jsx`: `SiteHome({ site, brand, user, prompts, busy, modeLabel, theme, onTheme, onAsk, onDetails, onExpand, open, onOpen, children })`. It shows nothing a lab does not pass, it hides any button whose prompt is not in `prompts`, the panel keeps clear of the header (`height: min(680px, 100dvh - 104px)`), the panel goes full screen below 600px, and there is a launcher when the panel is closed.
3. `consumer.css`: the `.ca` skin scoped to `[data-view="clean" | "panel" | "details"]`, tokens only (both themes), and the details-header `.shell-bar .tbtn.ca-back`.
4. `AgentColumn.jsx`: Show each step defaults to **false** everywhere; `agent.mark` (default: the Ping mark image) is the avatar in the header and on every turn; `DefaultTurn` shows `TurnSteps` only when the steps are on, and when they are off and `t.working` is set it shows the dancing mark and "Working on it…" and holds the reply back. `renderTurn(t, { showSteps })` is unchanged.
5. `useStartView.js`: `useStartView(labId)` returns `[view, setView]` for `"site" | "full" | "details"`. `?details=1` opens details and `?full=1` the full page; otherwise it uses the tab's memory (`labKey("view", labId)` in sessionStorage), then `import.meta.env.VITE_START_VIEW`, then `"site"`.
6. `chatResume.js`: `saveChat(labId, turns)` / `loadChat(labId)` store only `said`, the reply **text** already shown, status, outcome word and use-case id, field by field, capped (30 turns, 32 KB). Never a run, hop, token or header (test with a JWT-shaped string). The lab passes `rebuild(turn)` for Mock; the kit never calls it in Real or for a held outcome.
7. README: a "Consumer first (criterion 29)" section with the wiring below.

Close these known gaps from the reference while you are in the kit: the pop-out agent window does not carry the `.ca` skin; once, a new tab showed Show each step on while its stored value was off (find the cause, or prove the default write happens before the column reads it); the mode notice opens over the first Show details of each session (keep it, since it is the lab's safety notice, but it must not hide the Consumer view button).

### Phase B (every lab at once; one PR per lab)

Claim your row in tracker section 4c (create it in Phase A with one row per D1 lab). Clash check first: if the lab has an open PR touching `web/src/App.jsx`, `web/src/agent-run/` or its header, write `BLOCKED: in flight, PR #N` and stop.

**B1. Re-vendor.** Copy `shared/agent-run/` from the A2 merge commit, byte for byte, and check every pin. Copy `branding/ping-logo.png` to `web/public/branding/` if it is missing. Delete any lab CSS that styles `.agentcol`, `.turn`, `.composer` or `.ca` (the kit's sheet must win).

**B2. One agent, three views.** In `App.jsx`, build the agent element **once** (`const agentEl = <AgentColumn … />`) and the layout props once. Then:
- `view === "site"`: `<SiteHome …><div className="ca" data-view="panel"><AgentRunLayout {...layoutProps} agent={agentEl} evidence={null} /></div></SiteHome>`
- `view === "full"`: `<ConsumerBar … onShrink={() => setView("site")} /><div className="ca" data-view="clean"><AgentRunLayout {...layoutProps} agent={agentEl} evidence={null} /></div>`
- `view === "details"`: today's page, wrapped in `<div className="ca" data-view="details" style={{ display: "contents" }}>`, with a **Consumer view** button (`className="tbtn ca-back"`) in the header that sets the view back to the last consumer look.
Sign-in dialogs, approval phones and other overlays render in every view. The starter: `ConsumerStarter` in the consumer views; the lab's own starter (if it has one) on the details page.

**B3. The site.** Add `web/src/site.js` exporting the lab's `site` object: `{ nav: [{ label, prompt }], hero: { title, blurb }, cards: [{ id, title, sub, price?, cta, prompt }], section, fine }`. Take every `prompt` **verbatim from the lab's What to type list** and the brand from `shared/brand` through the lab's cast (PingAir for the airline vertical, never "Ping Air", flights `PGA###`). Use at most two nav items and three cards, and say "made up for this lab" in `fine` wherever a price or account figure appears. If the lab's vertical has no natural home page and D2 says skip, open on `"full"` and write `PARKED: no site (D2)`.

**B4. The turn.** Labs on `DefaultTurn` get B4 from the kit and set `working: t.status === "running" || (t is newest && live.playing)` on each turn. A lab with its own `renderTurn` (pingair-agent-governance) passes `stepsNode` only when `showSteps` is on, passes `thinking`, and uses `agent.mark`. Port it from PR #101's `Turn.jsx`.

**B5. Keep the chat on reload.** Save with `saveChat(LAB_ID, turns)` on every change and load with `loadChat(LAB_ID)` before the first render. Pass `rebuild(turn)`, which re-runs that use case **in place**: it patches the same turn id, adds no new turn and opens no phone. A lab whose own resume store already exists (pingair-agent-governance's `resume.js`) keeps it and adds the reply text, as PR #101 does.

**B6. Tests (before the code they cover).** In `web/vite.config.js` set `test.env.VITE_START_VIEW = "details"` (the existing suites test the details page), and in the e2e's context init script set the view key to `details` only when empty. Add these tests, each one failing without its change:
- the site loads with the panel, and a site button sends exactly its prompt;
- Expand and back, Show details and Consumer view keep the same turns, and make no new run POST;
- with Show each step off, a finished turn has no steps, tag or Now line in the consumer views, and the mark is `is-working` only while running;
- a reload restores the chat (text only, with no JWT-shaped string in storage); Mock rebuilds once; **Real posts nothing**;
- a "typed text stays inert" check looks for the injected element (`img[src="x"]`), not any `img` (the avatar is an `img`).

## 3. Privilege doors and Real mode

N/A: this work touches no Privilege door and stays in Mock. In your report, list every door the lab uses, so the owner can run `~/Development/AI-DEMO2/scripts/gw-policy-check.sh <door>` before the first Real take. Do not run it yourself.

Out of scope here: **Polaris writing the agent's reply in Real** (owner decision 2026-12-07). It has its own spec and handoff. Do not add any LLM call in this work.

## 4. Checks before you say done (paste the output)

```
air-test <worktree> -- npm test          # server + web + scripts; counts in the PR
air-test <worktree> -- npm run e2e
<the lab's ui-patterns / conformance check>, gitleaks, forbidden-strings (CI runs them; paste the CI result too)
```

If server tests fail only locally with "offline" where "live" was expected, or with a 30 s timeout, check the fixed test ports (7831 to 7833) for another running lab before you suspect the code: `lsof -nP -iTCP:<port> -sTCP:LISTEN`. Do not stop that lab (rule 9). Rely on CI, and say so.

## 5. Browser proof (a 200 is not proof)

Use `https://local.ping-devops.com:8443/<lab>/` through the shared lab-proxy if your copy is the one it serves. Otherwise use your own isolated server, reached by hostname through a TLS front, and write down the env the lab needs behind any proxy that is not the shelf (section 7). Mock badge confirmed before every send. Light and dark, 1600px and 375px:

1. The site loads, and the panel sits below the header (Mock badge, Dark mode and Show details visible at 734px high).
2. A site card sends its prompt into the panel: the dancing mark, then the answer, with no steps or tags.
3. Show each step on: the steps appear inside the reply. Switch it off again. Start over clears.
4. Expand to the full page, then Back to site: same conversation.
5. Show details: the same run, already complete (banner, step count, five views), nothing re-runs. Consumer view returns to the look you left.
6. Dark mode on the site carries to the panel, the full page and the details page.
7. Reload: the conversation is back, and Show details has the evidence (Mock).
8. Close the panel, then the launcher reopens it with the conversation.
9. 375px: the panel is full screen and its close button reachable; no sideways scroll.
10. No console errors.

## 6. Stop here and report

Do not merge, create repos, shelf entries, proxy routes, submodule bumps or releases. Report: the PR link(s), test counts, the checks' output, screenshot paths, every `BLOCKED` and `PARKED` item, any credential queued, and the doors the owner should check with `gw-policy-check.sh`.

## 7. Traps already hit in this family

- **Two agent codes.** The first prototype had a separate consumer agent component; the owner rejected it ("we do not have 2 agent code to maintain"). One `AgentColumn`, skinned.
- **Steps after the answer.** Rendering the steps as a separate list item put them under the reply. They go inside the reply (`stepsNode` at the top of `.turn__body`).
- **Composer floating mid-page** in the full-page view: the column needs the page height (`.ca-page .ca .work { min-height: calc(100dvh - 80px) }`).
- **Panel over the header** on a short window: cap the panel at `100dvh - 104px`.
- **Header button styles lose** to `.shell-bar .tbtn`: match that specificity (`.shell-bar .tbtn.ca-back`).
- **Steps default:** the kit reads its stored choice in its own `useState`. A lab that writes the default must do it before the column mounts (App's `useState` initializer), or the first tab load can still show the old default.
- **"A plain reload starts fresh"** tests and e2e flows assume no resume: update them to the new rule, never delete them; keep the Real-never-re-runs test.
- **Tests boot the details page.** Without `VITE_START_VIEW=details` in the test config, about 170 web tests fail at once, each looking for a details-only test id. That is the start view, not a regression.
- **Behind a proxy other than the shelf** the lab refuses writes: it needs `LAB_ALLOWED_HOSTS=<host>`, a `Host $http_host` header (with the port), and `SHELF_URL=<that proxy's origin>`. Otherwise you get "writes must be same-origin" or "Mock sign-in refused behind a proxy".
- **A refused turn kept by resume** looks like a bug after the env is fixed: use Start over.
- **Test ports 7831 to 7833** are taken on the owner's Mac by `agent-identity-academy` and `pingair-airline` (section 4).
- **The brand is PingAir**, from `shared/brand`. Another session's "Ping Air" site (orange and navy, `PA101`, raw `**` in replies) is not the standard.
