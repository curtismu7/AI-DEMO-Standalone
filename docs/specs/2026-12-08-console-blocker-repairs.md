# Console blocker repairs

**Status:** Tier 2 repairs for draft PR #1162 and the byte-vendored mcp-elicitation-LAB integration. **Scope:** only the three findings from the independent exact-diff review of lab PR #43.

## Acceptance criteria

1. **No missing Classic surface.** When `ConsoleViews` receives no `classic` prop, legacy `classic`, `full` and `consumer` URL values, environment values and remembered values resolve to Console. `?details=1` and remembered Details still work. A lab that supplies `classic` retains its existing behavior; if Classic becomes available after the initial render, the current Console or Details selection and its outer view/story state remain intact until the visitor chooses Classic.
2. **Token wording follows reveal state.** An unfinished run with no revealed token says `No token has been revealed yet.` Only a completed token-free run says `This run carries no tokens.` Empty-run wording remains unchanged.
3. **Parked forms remain operable on a phone.** At 375px, Agent precedes Decision, Chat retains its bounded row, Decision never intercepts the Console form, and the real Submit (accept), Decline and Cancel controls can each be clicked. Long form content scrolls inside the existing agent dock instead of enlarging Chat over Decision.

## Unhappy paths

- Blocked session storage or an invalid query falls back safely to Console.
- A tall form must not suppress or fabricate evidence, change the reveal cursor, or move the conversation to another React owner.
- Desktop and Details/Classic layouts must not inherit the phone grid repair.

## Verification and boundaries

Regression tests cover startup resolution and reveal wording; real Chromium exercises all three form actions at 375px in light and dark and checks geometry and overflow. The existing reviews already reproduce the interception without these fixes. Re-vendor exact shared-kit bytes into the lab, then rerun its complete gates and no-env Docker/browser matrix. No live tenant, merge, deployment or submodule-pin change is in scope.
