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

### `main` `c48e81c8` (ordinary merge from `76ca4092`)

The final current-main merge retained all scoped fitting/caption/Reset behavior alongside the newly inherited compact promise header, evidence and floating-dialog changes. Canonical/Mock pairs are byte-identical and generated pins reflect their actual bytes. The previous evidence manifest omitted the newly inherited `fixtures.test.jsx`; the root gate caught that omission and its hash was added without dropping the test. This merge does not change the inherited PingAir pointer.

## Verification evidence

**Current status: final working-tree behavior verified locally; publication, cumulative review and exact-head CI pending.** All consumer matrices use disposable production builds synchronized to the working-tree canonical files, with Mock/stubbed execution only. Exact committed-head evidence supersedes these working-tree results after the ordinary merge commit.

### Local gates before exact-head publication

- Canonical Console: **321/321 PASS**. Focused agent-run, diagram-kit, evidence, floating-dialog, mock-adapter and mirror suites: **229/229 PASS**. Full Mock production suite: **51 files / 1,487 PASS / 1 intentional SKIP**. Production builds succeeded for Mock and the three disposable consumers.
- Canonical/Mock mirrors and their manifests are byte-synchronized; `scripts/check-pins.sh` passed. An earlier root-only run passed **665/666 with 1 optional Python-Playwright skip**. The later complete Air root-plus-scripts run initially returned **816 PASS / 3 optional-dependency SKIP / 4 FAIL**. Three were invalid Air CommonJS-parent module contexts for canonical ESM packages; the temporary harness now supplies its own root `type:module`. The fourth caught a genuine agent-standard fixture omission: the coherent-kit snapshot omitted current `top-menu`, causing unrelated `27.kit`/`27.cursor` failures. Adding that dependency exposed the stale checker assumption that only `ConsumerViews` owns the kit ShellBar; current `ConsoleViews` does too. Criterion 28 now recognizes either kit-owned view, with negative checks retained for `ConsumerViews` as a Console substitute and for an explicit duplicate bar beside either kit-owned view. The fixture and checker corrections retain red→green regression coverage and pass syntax checks. The three targeted cases are **3/3 PASS**; the complete Air root-plus-scripts gate before independent-review rework was **860 PASS / 0 FAIL / 3 optional-dependency SKIP (863 tests)**. The reviewer then caught a false duplicate-bar result for supported `ConsoleViews externalHeader`. The added regression is red on the prior checker with that exact result and distinguishes an explicit external header from `externalHeader={false}`; its focused cases now pass **3/3** with hashes verified between the working and Air copies, and its replacement complete gate passes **860 PASS / 0 FAIL / 3 optional-dependency SKIP (863 tests)**. Focused source review reports no actionable P0–P3; full committed-diff review and fresh exact-head CI remain required. The unrelated uncommitted `ConsoleFrame` signature edit observed during this repair was saved outside the repository and is not part of the change. A separate local agent-standard run was stopped as redundant, not counted as evidence.
- The focused viewport tests separate transaction completion from route `data-fit`. A pannable oversized route completes its viewport transaction while retaining `data-fit=false`; its actors and all captions must stay readable, contained and clear of painted controls. The Poppy phone fixture now models the production canvas and its actual top-right Fit reservation, rather than inventing an outside guide control as an in-pane blocker.
- Populated live Poppy participates in measured desktop sizing, without changing the 240px default or 160px visitor override floor. The agent-standard fixture represents one working-tree kit snapshot and regenerates its matching pin; no checker criterion or enforced-list rule is disabled.
- `git diff --check`, cached diff check and unresolved-conflict checks are clean. Shell parsing, lab-proxy configuration, enforced token-decode policy and AI-attribution checks passed. Gitleaks scanned 2,310 commits / 17.61 MB and found no leaks.
- All `main` integrations are ordinary merges; the last merge from `76ca4092` to `c48e81c8` remains open pending final evidence. No original Poppy or consumer worktree is modified.

### Console Mock browser acceptance

The final production matrix passed **110/110 checks** at 1600×1000, 1440×900 and 390×844 in light/dark. It exercised initial, populated and Reset states; readable actor/caption text; truthful fitted/pannable routes; painted containment; captions clear of other routes and controls; visitor height; and visible, hittable input/Send. Desktop and phone light/dark screenshots were inspected. No page errors occurred.

### Disposable Poppy from integrated production bytes

The final disposable production matrix passed **103/103 checks** across all six desktop/phone light/dark cases, including initial/run/Reset, actor/subtitle/caption text floors, painted containment, unrelated-caption routes, visitor height and composer visibility. It ran with `MODE=mock`, reported `hosted:true`, `simulated:true`, `source:"mock"` and `realAvailable:false`, and made no external requests. Desktop and phone screenshots were inspected. Route containment remains distinct from the mandatory actor/caption containment.

### Disposable CIMD: current status semantics and measured phone containment

The synchronized final production matrix completed all six initial/run/Reset viewport/theme states with `phoneFailures: []`. Assertions cover current complete/refusal semantics and detailed evidence, 18 operations and the supplied route, Reset/activity clearing, 160px visitor floor, and input/Send containment. Desktop and phone screenshots were inspected; long teaching captions retain their intended internal scrolling rather than reduced font sizes.

### Disposable AI Control

The final synchronized production matrix passed **228/228 checks across 18 states**. Light/dark desktop/phone initial/run/Reset screenshots were inspected. The phone approval card and composer remain visible; long approval captions retain their bounded internal scrolling.

### Candidate geometry regressions

The focused live fitting tests separate the viewport write's completion from complete-route `data-fit`; ordinary text and captions stay at least 13px, with only Poppy's actor names allowed down to 10px. The phone fixture uses real painted control elements, a valid 320px-wide pane and deterministic browser-derived actor/caption/path geometry. An oversized route may remain pannable; the complete painted cast may not be discarded.

### Independent review fixes

Review of the integrated candidate found two P2 issues. `suppliedViewport` included `.dk-label` in the fit extent but reserved painted controls only against actors; its collision predicate now applies equally to every measured actor and caption. `EdgeLabels` removed unlabeled items from the route-geometry input; it now retains every painted route for collision scoring while still rendering only captions with text. Both have focused regressions: a caption crossing an unlabeled straight painted segment must move, and a caption wholly over the open legend must be brought clear along with the existing actors. No assertion was weakened. The final browser matrices, full suites and exact cumulative review rerun on these bytes.

### Publication and readiness

The implementation, cumulative `main` merges and evidence will be committed and normally pushed, never rebased or force-pushed. Independent review must be of the exact final cumulative diff, not an uncommitted or older candidate. #1309 remains **draft and unmerged** until that review and green exact-head CI complete. No live tenant/Real calls, deployments, credentials, other labs’ processes/containers, original Poppy/consumer worktree edits or additional submodule-pointer advances are part of verification.
