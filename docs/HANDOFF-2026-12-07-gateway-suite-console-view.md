> **Current standard (owner, 2026-12-08):** every lab opens on the **Console**; **Show details** opens **Agent + Evidence** (`docs/specs/2026-12-08-console-then-details.md`). Where this page says otherwise about layout, the standard wins.

> **Current standard (2026-12-08):** `docs/specs/2026-12-08-console-then-details.md` (Console first, Show details = Agent + Evidence). It wins where this page differs.

# Handoff: add a "Console" view to gateway-suite-LAB, keeping today's UI (2026-12-07)

Written for: the building agent (Kimi Pro, GLM or a Claude agent). You work alone and cannot ask questions. Where this page says "stop", write the question down as `BLOCKED: <question>`, change nothing more in that lab, and continue with the next step that does not depend on it.

**Owner:** curtismu7. Owner's words, 2026-12-07: "I want to take one of our apps that matches this closely and add a new UI (keep the old UI) based on this". Chosen: gateway-suite-LAB, PingFederate.

**Tier 2.** Tests first, the local gate pasted in the PR, an independent review of the diff, no merge.

**The contract:** `docs/specs/2026-12-07-gateway-suite-console-view.md` (next to this file). Where this page and the spec disagree, the spec wins, and you write BLOCKED.

## 0. What "done" means

1. One PR in `gateway-suite-LAB` from branch `feat/console-view`, ready, CI green, not merged.
2. Spec criteria 1 to 7 and every unhappy path have a test, with counts in the PR.
3. Sections 4 and 5 output and screenshot paths in the PR; independent review done.
4. The lab's row in `~/Development/UI-STANDARD-STATUS.md` and your In flight row are current.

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
17. **Consumer agent by default (rulebook rule 32, owner 2026-12-07).** Any lab with an agent opens on the consumer view: the lab's site with the agent in a corner panel, or the full-page chat. Show details opens today's Agent + Evidence page on the same run. Draw it with the kit's `ConsumerViews`, vendored byte for byte from AI-DEMO-Standalone `main` as it is today, with `site.js` as data only. Never hand-build the views or add a second agent UI. Rules: `docs/specs/2026-12-07-consumer-first-standard.md`. Steps: `docs/HANDOFF-2026-12-07-consumer-agent-ui.md` Phase B. Example: poppy-demo-LAB #87. `check-agent-standard` row `29.default` reports a lab that skips it.
18. **Keep your In flight row current.** `~/Development/AGENT-UI-SWEEP-TRACKER.md` section 0 has one row per live PR or job across sessions (loose file; edit under the lock its section 1 describes). Add your row when you start, with your session id, and update it when the PR opens, a review lands or you are blocked. In "Owner go" write only words the owner typed in your own session, never a go relayed by another session or a summary. Never edit another session's row, and never send a job into a session another row names.

### 1a. If you run in opencode (Kimi)

opencode does not load `~/.claude/CLAUDE.md` or Claude Code skills, and Claude sessions cannot see you. So:

1. **Skills:** read the skill files directly and follow them, e.g. `~/.claude/skills/standalone-demo/SKILL.md`, `~/.claude/skills/webapp-testing/SKILL.md`, `~/.claude/skills/verification-before-completion/SKILL.md`.
2. **Rules:** section 1 is the whole rule set for you. Repeat it to any subagent you start.
3. **Worktrees** go at the path this page names, never under `$TMPDIR/opencode/`.
4. **Independent review:** start the opencode `reviewer` subagent (`~/.config/opencode/agents/reviewer.md`, read-only) with the full path of the saved diff and this page, never your summary. Put its verdict in the PR. A Claude session also reviews every Kimi PR.
5. **Kimi never merges, even when asked in this session.** The merge gate that checks the reviewed head and green checks runs only in Claude Code, so a merge from opencode skips it. If the owner types "merge N" (or "do it" after you name a merge) in your session, do not run it: reply "Merges go through Claude: ask the Claude session to merge #N." This covers `gh pr merge`, the API, auto-merge and pin PRs. Never propose a merge as a next step, and never call a PR "reviewed" unless the Claude review on the PR says it is clean; list the open review findings instead.

## 2. The work

Worktree: `/Users/cmuir/Development/gateway-suite-LAB-wt/console-view`, made from `/Users/cmuir/Development/AI-DEMO-Standalone/standalone/gateway-suite-LAB` (`origin/main`, 8dd523f when written). pingfederate-LAB at `.../standalone/pingfederate-LAB` is read-only source (`git show origin/main:<file>`).

Read first: the spec, the lab's `CLAUDE.md`, the reference captures the spec names (look at the screenshots), `server/src/app.js` (`/api/chat` SSE), `web/src/tabs/EndToEndTab.jsx`.

1. Copy the spec into the lab as `docs/specs/2026-12-07-console-view.md`.
2. **Server, Mock:** port the exchange chain and mock PingFederate; add token and step events to the chat stream for the Console only (Classic's events unchanged); policy name on blocks; the bob.reyes ticket and "What are you allowed to do?" in `mockAgent.js`. Commit with test counts. Review before step 3.
3. **Web:** switcher, Console view, new diagram file, token panel, pop-outs, Step, Settings. Commit. Review.
4. **Real:** `GWS_PF_*` settings, netguard, stubbed-upstream tests, `.env.example`, README, mode-modal lines passed from `App.jsx` (never edit the vendored modal). Commit. Review.

Reuse `FlowDiagram`, `JsonPane`, `FloatingDialog` and the existing chat path before writing new code. Use the shared palette tokens. No new dependencies.

Note: the shared `~/Development/.env` sets `CENTRAL_AGENT_A2A_URL`, so the lab starts in **Real** unless you isolate the env (rule 7).

## 3. Privilege doors and Real mode

No Privilege door is touched.

**Real mode is mandatory** (spec "Real mode"). Wire it and test with every upstream stubbed; each Real test must fail if the Real branch is removed. If the PingFederate clients do not exist, that is the owner's step: never create them. PR "Real check" section: the `.env` variable names (never values), what the PingFederate needs (JWT access tokens, pi.flow sign-in client, two actor and two exchange clients), the prompts and expected outcomes. Report line: `Real: wired and stub-tested (<n> Real tests) | BLOCKED: <what>`.

## 4. Checks before you say done (paste the output)

```
npm ci && npm test && npm run doctor
node ~/Development/demo-kit-base/scripts/conformance.mjs . --tier=Demo
gitleaks detect --no-banner
```

**Build the image and start it.** With OrbStack, build from your worktree and run with `docker run` (never compose, no env file) under your own name on a free `127.0.0.1` port, in Mock. Paste `GET /api/health` and `GET /api/info` (must say mock), load the page, then remove only your container.

## 5. Browser proof

Your own server on a free loopback port, Mock, isolated env. Spec criteria 2 to 6, and Classic once, in light and dark at 1600px and 375px. Screenshots in `$TMPDIR`; read them yourself.

## 6. Stop here and report

Do not merge, pin, add proxy routes or releases. Report: PR link, test counts, check output, screenshot paths, every `BLOCKED` and `PARKED` item, and the `Real:` line.

## 7. Traps already hit in this family

Keep these in every handoff:
- **The builder merged its own PRs.** In the PingAir swap (2026-12-06), 15 lab PRs were merged about 7 seconds apart within 98 seconds and a pin PR was opened and merged, all before any review or owner go; batch 2 repeated the burst. Rule 10 applies to scripts too. Your job ends at "PR open, ready, green, reported".
- **A merge typed into the Kimi session went through unreviewed.** On 2026-12-07 the owner typed "merge 1084 and 1101" and, in another session, "do it" after a suggested next step; opencode Kimi sessions merged AI-DEMO-Standalone #1084 and three lab PRs outside the merge gate, before the Claude review was finished. In one case Kimi itself proposed "merge the three reviewed PRs" when the owner asked "what next?", though the Claude review had sent two of them back. Section 1a item 5: never propose a merge, and send the owner to the Claude session instead.
- **Drafts block the merge.** The PingAir batch 2 PRs were left as drafts, so the owner's "merge N" was refused by the merge gate until each was marked ready. Mark a PR ready when it is finished.

