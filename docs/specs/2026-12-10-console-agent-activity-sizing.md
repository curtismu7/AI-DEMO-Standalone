# Console Agent activity sizing spec

**Status:** verified; `2026-12-10-console-reference-sizing.md` records the remaining height repair   **Owner:** owner request 2026-12-10

The merged Console retains the owner's fixed 260px Preset prompts and **2:3:2** Chat / Agent activity / Token chain shares. The earlier proposed 2.4fr/equal-evidence alternative was not adopted; `main` commit `4d4c75a2` already repaired the squeezed 240px Chat.

## The four column widths (owner reference, 2026-12-10; replaces the 240px Chat and equal evidence split below)
The Console working row has **four** columns. The owner's wide-screen reference is Preset prompts about 265px, Chat 480px, Agent activity 730px, Token chain 500px.
Unsaved defaults: Preset prompts stays a fixed **260px**; Chat, Agent activity and Token chain share the rest **2 : 3 : 2**. Chat starts no narrower than 300px so its type box, Step and Send stay usable, and a visitor can still drag it down to 240px. The Chat splitter's double-click restores 2 : 3 : 2; the evidence splitter's restores 60 / 40.

## Column height: fill the screen (owner, 2026-12-10)
All four columns reach the bottom of the screen on a wide window with no saved height (console-first standard 29.10). The unsaved height is the room down to the page's bottom padding whenever that measured room is positive. The 420px evidence height (300px on short laptops) is a fallback only before the grid has been laid out; neither those nominal values nor the manual 900px saving cap may leave an unintended gap.

## Goal
Give Console visitors a smaller default Agent/Chat column and independently adjustable Agent activity column, matching the narrow-column reference instead of spending most of the working row on the agent window. Correct this once in the canonical shared kit and re-vendor ID-JAG Runner without changing its run evidence.

## Acceptance criteria
1. At a 1400px-wide Console working grid with no saved sizes, the supplier column remains 260px, Agent activity is the widest of the three working columns, and Chat and Active Tokens are equal.
2. The separator between Chat and Agent activity persists an exact Chat width. The separator between Agent activity and Active Tokens persists their split. Both work by pointer and keyboard, expose accessible values, and do not change the supplier column.
3. Existing valid saved widths win over the new default. Double-click/reset restores the new default rather than retaining an obsolete large default.
4. A short desktop and a stacked phone retain their established minimum reading widths and existing stacked behavior; no horizontal overflow is introduced.
5. ID-JAG Runner re-vendors only canonical merged shared-kit bytes with matching pins. Existing supplied routes, passports, reveal gating, refusal precedence and placement tests remain unchanged and green.
6. Chromium inspection of initial and supplied run/refusal states at desktop and phone sizes in light and dark confirms the proportions and both resize interactions without signing in or calling a live PingFederate.

## Unhappy paths
- Invalid or unavailable local storage falls back to the new default and resizing still works for the mounted page.
- A saved Chat width is clamped so both evidence panels retain their minimum widths at narrower sizes.
- Collapsed evidence panels do not expose an enabled split control; expanding restores independent resizing.
- No graph fit, geometry or evidence record is changed merely to adjust the column dimensions.

## Out of scope
- No changes to supplied node/edge data, geometry, graph fitting, run revelation or protocol behavior.
- No redesign of typography, colors, panel content, Console/Details navigation or the floating Details agent.
- No live sign-in, Acts 2–4 automation, PingFederate/tenant changes or credentials.
- No fleet-wide re-vendor, unrelated lab restart or changes to other running containers.

## Verification and publication
Canonical shared-kit regression tests, build/tests, browser evidence and an independent exact-diff review precede publication. A separate Runner PR contains only the canonical re-vendor/pins and its verification. Deployment or submodule-pin changes require separate owner authorization; the current running lab remains available meanwhile.
