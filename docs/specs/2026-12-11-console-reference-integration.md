# Console reference conflict-aware integration spec

**Status:** agreed for resolution, push, merge, and focused Real deployment; verification pending  **Owner:** Curtis Muir

## Goal

Reconcile canonical PR #1290 with current `main`, then PingAir PR #54 with its current `main`, without losing either line of reviewed Console repairs. Merge verified results and deploy PingAir's merged `main` in its existing locally configured Real instance.

## Acceptance criteria

1. Canonical conflict resolution is a deliberate merge, never a rewrite, force-push, or whole-branch winner. Mock component tests and production build pass; native supported mock-browser checks are not inferred from JSDOM.
2. Option B remains **2:3:2** for Chat / Agent activity / Token chain with Tokens at least **220px**, bounded pointer/keyboard resizing, and supplied graphs at **1:1 with bounded two-axis scrolling**. Current-main viewport fit, selection, reveal, Reset/request ownership, and result-evidence safeguards also survive.
3. Current `main` behavior not owned by this candidate wins; one main landmark per view in the PingAir host and its preparation flow remain working.
4. Page-owned `pi.flow`, native Pop out/Put back, Continue, prompt drafts, Reset/mode/departure lifecycle, no replay, PingAir identity/routes/evidence/door names/greeting, and existing phone source/tests remain intact. No new phone acceptance is claimed.
5. Canonical PR #1290 has green required GitHub CI and independent review of the exact merge result before merge; the merged canonical SHA becomes PingAir's immutable pin.
6. PingAir PR #54 has green exact-head CI, complete local Mock tests/build/UI/doctor, independent exact-result review, and isolation-only Mock E2E before merge. Neither merge is inferred from prior-branch CI.
7. Preserve the existing Real container's environment mount and data volume, using OrbStack only. Build/deploy from the verified merged PingAir commit, health content and `mode=real`, then focused proxy-path browser checks preserve the UI/lifecycle and existing configuration. No live tenant writes other than the user's normal focused sign-in/run request are made by test automation.
8. Both merged CI results, deployment commit/image, actual evidence, any incomplete checks, and cleanup status are recorded in the owned coordination/UI-status rows. Only owned stopper processes/artifacts/worktrees are cleaned; healthy unrelated work and other agents' rows remain untouched.

## Unhappy paths

- Conflicting behavior that cannot satisfy both standards: stop, record the competing contracts, and ask the owner instead of weakening either check.
- Missing current-main tests or stale vendored manifests: fail and repair in canonical first; never bypass a pin or blank a cache/checker.
- CI failure, unexpected external commit, or unresolved conflicts: leave PRs open and do not deploy.
- Focused Mock deployment failure: do not touch the healthy Real container; repair first or report blocked.
- Real build/startup failure: preserve logs without secrets, roll back only through the existing compose/environment path, and report whether Real was interrupted.
- Real mode becomes Mock: treat as an integration failure, not accept it as a successful deployment.
- Duplicate sign-in/run, stale Continue, replay after Reset, orphaned popup, landmark collision, clipped Tokens, graph reflow, or loss of result evidence: fail focused verification and repair before completion claims.
- Existing stacked-Chat coverage reproduces a long approval card squeezed into 44px behind the status and chapter controls, making both Approve and Deny unclickable. Keep the stacked dock bounded: its approval/panel rows must scroll to those controls without escaping their rows or causing horizontal overflow. Prove this regression fails first, retain the existing phone source/tests, and do not expand this into new phone-UI acceptance.

## Out of scope

SE/k8s hosting, tenant reconfiguration, keys/passwords, Privilege doors/policy, broad fleet re-vendor, shelf other labs, UI conversion/drift reclassification, and unrelated clean-up. No parent-submodule update is bundled into the candidate squash merge; a separate existing pin convention applies after PingAir merge.

## Protected / must not break

Real credentials and environment contents remain unprinted; no secret or state migration. No AI attribution, force-push, shared-checkout edits, unrelated branch merge, or deployment from an unverified candidate. Existing running Real 7720 remains untouched until canonical and PingAir merges successfully pass and the exact merged artifact is ready.

## Verification plan

Owner approval received for resolution → push → existing PRs → merge → focused Real deployment → scoped cleanup. Run complete canonical and PingAir suites on the reconciled trees, then GitHub exact-head and post-merge CI. Independently review exact conflicts/resolved diffs. Before stopping Real, capture image/config/environment-mount metadata and confirm the merged replacement can build. After rebuilding with the same environment volume, verify health/mode/content and use real Chromium through `https://local.ping-devops.com:8443/<lab>/`, including desktop sizing, supplied graph scrolling, dialogs, Reset/no-replay, and one-main-landmark checks. Inspect screenshots and stop only owned temporary runners.
