# Console reference conflict-aware integration spec

**Status:** conflict resolution and disposable-consumer verification in progress; publication, merge and deployment are not authorized by this task  **Owner:** Curtis Muir

## Goal

Reconcile canonical PR #1290 with current `main`, then PingAir PR #54 with its current `main`, without losing either line of reviewed Console repairs. Verify the results locally and with disposable Mock consumers; leave every pull request and deployment state unchanged.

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
- Disposable Mock consumer build/startup failure: preserve logs, repair the integration, and report the blocked evidence; do not touch any Real instance.
- Duplicate sign-in/run, stale Continue, replay after Reset, orphaned popup, landmark collision, clipped Tokens, graph reflow, or loss of result evidence: fail focused verification and repair before completion claims.
- Existing stacked-Chat coverage reproduces a long approval card squeezed into 44px behind the status and chapter controls, making both Approve and Deny unclickable. Keep the stacked dock bounded: its approval/panel rows must scroll to those controls without escaping their rows or causing horizontal overflow. Prove this regression fails first, retain the existing phone source/tests, and do not expand this into new phone-UI acceptance.

## Out of scope

SE/k8s hosting, tenant reconfiguration, keys/passwords, Privilege doors/policy, broad fleet re-vendor, shelf other labs, UI conversion/drift reclassification, and unrelated clean-up. No parent-submodule update is bundled into the candidate squash merge; a separate existing pin convention applies after PingAir merge.

## Protected / must not break

Real credentials and environment contents remain unprinted; no secret or state migration. No AI attribution, force-push, shared-checkout edits, unrelated branch merge, deployment, submodule-pointer advance, or original-lab worktree edit. Existing running Real 7720 and the original Poppy/consumer worktrees remain untouched.

## Verification plan

Run complete canonical and Poppy suites on the reconciled trees. Build disposable Mock consumers from the exact shared bytes and verify health/mode/content without tenant or Real calls. Use real Chromium for the required desktop/phone and light/dark states, including 1600×1000, 1440×900, 390×844, supplied graph scrolling, dialogs, Reset/no-replay, visible input/Send, effective font floors, truthful `data-fit`, and one-main-landmark checks. Inspect screenshots and stop only owned temporary runners. Independently review the cumulative diff and verify GitHub CI on the exact final head before any later publication decision; this task does not merge, deploy, change credentials or advance submodule pins. A selected preset is not a started run: `runStarted` derives only from hops or explicit `run.started`/`run.runKey`, and Mock `useRun.started` follows `run.key > 0`. Authored coordinates use 1:1 bounded scrolling when readable complete-cast fitting is impossible; route-only supplied graphs retain automatic-phone placement. Canonical Reset clears its saved override before establishing the measured floor (240px ordinary desktop, 200px ordinary phone, 160px visitor minimum), while Enter/Delete restore the responsive baseline. CIMD's previously measured below-fold phone teaching preset/input is retained as a historical consumer-shell limitation, not waived: the exact integrated production run now measures it as contained on 375×812. Record the new bounds and the stale-server cause rather than reusing the stale result.
