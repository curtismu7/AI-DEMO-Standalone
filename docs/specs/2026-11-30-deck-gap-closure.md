# Deck gap closure spec (2026-11-23 release deck)

**Status:** agreed (owner said "do" on 2026-11-30)   **Owner:** curtismu7   **Tier:** 1 for the labs (prototype/lab only the owner sees until shipped); the AI-DEMO2 doc change is docs only.

Written for: builders and reviewers who have not seen the survey. The coverage survey is `docs/deck-coverage-2026-11-23.md` (same branch).

## Goal
The 2026-11-23 "Agentic Privilege" shared-demo deck has features with no demo in the standalone fleet or AI-DEMO2. Close the gaps the owner picked, as mock-first labs on the current UI standard, with every Ping claim labelled UNVERIFIED.

## Work packages (each is its own worktree and branch; one writer per repo)
| WP | What | Where | Port |
|---|---|---|---|
| 1 | Coverage matrix doc | AI-DEMO-Standalone `docs/` (this branch) | - |
| 2 | **personal-agents-LAB** (new, Demo tier): Personal Agent discovery and enforcement | new local repo `~/Development/personal-agents-LAB` | 7850 (provisional) |
| 3a | Gemini Live card + Vertex service-account credential card | extend `standalone/privilege-model-armor-LAB` | its own |
| 3b | Cross-platform agent graph tab | extend `standalone/agent-governance-LAB` | its own |
| 4 | Shared-demo architecture and Personal Agents acts in the AI-DEMO2 SE1 docs/hub | AI-DEMO2 worktree, docs first | - |
| 6 | **q4-targets-LAB** (new, Demo tier): the seven Q4 2026 targets as mock previews, each marked "Target, not shipped" | new local repo `~/Development/q4-targets-LAB` | 7851 (provisional) |

Out of scope: SIEM export (Splunk, Datadog, Sentinel; owner said skip logging), Slack approvals (needs a Slack tenant we do not have; stays simulated), anything real against a tenant, repo creation, shelf registry, proxy route, submodule pin and release (all owner-gated).

## Acceptance criteria (each a runnable check)
1. WP2/WP6: `npm test` green on Node 26 via `air-test` with real counts pasted; `npm run doctor` PASS; `GET /api/health` returns `demo-health/1`; `node ~/Development/demo-kit-base/scripts/conformance.mjs <repo> --new --tier=Demo` has 0 FAIL (list WARNs).
2. UI follows `docs/specs/2026-11-29-final-ui-standard.md` and `shared/STANDALONE-UI-PATTERNS.md` as they stand on `main` (read what is actually vendorable on main today; the poppy lab was rolled back, so check `shared/` rather than assuming): one palette from `shared/standalone-ui.css` (no own colour tokens), shell header, real-or-mock modal on load, neutral selection with red only for primary/deny, status chips with words, no font below 0.8125rem, no purple. `scripts/check-ui-patterns.*` has no FAIL.
3. Browser proof: each new page loaded in a real browser at 1600px and 375px, dark and light, with long names and an empty state; screenshots stay in the scratchpad, never in a repo. Say so if a check could not run.
4. WP2 content: all six discovery sensors, the four enforcement surfaces (Windows, macOS, browsers, Kubernetes), modes off/audit/enforce, actions warn/allow/monitor/deny, "starts in audit mode", zero-touch onboarding (Jamf or Intune one-time link, registers at startup), artifact scanning (skills, plugins, instruction files, hooks), a diagram loaded by name from diagram-studio data (rule 17), talk track, presenter mode, Reset, Story mode (`story-mode` skill).
5. WP6 content: seven cards (AgentCard JIT brokering, credentials from your own vault, Open Policy Agent, deeper cloud agent coverage, EDR and endpoint-management integration, GraphQL-aware authorization, voice and image content inspection). Each card says "Target, not shipped" in text, shows an invented mock scenario, and claims nothing as measured. Roadmap statements carry the deck's "targets, not commitments".
6. WP3a: Gemini Live card shows virtual-key auth, model control, per-turn metering and audit, and states plainly "no content inspection on this path". Vertex card shows an attached service account (no stored credential), beside the existing assume-role pattern. Existing tests still pass; new ones added for the new cards.
7. WP3b: an agent-graph tab (nodes: agents, tools, data, identities across the lab's 13 sources; edges: can-reach; risky-pattern highlight; auditor trail view) reading the lab's existing inventory data, drawn through diagram-kit.
8. WP4: AI-DEMO2 SE1 docs gain the deck's shared-demo layout (hosts, ports 8623/8680/3001/4001/4002, personas, the four hops) and a Personal Agents act marked "Endpoint Controller needed". Doc links resolve; no secrets, tenant ids or real hostnames.

## Unhappy paths (each needs a check)
- Empty state: no endpoints enrolled, no findings, zero Q4 cards expanded.
- Repeat actions: Reset twice; a policy change applied twice is idempotent.
- Hostile input: long, odd or HTML-looking names render inert; bounded sizes.
- Mode switch mid-run drops the late answer of the old run (family lesson).
- Real mode: no real Endpoint Controller exists in these labs. Real is shown as "needs the owner's Endpoint Controller" in the mode modal, never faked. Mock never calls out (netguard with a self-test).

## Protected / must not break
Loopback-only bind and Host check, same-origin writes, no outbound calls, no identifiers from other projects (only `.example`/`.invalid`), no AI attribution in any commit or file, GitHub account `curtismu7`, shared vendored files never hand-edited (re-vendor from `shared/`), existing labs' current tests.

## Verification plan
Builders run tests on the Air (`air-test`), then an independent reviewer gets the diff and the spec (not the builder's summary) and reruns from a clean clone. Nothing is pushed to a new repo, merged, registered or released without the owner's go in this conversation. Existing-lab changes go to a branch and a PR on `curtismu7/<lab>`, not merged.
