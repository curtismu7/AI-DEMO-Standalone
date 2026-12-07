# One page-scroll gesture for every page: spec

**Status:** draft   **Owner:** curtismu7   **Tier:** 2 (a shared kit every lab vendors)

## Goal
On 2026-12-06 two different gestures were built for the same both-buttons press. On agent-run pages, holding left then right and **dragging** scrolls the page (`shared/agent-run/rightDragScroll.js`, criterion 26). On diagram-studio, holding both buttons and turning the **wheel** scrolls the page (diagram-studio-LAB #49, `shared/STANDALONE-UI-PATTERNS.md` §8h).
The owner chose one shared gesture for all pages (2026-12-06): **hold left, then right; dragging or turning the wheel scrolls the page.** It lives in `shared/top-menu`, which every final-UI page already vendors, so any page with the header gets it.

## Acceptance criteria
1. `shared/top-menu/pageScroll.js` exports `installPageScroll()`. `TopMenu` installs it once when it mounts and removes it when it unmounts.
2. With the chord held (left down, then right), a drag scrolls the page with the pointer, as today.
3. With the chord held, a wheel event scrolls the page (or `.fullscreen--fixed` when a panel is full screen) by its `deltaY`/`deltaX`. Line-mode deltas count as 16 px a line and page-mode deltas as the scroller's height. The event never reaches a listener below the window: React Flow does not zoom or pan, and a sequence canvas does not pan. Its default action is cancelled, so an inner panel does not scroll too.
4. A wheel and a drag in the same chord add up; the next move does not snap the page back.
5. Without the chord, the wheel is untouched: React Flow zooms and inner panels scroll as before.
6. A lone right press still opens the browser menu, Ctrl+click on macOS still opens it, and the menu is held back only while the chord is on or just after it. This is unchanged.
7. Calling `installPageScroll()` twice (TopMenu and AgentRunLayout on one page) handles each event once. The listeners go only when the last installer is removed.
8. `shared/agent-run/rightDragScroll.js` becomes a one-line re-export of `installPageScroll` as `installRightDragScroll`. The existing chord tests in `evidenceFive.test.jsx` pass unchanged.
9. The cursor rule (`html.rds-armed`, `html.rds-dragging`) is in `top-menu.css`, so header-only pages show it too. It is the one standard cursor, `shared/top-menu/page-scroll-cursor.svg`: four arrows (owner 2026-12-06), byte-equal in every sheet that styles the chord (test).
10. Pins: `shared/top-menu/top-menu.sha256` and `shared/agent-run/agent-run.sha256` are re-pinned, and so are their `agent-ui-mocks` copies. Each copy matches its own pin. `pageScroll.js`, `TopMenu.jsx` and `rightDragScroll.js` are byte-equal in both places; the mocks `top-menu.css` differs from shared on purpose (it lacks the 2026-12-05 Vertical-picker block), so it is not byte-equal.
11. Docs: final UI standard criterion 27 with a change-log line; §8h rewritten as a dated correction that names what it replaces; `docs/TWO-BUTTON-SCROLL-RECIPE.md` points at the shared helper; the sweep handoff's recipe and tests list the gesture; the top-menu README gets a row.
12. Review fixes (2026-12-06): the wheel listener exists only while the chord is held; a wheel turn re-anchors the drag on the clamped scroll position (no dead zone); `scripts/revendor-all.mjs` BLOCKS a lab whose new copy imports a file the lab lacks.

## Unhappy paths
- **Right pressed first (Chrome on macOS opens the menu on the right press):** no chord, normal menu. Test: a right-only `mousedown` then `contextmenu` is not prevented.
- **Window loses focus mid-chord (alt-tab):** the chord ends and the cursor classes go. Test: `blur` removes `rds-dragging`.
- **One button released mid-chord:** the drag stops and the next wheel is untouched. Test.
- **No scrollable page (single-viewport embed):** `scrollBy` is a no-op, nothing breaks, no special case.
- **Full screen panel:** scrolls the panel, not the page behind it (the existing `scroller()`).
- **Two installs and then one uninstall:** still active. Test.

## Out of scope
- Converting diagram-studio-LAB off its own `useTwoButtonScroll` hook. That is a lab PR after the re-vendor: its hook is removed and the shared one takes over through `TopMenu`.
- The fleet re-vendor. The Agent + Evidence sweep carries it, one PR per lab.
- Removing the duplicate cursor rule from `agent-run.css` (kit round 2 has merged; a follow-up).

## Protected / must not break
- React Flow box drag and pane pan begun before the chord end cleanly.
- The click after a chord is swallowed.
- `TopMenu`'s props and test ids.
- The shared stylesheet pin (`standalone-ui.css` is not touched).
- One primary button per view (no new buttons).

## Verification plan
- Unit: new `shared/top-menu/pageScroll.test.jsx` covering criteria 2–7 and the unhappy paths; the existing `evidenceFive` chord tests; the top-menu and agent-run suites. Run locally if the Air is unreachable, and say so.
- Browser: mock v2 (poppy worktree) with the re-vendored kit in Chromium at 1600×950. Check that a wheel over Topology zooms; that left then right plus the wheel scrolls the page while the diagram transform stays put; that release gives the wheel back; that a lone right press shows the menu; and dark theme. Real-mouse menu behaviour on macOS needs one manual try by the owner, since Playwright cannot show the native menu.
- Review: an independent review of the diff before the owner's "merge N".
