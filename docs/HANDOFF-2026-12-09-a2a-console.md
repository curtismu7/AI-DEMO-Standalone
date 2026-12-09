# Handoff: privilege-a2a opens on the Console; Show details stays Agent + Evidence (2026-12-09)

Written for: the building agent (Kimi Pro in opencode). You work alone and cannot ask questions. Where this page says "stop", write the question down as `BLOCKED: <question>`, change nothing more in that part, and continue with the next step that does not depend on it.

**Owner:** curtismu7. Owner's words, 2026-12-09, after seeing the live lab on the Agent + Evidence page: "why is it not using new UI standard?", then "yes" to: add the Console opening page from the shared kit, keep today's page as Show details, apply the 12-09 first-screen rules, and fix the shared dock cap first.

**Tier 2.** Colleagues and customers see this lab. Tests first, the lab's local gate pasted in the PR, your opencode `reviewer` subagent on the saved diff (no Claude session reviews your PR), and merge only when the owner says "merge N" in the Claude session.

**The contract:** `docs/specs/2026-12-08-console-then-details.md` on AI-DEMO-Standalone `main` (including "Diagram size and layout", owner 2026-12-09), with `docs/UI-STANDARD-START-HERE.md` and `shared/agent-run/README.md` (the `ConsoleViews` section). Where this page and the spec disagree, the spec wins, and you write BLOCKED.

## The prompt the owner pastes

```
Read /Users/cmuir/Development/AI-DEMO-Standalone-wt/handoff-a2a-console/docs/HANDOFF-2026-12-09-a2a-console.md (or the same path on AI-DEMO-Standalone main once merged) and do it: Part A is one shared-kit PR in AI-DEMO-Standalone, Part B is one PR in privilege-a2a-anthropic-demo-LAB. Report the PR links, test counts, checks and screenshot paths.
You cannot ask questions: write BLOCKED with the question and continue with the next step that does not depend on it.
GitHub account curtismu7 only, no AI attribution, explicit staging, never force-push, never edit a vendored copy, your own runs Mock or stubbed unless this page says otherwise, never merge. Real mode is mandatory: wire and stub-test the lab's Real path (section 3). Tests first.
```

## 0. What "done" means

1. **Part A:** one AI-DEMO-Standalone PR from branch `fix/agent-dock-no-cap`, green CI, ready (not draft), not merged.
2. **Part B:** one privilege-a2a-anthropic-demo-LAB PR from branch `feat/console-first`, green CI, ready (not draft), not merged. If Part A is not merged yet when B is otherwise done, B carries `PARKED: re-vendor agent-run after meta #<A>` and stays draft.
3. Full lab tests pass, with counts in the PR; the browser checklist in section 5 is done and you read the screenshots.
4. Your `reviewer` subagent ran on each saved diff; its verdict and any open findings are in the PR.
5. Rows updated in `~/Development/UI-STANDARD-STATUS.md` and `~/Development/AGENT-UI-SWEEP-TRACKER.md` section 0.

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

### Part A: the Agent + Evidence dock has no fixed height (AI-DEMO-Standalone, `shared/agent-run`)

The defect: `shared/agent-run/agent-run.css:64` on `main`, inside `@media (min-width: 900px)`, has
`.agentcol__dock:not([data-flow="console"] *) { z-index: 2; display: flex; flex-direction: column; flex: 0 1 auto; flex-basis: auto; max-height: 50dvh; }`.
#1143 exempted only the Console. The spec says: "The agent dock never sets `overflow` or a fixed `max-height` on `.agentcol__dock`: that hides the "Jump to latest" pill." On the live a2a lab at 1600×1000 the dock computes `max-height: 500px`.

1. Worktree: `git -C /Users/cmuir/Development/AI-DEMO-Standalone fetch origin`, then `git -C /Users/cmuir/Development/AI-DEMO-Standalone worktree add /Users/cmuir/Development/AI-DEMO-Standalone-wt/agent-dock-no-cap -b fix/agent-dock-no-cap origin/main`.
2. **Test first.** In `shared/agent-run/agent-run.test.jsx`, near line 1511 (the tests that already parse that rule), add a test that fails today: no `.agentcol__dock` rule, in any media block or selector form, sets `max-height` or `overflow`. Update `shared/agent-run/ConsoleViews.test.jsx:1914`, which pins the 50dvh string, to the new rule, and say why in the PR.
3. Remove `max-height: 50dvh` from that rule. Keep the rest. If tall dock content then pushes the composer off screen, make the beat or panel scroll inside the dock, as the spec says, never the dock itself.
4. Re-pin `shared/agent-run/agent-run.sha256`, sync the mock pack copy (`agent-ui-mocks/web/src/agent-run/`) byte for byte, and run `node --test test/agent-ui-mocks-vendored.test.mjs`.
5. Browser proof on the mock harness or the docs mock: at 1600×1000 and 1508×734, with a long conversation, the dock and **Jump to latest** stay visible, and the page scrolls with one gesture.
6. Run the shared suites on the Air (`air-test /Users/cmuir/Development/AI-DEMO-Standalone-wt/agent-dock-no-cap -- npm test`). Open the PR as a draft, run your reviewer, then `gh pr ready`.

### Part B: the lab opens on the Console (privilege-a2a-anthropic-demo-LAB)

The lab today (main `e848f9d`, live) opens on the Agent + Evidence page for each of its three tabs: **A2A with remote agents**, **Custodian to AWS agent** and **Gateway to Bedrock (IAM)**, plus **About this demo**. That page becomes **Show details**. Each of the three agent tabs opens on the Console.

1. Worktree: `git -C /Users/cmuir/Development/AI-DEMO-Standalone/standalone/privilege-a2a-anthropic-demo-LAB fetch origin`, then `git -C /Users/cmuir/Development/AI-DEMO-Standalone/standalone/privilege-a2a-anthropic-demo-LAB worktree add /Users/cmuir/Development/privilege-a2a-anthropic-demo-LAB-wt/console-first -b feat/console-first origin/main`.
2. **Re-vendor** `agent-run/`, `evidence/` and `top-menu/` from current AI-DEMO-Standalone `main` through `shared/agent-run/README.md` ("ConsoleViews" section): apply each manifest's re-pin command, and copy `web/public/branding/ping-identity.svg` from the mock harness. Update `test/topMenuPin.test.ts` when the kit adds a top-menu file. After Part A merges, re-vendor `agent-run/` again from that merge.
3. **Wire `ConsoleViews`** as the README shows, with the lab's existing `AgentColumn` and `EvidenceColumn` as Details. One agent, one conversation and one run across both views: switching never re-runs or loses anything. The lab already owns the ShellBar (tabs as nav), so follow "A lab-owned persistent shell" (`externalHeader`, `onViewChange(view, kitExtra)`) and `docs/specs/2026-12-08-console-external-shell-adoption.md`. The tabs are extra routes: keep the route host mounted, and never create a second agent, chat or layout.
4. **Console content per tab:**
   - the title, the one-line explanation **directly under the title and above the four steps**, exactly four lab-specific `intro.steps`, and a collapsed **Understand the APIs** with `.example` hosts and only the protocols this lab uses (A2A JSON-RPC, the AI Gateway, MCP, AgentCore `InvokeAgentRuntime`, Bedrock with an assumed role);
   - Preset prompts: a preset fills the box, then sends at once, and used presets stay highlighted. They are the lab's existing prompts for that tab, including the injection run on the A2A tab;
   - Chat with Send and Step; Agent activity with separate **Request** and **Response** disclosures and a pop-out; Active tokens through the shared `TokensView` / `RawToken`. Activity and tokens collapse and resize;
   - a **default diagram** on load, after Start over and after a mode change: the tab's own actors (Concierge, Analyst, AI Gateway, MCP, AI Guard, Model on A2A; the AWS AgentCore agent on the AWS tab; Bedrock on the Bedrock tab) and the path between them, visibly "not run yet";
   - **First screen (owner 2026-12-09):** bigger actor boxes using the full diagram width, the diagram section as short as it can be, and the whole prompt box and **Send** visible without scrolling on first load and after Reset at 1600×1000, about 1440×800 and 375×812. Compact the mode banner if it pushes the chat down.
5. **The injection panel and guardrail toggle** keep working in both views. `test/pageContract.test.ts` guards the injection panel slot: keep that guard, or replace it with a stricter one.
6. **Fix these open items from #102** (each with a test that fails first):
   - the "Custodian and subagent" card is missing from the visible page;
   - the active injection turn is plain text until it finishes;
   - a Real hop with no source flag is labelled real: evidence shows **Local lab**, **Recorded**, **Failed**, **Refused**, simulated or **Real** from the hop's own source, never from the global mode;
   - the ReviewPage fetch test is vacuous: make it fail when the fetch is removed.
7. **Phone order:** at 375 px the Console must show the prompt box and Send without scrolling (step 4). Details keeps the kit's order; if the kit puts Evidence before Agent, write `BLOCKED: owner, phone order on Details` and do not patch the kit.
8. **Story** keeps working: walk it on each tab to the final verdict (`shared/story/tools/walk.py`) at 1920×1080 and 1800×1169. Details supplies `demoStory`; Console does not.
9. Update `docs/FINAL-UI-CONVERSION.md` and `README.md` for the two views. Commit after each step, with test counts.

## 3. Privilege doors and Real mode

The lab's Real path uses these existing objects (names per `AI-DEMO2/privilege/NAMING-CONVENTION.md`): agent keys `lab-a2a-main-key`, `lab-a2a-worker-key`, `lab-a2a-llm-unguarded-key` and `lab-a2a-llm-guarded-key` (the live guardrail toggle acts on the guarded key). Create, rename or change none of them. Your runs are Mock or stubbed.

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
# Part A, in the meta worktree
air-test /Users/cmuir/Development/AI-DEMO-Standalone-wt/agent-dock-no-cap -- npm test
node --test test/agent-ui-mocks-vendored.test.mjs
# Part B, in the lab worktree
air-test /Users/cmuir/Development/privilege-a2a-anthropic-demo-LAB-wt/console-first -- npm test
bash scripts/check-ui-standard.sh
# from the AI-DEMO-Standalone checkout, pointed at your lab worktree
node scripts/check-agent-standard.mjs --enforce --root /Users/cmuir/Development/privilege-a2a-anthropic-demo-LAB-wt --app console-first
node scripts/check-ui-patterns.mjs
node scripts/check-shelf-link.mjs --root /Users/cmuir/Development/privilege-a2a-anthropic-demo-LAB-wt --app console-first
# gitleaks and forbidden-strings run in CI; paste the job results
```

**Build the image and start it** (any change to a lab that ships a Docker image). Tests do not boot it, and most labs' CI does not either: on 2026-12-07 poppy-demo-LAB #87 passed 1,534 tests while its image would not start, because new files were not copied into it. With OrbStack, build from your worktree and run it with `docker run`, never compose and with no env file (a compose `env_file` can fall back to `~/Development/.env`, which is Real), under a name of your own on a free loopback port (`127.0.0.1:<port>`), in Mock with an isolated env. Paste `GET /api/health` and `GET /api/info` (it must say mock), load the page, then stop and remove only the container you started. Never touch another container.

## 5. Browser proof (a 200 is not proof)

Run your own image (section 4) in Mock, not the owner's lab on :8443. On each of the three agent tabs, in light and dark, at 1600×1000, about 1440×800 and 375×812:
- first load: Console with the default diagram, the explanation directly under the title, four steps, and the prompt box and Send fully visible without scrolling. Measure the Send button's bounding box against the viewport height and paste the numbers;
- run a preset: the text lands in the box, it sends once, the diagram lights up step by step, Activity shows Request and Response, and Active tokens show only the tokens the run reported;
- **Show details**: the same run appears on Agent + Evidence with all five views and the Decision; switch back, and nothing re-runs or is lost;
- Reset: back to the default diagram, with the prompt box and Send visible;
- a long conversation: **Jump to latest** stays visible (Part A).
Screenshots go in `$TMPDIR`; read them yourself.

## 6. Stop here and report

Do not merge, pin, rebuild or restart anything. Report: both PR links, test counts, the checks' output, the Send-box measurements, screenshot paths, every `BLOCKED` and `PARKED` item, any credential queued, the doors for `gw-policy-check.sh`, and the `Real:` line.

## 7. Traps already hit in this family

Keep these in every handoff:
- **The builder merged its own PRs.** In the PingAir swap (2026-12-06), 15 lab PRs were merged about 7 seconds apart within 98 seconds and a pin PR was opened and merged, all before any review or owner go; batch 2 repeated the burst. Rule 10 applies to scripts too. Without the owner's later explicit `merge N` and a fresh passing merge gate, your job ends at "PR open, ready, green, reported".
- **A merge typed into the Kimi session went through unreviewed.** On 2026-12-07 the owner typed "merge 1084 and 1101" and, in another session, "do it" after a suggested next step; opencode Kimi sessions merged AI-DEMO-Standalone #1084 and three lab PRs outside the merge gate, before the Claude review was finished. In one case Kimi itself proposed "merge the three reviewed PRs" when the owner asked "what next?", though the Claude review had sent two of them back. From 2026-12-09 the owner may explicitly direct a merge in this session, but Kimi must first repeat the exact-head review and CI gate. An ambiguous `do it`, another session's instruction or the agent's suggestion is never authorization; never propose a merge.
- **Drafts block the merge.** The PingAir batch 2 PRs were left as drafts, so the owner's "merge N" was refused by the merge gate until each was marked ready. Mark a PR ready when it is finished.

- **A handoff committed to a lab can fail that lab's attribution test.** Labs scan their tracked text for the literal attribution phrases, so a rule that quotes them fails CI (q4-targets-LAB #11, 2026-12-09). Describe the rule in other words, as rule 6 above does.
- **Stale handoff scope.** #102 (2026-12-08) was built under "No Console view in this job" while the standard was moving; the owner then set Console first. Build to the spec on `main` today, not to older handoffs.
- **Pin tests.** `test/topMenuPin.test.ts` lists the top-menu files and fails when the kit adds one; `test/pageContract.test.ts` guards the injection panel slot.
- **Lab copy equals main.** The 50dvh cap is a kit defect: the lab's vendored copy matches main byte for byte. Fix it in `shared/` (Part A), never in the lab.
