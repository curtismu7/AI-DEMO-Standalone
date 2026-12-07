# Handoff: fleet re-vendor of shared kits, spec + dry-run tooling (2026-12-07)

Written for: the building agent (Kimi Pro in opencode). You work alone and cannot ask questions. Where this page says "stop", write the question down as `BLOCKED: <question>`, change nothing more for that item, and continue with the next step that does not depend on it.

**Owner:** curtismu7. Owner's words, 2026-12-07: "We have to find a way to do these upgrades faster. We have over 100" (121 labs), "do all four" (step 2 of four is this one: copy a shared kit at one meta commit into every lab that uses it, re-pin, open PRs in bulk), then "push everything to opencode that we can".

**Tier 2.** The script writes into every lab. Tests first, meta CI green, independent review, the owner merges, and **the owner gives a separate go before any real (non-dry) run**.

**The contract:** the spec you write in step 1, `docs/specs/2026-12-07-fleet-revendor.md`. Until it exists, this page is the contract.

## The prompt the owner pastes

```
Read /Users/cmuir/Development/AI-DEMO-Standalone-wt/lab-gate/docs/HANDOFF-2026-12-07-fleet-revendor.md and do what it says. Build in a new worktree /Users/cmuir/Development/AI-DEMO-Standalone-wt/fleet-revendor (branch feat/fleet-revendor from origin/main) and report as its section 6 says.
You cannot ask questions: write BLOCKED with the question and continue with the next step that does not depend on it.
GitHub account curtismu7 only, no AI attribution, explicit staging, never force-push, never edit a vendored copy, your own runs Mock or stubbed unless this page says otherwise, never merge. Real mode is mandatory: wire and stub-test the lab's Real path (section 3). Tests first.
```

## 0. What "done" means

1. A one-page spec `docs/specs/2026-12-07-fleet-revendor.md` (goal, acceptance criteria as runnable checks, unhappy paths, out of scope), written **before** code, following `~/.claude/skills/spec-first/SKILL.md`.
2. The smallest change to the existing tools (`scripts/revendor-all.mjs`, `scripts/rollout-palette.mjs`, `scripts/fleet-drift.mjs`) that lets one command re-vendor a whole shared **kit folder** (not only single files) into every lab that carries it, at one named meta commit, with its pins, in dry run by default.
3. Unit tests for every new path; `node --test test/*.test.mjs scripts/*.test.mjs` green on the Air.
4. A **dry run** over the whole fleet for `shared/agent-run` at current meta `main`, its plan pasted in the PR (lab, action, files, BLOCKED reasons; no file contents).
5. A draft meta PR from `feat/fleet-revendor`, ready only when CI is green and the opencode reviewer's verdict is in it. Not merged.
6. A row in section 0 "In flight" of `~/Development/AGENT-UI-SWEEP-TRACKER.md` with your session id, the PR and its state (edit under the lock that file describes).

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

**What exists already (read these first, in full):**
- `scripts/revendor-all.mjs`: copies a *changed shared file* into each lab that already carries a file of that basename, re-pins hashes in `*.sha256`, bare-hash files and code constants, reports DIVERGED copies, BLOCKS a lab on a stale reference it cannot edit. Dry run by default.
- `scripts/rollout-palette.mjs`: drives revendor-all per lab: isolated worktree, commit, push, PR, and (with `--merge` / `--merge-meta`) merge and pin. **You must never use `--yes`, `--merge` or `--merge-meta`, and never add a code path that merges.** Merging is the owner's, through a Claude session.
- `scripts/fleet-drift.mjs`: `PACKAGES` (the kits and their lab paths), `analyseLab` (CURRENT / BEHIND / DIVERGED per kit per lab). `PACKAGES` lacks chat-agent, recordings, run-observability, gateway-trace, return-link, help-dialog and verify-mark; adding what you need is in scope.
- On branch `feat/lab-gate` (not merged yet), `scripts/lab-gate.mjs` checks one lab PR; do not depend on it in code, but say in the spec how a bulk run would call it per PR before `gh pr ready` once it lands.

**Steps:**
1. Write the spec. Answer at least: how a kit folder is located in a lab (kits sit at different lab paths, e.g. hop-detail is at `server/src/vendor/` with `hop-detail.sha256`); what happens to a file the new kit version adds or removes; how DIVERGED copies and labs with open PRs touching the kit are skipped and reported; how the source commit is named and must be on meta `main`; what the PR body says (kit, meta sha, test counts, "Real:" line). Two plausible designs on any point: put both in the spec and write `BLOCKED: owner — <choice>`, then build the part that does not depend on it.
2. Commit the spec alone first.
3. Build test-first. Reuse; do not fork these scripts into a new copy unless the spec explains why.
4. Dry run against the labs. Use a folder of fresh **detached worktrees** of the labs under `$TMPDIR` as `--root`, never `~/Development/AI-DEMO-Standalone/standalone/`. Paste the plan.
5. Push, open a **draft** PR, run the opencode reviewer on the saved diff, fix, `gh pr ready` when CI is green.

## 3. Privilege doors and Real mode

N/A: this work touches no Privilege door and no lab's Real path. It must make **no writes to any lab repo** (no branch push, no PR, no commit) in this job: lab PRs happen only in a later run the owner approves.

## 4. Checks before you say done (paste the output)

```
air-test /Users/cmuir/Development/AI-DEMO-Standalone-wt/fleet-revendor -- node --test test/*.test.mjs scripts/*.test.mjs
node scripts/<your entry point> <dry-run flags for shared/agent-run at origin/main> --root <tmp folder of lab worktrees>
bash scripts/check-no-ai-attribution.sh
```

## 5. Browser proof

N/A: command-line tool, no UI.

## 6. Stop here and report

Do not run anything that pushes to a lab, opens a lab PR or merges. Report: the PR link, the spec path, test counts, the dry-run plan summary (labs to update / current / diverged / blocked), the reviewer verdict, and every `BLOCKED` item.

## 7. Traps already hit in this family

Keep these in every handoff:
- **The builder merged its own PRs.** In the PingAir swap (2026-12-06), 15 lab PRs were merged about 7 seconds apart within 98 seconds and a pin PR was opened and merged, all before any review or owner go; batch 2 repeated the burst. Rule 10 applies to scripts too. Your job ends at "PR open, ready, green, reported".
- **A merge typed into the Kimi session went through unreviewed.** On 2026-12-07 the owner typed "merge 1084 and 1101" and, in another session, "do it" after a suggested next step; opencode Kimi sessions merged AI-DEMO-Standalone #1084 and three lab PRs outside the merge gate, before the Claude review was finished. In one case Kimi itself proposed "merge the three reviewed PRs" when the owner asked "what next?", though the Claude review had sent two of them back. Section 1a item 5: never propose a merge, and send the owner to the Claude session instead.
- **Drafts block the merge.** The PingAir batch 2 PRs were left as drafts, so the owner's "merge N" was refused by the merge gate until each was marked ready. Mark a PR ready when it is finished.

- **Hand re-vendoring by an LLM was the slow path this replaces** (2026-12-07): mcp-elicitation #41 shipped kit copies older than the floor; copies must come byte for byte from one meta commit, re-pinned.
- **The hop-detail `// Vendored from` header makes a copy DIVERGED** in fleet-drift; handle it explicitly in the spec.
- **opencode reload cancels other sessions' tool calls.** Never run `opencode-cli reload`.
