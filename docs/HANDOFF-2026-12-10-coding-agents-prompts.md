# Handoff: coding-agents-LAB prompt behaviour (2026-12-10)

Written for: the building agent (Kimi Pro in opencode). You work alone and cannot ask questions. Where this page says "stop", write the question down as `BLOCKED: <question>`, change nothing more in that lab, and continue with the next step that does not depend on it.

**Owner:** curtismu7. Owner's words, 2026-12-08: "get rid of this, only drop down for prompts"; "fill and send everywhere"; "if user has prompt 'Show me my bookings' then it should show bookings" (the result, not just "I ran it").

**Tier 1.** One lab, Mock and stubbed Real, the owner reviews before anything ships. Still: tests first, the lab's gate pasted in the PR, your own `reviewer` subagent on the diff. Second lab of the rollout: recognize-LAB#4 (merged) is the first and your closest worked example, including what its kit copy pulled in (sibling kit folders, `elkjs`).

**The contract:** `docs/specs/2026-11-29-final-ui-standard.md`, criterion 21 (read the bullets "A pick fills and sends" and "The reply carries the result"), and `docs/PLAN-2026-12-08-prompt-fill-rollout.md`. Worked example: privilege-model-armor-LAB `web/src/pages/AgentPage.jsx` and `server/src/bookings.js` (merged #33, #36). Where this page and the spec disagree, the spec wins and you write BLOCKED.

## The prompt the owner pastes

```
Before you start, read /Users/cmuir/Development/AI-DEMO-Standalone/docs/HANDOFF-TEMPLATE.md (on main) and follow its section 1 (rules that never bend), 1a (opencode notes) and 3 (Privilege doors and the gateway policy check) as standing rules, on top of the handoff you are given; where they conflict, the handoff wins, and you write the conflict in your report.
Read the handoff file named in the message and do what it says, in its worktree. You cannot ask questions: write BLOCKED with the question and continue with the next step that does not depend on it. GitHub account curtismu7 only, no AI attribution, explicit staging, never force-push, never edit a vendored copy, your own runs Mock or stubbed, never merge.
```

## 0. What "done" means

1. One draft PR on `curtismu7/coding-agents-LAB` from branch `feat/prompt-fill-send`, from `origin/main` at the time you start, in a worktree at `/Users/cmuir/Development/coding-agents-LAB-wt/prompt-fill-send`. Mark it ready (`gh pr ready`) only when CI is green and your reviewer has no open P0-P2 findings. Never merge.
2. The agent page has **no "Try one" chips**. The "All prompts" drop-down is the only chooser.
3. Picking a prompt puts its exact words in the type box, where the viewer sees them land, then sends them about 600 ms later. Editing or clearing the box first calls the send off. Typed text still needs Send or Enter. Each of these has a test that fails without the change.
4. Every prompt in the drop-down gets a reply that **says what it asked for** (what the agent tried, what the hook or policy decided, what came back), built from the run. Test each prompt family in Mock; one stubbed Real test per path that differs.
5. Full tests, build and doctor pass; counts pasted in the PR. A browser pass at 1600x1000 and 375x812, light and dark: no chips, pick shows then sends, reply shows the result. Screenshots in `$TMPDIR`, read by you, never committed.
6. The row for coding-agents-LAB in `~/Development/UI-STANDARD-STATUS.md` is updated, and a row for you is added to section 0 of `~/Development/AGENT-UI-SWEEP-TRACKER.md` (rule 19).
7. Your report lists: what the kit copy pulled in besides the picker, what broke and how you fixed it, and the time it took, so the owner can size the other labs.

## 1. Rules that never bend

Repeat these to any subagent you start.

1. **One worktree per lab, never the shared checkout.** `git -C <lab checkout> fetch origin`, then `git -C <lab checkout> worktree add <path> -b <branch> origin/main`. In the lab checkout you only run `fetch` and `worktree add`. Never edit `~/Development/AI-DEMO-Standalone` or its `standalone/<lab>` folders.
2. **GitHub account `curtismu7` only.** Run `gh auth status | grep Active` before any push. If it is not `curtismu7`, run `gh auth switch --user curtismu7`. Take the repo name from `git remote get-url origin`, not from the folder.
3. **Commit identity:** `git -c user.name=curtismu7 -c user.email=49688644+curtismu7@users.noreply.github.com commit -m "..."`.
4. **Stage files by name.** Never `git add -A` or `git add .`.
5. **Never** force-push, `git stash`, `pkill -f`, or kill a process by port. Stop only a process you started, by the PID you wrote down. `git fetch` and re-read the PR head right before every push.
6. **No AI attribution anywhere:** no `Co-Authored-By` trailer and no "Generated with ..." line, in commits, PR bodies, comments or files.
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

Context: the chat is in `web/src/components/EvaluateTab.jsx` (about line 331). It passes `chips={{ label: "Try one", ... }}` and a `picker` whose picks send at once through `say(s)`. The shared kit has `picker.fillInput: true`: it fills the box, then sends 600 ms later.

**This lab is "report-first" in the sweep tracker for a different change** (moving to the shared evidence column). Do not do that here. Keep the lab's own agent picker, `RealAgentTab`/`RealLayout` (the real Claude Code program: logs, hooks, result panes), the side fold and the three evidence views exactly as they are. If copying the kit would remove or change any of them, write `BLOCKED: owner` with what would be lost and stop.

Note the picker heading: in Real only seven prompts run, and typed text takes commands (`$ command`, `read: path`, `mcp:`). A picked prompt must go through the same handler and the same Real limits as before.

Steps, one commit each, tests first:

1. **Claim and check clashes.** `git -C /Users/cmuir/Development/AI-DEMO-Standalone/standalone/coding-agents-LAB fetch origin`, `git worktree list`, `gh pr list -R curtismu7/coding-agents-LAB`. A fleet job is re-copying `top-menu` across many labs (tracker, "top-menu fleet re-vendor"); if it has a worktree, branch or PR for this lab, or any open PR touches `web/src/agent-run/` or `EvaluateTab.jsx`, write `BLOCKED: owner, overlap` and stop. Otherwise create the worktree and add your tracker row.
2. **Copy the kit.** Copy `shared/agent-run/` from AI-DEMO-Standalone `main` into `web/src/agent-run/` as a whole, with its pin file (`scripts/revendor-all.mjs` is a dry run without `--apply` and skips edited copies; read its header). Do not cherry-pick `AgentColumn.jsx`. Copy the sibling shared folders it imports, as recognize-LAB#4 did, and say which in the report. Restore any lab file the copy overwrites by accident (recognize's root `README.md` was). If the copy needs a decision, write BLOCKED. Run the lab's tests and fix only what the copy broke in the lab's own files.
3. **Drop the chips.** Remove the `chips` prop and its data feed. Move any prompt only the chips had into the drop-down.
4. **Switch the picker.** Set `fillInput: true` and remove the picks' own `onPick` send. A picked prompt's words must map to the same scenario when sent as typed text (the chip titles are scenario titles): test every one of them, in Mock and with stubbed Real.
5. **Replies carry results.** For each drop-down prompt, read the reply today. Where it only says it ran something, make the reply include the result the run produced (never an invented one). Keep the existing rule that the verdict comes only from the run.
6. **Tests.** For each rule in section 0, items 2-4, one test that fails if you revert the change. Use fake timers for the 600 ms send.
7. **Browser pass and report** (section 0, items 5-7).

Out of scope: the Console view, the Show details layout, Story, new Real wiring, any Privilege or tenant change. If you find something wrong there, put it in the report.

## 3. Privilege doors and Real mode

N/A: this work touches no Privilege door and creates no Privilege object. coding-agents-LAB's Real mode runs a real program and API on the owner's machine: never call a real tenant, model or the real agent, and never run the lab live in Real.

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
npm ci && npm test && npm run build && npm run doctor   # run through air-test; counts in the PR
node scripts/check-ui-patterns.mjs and the lab's own check-* scripts from the AI-DEMO-Standalone checkout, pointed at your worktree; gitleaks and forbidden-strings as CI runs them
```

**Build the image and start it** (any change to a lab that ships a Docker image). Tests do not boot it, and most labs' CI does not either: on 2026-12-07 poppy-demo-LAB #87 passed 1,534 tests while its image would not start, because new files were not copied into it. With OrbStack, build from your worktree and run it with `docker run`, never compose and with no env file (a compose `env_file` can fall back to `~/Development/.env`, which is Real), under a name of your own on a free loopback port (`127.0.0.1:<port>`), in Mock with an isolated env. Paste `GET /api/health` and `GET /api/info` (it must say mock), load the page, then stop and remove only the container you started. Never touch another container.

## 5. Browser proof (a 200 is not proof)

Run your own build in Mock (`HOME` isolated, `source: mock` confirmed from `/api/info`) under your own compose project name and a free loopback port, never the lab-proxy route or the container the Shelf runs. Exercise, in light and dark at 1600x1000 and 375x812, with a long pack name and an empty first screen: the agent page shows no chips; pick a prompt and watch it land in the box, then send; edit the box before it sends and see nothing go out; read each prompt's reply for its result; Send and Enter on typed text. Take screenshots into `$TMPDIR`, read them, and list what you saw in the PR.

## 6. Stop here and report

Do not merge, create repos, shelf entries, proxy routes, submodules or releases unless this page says so. Report: the PR link(s), test counts, the checks' output, screenshot paths, every `BLOCKED` and `PARKED` item, any credential queued, (section 3) the doors the owner should check with `gw-policy-check.sh`, and the `Real:` line.

## 7. Traps already hit in this family

Keep these in every handoff:
- **The builder merged its own PRs.** In the PingAir swap (2026-12-06), 15 lab PRs were merged about 7 seconds apart within 98 seconds and a pin PR was opened and merged, all before any review or owner go; batch 2 repeated the burst. Rule 10 applies to scripts too. Without the owner's later explicit `merge N` and a fresh passing merge gate, your job ends at "PR open, ready, green, reported".
- **A merge typed into the Kimi session went through unreviewed.** On 2026-12-07 the owner typed "merge 1084 and 1101" and, in another session, "do it" after a suggested next step; opencode Kimi sessions merged AI-DEMO-Standalone #1084 and three lab PRs outside the merge gate, before the Claude review was finished. In one case Kimi itself proposed "merge the three reviewed PRs" when the owner asked "what next?", though the Claude review had sent two of them back. From 2026-12-09 the owner may explicitly direct a merge in this session, but Kimi must first repeat the exact-head review and CI gate. An ambiguous `do it`, another session's instruction or the agent's suggestion is never authorization; never propose a merge.
- **Drafts block the merge.** The PingAir batch 2 PRs were left as drafts, so the owner's "merge N" was refused by the merge gate until each was marked ready. Mark a PR ready when it is finished.

