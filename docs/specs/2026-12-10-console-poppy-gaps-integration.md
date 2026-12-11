# Combined Console kit and Poppy integration

**Status:** draft · **Date:** 2026-12-10 · **Tier:** 2, shared UI · **Branch:** `fix/console-poppy-gaps` · **PR:** #1309 to `main`.

## Goal and contract

Bring #1274 at `fd2b93bb894ffa61f5e642dfc42771b1e8f0a86d` into #1309 against current `main`, preserving the integrated supplied-evidence behavior and latest main fixes. Preserve the existing `poppyFlow` opt-in's readable live actor fitting, visitor-owned diagram heights and first-viewport composer. Do not replace either side wholesale or drop another landed change to resolve a conflict. Owner's decision: combine, resolve and ship the ready unmerged PR; #1274 is then superseded. `docs/specs/2026-12-10-console-poppy-gaps.md` remains the scoped Poppy behavior contract.

## Acceptance criteria, each with a check

1. In order, merge the current `origin/fix/console-final-kit` and `origin/main` with ordinary merge commits, never rebase/force-push or push the parent branch. Enumerate every conflicted file and resolution in the final evidence. Retarget #1309 to `main` and name #1274's integrated head.
2. Verify canonical `shared/agent-run` and its mock mirror byte-for-byte and recompute both existing manifest pins. Preserve main's compact layout, collapsed evidence, stacked transcript, auto-Story, route/evidence behavior and latest readable supplied-phone fitting.
3. Re-run full root/script, web/shared, production build, mirror/pin, security and configuration gates. Prefer the Air in the background; only a single explicit exit-3 fallback permits local heavy gates. Obtain independent review of the exact cumulative PR diff and green hosted CI on the exact final head.
4. On the merged production Mock, measure light/dark 1600×1000, 1440×900 and 390×844: populated `poppyFlow` actor text ≥10px effective; actor/caption/painted-route containment; no actor/caption collision, unrelated-caption route crossing or painted in-canvas control collision; failed readable fit cannot report success; visitor-shortened 160px survives Home → reload → Reset; initial/populated prompt and Send wholly inside the viewport. Inspect screenshots.
5. Re-measure #1274's recorded failures in disposable Mock/stubbed CIMD and AI Control with integrated bytes. Report still-true issues with numbers/screenshots. Fix only small failures in already-touched shared code, with failing-first regressions. CIMD's measured phone failure includes horizontal document overflow and below-first-viewport preset/input/Send on initial/Reset; AI Control's identified open geometry/evidence failure is inspected on the merged result, never assumed fixed.
6. Copy `poppy-demo-LAB` `origin/main` plus only the wiring from `poppy-demo-LAB-wt/kit-fresh` under the approved temp directory, originals untouched. Vendor integrated shared bytes and pins. In all six viewport/theme cases report whether its default diagram draws, minimum initial supplied and populated actor-name font sizes, diagram containment, and initial Send position/viewport. Fail shared-kit regressions that prevent this integration; no live Real/tenant, credentials, deployments, containers other labs own, or original-lab edits.
7. Mark #1309 ready only after 1–6 and exact review/CI pass. Never merge either PR or advance a submodule pointer. Update `~/Development/AGENT-UI-SWEEP-TRACKER.md` section 0 and report head, conflicts, known issues, Poppy numbers and every BLOCKED item.

## Unhappy paths and scope

No supplied graph must retain truthful empty/refusal evidence and ordinary supplied fitting; partial reveals keep intact main behavior. Reflow and Reset cannot claim a complete fit with clipping, silently discard visitor pans, or let stale measurements overwrite current state. Long captions may remain truncated by the existing kit; ordinary supplied state retains #1274's separate 13px readable fitting. Deliberately panned canvases are explicitly incomplete, not fitted. Any follow-up needing a separate lab adapter stays a documented known issue. Parent-branch resolution conflicts are explicit human-readable commits, not histories rewritten or ignored.

## Merge-conflict record

The merges produced these conflict groups: three canonical/Mock groups for #1274, two submodule pointers in the earlier `main` merge, and eight groups (15 files including Mock mirrors) in `63b515343e`. The subsequent `48ad57a288` merge adds two canonical/Mock groups. Canonical/Mock pairs are kept byte-identical and their pins are regenerated from the current canonical bytes; the second ordinary merge carries `main`'s newer composer-ordering regression into the maintained controlled-value publisher.

### #1274 `fd2b93bb` (`604f0f7e`): six files, three canonical/Mock pairs

| Path(s) | Resolution |
| --- | --- |
| `shared/agent-run/ConsoleViews.test.jsx`; Mock mirror | Combined #1274's supplied-graph, route, evidence and geometry coverage with this branch's Poppy opt-in, 10px actor floor and 160px visitor-height contracts. |
| `shared/agent-run/TopologyView.jsx`; Mock mirror | Combined supplied evidence and route handling with native Poppy geometry; later scoped changes supply actual straight geometry, graph transactions and readable fitting. |
| `shared/agent-run/agent-run.sha256`; Mock mirror | Regenerated the complete manifest from the combined canonical tree; no hand-picked conflict hash. |

### Earlier `main` `d42d5de5` (`3bd5fd04`): two submodule pointers

| Path | Resolution |
| --- | --- |
| `standalone/ai-control-LAB` | Kept `main`'s `b9911d13`, rejecting the stale incoming `21afd825`; no pointer advancement by this integration. |
| `standalone/privilege-a2a-anthropic-demo-LAB` | Kept `main`'s `db285de4`, rejecting the stale incoming `e945c3e7`; no pointer advancement by this integration. |

### `main` `63b515343e` (`cac58dd8`, from `bc368f04`): 15 files, including Mock mirrors

| Path(s) | Resolution |
| --- | --- |
| `shared/agent-run/README.md`; Mock mirror | Kept `main`'s documentation rather than discarding its new Console contracts. |
| `shared/agent-run/ConsoleViews.jsx`; Mock mirror | Combined `main`'s 160px minimum and external-header Reset with the scoped phone content-height policy. The follow-up commit restores the complete scoped repair after the merge test exposed dropped hunks. |
| `shared/agent-run/ConsoleViews.test.jsx`; Mock mirror | Combined `main`'s additional behavior tests with all scoped route/height/fitting regressions; 16 failing conflict combinations were repaired rather than deleting or weakening assertions. |
| `shared/agent-run/agent-run.test.jsx`; Mock mirror | Took `main`'s revisions; scoped Console tests retain their separate contracts. |
| `shared/agent-run/console.css`; Mock mirror | Combined `main`'s styling with the small scoped Console layout change. |
| `shared/agent-run/useConsoleWidths.js`; Mock mirror | Retained `main`'s 160px floor while preserving measured-caption growth only for live Poppy phones or opted-in unsaved canvases. |
| `shared/agent-run/agent-run.sha256`; Mock mirror | Regenerated from the complete combined canonical tree, including the restored scoped bytes and newly added `main` files. |
| `agent-ui-mocks/web/src/mocks/ConsoleMock.test.jsx` | Combined `main`'s tests with the scoped supplied-phone h7 regression; the restored Mock exports `initialGraph(compact)`. |

### `main` `48ad57a288` (`59c15616`, from `34beb5a0`): six files, two canonical/Mock groups and the composer mirror

| Path(s) | Resolution |
| --- | --- |
| `shared/agent-run/AgentColumn.jsx`; `agent-ui-mocks/web/src/agent-run/AgentColumn.jsx` | Retained `main`'s empty-preset guard (`consolePreset?.text`) and the controlled-composer regression. Publish only Composer's rendered `shown` draft; no duplicate parent publisher or DOM listener. |
| `shared/agent-run/ConsoleViews.test.jsx`; `agent-ui-mocks/web/src/agent-run/ConsoleViews.test.jsx` | Added `main`'s no-picked-request controlled-draft test to all merged geometry, evidence and fitting assertions. |
| `shared/agent-run/agent-run.sha256`; `agent-ui-mocks/web/src/agent-run/agent-run.sha256` | Generated both manifests from the final canonical bytes after the complete test reconciliation. |

### `main` `9da8e081` (`f6d60aa6`)

Only the generated canonical/Mock `agent-run.sha256` manifests conflicted. `ConsoleViews.jsx` retained current-main behavior with the integrated fitting/caption layout; the pins were regenerated from those canonical bytes. Production verification then exposed a real transition defect: the Mock's started-but-not-yet-revealed run dropped its supplied actors into the 60px idle state. The shared presenter now derives `runStarted` from the run lifecycle, and `useRun.started` means a started/reset run rather than the first revealed hop. `ConsoleMock.test.jsx` adds failing-first regression coverage for six supplied actors pending and after the first evidence entry, while retaining the pending-preset/approval locks.

`test/agent-standard.test.mjs` previously combined a missing-kit failure with a second Console-advisory failure in one fixture. The corrected fixture renders ConsoleViews so that its missing kit remains the only intended failure; no checker threshold or enforced list changed.

The branch already carried a `standalone/pingair-airline-LAB` pointer difference. This integration neither advanced nor reset that inherited pointer; no additional submodule change is included in the final implementation commit.

## Verification evidence

The matrices below are executed results from the integrated source. The final repair adds the pending-run regression, Mock adapter lifecycle, regenerated canonical/Mock pins and isolated checker fixture. The full suite/config gates, independent cumulative review and exact-head CI are recorded before readiness; an old failing fixture or stale consumer build is not product acceptance.

### Local gates before exact-head publication

- Mock behavior suite: **51 files / 1,463 tests PASS**, exit 0. `air-test` returned exit 3 (load 20.91 on 10 cores), so the permitted local sequential fallback ran it. Shared Node suite: **386/386 PASS**. Canonical/Mock mirror and `scripts/check-pins.sh` pass; only expected missing-checkouts are reported. Production builds of the canonical Mock, disposable integrated Mock and CIMD completed with the merged shared source.
- Root/script acceptance requires the completed full rerun, not the earlier 861-pass/1-fail result. The isolated repaired agent-standard fixture is **1/1 PASS**. Direct `.jsx` execution without the configured runner and a nonexistent Mock package command were invalid harness invocations, not evidence; they were replaced by the proper suite/glob commands.
- Final ordinary-merge/pre-repair commit is `f6d60aa6`. All exact-head evidence remains uncommitted and unpublished until the final gate/commit. No owned Poppy or consumer worktree is modified.

### Console Mock browser acceptance

`mock-current.log`: **98/98 checks PASS** over light/dark 1600×1000, 1440×900 and 390×844 on a rebuilt production consumer from the tracked current Mock. Its earlier six harness timeouts were from stale disposable bytes that lacked the supplied graph and forced a pending approval. No acceptance was claimed from those errors. All minima on the final matrix are readable: initial desktop **12.35px**, every other initial/populated actor/subtitle minimum **13px** (caption minimum also 13px). Actor/caption/painted-route containment, no actor/caption collisions, no unrelated-caption crossings and visible Send/input all pass. Failure states remain truthful; 160px survives Home → reload → Reset; no page errors or external requests. Full-page and viewport screenshots in `mock-matrix/` were inspected in both themes.

### Disposable Poppy from integrated production bytes

`poppy-main9da.log`: **91/91 checks PASS**, source remains `mock` with `realAvailable:false`, across all six viewport/theme cases. Actor/caption/route and control containment, no collisions or unrelated route crossings, truthful fitting, visible composer and persisted **160px** visitor height all pass. Minimum initial/populated actor-name sizes are respectively **14/12.302066px** at 1600px, **14/13px** at 1440px, **12.945452/13px** on light phone and **12.922936/13px** on dark phone. Screenshots and geometry in `poppy-geometry/` were inspected. Its short last rendering repair preserves the run/fits contracts; its earlier full suite and build are supplemented by the above current-Mock mirror/browser gates.

### Disposable CIMD: current status semantics and retained consumer-phone limitation

`cimd-repaired-3.log`: all six initial/run/Reset states completed in Mock with a locally looped teaching server and no external tenant. `[data-testid=console-progress-status]` yields **“Run complete · 18 of 18 steps · Complete”**; one `hdefault-0` route carries the bounded **“18 operations”** caption. Its expected individual refusal remains **“Refused at authorization-server: client_id must match the URL the document was fetched from”**. All caption paints are contained and CSS text is **13px**; desktop presets/input/Send are contained. The obsolete `.console-progress`, `data-outcome=PERMIT`, enumerated long-caption and strict two-element `.console-view` harness assumptions were repaired, not product contracts weakened.

On 375×812 in both themes, document width matches 375px and Send is visible (bottom **647.984375px**) but the initial/Reset teaching preset spans **926.71875–964.71875px**; input spans **660.75–702.75px** on run (page-down is required for its opening state). This retained consumer shell/teaching-structure limitation is measured and left visible in screenshots, not hidden or relabeled a pass.

### Disposable AI Control

`ai-control-promise-aware.log`: **18 states, 210/210 checks PASS**, including fresh correct geometry/evidence assertiveness, main's nested journey disclosure, supplied diagrams and truthful fitting. Both phone themes have **305×369px** measured canvases, **13px** readable actor/subtitle text, corrective nonidentity viewports and `fits:true` for a genuinely contained complete cast; shorter deliberate-height situations retain `fits:false` and panning. Standard evidence/refusal cases retain their disclosed expected refusals.

### Independent review fixes

Review of the integrated candidate found two P2 issues. `suppliedViewport` included `.dk-label` in the fit extent but reserved painted controls only against actors; its collision predicate now applies equally to every measured actor and caption. `EdgeLabels` removed unlabeled items from the route-geometry input; it now retains every painted route for collision scoring while still rendering only captions with text. Both have focused regressions: a caption crossing an unlabeled straight painted segment must move, and a caption wholly over the open legend must be brought clear along with the existing actors. No assertion was weakened. The final browser matrices, full suites and exact cumulative review rerun on these bytes.

### Publication and readiness

The implementation, cumulative `main` merges and evidence will be committed and normally pushed, never rebased or force-pushed. Independent review must be of the exact final cumulative diff, not an uncommitted or older candidate. #1309 remains **draft and unmerged** until that review and green exact-head CI complete. No live tenant/Real calls, deployments, credentials, other labs’ processes/containers, original Poppy/consumer worktree edits or additional submodule-pointer advances are part of verification.
