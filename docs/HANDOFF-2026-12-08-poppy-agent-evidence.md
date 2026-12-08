# Handoff: Poppy opens on Agent + Evidence (2026-12-08)

Written for: the building agent (Kimi Pro). You work alone and cannot ask questions. Where this page says "stop", write `BLOCKED: <question>`, change nothing more there, and continue with the next step that does not depend on it.

**Owner:** curtismu7. Owner's words, 2026-12-08: "Agent + Evidence", then "do them in that order - Go". Poppy is the reference lab: the owner looks at it before any other lab is upgraded.

**Tier 2.** Tests first, local gate pasted in the PR, independent review of the diff, no merge.

**The contract:** `docs/UI-STANDARD-START-HERE.md` on AI-DEMO-Standalone `main` (merged in #1178).

## 0. What "done" means

1. One PR in `curtismu7/poppy-demo-LAB` from `feat/agent-evidence-layout`, ready and green, not merged.
2. Poppy opens on the Agent + Evidence page: `ShellBar`, intro line and mode badge, `AgentColumn` left, `EvidenceColumn` right, explainer card below.
3. All five views (Sequence, Movie reel, Topology, Tokens, Flow) and the decision card.
4. No Console view, no consumer view, no Show details / Console view / Classic view switching on the Agent run tab, no Try one or Try next chips (one All prompts drop-down).
5. `node scripts/check-agent-standard.mjs --root <worktree parent> --lab poppy-demo-LAB --enforce` (run from AI-DEMO-Standalone at current origin/main) shows 24 to 28 with no FAIL.
6. Full tests pass with counts in the PR; browser checks done and screenshots read.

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
17. **Agent + Evidence is the layout (rulebook rule 32, criterion 29, owner 2026-12-08).** Every lab with an agent opens on the **Agent + Evidence** page: the intro line and mode badge, `AgentColumn` docked left, `EvidenceColumn` right (the Decision is in the step detail), and the explainer card below. Do not build a Console view, an Agent + Decision panel or a consumer view. Start at `docs/UI-STANDARD-START-HERE.md`. All five views (Sequence, Movie reel, Topology, Tokens, Flow); reference picture `docs/final-ui-standard/agent-evidence-reference.png`.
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

Build in `/Users/cmuir/Development/poppy-demo-LAB-wt/agent-evidence-layout`:
`git -C /Users/cmuir/Development/AI-DEMO-Standalone/standalone/poppy-demo-LAB fetch origin`, then `worktree add <that path> -b feat/agent-evidence-layout origin/main`.
Other sessions have many Poppy worktrees (some with uncommitted Console work). Do not open, copy from or change any of them.

1. **Re-vendor** every kit Poppy uses from AI-DEMO-Standalone `origin/main`, byte for byte (`agent-run`, `evidence`, `diagram-kit`, `hop-detail`, `top-menu`, `story`, `recordings`), with their pins. `ConsoleViews.jsx` and `console.css` are not in `shared/`: delete Poppy's copies. Get `shared/` from a read-only worktree or `git show origin/main:<path>`.
2. **`web/src/AgentRunTab.jsx`:** replace `ConsoleViews` and `ConsumerViews` with the shared `AgentRunLayout`, `AgentColumn`, `EvidenceColumn` and `ShellBar`. Keep the one `ask(text)` handler, hold/sign-in beats, Start over, Step, run observability and recordings. Keep the intro and explainer content from `consoleGuide.js` / `site.js` as the intro line and explainer card.
3. **Remove the dead code and tests** that only served the Console and consumer views. Say in the PR what you removed.
4. **Story** must still play on this page in Mock and, where it did before, in Real. If the shared kit can only host auto Story through `ConsumerViews`, write `BLOCKED: kit, <detail>`; do not hand-build a host.
5. Do not pass a `views` prop to `EvidenceColumn`.

Draft PR #89 (consumer drafts) and #81 (a mock) are not yours. Leave them.

## 3. Privilege doors and Real mode

No Privilege door changes. **Real mode is mandatory:** the same page in Real with Real hops and redacted tokens in all five views, mode badge reading REAL, the issuer sign-in beat intact, nothing re-running a Real turn by itself. Test with every upstream stubbed; each test fails if the Real branch is removed. Never run Real live. PR gets a Real check section (`.env` variable names, prompts, expected outcomes) and the line `Real: wired and stub-tested (<n> Real tests) | BLOCKED: <what>`.

## 4. Checks before you say done (paste the output)

The lab's full tests, `npm run e2e`, build and doctor; its `scripts/check-ui-standard.sh`; the section 0 item 5 check; gitleaks and forbidden-strings as CI runs them. Build the image from your worktree and `docker run` it (never compose, no env file) on a free loopback port in Mock; paste `/api/health` and `/api/info`; remove only your container.

## 5. Browser proof

Against your own container: starter, a finished run, all five views and the step detail, Start over, Story; 1600px and 375px, light and dark. Screenshots in `$TMPDIR`; read them and compare with `docs/final-ui-standard/agent-evidence-reference.png`.

## 6. Stop here and report

PR link, test counts, check output, screenshot paths, every `BLOCKED`, the `Real:` line. Do not merge, pin, or rebuild the shared Poppy container.

## 7. Traps already hit in this family

Keep these in every handoff:
- **The builder merged its own PRs.** In the PingAir swap (2026-12-06), 15 lab PRs were merged about 7 seconds apart within 98 seconds and a pin PR was opened and merged, all before any review or owner go; batch 2 repeated the burst. Rule 10 applies to scripts too. Your job ends at "PR open, ready, green, reported".
- **A merge typed into the Kimi session went through unreviewed.** On 2026-12-07 the owner typed "merge 1084 and 1101" and, in another session, "do it" after a suggested next step; opencode Kimi sessions merged AI-DEMO-Standalone #1084 and three lab PRs outside the merge gate, before the Claude review was finished. In one case Kimi itself proposed "merge the three reviewed PRs" when the owner asked "what next?", though the Claude review had sent two of them back. Section 1a item 5: never propose a merge, and send the owner to the Claude session instead.
- **Drafts block the merge.** The PingAir batch 2 PRs were left as drafts, so the owner's "merge N" was refused by the merge gate until each was marked ready. Mark a PR ready when it is finished.
