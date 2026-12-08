# Console kit review fixes

**Status:** agreed; Tier 2 regression repair   **Owner:** demo owner

## Goal
Verify the nine findings against current `origin/main` and correct only reproducible defects in the shared Console/agent-run kit and its supporting diagram-kit API. Keep the persistent agent, evidence behavior and ordinary Details behavior intact.

## Acceptance criteria
1. Non-modal FullScreen renders children directly so `.evcol` remains a direct grid child; only Console modals add `.console-modal__body`.
2. Generic `agent`/`api` actors use the neutral actor registry rather than Poppy-specific labels; a caller-supplied graph retains its labels.
3. `FitOpen` uses a supplied fitting function, and `EdgeLabels` honors a supplied per-item placement while preserving normal automatic placement.
4. A Details fold choice cannot leave Console Chat blank; Console does not erase the saved Details fold preference.
5. A held approval disables preset starts even when `busy` is false; ordinary completed or unheld runs still accept presets.
6. The Ping logo resolves below the lab-proxy `/<lab>/` deployment prefix, not only the host root.
7. Token pop-outs receive `run.expectAct` exactly like ordinary token evidence.
8. Explicit `?details`, `?story=1` and Console query choices outrank `VITE_START_VIEW`; saved choices work without an explicit query.
9. Omitted `prompts`, `shellBar` and `layoutProps` render safe defaults without an exception.
10. For every production repair, its focused regression fails against the original baseline and passes afterward; shared sources and their mock mirror are byte-identical with refreshed hashes.
11. All component suites, repository/shared Node tests, build and CI pass. An independent reviewer reports no outstanding P0–P3 defects. A PR is opened and marked ready only then; it is never merged.

## Unhappy paths
- Missing optional props, saved old/plain view values and absent storage must not crash.
- Popup and route-fit behavior must use recorded/mock evidence only; no live tenant is needed.
- FullScreen keeps the same mounted view and its existing focus-trapping behavior.
- Portrait phone routes retain fitting and labels with no clipped actor cards.
- The dock/Jump-to-latest question gets a real-browser geometry test with tall dock content; remove or alter the desktop cap only if actual clipping reproduces, and record the evidence either way.

## Out of scope
No lab adoption, live-tenant testing, dependency update, deployment, submodule pin update or merge. No unrelated UI redesign or new prompt behavior.

## Protected / must not break
Revealed-only evidence, actor/token semantics, FullScreen focus and inert behavior, Details story and fold preference, normal diagram fitting/labels, desktop/phone layout, recorded Mock and Real behavior.

## Verification plan
Read the actual implementations, add failing tests before each fix, and retain red/green results from current `3b34968d`. Sync `shared/agent-run` and any supporting shared package into `agent-ui-mocks` and regenerate their manifests. Run focused then full suites, Node tests and production build locally and sequentially because the MacBook Air is unavailable. Inspect Chromium geometry and screenshots on a confirmed mock-harness port, including proxy-relative logo resolution and the desktop dock. Obtain an independent current-diff review and wait for CI before marking the PR ready.
