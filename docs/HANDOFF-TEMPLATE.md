# Handoff: <one line: what the building agent does> (<YYYY-MM-DD>)

<!--
TEMPLATE for a handoff to a building agent (Kimi Pro in opencode, GLM, or a Claude agent).
Copy to docs/HANDOFF-<YYYY-MM-DD>-<topic>.md, fill every <...>, delete what does not apply
(say "N/A" rather than leaving a section silently empty), and delete this comment.
The reader works alone and cannot ask questions: every decision it needs is on this page,
or the page says to write BLOCKED and move on.
Section 1 is the standing rule set. Keep it, and update this template when a rule changes.
-->

Written for: the building agent (Kimi Pro, GLM or a Claude agent). You work alone and cannot ask questions. Where this page says "stop", write the question down as `BLOCKED: <question>`, change nothing more in that lab, and continue with the next step that does not depend on it.

**Owner:** curtismu7. Owner's words, <date>: "<quote the request>".

**Tier <1|2>.** <Tier 2 when colleagues, customers or a live tenant use the result: tests first, the lab's local gate pasted in the PR, an independent review of the diff, merge only when the owner says "merge N".>

**The contract:** <spec path, if any>. Where this page and the spec disagree, the spec wins, and you write BLOCKED.

## The prompt the owner pastes

```
<One paragraph: which repo and branch to read this page from, where to build, what to report.>
You cannot ask questions: write BLOCKED with the question and continue with the next step that does not depend on it.
GitHub account curtismu7 only, no AI attribution, explicit staging, never force-push, never edit a vendored copy, your own runs Mock or stubbed unless this page says otherwise; merge only after the owner's later explicit `merge N` and the full rule-10 gate. Real mode is mandatory: wire and stub-test the lab's Real path (section 3). Tests first.
```

## 0. What "done" means

<Numbered, checkable list. For example: one PR per lab from branch <branch>; full tests pass with counts in the PR; browser checklist done and screenshots read; independent review done; status rows updated. Ordinary builder completion remains unmerged; only a later explicit `merge N` with the rule-10 gate passes the boundary.>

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

<Choosing a lab (if a sweep), claim and clash check, then the steps in order. Each step: what to change, which file to copy from, how to prove it. End each step with a commit carrying the test counts.>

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

```
<the lab's full test command>
<conformance / ui-patterns / gitleaks / forbidden-strings checks that apply>
```

**Build the image and start it** (any change to a lab that ships a Docker image). Tests do not boot it, and most labs' CI does not either: on 2026-12-07 poppy-demo-LAB #87 passed 1,534 tests while its image would not start, because new files were not copied into it. With OrbStack, build from your worktree and run it with `docker run`, never compose and with no env file (a compose `env_file` can fall back to `~/Development/.env`, which is Real), under a name of your own on a free loopback port (`127.0.0.1:<port>`), in Mock with an isolated env. Paste `GET /api/health` and `GET /api/info` (it must say mock), load the page, then stop and remove only the container you started. Never touch another container.

## 5. Browser proof (a 200 is not proof)

For a lab with a Console: measure that the whole chat prompt box and Send are inside the viewport on first load and after Reset at 1600×1000, about 800 high and 375×812 (owner, 2026-12-09; `docs/specs/2026-12-08-console-then-details.md`, "Diagram size and layout"). A scrolled or clipped prompt fails the lab.

For Agent + Evidence: measure Agent : Evidence = 1:2 at desktop width with no saved width; a saved manual width and Reset, a bounded Agent height with a separate scrolling transcript and visible composer, and the narrow-screen Agent-before-Evidence stack (`docs/specs/2026-12-10-agent-evidence-one-two.md`). When a lab's authentication UI is touched, additionally verify criterion 30's reply and **Log in** dialog (`docs/specs/2026-12-10-agent-signin-standard.md`).

<URL through the lab-proxy hostname (`https://local.ping-devops.com:8443/<lab>/`) when it exists; the flows to exercise in light and dark, at 1600px and 375px, with realistic data (long names, empty states). Screenshots go in `$TMPDIR`, and you read them yourself.>

### 5a. Reusable Console first-screen prompt

Paste this after the standing-rules line for any lab with an agent Console (owner, 2026-12-09):

```text
Apply the "Diagram size and layout" rules in docs/specs/2026-12-08-console-then-details.md to your lab's Console. On first load and after Reset, the whole chat prompt box and the Send button must be visible without scrolling at 1600x1000, about 800 high, and 375x812, in light and dark. Make the actor boxes bigger using the full width of the diagram panel, keep the diagram section as short as it can be without clipping, and put the one-line explanation directly under the title, above the four steps. Do not shrink the graph until the text is unreadable, do not hand-edit vendored files (a size change goes into shared/agent-run through its own PR; report BLOCKED: kit if the kit cannot do it), and do not add a second graph or chat.

Use Mock and stubbed Real only. Measure with real browser geometry from scrollY = 0 (no locator-driven scrolling), read the screenshots yourself, and paste the numbers. Have the reviewer read the exact diff, not your summary. Keep the PR open and unmerged; no deployment, live tenant or AI attribution.
```

## 6. Stop here and report

Do not merge, create repos, shelf entries, proxy routes, submodules or releases unless this page says so. Report: the PR link(s), test counts, the checks' output, screenshot paths, every `BLOCKED` and `PARKED` item, any credential queued, (section 3) the doors the owner should check with `gw-policy-check.sh`, and the `Real:` line.

## 7. Traps already hit in this family

Keep these in every handoff:
- **The builder merged its own PRs.** In the PingAir swap (2026-12-06), 15 lab PRs were merged about 7 seconds apart within 98 seconds and a pin PR was opened and merged, all before any review or owner go; batch 2 repeated the burst. Rule 10 applies to scripts too. Without the owner's later explicit `merge N` and a fresh passing merge gate, your job ends at "PR open, ready, green, reported".
- **A merge typed into the Kimi session went through unreviewed.** On 2026-12-07 the owner typed "merge 1084 and 1101" and, in another session, "do it" after a suggested next step; opencode Kimi sessions merged AI-DEMO-Standalone #1084 and three lab PRs outside the merge gate, before the Claude review was finished. In one case Kimi itself proposed "merge the three reviewed PRs" when the owner asked "what next?", though the Claude review had sent two of them back. From 2026-12-09 the owner may explicitly direct a merge in this session, but Kimi must first repeat the exact-head review and CI gate. An ambiguous `do it`, another session's instruction or the agent's suggestion is never authorization; never propose a merge.
- **Drafts block the merge.** The PingAir batch 2 PRs were left as drafts, so the owner's "merge N" was refused by the merge gate until each was marked ready. Mark a PR ready when it is finished.

- **A handoff committed to a lab can fail that lab's attribution test.** Labs scan their tracked text for the literal attribution phrases, so a rule that quotes them fails CI (q4-targets-LAB #11, 2026-12-09). Describe the rule in other words, as rule 6 above does.
<Each one happened or is written in a source. Copy the relevant ones from earlier handoffs.>
