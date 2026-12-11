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

## Verification evidence

Pending merged implementation and measurement. The prior six-case Poppy repair evidence and #1274's very recent focused checks are historical, not acceptance of the integrated result.
