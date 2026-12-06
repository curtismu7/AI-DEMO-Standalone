# Todo for Kimi: the agent chat drives the demo (2026-12-05)

> **Superseded 2026-12-06 by the Agent + Evidence standard (criteria 20-26).** Do not start a chat-only `chat/agent-driver` PR from this page. Every lab not yet done goes through the Agent + Evidence sweep: one PR per app, branch `feat/agent-evidence`, with the chat, the shared Evidence column and the PingAir brand together. The order, claims and gates are in `~/Development/AGENT-UI-SWEEP-TRACKER.md` (section 2 rows 4b, 6 and 7 must be open before any fleet lab starts); the recipe is `docs/HANDOFF-2026-12-06-agent-evidence-sweep.md` (PR #1006). This page stays as the record of the chat batches already merged and of the owner's decisions 1-7, which that sweep still uses.

Written for: Kimi Pro (the building agent), working alone, one lab at a time, without asking the author questions. **Owner:** curtismu7. The coordinating session wrote this page and builds none of it.

**What the owner asked (2026-12-05):** the agent chat drives the demo and is the page the lab opens on, wherever that makes sense. "Makes sense" means: the lab's story is an AI agent acting for a person. Testers, inspectors, workbenches, admin tools, hubs and docs keep their own UI (group E in `docs/CHAT-DRIVER-SWEEP.md` §8). Do not add a chat to them.

**How to do one lab:** `docs/CHAT-DRIVER-SWEEP.md` §4 (the steps), §5 (done means) and the persona and prompts for that lab in §6. The worked example is hitl-mfa-lab-LAB (`web/src/AgentRunTab.jsx`: `promptOf`, `caseFor`, `starter`, `chips`, `picker`, `composer: { kind: "chat" }`). The approved look is `docs/final-ui-standard/after-hitl-full-app.html`. This page is only the order, the state of each lab today, and what to skip.

**Tier 2.** Colleagues and customers use these labs: failing tests first, the repo's local gate pasted in the PR, an independent review of the diff, a draft PR, and **never merge** (the owner merges).

## 0. Rules (repeat them to any subagent you start)

1. **Own worktree per lab**, branch from that lab's `origin/main`, never the shared checkout. Check `git branch -a`, `git worktree list` and the lab's open PRs first: if someone else's chat or conversion branch is there, skip the lab and report it.
2. **GitHub account `curtismu7` only** (`gh auth status | grep Active`; `gh auth switch --user curtismu7` if not). **No AI attribution** anywhere: no "Generated with ..." line, no `Co-Authored-By`. Stage files by name, never `git add -A`. Never force-push.
3. **Never edit a vendored copy** (`web/src/agent-run/`, `evidence/`, `top-menu/`, `mode-modal/`, `standalone-ui.css` ...). A lab with no shared `agent-run` gets its chat inside its final-UI conversion PR (`docs/NEW-UI-1-ONE-APP.md`), vendored from AI-DEMO-Standalone `main`; a lab with its own UI (no React kit) meets the same checks in its own UI and is not ported.
4. **Mock first.** Real shows only real calls (criterion 17); in Real an LLM may pick the use case or argument, never the verdict.
5. **Privilege names** (doors, keys, policies) follow `AI-DEMO2/privilege/NAMING-CONVENTION.md`. Never rename one in this sweep.
6. **Tests and builds run on the MacBook Air** (`air-test <repo> -- <cmd>`; `git add` new files first). Fall back to local only when `air-test` exits 3, and say so.
7. **Browser check through the lab proxy**: `https://local.ping-devops.com:8443/<lab>/`, never a loopback URL. Screenshots go in the PR, never in the repo.
8. **New credentials**: none are expected. If you create one, name it in your report so the owner saves it in Bitwarden; never print the value.
9. **Status file**: after each lab's PR, update that lab's row in `~/Development/UI-STANDARD-STATUS.md` (loose file, edit directly, never delete another agent's row) and tick the lab in `docs/CHAT-DRIVER-SWEEP.md` §6 with the PR link.
10. **You cannot ask questions.** If a lab needs an owner decision, write `BLOCKED: owner — <question>` in your report and go to the next lab.

## 1. Do now (no blocker found on 2026-12-05)

Order: the smallest change first. None of these has `docs/FINAL-UI-CONVERSION.md` or the shared `agent-run` unless stated, so rule 3 applies.

| Done | Lab | Wave | State on 2026-12-05 | Note |
|---|---|---|---|---|
| [ ] | gateway-suite-LAB | 2 | no open PR | End to End tab: presets must send, add a greeting, make it the landing tab |
| [ ] | mcp-demo-client-privilege-LAB | 2 | no open PR | vanilla JS, its own UI (rule 3) |
| [ ] | ai-demo-standalone-LAB | 2 | no open PR | Dashboard composer becomes the landing view; Use Cases + Run page stays secondary |
| [x] | poppy-demo-LAB | 2 | no open PR | **video-pinned: Mock only, never re-record.** Branch from current `origin/main` (rolled back in #72) — 2026-12-05: PR #78 (draft, tests only; conversion #76 already made the chat primary; review PASS, CI green; **still OPEN — merge with the batch**) |
| [x] | agent-preferences-lab | 3 | converted, no kit | chat on a `chat/agent-driver` branch (converted lab) — DONE 2026-12-05: [PR #39](https://github.com/curtismu7/agent-preferences-lab-LAB/pull/39) draft, kit vendored, gate + review + browser done (see sweep §6) |
| [x] | a2a-lab-LAB | 3 | converted (parked), no kit | as above; leave the parked conversion items alone — DONE 2026-12-05: [PR #48](https://github.com/curtismu7/a2a-lab-LAB/pull/48) draft, kit vendored, parked items untouched (see sweep §6) |
| [x] | meridian-a2a-hop-LAB | 3 | re-vendor #37 merged | multi-agent chain; effort L — DONE 2026-12-05: [PR #43](https://github.com/curtismu7/meridian-a2a-hop-LAB/pull/43) draft, kit vendored, interpreter calls flow.runStep (the buttons' own code); review P1 (mock-under-real-label) fixed, **re-review PASS** (see sweep §6) |
| [x] | personal-agent-demo-LAB | 3 | re-vendor #34 merged | — DONE 2026-12-05: [PR #39](https://github.com/curtismu7/personal-agent-demo-LAB/pull/39) draft, kit vendored, plan-shaped (page acts on walkthrough/hop/held with its own mechanisms); review **PASS-with-nits**, P2s fixed (see sweep §6) |
| [x] | jit-lab-LAB | 3 | no open PR | — VERIFIED 2026-12-06: PR #36 already MERGED into main `723ac55` (2026-12-05) with the chat as the landing view; §5 checks pass through the lab proxy; no new PR needed (see sweep §6) |
| [x] | privilege-google-secrets-LAB | 3 | no open PR | — DONE 2026-12-06: [PR #16](https://github.com/curtismu7/privilege-google-secrets-LAB/pull/16) draft, kit vendored, chat drives the same hubs.js gateway calls the cards run; review PASS-with-nits→re-review caught P1→fixed→**PASS** (see sweep §6) |
| [x] | progressive-trust-ladder-LAB | 3 | no open PR | the engine picks the rung from amount and risk; the chat sends the amount — DONE 2026-12-06: [PR #31](https://github.com/curtismu7/progressive-trust-ladder-LAB/pull/31) draft, kit vendored, engine picks the rung, self-approval refused; review **PASS-with-nits**, nits fixed (see sweep §6). FLAG: main's CI is red on a pre-existing SHELF_URL repo pin (broken by #25), untouched here |
| [x] | privilege-demo-LAB | 3 | no open PR | multi-page app; Console stays a secondary page; effort L — DONE 2026-12-06: [PR #51](https://github.com/curtismu7/privilege-demo-LAB/pull/51) draft, kit vendored, new /agent page first in nav, runToolCall shared with the console; review **PASS-with-nits** → focused re-review FAIL (2 P1s) → fixed → second re-review **PASS** (see sweep §6) |
| [x] | mcp-gateway-lab-LAB | 4 | no open PR | new persona: weather assistant — DONE 2026-12-06: [PR #39](https://github.com/curtismu7/mcp-gateway-lab-LAB/pull/39) draft, kit vendored, weather assistant drives the same evaluateWeatherScope/normalizePolicy the cards and editor run; review **PASS-with-nits** (see sweep §6) |
| [ ] | obo-lab-LAB | 4 | no open PR | new persona: delegated assistant |
| [ ] | chatgpt-mcp-flow-LAB | 4 | no open PR | the Interlocks view stays a tester tab |
| [ ] | privilege-semantic-cache-LAB | 4 | converted, no kit | `chat/agent-driver` branch; Real uses the owner's LLM key: Mock only for your checks |
| [ ] | pf-privilege-obo-LAB | 4 | no open PR | **video-pinned: Mock only** |
| [ ] | ciba-approval-sequence-LAB | 4 | converted | `chat/agent-driver` branch; the 71-message teaching sequence stays as a tab |
| [ ] | privilege-model-fallback-LAB | 4 | converted | the provider-fault control stays beside the chat |
| [ ] | data-protection-LAB | 4 | no open PR | |
| [ ] | jev-lab-LAB | 4 | no open PR | the two-decider bake-off stays as a tab |
| [ ] | no-tool-no-promise-LAB | 3 | no open PR | one chat; each reply shows the governed and ungoverned columns side by side (decision 4) |
| [ ] | hostile-a2a-LAB | 3 | no open PR | as no-tool-no-promise (decision 4) |
| [ ] | hostile-mcp-LAB | 3 | #36 open, CI only | as no-tool-no-promise (decision 4); #36 touches CI, not the UI: go ahead, but do not edit the files it changes |
| [ ] | worker-demo-LAB | 3 | no open PR | chat for the three persona scenarios; the unattended sweep stays an "Armed" switch beside the chat (decision 5); effort L |

## 2. Wait: someone else's PR is open on the lab

Start only after that PR has merged (check again with `gh pr view`). Build on the merged `main`, never on the open branch.

| Lab | Waits for |
|---|---|
| agent-kill-switch-LAB | #34 draft, final-UI conversion |
| delegation-lab-LAB | #39 draft, final-UI conversion |
| ciba-hitl-lab | #43 draft, final-UI conversion |
| agentcore-pingone-demo-LAB | #6 open, JsonView re-vendor |
| agent-mcp-door-demo-LAB | its Tier 2 conversion (started 2026-12-05) and #8 |
| ai-guard-demo-LAB | the nine-app final-UI conversion batch, which carries its chat (see §6 wave 1 of the sweep doc); #23 open |
| ai-guard-sidecar-LAB | #29 draft conversion, then ai-guard-demo's agent tab (decision 6: in) |
| ai-policies-LAB | #52 draft, final-UI conversion (decision 6: in; Evaluate stays a second tab) |
| agent-audit-trail-LAB | #39 draft, final-UI conversion (decision 6: in) |
| customer-agent-LAB | #56 open (verify-only lab, §7) |

## 3. Skip: owner decision or another session's work

| Lab | Why |
|---|---|
| intent-purpose-behaviour-LAB | another session's uncommitted `feat/agent-chat-prompts` worktree; never adopt it |
| privilege-model-armor-LAB | another session's uncommitted `feat/chat-agent-demo` worktree; leave it |
| every lab in sweep doc §8 and the §2 item 7 borderline tools | tools, testers and hubs: no chat (owner 2026-12-05) |

Owner decisions 4, 5 and 6 were answered on 2026-12-05 (all as proposed, all seven borderline labs in); those labs are now in sections 1 and 2.

## 4. Verify only (already a chat)

After section 1, walk each one against `docs/CHAT-DRIVER-SWEEP.md` §5 in the browser and report pass or the gap; open a PR only for a real gap: hitl-mfa-lab-LAB, coding-agents-LAB (only 7 prompts run in Real: check the others say so), aeroguard-agent-governance-LAB, airguard-LAB, agent-session-guard-LAB (local only, no remote), observability-run-LAB, cedar-in-privilege-LAB, privilege-gateway-client-LAB, privilege-a2a-anthropic-demo-LAB (also check Mock is model-free: unmatched text must get a question), muse-LAB.

## 5. Report after each batch

One line per lab: `<lab> — PR <link> (draft) | BLOCKED: <why> | skipped: <why>`, the local gate result, the reviewer's verdict, and which rows you updated in `~/Development/UI-STANDARD-STATUS.md`. Batch size: 3 labs on the first run, then 5.
