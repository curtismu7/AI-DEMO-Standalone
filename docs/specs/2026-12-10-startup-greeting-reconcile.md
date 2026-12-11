# Canonical startup greeting reconciliation spec

**Status:** canonical focused green, behavioral red reproduced; full/review/CI gates pending  **Owner:** curtismu7

## Goal
Carry the required standard empty-chat and Reset greeting onto current canonical main `6b7291dc`, including the merged stacked-phone Conversation/approval-dock repair. This is the canonical prerequisite for the affected mcp-elicitation-LAB reconciliation.

## Failing reproduction
The mcp-elicitation-LAB deployment of #49 `873c7c5b` at 375×812 has the Console teaching heading but zero exact matches for **“Welcome to Ping Air Agent, how can I help?”**. Its object starter is hidden by the canonical Console CSS. The source startup-greeting worktree predates #1312 and contains unrelated broader changes.

## Acceptance criteria
1. An omitted or object `starter`, including a title-less one, displays the exact greeting when turns are empty and after Reset; it is not a transcript turn. The lab explanation stays in Agent + Evidence.
2. Console displays the greeting on desktop and phone without hiding the composer/Send. A run replaces the greeting; Reset restores it. The complete five-file focused canonical regression suite and full mock suite/build pass, with manifest copies byte-identical and all files pinned.
3. The exact #1312 stacked Conversation mutation observer and 96px/76px allocation are unchanged. The scoped ConsumerStarter greeting tests preserve its three prompt actions and explicit fixture opt-out; unrelated consumer phone placement remains unchanged.
4. Independent exact-diff approval, canonical exact-head and merged-main CI, then byte-pinned mcp-elicitation-LAB re-vendor and its review/two CI stages are mandatory. Final deployment requires both positive and negative desktop/phone light/dark matrices.

## Unhappy paths
- A custom React starter retains its own actions and greeting; `greeting: false` preserves a fixed test title.
- An empty workspace or Reset issues no extra API request and creates no fabricated result.
- The greeting's compact CSS may not regress the 200–320px stacked Chat, 76px transcript allowance, natural dock scrolling, 120–720px diagrams or approval controls.

## Out of scope
No unrelated startup-greeting mock/reference rewrite, consumer CSS placement change, empty-diagram reduction, fleet rollout, chat-agent package change, run/API change, tenant/gateway/credential action, other lab/container or submodule change.

## Protected / must not break
Canonical `6b7291dc` Console/Story, auto-Story and existing evidence/lifecycle behavior; the full #1312 approved patch; current AgentRunLayout README and all runtime files except the starter, consumer starter and scoped Console empty-starter CSS.

## Verification plan
Prove the Console behavioral regression fails on the #49 kit with only the test and greeting fixture added, then passes with implementation. Run the focused five-file regression suite, full shared tests, mock tests/build, native manifest/pin checks, a precise synchronized-patch review, then only the required local final lab deployment and inspected production matrices.
