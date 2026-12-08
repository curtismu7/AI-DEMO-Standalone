# Handoff: make cimd-LAB the first test of the two-UI standard (2026-12-08)

Written for: the building agent (Kimi Pro). You work alone and cannot ask questions. Where this page says "stop", write `BLOCKED: <question>` and continue with the next step that does not depend on it.

**Owner:** curtismu7. Owner's words, 2026-12-08: "Lets update CIMD to test that our new standard works."

**Tier 2.** Tests first, the lab's local gate pasted in the PR, your reviewer subagent on the diff, no merge.

**The contract:** `docs/specs/2026-12-08-console-then-details.md` on AI-DEMO-Standalone `main`. The spec wins over this page.

## 0. What "done" means

1. One draft PR in cimd-LAB from branch `feat/console-ui`, worktree `/Users/cmuir/Development/cimd-LAB-wt/console-ui` (made from the `standalone/cimd-LAB` checkout by `fetch` and `worktree add` only).
2. cimd-LAB opens on the Console; **Show details** opens Agent + Evidence (five views and Decision) on the same run. The lab's existing tabs stay reachable.
3. Every item in the spec's Console section is met, listed one by one in the PR as met or not.
4. A short **"Standard gaps"** section in the PR: every place the standard or the kit was unclear, missing or did not fit this lab. This is the point of the exercise.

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
10. **Never merge, in any way:** not with `gh pr merge`, the API, auto-merge or a script, and never open or merge a pin (submodule-bump) PR in AI-DEMO-Standalone. Only the owner says "merge N"; the reviewer pins. Open PRs as drafts while you work and run `gh pr ready <N>` when one is finished (green CI, review clean): the owner's merge gate refuses drafts, and "ready" still does not mean merge. Never touch a worktree, branch or uncommitted file you did not create.
11. **Screenshots, logs, diffs and drafts go in `$TMPDIR`**, never in the repo.
12. **Status file:** update the lab's row in `~/Development/UI-STANDARD-STATUS.md` whenever its status changes. It is a loose file: edit it directly and never delete another agent's row or note.
13. **Credentials:** if you create or find one, never print it. Queue it with `BW_QUEUE_AGENT="<your name>" ~/.local/bin/bw-queue add --item "<System> - <purpose> (<user>)" --username <U> --uri <URL> --note "<where it lives>" --source env-file|k8s-secret|k8s-configmap --check`, and name the item in your report.
14. **Privilege names (rulebook rule 28):** before a change touches a Privilege door, agent key or policy name (code, `.env.example`, stories, tests, docs), read `AI-DEMO2/privilege/NAMING-CONVENTION.md` on AI-DEMO2 `main`. Never rename or create a Privilege object unless section 3 says so; otherwise it is `BLOCKED: owner`.
15. **Never edit a vendored copy.** Copy from `shared/` at a merged commit and re-pin. A needed change goes into `shared/` through its own PR.
16. **Read before you build:** `~/Development/STANDALONE-RULES.md`, the lab's `CLAUDE.md`, this page, and the documents it names. Use the skills that apply (`standalone-demo`, `webapp-testing`, `verification-before-completion`).
17. **Two UIs (rulebook rule 32, criterion 29, owner 2026-12-08).** Every lab with an agent opens on the **Console**; **Show details** opens **Agent + Evidence** on the same run. Start at `docs/specs/2026-12-08-console-then-details.md`. Use the shared kit; never hand-build.
18. **Dancing Ping mark while every new agent waits (criterion 21, owner 2026-12-08).** A new or forked agent chat vendors `shared/agent-run/AgentColumn` or `shared/chat-agent/ChatPanel` with `PingSpinner`, `ping-spinner.css`, the kit pin and `branding/ping-logo.png`. From Send until the model/run answers it shows the dancing official mark, never a generic circular loader or text-only "Thinking…"; reduced motion keeps the mark visible but still. The lab clears `working` when the reply lands, a hold docks or Start over runs. Check the actual image and the pending/completed states in a browser. Existing labs re-vendor in their normal sweep, not as a side effect of an unrelated lab change. Contract: `docs/specs/2026-12-08-agent-waiting-ping-standard.md`.
19. **Keep your In flight row current.** `~/Development/AGENT-UI-SWEEP-TRACKER.md` section 0 has one row per live PR or job across sessions (loose file; edit under the lock its section 1 describes). Add your row when you start, with your session id, and update it when the PR opens, a review lands or you are blocked. In "Owner go" write only words the owner typed in your own session, never a go relayed by another session or a summary. Never edit another session's row, and never send a job into a session another row names.

### 1a. If you run in opencode (Kimi)

opencode does not load `~/.claude/CLAUDE.md` or Claude Code skills, and Claude sessions cannot see you. So:

1. **Skills:** read the skill files directly and follow them, e.g. `~/.claude/skills/standalone-demo/SKILL.md`, `~/.claude/skills/webapp-testing/SKILL.md`, `~/.claude/skills/verification-before-completion/SKILL.md`.
2. **Rules:** section 1 is the whole rule set for you. Repeat it to any subagent you start.
3. **Worktrees** go at the path this page names, never under `$TMPDIR/opencode/`.
4. **Independent review:** start the opencode `reviewer` subagent (`~/.config/opencode/agents/reviewer.md`, read-only) with the full path of the saved diff and this page, never your summary. Put its verdict in the PR. No Claude session reviews your PR (owner, 2026-12-07), so this review is the only one.
5. **Kimi never merges, even when asked in this session.** The merge gate that checks the head commit and green checks runs only in Claude Code, so a merge from opencode skips it. If the owner types "merge N" (or "do it" after you name a merge) in your session, do not run it: reply "Merges go through Claude: ask the Claude session to merge #N." This covers `gh pr merge`, the API, auto-merge and pin PRs. Never propose a merge as a next step, and never call a PR "reviewed" beyond what your own reviewer subagent reported; list its open findings.

## 2. The work

The lab already has a chat agent (`server/src/chatAgent.js`, `chat.js`, `web/src/AgentCompanion.jsx`) and no Agent + Evidence page (`docs/FINAL-UI-CONVERSION.md` step 5 says N/A; update it).

1. **Run model (do now).** From the lab's existing flows, make one agent run that reports hops, tokens, request, response and decision. Preset prompts: one allowed case and at least one refused case for each direction (PingFederate direction 1, lab authorization server direction 2, gateway simulation). Report only what the run really did; where there is no token, say so.
2. **Show details (do now).** Agent + Evidence with the shared `AgentColumn` and `EvidenceColumn`, vendored from `shared/` and pinned, fed by that run model.
3. **Console (needs the kit).** The shared `ConsoleViews` is not on AI-DEMO-Standalone `main` yet. Check whether it has landed with `gh api repos/curtismu7/AI-DEMO-Standalone/contents/shared/agent-run`. If it has not, finish steps 1 and 2, push the draft PR, and report `BLOCKED: kit`. Never hand-build a Console and never vendor from an unmerged branch.

## 3. Privilege doors and Real mode

This work touches no Privilege door. Real mode is mandatory: direction 1 talks to PingFederate (`PF_BASE_URL`, no default). Wire the same UI in Real and stub-test it with `https://pf.invalid:9031` and a stub fetch; never call a real PingFederate or the `ai-demo-pingfederate` container. The gateway simulation has no Real path and says so on screen. Put a "Real check" section in the PR for the owner.

## 4. Checks before you say done (paste the output)

The lab's `npm test`, `check-css.sh`, `check-drift.sh`, pin checks, and `node scripts/check-agent-standard.mjs` from AI-DEMO-Standalone. Build the image and `docker run` it in Mock on a free loopback port with no env file; paste `/api/health` and `/api/info`.

## 5. Browser proof

Console and Show details in light and dark at 1600px and 375px, with a refused case and the empty state. Screenshots in `$TMPDIR`; read them yourself.

## 6. Stop here and report

Draft PR link, test counts, Standard gaps, every BLOCKED item and the `Real:` line. Do not merge or pin.

## 7. Traps

- The builder never merges, even if asked in its own session.
- Never set `overflow` or a fixed `max-height` on `.agentcol__dock`.
- Do not change the PingFederate lane's server behaviour.
