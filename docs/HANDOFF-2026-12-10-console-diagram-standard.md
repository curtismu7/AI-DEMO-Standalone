# Handoff: the new Console diagram standard in the shared kit, then every Console lab (2026-12-10)

Written for: the building agent (Kimi Pro, GLM or a Claude agent). You work alone and cannot ask questions. Where this page says "stop", write the question down as `BLOCKED: <question>`, change nothing more in that lab, and continue with the next step that does not depend on it.

**Owner:** curtismu7. Owner's words, 2026-12-10: "this is the new standard for all console Diagrams. Going to update all the existing console UI implementations." The rest of the owner's words are quoted in the spec.

**Tier 2.** Colleagues present these Consoles: tests first, the lab's local gate pasted in the PR, an independent review of the diff, merge only when the owner says "merge N".

**The contract:** `docs/specs/2026-12-10-console-diagram-standard.md` and `docs/specs/2026-12-10-console-presenter-guidance.md` (owner, 2026-12-10: "all 3": labelled presets, a Talk track toggle, the result card on the Console) (on AI-DEMO-Standalone `main`), with the visual reference `docs/console-diagram-standard/mock.html`, `light.png` and `dark.png`. Where this page and the spec disagree, the spec wins, and you write BLOCKED.

## The prompt the owner pastes

```
Read /Users/cmuir/Development/AI-DEMO-Standalone/docs/HANDOFF-2026-12-10-console-diagram-standard.md from AI-DEMO-Standalone origin/main (git -C /Users/cmuir/Development/AI-DEMO-Standalone fetch origin; git -C /Users/cmuir/Development/AI-DEMO-Standalone show origin/main:docs/HANDOFF-2026-12-10-console-diagram-standard.md) and its spec docs/specs/2026-12-10-console-diagram-standard.md, then do section 2: phase 1 (only once AI-DEMO-Standalone PR #1274 is merged; otherwise report BLOCKED and stop) is one shared-kit PR in AI-DEMO-Standalone (worktree /Users/cmuir/Development/AI-DEMO-Standalone-wt/kimi-console-diagram, branch feat/console-diagram-standard); phase 2 starts only after the owner has merged that PR, one PR per Console lab. Report per section 6.
You cannot ask questions: write BLOCKED with the question and continue with the next step that does not depend on it.
GitHub account curtismu7 only, no AI attribution, explicit staging, never force-push, never edit a vendored copy, your own runs Mock or stubbed unless this page says otherwise; merge only after the owner's later explicit `merge N` and the full rule-10 gate. Real mode is mandatory: wire and stub-test the lab's Real path (section 3). Tests first.
```

## 0. What "done" means

1. **Phase 1:** one draft-then-ready PR in AI-DEMO-Standalone that changes only `shared/agent-run` (and `shared/diagram-kit` if the label pill lives there), with the diagram spec's acceptance criteria 1–5 and 7 and the presenter-guidance spec's criteria 1–4 as tests, kit pins updated, `agent-ui-mocks` re-copied byte for byte, browser screenshots read, independent review in the PR. Then stop and report.
2. **Phase 2 (only after the owner merged phase 1):** one PR per Console lab from `feat/console-diagram-standard` that re-vendors the merged kit, supplies short line captions where the lab's are longer than about 28 characters and the presenter-guidance data (title, Shows line, talk-track lines) for every preset, passes the lab's full tests, the first-viewport check and the spec's browser geometry, with light/dark desktop/phone screenshots read. Status rows updated.
3. Every PR is ready (not draft), green, unmerged and reported.

## 1. Rules that never bend

Repeat these to any subagent you start.

1. **One worktree per lab, never the shared checkout.** `git -C <lab checkout> fetch origin`, then `git -C <lab checkout> worktree add <path> -b <branch> origin/main`. In the lab checkout you only run `fetch` and `worktree add`. Never edit `~/Development/AI-DEMO-Standalone` or its `standalone/<lab>` folders.
2. **GitHub account `curtismu7` only.** Run `gh auth status | grep Active` before any push. If it is not `curtismu7`, run `gh auth switch --user curtismu7`. Take the repo name from `git remote get-url origin`, not from the folder.
3. **Commit identity:** `git -c user.name=curtismu7 -c user.email=49688644+curtismu7@users.noreply.github.com commit -m "..."`.
4. **Stage files by name.** Never `git add -A` or `git add .`.
5. **Never** force-push, `git stash`, `pkill -f`, or kill a process by port. Stop only a process you started, by the PID you wrote down. `git fetch` and re-read the PR head right before every push.
6. **No AI attribution anywhere:** no co-author trailer and no generated-by credit line, in commits, PR bodies, comments or files.
7. **Your own runs are Mock or stubbed, isolated** (unless section 3 says otherwise). **Real mode is still mandatory to wire and test** (section 3, owner 2026-12-07). Every test run, server and browser run: `T=$(mktemp -d); HOME=$T STANDALONE_ENV=$T/none.env <command>`. Read `GET /api/info` first from a server you started; it must say `source: mock`. Never run a lab live in Real and never call a tenant (Real-mode tests with every upstream stubbed are required: section 3).
8. **Heavy work goes to the MacBook Air:** `air-test <worktree> -- <command>`. It syncs only tracked files, so `git add` new files first. On exit 3, run locally one heavy command at a time and say so in the PR.
9. **Never rebuild, restart or stop a container you did not start.** Docker is OrbStack only. Rebuilding a lab after merge is the owner's step, through the Demo Shelf.
10. **Merge only the owner-approved PR.** The owner must explicitly say `merge N` in this conversation; a start, `go`, review approval, ready PR, green CI or suggestion from the agent is not merge authorization. Before merging, complete this session's required independent review, then immediately re-read PR N: it must be open, non-draft, mergeable and CLEAN, with the unchanged independently approved head and every required check green on that exact head. Re-read both state and checks a second time before merging. If the head changed or a review/check is missing, stop and obtain the required review/CI again. Pass the full verified SHA to GitHub so a late push cannot bypass the gate: `gh pr merge N --repo <owner>/<repo> --merge --match-head-commit <full-verified-head-sha>`. Never force-push, use auto-merge or a merge queue, or bypass branch protection. Never open or merge a pin (submodule-bump) PR in AI-DEMO-Standalone; the reviewer pins. Open PRs as drafts while you work and run `gh pr ready <N>` when one is finished: ready still does not mean merge. Never touch a worktree, branch or uncommitted file you did not create.
11. **Screenshots, logs, diffs and drafts go in `$TMPDIR`**, never in the repo.
12. **Status file:** update the lab's row in `~/Development/UI-STANDARD-STATUS.md` whenever its status changes. It is a loose file: edit it directly and never delete another agent's row or note.
13. **Credentials:** if you create or find one, never print it. Queue it with `BW_QUEUE_AGENT="<your name>" ~/.local/bin/bw-queue add --item "<System> - <purpose> (<user>)" --username <U> --uri <URL> --note "<where it lives>" --source env-file|k8s-secret|k8s-configmap --check`, and name the item in your report.
14. **Privilege names (rulebook rule 28):** before a change touches a Privilege door, agent key or policy name (code, `.env.example`, stories, tests, docs), read `AI-DEMO2/privilege/NAMING-CONVENTION.md` on AI-DEMO2 `main`. Never rename or create a Privilege object unless section 3 says so; otherwise it is `BLOCKED: owner`.
15. **Never edit a vendored copy.** Copy from `shared/` at a merged commit and re-pin. A needed change goes into `shared/` through its own PR.
16. **Read before you build:** `~/Development/STANDALONE-RULES.md`, the lab's `CLAUDE.md`, this page, and the documents it names. Use the skills that apply (`standalone-demo`, `webapp-testing`, `verification-before-completion`).
17. **Two UIs (rulebook rule 32, criterion 29, owner 2026-12-08).** Every lab with an agent opens on the **Console**; **Show details** opens **Agent + Evidence** on the same run. Start at `docs/specs/2026-12-08-console-then-details.md`. Vendor `ConsoleViews` from current main (published #1195, later layout fix #1199); never hand-build. One mounted agent, draft and run persist across both views. Ordinary labs let the kit own `ShellBar`; `externalHeader` and `onViewChange` are only for an existing persistent lab shell. Its layout-effect host callback, extra-route visibility and evidence/provenance rules are in `docs/specs/2026-12-08-console-external-shell-adoption.md`: extra workflow routes may require that host in `App`; hide only their agent with both display and accessibility state, never Console/Details. Do not copy CIMD's adapter or teaching server into another lab. Re-vendor once its required shared review fixes merge, preserve lab workflows and native `TopMenu.returnTo` desktop/phone links, and prove Mock + stubbed Real, desktop/phone screenshots and detector results. WARN/DRIFT is not final-UI acceptance.
18. **Dancing Ping mark while every new agent waits (criterion 21, owner 2026-12-08).** A new or forked agent chat vendors `shared/agent-run/AgentColumn` or `shared/chat-agent/ChatPanel` with `PingSpinner`, `ping-spinner.css`, the kit pin and `branding/ping-logo.png`. From Send until the model/run answers it shows the dancing official mark, never a generic circular loader or text-only "Thinking…"; reduced motion keeps the mark visible but still. The lab clears `working` when the reply lands, a hold docks or Start over runs. Check the actual image and the pending/completed states in a browser. Existing labs re-vendor in their normal sweep, not as a side effect of an unrelated lab change. Contract: `docs/specs/2026-12-08-agent-waiting-ping-standard.md`.
19. **Keep your In flight row current.** `~/Development/AGENT-UI-SWEEP-TRACKER.md` section 0 has one row per live PR or job across sessions (loose file; edit under the lock its section 1 describes). Add your row when you start, with your session id, and update it when the PR opens, a review lands or you are blocked. In "Owner go" write only words the owner typed in your own session, never a go relayed by another session or a summary. Never edit another session's row, and never send a job into a session another row names.

### 1a. If you run in opencode (Kimi)

opencode does not load `~/.claude/CLAUDE.md` or Claude Code skills, and Claude sessions cannot see you. So:

1. **Skills:** read the skill files directly and follow them, e.g. `~/.claude/skills/standalone-demo/SKILL.md`, `~/.claude/skills/webapp-testing/SKILL.md`, `~/.claude/skills/verification-before-completion/SKILL.md`.
2. **Rules:** section 1 is the whole rule set for you. Repeat it to any subagent you start.
3. **Worktrees** go at the path this page names, never under `$TMPDIR/opencode/`.
4. **Independent review:** start the opencode `reviewer` subagent (`~/.config/opencode/agents/reviewer.md`, read-only) with the full path of the saved diff and this page, never your summary. Put its verdict in the PR. No Claude session reviews your PR (owner, 2026-12-07), so this review is the only one.
5. **Kimi performs the merge gate before any owner-requested merge (owner, 2026-12-09).** When the owner explicitly types `merge N` in this session, Kimi must run the complete rule-10 gate itself rather than redirecting the owner to Claude. Fetch the target repository, confirm account `curtismu7`, re-read PR N and verify that its current head is exactly the independently reviewed head, it is non-draft/mergeable/CLEAN, and every required CI check is green on that head. Poll the same exact-head state and checks twice as required by the linked final-UI standard. For AI-DEMO-Standalone, immediately perform that standard's final shared-`main` movement check before merging: stop if shared `main` has moved since the approved base. After the merge, confirm shared `main` points to the resulting merge commit. Report any changed head, pending review or failed/missing check as `BLOCKED` and do not merge. Use `gh pr merge N --repo <owner>/<repo> --merge --match-head-commit <full-verified-head-sha>` only after all checks pass, then verify and report the merge commit and merged-main CI. Never use raw API merge, `--auto`, a merge queue or administrative bypass. Never open or merge a pin (submodule-bump) PR. Do not infer merge authorization from `do it`, an earlier conversation, a suggestion from the agent or another session's claim. Never propose a merge as a next step, and never call a PR "reviewed" beyond what your own reviewer subagent reported; list its open findings.

## 2. The work

### Phase 1: the shared kit (one PR, AI-DEMO-Standalone)

**Kit ownership and clash check first. Phase 1 starts only after #1274 is merged.** Session 5c owns the Console kit PR #1274 (`fix/console-final-kit`), which rewrites `TopologyView.jsx` (route grouping, fit, phone), `ConsoleViews.jsx` and `console.css`: exactly the code this phase changes. Run `gh pr view 1274 --repo curtismu7/AI-DEMO-Standalone --json state,mergeCommit`. If it is not `MERGED`, write `BLOCKED: phase 1 waits for #1274` and stop; do not build on an older main. Never edit or push its branch. Another builder session (OpenCode, worktree `/Users/cmuir/Development/AI-DEMO-Standalone-wt/column-widths`) was also editing `ConsoleViews.jsx`, `console.css` and `useConsoleWidths` on 2026-12-10: check `gh pr list --repo curtismu7/AI-DEMO-Standalone --search ConsoleViews` and the In flight board, and if such a PR is open, base on `main` after it merges or write BLOCKED. Add your row to the In flight board (rule 19) naming the files you touch.

1. `git -C /Users/cmuir/Development/AI-DEMO-Standalone fetch origin`, then `git -C /Users/cmuir/Development/AI-DEMO-Standalone worktree add /Users/cmuir/Development/AI-DEMO-Standalone-wt/kimi-console-diagram -b feat/console-diagram-standard origin/main`.
2. Read: the spec; `docs/specs/2026-12-08-console-then-details.md` (First-viewport standard, Diagram size and layout); `shared/agent-run/ConsoleViews.jsx` (the `console-diagram` section); `shared/agent-run/TopologyView.jsx` (node data, `diagramCaption`, `EdgeLabels` use, `fitRoutes`); `shared/diagram-kit/DiagramKit.jsx` (`EdgeLabels`); `shared/agent-run/console.css`. Open `docs/console-diagram-standard/mock.html` in a browser.
3. **Tests first** (spec criteria 1–4 and 7) in the kit's existing test files (`ConsoleViews.test.jsx`, the TopologyView tests). Each must fail before your change.
4. **Actor boxes** (spec 1): in Console mode (`fitRoutes`) only, white fill, lane-coloured border, dark text, in both themes. Use tokens in `console.css`; no literal colours outside the token block, no purple, no `!important`.
5. **Line labels** (spec 2): the pill with the numbered circle and the short description. Caption source: `hop.caption` when a lab supplies it, else the existing `diagramCaption` short form; cut at about 28 characters with an ellipsis, full text in `title`. Keep the existing collision handling and add the 12 px clearance; widen actor spacing in the Console layout if pills cannot fit. Self-loops draw above the box.
6. **Step strip** (spec 3): a new `shared/agent-run/ConsoleStepStrip.jsx` (+ CSS in `console.css`) rendered under the canvas inside the `console-diagram` section, with the toggle in the diagram header row. Default off; `localStorage` key `console-steps:<labId>` like `useDiagramHeight`. Chips from the revealed hops (`shown`), title from `hop.title`, status word plus shape from `hop.verdict`, API row from the hop's request first line as the Activity column already shows it (redacted the same way). Clicking a chip calls the same `select` as a label click.
7. **Presenter guidance** (`docs/specs/2026-12-10-console-presenter-guidance.md`, its criteria 1–4, tests first): the preset card's title and Shows lines, the Talk track toggle through `TopMenu` `talkTrack` with its compact panel above Chat, and the result card under the diagram header from the same decision as the Evidence column. Build the result card on the diagram banner as #1274 leaves it (it follows `runProgress` and the decision, so a PERMIT with expected refusals is not shown as refused), never on the older refusal-only banner; #1274 changes no preset card and adds no result card or talk track (5c, 2026-12-10). Same PR.
8. Re-copy the changed kit files byte for byte into `agent-ui-mocks/web/src/agent-run/` and update every kit pin manifest (`agent-run.sha256`, and `diagram-kit` pins if touched). Run `bash scripts/check-pins.sh` on the mocks.
9. Browser proof (section 5) on `agent-ui-mocks` or any Console lab served from your worktree, with a full run.
10. Commit with the test counts, push, open a **draft** PR titled "Console diagram standard and presenter guidance", run the reviewer subagent on the saved diff, put its verdict in the PR, `gh pr ready`. Tell the owner in your report that phase 2 waits for their `merge N`. **Stop.**

### Phase 2: every Console lab (one PR per lab, only after phase 1 is merged)

Starting list (labs whose copy of `shared/agent-run` includes `ConsoleViews.jsx`): `a2a-lab-LAB`, `ai-control-LAB`, `id-jag-standalone-LAB`, `intent-purpose-behaviour-LAB`, `privilege-a2a-anthropic-demo-LAB`, `recognize-LAB`, and per another session also `idjag-runner-LAB` and `pingair-airline-LAB`. Confirm the list yourself: for each lab under `/Users/cmuir/Development/AI-DEMO-Standalone/standalone/`, `git -C <lab> fetch origin` and `git -C <lab> ls-tree -r --name-only origin/main | grep -c 'agent-run/ConsoleViews.jsx'`. Add any lab you find; write the final list in your report.

For each lab, one at a time:
1. Clash check: `gh pr list --repo curtismu7/<lab>` and the In flight board. **ai-control-LAB:** session ce's PRs #3 and #4 are merged (main 5383418 or later); base on the lab's current `origin/main`. If another ai-control-LAB PR that touches `web/src/agent-run` is open, write `BLOCKED: ai-control-LAB waits for PR <n>` and move on. Never touch container 7854 (ce's).
2. Worktree from the lab's `origin/main` on `feat/console-diagram-standard`.
3. Re-vendor `shared/agent-run` (and `diagram-kit` if phase 1 changed it) from the merged commit, byte for byte, and re-pin. Never edit a vendored file.
4. Presenter guidance data: `title`, `shows` and talk-track lines on every preset (presenter-guidance spec, criterion 5). For ai-control-LAB write them from its `docs/talk-track.md` and the chapter titles in `server/src/chapters/definitions.js`, one per chapter C1–C14.
5. Captions: where a lab's hop captions are longer than about 28 characters or are protocol names, add short plain-English `caption` fields to the lab's own hop data (server or mock/real chapter adapters), the same text in Mock and Real.
6. Full lab tests, the first-viewport check and the spec's browser geometry (section 5), light and dark, 1600×1000, about 1440×900 and 375×812, after a full run with the toggle on and off.
7. Real path: a stubbed Real-mode run must show the same labels and chips (section 3).
8. Draft PR, reviewer subagent on the saved diff, `gh pr ready`, update the lab's row in `~/Development/UI-STANDARD-STATUS.md`. Never open a pin PR.

## 3. Privilege doors and Real mode

This change is rendering only: it touches no Privilege door, key or policy, and creates none. The labs keep their existing doors and Real wiring. For each phase 2 lab, the stubbed Real test (spec criterion 7) proves the labels and chips render from Real hops with redacted values. List the lab's doors in the report so the owner can run `gw-policy-check.sh` before their live look.

**Real mode is mandatory (owner rule, 2026-12-07: "new rule that Real mode is mandatory in the sweep").** Any handoff that builds or changes a lab's UI or flow wires and tests that lab's Real path too. Mock-only work is not done.
- **Wire:** the same UI in both modes, with Real hops and redacted tokens in every view the change touches, and the mode notice and badge reading REAL.
- **Real-only safeguards hold:** nothing re-runs a Real turn by itself; a held call is denied first by Start over; netguard allows only the lab's Real hosts, and only during a Real run.
- **Test with stubs:** drive the lab server in Real mode with every upstream stubbed. Each test must fail if the Real branch is removed.
- **Missing pieces:** if Real is broken, fix it. If it needs a tenant object, door, key or credential that does not exist, write `BLOCKED: owner, Real needs <object>` with its convention name, and never create it.
- **Real check section in the PR:** list the doors, the `.env` variable names (never values), the prompts and the expected outcomes. The owner runs it live, and the lab is done only when that check passes or the owner waives it.
- **Report line:** `Real: wired and stub-tested (<n> Real tests) | BLOCKED: <what>`.

**Check what the gateway enforces before any door test.** `~/Development/AI-DEMO2/scripts/gw-policy-check.sh <door> [...]` (read-only) prints the policy each SE gateway node (new1, pool1, pool2) holds for the door, and it exits 1 when the nodes differ. Expected: `-full` = `.*`, `-limited` = the 7 read-only tools, `-blocked` = no policy. If the output is wrong, the problem is the policy or the sync, not the lab, so write `BLOCKED: owner` with the output. If it is right and a call is still refused, look at the token, claims or app mapping. The script reads the cluster with the owner's kube context; it never prints the policy dump, which holds `TenantRootKey`. Never save that dump yourself.

- **Your runs are Mock or stubbed (the default):** do not run it. In your report, list every door the lab uses so the owner can run it before the first Real take.
- **Handoff that allows Real or door work:** run it for every door the lab uses before the first Real call, and again after any policy change (wait ~4 minutes for the sync first). Run it without rule 7's `HOME` override, which hides the kube config. Paste the output in the PR.

## 4. Checks before you say done (paste the output)

```
# kit (phase 1), from the worktree
air-test /Users/cmuir/Development/AI-DEMO-Standalone-wt/kimi-console-diagram -- npm test
node scripts/check-ui-patterns.mjs --root . --app agent-ui-mocks
bash scripts/check-pins.sh agent-ui-mocks
bash scripts/check-css.sh agent-ui-mocks
# each lab (phase 2), from its worktree
air-test <lab worktree> -- npm run ci:local     # or the lab's full test command if it has no ci:local
node /Users/cmuir/Development/AI-DEMO-Standalone/scripts/check-agent-standard.mjs --root /Users/cmuir/Development/AI-DEMO-Standalone --lab <lab worktree> --enforce
gitleaks detect --source <lab worktree> --no-banner
```

**Build the image and start it** (any change to a lab that ships a Docker image). Tests do not boot it, and most labs' CI does not either: on 2026-12-07 poppy-demo-LAB #87 passed 1,534 tests while its image would not start, because new files were not copied into it. With OrbStack, build from your worktree and run it with `docker run`, never compose and with no env file (a compose `env_file` can fall back to `~/Development/.env`, which is Real), under a name of your own on a free loopback port (`127.0.0.1:<port>`), in Mock with an isolated env. Paste `GET /api/health` and `GET /api/info` (it must say mock), load the page, then stop and remove only the container you started. Never touch another container.

## 5. Browser proof (a 200 is not proof)

For a lab with a Console: measure that the whole chat prompt box and Send are inside the viewport on first load and after Reset at 1600×1000, about 800 high and 375×812 (owner, 2026-12-09; `docs/specs/2026-12-08-console-then-details.md`, "Diagram size and layout"). A scrolled or clipped prompt fails the lab.

Run a full chapter in Mock (and the stubbed Real run) and check, light and dark, at 1600×1000, about 1440×900 and 375×812:
- Before a run: default diagram, white boxes, no pills; toggle off; prompt and Send on the first screen.
- After the run, toggle off: every revealed line has its pill; measure that no pill intersects a box or another pill (≥ 12 px gap) and every pill and box is inside the canvas; minimum font ≥ 13 px.
- Toggle on: one chip per revealed step with title, status word and API row; chip row ≤ 56 px high on desktop; on the phone one chip per line; clicking a chip selects that step in Activity.
- Start over: the toggle is off again only if the visitor never turned it on (the saved choice wins); the strip is empty.
- A refused step and a held step (any lab that has them, e.g. a C14-style approval): their status words and shapes.
Compare your screenshots with `docs/console-diagram-standard/light.png` and `dark.png`. Use the lab-proxy URL `https://local.ping-devops.com:8443/<lab>/` only for a container the owner runs; for your own server use your loopback port. Screenshots go in `$TMPDIR`, and you read them yourself.

## 6. Stop here and report

Do not merge, create repos, shelf entries, proxy routes, submodules or releases unless this page says so. Report: the PR link(s), test counts, the checks' output, screenshot paths, every `BLOCKED` and `PARKED` item, any credential queued, (section 3) the doors the owner should check with `gw-policy-check.sh`, and the `Real:` line.

## 7. Traps already hit in this family

Keep these in every handoff:
- **The builder merged its own PRs.** In the PingAir swap (2026-12-06), 15 lab PRs were merged about 7 seconds apart within 98 seconds and a pin PR was opened and merged, all before any review or owner go; batch 2 repeated the burst. Rule 10 applies to scripts too. Without the owner's later explicit `merge N` and a fresh passing merge gate, your job ends at "PR open, ready, green, reported".
- **A merge typed into the Kimi session went through unreviewed.** On 2026-12-07 the owner typed "merge 1084 and 1101" and, in another session, "do it" after a suggested next step; opencode Kimi sessions merged AI-DEMO-Standalone #1084 and three lab PRs outside the merge gate, before the Claude review was finished. In one case Kimi itself proposed "merge the three reviewed PRs" when the owner asked "what next?", though the Claude review had sent two of them back. From 2026-12-09 the owner may explicitly direct a merge in this session, but Kimi must first repeat the exact-head review and CI gate. An ambiguous `do it`, another session's instruction or the agent's suggestion is never authorization; never propose a merge.
- **Drafts block the merge.** The PingAir batch 2 PRs were left as drafts, so the owner's "merge N" was refused by the merge gate until each was marked ready. Mark a PR ready when it is finished.

- **A handoff committed to a lab can fail that lab's attribution test.** Labs scan their tracked text for the literal attribution phrases, so a rule that quotes them fails CI (q4-targets-LAB #11, 2026-12-09). Describe the rule in other words, as rule 6 above does.
- **The kit has a live owner.** Session 5c's #1274 edits the same Console files (owner of the kit asked on 2026-12-10: start after it merges, not in parallel). Never edit its branch.
- **A lab's Console container can be another session's.** On 2026-12-10 container 7854 (ai-control) was rebuilt by two sessions within minutes, one of them with Real settings. Never rebuild, restart or stop it (rule 9).
- **Opening "Understand the APIs" once stretched the step cards** because they shared a grid row (fixed in #1274). Check the intro still looks right after re-vendoring.
