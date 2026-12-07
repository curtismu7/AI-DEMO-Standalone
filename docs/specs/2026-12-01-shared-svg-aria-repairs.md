# Shared SVG and observability ARIA repairs

Status: review candidate. Owner: curtismu7. Tier: 2, canonical package defect repair.

## What and for whom
Make the existing diagram and run-observability packages safe for labs that consume them, without changing their public APIs or adding dependencies. `ArrowNoLabel` forwards only valid SVG presentation props to `BaseEdge`. Empty generic `.ro-marks` spans have no prohibited `aria-label`; populated event collections have `role="group"` and an event-count name. The diagram test copy in `agent-ui-mocks` matches its canonical test.

## Acceptance criteria
- Original implementations fail the new SVG/ARIA assertions; repaired implementations pass the matching complete package tests.
- Existing labels, event glyphs, callbacks and six observability lanes remain unchanged. No lab-private override, new package, force-click, or weakened accessibility test.
- Canonical and diagram harness copies have valid manifests. Independent reviewer receives this exact patch, not a summary.
- Scope is only these 12 source/test/manifest/config files and this note. Story, diagram controls, unrelated specs, submodule pins and release metadata are not changed.
- HITL keeps its intentionally historical observability package and discloses its five findings until a coherent package upgrade is separately authorized.

## Unhappy paths
- A generic empty span with `aria-label` remains an axe `aria-prohibited-attr` failure.
- Removing the count name from populated event marks loses the collection's accessible grouping.
- React Flow props such as `sourceHandleId`, `targetHandleId`, `animated` or `pathOptions` on an SVG path cause React warnings; real SVG style props must still pass through.
- Incorrect test runner root/config, transient copied packages or mismatched logs are not acceptable red/green evidence.
- No merge, release pin or fleet conversion follows without owner authorization and normal green CI/post-merge checks.

## Verification
- Failing-first SVG: original forwarded `sourceHandleId="out"` to the SVG path (16 tests, 1 failure).
- Failing-first observability: original failed the two new ARIA regressions (35 tests, 2 failures).
- Repaired observability in HITL's installed Vite harness: 35/35 passed; HITL's historical package was restored and its pin reverified.
- Repaired HITL diagram plus Story: 106/106 passed (16 diagram, 90 Story).
- Fresh canonical harness test and independent exact-patch review remain required before merge.
