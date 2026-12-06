# Todo for Kimi: the agent chat drives the demo (2026-12-05)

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
| [ ] | poppy-demo-LAB | 2 | no open PR | **video-pinned: Mock only, never re-record.** Branch from current `origin/main` (rolled back in #72) |
| [ ] | agent-preferences-lab | 3 | converted, no kit | chat on a `chat/agent-driver` branch (converted lab) |
| [ ] | a2a-lab-LAB | 3 | converted (parked), no kit | as above; leave the parked conversion items alone |
| [ ] | meridian-a2a-hop-LAB | 3 | re-vendor #37 merged | multi-agent chain; effort L |
| [ ] | personal-agent-demo-LAB | 3 | re-vendor #34 merged | |
| [ ] | jit-lab-LAB | 3 | no open PR | |
| [ ] | privilege-google-secrets-LAB | 3 | no open PR | |
| [ ] | progressive-trust-ladder-LAB | 3 | no open PR | the engine picks the rung from amount and risk; the chat sends the amount |
| [ ] | privilege-demo-LAB | 3 | no open PR | multi-page app; Console stays a secondary page; effort L |
| [ ] | mcp-gateway-lab-LAB | 4 | no open PR | new persona: weather assistant |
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
