# Console kit: measured Poppy gaps

**Date:** 2026-12-10 · **Tier:** 2, shared UI · **Branch:** `fix/console-poppy-gaps`, based on updated PR #1274 (`77c82e30`)

## What and for whom

Repair only shared Console-kit defects still present when Poppy adopts the exact #1274 kit. Poppy's worktree and branch are not part of this change. Other labs must retain their current fitting behavior unless they deliberately use the existing Poppy opt-in.

The browser matrix uses a disposable Mock Poppy copy with its `web/src/agent-run` synchronized to the branch's canonical shared kit, including the scoped repair. Light/dark are measured at 1600×1000, 1440×900 and 390×844. Ordinary supplied graphs retain the updated base's 13px text floor; only Poppy's existing live-graph opt-in uses the measured 10px actor-name floor.

## Measured acceptance criteria

- **A — actor readability:** on the pre-repair `f84a0069` baseline, ordinary computed actor-name text times painted viewport scale is 11.05–22.1px initially (the phone's two-line neutral authorization-server wrapper yields the larger raw effective value). After the complete seven-hop Mock run, the Poppy actors fall to 8.19–9.10px. `baseline-normalized.json` below normalizes every baseline record mechanically and preserves its raw values; the earlier 11.05–12.53px initial range omitted the wrapped-label record and was not a supported full-actor maximum. With the existing `poppyFlow` opt-in, fit the revealed actors, captions and painted routes with the supplied graph's readable geometry rules; actor-name text must be at least 10px effective, every actor/caption/route must be contained, and no route may cross an unrelated caption. Ordinary Console flow keeps its existing fitting and 0.2 minimum.
- **B — visitor-owned height:** at every viewport, keyboard Home saves 160px, reload remains 160px and Start over/Reset remains 160px while restoring the neutral graph. This already passes; add no persistence implementation.
- **C — first viewport:** Send is entirely visible before scrolling at all six initial viewport/theme combinations. It is also entirely visible after the desktop populated runs at 569.80–623.80 (1600×1000) and 821.09–875.09 (1440×900). This already passes; add no composer implementation.
- Capture and inspect light/dark initial, populated and Reset screenshots at all three viewports. Check clipping and overlap in addition to numeric zoom.

## Unhappy paths

- A late/stale route measurement must not overwrite a newer Reset or fit transaction.
- A phone that still cannot fit at the readability floor may reflow/retry; it may not claim a successful fit with actors or captions clipped.
- No real tenant calls, no Real mode and no unowned processes/containers. Use only the owned disposable server.
- Storage failure continues to fall back to the session's in-memory height.

## Out of scope / BLOCKED

- Poppy-only source edits or changes to #1274's branch/worktree.
- Preset typing behavior; its existing labeled mock-hop behavior meets the current standard.
- **BLOCKED: conflicting standards.** Poppy's older document asks for 128px defaults/minimum; the current shared standard/code specify 240px desktop/200px phone defaults and a 160px minimum. Do not pick 128 silently. This is not a persistence defect.

## Done

A test that fails on the base and passes with the opt-in repair; green full repository CI-equivalent gates; before/after browser evidence for A/B/C; mocks mirror and pins verified; moving base merged without rebase/force-push; clean independent exact-diff review; green exact-head PR CI. Open draft first, mark ready only after those conditions, never merge. Update section 0 of the sweep tracker and report all remaining BLOCKED items.

## Final evidence, 2026-12-10

- **A — passed on the repaired opt-in:** the production Mock's populated actor names measure **10.293094px** at both desktop widths and **10.340135px** on the phone. All six populated viewport/theme cases report a successful fit, contained actors/captions/routes, no actor/caption collisions, no unrelated-caption route crossings and no painted Fit-control collisions. The production bundle SHA-256 is `96c6a26b78f8a5e13403c8d6c5e96401d7641b40d3844da17eeeacb88dfed19e`; delivered assets were checked against the rebuilt source. Screenshots in all six cases were inspected.
- **B/C — preserved:** all six cases retain the visitor-set 160px height through keyboard Home, reload and Reset. Send is entirely visible in every initial and populated state. No persistence or composer implementation changed.
- **Automated gates:** focused Console **181 passed / 1 intentional skip / 0 failed**; complete web **1,261 passed / 1 intentional skip / 0 failed across 256 suites**; shared Node **384/384 passed**; isolated production build **583 modules passed** (existing chunk-size warning only); canonical/mock synchronization and pin guard **6/6 passed**. The Air was heavily overloaded, so these gates ran locally as the permitted fallback.
- **Independent exact-diff review:** no actionable P0–P3 findings on staged patch SHA-256 `ade50657c0d56488fea31ba123725a393d3337ec342cbc179cdc4fc1c7210703` at base `77c82e3042769dbe77d69f6ad0d7ed4016292902` (static correctness/regression review, not a test claim).

### Inherited supplied-state limitations, observed not accepted as live-fit behavior

The patch deliberately leaves ordinary supplied-graph behavior untouched. In the neutral graph's initial desktop state its legend summary overlaps the top border; its initial phone geometry also extends outside its frame. **After Reset, the visitor-shortened 160px canvas clips neutral supplied geometry/routes at every tested viewport, both desktop widths as well as the phone.** These are inherited fallback presentation defects, documented by the final screenshots and measurements. The strict containment, collision and route assertions remain mandatory for every populated `poppyFlow` case; this disclosure does not relax them.

Final strict matrix: 30 records, all live-fit/persistence/Send assertions passed. Reports and screenshots: `/private/var/folders/mr/z8wwjmr13c30csw2p9btb1q00000gp/T/opencode/console-poppy-gaps/final-matrix-complete/`.

Baseline evidence: `/private/var/folders/mr/z8wwjmr13c30csw2p9btb1q00000gp/T/opencode/console-poppy-gaps/before-exact-kit/report.json` and its screenshots; normalized baseline: `/private/var/folders/mr/z8wwjmr13c30csw2p9btb1q00000gp/T/opencode/console-poppy-gaps/baseline-normalized.json`. The raw baseline's `effectiveFontPx` field was actually painted viewport scale; for the unchanged base actor-name elements the normalized value is its recorded computed `fontPx × scale`. Absolute label rectangles do not reliably reveal multiline growth, so the normalization deliberately applies no line-count inference. The superseded `before/` run had incomplete vendoring (symlink-induced mixed hashes); it is not before-fix acceptance evidence.
