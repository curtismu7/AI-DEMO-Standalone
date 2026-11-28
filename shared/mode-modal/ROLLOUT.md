# Rolling the Real-or-mock modal out to the labs (runbook and status)

Spec: `docs/specs/2026-11-28-real-or-mock-modal.md` (read it first; its acceptance criteria are the definition of done). Component: this folder (`README.md`). Reference lab and worked example: `cedar-in-privilege-LAB`, branch `feat/real-or-mock-modal` (commit `fd0da35` on `curtismu7/cedar-in-privilege-LAB`).

## Paste this to the agent that does a batch

```
You are adding the Real-or-mock modal to the labs named below, in ~/Development/AI-DEMO-Standalone/standalone/ (AI-DEMO-Standalone apps only).
Read, in this order, before any code:
  1. docs/specs/2026-11-28-real-or-mock-modal.md   (the spec: acceptance criteria 1-8 and the unhappy paths) in /Users/cmuir/Development/AI-DEMO-Standalone-wt/mode-modal-shared
  2. shared/mode-modal/README.md and ROLLOUT.md (this file) in the same worktree
  3. the reference lab's diff: git -C /Users/cmuir/Development/AI-DEMO-Standalone/standalone/cedar-in-privilege-LAB show fd0da35 (fetch first)
  4. ~/Development/STANDALONE-RULES.md rule 2 (amended) and the global ~/.claude/CLAUDE.md
Check the available skills and use the applicable ones (story-mode for the Story step, webapp-testing for the browser check, verification-before-completion before you claim done).
Per lab, in short:
  - Work in a NEW worktree on its own branch off the lab repo's origin/main: git -C <lab dir> fetch origin && git -C <lab dir> worktree add /Users/cmuir/Development/AI-DEMO-Standalone-wt/<lab>-modal -b feat/real-or-mock-modal origin/main. The lab dirs under standalone/ are submodule checkouts that can be stale: never edit them, always work from origin/main in the worktree.
  - Find the banner (rg -n "sim-banner|className=.banner|Banner" web/src web/index.html). Note every state it has (mock, real, hosted, local, unknown, presenter) and every test and Story step that mentions it.
  - Vendor shared/mode-modal/ModeModal.jsx, mode-modal.css and mode-modal.sha256 byte for byte into web/src/mode-modal/ (cp, then shasum -c to prove the match). Add the pin to the lab's vendored-component checks.
  - Render <ModeModal mode=... lines=... suppress={storyOn} /> once; write the lab's own one-or-two-sentence lines from what the old banner said (keep any measured/hosted/partly-real fact, drop the rest). Delete the old banner and its CSS. Re-point the honesty tests; add a test for the modal in each mode and for the banner being gone.
  - Story labs: remove the banner step from captions.md, storyScript.js, take.py WALK and the order/parity tests; keep the rest of Story intact. Do not touch released videos.
  - Run the lab's tests (air-test if reachable, else locally and say so; load can be very high, so use a longer vitest timeout rather than loosening a test), the build, and a Playwright run at 1920x1080 and 1800x1169; READ the screenshots. Say plainly what you could not run.
  - Commit early (a sweeper has deleted unpushed worktrees twice): commit, then git push -u origin feat/real-or-mock-modal, then gh pr create (account curtismu7, check gh auth status first; switch with gh auth switch --user curtismu7 if needed). PR body: what changed, where the old banner facts went, test counts, screenshots described, anything skipped. Do NOT merge.
  - Fill in your lab's row in the status table of ROLLOUT.md by REPORTING it in your final message (do not edit ROLLOUT.md yourself).
Rules that bite: one worktree and one PR per lab; never git add -A (stage explicit files); no AI attribution anywhere (no "Generated with", no Co-Authored-By, in commits or PRs); curtismu7 only; no force-push, no git stash, no pkill -f (other sessions share the machine); set STANDALONE_ENV=/nonexistent/none for mock runs so no shared .env is read; sed -i is unreliable on macOS, use python; the lab's .env never leaves this Mac; no new dependency; Tier 2: spec criteria are the checks, /code-review the diff before you finish if time allows and say if you did not.
A lab that needs a design decision (for example no Mock/Real notion at all, or a banner that carries something the spec does not cover): stop, do not guess, and report it.
```

## Status

| Lab | Wave | State | PR |
|---|---|---|---|
| cedar-in-privilege-LAB | 0 pilot | built, PR not opened (branch `feat/real-or-mock-modal`, tests 131 web / 196 server, browser-checked) | |
| cedar-act-sub-LAB | 0 pilot | - | |
| agent-audit-trail-LAB | 0 pilot | - | |
| ai-guard-demo-LAB | 0 pilot | - | |
| a2a-lab-LAB | 1 | - | |
| agent-gateway-inspector-LAB | 1 | - | |
| agent-governance-LAB | 1 | - | |
| agent-identity-academy-LAB | 1 | - | |
| agent-kill-switch-LAB | 1 | - | |
| agent-mcp-door-demo-LAB | 2 | - | |
| agent-preferences-lab | 2 | - | |
| agent-privilege-guide-lab-LAB | 2 | - | |
| agent-registry-demo-LAB | 2 | - | |
| agentcore-pingone-demo-LAB | 2 | - | |
| ai-demo-standalone-LAB | 3 | - | |
| ai-guard-sidecar-LAB | 3 | - | |
| ai-policies-LAB | 3 | - | |
| ap-agentic-apps-lab | 3 | - | |
| ap-fed-identity-lab | 3 | - | |
| ap-platform-agents-lab | 4 | - | |
| ap-registry-lab | 4 | - | |
| ap-self-hosted-lab | 4 | - | |
| appfire-agent-governance-LAB | 4 | - | |
| attack-gallery-LAB | 4 | - | |
| chatgpt-mcp-flow-LAB | 5 | - | |
| ciba-approval-sequence-LAB | 5 | - | |
| ciba-hitl-lab | 5 | - | |
| cimd-LAB | 5 | - | |
| coding-agents-LAB | 5 | - | |
| customer-agent-LAB | 6 | - | |
| data-protection-LAB | 6 | - | |
| delegation-lab-LAB | 6 | - | |
| demo-map-LAB | 6 | - | |
| diagram-prove-lab | 6 | - | |
| env-map-LAB | 7 | - | |
| federated-identity-LAB | 7 | - | |
| field-notes-LAB | 7 | - | |
| gateway-claims-LAB | 7 | - | |
| gateway-suite-LAB | 7 | - | |
| hitl-mfa-lab-LAB | 8 | - | |
| hostile-a2a-LAB | 8 | - | |
| hostile-mcp-LAB | 8 | - | |
| idjag-runner-LAB | 8 | - | |
| intent-console-lab-LAB | 8 | - | |
| intent-par-inspector-LAB | 9 | - | |
| intent-purpose-behaviour-LAB | 9 | - | |
| jev-lab-LAB | 9 | - | |
| jit-lab-LAB | 9 | - | |
| learning-hub-LAB | 9 | - | |
| mcp-auth-conformance-LAB | 10 | - | |
| mcp-demo-client-privilege-LAB | 10 | - | |
| mcp-discovery-LAB | 10 | - | |
| mcp-elicitation-LAB | 10 | - | |
| mcp-gateway-lab-LAB | 10 | - | |
| mcp-scanner-lab-LAB | 11 | - | |
| mcp-skills-LAB | 11 | - | |
| mcp-surface-LAB | 11 | - | |
| meridian-air-LAB | 11 | - | |
| mfa-admin-mcp-lab | 11 | - | |
| mock-authorize-LAB | 12 | - | |
| muse-LAB | 12 | - | |
| obo-lab-LAB | 12 | - | |
| observability-LAB | 12 | - | |
| p1-third-party-exchange-LAB | 12 | - | |
| p1az-inspector-LAB | 13 | - | |
| personal-agent-demo-LAB | 13 | - | |
| pf-agent-client-sync-lab | 13 | - | |
| pf-array-claims-LAB | 13 | - | |
| pf-privilege-obo-LAB | 13 | - | |
| ping-gateway-route-LAB | 14 | - | |
| ping-services-stub-LAB | 14 | - | |
| pingcli-LAB | 14 | - | |
| pingfederate-LAB | 14 | - | |
| pingone-LAB | 14 | - | |
| pingone-events-LAB | 15 | - | |
| pingone-signin-LAB | 15 | - | |
| poppy-agent-tester-LAB | 15 | - | |
| poppy-demo-LAB | 15 | - | |
| poppy-verification-LAB | 15 | - | |
| privilege-api-explorer-LAB | 16 | - | |
| privilege-bedrock-assume-role-LAB | 16 | - | |
| privilege-bulk-users-LAB | 16 | - | |
| privilege-demo-LAB | 16 | - | |
| privilege-gateway-client-LAB | 16 | - | |
| privilege-google-secrets-LAB | 17 | - | |
| privilege-k8-kits-LAB | 17 | - | |
| privilege-logging-LAB | 17 | - | |
| privilege-map-LAB | 17 | - | |
| privilege-model-armor-LAB | 17 | - | |
| privilege-model-fallback-LAB | 18 | - | |
| privilege-owasp-lab-LAB | 18 | - | |
| privilege-rate-limit-LAB | 18 | - | |
| privilege-semantic-cache-LAB | 18 | - | |
| privilege-shelf-LAB | 18 | - | |
| progressive-trust-ladder-LAB | 19 | - | |
| saas-access-LAB | 19 | - | |
| salesforce-privilege-LAB | 19 | - | |
| secrets-vault-LAB | 19 | - | |
| session-LAB | 19 | - | |
| spiffe-issuer-LAB | 20 | - | |
| stolen-token-LAB | 20 | - | |
| token-workbench-LAB | 20 | - | |
| trusted-issuers-LAB | 20 | - | |
| wimse-lab-LAB | 20 | - | |
| worker-demo-LAB | 21 | - | |
| workload-cert-lab-LAB | 21 | - | |
| workload-identity-LAB | 21 | - | |

## Needs a decision
(none yet)
