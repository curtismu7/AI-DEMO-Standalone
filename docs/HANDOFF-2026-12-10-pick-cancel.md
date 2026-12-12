# Handoff: a click or key while a pick types must cancel the send (shared kit, 2026-12-10)

Written for: the building agent (Kimi Pro in opencode). You work alone and cannot ask questions. Where this page says "stop", write `BLOCKED: <question>` and continue with whatever does not depend on it.

**Owner:** curtismu7. Owner's words, 2026-12-10: "fix it", about this bug. **Tier 2:** shared code every lab copies.

**The bug.** In `shared/agent-run/AgentColumn.jsx` a picked prompt is typed into the box, held 600 ms, then sent. Only editing the box (or a run starting) calls it off. A click elsewhere, Escape or an arrow key during visible typing still sends once (reproduced in coding-agents-LAB, PR 62).

**The contract:** `docs/specs/2026-11-29-final-ui-standard.md` on `main`, "The visitor watches it being typed": a click or a key while it types calls it off and sends nothing.

## The prompt the owner pastes

```
Read the handoff file named in the message and do what it says. GitHub account curtismu7 only, no AI attribution, explicit staging, never force-push, never merge.
```

## 0. What "done" means

1. One draft PR on `curtismu7/AI-DEMO-Standalone` from `fix/pick-cancel`, from the latest `origin/main`, in worktree `/Users/cmuir/Development/AI-DEMO-Standalone-wt/pick-cancel`. Ready only when CI is green and your reviewer has no open P0-P2 findings. Never merge.
2. While a pick is typing, and during the 600 ms hold before the send, a pointer press anywhere or a key press (a lone modifier does not count) cancels: no request, and what is in the box stays there for the visitor. The press still does its normal job (a click on another control still works; picking another prompt starts that one). Escape and arrow keys count. This covers every path that types: the chooser, starter cards, Console preset prompts, `pickerRef.fill`.
3. Unchanged: the pick that starts the typing does not cancel itself (mouse and keyboard); reduced motion still fills and sends; `fillOnly` drafts; Send while typing is ignored.
4. Tests that fail without the fix, for: click outside, Escape, ArrowRight, a press during the hold, picking a second prompt (exactly one request, the second), and a keyboard pick still sending.
5. Pin file `agent-run.sha256` regenerated without dropping a line, and the mirror `agent-ui-mocks/web/src/agent-run/` synced. Run the same gates CI runs and paste the counts.
6. Real browser proof of the cancel and of a normal send. Screenshots in `$TMPDIR`, never committed.
7. Do not re-vendor any lab. Add your row to section 0 of `~/Development/AGENT-UI-SWEEP-TRACKER.md`.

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

First list open PRs that touch `shared/agent-run/AgentColumn.jsx` and say in your PR which will conflict; do not change them. Then tests, fix, pin, mirror, gates, browser, reviewer, PR. Report: what you changed, check counts, BLOCKED items.
