# Handoff: agent-audit-trail-LAB, "one shared role" before/after

Written for: the building agent (Kimi Pro, GLM or any other). You work alone and cannot ask questions. **Owner:** curtismu7.
Part of the 2026-12-04 AWS comparison (see `docs/specs/2026-12-04-agent-session-guard-lab.md` for the context). This item answers **AWS IAM agent and workload identity**: "before, several agents shared one role and looked identical in policies and logs; now each agent has its own identity". The lab already shows the "now" side (each agent has its own id). This change adds the "before" side.

## The prompt the owner pastes

```
Add the "one shared role" before/after to agent-audit-trail-LAB. In curtismu7/AI-DEMO-Standalone, on main, read docs/HANDOFF-2026-12-04-audit-trail-shared-role.md and follow it. Only this lab.
Work in a worktree of curtismu7/agent-audit-trail-LAB on branch feat/shared-role-before-after. Open a draft PR and report: PR link, test counts, what works, BLOCKED questions, and the command and URL to see it.
The MacBook Air is not available: do not use air-test. Run npm ci, tests and builds locally, one heavy command at a time, and say in the report that they ran locally.
You cannot ask questions: write BLOCKED with the question and continue with the next step that does not depend on it.
GitHub account curtismu7 only, no AI attribution, explicit staging, never force-push, never edit a vendored copy, Mock only, never merge. Tests first.
```

## 1. Goal and acceptance criteria (each a check; paste the evidence in the PR)

**Goal.** One control, **Agent identity: Own identity per agent | One shared role**, re-seeds the store. With **One shared role**, every agent in every event carries the same principal. Who-did-what answers then collapse, and the page says so plainly. **Own identity per agent** stays the default, and today's behaviour is unchanged.

1. **Default unchanged.** With the default, every existing test passes unedited. The six scenarios, the 6/5/9/8/1/7 timeline lengths in `server/test/join.test.js:221-231`, the six tabs and the three tools are all untouched.
2. **The setting is a reset parameter, like the Cast.** `POST /api/reset {vertical, identity}` with `identity` either `"own"` (the default) or `"shared"`; any other value gets a 400 `{error, message}`. `runtime.js` `reset` passes it to the seeding. Running a scenario uses the current setting.
3. **One transform, one place.** A new `server/src/sharedRole.js` takes a seeded raw event and replaces every agent id with one principal, `shared-agent-role` (display name "Shared agent role", put in all four packs in `cast.js`):
   - gateway `agent_id`
   - policy `request.actor.id`
   - hitl `request.agent`
   - killswitch `target.id`
   - the token's `client_id` / `client_name` and every `act.sub` in the nested `act` chain
   - idp `actors.client` when it names an agent

   Users, approvers, operators, trace ids and session ids are kept as they are. The transform runs on the **raw** source records before `normalize()`, so the six sources keep their different shapes.
4. **The collapse shows.** With `"shared"`:
   - `audit_summary` `byActor` has exactly one agent key (plus `(none)`).
   - `search_audit_activities {actor:"agent-passenger-chat"}` returns 0.
   - The `two-hop-delegation` chain is `["shared-agent-role","shared-agent-role"]`.

   Each of these is a test.
5. **The page says what was lost.** With `"shared"`, the Story tab's who panel adds a fact marked `negative: true`: "Which agent? Not answerable: N agents share the identity shared-agent-role in these events", where N is the number of distinct agents the default seed has in the same window. `join.js` `describe` builds it from the cast, not from the transformed events. A compare card on the Story tab shows "Distinct agents in the audit window: own identity N, one shared role 1", with both numbers computed (test).
6. **Honesty.** The control's help text says: "Before/after illustration. AWS describes this as the problem its IAM agent and workload identity (preview, 2026-12) solves; Ping gives each agent its own identity (Agent Registry keys, Federated Identity). Events are synthetic." The help names its source: AWS What's New, 2026-12, "AWS IAM announces support for agent and workload identity (preview)". Test on the string.
7. **UI.** The control is a two-option segmented control (`aria-pressed`, a neutral fill for the selection, never red) in the scenario picker card, beside **Cast**. Exactly one primary button per view still holds (`web/src/test/app.test.jsx:130-139`). Changing the control re-seeds and reruns the current scenario, as Cast does. It works at 375px and in dark mode.
8. **Docs and generated files.** README "What is simulated" gets one paragraph. `docs/architecture.md` gets a line on `sharedRole.js`. The talk track gets one step: change the talk-track source `content/talk-track.json`, then run `npm run talk-track`; `scripts/talk-track.test.mjs` pins `steps.length === 10`, so update that pin to 11 in the same commit and say so in the PR. Then `npm run content-pack`. Fix the stale "Mock | Live toggle" line in `CLAUDE.md:3` to "Mock | Real" (it stays at 60 lines or fewer).
9. Run `npm test` in the worktree (locally, no Air): green, with the counts pasted; the PR's CI is the full proof. `scripts/e2e.mjs` passes. A browser check at 1600px and 375px, light and dark: run `two-hop-delegation` under both settings and take screenshots (in `$TMPDIR`, never the repo).

## 2. Unhappy paths (each a test)
- `identity` missing: treated as `"own"`. Unknown value, `null` or a 10 KB string: 400 JSON, and the store is unchanged.
- `orphaned-event` under `"shared"`: still an orphan. Its `possiblyRelated` list (same actor within 2 minutes) may grow, and the note says "related by a shared identity, not joined".
- Tamper demo under `"shared"`: the chain verify still detects the edit (the transform runs before ingest, not after).
- Switching the setting twice is idempotent: the second `"own"` gives the same event set as a fresh reset.

## 3. Rules
- Rulebook first: `/Users/cmuir/Development/STANDALONE-RULES.md`. The lab's own `CLAUDE.md`: never add a write tool, and the demo controls (run, reset, tamper) are not tools.
- **Do not edit vendored files:** `standalone-ui.css`, `mode-modal/`, `top-menu/`, `return-link/`, `floating-dialog/`, `help-dialog/`, `JsonPane`, `VerifyMark`, `privilege-check.css`, and the unpinned shared headers (`TalkTrackDialog.jsx`, `PrivilegeCheck.jsx`, `health.js`, `gatewayReal.js`, `shelfLink.js`).
- This lab is **not** converted to the final UI standard. Do not convert it here; follow its current patterns. Do not change its row in `~/Development/UI-STANDARD-STATUS.md` unless a status changes.
- **No Air (owner, 2026-12-04): the MacBook Air is not available.** Do not use `air-test`. Run `npm ci`, tests and builds locally, one heavy command at a time (this Mac is short of memory; check `uptime` first and wait if the load is above 60). Say in the report that they ran locally.
- Worktree only, explicit staging, no AI attribution, GitHub account `curtismu7`.

## 4. Out of scope
Real mode (the served app is Mock only and stays so), any new scenario or tab, any AWS call, and naming a real AWS account or role ARN.
