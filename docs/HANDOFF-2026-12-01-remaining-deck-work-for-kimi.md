# Handoff: everything left from the 2026-11-23 deck gap-closure job (2026-12-01, status updated 2026-12-01 after release 3.23)

Written for: the building agent (Kimi Pro, or GLM) that works alone, one item at a time, and cannot ask the author questions. The coordinating session wrote this page and does not build these items (the two exceptions are named in section 2). **Owner:** curtismu7.

**What this is.** In the 2026-11-30 session we compared the demos with the 2026-11-23 "Agentic Privilege" release deck, built the gaps (two new labs, three lab extensions, docs, a runbook, two studio diagrams), and shipped releases 3.19 to 3.23. This page lists **only what is still undone**, in the order to do it, with the exact files, the checks and the traps. Background and the full survey: `docs/deck-coverage-2026-11-23.md` and `docs/specs/2026-11-30-deck-gap-closure.md`. The earlier handoff `docs/HANDOFF-2026-11-30-deck-numbers-and-shared-fixes.md` holds the detailed findings for Parts A and B below; read it first. The deck is Ping-confidential and is in no repo: never paste or recreate its text.

**Tier.** Tier 1 for the labs and shared pieces (nothing deployed). The AI-DEMO2 items (section 5) are Tier 2: spec first, local gate, independent review, and merge only on the owner's word.

## Status (2026-12-01, after release 3.23)

| Item | State |
|---|---|
| A1, A2 | **Not started.** agent-governance-LAB has no open PR for them. |
| A3 | **Not started.** privilege-model-fallback-LAB has no open PR for it. |
| A4 | **DONE.** privilege-semantic-cache-LAB #9 merged (87a8ea92). |
| A5 | **DONE.** coding-agents-LAB #37 merged (6d2ff4a4), the Provenance tab. |
| B1 to B6 | **Not started.** No change to `shared/story`, `shared/json`, `shared/diagram-kit`, `shared/gateway-trace`, `shared/mode-modal` or `shared/top-menu` since 2026-12-01. (Open meta PRs #836, #841 and #842 are the new-UI and readable-holds work, not these items.) |
| C1 | **Not started.** Both `diagrams.sha256` files still say the diagram is not in diagram-studio main. |
| C2 | **DONE** (2026-12-01, PR #860 merged). The matrix marks the closed gaps and keeps A1 to A3, E1, E2, SIEM and the Endpoint Controller open. When A1 to A3 or E1 or E2 merge, edit the matching row there. |
| C3 | **Not started.** The tracker rows for `agent-governance-lab`, `ai-policies-lab` and `diagram-studio` are still `down` / `—` for the tile controls; `privilege-model-armor-lab` has proof by compose only, not through the tile. |
| D | **Done for A4 and A5** (release 3.23, PR #839 merged; `VERSION` is now **3.25**). Open for everything else as it merges. |
| E1, E2 | **Not started.** AI-DEMO2 has no open PR for them. |

Releases so far: 3.19 (personal-agents-LAB, q4-targets-LAB), 3.20 (model-armor Gemini Live and Vertex, agent-governance Agent graph), 3.21 (ai-policies Slack approval channel), 3.22 (diagram-studio, two new diagrams), 3.23 (semantic-cache scope limits, coding-agents Provenance tab), 3.24 (another session: coding-agents Real goes to the AI Gateway), 3.25 (semantic-cache Real mode through the owner's LLM gateway; needs the owner's key, not run live). Section 6 is unchanged, plus one owner action: the key for the semantic-cache Real mode goes in that lab's `.env` and in Bitwarden.

## 0. Rules (repeat them to any subagent you start)

1. **Worktrees only.** Every edit, test and scratch file goes in a new worktree on its own branch, with a unique basename, based on that repo's `origin/main`. Never edit the shared checkouts (`~/Development/AI-DEMO-Standalone`, `~/Development/AI-DEMO2`). A worktree that contains submodules cannot be removed with `git worktree remove`: check it is clean and merged, `rm -rf` that exact path, then `git worktree prune`.
2. **GitHub account `curtismu7` only** (`gh auth status`; switch first if needed). **No AI attribution anywhere**: no "Generated with ..." line and no `Co-Authored-By` trailer in a commit, PR body, comment or file. Commit with `git -c user.name=curtismu7 -c user.email=49688644+curtismu7@users.noreply.github.com commit`. Stage files by name, never `git add -A`. Never force-push.
3. **One item, one branch, one PR.** Open the PR and stop. **Never merge** unless the owner says "merge" for that PR in the conversation you are in. "Merge when green" means: the `test` job passes and every other required check passes; `ui-patterns` is already red on main and does not block, but compare: it must not add failures of its own.
4. **Test isolation.** Run every test, dev server, doctor and browser run with `HOME` and `STANDALONE_ENV` pointing at a throwaway directory (for example `T=$(mktemp -d); HOME=$T STANDALONE_ENV=$T/none.env ...`). Check `source: mock` in `GET /api/info` before trusting a run. Never kill a process by port. Never use real tenant credentials.
5. **Heavy work** (`npm ci`, tests, builds) goes to the Air: `air-test <worktree> -- <cmd>` (run `git add` on new files first). It is often unreachable; on exit 3 run locally and say so in the PR. Docker is OrbStack (`docker context show` must print `orbstack`); never Docker Desktop.
6. **Shell trap.** This Mac's shell is zsh: an unquoted `$VAR` holding several words is not split. Put multi-step searches in a bash script (`bash /tmp/x.sh`) or use a bash array. A silent `2>/dev/null` hid this twice.
7. **Wording.** Every product claim is "Ping claim, UNVERIFIED on our tenant"; lab-invented mechanics are labelled lab-invented; nothing is claimed as measured. Hosts are `.example` or `.invalid` only. No identifiers from other projects, no purple, theme tokens only, no text under 13px.
8. **UI check.** Any visible change is checked in a real browser (Playwright), at 1600px and 375px, dark and light, with a long name and the empty state, and you look at the screenshot. Screenshots live in the scratchpad or `$TMPDIR`, never in a repo.
9. **Credentials.** If you ever create or find one, say so in your report and tell the owner to save it in Bitwarden (item name, user, where the value lives); never print the value.
10. **Read before you act:** `~/Development/STANDALONE-RULES.md`, the lab's `CLAUDE.md`, and invoke the skills `standalone-demo`, `spec-first`, `webapp-testing`, `verification-before-completion` (and `story-mode` for Story work).
11. **Shared infrastructure is fragile.** Other sessions rebuild labs and the shelf while you work. Before touching a running lab, `docker ps` for its container and check nobody is mid-change. **Never restart `lab-proxy-lab-proxy-1`** without telling the owner first: its single-file nginx.conf mount goes stale after any git update, and one restart took about 4 minutes with every lab offline on 8443.

## 1. Part A: wording and coverage fixes in labs (do first)

Details and file references for each row are in `HANDOFF-2026-11-30-deck-numbers-and-shared-fixes.md`, Part A. One lab, one PR each:

| Item | Lab | What |
|---|---|---|
| A1 | agent-governance-LAB | Delete works on **13** sources (the lab says twelve of thirteen, "Databricks in development"). Fix every occurrence (data.js lines 16 and 74, catalog.js line 7, OwnershipTab.jsx lines 103 to 104, README lines 22 and 34, docs/safety.md, the content pack and its build script), regenerate the content pack, and add a test that fails on the old wording. |
| A2 | agent-governance-LAB | Databricks depth (Genie spaces, apps, endpoints, AI gateways) and Vertex depth (engines, sandboxes, sessions, memories): add as lab-invented illustrations labelled UNVERIFIED, or state plainly that they are not modelled. Do after A1, same lab. |
| A3 | privilege-model-fallback-LAB | The deck says **one alternate hop**, only on eligible failures, **not on refusals and not after streaming begins**. The lab models a chain of 1 to 5 models. Limit to one alternate, or label "up to five" as the lab's own extension and add the exclusions to the not-modelled list. |
| A4 | privilege-semantic-cache-LAB | **DONE (merged #9, pinned in 3.23).** Nothing left to do. |
| A5 | coding-agents-LAB | **DONE (merged #37, pinned in 3.23).** Nothing left to do. The demo trailer key `Agent-Provenance` is lab-invented and labelled UNVERIFIED. |

For each lab change: a short spec in the lab's `docs/specs/`, tests that fail without the change, the lab's doctor, the UI check (rule 8), then an independent skeptical review of the diff (a fresh subagent given the diff, not your summary), then the PR.

## 2. Part B: shared fixes (change `shared/` first, then re-vendor)

Six items, details in the same earlier handoff, Part B. Order: 1 `shared/story/story.css` phone layout; 2 text under 13px in `shared/json/JsonPane.css`, `shared/diagram-kit` and the story toggle; 3 `shared/gateway-trace` label prop (default keeps today's wording); 4 `shared/mode-modal` focus return; 5 `shared/top-menu` header growth at the Large text size; 6 demo-kit-base `scripts/conformance.mjs` rule 25 (ignore vendored files and comments).

Process for each: reproduce at 375px first; fix in `AI-DEMO-Standalone/shared/`; update that folder's tests; run `node scripts/check-ui-patterns.mjs` and the repo's tests; open one PR against AI-DEMO-Standalone. **Do not re-vendor into labs** in the same PR. Re-vendoring is a separate sweep and the owner decides when (see section 6, the stylesheet).

## 3. Part C: small follow-ups

- **C1. Lab notes after the studio merge.** `personal-agents-LAB/server/diagrams/diagrams.sha256` and `q4-targets-LAB/server/diagrams/diagrams.sha256` still say the diagram is not in diagram-studio main. It is now (diagram-studio-LAB commit `0b9ff48`, PR #42), byte-identical, so the pinned hashes already match (`edd1bcfa7c1d...` and `2677868aa532...` prefixes). Edit only the comment lines: say the studio carries it, name that commit, keep the hash lines unchanged, and run each lab's tests (a test pins the file). One small PR per lab.
- **C2. Coverage matrix. DONE 2026-12-01 (PR #860).** Keep it current as items merge. It was to update `docs/deck-coverage-2026-11-23.md`: mark the gaps now closed (personal agents, Gemini Live, Vertex, agent graph, Q4 previews, Slack lab side, studio diagrams), the Part A rows when they merge, and keep SIEM and the real Endpoint Controller as open.
- **C3. Shelf controls sweep** for the labs whose tracker rows are `—` or were reset after rebuilds: `agent-governance-lab`, `privilege-model-armor-lab`, `ai-policies-lab`, `diagram-studio`. Follow `~/Development/HANDOFF-2026-11-22-shelf-controls-sweep.md` exactly (Details, Repo, Copy start command, Stop, the "This lab isn't running" page, Start), one lab at a time, and write each result in `~/Development/SHELF-START-SWEEP.md` as the procedure says. The cap is 60 running (read the header count first). Only stop a lab you are sweeping. A scripted Playwright run with clipboard permissions works well; the first down-page check must match the path without a slash (the page prints `agent-governance-lab`, not `/agent-governance-lab`).

## 4. Part D: pin and release the merged lab changes

When a Part A, B or C lab PR is merged by the owner, move its pin in AI-DEMO-Standalone. Recipe (the same as releases 3.20 to 3.23):

1. New worktree of AI-DEMO-Standalone `origin/main`. Read `VERSION` on main (it was 3.23 on 2026-12-01 after release 3.23; another session may have bumped it).
2. Pin: `git update-index --cacheinfo 160000,<full lab origin/main sha>,standalone/<lab>` (no checkout needed).
3. `VERSION`: bump the minor. `RELEASE_NOTES.md`: a new `## <version> (<date>)` entry directly under the marker line, section **Improved** for changes to existing labs, **New labs** only for a new lab; one bullet per lab with its registry port (read it from `standalone/demo-shelf-LAB/data/demos.json`, for example agent-governance-lab is 7300). `UPDATES.md`: replace the banner text after the marker.
4. If a lab joins or changes classification, `docs/REAL-PREREQUISITES.md` must list it (a drift test fails otherwise).
5. Batch several merged labs into one release when you can. Open the PR; merge only on the owner's word.

## 5. Part E: AI-DEMO2 follow-ups (Tier 2)

Do these in an AI-DEMO2 worktree (`git -C ~/Development/AI-DEMO2 worktree add ...`). Read `AI-DEMO2/CLAUDE.md` and `REGRESSION_PLAN.md` sections 0 and 1 first. Spec first, then the local gate (`npm run ci:local`, on the Air if it is reachable; it rewrites hundreds of files under `demo_api_server/data`: never commit them, revert them), an independent review of the diff, one PR, no merge.

- **E1.** `demo_api_ui/src/pages/PrivilegeDocsIndexPage.jsx` mirrors `privilege/DOCUMENTATION-INDEX.md` by hand. Its SE1 row is stale and it lacks the new `privilege/SLACK-APPROVALS-RETEST.md` row. Update the mirror.
- **E2.** The Privilege Map feature data (`privilegeFeatures.json`, find it with `rg -l privilegeFeatures`) has no entry for feature row 30 (Personal Agent discovery and enforcement) that `docs/privilege-agent-features.md` now lists. Add it, pointing at personal-agents-LAB as "planned/standalone" in the way the other rows point at labs.
- No Drive upload: the owner's rule is GitHub, not Google Drive.

## 6. Not for you (owner decisions and owner-only actions)

Do not start these, and do not work around them:

- **The stylesheet re-vendor.** `check-ui-standard.sh` is red on every lab whose `standalone-ui.css` predates the final-UI tokens, and `ui-patterns` is red on main. The family rolled the poppy-demo-LAB re-vendor back on purpose. Re-vendor only when the owner says so.
- **Slack.** The owner creates the Slack app from `ai-policies-LAB/docs/slack-app-manifest.json` and stores the two tokens in Bitwarden. Real Slack runs and the tenant retest in `AI-DEMO2/privilege/SLACK-APPROVALS-RETEST.md` need the owner's go; the retest writes to the tenant.
- **SIEM export** (Splunk, Datadog, Sentinel, the setup health check): the owner said to skip logging.
- **A real Endpoint Controller** and **port 8680** (is it the Endpoint Controller?): need the product and an answer from Demo Engineering.
- **The three lab containers** that vanished once on 2026-11-30 (ai-policies-lab, privilege-model-armor-lab, agent-governance-lab): the cause is unconfirmed. If you find one missing again, report it; do not assume another session's rebuild is yours to redo.
- **Merging any PR**, creating GitHub repos, changing the shelf registry or lab-proxy, or restarting the proxy.

## 7. What a good report looks like

For every item: the PR link; the files changed; the test that fails on the old text and passes on the new (name it); real test counts before and after (say if the Air was unreachable and you ran locally); the doctor result; what you looked at in the browser; and anything you chose not to do and why. If you hit a question only the owner can answer, write **BLOCKED: <question>** and continue with an item that does not depend on it.

## 8. Kickoff prompts (paste one)

**One item:** "In curtismu7/AI-DEMO-Standalone read docs/HANDOFF-2026-12-01-remaining-deck-work-for-kimi.md and follow it. Do item <A1> only. Worktree, own branch, one PR, do not merge. Report as in section 7. You cannot ask questions: write BLOCKED with the question and continue with the next independent step."

**Part A in order:** "Read the same doc. Do items A1, A2, A3 (A4 and A5 are done), one lab and one PR each. After each PR stop and report before the next."

**Part B:** "Read the same doc. Do Part B item 1 only, as the doc says: reproduce at 375px, fix shared/story/story.css, update its tests, one PR against AI-DEMO-Standalone, do not re-vendor, do not merge."

**Everything, serially:** "Read the same doc. Do sections 1, 2, 3 and 5 in order, one item per PR, never merging. After each PR post the report from section 7 and wait for the owner's next instruction before starting the next item. Section 4 only when the owner says which merged PRs to pin."
