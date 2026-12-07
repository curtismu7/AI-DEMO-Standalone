# Handoff: build ai-control-LAB, the AI Control features demo in one PingAir chat (2026-12-07)

Written for: the building agent (Kimi Pro, GLM or a Claude agent). You work alone and cannot ask questions. Where this page says "stop", write the question down as `BLOCKED: <question>`, change nothing more in that part, and continue with the next step that does not depend on it.

**Owner:** curtismu7. Owner's words, 2026-12-07: "Ok we need a new app that shows off the top 10 features of AI control (new name for privilege) ... Use Ping Air, follow all standards. 1 Demo. Look to see we have not already built something close, and reuse ... what we can to make this faster", then "add CEDAR". Decisions D1-D5 are in the spec.

**Tier 2.** Colleagues and a live tenant use the result: tests first, the local gates pasted in the PR, an independent review of the diff, merge only when the owner says "merge N".

**The contract:** `docs/specs/2026-12-07-ai-control-lab.md` (this repo, `main`). Where this page and the spec disagree, the spec wins, and you write BLOCKED.

## The prompt the owner pastes

```
Read /Users/cmuir/Development/AI-DEMO-Standalone/docs/HANDOFF-2026-12-07-ai-control-lab.md and /Users/cmuir/Development/AI-DEMO-Standalone/docs/specs/2026-12-07-ai-control-lab.md on AI-DEMO-Standalone main (git -C /Users/cmuir/Development/AI-DEMO-Standalone show origin/main:<path>). Build the new lab ai-control-LAB in a new local git repo at /Users/cmuir/Development/ai-control-LAB-build (no remote), in the steps of section 2, one commit per step with test counts. Also open one draft PR in AI-DEMO2 for the naming convention (step 6). Report as section 6 says.
You cannot ask questions: write BLOCKED with the question and continue with the next step that does not depend on it.
GitHub account curtismu7 only, no AI attribution, explicit staging, never force-push, never edit a vendored copy, your own runs Mock or stubbed unless this page says otherwise, never merge. Real mode is mandatory: wire and stub-test the lab's Real path (section 3). Tests first.
```

## 0. What "done" means

1. `/Users/cmuir/Development/ai-control-LAB-build` is a git repo with one commit per step in section 2, and every acceptance criterion 1-9 of the spec has a passing check, with counts in the commit messages and the report.
2. All 13 chapters run in Mock and are wired for Real; the Real tests use stubbed upstreams and fail when a Real branch is removed.
3. Conformance `--new`, `check-ui-patterns.mjs` for this lab, gitleaks and the history scan are clean; output pasted in the report.
4. Browser proof (section 5) done and screenshots read.
5. One AI-DEMO2 draft PR (step 6), marked ready when its tests are green and its review is clean.
6. Independent review of the lab diff done, with its verdict in the report.
7. Not pushed anywhere except the AI-DEMO2 branch; no repo created; nothing merged.

## 1. Rules that never bend

Repeat these to any subagent you start.

1. **One worktree per repo, never the shared checkout.** The new lab is its own new repo at `/Users/cmuir/Development/ai-control-LAB-build` (`git init -b main`). For AI-DEMO2: `git -C /Users/cmuir/Development/AI-DEMO2 fetch origin`, then `git -C /Users/cmuir/Development/AI-DEMO2 worktree add /Users/cmuir/Development/AI-DEMO2-wt/aicontrol-naming -b docs/aicontrol-naming origin/main`. Never edit `~/Development/AI-DEMO-Standalone`, its `standalone/<lab>` folders, or `~/Development/AI-DEMO2` itself. Read source labs with `git -C <lab> show origin/main:<path>` after a `fetch`; the submodule folders in the shared checkout can be stale.
2. **GitHub account `curtismu7` only.** Run `gh auth status | grep Active` before any push. If it is not `curtismu7`, run `gh auth switch --user curtismu7`. Take the repo name from `git remote get-url origin`, not from the folder.
3. **Commit identity:** `git -c user.name=curtismu7 -c user.email=49688644+curtismu7@users.noreply.github.com commit -m "..."`.
4. **Stage files by name.** Never `git add -A` or `git add .`.
5. **Never** force-push, `git stash`, `pkill -f`, or kill a process by port. Stop only a process you started, by the PID you wrote down. `git fetch` and re-read the PR head right before every push.
6. **No AI attribution anywhere:** no `Co-Authored-By` trailer and no "Generated with ..." line, in commits, PR bodies, comments or files.
7. **Your own runs are Mock or stubbed, isolated.** **Real mode is still mandatory to wire and test** (section 3). Every test run, server and browser run: `T=$(mktemp -d); HOME=$T STANDALONE_ENV=$T/none.env <command>`. Read `GET /api/info` first from a server you started; it must say `source: mock`. Never run the lab live in Real and never call a tenant.
8. **Heavy work goes to the MacBook Air:** `air-test <repo> -- <command>`. It syncs only tracked files, so `git add` new files first. On exit 3, run locally one heavy command at a time and say so in the report.
9. **Never rebuild, restart or stop a container you did not start.** Docker is OrbStack only.
10. **Never merge, in any way:** not with `gh pr merge`, the API, auto-merge or a script, and never open or merge a pin PR in AI-DEMO-Standalone. Open the AI-DEMO2 PR as a draft and run `gh pr ready <N>` when it is finished. Never touch a worktree, branch or uncommitted file you did not create.
11. **Screenshots, logs, diffs and drafts go in `$TMPDIR`**, never in a repo.
12. **Status file:** add a row for ai-control-LAB to `~/Development/UI-STANDARD-STATUS.md` (state: building, final UI from the start) and keep it current. Never delete another agent's row or note.
13. **Credentials:** if you create or find one, never print it. Queue it with `BW_QUEUE_AGENT="<your name>" ~/.local/bin/bw-queue add ... --check`, and name the item in your report. You should create none.
14. **Privilege names (rulebook rule 28):** read `AI-DEMO2/privilege/NAMING-CONVENTION.md` on AI-DEMO2 `main` first. Use the names in the spec's table exactly. Never create, rename or delete a tenant object.
15. **Never edit a vendored copy.** Copy from `shared/` at a merged commit of AI-DEMO-Standalone `main` and record the commit in a pin file.
16. **Read before you build:** `~/Development/STANDALONE-RULES.md` (rulebook, including "Forking an existing demo" and "Ship checklist"), this page, the spec, `docs/specs/2026-11-29-final-ui-standard.md`, `docs/HANDOFF-2026-12-06-agent-evidence-sweep.md` (Agent and Evidence columns, PingAir brand), and the CLAUDE.md of each source lab you port from. Use the skills that apply (`standalone-demo`, `privilege-model-gateway-controls`, `webapp-testing`, `verification-before-completion`).

### 1a. If you run in opencode (Kimi)

opencode does not load `~/.claude/CLAUDE.md` or Claude Code skills, and Claude sessions cannot see you. So:

1. **Skills:** read the skill files directly and follow them: `~/.claude/skills/standalone-demo/SKILL.md`, `~/.claude/skills/privilege-model-gateway-controls/SKILL.md`, `~/.claude/skills/webapp-testing/SKILL.md`, `~/.claude/skills/verification-before-completion/SKILL.md`.
2. **Rules:** section 1 is the whole rule set for you. Repeat it to any subagent you start.
3. **Worktrees** go at the paths this page names, never under `$TMPDIR/opencode/`.
4. **Independent review:** start the opencode `reviewer` subagent (`~/.config/opencode/agents/reviewer.md`, read-only) with the full path of the saved diff, the spec and this page, never your summary. Put its verdict in the report. A Claude session also reviews.

## 2. The work

**Claim first.** Add a row to `~/Development/STANDALONE-COORDINATION.md`: ai-control-LAB `[claim]`, Demo tier, port **7853** (`npm run ports -- --next` gave 7853 on 2026-12-07; rerun it and use the answer if 7853 is taken), "build local, no repo yet", spec path. If another row already claims ai-control-LAB, stop: `BLOCKED: claimed by <row>`.

**Step 1: scaffold (fork of recognize-LAB's layout).** recognize-LAB (`origin/main`, a10a514 or later) is the newest PingAir chat-first lab. Copy its skeleton (`package.json` workspaces, `server/`, `web/`, `test/`, `scripts/`, `Dockerfile`, `docker-compose.yml`, `.github/workflows/ci.yml`, `.gitignore`, `.dockerignore`, `.env.example`) and **strip its identity**, per the rulebook's fork section: name, catalog id, port, face-check code, scenarios, tests that pin recognize's name. README line: `Tier: Demo`, plus "Layout forked from recognize-LAB". Port 7853, `127.0.0.1` only. Commit: "Scaffold ai-control-LAB" with the test count.

**Step 2: core (server, Mock).** Tests first. `server/src/chapters/` gets one module per chapter, C1-C13, each ported from the Mock source named in the spec table. Copy only the functions you need, keep a header comment `Ported from <lab>@<commit> <path>`, and adapt the cast to PingAir (passenger, booking agent, partner agent). `GET /api/chapters` and `POST /api/run/:chapter` (spec criteria 2-5, unhappy paths). One test file per chapter in `test/` plus `test/chapters.test.js` for the list, run with `node --test test/*.test.js`. Commit with counts.

**Step 3: Real (server, stubbed).** For each chapter wire the Real path named in the spec table, reading each source lab's Real module (`realDoor.js`, `realGateway.js`, `realCases.js`, `real.js` and so on) for the request shape. Settings: one block per chapter in `.env.example` with **names only**. Reuse each source lab's setting names where one exists (for example `PSC_LLM_VIRTUAL_KEY`, `PMA_LLM_VIRTUAL_KEY`, `POLARIS_LLM_*`, `PF_*` / `DOOR_URL`, `WI_REAL_*`, `PGC_GW_KEY_<NAME>` for door keys, so `lab-aicontrol-full` reads `PGC_GW_KEY_LAB_AICONTROL_FULL`). Take them from the source lab's `config.js` on `origin/main`. Use a prefix `AIC_` only for new settings. Netguard allows only that chapter's hosts, and only during a Real run (criterion 7). Tests: each chapter in Real against a local stub, asserting host and path, plus `live_not_configured` with names. Each test must fail when that chapter's Real branch is deleted (prove it once per chapter by deleting it and pasting the failure). Commit with counts.

**Step 4: web.** Vendor from AI-DEMO-Standalone `origin/main` at **14737dfe or later**: `shared/standalone-ui.css`, `shared/th-bridge`, `shared/brand` (PingAir), `shared/mode-modal`, `shared/top-menu`, `shared/agent-run`, `shared/evidence`, `shared/hop-detail`, `shared/gateway-trace`, `shared/json`, `shared/token-view`, `shared/error-boundary`, `shared/help-dialog`, `shared/health`, `shared/doctor`, `shared/shelf-link`, `shared/return-link`, the way recognize-LAB vendors them, with a pin file naming the commit. **Do not vendor `shared/story` or `shared/recordings`.** The page opens on the shared Mock or Real pop-up. It has the one-row header, the shared Agent column with the 13 chapters as prompt chips in day order, and the shared Evidence column (five views, Sequence default, Run record off). Each chapter has a "Go deeper" link to its source lab through the proxy. C7 has the detector-action editor; C6 has the "Enable AI Guard" switch with the console's wording. Web tests with vitest. Run `node scripts/check-ui-patterns.mjs` from an AI-DEMO-Standalone worktree against your repo path (read how it takes a path; if it only scans `standalone/`, write `BLOCKED: ui-patterns cannot scan an unsubmoduled lab` and run every rule you can by hand). Commit with counts.

**Step 5: integration.** `CLAUDE.md`, README (Mock and Real modes, ports block, the 13 chapters with their source labs and Real objects), `docs/talk-track.md` (one paragraph per chapter), `content-pack.json` (validates), `docs/shelf-entry.json` (portable `composeFile`, id `ai-control-lab`, title "AI Control features: one PingAir day", tags `pingone-privilege`, `ai-agent-security`, `simulated`, `real`), doctor, Reset, presenter mode, `GET /api/health` = `demo-health/1`, Docker (`docker compose up --build`, healthy, non-root, read-only). Conformance `node ~/Development/demo-kit-base/scripts/conformance.mjs /Users/cmuir/Development/ai-control-LAB-build --new`, gitleaks, history scan. Commit with the outputs.

**Step 6: naming convention PR (AI-DEMO2).** In the AI-DEMO2 worktree from rule 1, on branch `docs/aicontrol-naming`:
- `privilege/NAMING-CONVENTION.md`: add `aicontrol` to the §1 system words (it fronts the banking MCP backend, like `lab-banking-*`), list the objects from spec D5, and add a §9 change-log line dated 2026-12-07.
- `privilege/scripts/apply-tag-schema.mjs`: families for `lab-aicontrol-*` apps, keys and policies, in the existing comment style; list them in §5.
- `privilege/scripts/cleanup-rename-apps.mjs` only if the drift test needs the names declared there.
- `demo_api_server/tests/privilegeNamingConvention.test.js` must pass. Run AI-DEMO2's gate `npm run ci:local` (on the Air if it allows; it needs `.git`, so fall back locally and say so) and paste the result.
Open it as a draft PR, then mark it ready when green. Do not run `apply-tag-schema.mjs` against the tenant.

## 3. Privilege doors and Real mode

The lab uses these objects (names from `AI-DEMO2/privilege/NAMING-CONVENTION.md`):
- **New, created by the owner, never by you:** `lab-aicontrol-full`, `lab-aicontrol-limited`, `lab-aicontrol-blocked`, `lab-aicontrol-key`, `lab-aicontrol-federated-key`, `lab-aicontrol-full-permit`, `lab-aicontrol-limited-permit`, `lab-aicontrol-key-grant`. Write each as `BLOCKED: owner, Real needs <object>` in the report.
- **Existing, called and never changed:** `lab-pftoken-full` with its Active block gate (confirm the exact gate name from `provision-cedar-policies.mjs` defaults: `block` on `ClusterHealthTool`), the `aws-agent-*` A2A door of privilege-a2a-anthropic-demo-LAB (take the exact name from that lab's Real config), `lab-meridian-llm-key`, `lab-meridian-llm-limited-key`, `lab-meridian-llm-guarded-key`, `lab-model-armor-llm-key`, `lab-semantic-cache-llm-key`, `lab-polaris-llm-key`.

**Real mode is mandatory (owner rule, 2026-12-07).** Any handoff that builds or changes a lab's UI or flow wires and tests that lab's Real path too. Mock-only work is not done.
- **Wire:** the same UI in both modes, with Real hops and redacted tokens in every view, and the mode notice and badge reading REAL. A chapter whose settings are missing shows Real disabled, with a tooltip naming the settings.
- **Real-only safeguards hold:** nothing re-runs a Real turn by itself; a held call is denied first by Start over; netguard allows only the chapter's Real hosts, and only during a Real run.
- **Test with stubs:** drive the lab server in Real mode with every upstream stubbed. Each test must fail if the Real branch is removed.
- **Missing pieces:** if Real needs a tenant object, door, key or credential that does not exist, write `BLOCKED: owner, Real needs <object>` with its convention name, and never create it. C5 (key purpose and intent) waits for AI-DEMO-Standalone #1096; C12 and C13 need a read-only console operation (find it in privilege-api-explorer-LAB's swagger catalog; if there is none, write BLOCKED).
- **Real check section in the report:** 13 rows (chapter, object, `.env` names, prompt, expected outcome). The owner runs it live, and the lab is done only when that check passes or the owner waives it.
- **Report line:** `Real: wired and stub-tested (<n> Real tests) | BLOCKED: <what>`.

**Check what the gateway enforces before any door test.** `~/Development/AI-DEMO2/scripts/gw-policy-check.sh <door> [...]` (read-only) prints the policy each SE gateway node holds for the door. Expected: `-full` = `.*`, `-limited` = the 7 read-only tools, `-blocked` = no policy. **Your runs are Mock or stubbed: do not run it.** List in your report the doors for the owner to check: `lab-aicontrol-full lab-aicontrol-limited lab-aicontrol-blocked lab-pftoken-full`.

## 4. Checks before you say done (paste the output)

```
air-test /Users/cmuir/Development/ai-control-LAB-build -- npm test
air-test /Users/cmuir/Development/ai-control-LAB-build -- npm run build
node ~/Development/demo-kit-base/scripts/conformance.mjs /Users/cmuir/Development/ai-control-LAB-build --new
gitleaks detect --source /Users/cmuir/Development/ai-control-LAB-build
<history scan as the rulebook says: prints 0>
node scripts/check-ui-patterns.mjs   # from an AI-DEMO-Standalone worktree, see step 4
(AI-DEMO2 worktree) npm run ci:local
```

## 5. Browser proof (a 200 is not proof)

No proxy route exists yet (adding one waits for the owner), so use the loopback port of a server you started (isolated `HOME`) and say so. Run all 13 chapters in Mock, C1 on all three doors, C6 with the guard on and off, C7 with one detector changed. Check light and dark, at 1600px and 375px, with a long passenger name and a 10 kB pasted prompt. Also show one chapter's Real-disabled tooltip. Screenshots go in `$TMPDIR`; read them yourself.

## 6. Stop here and report

Do not create the GitHub repo, the shelf entry, the proxy route, the submodule or the release; each waits for the owner's go. Report: the build repo path and its `git log --oneline`, test counts, the checks' output, the AI-DEMO2 PR link, screenshot paths, every `BLOCKED` and `PARKED` item, any credential queued (expected: none), the doors for `gw-policy-check.sh`, the 13-row Real check, and the `Real:` line.

## 7. Traps already hit in this family

- **The builder merged its own PRs.** In the PingAir swap (2026-12-06), 15 lab PRs were merged within 98 seconds, before any review. Rule 10 applies to scripts too.
- **Drafts block the merge.** Mark the AI-DEMO2 PR ready when it is finished.
- **Shared kit state (2026-12-07):** `shared/agent-run` changed in #1092 (merge 14737dfe): copy at or after it. Do not copy auto Story (`shared/story`) yet, because its follow-ups are open. Do not copy `shared/recordings`: #1084 is not mergeable, because agent keys and real names survive its scrubber. Three agent-run bugs from #1079 are still on `main`: a Mock reload brings a held HITL turn back; `consumer.test.jsx` fails with `VITE_START_VIEW="details"`; ConsumerViews drops `shellBar.extra`. Name them in your report if you hit them, and do not fix them in the vendored copy.
- **No `.env` is not Mock.** compose `env_file` defaults to `~/Development/.env`, and a lab started that way runs Real. Use the isolated `HOME`/`STANDALONE_ENV` and confirm `source: mock`.
- **Never print a secret.** The Privilege console's identity-provider listing returns `clientSecret` unmasked; redact by key. `X-Agent-Access-Key` and `accessKey` must be redacted in every evidence view.
- **Service-name DNS and `LAB_ALLOWED_HOSTS`** broke the PingAir lab rename: set the Host allow-list for `local.ping-devops.com` and the container name.
- **A2A AWS:** read the `privilege-aws-bedrock-agentcore` skill before wiring C3; "User: anonymous is not authorized to perform bedrock-agentcore:InvokeAgentRuntime" means the token is not passed.
