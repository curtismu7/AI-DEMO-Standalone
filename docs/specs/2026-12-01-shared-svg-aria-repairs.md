# Shared observability lane ARIA repair

Status: rescued review candidate. Owner: curtismu7. Tier: 2, canonical package defect repair.

## What and for whom
Make the existing run-observability package accessible to labs that consume it, without changing its API or adding dependencies. Empty generic `.ro-marks` spans have no prohibited `aria-label`; populated event collections have `role="group"` and a grammatically correct event-count name.

The original SVG scope is already on `main`: commit `f887b69e` introduced the explicit SVG-safe prop allowlist and its regression test. The rescue retains that current-main implementation unchanged.

## Acceptance criteria
- The pre-repair current-main implementation fails the new lane-grouping assertions; the repaired implementation passes the complete package tests.
- Existing labels, event glyphs, callbacks and six observability lanes remain unchanged. No lab-private override, new package, force-click or weakened accessibility test.
- The canonical manifest matches every package file. An independent reviewer receives the exact patch against the rescue base, not a summary.
- Scope is the shared RunObservability source, test, manifest and this spec. Story, diagram-kit, lab vendored copies, submodule pins and release metadata do not change.
- A separate, owner-authorized lab conversion may re-vendor this package; this repair does not publish the canonical change into a lab.

## Unhappy paths
- A populated generic span without a group role has no accessible collection semantics; giving it only `aria-label` would instead create an axe `aria-prohibited-attr` violation.
- An empty span must not expose a `0 events` group or a prohibited label.
- Singular and plural counts must read `1 event` and `N events`, and the count must match the glyphs.
- Incorrect test-runner roots, transient modified canonical files or mismatched logs are not acceptable red/green evidence.
- No merge, release pin or fleet conversion follows without owner authorization and normal green CI/post-merge checks.

## Verification
- Failing-first SVG: the 2026-12-01 implementation forwarded `sourceHandleId="out"` to the SVG path (16 tests, 1 failure). Current `main` now has an SVG-safe prop allowlist and a no-warning/DOM regression.
- Failing-first observability on 2026-12-07: exact `origin/main` source `1bf05a34` (`b96c2348`, merged as `8b589049`) fails 2/38 tests in the isolated lockfile harness: the populated lane has no accessible group, and empty-span/group semantics fail.
- Repaired observability source `2ee164f3` passes 38/38 tests in the same harness. Tests cover singular/plural counts, matching glyphs and no label/group on empty spans.
- Repaired observability in HITL's installed Vite harness: 35/35 passed on 2026-12-01; HITL's historical package was restored and its pin reverified. This is historical evidence, not the current-main gate.
- Repaired HITL diagram plus Story: 106/106 passed on 2026-12-01 (16 diagram, 90 Story); current-main SVG coverage supersedes that implementation.
- Fresh current-main package tests, manifest verification, repo gate and independent exact-patch review are required before merge.
