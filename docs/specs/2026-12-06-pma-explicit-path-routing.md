# PMA explicit shared-proxy path routing

**Tier:** 2  **Owner:** Curtis Muir  **Status:** merged and canonically deployed; scoped routing verification green. Intermittent genuine Real-agent 502 and broad shared-suite timeout remain open.

## Goal
Serve `https://local.ping-devops.com:8443/privilege-model-armor-lab/api/health` from PMA instead of the Shelf, independently of the request's cookie or Referer. Keep the lab's direct Docker origin and its native server `/api` routes unchanged.

## Acceptance criteria
1. The failing pre-change result is `200 text/html` containing `<title>Demo Shelf</title>` for a cold explicit PMA health request.
2. After the PMA-only prefix route is loaded, the same request returns `200 application/json` with `schema: "demo-health/1"` and PMA's demo id.
3. `test/lab-proxy-pma.test.mjs` fails without the prefix route and passes with it; `shared/lab-proxy/check-config.sh` passes.
4. Direct Docker and isolated explicit-proxy browser requests retain native `/api` and explicit `/privilege-model-armor-lab/api` paths respectively, without duplication.

## Unhappy paths
- A request without cookie or Referer must still select PMA when its path explicitly names PMA.
- Applying a ConfigMap change without updating the running proxy does not prove serving behavior; record that limitation.
- DNS failures, a stopped lab, or unrelated labs' failures remain named failures, not Mock results.

## Out of scope
The pinned TopMenu's bare `/api/shelf` lookup, shared cookie/Referer priority, other labs' routes, tenant configuration, and general historic 502/DNS root causes.

## Protected / must not break
PMA's healthy container, native Express routes, browser scheme/host forwarding, cookie/Referer fallback, and other lab entries.

## Verification plan
Static red/green regression, config check, and content-identical isolated runtime validation are done. Full isolated proxy results: cold health `200 application/json` with `schema: "demo-health/1"` and PMA's id; story query preserved; disposable corrected-Mock browser reset/workspace checks and 375px wrapping passed. The independent static reviewer found no defect and requires exactly this runtime evidence. The canonical proxy still mounts shared `main`; it has not loaded this branch. Canonical merge/reload is a separately coordinated rollout, not implied by isolated verification. The remote injected-429 Real observation and rollback were separately authorized and completed; this proxy branch did not change remote state. On current-main `fix/pma-explicit-routing`, the regression failed 1/2 without the location and passed 2/2 with it; `check-config.sh` passed. Content is copied only from the independently reviewed isolation worktree; no unrelated shared-proxy WIP or stale PMA submodule pin is included. An independent current-main release review of all three of these files and the three frontend files found no defect; it retained the distinction between static/local and canonical runtime evidence. Meta and PMA whole-repo secret scans found no leaks. CI status: proxy config and focused red/green tests pass locally; the broad shared suite ran 655 tests plus one skip while its slow rollout-palette child was interrupted after about six minutes (counted as a failure, not a pass) and that file was then rerun separately; it timed out after 300 seconds with no individual pass/fail result and `Promise resolution is still pending` (`rollout-palette-clean.log`). Do not describe the interrupted parent or separate rerun as all-green. Immediately before publication, this commit was rebased onto then-current origin/main `45664f1`; the focused proxy test again passed 2/2 and the config guard passed.

## Canonical deployment evidence — 2026-12-06
- Merged as shared [#1024](https://github.com/curtismu7/AI-DEMO-Standalone/pull/1024), merge `3b22a0e9`; the merged PMA submodule pin is [#1028](https://github.com/curtismu7/AI-DEMO-Standalone/pull/1028), merge `dd7973d`. Lab [#22](https://github.com/curtismu7/privilege-model-armor-LAB/pull/22) merged at `aa84bc9`. LMDB cleanup was independently merged in AI-DEMO2 [#3758](https://github.com/curtismu7/AI-DEMO2/pull/3758), `a215cbd`.
- PMA was rebuilt locally (no Air) from the exact merged `aa84bc9` detached worktree `privilege-model-armor-LAB-wt/deploy-aa84bc9`, preserving the existing private `.env` byte-for-byte at mode 600. Running image `sha256:a5b7068e2eb6e7f87c9f34f3b0677c942daca67eb7db1bd19f3b1aacc9d544b6` is healthy; the pre-deployment image is tagged `privilege-model-armor-lab-privilege-model-armor-lab:before-aa84bc9`. The isolated deployment worktree stays because the Compose labels reference it.
- `shared/lab-proxy/check-config.sh` passed; `reload.sh` recreated the canonical proxy and reattached its networks, then exited 1 on unrelated `privilege-demo` 502/DNS. Do not attribute that failure to PMA. Shelf `/api/health` remains 200 JSON.
- Canonical `/privilege-model-armor-lab/api/health` returns 200 `application/json`, `schema: "demo-health/1"`, PMA's id. A fresh cross-lab request carrying `Cookie: lab=privilege-kill-switch-demo` and the kill-switch page as Referer also returned PMA JSON. Direct Docker `http://127.0.0.1:7846/api/health` still returns native PMA JSON 200.
- In the canonical Real browser UI, all `web/src/api.js` calls observed used exactly one PMA prefix. Genuine `/api/agent` explanatory requests returned 200 and validated Real responses; a later genuine agent request returned HTTP 502 with no JSON body. A genuine Inspector `/api/run` subsequently returned 200 without a UI error. The intermittent 502 remains an observed failure with no claimed quota/DNS/root-cause attribution; no Mock substitution or application retry was introduced.
- Busy accessibility was verified while a browser route briefly delayed a genuine agent request: send exposed `aria-disabled="true"`, Clear chat was disabled, Reset was still enabled, the live status announced the busy condition, and the unsent draft stayed editable. Separately, an injected reset 503 (synthetic browser fixture, not upstream evidence) preserved the unsent draft and reported `injected_reset_failure` with HTTP 503; the following genuine reset returned 200, and both request bodies were exactly `{}`.
- Final canonical local structural checks passed 6/6: synthetic refused-reset retention, subsequent genuine reset, independent workspace IDs/reset isolation, desktop overflow, 375px overflow and native direct Docker Real API. Desktop and 375px screenshots were inspected; both document widths equalled their viewport widths. All Playwright routes were removed at their context/browser close.
- The pinned TopMenu independently requests bare `/api/shelf` (observed 200); that remains out of scope, not evidence that PMA API calls are unprefixed. The earlier shared broad suite's `rollout-palette` separate rerun timed out after 300 seconds; this closeout does not claim whole-repo green.
