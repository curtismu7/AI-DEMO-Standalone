# Handoff: fix the eight open PRs that hold back the last PingAir labs (2026-12-07)

Written for: the building agent (Kimi Pro, GLM or a Claude agent). You work alone and cannot ask questions. Where this page says "stop", write the question down as `BLOCKED: <question>`, change nothing more in that lab, and continue with the next step that does not depend on it.

**Owner:** curtismu7. Owner's words, 2026-12-07: "how do we fix blockers and smaller items?" then "do it".

**Tier 2.** These PRs convert labs colleagues use. Tests first, the lab's full tests pasted in the PR, an independent review of the diff, merge only when the owner says "merge N".

**The contract:** the reviews posted on each PR (2026-12-07) and this page. Where they disagree, this page wins, and you write the conflict in your report.

## Why

Eight labs are held out of the PingAir swap (`docs/HANDOFF-2026-12-07-pingair-finish.md` §2d) because each has an open PR that touches the same files. A Claude session reviewed all eight PRs on 2026-12-07. One (muse #39) is ready. This page fixes the other eight PRs so the owner can merge them and the PingAir round can follow.

## The prompt the owner pastes

```
Read docs/HANDOFF-2026-12-07-held-blockers-fix.md on AI-DEMO-Standalone origin/main and do sections 2a-2h on the existing PR branches named there (add commits; never open new PRs, never force-push). Work in ~/Development/blocker-fix-wt/<lab>. Report per section 6.
You cannot ask questions: write BLOCKED with the question and continue with the next step that does not depend on it.
GitHub account curtismu7 only, no AI attribution, explicit staging, never force-push, never edit a vendored copy, your own runs Mock or stubbed unless this page says otherwise, never merge. Real mode is mandatory: wire and stub-test the lab's Real path (section 3). Tests first.
```

## 0. What "done" means

1. Each of the eight PRs in section 2 has new commits on its **existing branch** that fix every item listed for it, and no item is silently skipped (fixed, or `BLOCKED: owner` with the reason).
2. Each PR: lab CI green, full tests pass (counts in a PR comment), and, for the six conversions, the meta checker prints `ENFORCED PASS` for every enforced page (output pasted).
3. Each PR comment has a `Real:` line (section 3) and a short "Fixed in <sha>" list matching the review items.
4. The opencode reviewer has read the new diff (`git diff <old head>..<new head>`) and its verdict is in the PR comment.
5. Each PR is marked ready (`gh pr ready <N>`). None is merged. No pin PR is opened.
6. `~/Development/UI-STANDARD-STATUS.md` rows updated; `~/Development/PINGAIR-SWAP-STATUS.md` rows for these labs note "blocker PR fixed, ready".

## 1. Rules that never bend

Repeat these to any subagent you start.

1. **One worktree per lab, never the shared checkout.** This page works on **existing PR branches**, so: `git -C <lab checkout> fetch origin`, then `git -C <lab checkout> worktree add ~/Development/blocker-fix-wt/<lab> -b <branch> origin/<branch>` (the branch names are in section 2; if the local branch exists already, use `worktree add <path> <branch>` and `git reset --hard origin/<branch>` only if it has no commits of its own: check `git log origin/<branch>..<branch>` is empty first). In the lab checkout you only run `fetch` and `worktree add`. Never edit `~/Development/AI-DEMO-Standalone` or its `standalone/<lab>` folders.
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

### 1a. If you run in opencode (Kimi)

opencode does not load `~/.claude/CLAUDE.md` or Claude Code skills, and Claude sessions cannot see you. So:

1. **Skills:** read the skill files directly and follow them, e.g. `~/.claude/skills/standalone-demo/SKILL.md`, `~/.claude/skills/webapp-testing/SKILL.md`, `~/.claude/skills/verification-before-completion/SKILL.md`.
2. **Rules:** section 1 is the whole rule set for you. Repeat it to any subagent you start.
3. **Worktrees** go at the path this page names, never under `$TMPDIR/opencode/`.
4. **Independent review:** start the opencode `reviewer` subagent (`~/.config/opencode/agents/reviewer.md`, read-only) with the full path of the saved diff and this page, never your summary. Put its verdict in the PR. A Claude session also reviews every Kimi PR.

## 2. The work

Do the labs in the order below. For each one: worktree (rule 1), **merge `origin/main` into the branch first** (a normal merge commit, no rebase), fix the items, prove, push, comment, mark ready.

**Do not rewrite history.** Some of these branches carry older commits with a corporate author email. Leave them: the owner squashes those PRs at merge with a clean message. Every commit you add uses the rule 3 identity.

**Do not change any of these (owner decisions, already listed to the owner):** the PrivilegeCheck pattern in agent-audit-trail, the AWS claim text in agent-audit-trail #38, the visual look the owner has not yet approved. If an item below depends on one of them, write `BLOCKED: owner` and move on.

### The common sheet fix (C1-C5), used by 2a-2f

The meta `ui-patterns` check fails these conversions on **V1**: `web/src/standalone-ui.css` (the vendored copy of `shared/standalone-ui.css`) is older than current `shared/`. The checker allows only the current sheet and, for 14 days, the one just before it.

- **C1. Pick the sheet commit:** `git -C ~/Development/AI-DEMO-Standalone fetch origin`, then `S=$(git -C ~/Development/AI-DEMO-Standalone log -1 --format=%H origin/main -- shared/standalone-ui.css)`. Write `$S` in the PR comment. Use the same `$S` for every lab in this run.
- **C2. Copy it byte for byte:** `git -C ~/Development/AI-DEMO-Standalone show $S:shared/standalone-ui.css > web/src/standalone-ui.css`. If the conversion also vendored the shared top-menu files (`git grep -l "shared/.*TopMenu\|ShellBar"`), copy those from `$S` too, unchanged. A lab-specific file that only imports them stays.
- **C3. Re-pin:** write the new sha256 into the lab's pin file (`scripts/standalone-ui.sha256` or wherever `git grep standalone-ui.sha256` points), and replace every old canonical commit for this sheet (`git grep -n 'da1b968c\|standalone-ui.css' -- scripts .github`) with `$S`, in tests, `ci.yml` and `scripts/check-ui-standard.sh`. **The lab CI drift check must compare against `main` of AI-DEMO-Standalone at `$S`, not a fixed old URL.**
- **C4. Fix the record:** in `docs/FINAL-UI-CONVERSION.md`, update the sheet commit to `$S` and remove any claim that is not true after the fix (for example "ui-patterns PASS" written before it passed). Quote the checker output instead.
- **C5. Prove it:** the lab's full tests green (rule 7). Then the meta checker from a clean meta worktree, never a copy of the script (a copy skips V1 and passes falsely): `M=$TMPDIR/meta-check; git -C ~/Development/AI-DEMO-Standalone worktree add --detach $M origin/main; node $M/scripts/check-ui-patterns.mjs --root ~/Development/blocker-fix-wt --app <lab>`. Every enforced page must print `ENFORCED PASS`. Paste it. Remove `$M` after (`git -C ~/Development/AI-DEMO-Standalone worktree remove $M`). Browser check (section 5): the sheet changed.

### 2a. agent-audit-trail-LAB #39 (branch `final-ui/convert`, head at review 3ae2797)

1. C1-C5. Before the fix, V1 fails on 6 pages.
2. `docs/FINAL-UI-CONVERSION.md` overstates the ui-patterns result: replace with the C5 output.
3. README: the DEMO badge text does not match what the page shows. Make it match.
4. Leave PrivilegeCheck as it is (owner decision). Verified, Back and Cast being reachable only from the menu is a visual question for the owner: list it, do not change it.

### 2b. agent-audit-trail-LAB #38 (branch `feat/shared-role-before-after`, head ca935ed). Only after 2a is pushed.

0. Its worktree is `~/Development/blocker-fix-wt/pr38/agent-audit-trail-LAB` (2a already uses the plain path); for C5 use `--root ~/Development/blocker-fix-wt/pr38`.
1. Merge `origin/main`, then merge `origin/final-ui/convert` (2a's branch) into this branch, so it is tested against the converted tree. The `CLAUDE.md` line 3 conflict: keep #39's wording and add #38's sentence after it.
2. `sharedRole.test.jsx:60`: `getByRole` finds 2 links on the combined tree. Scope it with `within(<the Views nav>)`.
3. The `.identity-comparison` rule has a coloured `border-left` stripe (ui-patterns S1). Remove the stripe; use the card's normal border.
4. Story text counts the cast where it should count the timeline: `join.js:107` and `sharedRole.js:322-325`. Count timeline entries, and add a test that fails with the old count.
5. `/api/reset` caps the body size by trusting `Content-Length`. Cap the bytes actually read (a request with a wrong or missing `Content-Length` must still be refused above the cap); add that test.
6. README: update the stale section to describe the before/after view as built.
7. The AWS claim text: leave it, `BLOCKED: owner` (unverified claim).
8. Note in the PR comment: "merge after #39".

### 2c. agentcore-pingone-demo-LAB #41 (branch `final-ui/convert`, head fde91f2)

1. C1-C5. Before the fix, V1 fails on 6 pages. `ci.yml:33` and `scripts/check-ui-standard.sh:7,22` hold the old pinned URL.
2. Delete the dead duplicate `web/src/standalone-ui.css` if a second copy exists outside the one the app imports (the review found a dead duplicate and a `repo.test` assertion that checks it). Keep exactly one vendored copy, the one the app imports, and point the assertion at it.
3. The Agent tab answers in Mock even when the lab is in Real. Section 3 applies: wire it to the lab's Real path and stub-test it, or, if Real needs an object that does not exist, show the Real-unavailable state (the same way the lab's other Real-blocked views do) and write `BLOCKED: owner, Real needs <object>`.
4. `motion` is vetted (MIT, maintained, no advisories, already used by the shared diagram kit). No change.

### 2d. ai-policies-LAB #52 (branch `final-ui/convert`, head 7bbfa97)

1. C1-C5. V1 fails on 9 pages; CI is pinned to the old URL.
2. Restore `diagramKit.test.js` (deleted in this PR) from `origin/main` and make it pass.
3. `ShelfLink.jsx` is vendored and was edited (`useShelfUrl`, `credentials: "omit"` in place of `"same-origin"`). Restore it byte for byte from shared at `$S`. If the lab needs the change, write `BLOCKED: owner, ShelfLink change belongs in shared/` and describe it.
4. Restore the `floating-dialog` sha line that was dropped from the pin list.
5. Remove the empty `describe` block, or give it the test it was meant to hold.
6. Nav items with a stray `tabIndex`: remove it so the natural tab order applies (keyboard check in section 5).
7. Update the stale doc section the review named in the PR.

### 2e. aggregate-entitlement-LAB #39 (branch `final-ui/convert`, head 2cde5dc)

1. C1-C5. V1 fails on 3 pages; CI is pinned to the old URL.
2. `FinalTopMenu.jsx:41-44,63-65` takes focus back on every render. Move focus only once, when the menu opens or closes, and close the sheet on selection. Add a test: open, select, the sheet closes and focus returns to the trigger once.
3. The vendored talk-track component was edited (`noBackdrop`). Restore it from shared at `$S`; if the lab needs the prop, `BLOCKED: owner, belongs in shared/`.
4. The lab's TopMenu matches no shared version. If shared has a top menu at `$S`, use it (C2). If the lab must keep its own, say so in `docs/FINAL-UI-CONVERSION.md` with the reason.
5. Update the stale doc section the review named.

### 2f. gateway-claims-LAB #42 (branch `final-ui/gateway-claims-convert`, head e8e8f11)

1. Merge `origin/main` first: main has a check (#43) this branch does not, and the lab would go red after merge without it.
2. C1-C5. V1 fails on 8 pages.
3. The rule-19 `/api/mode` test was weakened. Restore the assertions from `origin/main` and make the code pass them.
4. The visible Mock badge was hidden. Show it again (rule 19: the mode is always visible). If the owner asked for it hidden, the PR will say so: then `BLOCKED: owner` and leave it.

### 2g. intent-console-LAB #14 (branch `final-ui/intent-console-convert`, head 72c792b)

ui-patterns passes today, but on the older sheet, which leaves the grace window soon.

1. C1-C5.
2. `docs/specs/2026-12-03-final-ui-conversion.md:36` contains a private local path. Replace it with a repo-relative path.
3. `CompactTopMenu.jsx:78`: a Cmd/Ctrl/middle click on a menu link is swallowed. Let modified clicks fall through to the browser; add a test.
4. The theme storage key changed from `theme` to `icl.theme`, so a returning user loses their choice. Read the old key once, move it to the new key, then use the new key; add a test.
5. Remove the test-path rewrite in `vite.config` and fix the imports it was hiding.

### 2h. agent-preferences-lab #39 (branch `chat/agent-driver`, head 4825915)

1. Merge `origin/main` (ui-patterns passes once merged; confirm with C5's checker).
2. The chat kit was vendored from an old shared commit (fe4b2756): it lacks the Ping mark and the Polaris default. Re-vendor it from current shared `main` exactly as `shared/chat-agent/ADDING-TO-A-LAB.md` says, and update `chat-agent.pin.test.js:18,20` and `chat-agent.sha256`.
3. In Real, `/api/chat` reports `configured: true` and then returns 503 (`chatRoutes.js:44-46`), and `CHAT_NOTE.real` (`App.jsx:50`) says a model is called. Section 3: wire Real through the Polaris bridge settings (`POLARIS_LLM_*`, names only in `.env.example`) and stub-test it, or report `configured: false` with the Real-unavailable notice and `BLOCKED: owner, Real needs <what>`. The note must describe what actually happens.
4. `.env.example`: fix the `HOST_PORT` comment so it matches the compose file.

## 3. Privilege doors and Real mode

No door, key or policy is created, renamed or deleted by this page. Where a lab's Real path uses a door, list it by its NAMING-CONVENTION.md name in the PR comment.

**Real mode is mandatory (owner rule, 2026-12-07: "new rule that Real mode is mandatory in the sweep").** Any handoff that builds or changes a lab's UI or flow wires and tests that lab's Real path too. Mock-only work is not done.
- **Wire:** the same UI in both modes, with Real hops and redacted tokens in every view the change touches, and the mode notice and badge reading REAL.
- **Real-only safeguards hold:** nothing re-runs a Real turn by itself; a held call is denied first by Start over; netguard allows only the lab's Real hosts, and only during a Real run.
- **Test with stubs:** drive the lab server in Real mode with every upstream stubbed. Each test must fail if the Real branch is removed.
- **Missing pieces:** if Real is broken, fix it. If it needs a tenant object, door, key or credential that does not exist, write `BLOCKED: owner, Real needs <object>` with its convention name, and never create it.
- **Real check section in the PR:** list the doors, the `.env` variable names (never values), the prompts and the expected outcomes. The owner runs it live, and the lab is done only when that check passes or the owner waives it.
- **Report line:** `Real: wired and stub-tested (<n> Real tests) | BLOCKED: <what>`.

For a conversion PR whose views already worked in Real before the conversion, "wired" means they still do after it: keep the existing Real tests green and add one per converted view that has a Real branch.

**Check what the gateway enforces before any door test.** `~/Development/AI-DEMO2/scripts/gw-policy-check.sh <door> [...]` (read-only) prints the policy each SE gateway node (new1, pool1, pool2) holds for the door, and it exits 1 when the nodes differ. Expected: `-full` = `.*`, `-limited` = the 7 read-only tools, `-blocked` = no policy. If the output is wrong, the problem is the policy or the sync, not the lab, so write `BLOCKED: owner` with the output. If it is right and a call is still refused, look at the token, claims or app mapping. The script reads the cluster with the owner's kube context; it never prints the policy dump, which holds `TenantRootKey`. Never save that dump yourself.

- **Your runs are Mock or stubbed (this page):** do not run it. In your report, list every door the lab uses so the owner can run it before the first Real take.

## 4. Checks before you say done (paste the output)

```
air-test ~/Development/blocker-fix-wt/<lab> -- npm test          # or the lab's full test command from its README
node $M/scripts/check-ui-patterns.mjs --root ~/Development/blocker-fix-wt --app <lab>   # C5, every enforced page PASS
gh pr checks <N> -R curtismu7/<lab>                              # all green
```

## 5. Browser proof (a 200 is not proof)

For each lab, start it isolated (rule 7) and open every enforced page at 1600px and 375px, light and dark. Look for anything the sheet change moved, clipped or recoloured; for 2e and 2g also drive the top menu by keyboard (Tab, Enter, Escape) and confirm focus. Screenshots go in `$TMPDIR`, and you read them yourself. Name the paths in the report.

## 6. Stop here and report

Do not merge, pin, or open new PRs. Report one table:

| Lab | PR | new head | tests (pass/total) | ui-patterns | Real line | BLOCKED items | screenshots |
|---|---|---|---|---|---|---|---|

Then: the sheet commit `$S`, every `BLOCKED` item with its question, any credential queued, and per lab the two literal lines `Doors for the owner: <door names, or none>` and `Real: wired and stub-tested (<n> Real tests) | BLOCKED: <what>`.

**Before `gh pr ready`, check these five yourself** (the reviewer checks the same five, and a missing one sends the PR back):
1. Each Real test fails if the Real branch is removed (try it once, then restore).
2. You created no tenant object, door, key or credential; a missing one is a `BLOCKED: owner` line.
3. The PR's Real check section is filled in (doors, `.env` names, prompts, expected outcomes).
4. The report has the `Doors for the owner:` and `Real:` lines.
5. You do not call a lab done: it is done only after the owner's live Real check (including `gw-policy-check.sh`) passes or the owner waives it.

## 7. Traps already hit in this family

- **The builder merged its own PRs.** In the PingAir swap (2026-12-06), 15 lab PRs were merged about 7 seconds apart within 98 seconds and a pin PR was opened and merged, all before any review or owner go; batch 2 repeated the burst. Rule 10 applies to scripts too. Your job ends at "PR open, ready, green, reported".
- **Drafts block the merge.** The PingAir batch 2 PRs were left as drafts, so the owner's "merge N" was refused by the merge gate until each was marked ready. Mark a PR ready when it is finished.
- **A copy of the ui-patterns checker passes falsely.** Run outside the meta tree, it skips V1. On 2026-12-07 the copy said PASS for agent-mcp-door-demo while the real checker said FAIL. Always run it from a detached meta worktree (C5).
- **A sheet pinned to a fixed commit goes stale.** Every conversion in this page pinned its CI drift check to `da1b968c`, which later failed V1 once `shared/` moved twice. C3 points the check at the current commit and the record says which one.
- **An unpinned conversion blocks the meta pin.** Meta pin #1083 failed because agent-mcp-door-demo's range carried its conversion with an old sheet. Merged is not done until the sheet is current.
