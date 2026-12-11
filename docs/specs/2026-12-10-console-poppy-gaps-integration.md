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

The branch already carried a `standalone/pingair-airline-LAB` pointer difference. This integration neither advanced nor reset that inherited pointer; no additional submodule change is included in the final implementation commit.

## Verification evidence

The results below are historical for this integration. Reconciliation is still in progress, and the full suite, browser matrices and disposable-consumer evidence must all be regenerated from the response stable bytes. Do not cite this section as acceptance until those reruns are recorded here.

This section is updated from executed commands, not inferred from earlier PR heads. Historical Poppy, CIMD and AI Control results are not treated as acceptance of this integration.

### Local gates before exact-head publication

- Mock behavior suite and production build passed with **51 files / 1,391 tests** and Vite 590 modules, exit 0, before the independent-review fixes below. Both are rerun against the final review-fixed sources. Air was not available: `air-test` returned exit 3 for load 72.50 on 10 cores, so heavy jobs ran sequentially under the permitted local fallback.
- Final-source shared Node suite: **386/386 pass**. The root/script run includes one observed pin failure caused by a manifest generated before the source mirror refresh; regenerated pins and a clean rerun are required. Earlier root/super-root invocations picked up unintended sibling workspaces, producing unrelated React setup failures; only the repository's configured test commands count as evidence. A nonexistent security/script invocation was likewise a harness error, not a repository result.
- Canonical/Mock `agent-run` and `diagram-kit` trees are byte-identical; all manifest entries verify in both trees. Shell parsing, branch-history Gitleaks (20 commits, no leaks), no-AI-attribution, token-decode, lab-proxy and drift guards pass. The host-only regex check reports skipped labs without checkouts; exact-head CI owns the checkout-requiring variants.

### Console Mock browser acceptance

The final-source production Console Mock acceptance (`mock-final-merged-v2.log`) completed **98/98 checks** over light/dark at 1600×1000, 1440×900 and 390×844. Actor names, captions, routes and controls are contained and collision-free; fitting is honest; the composer remains visible; no external requests occur. Height persistence measured **160 → 160 → 160** through Home, reload and Reset. Initial and populated screenshots were inspected. It will be repeated after the two independent-review caption fixes before publication.

### Disposable Poppy from integrated production bytes

`integrated-poppy` contains upstream Poppy plus only the prescribed wiring and final shared `agent-run`/`diagram-kit` bytes. It runs with no `.env`; `/api/info` reports `source: "mock"` and `realAvailable: false`. Harness assertions compare its key source files to final canonical bytes. Full-page and first-viewport screenshots were inspected for all six viewport/theme cases.

Final production matrix (`poppy-production-final-v2.log`): **85 checks logged, 85 passed, no harness errors**. Desktop and phone light/dark initial/run screenshots were inspected. Minimum effective actor-name font is never below 10px: initial values 14 (desktop), 12.945452 (390px light) and 12.922936 (390px dark); populated values 10.274964 (desktop) and 13 (both phone themes). All actor/caption/painted-route bounds, route-crossing, collision, control and composer checks pass. Mock-only/no-external-request checks pass. Visitor height stays 160px through Home → reload → Reset.

### Disposable CIMD: measured, including still-true limitations

Desktop light/dark runs are Mock-only and locally looped through its own teaching server, with no tenant configuration. Both desktop sizes draw one corridor (`hdefault-0`) and one complete readable caption: **“18 operations · steps 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18”**. The overall run is complete/PERMIT while the expected individual refusal remains: `client_id must match the URL the document was fetched from`. Desktop initial presets are contained (bottom 652.47 at 1600×1000; 668.88 at 1440×900), so the old duplicate/overlapping route and truncated-caption symptoms do not recur.

At 375×812, all initial/run/Reset measurements report **425px document width in a 375px viewport**. Initial preset bottom is **1176.83px** and Send bottom **1084.09px**, outside the 812px first viewport. In each phone theme the full caption is present but starts **2.8125px above** its canvas (top 909.203125, canvas top 912.015625). These are retained consumer/phone-layout limitations, not acceptance passes and not hidden by relaxing strict desktop geometry.

### Disposable AI Control: measured, including still-true limitations

The final integrated disposable matrix has **18 states, 154 checks: 140 pass, 14 fail**, with screenshots and per-state geometry retained. At 1440px the actor name is 12.999994px effective but its subtitle is **12.071423px** (zoom 0.928571): the 13px assertion correctly fails on the subtitle, not a floating-point issue in the name. At 1600×1000 after a run, input bottom and Send bottom are **1052.5px**; at 375×812 the initial preset bottom is **1285.45px**. These failures remain visible in the evidence and are outside the scoped Poppy repair. Actor/caption containment and six-actor desktop checks that ran are recorded; this is not a blanket AI Control acceptance.

### Independent review fixes

Review of the integrated candidate found two P2 issues. `suppliedViewport` included `.dk-label` in the fit extent but reserved painted controls only against actors; its collision predicate now applies equally to every measured actor and caption. `EdgeLabels` removed unlabeled items from the route-geometry input; it now retains every painted route for collision scoring while still rendering only captions with text. Both have focused regressions: a caption crossing an unlabeled straight painted segment must move, and a caption wholly over the open legend must be brought clear along with the existing actors. No assertion was weakened. The final browser matrices, full suites and exact cumulative review rerun on these bytes.

### Publication and readiness

The implementation, cumulative `main` merges and evidence will be committed and normally pushed, never rebased or force-pushed. Independent review must be of the exact final cumulative diff, not an uncommitted or older candidate. #1309 remains **draft and unmerged** until that review and green exact-head CI complete. No live tenant/Real calls, deployments, credentials, other labs’ processes/containers, original Poppy/consumer worktree edits or additional submodule-pointer advances are part of verification.
