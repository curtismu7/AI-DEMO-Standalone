# Handoff: move labs to the Console view (2026-12-07)

Written for: the building agent (Kimi Pro, GLM or a Claude agent). You work alone and cannot ask questions. Where this page says "stop", write `BLOCKED: <question>`, change nothing more there, and continue with the next step that does not depend on it.

**Owner:** curtismu7. Owner's words, 2026-12-07: "we need to use this instead of our consumer agent ui. Update the standard and lets port Poppy to it". Show details stays, today's UI stays switchable, the consumer jobs stop.

**Tier 2.** Tests first, local gate pasted in the PR, independent review of the diff, no merge.

**The contract:** `docs/specs/2026-12-07-console-first-standard.md` (next to this file). It wins over this page.

## 0. What "done" means

Your lab's PR (draft until the kit is merged and re-pinned), spec rules 29.1 to 29.9 tested with counts, browser proof, independent review, status and In flight rows current. Not merged.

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
17. **Console by default (rulebook rule 32, owner 2026-12-07; replaces consumer-first).** Any lab with an agent opens on the Console view; Show details opens the Agent + Evidence page on the same run. Draw it with the shared kit's `ConsoleViews`, never hand-built. Keep the lab's existing top menu. Supply the lab's own `intro`: short use-case summary, four steps, collapsed explanations of its actual APIs, actor tooltips and trace subtitles. Poppy is the worked example; CIMD and other use cases follow the same contract. Rules: `docs/specs/2026-12-07-console-first-standard.md` and its Agent + Decision amendment. Steps: `docs/HANDOFF-2026-12-07-console-view.md`.
18. **Keep your In flight row current.** `~/Development/AGENT-UI-SWEEP-TRACKER.md` section 0 has one row per live PR or job across sessions (loose file; edit under the lock its section 1 describes). Add your row when you start, with your session id, and update it when the PR opens, a review lands or you are blocked. In "Owner go" write only words the owner typed in your own session, never a go relayed by another session or a summary. Never edit another session's row, and never send a job into a session another row names.

### 1a. If you run in opencode (Kimi)

opencode does not load `~/.claude/CLAUDE.md` or Claude Code skills, and Claude sessions cannot see you. So:

1. **Skills:** read the skill files directly and follow them, e.g. `~/.claude/skills/standalone-demo/SKILL.md`, `~/.claude/skills/webapp-testing/SKILL.md`, `~/.claude/skills/verification-before-completion/SKILL.md`.
2. **Rules:** section 1 is the whole rule set for you. Repeat it to any subagent you start.
3. **Worktrees** go at the path this page names, never under `$TMPDIR/opencode/`.
4. **Independent review:** start the opencode `reviewer` subagent (`~/.config/opencode/agents/reviewer.md`, read-only) with the full path of the saved diff and this page, never your summary. Put its verdict in the PR. A Claude session also reviews every Kimi PR.
5. **Kimi never merges, even when asked in this session.** The merge gate that checks the reviewed head and green checks runs only in Claude Code, so a merge from opencode skips it. If the owner types "merge N" (or "do it" after you name a merge) in your session, do not run it: reply "Merges go through Claude: ask the Claude session to merge #N." This covers `gh pr merge`, the API, auto-merge and pin PRs. Never propose a merge as a next step, and never call a PR "reviewed" unless the Claude review on the PR says it is clean; list the open review findings instead.

## 2. The work

Your prompt names your lab. Do only your part.

### A. Poppy session: kit first, then Poppy

1. Kit: worktree `/Users/cmuir/Development/AI-DEMO-Standalone-wt/console-kit`, branch `feat/console-views`, from `origin/main`. Build `ConsoleViews` in `shared/agent-run/` as spec section 3 says, reusing what the kit has (read `shared/agent-run/README.md`, `ConsumerViews.jsx`, `TopologyView.jsx`, `TokensView.jsx`). Update the pin file and README, and point `check-agent-standard` row 29.default at `ConsoleViews`. Draft PR, tests, review. Do not delete `ConsumerViews` (Poppy uses it as Classic).
2. Poppy: its own worktree `/Users/cmuir/Development/poppy-demo-LAB-wt/console-view` from `origin/main` (consumer view merged in #87). Vendor the kit from your kit branch commit and say that SHA in the PR; re-pin after the kit merges. Console default, Show details unchanged, Classic = today's site and full page. Draft PR.
3. In your report, give the kit PR number, head SHA and how a lab wires `ConsoleViews` (props and an example).

### B. pingair, hitl, jit, ai-policies, ai-control sessions: prepare now, wire when the kit is announced

Your parked consumer branch is not merged and is not the target any more. Keep the PR open as a draft and keep working on that branch.
1. Now: remove the consumer-view wiring (`ConsumerViews`, `site.js`, the vendored consumer files) while keeping every fix that is not consumer-specific; prepare the lab's data for Console (hops, categorised prompts, tokens and trace from the run record) with tests. These labs have no Classic view: today's page on `main` is Details. ai-control-LAB (added 2026-12-07, owner) is built on a local branch with no `main` yet; its Agent + Evidence page is Details.
2. Then, only if `/Users/cmuir/Development/AI-DEMO-Standalone-wt/console-kit` already has a committed `ConsoleViews` that your coordinator named to you: wire it. Otherwise report `BLOCKED: kit, ConsoleViews not published` and stop. Never hand-build a Console.

## 3. Privilege doors and Real mode

Touch no Privilege object. **Real mode is mandatory:** the same Console in Real with real hops and redacted secrets, stub-tested; each Real test fails without the Real branch. Report line: `Real: wired and stub-tested (<n> Real tests) | BLOCKED: <what>`.

## 4. Checks before you say done

The lab's full tests, doctor, build, pins, gitleaks and `check-agent-standard`; build the image and boot it in Mock with `docker run`, no env file; paste the output.

## 5. Browser proof

Your own Mock server on a free loopback port. Console, Show details, back, (Classic) in light and dark at 1600px and 375px, with a long answer, a refusal and an empty state. Screenshots in `$TMPDIR`; read them.

## 6. Stop here and report

PR links, test counts, screenshot paths, every `BLOCKED`, and the `Real:` line.

## 7. Traps already hit in this family

Keep these in every handoff:
- **The builder merged its own PRs.** In the PingAir swap (2026-12-06), 15 lab PRs were merged about 7 seconds apart within 98 seconds and a pin PR was opened and merged, all before any review or owner go; batch 2 repeated the burst. Rule 10 applies to scripts too. Your job ends at "PR open, ready, green, reported".
- **A merge typed into the Kimi session went through unreviewed.** On 2026-12-07 the owner typed "merge 1084 and 1101" and, in another session, "do it" after a suggested next step; opencode Kimi sessions merged AI-DEMO-Standalone #1084 and three lab PRs outside the merge gate, before the Claude review was finished. In one case Kimi itself proposed "merge the three reviewed PRs" when the owner asked "what next?", though the Claude review had sent two of them back. Section 1a item 5: never propose a merge, and send the owner to the Claude session instead.
- **Drafts block the merge.** The PingAir batch 2 PRs were left as drafts, so the owner's "merge N" was refused by the merge gate until each was marked ready. Mark a PR ready when it is finished.
