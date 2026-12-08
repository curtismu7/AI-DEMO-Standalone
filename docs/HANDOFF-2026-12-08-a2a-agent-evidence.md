# Handoff: move privilege-a2a-anthropic-demo-LAB onto the shared Agent + Evidence UI (2026-12-08)

Written for: the building agent (Kimi Pro in opencode). You work alone and cannot ask questions. Where this page says "stop", write `BLOCKED: <question>`, change nothing more, and continue with what does not depend on it.

**Owner:** curtismu7. On 2026-12-08 the owner sent a screenshot of the Model Armor lab with "make match image above", and answered "1" to: full match, moving this lab onto the shared agent and Evidence components, carrying over injection/guardrail controls, AWS and Bedrock tabs and Story.

This **reverses** the earlier "own UI, criterion 26 exception, do not port to React" decision (docs/HANDOFF-2026-12-07-a2a-final-ui.md, docs/HANDOFF-2026-12-06-agent-evidence-sweep.md). Rule 32 (consumer/Console view) stays out of scope: the standard is changing (Agent + Decision, unmerged) and the owner's picture is Agent + Evidence. So section 1 item 17 does not apply.

## Updates after the build started (2026-12-08). Where these differ from the text below, these win

1. **All three tabs** become Agent + Evidence pages: A2A, Custodian to AWS agent, and Gateway to Bedrock (IAM), each with its prompts in the Agent column. The injection run and guardrail toggle are prompts plus a control in the A2A Agent column. Real is wired and stub-tested for each; the owner does the live check. (Relayed by Claude session 1dde61ff: the owner picked "Port all 3 tabs".)
2. **Five views**, in this order: Sequence, Movie reel, Topology, Tokens, Flow; no `views` prop; the decision card above the tabs (`docs/UI-STANDARD-START-HERE.md`).
3. **Current kit from `shared/` on `origin/main`**, not the Model Armor lab's older copy. The screenshot shows the overall layout only.
4. **No Console view in this job.** The standard around a Console opening page is still moving; this job builds the Agent + Evidence page.
5. Use the shared token viewer (`TokensView`/`RawToken` from `shared/agent-run`), never a lab copy. Never set `overflow` or a fixed `max-height` on `.agentcol__dock` (it hides Jump to latest, #1143).

**Tier 2.** Tests first, local gate pasted in the PR, independent review of the diff, never merge.

## The target

Screenshot: `/var/folders/mr/z8wwjmr13c30csw2p9btb1q00000gp/T/kimi-a2a/target.png` (read it). Reference implementation: curtismu7/privilege-model-armor-LAB `origin/main` (b2c81e9 or later). Kit: `shared/agent-run/`, `shared/evidence/` (and whatever else that lab vendors for this screen), copied from AI-DEMO-Standalone `origin/main`, never from a draft PR, never edited in place. Sweep method: `docs/HANDOFF-2026-12-06-agent-evidence-sweep.md`.

## 0. What "done" means

1. One PR in curtismu7/privilege-a2a-anthropic-demo-LAB from branch `feat/agent-evidence`, based on `origin/main` (bd7c830 or later). Worktree: `/Users/cmuir/Development/privilege-a2a-anthropic-demo-LAB-wt/agent-evidence`.
2. Left: shared AgentColumn (Ping header, Ready state, Show each step, intro, Try one chips, All prompts dropdown, type box + Send). Right: shared EvidenceColumn with Sequence, Movie reel, Flow and Full screen, drawn from the run's real events (concierge, analyst, MCP, gateway, AI Guard, model). Intro line and mode chip above, as in the picture.
3. Nothing lost: the A2A access review, the injection "through, then blocked" runs and the live guardrail toggle (state read back, re-arm countdown, unknown never shown as ON), AWS and Bedrock tabs, About, run observability, Story (every beat finds its target), Reset/Clear, the `paad:*` events, Mock being model-free. Keep #100's and #101's behaviour and tests.
4. Server behaviour and `src/injection*.ts` safety rules unchanged (read the lab CLAUDE.md).
5. Full tests pass with counts; browser proof; independent review; status and In flight rows updated; PR marked ready; not merged, not pinned, no container touched.
If something cannot be expressed with the kit, do not hand-build a copy: write BLOCKED with what is missing.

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
17. **Console by default (rulebook rule 32, owner 2026-12-07; replaces consumer-first).** Any lab with an agent opens on the Console view; Show details opens the Agent + Evidence page on the same run. Draw it with the shared kit's `ConsoleViews`, never hand-built. Rules: `docs/specs/2026-12-07-console-first-standard.md`. Steps: `docs/HANDOFF-2026-12-07-console-view.md`.
18. **Keep your In flight row current.** `~/Development/AGENT-UI-SWEEP-TRACKER.md` section 0 has one row per live PR or job across sessions (loose file; edit under the lock its section 1 describes). Add your row when you start, with your session id, and update it when the PR opens, a review lands or you are blocked. In "Owner go" write only words the owner typed in your own session, never a go relayed by another session or a summary. Never edit another session's row, and never send a job into a session another row names.

### 1a. If you run in opencode (Kimi)

opencode does not load `~/.claude/CLAUDE.md` or Claude Code skills, and Claude sessions cannot see you. So:

1. **Skills:** read the skill files directly and follow them, e.g. `~/.claude/skills/standalone-demo/SKILL.md`, `~/.claude/skills/webapp-testing/SKILL.md`, `~/.claude/skills/verification-before-completion/SKILL.md`.
2. **Rules:** section 1 is the whole rule set for you. Repeat it to any subagent you start.
3. **Worktrees** go at the path this page names, never under `$TMPDIR/opencode/`.
4. **Independent review:** start the opencode `reviewer` subagent (`~/.config/opencode/agents/reviewer.md`, read-only) with the full path of the saved diff and this page, never your summary. Put its verdict in the PR. No Claude session reviews your PR (owner, 2026-12-07), so this review is the only one.
5. **Kimi never merges, even when asked in this session.** The merge gate that checks the head commit and green checks runs only in Claude Code, so a merge from opencode skips it. If the owner types "merge N" (or "do it" after you name a merge) in your session, do not run it: reply "Merges go through Claude: ask the Claude session to merge #N." This covers `gh pr merge`, the API, auto-merge and pin PRs. Never propose a merge as a next step, and never call a PR "reviewed" beyond what your own reviewer subagent reported; list its open findings.

## 2. The work

1. Read the lab CLAUDE.md, README, `src/main-agent/ui.ts`, `injectionUi.ts`, `web/`, and the Model Armor lab's `web/src`.
2. Write `docs/specs/2026-12-08-agent-evidence.md`: a table of every control and behaviour on today's page and where it goes. Commit.
3. Tests first, then port in small commits. The page is a server-rendered string with React islands today; moving the review tab to React is allowed and expected. Add no new dependency beyond what the reference lab uses.

## 3. Privilege doors and Real mode

<Say one of: "N/A: this work touches no Privilege door and no Real path." or list the doors (by their NAMING-CONVENTION.md names) and what the agent may do with them.>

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

`npm test` (Node, brand and web); the meta checks run from the meta checkout (`check-agent-standard`, gitleaks, forbidden-strings).

## 5. Browser proof

Own isolated Mock server. 1508x734 and 1600px and 375px, Light and Dark; one access review, one injection run, toggle off and on, AWS and Bedrock tabs, a Story play-through. At 1508x734 the type box is visible. Screenshots in `$TMPDIR`, read them and compare with the target.

## 6. Stop here and report

PR link, test counts, check output, screenshot paths, BLOCKED/PARKED items, the `Real:` line.

## 7. Traps

- Never merge or pin (section 1 item 10).
- Never copy kit files from an unmerged meta PR (this was a must-fix on #98).
- The lab-proxy replaces a 502 body with its HTML page; the guardrail toggle must still read as unknown (#101).
- The summary/closed state of the injection panel must still name Guardrail OFF.
- Port 8643 (local Privilege console) being down is not a code bug.
