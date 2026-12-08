# Handoff: Poppy moves onto the merged shared Console kit (2026-12-08)

Written for: the building agent (Kimi Pro). You work alone and cannot ask questions. Where this page says "stop", write `BLOCKED: <question>`, change nothing more there, and continue with the next step that does not depend on it.

**Owner:** curtismu7. Owner's words, 2026-12-08: "console is first and then when they hit 'Show details' they see Agent + Evidence. so all apps need both", then "go" to moving Poppy first. The owner looks at Poppy before any other lab.

**Tier 2.** Tests first, local gate pasted in the PR, independent review of the diff, no merge.

**The contract:** `docs/specs/2026-12-08-console-then-details.md` and `shared/agent-run/README.md`, section "Console first, then Agent + Evidence", on AI-DEMO-Standalone `origin/main`.

## 0. What "done" means

1. One PR in `curtismu7/poppy-demo-LAB` from `feat/shared-console-kit`, ready and green, not merged.
2. Poppy's `agent-run`, `evidence`, `top-menu` and every other vendored kit are byte-for-byte copies of AI-DEMO-Standalone `origin/main`, with pins. No lab-only edit remains in a vendored folder.
3. It opens on the Console; Show details opens Agent + Evidence with all five views and the Decision, on the same run, with no new request.
4. A preset fills the box and sends once. Intro, four steps, API guide, Request and Response in Activity, collapsible and resizable panels, shared token viewer.
5. `check-agent-standard.mjs --enforce --lab poppy-demo-LAB` (from AI-DEMO-Standalone `origin/main`) has no FAIL.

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

`git -C /Users/cmuir/Development/AI-DEMO-Standalone/standalone/poppy-demo-LAB fetch origin`, then `worktree add /Users/cmuir/Development/poppy-demo-LAB-wt/shared-console-kit -b feat/shared-console-kit origin/main`. Do not open, copy from or change any other Poppy worktree.

1. **Before copying, list what Poppy's vendored folders have that `shared/` lacks** (`diff` each file). Poppy #90 to #92 changed the Console in the lab. For anything Poppy has that the shared kit does not, write `BLOCKED: kit, <file and behaviour>` and say whether copying would lose it. Never edit a vendored copy to keep it.
2. Copy the kits from `origin/main` (`git show origin/main:<path>` or a read-only worktree), including new files, with pins.
3. Fix lab-owned wiring (`web/src/AgentRunTab.jsx`, `App.jsx`) to the README contract. Keep the one `ask(text)` handler, sign-in beat, Start over, Step, Story, recordings and run observability.
4. Use only what is merged. An `externalHeader` / `onViewChange` API is another session's unmerged work: if Poppy needs it, write `BLOCKED: kit`.

Draft PRs #81 and #89 are not yours.

## 3. Privilege doors and Real mode

No Privilege door changes. **Real mode is mandatory:** the same screens in Real, mode badge REAL, redacted tokens, nothing re-runs a Real turn by itself. Test with every upstream stubbed; each test fails if the Real branch is removed. Never run Real live. PR gets a Real check section and the `Real:` line.

## 4. Checks before you say done (paste the output)

Full tests, `npm run e2e`, build, doctor, `scripts/check-ui-standard.sh`, the section 0 item 5 check, gitleaks and forbidden-strings. Build the image and `docker run` it (never compose, no env file) on a free loopback port in Mock; paste `/api/health` and `/api/info`; remove only your container.

## 5. Browser proof

Against your container: Console starter, a preset run, Activity and tokens, resize and collapse, Show details with all five views, back to Console, Start over, Story; 1600px and 375px, light and dark. Screenshots in `$TMPDIR`; read them and compare with `docs/console-view-mock/index.html`.

## 6. Stop here and report

PR link, test counts, check output, screenshot paths, every `BLOCKED`, the `Real:` line. Do not merge, pin, or rebuild the shared Poppy container.

## 7. Traps already hit in this family

Keep these in every handoff:
- **The builder merged its own PRs.** In the PingAir swap (2026-12-06), 15 lab PRs were merged about 7 seconds apart within 98 seconds and a pin PR was opened and merged, all before any review or owner go; batch 2 repeated the burst. Rule 10 applies to scripts too. Your job ends at "PR open, ready, green, reported".
- **A merge typed into the Kimi session went through unreviewed.** On 2026-12-07 the owner typed "merge 1084 and 1101" and, in another session, "do it" after a suggested next step; opencode Kimi sessions merged AI-DEMO-Standalone #1084 and three lab PRs outside the merge gate, before the Claude review was finished. In one case Kimi itself proposed "merge the three reviewed PRs" when the owner asked "what next?", though the Claude review had sent two of them back. Section 1a item 5: never propose a merge, and send the owner to the Claude session instead.
- **Drafts block the merge.** The PingAir batch 2 PRs were left as drafts, so the owner's "merge N" was refused by the merge gate until each was marked ready. Mark a PR ready when it is finished.
