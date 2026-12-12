# Handoff: one PR per app for the Agent + Evidence standard and the PingAir brand (2026-12-06)

> **HISTORICAL BACKGROUND — NOT A CURRENT START PATH.** This handoff's Agent + Evidence landing-page migration is superseded by the Console-first, complete-feature contract. New work uses `docs/HANDOFF-2026-12-12-complete-agent-app-ui.md`; the old A2A-specific reusable migration and prior halt are superseded. The older instructions below remain only for historical context and never restore obsolete routes or erase required features. Current target: `docs/specs/2026-12-08-console-then-details.md` and `docs/specs/2026-12-12-complete-console-evidence-standard.md`.

> **Historical process note — follows [`HANDOFF-TEMPLATE.md`](HANDOFF-TEMPLATE.md).** This page was written before the template, so its section numbers are its own and stay as they are: the template's sections 1 and 1a are sections 1 and 1a here, and the template's section 3 (Privilege doors and the gateway policy check) is section 2.5 here. Where this page and the template differ, this page wins for this sweep.

## 0. Who this is for, and when you may start

**For:** a building agent (Kimi Pro, or a Claude agent) that updates **one lab at a time** and cannot ask the author questions. Where this page says "stop", you write the question down and change nothing in that lab (section 2.4).

**Owner:** curtismu7. Owner's words, 2026-12-06: "we started on new Agent and Evidence standard and a sweep (and single app) update so they all match our new standard ... pingair should be updated during our sweep (and single app) updates. ... Each app is its own PR, and its own merge."

**Tier 2.** Colleagues and customers use these labs. So: tests first, the lab's local gate pasted in the PR, an independent review of the diff, and merge only when the owner says "merge N" for that PR.

**What one app's PR does:**
- The lab's demo view becomes the shared **Agent column** (a chat; standard criteria 20, 21, 24, 25) beside the shared **Evidence column** (Sequence, Movie reel, Topology, Tokens, Flow, and the Run record toggle; criterion 26). That view is the landing view.
- Training, teaching and talk-track text leaves the demo view for other tabs.
- If the lab still shows an older airline name, it moves to **PingAir Airlines** from the shared brand file, in the same PR.

**"Done" for one app** means all of this is true:
1. One PR in the lab's repo, from branch `feat/agent-evidence`, with every item of section 3 done or written as `N/A: <reason>` or `PARKED: <what it waits for>`.
2. The lab's full tests pass (shared kit tests included, and `airlineBrand.test.mjs` when the brand applies), with command and counts in the PR. A failure already red in the baseline (section 3, "Before step a") does not block "done": list it in the PR beside the baseline run.
3. The browser checklist (step 3g) is done in Mock, and you read the screenshots yourself.
4. An independent review has read the diff, and its findings are fixed or answered.
5. The tracker row and the status file row say `PR open` (section 1, rule 12).
6. You have **not** merged. The owner merges.

**The gates. No app starts until all three are open:**
1. The owner has approved **mock v2**: https://local.ping-devops.com:5461/#chat (poppy-demo-LAB branch `mock/evidence-agent-v2`). The static reference for every new criterion is `docs/final-ui-standard/after-hitl-full-app-2026-12-06.html` (the approved 11-30 whole-app mock with criteria 21 to 27 added and a "What's new" layer that marks each change). It is the reference for every lab once approved (standard criterion 26, status line). Once approved, it supersedes the older Evidence mock (poppy-demo-LAB#81, :5460) named in tracker rule 7. The reference is the commit tracker row 4b names as approved, not a later one.
2. The owner has approved both **pilots**: `poppy-demo-LAB` and `aeroguard-agent-governance-LAB`. Those two belong to the "Claude (Evidence)" session. Never claim them.
3. **How you know:** open `~/Development/AGENT-UI-SWEEP-TRACKER.md`, section 2 "Order of work". Row **4b**'s Status must say the owner approved mock v2. Row **6** ("Owner review of both pilots") must say the owner approved both. Row **7** ("Fleet") must no longer say `after 6`. If any of the three is not so, stop: write `BLOCKED: gate closed (tracker section 2 rows 4b/6/7)` in your report and change nothing.

## 1. Rules that never bend

Repeat these to any subagent you start.

1. **One worktree per app.** `git -C <lab checkout> fetch origin`, then `git -C <lab checkout> worktree add ~/Development/agent-evidence-wt/<lab> -b feat/agent-evidence origin/main`. Name the folder exactly `<lab>` (the checks find the lab by folder name). The lab checkout is usually `~/Development/AI-DEMO-Standalone/standalone/<lab>`: you only run `fetch` and `worktree add` there, nothing else. Never edit the shared checkout `~/Development/AI-DEMO-Standalone` or its `standalone/<lab>` folders. Ignore `standalone/coding-agents-LAB-cursor-mock/`.
2. **GitHub account `curtismu7` only.** Run `gh auth status | grep Active` before any push. If it is not `curtismu7`, run `gh auth switch --user curtismu7`. Take the repo name from `git -C <lab> remote get-url origin`, not from the folder (`agent-preferences-lab` has no `-LAB`; folder `intent-console-lab-LAB` is repo `intent-console-LAB`).
3. **Commit identity:** `git -c user.name=curtismu7 -c user.email=49688644+curtismu7@users.noreply.github.com commit -m "..."`.
4. **Stage files by name.** Never `git add -A` or `git add .`.
5. **Never** force-push, `git stash`, `pkill -f`, or kill a process by port. Stop only a process you started, by the PID you wrote down. Catch up by merging `origin/main` into your branch. `git fetch` and re-read the PR head right before every push.
6. **No AI attribution anywhere:** no `Co-Authored-By` trailer, no "Generated with ..." line, in commits, PR bodies, comments or files. Run the lab's `scripts/check-no-ai-attribution.sh` (where it has one) before you push.
7. **Your own runs are Mock or stubbed, isolated** (Real is still mandatory to wire and test with stubs: section 2.6). Every test run, server and browser run: `T=$(mktemp -d); HOME=$T STANDALONE_ENV=$T/none.env <command>`. The first thing you read from a server you started is `GET /api/info`; it must say `source: mock`. Never run a lab live in Real and never call a tenant (Real-mode tests with every upstream stubbed are required: section 2.6). Never run a take, rehearsal or e2e against a server you did not start (the owner's running labs and the lab-proxy are theirs).
8. **Heavy work goes to the MacBook Air:** `air-test <worktree> -- <command>` (tests, builds, `npm ci`). It syncs only tracked files, so `git add` new files first. On exit 3 (Air unreachable or busy) run locally, one test file at a time with `--testTimeout=60000` for vitest, and write "tests ran locally: Air unreachable" in the PR. The Air has no `.env` and no tenant credentials, so rule 7's `HOME` override applies to local runs and servers only; do not wrap `air-test` in it. Exception to rules 7 and 8: the package install of step a runs locally without the `HOME` override (it needs your npm cache and must write the lockfile back).
9. **Never rebuild, restart or stop a container.** Docker is OrbStack only. Rebuilding a lab after merge is the owner's step, through the Demo Shelf.
10. **Never merge.** Never mark another agent's PR. Never touch a worktree, branch or uncommitted file you did not create.
11. **Screenshots, logs, diffs and drafts go in `$TMPDIR`** (or your session scratch folder), never in the repo.
12. **Two files to keep current, both loose files outside any repo (edit directly, keep other agents' notes):**
    - The tracker `~/Development/AGENT-UI-SWEEP-TRACKER.md`. Edit it only under the lock. Either write your edit as a small Python script and run `~/Development/agent-ui-sweep-tracker-edit.sh <your-script.py>` (it waits for the lock, runs the script, releases the lock), or follow tracker rule 2 by hand: `mkdir ~/Development/.agent-ui-sweep.lock` (if it fails, wait 10 s and retry), re-read the file, edit, `rmdir ~/Development/.agent-ui-sweep.lock`. Never hold the lock while you build. Never remove a lock you did not take.
    - The status file `~/Development/UI-STANDARD-STATUS.md`: update the lab's row whenever its status changes (global rule 15).
13. **Credentials:** none are needed. If you create or find one, never print it. Queue it: `BW_QUEUE_AGENT="<your name>" ~/.local/bin/bw-queue add --item "<System> - <purpose> (<user>)" --username <U> --uri <URL> --note "<where it lives>" --source env-file|k8s-secret|k8s-configmap --check`, and name the item in your report.
14. **Privilege names:** if the lab's change touches a Privilege door, agent key or policy name (in code, `.env.example`, stories, tests or docs), read `AI-DEMO2/privilege/NAMING-CONVENTION.md` on AI-DEMO2 `main` first. Never rename a Privilege object in this sweep; a rename is `BLOCKED: owner` (privilege-gateway-client-LAB's doors are Privilege objects: never rename them).
15. **Never edit a vendored copy.** Copy from `shared/` at a merged commit and re-pin. A needed change goes into `shared/` through its own meta PR (tracker rule 3), never into a lab.
16. **Read before you build:** `~/Development/STANDALONE-RULES.md`, the lab's `CLAUDE.md`, this page, and the documents section 3 points at. Check the skills list and use the ones that apply (`standalone-demo`, `webapp-testing`, `verification-before-completion`).

### 1a. If you run in opencode (Kimi)

opencode does not load the owner's `~/.claude/CLAUDE.md` or Claude Code skills, and Claude sessions cannot see you (`ListAgents` does not list you). So:

1. **Skills (rule 16):** read the skill files directly and follow them: `~/.claude/skills/standalone-demo/SKILL.md`, `~/.claude/skills/webapp-testing/SKILL.md`, `~/.claude/skills/verification-before-completion/SKILL.md`.
2. **Rules:** section 1 is the whole rule set for you; nothing else is loaded. Repeat it to any subagent you start.
3. **Claim first, every time** (section 2.2): the tracker claim is the only way other agents know a lab is yours. Write `Kimi (opencode) <YYYY-MM-DD HH:MM>` in `Claimed by`.
4. **Worktrees** go at `~/Development/agent-evidence-wt/<lab>` exactly (rule 1), never under `$TMPDIR/opencode/` (the checks find the lab by folder name).
5. **Independent review (step h):** start the opencode `reviewer` subagent (`~/.config/opencode/agents/reviewer.md`, read-only) with the full path of the saved diff, this page and `docs/specs/2026-11-29-final-ui-standard.md`, never your summary. Write "Independent review: opencode reviewer subagent" and its verdict in the PR. A Claude session also reviews every Kimi PR when it opens (owner, 2026-12-06); that does not replace yours.

## 2. Choosing an app

### 2.1 Which labs

The list is the tracker's section 4 table. Its **Status** column decides:

| Status | Meaning | You do |
|---|---|---|
| `go` (Status `todo`, Survey says `go`) | Already near the agent interface; no function is lost | Build it (section 3). |
| `report-first` | Moving to Agent + Evidence would lose a function. The conflict is written in tracker section 5 | Read the lab's paragraph in section 5. Build only if the owner's answer is written there, in the row's `Open PRs / in flight` cell, or in a file either of them links (airguard-LAB's answers are in `~/Development/AGENT-UI-SWEEP-airguard-conflicts-2026-12-06.md` §6), and it says how to keep each function. No answer: skip, report it. |
| `BLOCKED: …` | The row names what it waits for | Do not touch. Report it. Start only when every condition the row (or the file it links) names is met and the owner has changed the Status. |
| `skip` | In flight elsewhere (an open PR or another agent's uncommitted work) | Do not touch. Report it. |
| `claimed` by someone else | Another agent owns it | Do not touch, ever. A claim with no update for 24 hours: write `STALE?` in the row's `Open PRs / in flight` cell; still do not take it. |

The tracker section 4 table has no Notes column. Wherever this page or the tracker's rules say "Notes", write in the `Open PRs / in flight` cell.

**A `go` row is report-first anyway** when its survey object's `conflictNotes` or `evidenceColumn` names a lab-owned evidence wrapper (its own file that renders the views instead of the shared `EvidenceColumn`) or a view the shared column lacks. Write the conflict in tracker section 5, set the row `report-first`, change nothing in the lab, and go to the next one. Known: **hitl-mfa-lab-LAB** (its own `web/src/RunEvidence.jsx` with a sixth "Raw event" view, imported read-only run files, a run download, and "Timeline" as the Sequence label; section 5 trap 2).

Order: `go` rows top to bottom, then `report-first` rows that have the owner's answer.

Per-lab detail (file and line for the teaching text, vendored kits, hand-edits, open PRs, constraints) is in `~/Development/AGENT-UI-SWEEP-SURVEY-2026-12-06.json`: one object per lab with `lab`, `teachingOnDemoView`, `evidenceColumn`, `vendoredHandEdited`, `openPRs`, `inFlight`, `constraints`, `conflictNotes`. Read your lab's object before you start. It was measured on 2026-12-06: re-check anything it says about PRs.

A lab that is **not** in tracker section 4 but still shows an older airline name gets a brand-only PR, exactly as `docs/HANDOFF-2026-12-05-pingair-swap.md` says (its own branch `feat/pingair-brand` and title). This page does not change that recipe (owner answer, 2026-12-06: brand-only PRs for those labs, without waiting).

### 2.2 Claim it

Under the lock (rule 12): write `<your agent name> <YYYY-MM-DD HH:MM>` in the row's `Claimed by`, set Status `claimed`, add one line at the top of the Progress log (section 6). Status words, in order: `todo`, `claimed`, `building`, `PR open`, `owner review`, `merged`, `pinned`. Side states: `BLOCKED: owner — <question>`, `report-first`, `skip`.

### 2.3 Clash check (before the first edit)

```bash
gh pr list -R curtismu7/<repo> --state open
gh pr diff <n> -R curtismu7/<repo> --name-only      # for each open PR
gh pr list -R curtismu7/AI-DEMO-Standalone --state open
git -C <lab checkout> worktree list; git -C <lab checkout> branch -a
```

- An open lab PR that changes the shell, the chat (`chat/agent-driver`), the agent or evidence files, the vendored kits, `cast.js`/story data, README or talk track: **skip the lab**, write `BLOCKED: in flight, PR #<n>`, and release your claim. Never push to that PR's branch.
- A `palette-rollout-*` or `palette-pins-*` branch: same.
- An open **meta** PR that changes `shared/agent-run`, `shared/evidence`, `shared/diagram-kit`, `shared/hop-detail` or `shared/chat-agent`: wait for it (standard §6b item 1), write `BLOCKED: waits for meta PR #<n>`.
- Someone's uncommitted work in a worktree of this lab: leave that worktree alone (it is theirs). **Skip the lab** (`skip`, with the worktree path) only if its dirty or unmerged files overlap the files you will change, or it was touched in the last 48 hours (`git -C <worktree> status --short`, file times). Otherwise build, and list the worktree in the PR body.

### 2.4 When you would ask the owner

You cannot ask. Make no change in that lab for that reason. Write `BLOCKED: <reason with file or PR>` and the exact question in the tracker row (Status `BLOCKED: owner — <question>`), in tracker section 5 if it is a conflict, and in your report. Then go to the next lab.

### 2.5 Privilege doors (the template's section 3)

Your own runs are Mock or stubbed (rule 7), so you never call a door and you **do not run** `~/Development/AI-DEMO2/scripts/gw-policy-check.sh`. Instead, list in your report (section 6) every Privilege door the lab uses, by the name in its `.env.example`, code or stories (for example `lab-banking-full`, `lab-banking-limited`, `lab-banking-blocked`), or write `none`. The owner runs the check on those doors before the lab's first Real take: it prints the policy each SE gateway node holds for a door (`-full` = `.*`, `-limited` = the 7 read-only tools, `-blocked` = no policy) and exits 1 when the nodes differ. Never rename a door (rule 14).

### 2.6 Real mode is mandatory

**Real mode is mandatory (owner, 2026-12-07: "Make sure we are wiring real mode on the sweep as well. Its mandatory").** Every lab PR wires and tests its **Real** path through the new UI, not Mock only. Mock-only work is not done.
1. **Same UI, both modes.** In Real, the run shows in every view the PR touches (the site panel, the full page and the details page with the five evidence views), with Real hops, tokens redacted as the server already does (`hop-detail` `redact`), and the mode notice and badge reading REAL. Show details shows the same Real run; nothing re-runs.
2. **The Real-only rules hold:**
   - a reload never re-runs a Real turn, and a held or working turn is never restored (29.9);
   - Start over denies a held call first, with the product's own deny (criterion 25);
   - the recordings capture route exists only in Real (B7);
   - Story's Play for me never approves a hold in Real (B8);
   - the netguard allows only the lab's own Real hosts, and only during a Real run.
3. **Tested with stubs, never live by you.** Add Real-mode tests that drive the lab server with its upstreams stubbed (the lab's existing fake `fetch` or Real test harness; build one if the lab has none). Cover, where the lab has them:
   - an allowed, a refused and a held use case, each with the right outcome and Real hops whose tokens are redacted;
   - no unexpected host contacted;
   - one web render per view with `/api/info` stubbed to `source: real`.
   A test that passes in Mock and Real alike is not a Real test: it must fail if the Real branch is removed.
4. **Broken or missing Real is in scope.** If the lab's Real path does not work today, wire it. If it needs a tenant object, a door, a key or a credential that does not exist, do not create one: write `BLOCKED: owner, Real needs <object>` with the name it should have under `AI-DEMO2/privilege/NAMING-CONVENTION.md`, and finish the rest.
5. **The owner's live check closes it.** You never run live Real (no tenant, no MFA tap). In the PR, add a **Real check** section:
   - the doors (`Doors for the owner: ...`);
   - the `.env` variable **names** Real needs (never values);
   - the exact prompts to type;
   - the outcome each must give.
   The owner runs `~/Development/AI-DEMO2/scripts/gw-policy-check.sh <door>` and those prompts. The PR is not done until the owner reports the Real check passed, or waives it in the PR.

## 3. The one-PR recipe

One worktree, one branch `feat/agent-evidence`, one PR. Do the steps in this order. Commit per step. Set the tracker row to `building` when you start step a.

**Meta checkout for scripts and copies.** The shared checkout's working tree is dirty and can lag `origin/main`. So pick the meta commit `M` once and make a read-only meta worktree at it; run every meta script in this page from there (shown as `$MW`):

```bash
git -C ~/Development/AI-DEMO-Standalone fetch origin
M=$(git -C ~/Development/AI-DEMO-Standalone rev-parse origin/main)   # name it in the PR
MW=$TMPDIR/meta-$M; git -C ~/Development/AI-DEMO-Standalone worktree add --detach "$MW" "$M"
```

Remove it when the PR is pushed (`git -C ~/Development/AI-DEMO-Standalone worktree remove "$MW"`). Use **bash** for every command block in this page: in zsh, `$M:shared/...` is read as a history modifier and fails with "bad substitution". Write `${M}:shared/...` anyway.

**Before step a, take a baseline** (save the outputs in `$TMPDIR`; anything already red is reported, not fixed here):
- `node scripts/fleet-drift.mjs --lab <lab> --root ~/Development/AI-DEMO-Standalone/standalone --json` from `$MW` (it reads the lab's `origin/main`, not your branch).
- `node scripts/check-ui-patterns.mjs --root ~/Development/agent-evidence-wt --app <lab>` from `$MW`.
- The lab's own tests (rule 8). Note the counts.
- Classify the lab (`docs/CONVERT-A-LAB-TO-FINAL-UI.md` step 1): does it have `docs/FINAL-UI-CONVERSION.md`? A shared or own `EvidenceColumn`? Story mode (`web/src/story/`)? A take (`video/take.py`)? A business story (`cast.js`, vertical packs)? A chat of its own?

### a. Re-vendor the merged shared kit, byte for byte

Use the meta commit `M` from "Meta checkout" above for every package, and name it in the PR. Do every copy below in **one bash script** (never zsh; section 5 trap 18), with `META`, `M` and `W` set at its top:

```bash
#!/bin/bash
set -euo pipefail
META=~/Development/AI-DEMO-Standalone; M=<full sha>; W=~/Development/agent-evidence-wt/<lab>
show() { git -C "$META" show "${M}:shared/$1"; }
# vend <package> <the lab's folder for it> <pin file>: the pin's first line must carry "Re-pin: shasum -a 256 <files>".
vend() {
  local head files; head=$(show "$1/$3" | sed -n 1p)
  case "$head" in *"e-pin: shasum -a 256 "*) ;; *) echo "STOP: $1/$3 has no Re-pin line; use copy_list" >&2; exit 1;; esac
  files=$(printf '%s\n' "$head" | sed 's/.*shasum -a 256 //')
  copy_list "$1" "$2" $files "$3"
}
# copy_list <package> <the lab's folder> <file>...: copy, then prove with cmp.
copy_list() {
  local pkg=$1 dir=$2; shift 2
  for f in "$@"; do mkdir -p "$(dirname "$W/$dir/$f")"; show "$pkg/$f" > "$W/$dir/$f"; done
  for f in "$@"; do show "$pkg/$f" | cmp - "$W/$dir/$f" && echo "equal $dir/$f"; done
}
vend agent-run             web/src/agent-run             agent-run.sha256
vend evidence              web/src/evidence              evidence.sha256
vend diagram-kit           web/src/diagram-kit           diagram-kit.sha256
vend diagram-kit/animation web/src/diagram-kit/animation animation.sha256
vend diagram-kit/controls  web/src/diagram-kit/controls  controls.sha256   # only if the lab already has controls/
vend floating-dialog       web/src/floating-dialog       floating-dialog.sha256
copy_list json           web/src/components JsonPane.jsx JsonPane.css JsonPane.sha256 JsonPane.css.sha256   # add Json.jsx if the lab has it
copy_list error-boundary web/src/error-boundary ErrorBoundary.jsx
copy_list top-menu       web/src/top-menu TopMenu.jsx pageScroll.js top-menu.css   # criterion 27; then re-pin the lab's top-menu pin file(s) (below)
```

- **Required packages:** `agent-run`, `evidence`, `diagram-kit` with `diagram-kit/animation`, `floating-dialog`, `json`, `error-boundary`, `top-menu` (criterion 27). They import each other by sibling path: `rightDragScroll.js` imports `../top-menu/pageScroll` and `TopMenu.jsx` imports `./pageScroll.js`, so agent-run never goes in without top-menu's `pageScroll.js`; `TopologyView.jsx` and `FlowView.jsx` import `../diagram-kit/` (FlowView also `../diagram-kit/animation/ArrowAnimation.jsx`), `ActorCard.jsx` imports `../floating-dialog/`, `StepDetailPanel.jsx` imports `../components/JsonPane.jsx`, `Beat.jsx` imports `../error-boundary/ErrorBoundary`. `diagram-kit/controls` only where the lab already vendors it. The diagram-kit pin covers only its five top-level files, so `animation/` and `controls/` need their own `vend` lines.
- **Folders:** use the folder the lab already has for each package (some labs keep agent-run files in `web/src/components`; `scripts/fleet-drift.mjs` lists the anchors). `json` goes where the kit imports it, `web/src/components/` (not `web/src/json/`, whatever the agent-run README says). The json pin files have no `Re-pin` line (`JsonPane.sha256` reads `<sha>  shared/json/JsonPane.jsx`), so they use `copy_list`; if the lab also keeps copies of those pins in `scripts/`, copy them there too and list them in the PR.
- **Proof:** paste the script's `equal ...` lines in the PR, every listed file, `animation/` included.
- **Packages:** `web/package.json` needs `"elkjs": "0.12.2"` (exact), `"motion": "14.14.0"` (exact) and `@xyflow/react` `^12.12`, with the lockfile in the same commit (agent-run README). Install only what is missing, locally, without the `HOME` override (the one exception to rules 7 and 8: `air-test` does not bring a changed lockfile back). With npm workspaces, from the lab's root: `npm install --save-exact elkjs@0.12.2 motion@14.14.0 -w web && npm install @xyflow/react@^12.12 -w web`; without workspaces, the same two commands without `-w web`, in `web/`. Licence: elkjs is used unmodified under EPL-2.0 (standard §4.7); no other new dependency is allowed without the owner.
- **EPL notice:** add to the README (or a third-party notices file): "This lab includes elkjs 0.12.2 (Eclipse Layout Kernel, https://github.com/kieler/elkjs/tree/0.12.2), used unmodified under the Eclipse Public License 2.0 (https://www.eclipse.org/legal/epl-2.0/)." Example: poppy-demo-LAB `mock/evidence-agent-v2`, README "Third-party notices".
- **Branding:** copy `branding/ping-logo.png` (from the agent-run package) to `web/public/branding/` too (agent-run README).
- **hop-detail** (server side), **only if the lab already vendors it** (`server/src/vendor/hopDetail.mjs`): in the same script, `copy_list hop-detail server/src/vendor hopDetail.mjs hop-catalog.json`. Copy `hopDetail.test.mjs` too, **beside** `hopDetail.mjs` in `server/src/vendor/`, and add `src/vendor/*.test.mjs` to the server test glob (owner answer, 2026-12-06: the test lives next to the code). Today the shared test also imports `../evidence/lanes.js`, which a lab's `server/src/vendor` does not have: until `shared/hop-detail` ships a test that runs stand-alone (tracker section 3), write `PARKED: hop-detail test waits for the shared fix` for this item only and go on. A lab with no hop-detail: steps b4 and b5 are `N/A: no hop-detail`, unless its hops show catalog text, in which case `BLOCKED: owner — add hop-detail to <lab>?`. A lab copy that differs from a shared version **only** by an added first line `// Vendored from AI-DEMO-Standalone shared/hop-detail/hopDetail.mjs @ <sha>` (the header `shared/hop-detail/README.md` asks for) is not DIVERGED: overwrite it byte for byte and say so in the PR.
- **chat-agent**, only if the lab uses `ChatPanel` (`shared/chat-agent/README.md`): `copy_list chat-agent web/src/chat-agent ChatPanel.jsx chat-agent.css chat-agent.test.jsx chat-agent.sha256` and `copy_list chat-agent server/src chatAgent.js`, or the folders the lab already uses (fleet-drift anchors). Its pin has no `Re-pin` line, so never `vend` it. Always from `git show`, never the shared working tree: it has carried uncommitted ChatPanel edits (`docs/HANDOFF-2026-12-06-chat-driver-batch2.md` §3).
- **standalone-ui.css:** in the same script, `show standalone-ui.css > "$W/<the lab's vendored sheet path>"` and `show standalone-ui.css > "$TMPDIR/canon.css"`. Then, in the worktree, `STANDALONE_UI_CANONICAL=$TMPDIR/canon.css bash scripts/check-ui-standard.sh --pin` (without the variable it compares against the shared working tree, or under rule 7's `HOME` it downloads GitHub `main` instead of `M`). Copy the sheet **as it is at `M`** (section 5.1).
- **check-ui-standard.sh:** if the lab's `scripts/check-ui-standard.sh` differs from `shared/check-ui-standard.sh` in more than its `copy_rel=` line, re-copy the shared one and then **put the lab's own `copy_rel=` line back** (line 19; it names where the lab keeps its sheet, for example `web/src/styles/standalone-ui.css` or `web/standalone-ui.css`). A byte-for-byte copy points the check at `web/src/standalone-ui.css`, prints MISSING and turns the lab's CI red. Then run the `--pin` command above to prove it finds the sheet.
- **DIVERGED:** if a lab copy you are about to overwrite equals no shared version (`git -C "$META" log --all --find-object=<blob sha> -- shared/<package>/<file>` finds nothing), it is a hand-edit. Do not overwrite it: `BLOCKED: DIVERGED <file>` (standard §6b item 3). Known: observability-run-LAB's `agent-run` copies; ai-guard-demo-LAB's stylesheet. Exception: the hop-detail header line above.

**Check:** the lab's pin tests pass (`agent-run.pin.test`, `web/src/diagram-kit.pin.test.js` and the like), and `npm run build` puts elkjs in its own chunk (a lazy import in `TopologyView.jsx`).

### b. Wire the lab side

Worked example: poppy-demo-LAB branch `mock/evidence-agent-v2` at the commit tracker row 4b names as owner-approved (`git -C <poppy checkout> fetch origin mock/evidence-agent-v2 && git -C <poppy checkout> log --oneline origin/main..FETCH_HEAD`). On 2026-12-06 that was `ce9f499` (re-vendor from `47603d48`), `424046a` (lab wiring) and `3c6ff7c` (`labId`); later commits may follow round-2 shared-kit fixes. Never copy its `web/vite.mock.config.js`: it is a mock aid and never merges.

1. **Agent column is the landing view.** The agent tab is the first and default tab (criterion 21; `docs/CHAT-DRIVER-SWEEP.md` §4 step 7). It is a chat: greeting (`starter`), type box with Send (`composer.kind: "chat"`), Try one `chips` and the All prompts `picker`, both sending at once, one `ask(text)` handler with `caseFor` (criterion 21; `docs/AGENT-RUN-ADOPTION-GUIDE.md` §7 and §8). No Run button unless the lab is a tester with no agent persona. Never add a "More prompts" chip.
2. **Criteria 24 and 25 come from the kit.** Re-vendoring gives dock, resize, float, own window and Put back (24) and the Show each step switch and Start over (25). The lab adds:
   - `onStartOver` on `AgentRunLayout`: stop the run, clear the conversation, the evidence and `composer.history`, pass `generation` to every `Beat`, and end Story when `story` is true. Without it the button stays `aria-disabled`.
   - A lab with holds gives its `Beat` an `onDeny` (or the layout a `denyHeld()`): Start over denies a held call first, never approves (criterion 25).
   - `labId`: pass the lab's lab-proxy prefix (for example `labId="/poppy-demo/"`), as poppy `3c6ff7c` does. The kit's default is the path's first segment, which is the prefix behind the lab-proxy but empty in the origin-root dev check, so passing it keeps remembered width and steps choices under one key in both (agent-run README, Storage).
3. **Evidence column:** use the shared `EvidenceColumn` with its default `views` (all five, Sequence first). Remove a lab's `views={[...]}` that drops views. Never pass `defaultView="flow"`, except hitl-mfa-lab-LAB, which keeps `defaultView="flow"` (standard, "Owner decisions this standard encodes", item 1 "Flow is the fifth evidence view": owner go 2026-11-30); its checklist line in step g reads "Flow opens first". Whether its "Timeline" label becomes "Sequence" is part of its report-first question (section 2.1), not a builder's choice. The Run record toggle is in the header, off by default: the lab does nothing. Keep the default "n of N hops" count (criterion 23).
4. **Names in step text:** pass `names` to `enrichHop` for each lane, so the catalog's `{from}`/`{to}` text names the lab's own actors (`shared/hop-detail/README.md`, Rules). Pattern from poppy `server/src/hopsOf.js`: `NAMES = { mock: {...}, real: {...} }` and `enrichHop(raw, CATALOG, {}, { tokens, names })`. A product name uses `{ label: 'PingOne Authorize', article: '' }`. A lane id the lab does not name reads as its `lanes.js` label: `bff` reads "the BFF", so a lab whose `bff` lane is not a BFF must name it.
5. **Plain titles after `enrichHop`** (criterion 22): set `title` after the call, because the catalog titles a tool call "tools/call".
6. **Gateway lane** (criterion 23): every tool call is agent → gateway, then gateway → tool or gateway → agent. Never one agent → tool arrow.
7. **Story and takes:**
   - Every way Story starts sends `window.dispatchEvent(new CustomEvent("story:view", { detail: { on: true } }))`, and `on: false` when it ends (poppy `web/src/StoryRoot.jsx`). Start over during Story ends it.
   - `video/take.py` sends `agent-run:take` after each page load: `page.evaluate("on => window.dispatchEvent(new CustomEvent('agent-run:take', { detail: { on } }))", True)`, and `False` in its `finally` (poppy `video/take.py`).
   - Keep the ids takes drive: `aside.reel-vertical`, `evtab-*`, `frame-<n>`, `movie-reel`, `row-<n>`, `topology-canvas`; or update every take and e2e that uses a changed one in this PR (criterion 26, Protected "Takes keep working").
8. **Delete lab CSS that restyles the kit:** any `.agentcol`, `.evcol`, `.turn`, `.composer` rules of the lab's own (agent-run README), and any rule on the removed reel markup (section 5.6).
9. **Add the standards job to the lab's CI** (owner, 2026-12-06: nobody pushes, opens a PR or merges a lab that misses the standard). In the lab's `.github/workflows/ci.yml` (the workflow that runs on `pull_request`), add this job under `jobs:`, in its own commit:

   ```yaml
     standards:
       uses: curtismu7/AI-DEMO-Standalone/.github/workflows/lab-standards.yml@main
       permissions:
         contents: read
   ```

   Add `with: { lab: <folder> }` when the lab's folder in `standalone/` differs from its repo name, or the UI-pattern check reads the wrong name and finds none of the lab's pages. On 2026-12-06 those were (folder, then repo): `aeroguard-agent-governance-LAB` (`aeroguard-agent-governance-lab`), `cimd-LAB` (`cimd-lab`), `mcp-scanner-lab-LAB` (`mcp-scanner-lab-lab`), `intent-console-lab-LAB` (`intent-console-LAB`), `agent-privilege-guide-lab-LAB` (`agent-privilege-guide-lab`), `ciba-hitl-lab` (`ciba-hitl-lab-LAB`), `agent-preferences-lab` (`agent-preferences-lab-LAB`), `diagram-prove-lab` (`diagram-prove-lab-LAB`), `pf-agent-client-sync-lab` (`pf-agent-client-sync-LAB`). The job runs `scripts/check-agent-standard.mjs --enforce` (criteria 24 to 27, kit pins included), `check-ui-patterns.mjs` for the lab's pages and `check-chat-agents.mjs`, all from meta `main` (spec `docs/specs/2026-12-06-standards-checks-24-27.md`). Run it before you push, from `$MW`: `node scripts/check-agent-standard.mjs --enforce --root ~/Development/agent-evidence-wt --lab <lab>`; it must print `24 PASS  25 PASS  26 PASS  27 PASS` (or N/A where the lab has no agent). A FAIL names the file and line: fix the lab, never the checker. A check you believe is wrong for this lab is `BLOCKED: owner — check-agent-standard <check id>`, not a skip.
10. **One top menu (criterion 28; spec `docs/specs/2026-12-06-top-menu-standard.md`).** Do this once `shared/top-menu` on main has `ShellBar.jsx`. Until then, write `PARKED: ShellBar not merged` for this item.
   - Re-vendor `shared/top-menu` (every file in its pin) and re-pin.
   - Replace the lab's `<header className="shell-bar">…</header>` with `<ShellBar … />`. Pass the nav as `nav`, not as `children`.
   - Pass controls only through the catalogue's props: `demoStory` instead of a `StoryToggle`, `returnTo` instead of a `ReturnLink`, `vertical` (it shows in the View menu as Business).
   - Delete from the bar: `ShelfLink`, `VerifyMark`, `ModeToggle`, any theme toggle, the MOCK/REAL chip by the brand, and a Talk track tab when the lab has the Talk track toggle.
   - Move a Speed picker, Quick checks or a view switch out of the bar, into the page.
   - Delete every lab CSS rule the check's `CSS_28` matches (spec §9): `.shell-bar`, `.shell-brand`, `.shell-bar__nav`, `.top-menu`, `.tbtn`, `.tbtn__label`, `.shell__menu`, `.pop`, `.sheet`, and the bar's `.seg`.
   - Run `node scripts/check-agent-standard.mjs --lab <lab>` from the meta checkout. Criterion 28 must say PASS. It is N/A until the lab vendors `ShellBar.jsx`, and before criterion 28 is in the check (PR after #1030); say which.

### c. Teaching leaves the demo view

Owner rule (criterion 26, "Teaching stays out of the demo's way"; tracker header): talk tracks, training, long explanations and spec text go on the lab's other tabs (a Learn tab) or in a dialog (the Talk track toggle opens one; criterion 28 drops the Talk track tab), never in the agent column or above the evidence. Your lab's list is in the survey's `teachingOnDemoView` and in tracker section 5. Move the text; do not delete it. The chat's greeting stays (criterion 21). The reel's Teach block and the token glossary stay: they live inside their views.

### d. PingAir brand, in the same PR, when the lab still shows an older airline name

**Which labs:** every lab in the tables of `docs/HANDOFF-2026-12-05-pingair-swap.md` §3 **except batch 1's 15 done labs** (agent-identity-academy, ciba-approval-sequence, coding-agents, data-protection, federated-identity, intent-purpose-behaviour, mcp-surface, observability, p1-third-party-exchange, pingcli, pingone-events, privilege-owasp-lab, saas-access, salesforce-privilege, secrets-vault: 15 lab PRs merged 2026-12-06; meta pin PR #1002 open). That leaves:
- batch 1's five skipped labs: a2a-lab-LAB, agent-preferences-lab, mcp-gateway-lab-LAB, privilege-google-secrets-LAB, ai-policies-LAB;
- all of batch 2 (JSON vertical or story data), batch 3 (brand in story or flow code) and batch 4 (airguard-LAB, muse-LAB, privilege-a2a-anthropic-demo-LAB: lab text only, with that table's "Leave alone" lists).

The grep (below) decides, not the table. A lab whose grep is already clean skips this step (`N/A: brand already PingAir`).

Labs that swap handoff §4 leaves to the later "step 3" handoff (diagram-studio, intent-par-inspector, observability-run, p1az-inspector, pingone-signin, poppy-demo, poppy-verification, and the other open rows it names) do **not** run this step: write `N/A: brand left to the step-3 handoff (pingair swap §4)`.

**Read your lab's row first.** Find it in `docs/HANDOFF-2026-12-05-pingair-swap.md` §3. Its Notes and owner decisions are binding. Example: hitl-mfa-lab-LAB's row says its `retail`, `health` and `finance` packs go back to their own non-airline brands (Northwind Retail, Contoso Health, Fabrikam Bank) with their own agents and hosts, so a blanket "every AirGuard becomes `AIRLINE`" swap is wrong there. A **Wait** note: check the named PR (`gh pr view <n> -R curtismu7/<repo>`); if it is still open, skip this step and write `PARKED: brand waits for #<n>`. (jit-lab-LAB's "Wait: #36" is cleared: #36 merged.)

**Recipe:** follow `docs/HANDOFF-2026-12-05-pingair-swap.md` §1 steps 2 to 8 and §2 Protected, against the spec `docs/specs/2026-12-05-pingair-brand.md` (criteria 1 to 8). In short:
1. Copy the three files from **`1f764b44`**, byte for byte: `for f in airlineBrand.js airlineBrand.test.mjs brand.sha256; do git -C ~/Development/AI-DEMO-Standalone show 1f764b44:shared/brand/$f > server/src/brand/$f; done` (and `web/src/brand/` only if web code cannot import the server copy). Make the lab's test command collect `airlineBrand.test.mjs`; update any test that pins the test script.
2. Replace every literal with `AIRLINE.name` / `AIRLINE.shortName`, `airlineEmail()`, `flightNumber()`, `AIRLINE.loyaltyProgram`, `AIRLINE.host` / `AIRLINE.emailDomain`, using a Python or perl script with an explicit name map (never `sed -i`).
3. JSON data: loader fills the brand from `AIRLINE` (a), or the lab's `{{castBrand}}` token (b), or a kept literal with a test that it equals `AIRLINE.name` (c, listed as an exception).
4. Add `findRetiredNames()` over the rendered airline run to the lab's retired-names test (or add the test). Never drop entries from the lab's own old-name list.
5. Regenerate generated files with the lab's own scripts (`content-pack.json`, `mockTable.json`, talk track, `consoleTable.json`, `data/usecases.json`). Goldens that carry no brand must not change.
6. **Kept ids:** lowercase ids (`airguard-booking-reader`, `APP_REFS.airguard`, `AIRGUARD_ORIGIN`, MCP server names), repo, folder, image, path, port, shelf ids, Privilege and tenant objects, Real-mode payloads, `video/` and `releases/` stay. List each kept one with its reason.
7. Do not edit history: dated specs, `docs/FINAL-UI-CONVERSION.md` entries already written, `CHANGELOG.md` entries.
8. The grep, which must print nothing or only hits you justify one by one:
   `git grep -n -I -E "PingAir|AirGuard|AeroGuard|Larkspur|airguard\.example|SkyMiles|AGA[0-9]" -- . ':!**/brand/**' ':!docs/specs/**' ':!**/FINAL-UI-CONVERSION.md' ':!CHANGELOG.md' ':!video/**' ':!releases/**' ':!README.md' ':!CLAUDE.md' ':!docs/**'`
   Then grep the prose docs separately for the old names only.

### e. Docs and the conversion record

- **A lab with `docs/FINAL-UI-CONVERSION.md`** (tracker "Final UI" = yes): add a dated entry for this update to the record (state `refresh`, `docs/CONVERT-A-LAB-TO-FINAL-UI.md` §6): the meta commit `M`, criteria 24 to 26 met with evidence, what moved off the demo view, the brand, anything parked.
- **A lab without one:** `docs/CHAT-DRIVER-SWEEP.md` decision 3's default is that such a lab gets the shared `agent-run` inside its final-UI conversion, never as a stand-alone vendoring. **Owner answer, 2026-12-06: the same PR is also its full final-UI conversion**, for labs that already vendor agent-run (jit-lab-LAB, mcp-elicitation-LAB, verify-transactions-LAB, observability-run-LAB) and for labs adopting it for the first time. Follow `docs/CONVERT-A-LAB-TO-FINAL-UI.md` §4 steps 0 to 12 inside this PR and write `docs/FINAL-UI-CONVERSION.md` from its §8 template. Never vendor the kit into such a lab without converting it.
- README, CLAUDE.md, the talk track and `docs/shelf-entry.json` say what the page now does (agent landing view, five views, where the teaching went, PingAir). Regenerate `content-pack.json`; never hand-edit it. Add the elkjs notice (step a).

### f. Tests (tests first)

Write each new lab test first and see it fail, then make it pass. Paste the failing run, or commit the test first.

- **Lab tests to add or change:** five views by default; Run record off by default; Start over clears; every hop names its own sender and receiver (no `{from}`/`{to}` left in `fact` or `spec`). Poppy `424046a` shows these four (`web/src/AgentRunTab.test.jsx`, `server/test/hops.test.js`). Also: plain step titles (the criterion 22 test lines in the standard; hitl-mfa-lab-LAB #101); gateway lane (the criterion 23 test lines in the standard); where the lab has holds, Start over denies a held call first (pattern: shared `agent-run/chatControls.test.jsx`; Poppy has no hold). A lab test that reads step titles in the chat must turn Show each step on first, or read them from the evidence (agent-run README, re-vendor notes).
- **Run, on the Air** (rule 8): the lab's full test command, for example `air-test ~/Development/agent-evidence-wt/<lab> -- npm test`. The output must show the vendored kit tests running in the lab (`agentColumnMoves.test.jsx`, `chatControls.test.jsx`, `evidenceFive.test.jsx`, `diagramsFive.test.jsx`, `tokenChain.test.js` among them) and, when step d applied, `airlineBrand.test.mjs` passing. Then `npm run build`.
- **Checks**, from the meta worktree `$MW` (section 3, "Meta checkout") unless said:
  - `node scripts/check-agent-standard.mjs --enforce --root ~/Development/agent-evidence-wt --lab <lab>`: every criterion PASS or N/A (step b9).
  - `node scripts/check-ui-patterns.mjs --root ~/Development/agent-evidence-wt --app <lab>`: no more DRIFT than the baseline.
  - in the worktree: `git -C ~/Development/AI-DEMO-Standalone show "${M}:shared/standalone-ui.css" > "$TMPDIR/canon.css"; STANDALONE_UI_CANONICAL="$TMPDIR/canon.css" bash scripts/check-ui-standard.sh`.
  - `bash scripts/check-css.sh <worktree>`, `bash scripts/check-pins.sh <worktree>`, `node scripts/check-shelf-link.mjs --root ~/Development/agent-evidence-wt --app <lab>`.
  - the PingAir grep from step d, and `diff` of your three brand copies against `git show 1f764b44:shared/brand/<f>` (prints nothing).
  - the `cmp` loop from step a (all equal).
  - **Take rehearsal**, where the lab has `video/take.py` (`docs/CONVERT-A-LAB-TO-FINAL-UI.md` step 9): point the take's base-URL variable (hitl: `APP_URL`) at the isolated Mock server you started for step g, confirm its `/api/info` says `source: mock`, run `REHEARSE=1 SAMPLE=1 REHEARSE_SHOTS=$TMPDIR/<lab>-rehearse <the lab's take command>`, paste the result line (`ok: true`, `mask_leaks: 0`; if there is no `mask_leaks` field, say so) and read the stills. If it cannot run in Mock, say why in the PR.

### g. Browser check, in Mock

Start the lab's server from your worktree, isolated (rule 7), on a port you checked is free (`lsof -nP -iTCP:<p> -sTCP:LISTEN` prints nothing), and its web dev server pointed at it. Read the lab's `web/vite.config.js` and `package.json` for the variable names; most labs follow poppy's pattern (`PORT` for the API, `VITE_PORT` for Vite, `/api` proxied to `PORT`). In bash:

```bash
T=$(mktemp -d); cd ~/Development/agent-evidence-wt/<lab>
HOME=$T STANDALONE_ENV=$T/none.env PORT=<p> npm run start -w server > $TMPDIR/<lab>-server.log 2>&1 & echo $! >> $TMPDIR/<lab>-pids
curl -s http://127.0.0.1:<p>/api/info        # must say source: mock
HOME=$T STANDALONE_ENV=$T/none.env PORT=<p> VITE_PORT=<q> __VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS=local.ping-devops.com \
  npm run dev -w web > $TMPDIR/<lab>-web.log 2>&1 & echo $! >> $TMPDIR/<lab>-pids
```

Without workspaces, run each command in `server/` and `web/` without `-w`. Vite 6 and later refuse any host name not in `server.allowedHosts` ("Blocked request. This host is not allowed"); no lab sets it, so pass it with the environment variable above and never edit `vite.config.js`. Open it with Playwright (`webapp-testing` skill) at `http://local.ping-devops.com:<q>/` (the name resolves to this Mac). If the page is still blocked (an older Vite, or the lab's own server checks the Host header), use `http://127.0.0.1:<q>/` and say so in the PR: this is your own uncommitted worktree, which the lab-proxy cannot serve. Stop both processes by the PIDs in `$TMPDIR/<lab>-pids` when done. The lab-proxy URL `https://local.ping-devops.com:8443/<lab>/` still serves the old container until the owner rebuilds after merge: say so in the PR (`docs/HANDOFF-2026-12-05-pingair-swap.md` §1 step 8).

Widths 1600, 1280, 1100, 900, 768 and 375; dark and light (criteria 20 and 24). Read every screenshot yourself. If you cannot view images, write "visual check NOT DONE" in the PR. Compare with mock v2 (https://local.ping-devops.com:5461/#chat) and with the standard's whole-app mock, `docs/final-ui-standard/after-hitl-full-app-2026-12-06.html` (serve `docs/final-ui-standard/` with `python3 -m http.server <port> --bind 127.0.0.1`): its "What's new" layer numbers every change since the 11-30 approval by criterion (21 to 27) and lists it in a legend, so you can check each item on the lab against it. It runs from a session scratch folder and may be down: then run the approved commit of `mock/evidence-agent-v2` yourself in a poppy worktree, isolated (rule 7), with the same start pattern, and say so in the PR.

Checklist (each a line in the PR, PASS or FAIL with what you saw):
- [ ] Lands on the agent chat: greeting, type box, Send, Try one chips, All prompts. No Run button. No teaching text in the agent column or above the evidence.
- [ ] **24:** opens docked; resize bar drags and moves with arrow keys; Float lifts it over the page; pop-out opens it in its own window; **Put back** returns it (button, side tab, closing the window). Under 900px: no float, pop-out or resize bar.
- [ ] **25:** Show each step is off beside the evidence and the reply says "n steps hidden"; on lists the steps. Start over is `aria-disabled` before a run, then clears and puts the cursor in the type box.
- [ ] **25, Start over resets the server** (owner 2026-12-06): after Start over, the next message starts a fresh conversation on the server (no earlier turns sent or remembered), in Mock and in Real; the lab's `onStartOver` handler resets the server-side history.
- [ ] **27:** hold left, then right: dragging and turning the wheel both move the page (over a diagram too: it neither zooms nor pans while held), the page-scroll cursor (`shared/top-menu/page-scroll-cursor.svg`) shows, release gives the wheel back, and a right click alone still opens the menu. The lab has no gesture or cursor of its own for it (diagram-studio-LAB: remove `useTwoButtonScroll` and `canvas--grabbing`).
- [ ] **26:** five view chips in order (Sequence, Movie reel, Topology, Tokens, Flow); Sequence opens first (hitl-mfa-lab-LAB: Flow opens first, step b3); Run record toggle off by default.
- [ ] **Sequence standard** (`~/Development/HANDOFF-2026-12-06-sequence-standard-approved.md`): every label inside its box at 1600 and 1100; lane colour on arrows and box outlines only, no fill changes; request line shows the path with the query as `?…`, one line under the arrow.
- [ ] **Movie reel** (`~/Development/HANDOFF-2026-12-06-movie-reel-decisions.md`): the filmstrip wraps (every card visible, no sideways scroll); the method chip is plain text; "If you skip it" is amber; the current card is outlined in its lane colour; on a phone the route stacks with a down arrow; Full screen sits at the right end of the Prev / Play / Next / Speed bar.
- [ ] **Full screen** sits in Sequence's toolbar and the reel's bar, or at the end of the view-tab row for the other views: never on a row of its own (criterion 20).
- [ ] **No red** outside the primary button and refusals. Lanes are coloured.
- [ ] **Agent lane** (owner 2026-12-06): yellow-orange, not red; in light mode the agent's outline is the darker `--lane-agent-line`, thicker than other lanes; dark unchanged.
- [ ] **Topology** draws live: arrows appear as hops are revealed, the newest lit, every arrow drawn after a fresh-page run.
- [ ] **Tokens** shows the token chain (or the "no tokens" sentence with "Decode your own token").
- [ ] Catalog text names the lab's own actors (no "the BFF" where there is none).
- [ ] **A refused run and a held run**, where the lab has them: refusal in the deny colour and hold in the warn colour in Sequence and Topology; reel verdict and Run record word match the banner; nothing reads Allowed; Start over during the hold denies it.
- [ ] Story with Play for me from the default tab reaches every bubble (`shared/story/tools/walk.py`, `play.py`), where the lab has Story.
- [ ] PingAir Airlines on the default page, wrapping (not clipped) at 375, where step d applied.
- [ ] No console errors from the lab. (DiagramKit `ArrowNoLabel` React prop warnings are a known shared-kit defect: list them, do not fix them in the lab.)
- [ ] **28:** one header row at 1600, 1100, 900, 600 and 375, light and dark: brand and tabs left; tools in the catalogue order; the View menu is the only theme control; no red control in the bar; a 59px bar (56px row plus the rule) from 600 up, at most 64px at 375; below 600 the Menu sheet holds every tool but Mode. (`PARKED` with item b10.)
- [ ] No sideways scroll at 1600, 1280, 900, 768 and 375, light and dark (criteria 20 and 24); 1100 is for the Sequence label check.
- [ ] **Standards job green:** the PR's `standards` check (step b9, `lab-standards.yml`) is green on the last push. Paste its run link. Never mark the PR ready while it is red or missing.

### h. Independent review

A different reviewer reads the diff, not your summary. Save it: `git -C ~/Development/agent-evidence-wt/<lab> diff origin/main... > $TMPDIR/<lab>-agent-evidence.diff`. A Claude builder starts a fresh subagent (or `/code-review` on the branch) with the diff path, this page and the standard. Fix what it finds (test first), re-run the tests. **Kimi in opencode** uses its `reviewer` subagent (section 1a, item 5). Any builder that cannot start a reviewer: write `Independent review: PENDING (diff at <path>)` in the PR and the report; the owner's reviewer does it.

### i. The PR, then stop

- One PR per app, in the lab's repo, from `feat/agent-evidence`. Open it as a draft while you build. **Owner answer, 2026-12-06:** when every "done" item in section 0 is met (tests, browser check, review fixes, body complete), run `gh pr ready <n>`, then stop. A ready PR means "review it and say merge N".
- **Title:** `Agent + Evidence standard (criteria 24-26): <lab>`; add ` + PingAir brand` when step d applied.
- **Body, in this order:**
  1. First line `NOT COMPLETE: parked items below` if anything is parked.
  2. "Tier 2." The meta commit `M` the kit came from; `1f764b44` when the brand applied.
  3. One line per criterion 20, 21, 22, 23, 24, 25, 26 and the Sequence and reel standards, each with its evidence (test name and result, or browser observation).
  4. Brand criteria 1 to 8 of `docs/specs/2026-12-05-pingair-brand.md` with evidence; JSON exceptions; kept ids and strings with reasons.
  5. Where the tests ran (Air or local, and why) and the counts; the `cmp` loop; the check outputs; any V1 red (section 5.1, only if the sheet changed again) next to the lab's `main` baseline.
  6. What moved off the demo view, and to where.
  7. The browser checklist; screenshot paths in `$TMPDIR` (never committed).
  8. Independent review result or PENDING.
- Then: tracker row Status `PR open` with the PR link, a Progress log line, and the lab's `UI-STANDARD-STATUS.md` row ("Agent + Evidence PR #N open"). Remove your worktree only after the PR is pushed: `git -C <lab checkout> worktree remove ~/Development/agent-evidence-wt/<lab>`. Stop the servers you started, by PID.
- **Each app is its own PR and its own merge.** The owner says "merge N". You never merge.

## 4. After the owner merges an app

Do these only when the owner asks for them. Rebuilding the lab's container is the owner's step.

1. **Meta pin PR** in AI-DEMO-Standalone, from a new worktree on its own branch off `origin/main`. One pin PR per merged app, or one per small batch, as the owner prefers. Per lab: `git update-index --cacheinfo 160000,<full sha of the lab's origin/main>,standalone/<folder>`. No `VERSION` bump unless the owner asks. Commit identity and staging as in section 1.
2. **Chat guard (#964).** If PR #964 (`scripts/check-chat-agents.mjs`) has merged, add the lab to `scripts/chat-agent-enforced.txt` in the same pin PR, and remove the lab's line from `scripts/chat-agent-allowlist.txt` if it has one (a line whose lab now uses the shared chat goes stale and fails the guard). Never list a lab before its chat is merged and pinned: an unconverted lab on the enforced list fails CI. If #964 is still open, add a Progress log line in the tracker naming the lab, so whoever merges #964 adds it.
3. **Check the pin PR's own CI before asking for a merge.** Pinning a lab that carries `docs/FINAL-UI-CONVERSION.md` makes `ui-patterns` enforce V1 and P10 for its pages in the meta repo (`scripts/check-ui-patterns.mjs`, conversion gate). Report the named checks and their results.
4. Tracker row Status `merged`, then `pinned` when the meta pin PR merges; a Progress log line each time. Same for the `UI-STANDARD-STATUS.md` row.

## 5. Traps (each one happened or is written in a source)

1. **Copy the shared sheet from main, byte for byte (V1).** The agent lane colour PR #993 merged on 2026-12-06 as `caf5debb`. All 12 converted labs re-copied the sheet; meta PR #1040 pins 11, and poppy-demo-LAB (its #85) is pinned with its pilot PR. A lab copies `shared/standalone-ui.css` from meta `main`, byte for byte, and adds nothing else for it. If the sheet changes again mid-sweep, a lab with `docs/FINAL-UI-CONVERSION.md` turns red on V1 (its own CI and meta `ui-patterns`) until it re-copies. Never ask to merge a converted lab's PR that carries a stale sheet; re-copy it first (standard §6b item 4).
2. **A lab-owned EvidenceColumn, evidence wrapper, reel, diagram-as-Topology or token panel** (aeroguard, airguard, customer-agent, gateway-suite, privilege-gateway-client, and hitl-mfa-lab-LAB's `web/src/RunEvidence.jsx`, which adds a "Raw event" view, imported run files, a run download and the "Timeline" label even though its tracker row says `go`; section 2.1). Criterion 26 and tracker rule 7: it moves to the shared `EvidenceColumn`; lab-only content goes on other tabs or through `viewContent` and the `lead` slot. A function the shared view cannot do is a gap for the owner: write it in the record and report-first. Never keep a second copy.
3. **A lab with its own chat** (muse-LAB, gateway-suite-LAB, airguard-LAB). Criteria 21 and 24: a lab with its own chat meets the criteria in its own UI. Moving it to the shared kit is report-first. **airguard-LAB** has the owner's answer (full move to the shared kit) but its row is `BLOCKED`: it opens only when all four conditions in `~/Development/AGENT-UI-SWEEP-airguard-conflicts-2026-12-06.md` §6 "Before the conversion starts" are met (MA6 and MA7 Real takes recorded, the pilots seen by the owner, the shared act-claim warning merged, the CIBA case in the standard) and the owner has changed its Status. Its brand-only work is swap batch 4 (step d), not this page. A non-React lab (mcp-demo-client-privilege-LAB, vanilla JS; privilege-a2a-anthropic-demo-LAB, TypeScript) is never ported to React in this sweep (`docs/CHAT-DRIVER-SWEEP.md` §4 step 9).
4. **A lab without an agent** (group D: agent-mcp-door-demo, ciba-approval-sequence, data-protection, jev-lab, and others; not mcp-gateway-lab-LAB, whose shared chat merged as #39 on 2026-12-06, so tracker section 5's "There is no agent today" for it is out of date; personal-agent-demo-LAB's chat is in flight in draft #39, so the clash check skips it). Adding a persona is the chat-driver recipe (`docs/CHAT-DRIVER-SWEEP.md` §4, persona tables in §6). These are report-first: wait for the owner's answer in tracker section 5.
5. **Video-pinned labs** (poppy-demo-LAB, pf-privilege-obo-LAB): Mock only; never re-record. Update `take.py` only, and keep the ids takes drive (step b7). Released videos are out of scope (standard, Out of scope).
6. **The reel's removed markup** (evidence README, breaking for a re-vendor): `.rl-f`, `.rl-f__st`, `.rl-f__call` are gone; `reel-call-<n>` exists only for the step on the stage; the Run button and the Detailed / Compact buttons are gone. A lab rule on them goes; style `.rl2-thumb[data-verdict]` or `.rl2-verdict[data-state]` instead. A test or take that clicks them changes in the same PR.
7. **Tests that read step titles in the chat** fail after the re-vendor, because Show each step is off beside the evidence. Turn the switch on in the test, or read the titles from the evidence (poppy `AgentRunTab.test.jsx`, "one chip plays the example run").
8. **The controls row changes screenshots and tab order** under every agent header (agent-run README re-vendor notes). Expect it; do not "fix" it.
9. **`bff` and other lane ids need names.** An unnamed id reads as its lane label ("the BFF", "the MCP auth server"). If that is not what the lab's actor is, pass `names` (step b4).
10. **`enrichHop` sets the title from the catalog.** Set the plain title after it (criterion 22; hitl-mfa-lab-LAB #101).
11. **Old take ids:** `mode-select`, `theme-select`, `font-select`, `font-stepper` are gone; a selector guarded by `.count()` fails silently. Run it, do not read it (`docs/CONVERT-A-LAB-TO-FINAL-UI.md` step 3).
12. **DIVERGED copies** are never overwritten (step a). Check the blob against the shared file's full history first: a squash merge can make an old shared version look like a hand-edit.
13. **`fleet-drift.mjs` reads the lab's `origin/main`,** not your branch. Prove your branch with the `cmp` loop.
14. **Air unreachable:** `air-test` exits 3. Run locally, one file at a time, say so in the PR. It has happened all day on 2026-12-06.
15. **No `.env` is not Mock.** A compose `env_file` can default to `~/Development/.env`. Always use the isolated `HOME` and `STANDALONE_ENV` of rule 7 and check `source: mock`.
16. **Shelf Start runs the shared checkout,** not your worktree. Never use the shelf to test your branch.
17. **Teaching on the demo view is easy to miss:** presenter-only asides, a page intro above every tab, a starter blurb with a long explanation. The survey's `teachingOnDemoView` lists each with file and line.
18. **zsh:** variables do not split, `sed -i` and `\b` differ on macOS. Use bash scripts and Python or perl for renames.
19. **top-menu pins vary by lab** (criterion 27): most labs keep `web/src/top-menu/top-menu.sha256` with `<sha>  TopMenu.jsx` / `<sha>  top-menu.css` lines; some also keep `top-menu.css.sha256`. Recompute every pin file the lab already has for the files you copied and add a `pageScroll.js` line where the pin lists TopMenu.jsx. `TopMenu.jsx` imports `./pageScroll.js`: copying TopMenu.jsx without it breaks the build, and `scripts/revendor-all.mjs` only refreshes files a lab already has, so it never adds pageScroll.js. `scripts/revendor-all.mjs` now BLOCKS a lab whose new copy imports a file the lab lacks, and names the file.

## 6. Report, per app

Post one row per app in your report to the owner, and the same facts in the tracker row (Status, and the PR link and notes in `Open PRs / in flight`) plus one Progress log line (newest at the top):

| Lab | PR | Tests (where, counts) | Browser check | Brand exceptions | Kept ids | Conflicts / blocked |
|---|---|---|---|---|---|---|
| `<lab>` | `#N` (draft or ready) | `Air` or `local: Air unreachable`; server `n/n`, web `n/n` incl. kit tests, `airlineBrand.test.mjs 8/8` or N/A | PASS, or each FAIL with what you saw; "visual check NOT DONE" if you could not view images | JSON exceptions (4c) and kept strings, or none | each lowercase id kept, with reason | parked items, `BLOCKED:` questions, review PENDING with diff path |

Tracker Progress log line format: `- <YYYY-MM-DD HH:MM> <your agent name>: <lab> PR #N open (Agent + Evidence[ + PingAir]); tests <where> <counts>; review <done|PENDING>; <anything blocked>.`

Below the table, per app: `Doors for the owner: <door names, or none>` (section 2.5), and `Real: wired and stub-tested (<n> Real tests) | BLOCKED: <what>` (section 2.6).

Never claim an app done without its test output and its browser check.

## Sources

- Standard: `docs/specs/2026-11-29-final-ui-standard.md` (criteria 19 to 26, Unhappy paths, Protected, §3.7, §4.1, §4.7, §6b, change log 2026-12-06).
- Conversion: `docs/CONVERT-A-LAB-TO-FINAL-UI.md`, `docs/AGENT-RUN-ADOPTION-GUIDE.md`.
- Chat: `docs/CHAT-DRIVER-SWEEP.md`, `docs/HANDOFF-2026-12-06-chat-driver-batch2.md`, `shared/chat-agent/README.md`.
- Brand: `docs/HANDOFF-2026-12-05-pingair-swap.md`, `docs/specs/2026-12-05-pingair-brand.md`.
- Kit: `shared/agent-run/README.md`, `shared/evidence/README.md`, `shared/diagram-kit/README.md`, `shared/hop-detail/README.md`.
- Sweep: `~/Development/AGENT-UI-SWEEP-TRACKER.md`, `~/Development/AGENT-UI-SWEEP-SURVEY-2026-12-06.json`, `~/Development/HANDOFF-2026-12-06-sequence-standard-approved.md`, `~/Development/HANDOFF-2026-12-06-movie-reel-decisions.md`.
- Rules: `~/Development/STANDALONE-RULES.md`, `~/Development/UI-STANDARD-STATUS.md`.
- Checks: `scripts/fleet-drift.mjs`, `scripts/check-ui-patterns.mjs` (V1 and P10 enforced once a lab has its record), `scripts/ui-sheet-versions.txt`, PR #964 (`scripts/chat-agent-enforced.txt`, `scripts/chat-agent-allowlist.txt`).
- Worked example: poppy-demo-LAB `mock/evidence-agent-v2` at the owner-approved commit (tracker row 4b); on 2026-12-06: `ce9f499` re-vendor from `47603d48`, `424046a` lab wiring, `3c6ff7c` `labId`.

## Owner answers (2026-12-06)

1. A lab with no `docs/FINAL-UI-CONVERSION.md`: its Agent + Evidence PR is also its full final-UI conversion (step e), whether it already vendors agent-run or adopts it now.
2. `hopDetail.test.mjs` lives beside `hopDetail.mjs` in `server/src/vendor/`, run by the server test glob (step a). Parked per lab until `shared/hop-detail`'s test runs stand-alone.
3. Labs not in tracker section 4 that still show an older airline name get a brand-only PR now, from `docs/HANDOFF-2026-12-05-pingair-swap.md`.
4. PRs open as drafts and are marked ready when every "done" item is met (step i).
