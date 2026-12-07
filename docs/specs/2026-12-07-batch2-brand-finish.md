# Finish PingAir Brand batch 2 spec

**Status:** agreed — owner selected “Finish conversions”; reviewed after discovery of concurrent merges. **Owner:** curtismu7.

## Goal
Finish the eight assigned lab brand conversions against `2026-12-05-pingair-brand.md`, without undoing concurrent owner-approved work. Six are now merged; complete the remaining progressive-trust-ladder #33 and hostile-mcp #37 with strictly scoped corrections.

## Contract and standing rules
The per-lab acceptance criteria and unhappy paths remain `docs/specs/2026-12-05-pingair-brand.md`. Also read `docs/HANDOFF-TEMPLATE.md` §§1,1a,3 and `docs/HANDOFF-2026-12-05-pingair-swap.md`. Owner instruction: where those conflict this owner-approved batch workflow wins and must be reported.

Known conflicts/resolutions:
- Handoff template §1.1 requires new worktrees only. These eight checked-out PR branches predate this workflow. Never modify those inherited worktrees. If a scoped correction is needed create a separate continuation worktree from that exact branch/head, retaining one PR, and use ordinary non-force push.
- Template §1.9 prohibits container rebuilding/restarting or stopping anything not self-started. This no-deployment owner scope forbids them altogether. Browser verification uses existing offline harnesses or a single owned local test server through the lab-proxy route, never clone-repo secrets or Real instances.
- Template §1.10 says never merge; the owner's 2026-12-07 selected “Finish conversions” authorizes merges of approved brand PRs. No other deployment/pin publication is inferred.
- No force push, no stash, no base branch churn, no shared-checkout edits.

## Acceptance criteria
1. Inventory and record six concurrent merges and successful merged-main CI; do not recreate or alter them.
2. Reproduce each remaining failure on its exact head and determine whether it derives from the brand change, inherited protected contracts, or base/current CI behavior.
3. Preserve canonical shared `1f764b44` bytes/pins, `{{brand}}` only where already used, stable ids/ports/protocol/session and non-airline pack content; hostile goldens byte unchanged.
4. Real test assertions prove returned values/flows, not merely status. If fixtures incorrectly expect brand-wide replacement of unrelated destinations, fix the test's expected ground truth and explain red/green; do not change the implementation to satisfy a vendor-dependent dynamic fixture. Preserve conviction payloads, fixture nonces/idempotency, event chains and goldens.
5. Fresh complete tests/build on each final head with exact counts, Mock E2E/screenshots in desktop/mobile × light/dark relevant flows, no failed browser jobs and independent exact-diff reviewer with no P0–P3 findings plus a Claude-session review per standardized handoff.
6. Update PR evidence, loose status files and repo records. Mark only fully approved PRs ready, merge under this owner instruction, verify resulting CI and clean only owned worktrees.

## Unhappy paths
- A concurrent session has changed/merged the target: fetch/re-read head immediately before each push/merge; stop if another agent's unpublished edits exist.
- Failure belongs to another open PR: recreate its red/green control in an owned baseline/continuation worktree and leave that other PR untouched.
- CI prohibits remote history scanning or secrets detector needs lab-scoped file lists: scope only the necessary trusted history path, never weaken the underlying forbidden-token/denylist gate; verify on actual branch, not just generated hash.
- Local-browser/proxy route is unavailable: own no secrets harness as in previous approved PR matrix; explicitly disclose limitation rather than claim all Proxy routes work.
- Credentials not needed; any accidental discovered credential stays unprinted and queued using `bw-queue` if new.
- Test fixtures requiring alternate hostname mappings remain literal inputs only; no new environment configuration.

## Out of scope / protected
Deployment, image rebuild/restart/stop, Real calls and `gw-policy-check.sh`, tenant/configuration/settings changes, Privilege door names/actions, submodule pins, URLs/navigation changes, unrelated UI/CI/security repair, shared canonical brand/source changes under another merged PR.
Prototype testing playbooks (the lab's own tests/harness) are not runtime changes. User-facing story content remains exact except declared brand interpolation. Lab's individual CLAUDE.md controls not noted here.

## Verification and merge plan
- Per lab: failing caches removed/separate Node toolchain, full test+build and focused red/green check, canonical and monitored file hashes, protected fixture/golden git comparisons, no-AI checks.
- New work based on existing PR head only where corrective changes are necessary. Main PR review + CI, then exact diff saved to `$TMPDIR` for reviewer and Claude review using recorded commit.
- Merge (regular merge commit) through `curtismu7`, observe merged-main CI. No deployment or meta pins.
- Loose `UI-STANDARD-STATUS.md`, `STANDALONE-COORDINATION.md` appended without deleting other agents' notes.

## Secure artifacts / phase 1 receipts
- Frozen final diff, CI run, full test/build logs and independent verdict in `$TMPDIR` plus PR evidence; screenshots never in repo.
- Offline mock harness starts only self-owned listeners and kills them by recorded PID; existing containers remain untouched.
