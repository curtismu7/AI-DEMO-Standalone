# Handoff: build the Console v2 shared kit (2026-12-12)

Written for: the building agent (Kimi Pro, GLM or a Claude agent). You work alone and cannot ask questions. Where this page says "stop", write the question down as `BLOCKED: <question>`, change nothing more, and continue with the next step that does not depend on it.

**Owner:** curtismu7. Owner's words, 2026-12-12: "draft the A spec and handoff". A was: finish the shared kit first, in one Console v2 kit PR that closes every gap in §1.6 of `docs/HANDOFF-2026-12-12-complete-agent-app-ui.md`, so later labs reach the target with props only.

**Tier 2.** Every later agent-app conversion builds on this kit. Tests first, the local gate pasted in the PR, an independent review of the exact diff, and a merge only when the owner says `merge N`.

**The contract:** `docs/specs/2026-12-12-console-v2-kit.md`. Where this page and the spec disagree, the spec wins, and you write BLOCKED. **The spec is agreed (2026-12-12) and its "Owner decisions" section answers Q1–Q4: follow them as written.** Do not start until every PR that decision Q3 lands first is merged or closed (section 2, step 1).

## The prompt the owner pastes

```
Read docs/HANDOFF-2026-12-12-console-v2-kit.md and docs/specs/2026-12-12-console-v2-kit.md from curtismu7/AI-DEMO-Standalone main. Build the Console v2 shared kit in the worktree /Users/cmuir/Development/AI-DEMO-Standalone-wt/console-v2-kit on branch feat/console-v2-kit, one commit per capability K1–K10, and stop at a ready (unmerged) PR with the section 6 report. Build only in shared/agent-run, shared/story and their agent-ui-mocks/web copies; touch no lab.
You cannot ask questions: write BLOCKED with the question and continue with the next step that does not depend on it.
GitHub account curtismu7 only, no AI attribution, explicit staging, never force-push, never edit a vendored copy in a lab, your own runs Mock or stubbed unless this page says otherwise; merge only after the owner's later explicit `merge N` and the full rule-10 gate. Real mode: N/A for this kit change (section 3). Tests first.
```

## 0. What "done" means

1. One PR in `curtismu7/AI-DEMO-Standalone` from `feat/console-v2-kit`, opened as a draft and marked ready only when everything below is true.
2. Each K1–K10 capability has its failing test committed first, then the change that makes it pass; commit messages carry the test counts.
3. Spec acceptance criteria 1–11 each have their evidence pasted in the PR body (test names, command output, screenshot paths).
4. `shared/agent-run` and `agent-ui-mocks/web/src/agent-run` are byte-identical (apart from the exceptions that already exist at base), both manifests are regenerated, and the same holds for `shared/story` and its mock copy if K8 touched them.
5. `shared/agent-run/README.md` documents every new prop. Its "`ConsoleViews` currently renders plain prompt buttons…" paragraph is rewritten to describe what the kit now does.
6. The independent reviewer's verdict is in the PR, and every material finding is fixed and re-reviewed.
7. Your row is current in `~/Development/AGENT-UI-SWEEP-TRACKER.md` section 0. No lab, pin, submodule, proxy or shelf entry is touched.

## 1. Rules that never bend

Repeat these to any subagent you start.

1. **One worktree per lab, never the shared checkout.** `git -C <lab checkout> fetch origin`, then `git -C <lab checkout> worktree add <path> -b <branch> origin/main`. In the lab checkout you only run `fetch` and `worktree add`. Never edit `~/Development/AI-DEMO-Standalone` or its `standalone/<lab>` folders.
2. **GitHub account `curtismu7` only.** Run `gh auth status | grep Active` before any push. If it is not `curtismu7`, run `gh auth switch --user curtismu7`. Take the repo name from `git remote get-url origin`, not from the folder.
3. **Commit identity:** `git -c user.name=curtismu7 -c user.email=49688644+curtismu7@users.noreply.github.com commit -m "..."`.
4. **Stage files by name.** Never `git add -A` or `git add .`.
5. **Never** force-push, `git stash`, `pkill -f`, or kill a process by port. Stop only a process you started, by the PID you wrote down. `git fetch` and re-read the PR head right before every push.
6. **No AI attribution anywhere:** no co-author trailer and no generated-by credit line, in commits, PR bodies, comments or files.
7. **Your own runs are Mock or stubbed, isolated** (unless section 3 says otherwise). **Real mode is still mandatory to wire and test** (section 3, owner 2026-12-07). Every test run, server and browser run: `T=$(mktemp -d); HOME=$T STANDALONE_ENV=$T/none.env <command>`. Read `GET /api/info` first from a server you started; it must say `source: mock`. Never run a lab live in Real and never call a tenant (Real-mode tests with every upstream stubbed are required: section 3).
8. **Heavy work goes to the MacBook Air:** `air-test <worktree> -- <command>`. It syncs only tracked files, so `git add` new files first. On exit 3, run locally one heavy command at a time and say so in the PR.
9. **Never rebuild, restart or stop a container you did not start.** Docker is OrbStack only. Rebuilding a lab after merge is the owner's step, through the Demo Shelf.
10. **Merge only the owner-approved PR.** The owner must explicitly say `merge N` in this conversation; a start, `go`, review approval, ready PR, green CI or suggestion from the agent is not merge authorization. Before merging, complete this session's required independent review, then immediately re-read PR N: it must be open, non-draft, mergeable and CLEAN, with the unchanged independently approved head and every required check green on that exact head. Re-read both state and checks a second time before merging. If the head changed or a review/check is missing, stop and obtain the required review/CI again. Pass the full verified SHA to GitHub so a late push cannot bypass the gate: `gh pr merge N --repo <owner>/<repo> --merge --match-head-commit <full-verified-head-sha>`. Never force-push, use auto-merge or a merge queue, or bypass branch protection. Never open or merge a pin (submodule-bump) PR in AI-DEMO-Standalone; the reviewer pins. Open PRs as drafts while you work and run `gh pr ready <N>` when one is finished: ready still does not mean merge. Never touch a worktree, branch or uncommitted file you did not create.
11. **Test/acceptance screenshots, logs, diffs and drafts go in `$TMPDIR`**, never in the repo. The sole screenshot exception is a deliberately reviewed, public-safe reference-mock asset under its documentation folder, such as `docs/complete-agent-ui-reference/`: it illustrates the target and is never relabelled as a lab acceptance capture. Keep acceptance images in scratch/PR evidence.
12. **Status file:** update the lab's row in `~/Development/UI-STANDARD-STATUS.md` whenever its status changes. It is a loose file: edit it directly and never delete another agent's row or note.
13. **Credentials:** if you create or find one, never print it. Queue it with `BW_QUEUE_AGENT="<your name>" ~/.local/bin/bw-queue add --item "<System> - <purpose> (<user>)" --username <U> --uri <URL> --note "<where it lives>" --source env-file|k8s-secret|k8s-configmap --check`, and name the item in your report.
14. **Privilege names (rulebook rule 28):** before a change touches a Privilege door, agent key or policy name (code, `.env.example`, stories, tests, docs), read `AI-DEMO2/privilege/NAMING-CONVENTION.md` on AI-DEMO2 `main`. Never rename or create a Privilege object unless section 3 says so; otherwise it is `BLOCKED: owner`.
15. **Never edit a vendored copy.** Copy from `shared/` at a merged commit and re-pin. A needed change goes into `shared/` through its own PR.
16. **Read before you build:** `~/Development/STANDALONE-RULES.md`, the lab's `CLAUDE.md`, this page, and the documents it names. Use the skills that apply (`standalone-demo`, `webapp-testing`, `verification-before-completion`).
17. **Two UIs (rulebook rule 32, criterion 29, owner 2026-12-08).** Every lab with an agent opens on the **Console**; **Show details** opens **Agent + Evidence** on the same run. Start at `docs/specs/2026-12-08-console-then-details.md`. Vendor `ConsoleViews` from current main (published #1195, later layout fix #1199); never hand-build. One mounted agent, draft and run persist across both views. Ordinary labs let the kit own `ShellBar`; `externalHeader` and `onViewChange` are only for an existing persistent lab shell. Its layout-effect host callback, extra-route visibility and evidence/provenance rules are in `docs/specs/2026-12-08-console-external-shell-adoption.md`: extra workflow routes may require that host in `App`; hide only their agent with both display and accessibility state, never Console/Details. Do not copy CIMD's adapter or teaching server into another lab. Re-vendor once its required shared review fixes merge, preserve lab workflows and native `TopMenu.returnTo` desktop/phone links, and prove Mock + stubbed Real, desktop/phone screenshots and detector results. WARN/DRIFT is not final-UI acceptance. **Console diagram (owner, 2026-12-10):** every Console diagram follows `docs/specs/2026-12-10-console-diagram-standard.md` (white boxes with lane-coloured borders, a short label on every line, the Show steps and API calls toggle off by default); it comes from the vendored kit, so re-vendor and add short hop captions, never restyle in the lab.
18. **Dancing Ping mark while every new agent waits (criterion 21, owner 2026-12-08).** A new or forked agent chat vendors `shared/agent-run/AgentColumn` or `shared/chat-agent/ChatPanel` with `PingSpinner`, `ping-spinner.css`, the kit pin and `branding/ping-logo.png`. From Send until the model/run answers it shows the dancing official mark, never a generic circular loader or text-only "Thinking…"; reduced motion keeps the mark visible but still. The lab clears `working` when the reply lands, a hold docks or Start over runs. Check the actual image and the pending/completed states in a browser. Existing labs re-vendor in their normal sweep, not as a side effect of an unrelated lab change. Contract: `docs/specs/2026-12-08-agent-waiting-ping-standard.md`.
19. **Keep your In flight row current.** `~/Development/AGENT-UI-SWEEP-TRACKER.md` section 0 has one row per live PR or job across sessions (loose file; edit under the lock its section 1 describes). Add your row when you start, with your session id, and update it when the PR opens, a review lands or you are blocked. In "Owner go" write only words the owner typed in your own session, never a go relayed by another session or a summary. Never edit another session's row, and never send a job into a session another row names.
20. **A preset types itself and Mock pauses (criterion 21, owner 2026-12-10).** A picked prompt is typed into the box before it is sent (about 1.2 s, cancelled by a click or key, instant with reduced motion), and a Mock run answers after about 0.9 s. Real gets no added delay. The kit composer types it (PR 1247); the Mock pause is the lab's own. A lab that draws its own composer must also resolve `AgentPresetContext` (`agent-run/AgentSlot`) itself, or its preset buttons do nothing (see `pingair-airline-LAB` `web/src/components/AgentColumn.jsx`). Never edit a vendored file.
21. **Default Agent : Evidence proportions (owner, 2026-12-10).** Re-vendor the canonical kit rather than edit a lab copy. On desktop Agent's default is one third of the usable content width and Evidence takes two thirds; saved widths, Reset, resize, float/pop-out, Console geometry and narrow-screen Agent-before-Evidence stacking keep their defined behavior. Agent-required sign-in is handled separately by criterion 30 and `docs/specs/2026-12-10-agent-signin-standard.md`. Standard and layout tests: `docs/specs/2026-12-10-agent-evidence-one-two.md`.
22. **Selected Preset Prompts are blue (owner, 2026-12-10), not the generic neutral selection or red denial fill.** Re-vendor the shared kit; it owns the semantic aliases in `console.css` without changing the global palette version: `.console-prompt[aria-pressed="true"]` uses `--selected-prompt-bg` (light-blue/lavender `--info-bg`) and `--selected-prompt-border` (`--status-info`), a 4px blue left indicator, bold type, the existing dark selection underline and focus ring. Used prompts display **↻ Run again** outside the accessible name and remain rerunnable; busy selections retain the state. These are tokens, not lab-colour literals; never hand-edit a vendored file. Generic tabs/toggles remain neutral. Check draft-selected, used and busy states at desktop and 375px in both themes. Contract: `docs/specs/2026-12-10-selected-preset-highlight.md`. Existing labs adopt it in their next ordinary re-vendor; this is not a fleet-wide conversion claim.
23. **All Console/Story/evidence features are required for every agent app (owner 2026-12-12, "All features everywhere").** Implement `docs/specs/2026-12-12-complete-console-evidence-standard.md`: four Console columns with an accurate returned-record heading; grouped presets and separate non-submitting **i**; multiline Enter/Shift+Enter composer; one mounted run across Console, Details, Story and Diagram; selected-hop domain explanations and truthful returned-record/token meaning; complete redacted evidence with floating/pop-out navigation; executable full-Diagram prompts distinct from arrow-only Simulate; and the grey-prompt/light-orange-response styling with readable dark counterparts. Full-Diagram boxes reuse only matching returned hops; a reference-only box says **No returned calls for this box in the current run.** No navigation, view or information action submits a run. Apps without tokens, delegation or a before/after object provide factual empty states, never invented A2A actors, credentials, claims or successful calls. **Updated handoff ready (owner 2026-12-12):** use the self-contained canonical `docs/HANDOFF-2026-12-12-complete-agent-app-ui.md` from `AI-DEMO-Standalone` `main`. It supersedes the A2A-specific reusable migration; that old document redirects here and remains only optional A2A implementation provenance. Each lab requires its own worktree/spec/tests/browser evidence and independent exact-diff review. Commit, publish, merge and deployment still require explicit owner authorization. Check actual pinned-kit capabilities: missing prompt-information, presenter or returned-record headings are `BLOCKED: kit` or a separately reviewed shared-kit change, never a supplier edit or silent omission. Static-only tools without an agent/run remain honest tool UIs. Prove all implemented surfaces in Chromium and preserve the current desktop/phone and exact-diff review gates.

### 1a. If you run in opencode (Kimi)

opencode does not load `~/.claude/CLAUDE.md` or Claude Code skills, and Claude sessions cannot see you. So:

1. **Skills:** read the skill files directly and follow them, e.g. `~/.claude/skills/standalone-demo/SKILL.md`, `~/.claude/skills/webapp-testing/SKILL.md`, `~/.claude/skills/verification-before-completion/SKILL.md`.
2. **Rules:** section 1 is the whole rule set for you. Repeat it to any subagent you start.
3. **Worktrees** go at the path this page names, never under `$TMPDIR/opencode/`.
4. **Independent review:** start the opencode `reviewer` subagent (`~/.config/opencode/agents/reviewer.md`, read-only) with the full path of the saved diff and this page, never your summary. Put its verdict in the PR. This opencode `reviewer` result is the required independent review; do not delegate it to a live interactive browser session or claim that a different tool's result is this review.
5. **Kimi performs the merge gate before any owner-requested merge (owner, 2026-12-09).** When the owner explicitly types `merge N` in this session, Kimi must run the complete rule-10 gate itself rather than redirecting the owner to Claude. Fetch the target repository, confirm account `curtismu7`, re-read PR N and verify that its current head is exactly the independently reviewed head, it is non-draft/mergeable/CLEAN, and every required CI check is green on that head. Poll the same exact-head state and checks twice as required by the linked final-UI standard. For AI-DEMO-Standalone, immediately perform that standard's final shared-`main` movement check before merging: stop if shared `main` has moved since the approved base. After the merge, confirm shared `main` points to the resulting merge commit. Report any changed head, pending review or failed/missing check as `BLOCKED` and do not merge. Use `gh pr merge N --repo <owner>/<repo> --merge --match-head-commit <full-verified-head-sha>` only after all checks pass, then verify and report the merge commit and merged-main CI. Never use raw API merge, `--auto`, a merge queue or administrative bypass. Never open or merge a pin (submodule-bump) PR. Do not infer merge authorization from `do it`, an earlier conversation, a suggestion from the agent or another session's claim. Never propose a merge as a next step, and never call a PR "reviewed" beyond what your own reviewer subagent reported; list its open findings.


## 2. The work

**Where the kit is developed.** The kit's tests run only in `agent-ui-mocks/web`: its `vite.config.js` includes `src/agent-run/*.test.jsx`, `src/story/*.test.jsx` and `src/mocks/*.test.jsx`. `shared/agent-run` is the canonical copy that labs vendor. Edit in `agent-ui-mocks/web/src/...`, copy every changed file byte for byte to `shared/...`, and regenerate both manifests. A change made in only one copy fails CI and the pin checks.

1. **Claim and clash check.**
   - Add your In-flight row (rule 19).
   - Run `gh pr list --repo curtismu7/AI-DEMO-Standalone --state open --search "Console in:title"` and compare the result with the PR list in the spec's "Base and sequencing" section. If any PR the owner's Q3 answer says to land first is still open, write `BLOCKED: owner, #<n> not merged yet` and stop.
2. **Worktree.**
   - `git -C ~/Development/AI-DEMO-Standalone fetch origin`
   - `git -C ~/Development/AI-DEMO-Standalone worktree add ~/Development/AI-DEMO-Standalone-wt/console-v2-kit -b feat/console-v2-kit origin/main`
   - Record the base SHA in the PR body.
   - Run `air-test <worktree>/agent-ui-mocks/web -- npm test` once, before you change anything, and paste the baseline counts.
3. **Read.**
   - The spec, in full.
   - `docs/specs/2026-12-10-console-presenter-guidance.md`: K1, K3 and K4 implement its §1–§3.
   - `shared/agent-run/README.md`, especially the item "Console Reset prerequisite and callback ownership".
   - `ConsoleViews.jsx` in full: the `Console` function and `ConsoleFrame`, `requestPreset`, `AgentPresetContext`, the `useAutoStory` call and the `TraceEntry` map.
   - `shared/story/useAutoStory.js` and `shared/story/autoHost.js`.
4. **One capability at a time, in this order:** K10, K5, K1, K2, K6, K7, K4, K3, K8, K9. K9, the layout, goes last because it moves the most markup and every earlier test protects it. For each capability:
   1. Write the spec's acceptance test in `agent-ui-mocks/web/src/agent-run/ConsoleViews.test.jsx`, or for K8 in `src/story/autoStory.test.jsx`. Run it and see it fail for the right reason.
   2. Change the kit, in the mock copy first.
   3. Copy the changed files to `shared/`, then run `node checkPin.mjs --write` in both `shared/agent-run` and `agent-ui-mocks/web/src/agent-run`, and `node scripts/agent-run-checkPin.mjs .` from `agent-ui-mocks`.
   4. Run the full `npm test` on the Air.
   5. Commit, with the counts in the message.
5. **Exercise everything in the harness.** Extend `agent-ui-mocks/web/src/mocks/ConsoleMock.jsx` with a fixture catalog that uses `title`, `shows`, `info` and `talk`. Include a token-free variant with `records` and a selected-hop `explainSelected`. Add a button outside Console that calls `presetRef.current.request({ id })`, and a Story `destination` named `diagram`. Fixture text is plainly synthetic: no tenant ids, no real hosts, no A2A actor names.
6. **Docs.** Update `shared/agent-run/README.md` as described in section 0, item 5. Do not edit the complete-UI handoff or the template; that is the owner's follow-up PR after the merge.
7. **Review and PR.** Save `git diff origin/main...HEAD` to `$TMPDIR` and give the reviewer that path plus this page and the spec, never your summary. Open the PR as a draft, paste the section 4 and 5 evidence, and run `gh pr ready <N>` only when section 0 is all true.

**Design decisions already made (do not reopen them):**
- No new context provider at the app level: K7 is a ref prop.
- No change to the 600 ms fill timer, the `busy` contract, saved-size keys, breakpoints (600/900/1100) or palette tokens.
- `intro.step` is left working, not removed.
- K9 reorders by rendering a different DOM order at ≤900px (the existing `stacked` media query), not by CSS.

## 3. Privilege doors and Real mode

N/A: this work changes the shared front-end kit only. It touches no Privilege door, no server and no Real path. Every run uses the `agent-ui-mocks` fixtures. Labs wire and stub-test Real when they re-vendor this kit later, under their own handoff. Report line: `Real: N/A (shared kit, no server path)`.

## 4. Checks before you say done (paste the output)

```
air-test <worktree>/agent-ui-mocks/web -- npm test
node shared/agent-run/checkPin.mjs              # from the worktree root; then the same in agent-ui-mocks/web/src/agent-run
node agent-ui-mocks/scripts/agent-run-checkPin.mjs agent-ui-mocks
diff -r shared/agent-run agent-ui-mocks/web/src/agent-run     # only the differences that already exist at base
node scripts/check-ui-patterns.mjs --require-checkout
node scripts/check-agent-standard.mjs --require-checkout
bash scripts/check-no-ai-attribution.sh
air-test <worktree>/agent-ui-mocks/web -- npm run build
```

There is no Docker image for this change, so the template's image boot check does not apply.

## 5. Browser proof (a 200 is not proof)

Build `agent-ui-mocks/web` and serve the production build with `vite preview` on a free loopback port that you start and later stop by PID. This is a kit harness, not a lab, so it has no lab-proxy route. Open the `ConsoleMock` view in Chromium with Playwright (`webapp-testing`), in light and dark, at 1600×1000, about 1440×900 and 375×812:

- **First viewport:** the whole prompt box and Send are visible on load and after Reset (spec criterion 11; if it fails, apply the Q4 answer).
- **K2:** **i** opens the dialog, focus moves into it, Escape returns focus to **i**, and the request counter stays at 0.
- **K6:** select and expand one Activity row. Only that row shows an explanation; the neighbouring rows show none.
- **K7:** the outside button fills the composer visibly and sends once. A second click while busy shows the refusal reason.
- **K8:** enter Story from Console, Details and `diagram`, Exit each time, and the draft is unchanged.
- **K9:** at 375px, Tab moves from the composer to the presets, then Activity, then records. Paste the focus order.
- **Content:** long title, `shows` and `info` text with no horizontal overflow; the token-free `records` heading with no "token" text.

Screenshots go in `$TMPDIR`, named `<theme>-<width>-<case>.png`. Read every one yourself before you list it.

## 6. Stop here and report

Do not merge, pin, re-vendor any lab, or edit the complete-UI handoff or the template. Report:
- the PR link and base SHA
- baseline and final test counts
- the section 4 output
- each spec acceptance criterion with its evidence
- screenshot paths
- the reviewer's verdict and any open findings
- every `BLOCKED` and `PARKED` item
- `Real: N/A (shared kit, no server path)`

## 7. Traps already hit in this family

Keep these in every handoff:
- **The builder merged its own PRs.** In the PingAir swap (2026-12-06), 15 lab PRs were merged about 7 seconds apart within 98 seconds and a pin PR was opened and merged, all before any review or owner go; batch 2 repeated the burst. Rule 10 applies to scripts too. Without the owner's later explicit `merge N` and a fresh passing merge gate, your job ends at "PR open, ready, green, reported".
- **A merge typed into the Kimi session went through unreviewed.** On 2026-12-07 the owner typed "merge 1084 and 1101" and, in another session, "do it" after a suggested next step; opencode Kimi sessions merged AI-DEMO-Standalone #1084 and three lab PRs outside the merge gate, before the Claude review was finished. In one case Kimi itself proposed "merge the three reviewed PRs" when the owner asked "what next?", though the Claude review had sent two of them back. From 2026-12-09 the owner may explicitly direct a merge in this session, but Kimi must first repeat the exact-head review and CI gate. An ambiguous `do it`, another session's instruction or the agent's suggestion is never authorization; never propose a merge.
- **Drafts block the merge.** The PingAir batch 2 PRs were left as drafts, so the owner's "merge N" was refused by the merge gate until each was marked ready. Mark a PR ready when it is finished.

- **A handoff committed to a lab can fail that lab's attribution test.** Labs scan their tracked text for the literal attribution phrases, so a rule that quotes them fails CI (q4-targets-LAB #11, 2026-12-09). Describe the rule in other words, as rule 6 above does.
- **Two copies of the kit.** Most Console fixes in flight on 2026-12-12 (#1308, #1320, #1330, #1334) changed only `agent-ui-mocks/web/src/agent-run`. A change that never reaches `shared/agent-run` is never vendored by labs. Copy both and regenerate both manifests.
- **Do not narrow `busy` to fix Story.** The complete-UI handoff §4 records that Story reads the run when `busy` goes false. An operation-only `busy` makes Story capture partial hops. The `busy` boundary is out of scope here.
- **Hiding is not implementing.** The complete-UI handoff forbids CSS-only hiding of kit wording and CSS-only reordering. K9 changes the DOM order; it does not add `order:` rules.
- **A saved-height key is user data.** Renaming the "Active Tokens" storage key silently resets every visitor's saved panel height. K5 changes the visible label only.
