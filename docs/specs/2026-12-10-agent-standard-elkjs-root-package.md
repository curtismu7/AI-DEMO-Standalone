# Agent-standard root elkjs package fallback spec

**Status:** draft **Owner:** curtismu7 **Tier:** 2

## Goal
Make `check-agent-standard.mjs` row `26.elkjs` recognize an exact elkjs 0.12.2 pin in a single-package lab's root `package.json`, while preserving existing behavior for labs with `web/package.json`.

## Acceptance criteria
1. A root-only fixture with `"elkjs": "0.12.2"` passes; its message and `where` name `package.json`.
2. A root-only fixture with another version fails; its message and `where` name `package.json`.
3. When `web/package.json` exists it is used exclusively, including when a root package also exists; its message and `where` name `web/package.json`.
4. With neither package file, the row fails and names attempted fallback `package.json`.
5. Focused `node --test test/agent-standard.test.mjs` and full `node --test test/*.test.mjs` pass after the red-first regression evidence.
6. Running against `/Users/cmuir/Development/ai-control-LAB-build-wt/ai-control-build` reports `26.elkjs` PASS against its root `package.json`.

## Unhappy paths
- A missing selected package, unreadable package, or invalid JSON produces the existing FAIL behavior and names the selected path.
- A wrong, ranged, or missing elkjs version in `web/package.json` must not fall through to a valid root pin.
- No code imports or executes package content; checking remains read-only JSON parsing.

## Out of scope
All other criteria, notice rules, version requirements, labs, dependencies, lockfiles, deployment, and shared kit code. No merge is authorized.

## Protected / must not break
Existing web-first precedence, exact `0.12.2` matching and dev/regular dependency merge order remain unchanged. Do not touch `shared/agent-run` or any vendored files.

## Verification plan
Add all four regression cases before implementation and record their failure. Run both Node suites with Air first; `air-test` exits 2 because this repository has no root package manifest, so use local sequential Node runs. Save the exact diff for independent opencode review, run the real lab checker read-only, then commit as curtismu7, publish a draft PR and mark ready only after exact-head CI is green. No browser or Real check applies because no app flow changes.
