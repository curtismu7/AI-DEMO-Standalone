# Console first-screen and four-column regression

**Status:** Tier 2 implementation  
**Owner request:** 2026-12-10  
**Scope:** canonical shared Console kit, its mirror, browser regression checker and documentation; no lab CSS, live Real, tenant, deployment, pin PR or merge.

## What and for whom

Correct the shared Console for every adopting lab. A first-time visitor must be able to read the request-flow introduction and send a chat without first scrolling, at desktop and phone sizes. On desktop the four working panels must be usable rather than sacrificing Chat to oversized evidence tracks.

## Acceptance criteria

1. On a clean browser profile at 1280×800 and 375×812, the complete composer input and Send are inside the initial viewport, with no document horizontal overflow. Preserve 240px desktop / 200px phone diagram defaults and narrow-screen Chat-before-secondary-panel order.
2. At unsaved 1280, 1600 and 2400px widths, Preset prompts is 260px, Chat is at least 300px, Agent activity and Token chain retain usable tracks, and no panel extends beyond the Console or viewport. The nominal unsaved Chat : Activity : Tokens ratio is 2 : 3 : 2 whenever the 300px Chat floor does not constrain the tracks; that floor takes priority at 1280px. Existing manual resizing stays available; visitor-saved sizes remain authoritative.
3. The working columns fill available first-screen height without imposing a 900px default ceiling; short screens use their sensible minimum. Existing collapse, Reset and Details behavior remain intact.
4. Light/Dark toggling changes the rendered Console theme and preserves the first-screen geometry.
5. A canonical real-Chromium checker asserts all four regression classes (Send, horizontal clipping, Chat minimum, theme). The same checker fails against `origin/main` and passes with the repair. CI installs Chromium and runs that checker; it does not silently skip missing-browser failures.
6. Full mock component/build and repository gates pass. Fresh screenshots are saved in `$TMPDIR` and visually inspected. An opencode reviewer reviews the exact committed diff; CI is green on that exact head. One ready, unmerged PR reports real counts and downstream re-vendor requirements.

## Unhappy paths

- An empty run must not borrow vertical room from the composer for an empty transcript.
- Extra header/introduction content must not hide Send below the fold.
- Phone panels stack in reading order without fixed tracks clipping their content.
- Resized evidence cannot squeeze Chat below its draggable 240px minimum; the default minimum remains 300px.
- Missing Playwright/Chromium is an explicit checker failure, never a passing skip.
- No network or tenant is needed: browser checks use the canonical offline Mock fixture.

## Out of scope

No new product surface, diagram redesign, unrelated kit behavior, fleet re-vendor or deployment, and no changes to another branch's proposed width implementation. No new runtime dependency in shipped labs; the existing Python Playwright toolchain drives the checker.

## Verification plan

First commit the spec and red browser checker and run it against the unmodified base, preserving its failure output. Then implement the smallest canonical layout change, synchronize the existing mirror/hashes, rerun focused and full suites on the Air (documenting any exit-3 fallback), and record browser geometry/screenshots for required widths and themes. Publish a draft only after implementation, mark ready after independent review and exact-head green CI; never merge.
