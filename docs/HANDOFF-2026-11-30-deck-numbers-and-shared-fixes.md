# Handoff: deck-number fixes and shared fixes (2026-11-30)

Written for: the building agent (GLM, Kimi Pro or any other) that works alone, on one item at a time, and cannot ask the author questions. The coordinating session wrote this page and did not build the changes.

**Owner:** curtismu7. **Tier:** 1 (lab wording and shared pieces; nothing deployed). **Source:** a read-only check on 2026-11-30 of every lab claim against the 2026-11-23 "Agentic Privilege" release deck. The deck itself is Ping-confidential and is not in any repo: work from the findings below, and never paste deck text into a repo.

Every product claim in a lab stays "Ping claim, UNVERIFIED on our tenant". Fix wording to match the newer deck; do not claim anything as measured.

## How to work

1. One lab, one worktree, one branch, one PR. Base it on that lab's `origin/main`. The worktree basename must be unique.
2. Check the skills list first (`standalone-demo`, `webapp-testing`, `verification-before-completion`). Read `~/Development/STANDALONE-RULES.md`.
3. Heavy work on the Air (`air-test`); fall back to local only on exit 3 and say so. Isolate `HOME` and `STANDALONE_ENV` for every test, dev server and browser run, and check `source: mock` before trusting a run.
4. Vendored shared files are never hand-edited. Part B items change `shared/` in AI-DEMO-Standalone first, then each lab re-vendors.
5. A wording fix ships with a test or a content check that fails on the old wording. Stage files explicitly. No AI attribution anywhere. GitHub account `curtismu7`. Open the PR; the owner merges.
6. Any UI-visible change: check it in a real browser at 1600px and 375px, dark and light, and look at the screenshot. Screenshots stay in the scratchpad, never in a repo.

## Part A. Deck-number check: results

**Matches the 2026-11-23 deck (no action):**
- agent-governance-LAB: 13 sources and their names, 46 findings and five levels (stated as the deck's, with the lab's own 13 findings), quarantine on nine.
- ai-guard-sidecar-LAB, ai-guard-demo-LAB, data-protection-LAB: 364 secret detectors, 411 rules, 47 behavioural, 23 personal-data kinds (stated as the deck's), streaming inspection and indirect injection.
- secrets-vault-LAB: all five stores (AWS, GCP, Azure, Delinea, CyberArk). saas-access-LAB: the six apps. coding-agents-LAB: the six agents and the fail-open or fail-closed gap record. privilege-owasp-lab-LAB: ASI04 (fingerprint pinning pending) and ASI06 (memory-write inspection shipped, gateway integration in progress). personal-agents-LAB: six sensors, no copied counts by design. q4-targets-LAB: seven targets.

**Mismatches (fix these, in this order):**

| # | Lab | Lab says | 2026-11-23 deck says | Where |
|---|---|---|---|---|
| A1 | agent-governance-LAB | Remediation: delete on **twelve of thirteen** sources (Databricks in development) | delete on **13** sources; quarantine on 9 (unchanged) | `server/src/data.js` lines 16 and 74, `server/src/catalog.js` line 7, `web/src/components/OwnershipTab.jsx` lines 103 to 104, `README.md` lines 22 and 34, `docs/safety.md` line 10, `scripts/build-content-pack.mjs` line 36 (then regenerate; also search `docs/talk-track.md` for the same wording), `content-pack.json` line 86 |
| A2 | agent-governance-LAB | Databricks and Vertex are plain sources | the deck says Databricks now includes Genie spaces, apps, endpoints and AI gateways, and Vertex includes engines, sandboxes, sessions and memories | not modelled; add the extra object kinds to the inventory data as lab-invented illustrations labelled "Ping claim, UNVERIFIED", or state plainly in the README and talk track that they are not modelled |
| A3 | privilege-model-fallback-LAB | a key has an ordered chain of **1 to 5** models | **one** alternate hop, only on eligible failures, **not on refusals and not after streaming begins** | `server/src/data.js` line 30, `README.md` lines 3 and 25 (`docs/spec.md` says only "a second model"). The chain length is lab-invented and the lab says streaming is not modelled. Either limit the chain to one alternate, or label "up to five" as the lab's own extension and add the refusal and streaming exclusions to the not-modelled list |
| A4 | privilege-semantic-cache-LAB | scope comes from the 11-21 release notes only | adds: equivalent **English** text only; excludes **tool calls, media and flagged prompts** | the lab models a guard-blocked prompt (scenario 8) but nothing about language, tool calls or media. Add the three exclusions to the not-modelled list (README and talk track), or add one scenario each, labelled lab-invented |
| A5 | coding-agents-LAB | no provenance | an agent-authored push can carry a **proxy-added trailer** naming the agent | missing entirely. Add a scenario or card, labelled UNVERIFIED, or list it as not modelled. Note the repo's own no-AI-attribution rule is about our commits, not this product feature, so describe the product trailer in neutral words and never reproduce the forbidden credit text |

**Not a mismatch, but a gap worth stating in the matrix:** no lab states "11 providers across 12 verified routes" for the LLM gateway. Nothing to fix; do not invent it.

## Part B. Shared fixes (change `shared/` first, then re-vendor)

Found by the 2026-11-30 builders. Each item names the symptom; reproduce it before changing anything.

1. **`shared/story/story.css`:** at 375px the opening slide is a fixed 812px dialog whose content runs past the bottom. Also, Story Exit is hard to reach at 375px while Play is running.
2. **Text below 13px in shared pieces** (the standard's floor is 0.8125rem): `shared/json/JsonPane.css` (the "Form" label and side stripes, checker rules T5 and S1), `shared/diagram-kit` (arrow labels are 11px, passport text about 11px), the story toggle (12.8px), the header logo and badge in `shared/top-menu`.
3. **`shared/gateway-trace`:** the vendored text says "the agent gateway" and "decisions the gateway made", which is wrong in labs that are not gateways (q4-targets-LAB says "not a gateway"). Add a label prop with the current wording as the default.
4. **`shared/mode-modal`:** focus does not return to the Mode control after the modal closes.
5. **`shared/top-menu`:** the header grows past 64px at the Large text size.
6. **demo-kit-base `scripts/conformance.mjs`, rule 25:** the heuristic matches `tools/list` in comments of vendored `shared/run-observability` and reports a FAIL on labs that call no gateway (seen on personal-agents-LAB). Make it ignore vendored files and comments.

After each `shared/` change: update its tests, run the repo's checks, open the PR, and only then re-vendor into labs (pinned, byte for byte).

## Part C. Not for you: owner decisions

- Whether to re-vendor `standalone-ui.css` into the labs now. The check `check-ui-standard.sh` fails on every lab whose copy predates the final-UI tokens, and the family rolled the poppy-demo-LAB re-vendor back on purpose. Do not re-vendor unless the owner says.
- SIEM export (Splunk, Datadog, Sentinel and the setup health check): the owner said to skip logging for now.
- Whether port 8680 on the shared demo host is the Endpoint Controller.
- Slack: the owner creates the app and tokens. The lab side is merged; the tenant retest needs the owner's go.

## Kickoff prompts (paste one)

**One item:** "Read `docs/HANDOFF-2026-11-30-deck-numbers-and-shared-fixes.md` in AI-DEMO-Standalone. Do item A1 only (agent-governance-LAB: delete on 13 sources). Work in a new worktree on its own branch, follow the rules in the 'How to work' section, open one PR, do not merge, and report the files changed, the tests that fail on the old wording and pass on the new, and a browser check."

**Sweep of Part A:** "Read the same doc. Do items A1 to A5, one lab and one PR each, in order. After each PR, stop and report before starting the next."

**Part B:** "Read the same doc. Do Part B item 1 only: reproduce it at 375px, fix `shared/story/story.css`, update its tests, open one PR against AI-DEMO-Standalone, do not merge, do not re-vendor."
