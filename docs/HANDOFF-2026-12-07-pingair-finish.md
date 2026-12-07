# Handoff: finish the PingAir Airlines brand swap in the remaining labs (2026-12-07)

Written for: the building agent (Kimi Pro, GLM or a Claude agent). You work alone and cannot ask questions. Where this page says "stop", write the question down as `BLOCKED: <question>`, change nothing more in that lab, and continue with the next step that does not depend on it.

**Owner:** curtismu7. Owner's words, 2026-12-07: "give me prompt for kimi to finish ping air conversion".

**Tier 2.** Colleagues run these labs. Tests first, the lab's full test run pasted in the PR, an independent review of the diff, and a merge only when the owner says "merge N".

**The contract:** `docs/specs/2026-12-05-pingair-brand.md` (acceptance criteria 1-8 and the unhappy paths). The recipe, the protected names and the per-lab row notes are in `docs/HANDOFF-2026-12-05-pingair-swap.md` (§1, §2, §3 batch 3 and 4 tables). This page tells you **which labs to do now and in what order**; that page tells you **how**. Where this page and the spec disagree, the spec wins, and you write BLOCKED.

## The prompt the owner pastes

```
Before you start, read /Users/cmuir/Development/AI-DEMO-Standalone/docs/HANDOFF-TEMPLATE.md (on main) and follow its section 1 (rules that never bend), 1a (opencode notes) and 3 (Privilege doors and the gateway policy check) as standing rules, on top of the handoff you are given; where they conflict, the handoff wins, and you write the conflict in your report.
Read /Users/cmuir/Development/AI-DEMO-Standalone/docs/HANDOFF-2026-12-07-pingair-finish.md on AI-DEMO-Standalone main (git -C ~/Development/AI-DEMO-Standalone fetch origin, then git show origin/main:docs/HANDOFF-2026-12-07-pingair-finish.md), and do the work it lists, in its order: one lab at a time, one PR per lab, in worktrees under ~/Development/pingair-swap-wt/<lab> on branch feat/pingair-brand. Report with its section 6 table, then stop.
You cannot ask questions: write BLOCKED with the question and continue with the next step that does not depend on it.
GitHub account curtismu7 only, no AI attribution, explicit staging, never force-push, never edit a vendored copy, Mock only unless this page says otherwise, never merge. Tests first.
```

## 0. What "done" means

1. Every lab in the "Do now" lists of section 2 has one PR titled "Brand: PingAir Airlines from the shared brand file" from branch `feat/pingair-brand`, or a `BLOCKED`/skip line in your report saying why not.
2. Each PR: the three brand files copied byte for byte from AI-DEMO-Standalone commit `1f764b44` (named in the PR), the lab's full test run green with counts pasted (including `airlineBrand.test.mjs`), the recipe step 8 grep clean or each hit justified, the 375px and 1600px Mock screenshots read by you, and an independent review clean.
3. Each PR is marked ready (`gh pr ready N`) once CI is green and the review is clean. Nothing is merged, and no pin PR is opened.
4. The lab's rows in `~/Development/PINGAIR-SWAP-STATUS.md` and `~/Development/UI-STANDARD-STATUS.md` say "PingAir brand PR #N open (ready)".

## 1. Rules that never bend

Section 1 of `docs/HANDOFF-TEMPLATE.md` on main, rules 1-16, applies in full; if you run in opencode, section 1a too. Repeat them to any subagent you start. Three of them have already been broken in this swap, so here they are again:

- **Rule 10, never merge, in any way.** Not `gh pr merge`, not the API, not auto-merge, not a script, and no pin PR in AI-DEMO-Standalone. In batches 1 and 2 the PRs were merged seconds apart without the owner's go; that must not happen again. Your job ends at "PR open, ready, green, reported".
- **Rule 9, containers.** Never rebuild, restart or stop any container, including stray ones you did not start (for example `aeroguard-clean-first-mock`).
- **Rule 7, Mock only.** `T=$(mktemp -d); HOME=$T STANDALONE_ENV=$T/none.env` for every test, server and browser run; confirm `source: mock` first.

Swap-specific additions:

- **Tracker.** `~/Development/PINGAIR-SWAP-STATUS.md` is the single done / not-done list for this swap. After each PR, update that lab's row to "PR #N open (ready)". Never write DONE, merged or pinned: the reviewer records those. Never delete another agent's note.
- **Names.** Lab, repo, folder and proxy names never change. The two renamed on 2026-12-07 (meta #1059) keep their **new** names: `pingair-agent-governance-LAB` and `pingair-airline-LAB`. Never change them back.
- **Generated files** (mock tables, talk tracks, content packs, `usecases.json`) are regenerated with the lab's own scripts, never edited by hand; the PR shows the diff is brand-only.

## 2. The work

For every lab: run the recipe in `docs/HANDOFF-2026-12-05-pingair-swap.md` §1 (steps 1-10), following that lab's row note in §3 of the same file. **Step 1 (clash check) is yours to run again right before you start each lab:** if an open PR, other than yours, touches a file you would change, skip the lab and write it in the report.

Do the lists in this order. Within a list, any order.

### 2a. Do now: catch-up labs (6)

These were skipped earlier; their clashing PRs have since closed or merged.

| Lab | Recipe | Note |
|---|---|---|
| a2a-lab-LAB | batch 1 (JS `cast.js`) | Clash #48 closed. Branch from current main (chat-driver changes are in). |
| mcp-gateway-lab-LAB | batch 1 | Clash #39 merged. |
| privilege-google-secrets-LAB | batch 1 | Clash #16 merged. |
| privilege-model-armor-LAB | batch 2 (JSON) | Open #25 (docs) does not clash. |
| cimd-LAB | batch 2 | Keep the `airline` story alias. |
| jit-lab-LAB | batch 2 | Open #15 (feat/real-standalone) does not clash. |

### 2b. Do now: batch 3 (11)

Row notes are in the old handoff's batch 3 table; read each one.

| Lab | Open PRs on 2026-12-07 |
|---|---|
| agent-mcp-door-demo-LAB | #8 (1 file, no clash). Keep `flow.test.js`'s own old-name list; add `findRetiredNames`. |
| personal-agent-demo-LAB | none |
| agent-session-guard-LAB | none |
| no-tool-no-promise-LAB | none |
| attack-gallery-LAB | none. SkyMiles in attack text and `docs/attack-catalog.md` is swapped (not history). |
| ai-demo-standalone-LAB | none |
| customer-agent-LAB | #56 (no clash). Keep the Real switch to Banking. |
| delegation-lab-LAB | none (the old wait on #39 is over) |
| agent-governance-LAB | none (the old wait on #41/#42 is over) |
| cedar-in-privilege-LAB | none |
| verify-transactions-LAB | #4 (re-vendor, no clash) |

### 2c. Do last: batch 4 (2)

Read the old handoff's batch 4 rows in full: they list what to swap, what to keep, and what to leave alone (tenant objects, Real tool-call strings, SE cluster names, released videos).

| Lab | Note |
|---|---|
| pingair-airline-LAB (was airguard-LAB) | The old wait on #46 is over. Swap the brand **display text** only; the repo, folder, shelf id, proxy path `/pingair-airline/`, ports 7832/7834 and every item in that row's "Leave alone" stay. |
| privilege-a2a-anthropic-demo-LAB | The old wait on #89 is over. TypeScript: brand goes in `src/vendor/brand/` with a `.d.ts`; prove `npm run build` and the `dist/` imports load. Never start the containers. |

### 2d. Do not touch this round (open PRs edit the same files)

| Lab | Wait for |
|---|---|
| agent-preferences-lab | #39 chat/agent-driver |
| ai-policies-LAB | #52 final-ui/convert |
| aggregate-entitlement-LAB | #39 final-ui/convert |
| intent-console-LAB (row: intent-console-lab-LAB) | #14 final-ui/convert |
| gateway-claims-LAB | #42 final-ui/convert |
| agent-audit-trail-LAB | #39 final-ui/convert, #38 |
| agentcore-pingone-demo-LAB | #41 final-ui/convert (100 files, incl. README and CLAUDE.md) |
| muse-LAB | #39 feat/real-standalone (edits `docs/setup-agents.md`, a brand file) |

If one of these PRs has merged or closed by the time you finish 2a-2c, run step 1 for that lab; if nothing else clashes, do it after 2c and say so in the report. Otherwise list it as skipped.

### 2e. Added 2026-12-07: unblock the agent-mcp-door-demo pin (do after 2c)

Its PingAir PR #38 is merged, but the meta repo cannot pin it: the lab's main also carries its final-UI conversion (#37), and the meta `ui-patterns` check then fails the lab's `index` page on **V1**: `web/src/standalone-ui.css` is an older copy of `shared/standalone-ui.css`. (T5, `VerifyMark.css` 0.8rem, is listed too but is advisory, and that file is byte-identical to `shared/`: do not touch it.)

1. Worktree `~/Development/pingair-swap-wt/sheet/agent-mcp-door-demo-LAB` on branch `fix/sheet-recopy` from the lab's `origin/main`.
2. Copy `shared/standalone-ui.css` byte for byte from the newest AI-DEMO-Standalone `origin/main` commit that changed it, and record that commit: `git -C ~/Development/AI-DEMO-Standalone fetch origin; S=$(git -C ~/Development/AI-DEMO-Standalone log -1 --format=%H origin/main -- shared/standalone-ui.css); git -C ~/Development/AI-DEMO-Standalone show $S:shared/standalone-ui.css > web/src/standalone-ui.css`. (Updated 2026-12-07: the sheet moved past 405f9044 to ae73ef08 the same day; a fixed commit goes stale.)
3. Re-pin it in the lab: write the new sha256 into `scripts/standalone-ui.sha256`, and replace the canonical commit `da1b968c1eb3b4824cc2a685fb261a6a5669a052` with `$S` in `scripts/repo.test.mjs` and `.github/workflows/ci.yml` (and anywhere else `git grep da1b968c` finds it for this sheet).
4. Prove it: the lab's full tests green (rule 7 isolation), then the meta checker from a clean meta worktree (`git -C ~/Development/AI-DEMO-Standalone worktree add --detach <tmp> origin/main`, then `node <tmp>/scripts/check-ui-patterns.mjs --root ~/Development/pingair-swap-wt/sheet --app agent-mcp-door-demo-LAB`) must print `ENFORCED PASS agent-mcp-door-demo-LAB/index`; remove the tmp worktree after. The reviewer checked this result on 2026-12-07: FAIL before the copy, PASS after.
5. Browser check (section 5): the sheet changed, so look at 1600px and 375px, light and dark, for anything that moved or clipped.
6. PR titled "Re-copy the shared sheet at <first 8 of $S> (ui-patterns V1)", body with the checker output and test counts; mark ready when green. Never merge, never pin. Tracker row: add "sheet fix PR #N open (ready)" to the agent-mcp-door-demo-LAB row.

### Already done (do not redo)

Batch 1 (15), batch 2 (15 incl. progressive-trust-ladder #33 and hostile-mcp #37), hitl-mfa-lab (in its UI PR #112), and the three pilots. The tracker lists them.

## 3. Privilege doors and Real mode

N/A: this work touches no Privilege door and stays in Mock. Do not rename any door, agent key, policy, MCP server name or role name, even if it carries an old brand (for example `airguard-access-tools`, `airguard-booking-reader`, `lab-banking-*`): list it under "kept strings and ids" in the report. If a brand string you must swap is part of such a name, write `BLOCKED: owner` for that string and continue.

Do not run `gw-policy-check.sh`. In the report, list the doors each lab names (from its `.env.example`), so the owner can check them before the next Real take.

## 4. Checks before you say done (paste the output)

```
<the lab's full test command from its package.json / CLAUDE.md>, under HOME=$T STANDALONE_ENV=$T/none.env
node --test <brand folder>/airlineBrand.test.mjs   (and the Vitest copy where the web has one)
the lab's forbidden-strings, gitleaks and ui-patterns checks where it has them
recipe step 8: git grep -nE 'AirGuard|airguard\.example|AGA[0-9]|SkyMiles' with each remaining hit justified
```

## 5. Browser proof (a 200 is not proof)

Start the lab yourself in Mock (isolated HOME), confirm `source: mock`, and load its default page at 1600px and 375px, light and dark. The airline name on screen must read "PingAir Airlines" (or "PingAir" where a short name fits), with no "AirGuard", nothing clipped. Screenshots go in `$TMPDIR`; read them yourself and name the paths in the report. Stop the server you started, by its PID.

## 6. Stop here and report

Do not merge, pin, create repos, shelf entries, proxy routes, submodules or releases. Post one table:

| Lab | PR | Tests (where, pass counts) | Browser check | Goldens unchanged | Kept strings and ids | Doors named |
|---|---|---|---|---|---|---|

Then list: labs skipped and why, every `BLOCKED` item, any credential queued. Then stop: do not start anything else.

## 7. Traps already hit in this family

- **The builder merged its own PRs.** Batch 1 (2026-12-06): 15 PRs merged within 98 seconds plus a pin PR, before review or owner go; batch 2 repeated the burst. Rule 10 covers scripts.
- **Drafts block the merge.** Mark each PR ready when finished; the merge gate refuses drafts.
- **The copied brand test names `local.ping-devops.com`** (line 50). A lab whose forbidden-strings check refuses that host needs one allowlist entry with a reason (hostile-mcp #37 did this); never edit the copied brand files.
- **A branch that falls behind main** can fail a test that main already fixed (progressive-trust-ladder #33). Merge `origin/main` into your branch (no rebase, no force-push) before calling it done.
- **Old-brand fixtures are allowed in tests** that prove a colleague's own `cast.brand` override still wins (spec unhappy path); justify them in the PR.
- **Folder without `-LAB`:** some labs (agent-preferences-lab) have no suffix; take the repo name from `git remote get-url origin`.
- **Goldens:** where a row note says goldens must not change, a brand string inside a recorded payload stays (hostile-mcp kept `airguard__get_balance`); list it as kept.
