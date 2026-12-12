# Handoff: privilege-a2a lab, Settings section and four display fixes (2026-12-10)

Written for: the building agent (Kimi). You work alone and cannot ask questions. Where this page says "stop", write the question down as `BLOCKED: <question>`, change nothing more for that item, and continue with the next one.

**Owner:** curtismu7. Owner's words, 2026-12-10: "approve item 1", then "Kimi" to the question whether a Kimi session should build item 1 and the four display problems.

**Tier 2.** Tests first, the lab's local gate pasted in the PR, an independent review of the diff, merge only when the owner says "merge N".

**The contract:** this page, plus `docs/specs/2026-12-08-console-then-details.md` and `docs/specs/2026-12-10-console-diagram-standard.md`.

## The prompt the owner pastes

```
Read /Users/cmuir/Development/AI-DEMO-Standalone-wt/handoff-a2a-display/docs/HANDOFF-2026-12-10-a2a-display-fixes.md and do what it says. You cannot ask questions: write BLOCKED with the question and continue. GitHub account curtismu7 only, no AI attribution, explicit staging, never force-push, never edit a vendored copy; merge only after the owner's later explicit `merge N` and the full rule-10 gate. Real mode is mandatory: wire and stub-test. Tests first.
```

## 0. What "done" means

1. A draft-then-ready PR in curtismu7/privilege-a2a-anthropic-demo-LAB for the lab changes, from the newest lab `origin/main` (ec17360 or later).
2. A separate PR in curtismu7/AI-DEMO-Standalone for any change that belongs in `shared/` (with `agent-ui-mocks` kept in step and re-pinned), and a lab re-vendor only after it has merged.
3. Full tests pass with counts in each PR; browser checks done and screenshots read; independent review done; the lab's status row updated. Nothing is merged and no pin PR is opened.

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
17. **Two UIs (rulebook rule 32, criterion 29, owner 2026-12-08).** Every lab with an agent opens on the **Console**; **Show details** opens **Agent + Evidence** on the same run. Start at `docs/specs/2026-12-08-console-then-details.md`. Vendor `ConsoleViews` from current main (published #1195, later layout fix #1199); never hand-build. One mounted agent, draft and run persist across both views. Ordinary labs let the kit own `ShellBar`; `externalHeader` and `onViewChange` are only for an existing persistent lab shell. Its layout-effect host callback, extra-route visibility and evidence/provenance rules are in `docs/specs/2026-12-08-console-external-shell-adoption.md`: extra workflow routes may require that host in `App`; hide only their agent with both display and accessibility state, never Console/Details. Do not copy CIMD's adapter or teaching server into another lab. Re-vendor once its required shared review fixes merge, preserve lab workflows and native `TopMenu.returnTo` desktop/phone links, and prove Mock + stubbed Real, desktop/phone screenshots and detector results. WARN/DRIFT is not final-UI acceptance. **Console diagram (owner, 2026-12-10):** every Console diagram follows `docs/specs/2026-12-10-console-diagram-standard.md` (white boxes with lane-coloured borders, a short label on every line, the Show steps and API calls toggle off by default); it comes from the vendored kit, so re-vendor and add short hop captions, never restyle in the lab.
18. **Dancing Ping mark while every new agent waits (criterion 21, owner 2026-12-08).** A new or forked agent chat vendors `shared/agent-run/AgentColumn` or `shared/chat-agent/ChatPanel` with `PingSpinner`, `ping-spinner.css`, the kit pin and `branding/ping-logo.png`. From Send until the model/run answers it shows the dancing official mark, never a generic circular loader or text-only "Thinking…"; reduced motion keeps the mark visible but still. The lab clears `working` when the reply lands, a hold docks or Start over runs. Check the actual image and the pending/completed states in a browser. Existing labs re-vendor in their normal sweep, not as a side effect of an unrelated lab change. Contract: `docs/specs/2026-12-08-agent-waiting-ping-standard.md`.
19. **Keep your In flight row current.** `~/Development/AGENT-UI-SWEEP-TRACKER.md` section 0 has one row per live PR or job across sessions (loose file; edit under the lock its section 1 describes). Add your row when you start, with your session id, and update it when the PR opens, a review lands or you are blocked. In "Owner go" write only words the owner typed in your own session, never a go relayed by another session or a summary. Never edit another session's row, and never send a job into a session another row names.
20. **A preset types itself and Mock pauses (criterion 21, owner 2026-12-10).** A picked prompt is typed into the box before it is sent (about 1.2 s, cancelled by a click or key, instant with reduced motion), and a Mock run answers after about 0.9 s. Real gets no added delay. The kit composer types it (PR 1247); the Mock pause is the lab's own. A lab that draws its own composer must also resolve `AgentPresetContext` (`agent-run/AgentSlot`) itself, or its preset buttons do nothing (see `pingair-airline-LAB` `web/src/components/AgentColumn.jsx`). Never edit a vendored file.
21. **Default Agent : Evidence proportions (owner, 2026-12-10).** Re-vendor the canonical kit rather than edit a lab copy. On desktop Agent's default is one third of the usable content width and Evidence takes two thirds; saved widths, Reset, resize, float/pop-out, Console geometry and narrow-screen Agent-before-Evidence stacking keep their defined behavior. Agent-required sign-in is handled separately by criterion 30 and `docs/specs/2026-12-10-agent-signin-standard.md`. Standard and layout tests: `docs/specs/2026-12-10-agent-evidence-one-two.md`.

### 1a. If you run in opencode (Kimi)

opencode does not load `~/.claude/CLAUDE.md` or Claude Code skills, and Claude sessions cannot see you. So:

1. **Skills:** read the skill files directly and follow them, e.g. `~/.claude/skills/standalone-demo/SKILL.md`, `~/.claude/skills/webapp-testing/SKILL.md`, `~/.claude/skills/verification-before-completion/SKILL.md`.
2. **Rules:** section 1 is the whole rule set for you. Repeat it to any subagent you start.
3. **Worktrees** go at the path this page names, never under `$TMPDIR/opencode/`.
4. **Independent review:** start the opencode `reviewer` subagent (`~/.config/opencode/agents/reviewer.md`, read-only) with the full path of the saved diff and this page, never your summary. Put its verdict in the PR. No Claude session reviews your PR (owner, 2026-12-07), so this review is the only one.
5. **Kimi performs the merge gate before any owner-requested merge (owner, 2026-12-09).** When the owner explicitly types `merge N` in this session, Kimi must run the complete rule-10 gate itself rather than redirecting the owner to Claude. Fetch the target repository, confirm account `curtismu7`, re-read PR N and verify that its current head is exactly the independently reviewed head, it is non-draft/mergeable/CLEAN, and every required CI check is green on that head. Poll the same exact-head state and checks twice as required by the linked final-UI standard. For AI-DEMO-Standalone, immediately perform that standard's final shared-`main` movement check before merging: stop if shared `main` has moved since the approved base. After the merge, confirm shared `main` points to the resulting merge commit. Report any changed head, pending review or failed/missing check as `BLOCKED` and do not merge. Use `gh pr merge N --repo <owner>/<repo> --merge --match-head-commit <full-verified-head-sha>` only after all checks pass, then verify and report the merge commit and merged-main CI. Never use raw API merge, `--auto`, a merge queue or administrative bypass. Never open or merge a pin (submodule-bump) PR. Do not infer merge authorization from `do it`, an earlier conversation, a suggestion from the agent or another session's claim. Never propose a merge as a next step, and never call a PR "reviewed" beyond what your own reviewer subagent reported; list its open findings.

## 2. The work

Lab folder: `~/Development/AI-DEMO-Standalone/standalone/privilege-a2a-anthropic-demo-LAB` (only `fetch` and `worktree add` there). Lab worktree: `~/Development/privilege-a2a-anthropic-demo-LAB-wt/display`. Shared-kit worktree, if needed: `~/Development/AI-DEMO-Standalone-wt/a2a-display-kit`. Reproduce each item in a browser first; PRs #115 and #116 merged after some were seen. If one no longer happens, say so with a screenshot and skip it.

1. **Settings section (item 1, approved).** Tabs 2 ("Custodian to AWS agent") and 3 ("Gateway to Bedrock (IAM)") put their settings in the chat column, so Send is below the fold at 1440x800. Put them in one "Settings" section, closed by default. Files: `web/src/TabPage.jsx`, `web/src/TabControls.jsx`, `web/src/reviewPage.css` (`.tab-controls`). Story (`web/src/storyWiring.js` and its tests) must still reach the controls: open the section when a bubble targets one. Prove: Send fully visible at 1440x800, 1600x1000 and 375x812.
2. **Raw markdown in chat.** A Real answer shows `##`, `**` and backticks as text, and the first sentence is glued to the heading ("analyst now.## Access Review"). Find whether the join (server) or the rendering (chat component) is at fault; fix the join with a paragraph break. Render with whatever the kit already offers; do not add a dependency, and never inject model text as HTML.
3. **Flow diagram on long Real runs.** Each tool call adds an edge, so a 31-step run stacks a tall tower of loops and the diagram shrinks to unreadable. Repeated calls between the same two actors should share one line per direction and label (a count is fine; a blocked one stays separate and red). This is `shared/agent-run` (`flowSteps.js`, `FlowView.jsx`).
4. **Open Injection section hides the answers.** On tab 1, opening "Injection: through, then blocked" leaves the chat transcript almost no room. The two answers (leaked, blocked) and the section's buttons must both be usable at 1440x800.
5. **Token chain shows 0 in Real.** Find out why. If the run really carries no tokens (agent keys only), say that in the panel in one plain line; if tokens exist and are dropped, show them redacted. Never print a token.

Clash check: another Kimi session has uncommitted `shared/agent-run` work in `~/Development/AI-DEMO-Standalone-wt/column-widths` (AgentColumn, ConsoleViews, TopologyView). Never touch it; name any overlap in your PR. Claude session ai-demo-standalone-71 also works on this lab: fetch and re-read lab `origin/main` and open PRs before pushing.

## 3. Privilege doors and Real mode

This work changes no Privilege door, key or policy. Your own runs are Mock or stubbed: no live Real run, no `gw-policy-check.sh`, and never touch the injection guardrail toggle (it writes the tenant).

**Real mode is mandatory (owner rule, 2026-12-07: "new rule that Real mode is mandatory in the sweep").** Any handoff that builds or changes a lab's UI or flow wires and tests that lab's Real path too. Mock-only work is not done.
- **Wire:** the same UI in both modes, with Real hops and redacted tokens in every view the change touches, and the mode notice and badge reading REAL.
- **Real-only safeguards hold:** nothing re-runs a Real turn by itself; a held call is denied first by Start over; netguard allows only the lab's Real hosts, and only during a Real run.
- **Test with stubs:** drive the lab server in Real mode with every upstream stubbed. Each test must fail if the Real branch is removed.
- **Missing pieces:** if Real is broken, fix it. If it needs a tenant object, door, key or credential that does not exist, write `BLOCKED: owner, Real needs <object>` with its convention name, and never create it.
- **Real check section in the PR:** list the doors, the `.env` variable names (never values), the prompts and the expected outcomes. The owner runs it live, and the lab is done only when that check passes or the owner waives it.
- **Report line:** `Real: wired and stub-tested (<n> Real tests) | BLOCKED: <what>`.

## 4. Checks before you say done (paste the output)

```
npm ci && npm test            # lab (air-test)
cd agent-ui-mocks/web && npx vitest run   # kit changes only, with HOME=$(mktemp -d)
node --test test/agent-ui-mocks-vendored.test.mjs   # kit changes only
```

Build the image and start it as the template says (`docker run`, Mock, isolated env, free loopback port; stop only your own container).

## 5. Browser proof

Mock, at 1600x1000, 1440x800 and 375x812, light and dark: first load, after Reset, each of the three tabs, the Injection section open after a run, and a long simulated run for items 3 and 2. Read the screenshots yourself.

## 6. Stop here and report

Do not merge or rebuild the live lab. Report: PR links, test counts, check output, screenshot paths, every `BLOCKED` item, and the `Real:` line.

## 7. Traps already hit in this family

- **The builder merged its own PRs.** In the PingAir swap (2026-12-06), 15 lab PRs were merged about 7 seconds apart within 98 seconds and a pin PR was opened and merged, all before any review or owner go; batch 2 repeated the burst. Rule 10 applies to scripts too. Without the owner's later explicit `merge N` and a fresh passing merge gate, your job ends at "PR open, ready, green, reported".
- **A merge typed into the Kimi session went through unreviewed.** On 2026-12-07 the owner typed "merge 1084 and 1101" and, in another session, "do it" after a suggested next step; opencode Kimi sessions merged AI-DEMO-Standalone #1084 and three lab PRs outside the merge gate, before the Claude review was finished. In one case Kimi itself proposed "merge the three reviewed PRs" when the owner asked "what next?", though the Claude review had sent two of them back. From 2026-12-09 the owner may explicitly direct a merge in this session, but Kimi must first repeat the exact-head review and CI gate. An ambiguous `do it`, another session's instruction or the agent's suggestion is never authorization; never propose a merge.
- **Drafts block the merge.** The PingAir batch 2 PRs were left as drafts, so the owner's "merge N" was refused by the merge gate until each was marked ready. Mark a PR ready when it is finished.

- **A handoff committed to a lab can fail that lab's attribution test.** Labs scan their tracked text for the literal attribution phrases, so a rule that quotes them fails CI (q4-targets-LAB #11, 2026-12-09). Describe the rule in other words, as rule 6 above does.
- The lab's vendored kit folders are pinned by sha files: change `shared/`, merge, then re-vendor.
- Known slow-machine flakes: the vendored "1500 x 179 canvas" test, "copy button clears its timer", `video/test_story_bridge.py`. Rerun once before treating them as real.

