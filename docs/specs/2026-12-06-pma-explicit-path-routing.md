# PMA explicit shared-proxy path routing

**Tier:** 2  **Owner:** Curtis Muir  **Status:** built; isolated browser verified, shared proxy pending.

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
