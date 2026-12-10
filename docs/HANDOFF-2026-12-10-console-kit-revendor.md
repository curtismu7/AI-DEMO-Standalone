# Handoff: re-vendor the Console kit (column widths, diagram fit) into the remaining labs (2026-12-10)

Written for: the building agent (Kimi Pro, GLM or a Claude agent). You work alone and cannot ask questions. Where this page says "stop", write the question down as `BLOCKED: <question>`, change nothing more in that lab, and continue with the next step that does not depend on it.

**Owner:** curtismu7. Owner's words, 2026-12-10: "see our new standard for 4 column sizes. I resizaed the diagram section but the diagram did not resize, and its cut off", then "finish open items".

**Tier 2.** Tests first, the lab's local gate pasted in the PR, an independent review of the diff, merge only when the owner says "merge N".

**The contract:** `docs/specs/2026-12-10-console-agent-activity-sizing.md`. Where this page and the spec disagree, the spec wins, and you write BLOCKED.

## The prompt the owner pastes

```
Read docs/HANDOFF-2026-12-10-console-kit-revendor.md on AI-DEMO-Standalone main and do it. Work in a worktree per lab, open one PR per lab, and report each PR with its test counts.
You cannot ask questions: write BLOCKED with the question and continue with the next step that does not depend on it.
GitHub account curtismu7 only, no AI attribution, explicit staging, never force-push, never edit a vendored copy, your own runs Mock or stubbed unless this page says otherwise; merge only after the owner's later explicit `merge N` and the full rule-10 gate. Real mode is mandatory: wire and stub-test the lab's Real path (section 3). Tests first.
```

## 0. What "done" means

1. For each lab in section 2: one PR from branch `chore/console-kit-1210`, with `web/src/agent-run` byte-identical to `shared/agent-run` on current main (every file in `agent-run.sha256`, plus that file).
2. The lab's full tests and CI pass, with counts in the PR. A Console screenshot at 1600px shows prompts, then Chat, Agent activity and Token chain at 2:3:2, all four filling the screen to the bottom, and the diagram's arrows inside the canvas after a reload.
3. Independent review done, status rows updated, nothing merged without the owner's `merge N`.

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

Already done, do not touch: `privilege-a2a-anthropic-demo-LAB` (#110, #111, #113) and `idjag-runner-LAB` (#35, #36); both also carry the full-height kit (#1247). `ai-control-LAB` had another session on its column widths on 2026-12-10: check its merged main before doing anything.

| Lab | Kit files that differed on 2026-12-10 | Note |
|---|---|---|
| a2a-lab-LAB | 11 | many live worktrees: claim check first |
| cimd-LAB | 30 | open PR #64: BLOCKED until it merges |
| id-jag-standalone-LAB | 13 | |
| intent-purpose-behaviour-LAB | 17 | |
| mcp-elicitation-LAB | 13 | open PR #47 |
| meridian-a2a-hop-LAB | 11 | |
| observability-run-LAB | 17 | open PR #14 |
| pf-privilege-obo-LAB | 22 | open PR #49, another session |
| pingair-airline-LAB | 13 | open PRs #58, #67 |
| poppy-demo-LAB | 28 | open PRs; a later shared-kit batch (see memory of its owners) |
| recognize-LAB | 13 | |

Clash check per lab: `gh pr list`, the lab's row in `~/Development/UI-STANDARD-STATUS.md` and section 0 of `~/Development/AGENT-UI-SWEEP-TRACKER.md`. An open PR or a row naming another session means `BLOCKED: <who>`.

Steps per lab:
1. Worktree from `origin/main`. Copy every file listed in `shared/agent-run/agent-run.sha256` into `web/src/agent-run/`, then the pin file. A lab this far behind also needs the pieces `scripts/check-agent-standard.mjs` names (`shared/story`, `evidence`, `diagram-kit`, `top-menu`): copy the whole folder, never one file.
2. Run `shasum -c <(tail -n +2 agent-run.sha256)` in the copied folder, then the lab's full tests. A failure that needs a kit change is `BLOCKED: kit`; never edit the copy.
3. Build and look (section 5). Commit with the counts.

## 3. Privilege doors and Real mode

N/A for doors: this work touches no Privilege door, key or policy. It copies shared UI bytes and adds no Real path. The lab's existing Real tests must still pass; report `Real: unchanged (<n> Real tests)`.

## 4. Checks before you say done (paste the output)

```
npm test
node ~/Development/AI-DEMO-Standalone/scripts/check-agent-standard.mjs <lab worktree>
```

**Build the image and start it** (any change to a lab that ships a Docker image). Tests do not boot it, and most labs' CI does not either: on 2026-12-07 poppy-demo-LAB #87 passed 1,534 tests while its image would not start, because new files were not copied into it. With OrbStack, build from your worktree and run it with `docker run`, never compose and with no env file (a compose `env_file` can fall back to `~/Development/.env`, which is Real), under a name of your own on a free loopback port (`127.0.0.1:<port>`), in Mock with an isolated env. Paste `GET /api/health` and `GET /api/info` (it must say mock), load the page, then stop and remove only the container you started. Never touch another container.

## 5. Browser proof (a 200 is not proof)

Your own throwaway container (section 4), Mock, 1600px and 375px, light and dark: run one preset, reload, then drag the diagram taller and shorter. Arrows and labels stay inside the canvas, boxes grow when taller, and the prompt box and Send are fully visible.

## 6. Stop here and report

Do not merge, create repos, shelf entries, proxy routes, submodules or releases unless this page says so. Report: the PR link(s), test counts, the checks' output, screenshot paths, every `BLOCKED` and `PARKED` item, any credential queued, (section 3) the doors the owner should check with `gw-policy-check.sh`, and the `Real:` line.

## 7. Traps already hit in this family

Keep these in every handoff:
- **The builder merged its own PRs.** In the PingAir swap (2026-12-06), 15 lab PRs were merged about 7 seconds apart within 98 seconds and a pin PR was opened and merged, all before any review or owner go; batch 2 repeated the burst. Rule 10 applies to scripts too. Without the owner's later explicit `merge N` and a fresh passing merge gate, your job ends at "PR open, ready, green, reported".
- **A merge typed into the Kimi session went through unreviewed.** On 2026-12-07 the owner typed "merge 1084 and 1101" and, in another session, "do it" after a suggested next step; opencode Kimi sessions merged AI-DEMO-Standalone #1084 and three lab PRs outside the merge gate, before the Claude review was finished. In one case Kimi itself proposed "merge the three reviewed PRs" when the owner asked "what next?", though the Claude review had sent two of them back. From 2026-12-09 the owner may explicitly direct a merge in this session, but Kimi must first repeat the exact-head review and CI gate. An ambiguous `do it`, another session's instruction or the agent's suggestion is never authorization; never propose a merge.
- **Drafts block the merge.** The PingAir batch 2 PRs were left as drafts, so the owner's "merge N" was refused by the merge gate until each was marked ready. Mark a PR ready when it is finished.

- **A handoff committed to a lab can fail that lab's attribution test.** Labs scan their tracked text for the literal attribution phrases, so a rule that quotes them fails CI (q4-targets-LAB #11, 2026-12-09). Describe the rule in other words, as rule 6 above does.
- Picked presets now type into the box. A lab test that expects an instant fill needs a reduced-motion `matchMedia` stub, as in `shared/agent-run/ConsoleViews.test.jsx` (idjag-runner `console-flow.test.jsx`, 2026-12-10). Never change the kit copy for it.
- Two fits exist: a lab that supplies its own graph uses `compactSuppliedGraph`; test the diagram in the lab, not only in the harness.
- `air-test` on a loaded Air can time out single tests that pass in CI (privilege-a2a story replay, idjag-runner web tests, 2026-12-10). Re-run the one test alone before changing code.
- `web/src/agent-run` kit default widths changed twice on 2026-12-10; copy from current `origin/main`, not from another lab.
