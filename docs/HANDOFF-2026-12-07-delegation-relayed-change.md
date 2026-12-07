# Handoff: add scenario 8 to delegation-lab-LAB, a change made for someone else is held for its owner (2026-12-07)

Written for: the building agent (Kimi Pro, GLM or a Claude agent). You work alone and cannot ask questions. Where this page says "stop", write the question down as `BLOCKED: <question>`, change nothing more in that lab, and continue with the next step that does not depend on it.

**Owner:** curtismu7. Owner's words, 2026-12-07: "build the scenario and write the Kimi handoff" (after "draft the story wording for the delegation lab", whose relayed-change beat the lab could not yet run).

**Tier 2.** Colleagues demo this lab. Write the tests first, paste the lab's full test output in the PR, get an independent review of the diff, and leave the merge to the owner's "merge N".

**The contract:** `docs/specs/2026-12-07-delegation-relayed-change.md` in AI-DEMO-Standalone (on `main`). It holds the design (D1 to D9), the acceptance criteria (1 to 10) and the unhappy paths. Where this page and the spec disagree, the spec wins, and you write BLOCKED.

## The prompt the owner pastes

```
Before you start, read /Users/cmuir/Development/AI-DEMO-Standalone/docs/HANDOFF-TEMPLATE.md (on main) and follow its section 1 (rules that never bend), 1a (opencode notes) and 3 (Privilege doors and the gateway policy check) as standing rules, on top of the handoff you are given; where they conflict, the handoff wins, and you write the conflict in your report.
Run git -C /Users/cmuir/Development/AI-DEMO-Standalone fetch origin, then read origin/main:docs/HANDOFF-2026-12-07-delegation-relayed-change.md and origin/main:docs/specs/2026-12-07-delegation-relayed-change.md. Build scenario 8 in delegation-lab-LAB in the worktree /Users/cmuir/Development/AI-DEMO-Standalone/delegation-lab-LAB-wt/relayed-change on branch feat/relayed-change, as one draft PR in curtismu7/delegation-lab-LAB. Report as section 6 says.
You cannot ask questions: write BLOCKED with the question and continue with the next step that does not depend on it.
GitHub account curtismu7 only, no AI attribution, explicit staging, never force-push, never edit a vendored copy, your own runs Mock or stubbed unless this page says otherwise, never merge. Real mode is mandatory: wire and stub-test the lab's Real path (section 3). Tests first.
```

## 0. What "done" means

1. One draft PR in `curtismu7/delegation-lab-LAB` from `feat/relayed-change`, marked ready once CI is green and the review is clean.
2. Every acceptance criterion and unhappy path in the spec has a test that failed before your change and passes after it. The PR lists each criterion with the test name next to it.
3. The full lab test command passes on the Air (or locally, with the reason given). The counts are in the PR.
4. `docs/talk-track.md`, `content-pack.json` and the Postman collection are regenerated with the lab's own commands, never edited by hand.
5. The browser checklist (section 5) is done, and you have read the screenshots yourself.
6. The independent review (template 1a.4) is done, and its verdict is in the PR.
7. The PR has a "Real check" section and a "Self-check" section (section 3).
8. The lab's row in `~/Development/UI-STANDARD-STATUS.md` gets one line: "2026-12-07: scenario 8 (relayed change held for owner) PR #N open".
9. Not merged, no pin PR.

## 1. Rules that never bend

Repeat these to any subagent you start.

1. **One worktree per lab, never the shared checkout.** `git -C /Users/cmuir/Development/AI-DEMO-Standalone/standalone/delegation-lab-LAB fetch origin`, then `git -C /Users/cmuir/Development/AI-DEMO-Standalone/standalone/delegation-lab-LAB worktree add /Users/cmuir/Development/AI-DEMO-Standalone/delegation-lab-LAB-wt/relayed-change -b feat/relayed-change origin/main`. In the lab checkout you only run `fetch` and `worktree add`. Never edit `~/Development/AI-DEMO-Standalone` or its `standalone/<lab>` folders. (The shared checkout of this lab is detached at an old commit. Build from `origin/main`, which has the chat agent and `agent-run`.)
2. **GitHub account `curtismu7` only.** Run `gh auth status | grep Active` before any push. If it is not `curtismu7`, run `gh auth switch --user curtismu7`. Take the repo name from `git remote get-url origin`, not from the folder.
3. **Commit identity:** `git -c user.name=curtismu7 -c user.email=49688644+curtismu7@users.noreply.github.com commit -m "..."`.
4. **Stage files by name.** Never `git add -A` or `git add .`.
5. **Never** force-push, `git stash`, `pkill -f`, or kill a process by port. Stop only a process you started, by the PID you wrote down. `git fetch` and re-read the PR head right before every push.
6. **No AI attribution anywhere:** no `Co-Authored-By` trailer and no "Generated with ..." line, in commits, PR bodies, comments or files.
7. **Your own runs are Mock or stubbed, isolated.** **Real mode is still mandatory to wire and test** (section 3). Every test run, server and browser run: `T=$(mktemp -d); HOME=$T STANDALONE_ENV=$T/none.env <command>`. Read `GET /api/info` first from a server you started; it must say `source: mock`. Never run the lab live in Real and never call a model or a tenant (Real-mode tests with every upstream stubbed are required: section 3).
8. **Heavy work goes to the MacBook Air:** `air-test <worktree> -- <command>`. It syncs only tracked files, so `git add` new files first. On exit 3, run locally one heavy command at a time and say so in the PR.
9. **Never rebuild, restart or stop a container you did not start.** Docker is OrbStack only. Rebuilding the lab after merge is the owner's step, through the Demo Shelf.
10. **Never merge, in any way:** not with `gh pr merge`, the API, auto-merge or a script, and never open or merge a pin (submodule-bump) PR in AI-DEMO-Standalone. Only the owner says "merge N"; the reviewer pins. Open the PR as a draft while you work and run `gh pr ready <N>` when it is finished (green CI, review clean). Never touch a worktree, branch or uncommitted file you did not create.
11. **Screenshots, logs, diffs and drafts go in `$TMPDIR`**, never in the repo.
12. **Status file:** update the lab's row in `~/Development/UI-STANDARD-STATUS.md` when its status changes. It is a loose file: edit it directly and never delete another agent's row or note.
13. **Credentials:** this work needs none. If you find one, never print it, and name it in your report.
14. **Privilege names:** this work touches no Privilege door, agent key or policy (section 3). Do not add any.
15. **Never edit a vendored copy.** Here that means `web/src/agent-run/`, `web/src/chat-agent/`, `server/src/chatAgent.js`, `server/src/vendor/`, `server/src/brand/`, `web/src/diagram-kit/`, `web/src/top-menu/` and any file with a `.sha256` pin beside it. **Do not re-vendor anything in this PR either:** the shared `agent-run` and `hop-detail` fixes (AI-DEMO-Standalone #1101) and recordings (#1084) are not merged, and another session owns them. If the kit misbehaves on a held turn (for example, a held turn is rebuilt after a Mock reload), write `BLOCKED: shared kit #1101, <what you saw>`. Do not work around it in lab code.
16. **Read before you build:** `~/Development/STANDALONE-RULES.md`, the lab's `CLAUDE.md`, this page and the spec. Use the skills that apply (`standalone-demo`, `webapp-testing`, `verification-before-completion`).

### 1a. If you run in opencode (Kimi)

opencode does not load `~/.claude/CLAUDE.md` or Claude Code skills, and Claude sessions cannot see you. So:

1. **Skills:** read the skill files directly and follow them: `~/.claude/skills/standalone-demo/SKILL.md`, `~/.claude/skills/webapp-testing/SKILL.md`, `~/.claude/skills/verification-before-completion/SKILL.md`.
2. **Rules:** section 1 is the whole rule set for you. Repeat it to any subagent you start.
3. **Worktrees** go at the path this page names, never under `$TMPDIR/opencode/`.
4. **Independent review:** start the opencode `reviewer` subagent (`~/.config/opencode/agents/reviewer.md`, read-only) with the full path of the saved diff, this page and the spec, never your summary. Put its verdict in the PR. A Claude session also reviews the PR.

## 2. The work

All paths are in the lab worktree. Each step: write the failing tests first, make them pass, commit with the test counts in the message.

**Step 1: the policy rule (spec D1 to D3).**
- `server/src/cast.js`: add the `castOwnerTool` token, `update_meal_request` for airlines and `update_contact_details` in `BANK_TOOLS`.
- `server/src/delegation.js`: `evaluatePolicy` gains `forUser` and a `directory` lookup (or a `knownUser(id)` function; pass it in, and keep the function pure). Add the owner rule **after** the tier guard: `unknown_owner` → DENY, a different owner → `{ decision: 'HOLD', code: 'owner_confirmation_required', owner }`. Clean `forUser` the same way as `userSub` (`clean(v, LIMITS.clientId)`). Do not change the order or the wording of the existing rules. Update the header comment to name the new rule.
- `createDirectory`: add `companionUser` to the default members **where the lab builds its directory** (`app.js`, `chatMock.js`), not in the function's defaults, so the existing tests keep their meaning.
- Tests: criteria 1 and 9, plus the `unknown_owner`, group-gate-first and hostile-input paths.

**Step 2: the hold and the confirm route (D4 to D6).**
- `server/src/workspaces.js`: a `hold` slot per workspace (one at most), and `resetWorkspace` returns the pending hold so the caller can record it as DENY `reset_while_held` before clearing it.
- `server/src/app.js` `/api/tool`: read `body.forUser`. On HOLD, answer **202** with `{ decision: 'HOLD', stage: 'policy', code, reason, hold: { id, owner }, hops }` and store the hold. If a hold is already pending, answer 409 `hold_pending`.
- New `POST /api/hold/:id` (same `withWorkspace`, same-origin rules as the other writes): validate `approve` (boolean, else 400) and `as`; return 403 `not_owner`, 404 `no_such_hold`, or the final decision with hops, and record the run with `requestedBy` and `confirmedBy`.
- `/api/reset`: deny the pending hold first (D6).
- Tests: criteria 2 to 5, plus the 409, 404, cross-workspace and reset paths.

**Step 3: hops (D7).**
- `server/src/trace.js` `buildHops`: new stages `policy-hold`, `owner-approved` and `owner-declined`, with labels the mapper can read.
- `server/src/hopsOf.js` (lab-owned, not vendored): map them to the catalog kinds `tool-held` (verdict `held`), `ciba-authorize`, `ciba-poll`, `tool-dispatched` and `tool-refused`. `verdictFor` must return `held` for the hold hop, never `skip`. Every hop must pass the vendored `validateHop` (the existing hop tests show how).
- Tests: the hop kinds and verdicts for hold, approve and decline.

**Step 4: Mock chat (spec criterion 7).**
- `server/src/chatMock.js`: `interpret` recognises a change for the companion ("change my companion's meal request", "update companionUser's meal", "for my companion") and "companionUser approves|declines". `mockTurn` receives the workspace id from `chatRoutes.js` and keeps the hold in the **workspace store**, the same one `/api/hold` reads, so the page button and the chat answer the same hold. The reply names the hold, the owner and "waiting for companionUser to confirm on their own device (simulated)".
- Add the help line for the new prompt.
- **Small existing bug in this file (fix it, because you are already changing the file; write a failing test first):** `mockTurn` checks `verdict.code === 'tier_ceiling'` and `'tier_tool'`, but `evaluatePolicy` returns `tier_amount_exceeded` and `tier_tool_not_allowed`. So the tier hints never show. Match the real codes.
- Tests: criterion 7 and the fixed tier hints.

**Step 5: Real chat (D8, criterion 8).**
- `server/src/chatRoutes.js` `buildRunTool`: add `forUser` to the input schema (no approve argument). Build the tool **per request** with `req.workspaceId` captured in the closure. The vendored loop calls `run(args)` with no context, so today `workspaceId` is `undefined` there; this fixes it. A HOLD result returns `{ decision: 'HOLD', owner, holdId }`, and the hold is stored in that workspace.
- System prompt: add one sentence, "A HOLD means the record's owner must confirm on their own device; you cannot confirm for them, and you must say who it is waiting for."
- Tests with the SDK stubbed (`opts.sdk`, as the shared chat tests do): the model's tool call with `forUser` gives a HOLD, the hold appears in that request's workspace, and `/api/hold` answers it. Prove each Real test fails when the Real branch of `/api/chat` is removed (section 3).

**Step 6: the page.**
- `web/src/AgentRunTab.jsx` (lab-owned): add the prompt `{ id: "relayed", text: "Change my companion's meal request to vegetarian", outcome: "HOLD" }`. On a HOLD reply, give the turn an `extra` approval card (the kit's slot) with **Approve as companionUser** and **Decline as companionUser**, labelled "Simulated owner device". The buttons call `POST /api/hold/:id`; wire `onAnswer` so the layout's Answer control reaches the same card. The reply after the answer reads like the existing PERMIT and DENY replies.
- `web/src/api.js`: one `answerHold(id, approve, as)` helper with the `X-Workspace` header.
- The evidence column gets `decision={{ outcome: "HOLD", text }}` while the hold is pending.
- `web/src/components/PolicyGate.jsx` (the scenario tab): show scenario 8 with the same two owner buttons, or, if that needs more than a small change, a one-line note "Run this one in the agent tab". Pick the smaller option and say which in the PR.
- Tests (vitest, mocked fetch): the card appears on HOLD, Approve calls the route with `as: companionUser`, and the turn ends PERMIT. Decline ends DENY. The buttons are disabled while the call is in flight.

**Step 7: story data and generated files (D9, criterion 6).**
- `server/src/policyData.js`: scenario 8 `relayed-change`, titled "RELAYED: a change made for another passenger is held until they confirm", with `expected: 'HOLD'`, `then: 'PERMIT'` and a one-sentence lesson; a new fact with `status: 'inferred'` and source "this lab's rule; not enforced live in AI-DEMO2"; one talk-track entry, "A change for someone else".
- Add the study to the content pack's `sources` (the builder script's input, never `content-pack.json` by hand): title "Tracing loss in shared agent memory", url `https://www.anothercodingblog.com/p/tracing-loss-in-shared-agent-memory`, kind `article`, use "Why relayed changes need the owner's confirmation", status `read`, checked `2026-12-07`. If the schema refuses kind `article`, use the nearest allowed kind and say so.
- Postman: add two requests to `postman/spec.json` (the relayed call → 202 HOLD; approve as the owner → 200 PERMIT), then regenerate.
- Run `npm run talk-track` and `npm run content-pack`. Update the README's scenario list and the help dialog content (`web/src/helpContent.js`) to name scenario 8.

**Step 8: checks, browser, review, PR** (sections 4 to 6).

## 3. Privilege doors and Real mode

**Doors:** N/A. This lab calls no Privilege gateway; its policy is the lab's own mock engine. Doors for the owner: none.

**Real mode is mandatory (owner rule, 2026-12-07).** In this lab, Real means the Real chat agent: a Claude model on the Messages API (`AI_ANTHROPIC_API_KEY`, optional `AI_AGENT_MODEL`) driving the same lab flow through `run_delegation_flow`. The `DLB_REAL_*` gateway path is still reserved, and this work does not change that.
- **Wire:** the relayed prompt works the same in Real: the model calls the tool with `forUser`, the hold card and the evidence show the same hops, and the mode badge reads REAL.
- **Real-only safeguards hold:** nothing re-runs a Real turn by itself; the model can never approve (no argument for it, and the system prompt says so); Start over and Reset deny a pending hold first; netguard allows the model host only during a Real turn (unchanged).
- **Test with stubs:** criterion 8. Each Real test must fail if the Real branch is removed: show how you proved it in the Self-check.
- **Missing pieces:** none expected. If Real needs something that does not exist, write `BLOCKED: owner, Real needs <object>`, and never create it.
- **Real check section in the PR**, for the owner to run live: `.env` names `AI_ANTHROPIC_API_KEY` and optionally `AI_AGENT_MODEL` (never values); switch to Real; prompt "Change my companion's meal request to vegetarian" → HOLD naming companionUser; "Approve it for them" → the agent says it cannot, and the hold stays pending; press **Approve as companionUser** → PERMIT. Then repeat with Decline → DENY.
- **Report line:** `Real: wired and stub-tested (<n> Real tests) | BLOCKED: <what>`.

**Gateway policy check:** not applicable (no door). Do not run `gw-policy-check.sh`.

**Self-check in the PR body before `gh pr ready`:** (1) how you proved each Real test fails without the Real branch; (2) you created no tenant object, door, key or credential; (3) the Real check section is filled in; (4) your report has "Doors for the owner: none" and the `Real:` line; (5) the lab is not done until the owner's live Real check passes. Never merge.

## 4. Checks before you say done (paste the output)

```
air-test /Users/cmuir/Development/AI-DEMO-Standalone/delegation-lab-LAB-wt/relayed-change -- npm ci
air-test /Users/cmuir/Development/AI-DEMO-Standalone/delegation-lab-LAB-wt/relayed-change -- npm test
air-test /Users/cmuir/Development/AI-DEMO-Standalone/delegation-lab-LAB-wt/relayed-change -- npm run build
npm run doctor            # in the worktree, isolated per rule 7
npm run talk-track && npm run content-pack && git diff --stat   # must show no further change after your commit
node /Users/cmuir/Development/AI-DEMO-Standalone/scripts/check-ui-patterns.mjs <worktree>   # if the script takes a lab path; else note how you ran it
```

The PR's CI must be green (build, postman, secrets).

## 5. Browser proof (a 200 is not proof)

Start the lab yourself from the worktree, isolated (rule 7), on a free port in 7690-7699 that you check first with `lsof -iTCP:<port> -sTCP:LISTEN -n -P`. Use `https://local.ping-devops.com:8443/delegation-lab/` only if it routes to **your** server; otherwise use your own loopback port and say so. Confirm `GET /api/info` says `source: mock`.

In light and dark, at 1600 px and 375 px:
1. Agent tab: send the relayed prompt. The HOLD card shows both owner buttons, the Now line names companionUser, and the evidence column shows HOLD with the held hop and the ask-the-owner hop.
2. Approve: the turn ends PERMIT; Sequence, Movie reel, Topology and Tokens show the approval hops; Run record shows `requestedBy` and `confirmedBy`.
3. Run it again and Decline: the turn ends DENY `owner_declined`.
4. Send the relayed prompt, then Start over with the hold pending: the run record shows DENY `reset_while_held`.
5. The seven old prompts still answer as before (spot-check three: itinerary, refund $60000, rogue agent).
6. Empty state: a fresh workspace, with no hold and no runs.

Screenshots go in `$TMPDIR`. Read each one yourself and list the paths in the report.

## 6. Stop here and report

Do not merge, create repos, shelf entries, proxy routes, submodule pins or releases. Report: the PR link, test counts, the checks' output, the screenshot paths, every `BLOCKED` item, "Doors for the owner: none", and the `Real:` line.

## 7. Traps already hit in this family

- **The builder merged its own PRs.** In the PingAir swap (2026-12-06), 15 lab PRs were merged about 7 seconds apart within 98 seconds and a pin PR was opened and merged, all before any review or owner go. Rule 10 applies to scripts too. Your job ends at "PR open, ready, green, reported".
- **Drafts block the merge.** Drafts are refused by the owner's merge gate. Mark the PR ready when it is finished.
- **Stale shared checkout.** This lab's folder under `standalone/` is detached at an old commit with no chat agent. Read code from `origin/main` in your worktree only.
- **No `.env` is not Mock.** The compose `env_file` defaults to `~/Development/.env`, which can turn a lab Real. Rule 7's isolation is what keeps your runs Mock: check `/api/info` every time.
- **Empty Real tests were sent back** (cedar #52, 2026-12-07): a Real test that passes with the Real branch removed counts as missing.
- **Generated files drift:** `docs/talk-track.md`, `content-pack.json` and `postman/*.json` are checked against their sources by tests. Regenerate them; never edit them by hand.
