# Handoff: finish, verify and open the lab-gate PR (2026-12-07)

Written for: the building agent (Kimi Pro in opencode). You work alone and cannot ask questions. Where this page says "stop", write the question down as `BLOCKED: <question>`, change nothing more for that item, and continue with the next step that does not depend on it.

**Owner:** curtismu7. Owner's words, 2026-12-07: "We have to find a way to do these upgrades faster. We have over 100", then "do all four, start with lab-gate", then "push everything to opencode that we can".

**Tier 2.** lab-gate decides whether lab PRs look ready to merge, so a false PASS ships defects to colleagues. Tests first, meta CI green, an independent review of the diff, and the owner merges.

**The contract:** `/Users/cmuir/Development/AI-DEMO-Standalone-wt/lab-gate/docs/specs/2026-12-07-lab-gate.md`. Where this page and the spec disagree, the spec wins, and you write BLOCKED.

## The prompt the owner pastes

```
Read /Users/cmuir/Development/AI-DEMO-Standalone-wt/lab-gate/docs/HANDOFF-2026-12-07-lab-gate.md and do what it says. Work only in that worktree (branch feat/lab-gate) and report as its section 6 says.
You cannot ask questions: write BLOCKED with the question and continue with the next step that does not depend on it.
GitHub account curtismu7 only, no AI attribution, explicit staging, never force-push, never edit a vendored copy, your own runs Mock or stubbed unless this page says otherwise, never merge. Real mode is mandatory: wire and stub-test the lab's Real path (section 3). Tests first.
```

## 0. What "done" means

1. `scripts/lab-gate.mjs`, `scripts/lab-gate.config.json` and `scripts/lab-gate.test.mjs` implement every check (A-P), the output contract and the unhappy paths in the spec.
2. Unit tests cover PASS and FAIL for each check, and each test fails if its check is removed (prove it for at least checks G, K, L and M by deleting the check locally, running the test, and restoring it).
3. `node --test test/*.test.mjs scripts/*.test.mjs` is green, run on the Air.
4. The seven live acceptance runs in spec section "Acceptance" give the stated results, pasted in the PR (status lines only, never matched text).
5. A test proves a fake secret in a PR body or added line never appears in stdout or `--json`.
6. A draft PR in curtismu7/AI-DEMO-Standalone from `feat/lab-gate`, marked ready only when meta CI is green and the opencode reviewer's verdict is in the PR. Not merged.
7. The "lab-gate" row in section 0 "In flight" of `~/Development/AGENT-UI-SWEEP-TRACKER.md` updated with your session id, the PR number and its state (edit under the lock that file describes).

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
17. **Consumer agent by default (rulebook rule 32, owner 2026-12-07).** Any lab with an agent opens on the consumer view: the lab's site with the agent in a corner panel, or the full-page chat. Show details opens today's Agent + Evidence page on the same run. Draw it with the kit's `ConsumerViews`, vendored byte for byte from AI-DEMO-Standalone `main` at or after `7fe957cb`, with `site.js` as data only. Never hand-build the views or add a second agent UI. Rules: `docs/specs/2026-12-07-consumer-first-standard.md`. Steps: `docs/HANDOFF-2026-12-07-consumer-agent-ui.md` Phase B. Example: poppy-demo-LAB #87. `check-agent-standard` row `29.default` reports a lab that skips it.

### 1a. If you run in opencode (Kimi)

opencode does not load `~/.claude/CLAUDE.md` or Claude Code skills, and Claude sessions cannot see you. So:

1. **Skills:** read the skill files directly and follow them, e.g. `~/.claude/skills/standalone-demo/SKILL.md`, `~/.claude/skills/webapp-testing/SKILL.md`, `~/.claude/skills/verification-before-completion/SKILL.md`.
2. **Rules:** section 1 is the whole rule set for you. Repeat it to any subagent you start.
3. **Worktrees** go at the path this page names, never under `$TMPDIR/opencode/`.
4. **Independent review:** start the opencode `reviewer` subagent (`~/.config/opencode/agents/reviewer.md`, read-only) with the full path of the saved diff and this page, never your summary. Put its verdict in the PR. A Claude session also reviews every Kimi PR.
5. **Kimi never merges, even when asked in this session.** The merge gate that checks the reviewed head and green checks runs only in Claude Code, so a merge from opencode skips it. If the owner types "merge N" (or "do it" after you name a merge) in your session, do not run it: reply "Merges go through Claude: ask the Claude session to merge #N." This covers `gh pr merge`, the API, auto-merge and pin PRs. Never propose a merge as a next step, and never call a PR "reviewed" unless the Claude review on the PR says it is clean; list the open review findings instead.

## 2. The work

**Starting state (2026-12-07, left by a Claude session that closed).** Worktree `/Users/cmuir/Development/AI-DEMO-Standalone-wt/lab-gate`, branch `feat/lab-gate`, based on meta main `c4812ac7`. One local commit (not pushed) holds the spec, this page, the fleet re-vendor handoff and a **first draft** of the three lab-gate files plus a one-word change to `scripts/fleet-drift.mjs` (`trackedFiles` exported). The draft was written by an agent that was stopped mid-way: **nothing in it has been run or tested. Treat it as unverified.** Read it against the spec line by line; keep what is right, rewrite what is not.

Research notes the spec was built from (read them; they hold the check map and known traps):
- `/private/tmp/claude-502/s/143555997904/scratchpad/lab-gate-map.md`
- `/private/tmp/claude-502/s/143555997904/scratchpad/lab-gate-peer-notes.md`
If either is gone (temp folders get cleared), carry on from the spec alone.

Steps:
1. `git -C <worktree> fetch origin` then `git -C <worktree> rebase origin/main` (the branch is local only, so a rebase is allowed here; never force-push once pushed). Run the existing meta tests first to get a baseline.
2. **Reuse, do not copy:** import from `scripts/fleet-drift.mjs` (`PACKAGES`, `parseHistory`, `classifyBlob`, `analyseLab`, `trackedFiles`) and `scripts/lib/cli.mjs`; run the meta checkers as child processes from a detached meta worktree at `origin/main` (`check-ui-patterns.mjs`, `check-agent-standard.mjs --enforce`, the patterns of `check-no-ai-attribution.sh`). Do **not** call `check-pins.sh` (broken). A copy of `check-ui-patterns.mjs` gives a false PASS: run the real one with the full meta history. Spawn every process with an argument array, never a shell string.
3. Base and head come from `gh pr view --json baseRefOid,headRefOid` (never a merge ref). `--head <sha>` and `--allow-closed` as the spec says. Clean every temp clone and worktree in a `finally`.
4. Output: file:line, counts and rule names only. Never print matched text from a diff or PR body. Cap 20 locations per check with "+N more".
5. Write the unit tests with `scripts/lib/git-fixtures.mjs` temp repos and a gh stub (see how `scripts/fleet-drift.test.mjs` uses `scripts/lib/gh-stub.cjs`). Commit with the test counts in the message.
6. Run the seven acceptance heads from the spec. For each, also read the PR diff yourself and judge every FAIL and WARN: an expected-PASS head that FAILs is a false positive unless you can show a real defect at file:line. Fix and re-run until all seven match. If a stated reason cannot be detected without a spec change, write `BLOCKED: owner — <which check, why>`.
7. Push `feat/lab-gate`, open a **draft** PR (body: the spec link, the seven runs' status lines, test counts, the reviewer verdict, and "Real: N/A, meta tooling"), run the opencode reviewer on the saved diff, fix its findings, then `gh pr ready` when CI is green.

## 3. Privilege doors and Real mode

N/A: this work touches no Privilege door and no lab's Real path. lab-gate is read-only tooling: it must make **no writes to GitHub** (no comments, labels, merges) and no edits to `~/Development` checkouts. Its acceptance runs read PRs only.

## 4. Checks before you say done (paste the output)

```
air-test /Users/cmuir/Development/AI-DEMO-Standalone-wt/lab-gate -- node --test test/*.test.mjs scripts/*.test.mjs
node scripts/lab-gate.mjs --repo curtismu7/<repo> --pr <N> --head <full sha> --allow-closed --mode review   # x7, spec Acceptance
bash scripts/check-no-ai-attribution.sh   # if it takes a range, give it origin/main..HEAD
```

## 5. Browser proof

N/A: command-line tool, no UI.

## 6. Stop here and report

Do not merge, do not run lab-gate in a way that writes anything, and do not wire it into any lab's CI (out of scope for v1). Report: the PR link, test counts, the seven runs' status lines, the reviewer verdict, every `BLOCKED` item, and any spec point you interpreted.

## 7. Traps already hit in this family

Keep these in every handoff:
- **The builder merged its own PRs.** In the PingAir swap (2026-12-06), 15 lab PRs were merged about 7 seconds apart within 98 seconds and a pin PR was opened and merged, all before any review or owner go; batch 2 repeated the burst. Rule 10 applies to scripts too. Your job ends at "PR open, ready, green, reported".
- **A merge typed into the Kimi session went through unreviewed.** On 2026-12-07 the owner typed "merge 1084 and 1101" and, in another session, "do it" after a suggested next step; opencode Kimi sessions merged AI-DEMO-Standalone #1084 and three lab PRs outside the merge gate, before the Claude review was finished. In one case Kimi itself proposed "merge the three reviewed PRs" when the owner asked "what next?", though the Claude review had sent two of them back. Section 1a item 5: never propose a merge, and send the owner to the Claude session instead.
- **Drafts block the merge.** The PingAir batch 2 PRs were left as drafts, so the owner's "merge N" was refused by the merge gate until each was marked ready. Mark a PR ready when it is finished.

- **Send-backs this tool must catch** (spec Acceptance 1): privilege-a2a #94 renamed protected `airguard-*` role/bucket ids; agent-session-guard #5 added a retired `AG` flight number; pingair-airline #55 excluded a test and removed the `airguard-lab` stop command; mcp-elicitation #41 shipped kit copies older than their floors.
- **opencode reload cancels other sessions' tool calls.** Never run `opencode-cli reload`.
