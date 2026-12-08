# Handoff: the consumer-first agent becomes the UI standard, and every sweep lab moves to it at once (2026-12-07)

> **Do not build this page's layout. Current standard (owner, 2026-12-08):** every lab opens on the **Console**; **Show details** opens **Agent + Evidence** (`docs/specs/2026-12-08-console-then-details.md`). Where this page says otherwise about layout, the standard wins. The Real-mode, re-vendor (B1), recordings and checks sections still apply.

Written for: the building agents (Kimi Pro in opencode, GLM, or a Claude agent). You work alone and cannot ask questions. Where this page says "stop", write the question down as `BLOCKED: <question>`, change nothing more in that lab, and continue with the next step that does not depend on it.

**Owner:** curtismu7. Owner's words, 2026-12-07: "I need a handoff doc so that we can start to add this new interface to our UI standard and we can update the existing apps that were part of our sweep, to use this as the new UI. We want to update all apps at the same time." And: "make sure this is all reusable components, so any changes in the future are 1 update to 1 file. We may change the UI tomorrow."

**Tier 2.** Colleagues demo these labs. Tests come first, each PR carries the lab's full test output, an independent review of the diff, and nothing merges until the owner says "merge N".

**The contract:** the standard, `docs/specs/2026-12-07-consumer-first-standard.md` (criterion 29), then this page, plus the reference build in curtismu7/pingair-agent-governance-LAB **PR #101** (draft, branch `mock/clean-first`). Where the page and the reference disagree, the page wins, and you write `BLOCKED` with the difference.

## The prompt the owner pastes

```
Before you start, read /Users/cmuir/Development/AI-DEMO-Standalone/docs/HANDOFF-TEMPLATE.md (on main) and follow its section 1 (rules that never bend), 1a (opencode notes) and 3 (Privilege doors and the gateway policy check) as standing rules, on top of the handoff you are given; where they conflict, the handoff wins, and you write the conflict in your report.
Read docs/HANDOFF-2026-12-07-consumer-agent-ui.md on AI-DEMO-Standalone main. Check section 0's gates first: if a gate is not OPEN, report "BLOCKED: gate closed" and change nothing.
Phase A (shared kit + standard) is one Claude agent's job. Phase B is one PR per lab, all labs in parallel, each in its own worktree, after Phase A has merged.
Take the lab named in your claim row in ~/Development/AGENT-UI-SWEEP-TRACKER.md section 4c. Report the PR link, test counts, the checks' output, screenshot paths, every BLOCKED item and the line "Doors for the owner: <names, or none>".
You cannot ask questions: write BLOCKED with the question and continue with the next step that does not depend on it.
GitHub account curtismu7 only, no AI attribution, explicit staging, never force-push, never edit a vendored copy, your own runs Mock or stubbed, never merge. Real mode is mandatory: wire and stub-test the lab's Real path in every view (section 3). Tests first.
```

## 0. Gates and what "done" means

**Gates (all must be OPEN; the owner opens them in `~/Development/AGENT-UI-SWEEP-TRACKER.md`):**

| Gate | What | Status |
|---|---|---|
| G0 | The owner's rollout hold (2026-12-07, `~/Development/BUILD-PLAN-agent-evidence-2026-12-07.md` P0: "a light UI update lands in `shared/` first, or is ruled out"). The owner answered D4 in the Evidence session on 2026-12-07: this consumer UI **is** that update, and the hold lifts when Phase A merges | answered; lifts with G3 |
| G1 | Owner approves the look in PR #101 (and the standard file) (https://local.ping-devops.com:8447/ while it runs; screenshots in the PR) | **OPEN** (owner 2026-12-07: "merge 1067 and start Phase A") |
| G2 | Owner answers section 0a (D1 to D5) | **OPEN** (all answered 2026-12-07) |
| G3 | Phase A merged: the standard (A1) and kit round 6 (A2) on AI-DEMO-Standalone `main` | OPEN when both merge |

**Done for Phase A:** draft PRs on AI-DEMO-Standalone for A0 (tokens), A2 (kit round 6), 4b (top menu), A3 (`shared/recordings`) and A4 (auto Story), each with tests and an independent review, not merged. (A1, the standard text, merged in #1067.)

**Done for Phase B, per lab:**
1. One draft PR from branch `feat/consumer-agent` against the lab's `main`, marked ready when items 2 to 6 hold.
2. The kit re-vendored byte for byte from the A2 merge commit, pins re-checked.
3. The lab opens on its **site** with the agent docked in a corner panel; **Expand** gives the full-page chat; **Show details** gives today's agent + evidence page on the same run; **Consumer view** returns.
4. Full test suite green, counts pasted in the PR; e2e green; ui-patterns, gitleaks and forbidden-strings green.
5. Section 5's browser checklist done in Mock, light and dark, 1600px and 375px; screenshots read by you.
5a. **Real wired and stub-tested** in every view (section 3), with the PR's Real check section filled in; done only when the owner's live Real check passes or is waived.
6. The lab's row updated in `~/Development/UI-STANDARD-STATUS.md` and in the tracker. Not merged.

**All at once (owner):** every Phase B PR is opened in the same wave, from the same A2 commit, so the fleet changes in one step. The owner merges them; then one meta PR bumps every submodule pin together (Claude, after the last lab merges).

### 0a. Owner decisions needed before G2 (recommendation first)

- **D1, which labs move in Phase B.** **Answered** (owner, 2026-12-07): as recommended: the **three labs that finished the Agent + Evidence sweep** (they carry the criteria 24 to 26 kit: Show each step, Start over, float): `poppy-demo-LAB`, `hitl-mfa-lab-LAB`, `pingair-agent-governance-LAB`. The five sweep labs still blocked (`agent-session-guard-LAB`, `cedar-in-privilege-LAB`, `jit-lab-LAB`, `mcp-elicitation-LAB`, `verify-transactions-LAB`) take the consumer UI inside their own sweep PR, from the A2 commit, instead of the older kit.
- **D2, a site for every lab.** **Answered** (owner, 2026-12-07): yes, every lab gets a site. Each lab gets a small home page for its brand and vertical (section 2, B3), filled only with prompts from its own What to type list.
- **D4, is this the "light UI update" the build plan waits for (P0)?** **Answered yes** (owner, 2026-12-07, in the Evidence session). Phase A is P0; the three finished labs move in Phase B; every wave lab in the build plan (waves 1 to 5) re-vendors the kit from the A2 commit in its own wave PR, so it gets the consumer UI with no extra step. Then "all apps at once" means: one shared change, one re-vendor in every open PR.
- **D5, the corner panel and the planned control-panel slot (build plan P5, owner Q2).** **Answered** (owner, 2026-12-07, after the Evidence session's two-placement mock; relayed by that session): option 1. The P5 control panel sits in the agent column's dock, **above the suggestion chips and the composer**, so it moves with the chat into the corner panel, the full page and the pop-out. Start over never resets it; it clears only the chat and its history. A2 leaves that slot in the dock and builds no controls; P5 fills it.
- **D3, PR #101.** **Answered** (owner, 2026-12-07): it stays a draft as the reference and is closed when pingair-agent-governance's Phase B PR lands (that PR re-vendors the kit and replaces the lab-local copies #101 added).

## 1. Rules that never bend

Repeat these to any subagent you start.

1. **One worktree per lab, never the shared checkout.** `git -C <lab checkout> fetch origin`, then `git -C <lab checkout> worktree add <path> -b feat/consumer-agent origin/main`. In the lab checkout you only run `fetch` and `worktree add`. Never edit `~/Development/AI-DEMO-Standalone` or its `standalone/<lab>` folders.
2. **GitHub account `curtismu7` only.** Run `gh auth status | grep Active` before any push. If it is not `curtismu7`, run `gh auth switch --user curtismu7`. Take the repo name from `git remote get-url origin`, not from the folder (pingair-agent-governance's folder is still `aeroguard-agent-governance-LAB` in places).
3. **Commit identity:** `git -c user.name=curtismu7 -c user.email=49688644+curtismu7@users.noreply.github.com commit -m "..."`.
4. **Stage files by name.** Never `git add -A` or `git add .`.
5. **Never** force-push, `git stash`, `pkill -f`, or kill a process by port. Stop only a process you started, by the PID you wrote down. `git fetch` and re-read the PR head right before every push.
6. **No AI attribution anywhere:** no `Co-Authored-By` trailer and no "Generated with ..." line, in commits, PR bodies, comments or files.
7. **Your own runs are Mock or stubbed, isolated** (Real is still mandatory to wire and test with stubs: section 3). Every test run, server and browser run: `T=$(mktemp -d); HOME=$T STANDALONE_ENV=$T/none.env <command>`. Read `GET /api/info` first from a server you started; it must say `source: mock`. Never run a lab live in Real and never call a tenant (Real-mode tests with every upstream stubbed are required: section 3).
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

### 2a. One change, one file (owner rule for this work)

The UI may change tomorrow. Build it so that a change to any part of the consumer look is **one edit to one file in `shared/`**, then one mechanical re-vendor of the same folder into every lab (B1), with no edit in any lab. That means:

1. **Reuse before you build.** Every piece in the reuse table below that already exists in `shared/` is used as is. Never write a second header, theme control, spinner, brand string, sign-in dialog, phone or mode notice.
2. **Each concern lives in exactly one shared file**, named in the change table. Nothing that table lists is defined anywhere else, in a lab or in another shared file.
3. **A lab holds data only:** its `site` object (`web/src/site.js`), its cast and brand (from `shared/brand`), its prompt list, and **one** `<ConsumerViews>` element in `App.jsx` that hands the kit its data and handlers (the lab's agent, its details page, `site`, `rebuild`). The lab never composes the views, stores the chat, decides when a turn is working or which steps show: that logic is in the kit, so it changes in one file. No lab JSX, CSS or copy for the consumer look. No lab selector that starts with `.ca`, `.site`, `.agentcol`, `.turn`, `.composer`, `.shell-bar` or `.top-menu`. No lab copy of a shared component, even "temporarily".
4. **Words a visitor reads** ("Working on it…", "Show details", "Consumer view", "Ask the assistant", the greeting) live in the one shared file that draws them, and take a lab's override as a prop only where the table says so.
5. **Colours, sizes and motion are tokens** from the shared sheets (`final-ui.css` tokens, `agent-run.css`, `ping-spinner.css`). A hex value in a consumer rule is a defect.
6. **It is enforced, not hoped for.** A2 adds a check to the shared ui-patterns/conformance gate that fails a lab defining any rule-3 selector or shipping a file named like a shared consumer component outside its vendored folder, and the vendored folder's `sha256` pin catches any edit to a copy. The same check fails a lab file outside the vendored folder that uses `data-view`, `SiteHome`, `useStartView`, `saveChat`/`loadChat` or `sessionStorage` for the chat or view: only `ConsumerViews` and `useChatResume` may.

**Reuse table (existing shared pieces; use them, do not rebuild them):**

| Need | Use | Not |
|---|---|---|
| The header on every view (brand, nav, Mode, View menu, Sign in) | `shared/top-menu` `ShellBar` + `TopMenu` (criterion 28) | the reference's `ConsumerBar` |
| Light / dark (one setting for every view) | `TopMenu`'s **View** menu, "the one theme control" (criterion 28) | the reference's `ThemeSwitch` |
| Show details / Consumer view | `TopMenu`'s one allowlisted **extra** (`{ node, sheet }` so it stays reachable below 600px), neutral, never red (criterion 28) | a lab button styled `tbtn ca-back` |
| Site nav (My trips, Flight status, …) | `ShellBar`'s `nav` (items from the lab's `site.nav`) | a lab `<nav>` |
| The agent, its turns, Start over, Show each step, float, Now line, smart scroll | `shared/agent-run` `AgentColumn` + `AgentRunLayout` | any second agent component |
| Is the run still being revealed? | `useRevealedHops` (`live.playing`, `live.held`) | a lab timer |
| The dancing Ping mark | `shared/agent-run` `PingSpinner` + `ping-spinner.css` (its keyframes) | the reference's own `avatar__mark` animation rule |
| Steps inside a reply | `TurnSteps` | a lab step list |
| Names, brand, flight numbers | `shared/brand` through the lab's cast | literals in JSX |
| Mock/Real notice, sign-in, approval phone | `shared/mode-modal`, `shared/signin-dialog`, `shared/phone` | lab copies |
| The details page | `EvidenceColumn` and everything from criteria 24 to 28, unchanged | — |

**Change table (where tomorrow's change goes; each row is one file):**

| If the owner changes … | Edit only | Then |
|---|---|---|
| the consumer skin (bubbles, spacing, avatar size, panel size and position, launcher) | `shared/agent-run/consumer.css` | fleet re-vendor |
| the site layout (hero, cards, trips strip, fine print) | `shared/agent-run/SiteHome.jsx` (markup) + `consumer.css` (look) | fleet re-vendor |
| what a lab's site says or which prompts it offers | that lab's `web/src/site.js` | that lab only |
| the greeting and the three suggestions | `shared/agent-run/ConsumerStarter.jsx` | fleet re-vendor |
| how a turn looks while working, or with steps off | `shared/agent-run/AgentColumn.jsx` (`DefaultTurn`) | fleet re-vendor |
| the Ping mark or its dance | `shared/agent-run/PingSpinner.jsx` / `ping-spinner.css` (already shared) | fleet re-vendor |
| the header, the theme control, the Show details / Consumer view control | `shared/top-menu/TopMenu.jsx` (already shared) | fleet re-vendor of `top-menu` |
| how the views fit together (site, panel, full page, details, the view switch, where the header and overlays go) | `shared/agent-run/ConsumerViews.jsx` | fleet re-vendor |
| which view a lab opens on, the view memory | `shared/agent-run/useStartView.js` (or one lab's `VITE_START_VIEW`) | fleet re-vendor |
| what a reload keeps, when Mock rebuilds | `shared/agent-run/chatResume.js` + `useChatResume.js` | fleet re-vendor |
| when a turn counts as working, which steps a custom turn gets | `shared/agent-run/AgentColumn.jsx` (passes `{ showSteps, thinking, stepsNode, mark }` to `renderTurn`) | fleet re-vendor |
| a colour or type size | the token in the shared sheet | fleet re-vendor |

**A future change, step by step:** one PR to the one shared file, with its test. Then the fleet re-vendor: every lab copies the folder from that merge commit in the same wave (B1 only, no lab code), and `node scripts/fleet-drift.mjs --json` lists any lab still on the old pin. If a change ever needs edits in several labs, the component is missing a prop: fix the shared component first.

### Reference build (read it, do not copy it blind)

curtismu7/pingair-agent-governance-LAB PR #101, branch `mock/clean-first`. Its lab-local files are the prototype of what Phase A moves into the kit:

| Reference file (PR #101) | Becomes (Phase A, `shared/agent-run/`) |
|---|---|
| `web/src/clean/Consumer.jsx` `ConsumerStarter` | `ConsumerStarter.jsx` |
| `web/src/clean/Consumer.jsx` `ThemeSwitch`, `ConsumerBar` | **dropped**: `ShellBar` + `TopMenu`'s View menu and extra (2a) |
| `web/src/clean/Site.jsx` (airline home + corner panel + launcher) | `SiteHome.jsx`, generic, driven by the lab's `site` object (B3) |
| `web/src/clean/consumer.css` (`.ca` skin, `.site*`, panel, Ping avatar, `ca-back`) | `consumer.css` |
| `web/src/components/Turn.jsx` (`stepsNode`, `thinking`, avatar mark, restored reply) | `DefaultTurn` in `AgentColumn.jsx` gains the same, and `AgentColumn` computes `thinking` and `stepsNode` for a lab's `renderTurn` |
| `web/src/resume.js` (+ reply text) and App.jsx's Mock rebuild effect | `chatResume.js` (text-only store) + `useChatResume.js` (save, load, the Mock-only rebuild) + a lab `rebuild` callback |
| App.jsx `clean` / `look` / `panelOpen` state, `aag-view` memory, `VITE_START_VIEW` | `useStartView.js` |
| App.jsx's three-view composition (the `look`/`clean` branches, `data-view` wrappers, the panel, the view-switch button) | `ConsumerViews.jsx` |

### Phase A (Claude agents; AI-DEMO-Standalone; five code PRs, in this order: A0, A2, 4b, A3, A4)

**A0. Tokens first (the "one file" rule fails without it).** The readiness audit (`~/Development/LIGHT-UPDATE-READINESS-2026-12-07.md`) found that a shared **colour** change reaches 16 of 19 converted labs, but a **type size, radius or spacing** change reaches none: `shared/standalone-ui.css` hard-codes 22 font sizes and 14 radii, and the kit CSS has about 150 literal values. Convert the shared sheet and the kit sheets (`agent-run.css`, `ping-spinner.css`, `top-menu.css`, the evidence and story sheets) to `--fs-*`, `--r-*` and `--s-*`, values unchanged, with a test that compares computed styles before and after. Add the audit's "token reach" rule to `scripts/check-ui-patterns.mjs`, advisory first, with a count per lab. The lab-side codemod (exact token values to `var(...)`) belongs to each lab's Phase B PR.

**A1. The standard text: written.** `docs/specs/2026-12-07-consumer-first-standard.md` holds the rules (29.1 to 29.11), the reuse table and the one-change-one-file table. Criterion 29 in `docs/specs/2026-11-29-final-ui-standard.md` points at it, and criterion 25's old default is marked superseded. Both land in this handoff's PR. A Phase A agent only updates `docs/final-ui-standard/BUILD-MAP.md` and adds a §5 pointer to #101.

**A2. Kit round 6 (code PR, `shared/agent-run/`; follow 2a).** The consumer pieces live **in `shared/agent-run`** (one folder, one pin file, one re-vendor; the agent and its consumer look change together), unless the Evidence session's answer recorded in the tracker says a separate `shared/consumer` folder. Build these, each with tests beside them, then re-pin `agent-run.sha256` (every line, not `tail -n +2`):
1. `ConsumerStarter.jsx`: `ConsumerStarter({ user, prompts, onPick, busy, greeting? })`, the greeting and three suggestions (the words live here; `greeting` is the one override).
2. `SiteHome.jsx`: `SiteHome({ site, user, prompts, busy, onAsk, onExpand, open, onOpen, children })`: the hero, cards and trips strip **below** the lab's `ShellBar`, plus the corner panel and the launcher. It draws no header and no theme control (2a). The page-scroll gesture (criterion 27) keeps working over the panel and the launcher: trap no wheel or pointer events there. Its content is the lab's `site` data; the layout is shared (rule 2a.2). It shows nothing a lab does not pass, and it hides any button whose prompt is not in `prompts`. The panel keeps clear of the header (`height: min(680px, 100dvh - 104px)`), goes full screen below 600px, and there is a launcher when it is closed.
3. `consumer.css`: the only stylesheet for the consumer look (the tokens come from `shared/standalone-ui.css`, vendored byte for byte; ui-patterns V1 fails a lab whose copy differs): the `.ca` skin scoped to `[data-view="clean" | "panel" | "details"]`, the `.site*` rules and the panel. Tokens only, in both themes; the avatar's dance reuses `ping-spinner.css`'s keyframes.
4. `AgentColumn.jsx`: Show each step defaults to **false** everywhere. The avatar in the header and on every turn is the Ping mark (`PingSpinner`'s image: still when idle, dancing via `ping-spinner.css` while the turn works). `DefaultTurn` **already** shows the mark and "Working on it…" for `working: true` (criterion 21, #1048/#1049): keep that code. Extend it so that with the steps off `TurnSteps` is not drawn and the reply waits until the reveal ends, using the `useRevealedHops` state the kit already exposes (never a lab timer). `renderTurn(t, { showSteps })` and the turn `extra` stay, so a lab-owned reply card (build plan Q4: hostile-a2a, hostile-mcp, no-tool-no-promise, jev-lab) still works, in the consumer views too.
4b. `shared/top-menu` (its own small PR, same wave): `TopMenu` accepts the consumer view switch as its allowlisted extra (`{ node, sheet }`), labelled "Show details" on the consumer views and "Consumer view" on the details page, a **neutral** control (criterion 28 bans red in the bar); no new header.
5. `useStartView.js`: `useStartView(labId)` returns `[view, setView]` for `"site" | "full" | "details"`. `?details=1` opens details and `?full=1` the full page; otherwise it uses the tab's memory (`labKey("view", labId)` in sessionStorage), then `import.meta.env.VITE_START_VIEW`, then `"site"`.
6. `chatResume.js`: `saveChat(labId, turns)` / `loadChat(labId)` / `clearChat(labId)` store only `said`, the reply **text** already shown, status, outcome word and use-case id, field by field, capped (30 turns, 32 KB). Never a run, hop, token or header (test with a JWT-shaped string). The lab passes `rebuild(turn)` for Mock; the kit never calls it in Real or for a held outcome. **Start over calls `clearChat`** (criterion 25: it already clears the server-side history), and a load never restores a docked hold or a `working: true` turn (stored as done, without an outcome).
7. README: a "Consumer first (criterion 29)" section with the wiring below and section 2a's change table.
8. The 2a rule-6 check in the shared ui-patterns/conformance gate, with a test that a lab-defined `.ca` rule, a lab copy of `SiteHome.jsx` and a lab `data-view` wrapper all fail it.
9. `ConsumerViews.jsx`: `ConsumerViews({ labId, site, user, prompts, shellBar, agent, layoutProps, details, overlays })`. It calls `useStartView`, draws the one `ShellBar` (with `site.nav` on the consumer views and the view switch as the extra), and renders the site with the panel, the full page or `details` (the lab's Agent + Evidence page as an element). `agent` is built once and placed in every view, so the run never re-mounts. `overlays` (sign-in, phone, mode notice) render in every view. A change to how the views fit together is a change to this file only.
10. `useChatResume.js`: `useChatResume({ labId, turns, setTurns, mode, rebuild })` loads before the first render, saves on change, clears on Start over, and calls `rebuild(turn)` once, in Mock only, for the last restored turn that is not a hold or a handoff. Labs never call `saveChat`/`loadChat` themselves.
11. `AgentColumn` owns the turn's working state: it marks the newest turn working while its run is pending or `useRevealedHops` is still playing, and passes `renderTurn(t, { showSteps, thinking, stepsNode, mark })`, so a custom turn renders those values and computes none of them.
12. **Proof of one change, one file (acceptance for A2).** In a scratch branch, change one value in `consumer.css`, one line of the greeting in `ConsumerStarter.jsx` and the panel/full order in `ConsumerViews.jsx`; re-vendor the three D1 labs with `revendor-all.mjs`; paste `git diff --stat` for each lab showing changes **only** inside its vendored `agent-run/` folder and pin file. Any other changed lab file means a prop is missing: fix the kit and repeat.

Criterion 26's text is being updated to Q1 in draft meta PR #1068 (docs only); write criterion 29 against that text. Keep criteria 20 and 26 as they are on the details page: Full screen still reaches every evidence view, and the evidence column is exactly the shared five views (owner Q1, 2026-12-07; lab extras go to a lab tab such as "Run file", `stepExtra` is gone, #1056).

Close these known gaps from the reference while you are in the kit: the pop-out agent window does not carry the `.ca` skin; once, a new tab showed Show each step on while its stored value was off (find the cause, or prove the default write happens before the column reads it); the mode notice opens over the first Show details of each session (keep it, since it is the lab's safety notice, but it must not hide the Consumer view button).

**A3. Recorded Real runs (`shared/recordings/`, its own PR after A2; spec `docs/specs/2026-12-07-recorded-real-runs.md`, merged in #1072, owner decisions 1 to 6 binding).** Mock replays a scrubbed, committed recording of a Real run when one matches the use case and its parameters, and otherwise keeps its made-up data. Build, tests first, the shared folder the spec's Design table lists, vendored byte for byte with `recordings.sha256`:
1. `scrub.mjs`: the allow-list scrubber. It re-issues each JWT (allow-listed claims, `kid: recorded`, signature `recorded-not-valid`), maps emails and names to the cast persona, UUIDs to `00000000-0000-4000-8000-00000000000N`, and hosts, IPs and session ids to placeholders, with one stable fake per value. It stores times relative to the run's start, and runs `redact` (`shared/hop-detail`) on the rest. It **fails closed** on any leftover `eyJ`, non-placeholder UUID, email outside the cast, Real host or forbidden string.
2. `capture.mjs`: holds the last Real run's raw hops **in memory only** (never on disk, never logged; cleared by Start over and on restart), and the handler for `POST /api/recordings/capture { useCase }`. It returns the scrubbed file as a download and writes nothing; in Mock and hosted it returns 404.
3. `replay.mjs`: loads and validates `recordings/*.json` (`format: "recording/1"`) and gives Mock the recorded run for an exact `(useCase, params)` match, else `null`. It ignores a recording whose `labVersion` differs **or whose `recordedAt` is more than 90 days old**, and gives the doctor the reason. From day 76 it warns "expires in N days" (a warning, never a CI failure). `MOCK_RECORDINGS=off` turns it off.
4. `check-recordings.mjs`: the CI scan (the same fail-closed rules plus the age warning), added to meta CI and to the lab CI template.
5. `RecordingBadge.jsx` + CSS (tokens only): "Recorded from Real, <date>" on the details page's evidence and step detail. It never appears in the consumer views (29.6). Recorded hops carry `source: "recorded"` and `recordedAt`.
6. The Mock line in `shared/mode-modal` becomes "Nothing on this page reaches a real system. Some runs replay a scrubbed recording of a real one." Flag the wording for the owner in the PR.
7. Tests: the spec's acceptance criteria 1, 2 and 4, plus the age rule with an injected clock (89 days replays, 91 days falls back with the reason, 80 days replays with the warning).

A3 records nothing itself: no Real run, no tenant call, no committed recording. The first recordings come from the owner's live capture (spec criterion 6), after the owner's go.

**A4. Auto Story (`shared/story/`, plus a `story` prop in `shared/agent-run/ConsumerViews.jsx`; its own PR after A2 and 4b; spec `docs/specs/2026-12-07-auto-story.md`, owner decisions 1 to 5 binding).** Every lab on the kit gets Story from its data and its run, with no lab code. Build, tests first:
1. `autoScript.js`: the walk (opening slide with rule 29's header; the first prompt in the consumer view, then Show details; one bubble per hop on the details page, grouped into chapters by system; the verdict slide; prompts 2 and 3 on details, one bubble per system; the close slide), with stable step keys. Prompt choice: one `allowed`, one `narrowed`/`held`, one `refused`, in list order, hand-offs skipped.
2. `storyPhrases.js`: the words per hop kind and verdict, filled only from fields the hop carries, with a generic phrase for an unknown kind.
3. `autoHost.js` + `useAutoStory`: drives the page through `ConsumerViews` (view switches, prompt fill, Send, a hold's Approve/Deny in Mock Play only), reads the run through `runHops()`, restores the starting view on Exit.
4. Overrides: `story/captions.md` sections keyed by auto step keys replace words only; an unknown key fails.
5. The shared evidence views mark each step row with `data-hop-index` (Story's bubble targets).
6. The ui-patterns check flags a lab `storyScript.js`, `storyWiring.js`, `StoryRoot.jsx` or Story CSS.
7. The shared take tools read the generated script from `/api/story`.
8. Tests: the spec's acceptance criterion 1, with `unreadable()` over the fixture walks.

### Phase B (every lab at once; one PR per lab)

Claim your row in tracker section 4c (create it in Phase A with one row per D1 lab). Clash check first: if the lab has an open PR touching `web/src/App.jsx`, `web/src/agent-run/` or its header, write `BLOCKED: in flight, PR #N` and stop.

**B1. Re-vendor.** Copy `shared/agent-run/` (and `top-menu`, `evidence`, `standalone-ui.css`) from the A2 merge commit, byte for byte, with `node scripts/revendor-all.mjs` from that commit, and check every pin. `revendor-all.mjs` **skips a file the lab has edited**, and the copies are far behind (agent-run 36 commits, top-menu 34). For each edited copy the audit lists (pingair-agent-governance: `AgentColumn.jsx`, `TopMenu.jsx`, `PingSpinner.jsx`; poppy-demo: `TopMenu.jsx`; hitl-mfa-lab: `RunObservability.jsx`), diff it against its pinned original: a change the lab needs goes into `shared/` through its own PR first (`BLOCKED: kit` until it merges), anything else is dropped. Then copy. Never leave an edited copy (2a). Copy `branding/ping-logo.png` to `web/public/branding/` if it is missing. Delete any lab CSS that styles `.agentcol`, `.turn`, `.composer`, `.ca`, `.shell-bar` or `.top-menu*` (the kit's sheets must win). pingair-agent-governance: delete `web/src/layout.css`'s `.shell-bar .top-menu__signin-slot` rules (about line 41, `max-width: 12rem; flex-wrap: wrap`); they wrap Sign out onto a second line that hangs below the bar over the Workspace chip (owner asked 2026-12-07 why Sign out floats). Check Sign in, "Signed in as" and Sign out stay on the one row at 1600, 1280 and 900.

**B2. One agent, three views, one header: one element.** In `App.jsx`, build the agent element once (`const agentEl = <AgentColumn … />`) and render `<ConsumerViews labId={LAB_ID} site={site} user={user} prompts={prompts} shellBar={shellBarProps} agent={agentEl} layoutProps={layoutProps} details={<today's Agent + Evidence page>} overlays={…} />`. Nothing else: no `data-view` wrapper, no view state, no lab view-switch button. Where a lab needs something `ConsumerViews` cannot do, write `BLOCKED: kit` with the prop it needs; never compose the views by hand.

**B3. The site (data only, 2a rule 3).** Add `web/src/site.js` exporting the lab's `site` object: `{ nav: [{ label, prompt }], hero: { title, blurb }, cards: [{ id, title, sub, price?, cta, prompt }], section, fine }`. Take every `prompt` **verbatim from the lab's What to type list** and the brand from `shared/brand` through the lab's cast (PingAir for the airline vertical, never "Ping Air", flights `PGA###`). Use at most two nav items and three cards, and say "made up for this lab" in `fine` wherever a price or account figure appears. If the lab's vertical has no natural home page and D2 says skip, open on `"full"` and write `PARKED: no site (D2)`.

**B4. The turn.** Nothing to compute. Labs on `DefaultTurn` get it from the kit. A lab with its own `renderTurn` (pingair-agent-governance) uses the `{ showSteps, thinking, stepsNode, mark }` the kit passes and deletes its own copies of that logic; it keeps only its reply card.

**B5. Keep the chat on reload.** Call `useChatResume({ labId: LAB_ID, turns, setTurns, mode, rebuild })` and write `rebuild(turn)`, which re-runs that use case **in place** (same turn id, no new turn, no phone). A lab-owned resume store (pingair-agent-governance's `resume.js`) is **retired** in the same PR, not kept beside the kit's: its tests move to the kit's text-only rules.

**B6. Tests (before the code they cover).** In `web/vite.config.js` set `test.env.VITE_START_VIEW = "details"` (the existing suites test the details page), and in the e2e's context init script set the view key to `details` only when empty. Add these tests, each one failing without its change:
- the site loads with the panel, and a site button sends exactly its prompt;
- Expand and back, Show details and Consumer view keep the same turns, and make no new run POST;
- with Show each step off, a finished turn has no steps, tag or Now line in the consumer views, and the mark is `is-working` only while running;
- Start over clears the stored chat, and a reload after it starts empty; a reload never restores a hold or a working turn;
- a reload restores the chat (text only, with no JWT-shaped string in storage); Mock rebuilds once; **Real posts nothing**;
- every view renders the one `ShellBar` and no second header or theme control;
- a "typed text stays inert" check looks for the injected element (`img[src="x"]`), not any `img` (the avatar is an `img`).

**B7. Recorded runs (A3), wiring only.** Vendor `shared/recordings/` with the rest. The lab's Mock server asks `replay.mjs` first and falls back to its own made-up run; its Real server feeds `capture.mjs`. Mount the capture route, add `recordings/` (empty, with a `.gitkeep`), and put Save as recording (Real only) beside Save run on the details page. In the test config set `MOCK_RECORDINGS=off`, so goldens stay stable. Add one test with a fixture recording made **by the scrubber from a made-up raw run**, never a real one: the recorded hops show with the badge, and the outcome equals the made-up run's. Committing a real recording is a separate PR, after the owner's live capture, approved by any reviewer but its author (spec decision 5); never in this PR.

- **Mock text first (owner, 2026-12-07).** Before wiring capture, run `node shared/recordings/check-mock-text.mjs <lab dir>` and reword each flagged Mock label in the lab's files; never loosen `findLeaks`. For a video-pinned lab (poppy-demo), list each reworded on-screen string under "Video impact" in your report for the owner, and never re-record.

**B8. Auto Story (A4), data only.** Vendor the new `shared/story`. Add `site.story: { header, lead }`, and tag every prompt with its Mock outcome (`allowed`, `narrowed`, `held`, `refused`, `handoff`). A lab that has a hand-written Story (the 25): re-key each `captions.md` section to the auto step it describes, list every section that fits no step under "Dropped words" in the PR for the owner, and delete `storyScript.js`, `storyWiring.js`, `StoryRoot.jsx` and any Story CSS. Keep any published video as it is; its next take reads `/api/story` (re-recording needs the owner's go). Tests: Play for me reaches the end in Mock; the chosen prompts' outcomes match their tags; no bubble is skipped on the default run; overrides all match a step; `unreadable()` is empty. Walk it with `shared/story/tools/walk.py` at 1920×1080 and 1800×1169, light and dark, and read the screenshots.

## 3. Privilege doors and Real mode

**Real mode is mandatory (owner, 2026-12-07: "Make sure we are wiring real mode on the sweep as well. Its mandatory").** Every lab PR wires and tests its **Real** path through the new UI, not Mock only. Mock-only work is not done.
1. **Same UI, both modes.** In Real, the run shows in every view the PR touches (the site panel, the full page and the details page with the five evidence views), with Real hops, tokens redacted as the server already does (`hop-detail` `redact`), and the mode notice and badge reading REAL. Show details shows the same Real run; nothing re-runs.
2. **The Real-only rules hold:**
   - a reload never re-runs a Real turn, and a held or working turn is never restored (29.9);
   - Start over denies a held call first, with the product's own deny (criterion 25);
   - the recordings capture route exists only in Real (B7);
   - Story's Play for me never approves a hold in Real (B8);
   - the netguard allows only the lab's own Real hosts, and only during a Real run.
3. **Tested with stubs, never live by you.** Add Real-mode tests that drive the lab server with its upstreams stubbed (the lab's existing fake `fetch` or Real test harness; build one if the lab has none). Cover, where the lab has them:
   - an allowed, a refused and a held use case, each with the right outcome and Real hops whose tokens are redacted;
   - no unexpected host contacted;
   - one web render per view with `/api/info` stubbed to `source: real`.
   A test that passes in Mock and Real alike is not a Real test: it must fail if the Real branch is removed.
4. **Broken or missing Real is in scope.** If the lab's Real path does not work today, wire it. If it needs a tenant object, a door, a key or a credential that does not exist, do not create one: write `BLOCKED: owner, Real needs <object>` with the name it should have under `AI-DEMO2/privilege/NAMING-CONVENTION.md`, and finish the rest.
5. **The owner's live check closes it.** You never run live Real (no tenant, no MFA tap). In the PR, add a **Real check** section:
   - the doors (`Doors for the owner: ...`);
   - the `.env` variable **names** Real needs (never values);
   - the exact prompts to type;
   - the outcome each must give.
   The owner runs `~/Development/AI-DEMO2/scripts/gw-policy-check.sh <door>` and those prompts. The PR is not done until the owner reports the Real check passed, or waives it in the PR.

Privilege doors: you never call one. In your report, add the line `Doors for the owner: <names, or none>` (the sweep handoff's §2.5 wording, #1071), so the owner can run `~/Development/AI-DEMO2/scripts/gw-policy-check.sh <door>` before the first Real take. Do not run it yourself.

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

1. The site loads under the shared `ShellBar`, and the panel sits below it (Mode, View menu and Show details visible at 734px high).
2. A site card sends its prompt into the panel: the dancing mark, then the answer, with no steps or tags.
3. Show each step on: the steps appear inside the reply. Switch it off again. Start over clears.
4. Expand to the full page, then Back to site: same conversation.
5. Show details: the same run, already complete (banner, step count, five views), nothing re-runs. Consumer view returns to the look you left.
6. Theme set in the View menu on the site carries to the panel, the full page and the details page (there is no other theme control).
7. Reload: the conversation is back, and Show details has the evidence (Mock).
8. Close the panel, then the launcher reopens it with the conversation.
9. 375px: the panel is full screen and its close button reachable; no sideways scroll.
9b. The Ping mark is visible on the avatar (it hides itself when `web/public/branding/ping-logo.png` is missing, and jsdom tests do not catch that). The page-scroll gesture works with the pointer over the panel.
9c. Start over, then reload: the conversation stays empty.
10. No console errors.

## 6. Stop here and report

Do not merge, create repos, shelf entries, proxy routes, submodule bumps or releases. Report: the PR link(s), test counts, the checks' output, screenshot paths, every `BLOCKED` and `PARKED` item, any credential queued, and the line `Doors for the owner: <names, or none>`.

## 7. Traps already hit in this family

- **A second header and theme control.** The reference (PR #101) drew its own consumer bar and a Dark mode switch. That breaks criterion 28 (one header, the View menu is the one theme control) and 2a. Use `ShellBar` + `TopMenu`.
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
- **Evidence sizes moved (meta #1070, 1930f2e5):** the Sequence view's arrowheads are a fixed pixel size, ROW 62 and TOP 86. B1 picks this up with the `evidence` re-vendor; re-take any Sequence screenshot or golden that measured the old sizes, and never patch the lab copy to match an old picture.
- **Edited vendored copies are skipped silently** by `revendor-all.mjs`; check `node scripts/fleet-drift.mjs --json` after every re-vendor: a lab that still reports an edited or old copy is not done.
- **Type, radius and spacing are not tokens yet** (audit, 2026-12-07). Until A0 merges, a "one file" change to them is a promise the kit cannot keep.
- **The brand is PingAir**, from `shared/brand`. Another session's "Ping Air" site (orange and navy, `PA101`, raw `**` in replies) is not the standard.
