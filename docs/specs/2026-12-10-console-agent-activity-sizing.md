# Console Agent activity sizing spec

**Status:** reconciled candidate; resolution and publication verification pending   **Owner:** owner request 2026-12-10

## The four column widths (owner reference, 2026-12-10; replaces the 240px Chat and equal evidence split below)
The Console working row has **four** columns. The owner's reference screenshot is about 265 / 480 / 730 / 500px, measured as 260 / 480 / 720 / 480 on the approximately 1970px working grid. These are reference proportions, not fixed widths for every viewport.
Unsaved defaults: Preset prompts stays a fixed **260px**; Chat, Agent activity and Token chain share the rest **2 : 3 : 2**. Chat starts no narrower than 300px so its type box, Step and Send stay usable, and a visitor can still drag it down to 240px. The default six tracks (four panels and two handles) have no unused fractional gap; an exact saved Chat width restores the established seven-track layout. The Chat splitter's double-click restores 2 : 3 : 2; the evidence splitter's restores 60 / 40. The measured desktop template owns the working tracks even when a host retains obsolete `.console-grid` sizing; the host's compact and phone projections stay unchanged.

## Column height: fill the screen (owner, 2026-12-10)
All four columns reach the bottom of the screen on a wide window with no saved height (console-first standard 29.10). The measured room down to the page's bottom padding wins for unsaved panels, including below the old 300/420px floors and above the old 900px cap. Those values are only pre-layout fallbacks. A saved manual height remains authoritative; manual resizing retains its existing 200–900px bounds.

## Goal
Give the Console working row the four-column proportions of the owner's wide-screen reference, with independently adjustable Chat and evidence columns. Correct this once in the canonical shared kit and re-vendor ID-JAG Runner without changing its run evidence.

## Acceptance criteria
1. At a 1400px-wide Console working grid with no saved sizes, the supplier column remains 260px, Agent activity is the widest of the three working columns, and Chat and Active Tokens are equal.
2. The separator between Chat and Agent activity persists an exact Chat width. The separator between Agent activity and Active Tokens persists their split. Both work by pointer and keyboard, expose accessible values, and do not change the supplier column.
3. Existing valid saved widths win over the new default. Double-click/reset restores the new default rather than retaining an obsolete large default.
4. A short desktop and a stacked phone retain their established minimum reading widths and existing stacked behavior; no horizontal overflow is introduced. The viewport compact boundary is 900px: 900px stacks and disables horizontal resizing, while 901, 1024 and 1100px retain the measured-grid columns when their floors fit. The separate 1100px initial diagram/evidence defaults are unchanged.
5. ID-JAG Runner re-vendors only canonical merged shared-kit bytes with matching pins. Existing supplied routes, passports, reveal gating, refusal precedence and placement tests remain unchanged and green.
6. Chromium inspection of initial and supplied run/refusal states at desktop and phone sizes in light and dark confirms the proportions and both resize interactions without signing in or calling a live PingFederate.
7. A selected Preset prompt follows the final-UI selection standard: `var(--surface-2)` background, `var(--text)` text, bold weight, an `inset 0 -3px 0 var(--accent-line)` underline and a `var(--text)` border. Normal, hover and busy selected states retain this pairing in both themes without changing the accessible selected/disabled semantics or repeat-run behavior.

## Unhappy paths
- Supplied coordinates remain authoritative. When a readable fit is impossible, the bounded canvas scrolls both axes at 1:1 instead of reflowing or shrinking supplied actors. Check the initial graph and run/refusal states in Chromium for non-overlapping actor boxes at desktop widths and two-axis overflow at a narrow width.
- The visible desktop fill is separate from the evidence resize baseline: ordinary evidence retains its 560px baseline (300px on short laptops), while CSS stretches the working columns toward the available viewport height without changing the next keyboard step or the 200–900px saved-height range.
- Invalid or unavailable local storage falls back to the new default and resizing still works for the mounted page.
- A saved Chat width is clamped so both evidence panels retain their minimum widths at narrower sizes. An unsaved row needs a 1024px grid to fit the 260px rail, two separators, the initial 300px Chat and both 220px evidence floors; below that it uses the compact stacking behavior. A saved Chat retains the established 976px seven-track floor. When an evidence minimum already holds a physical boundary, an arrow step toward that boundary stops at its exact rendered ratio; the opposite step starts from that ratio.
- At the six-track/seven-track boundary, an unsaved Chat exposes the maximum of its active layout. Rightward resizing stops rather than saving a smaller track when the incoming third separator would put it above the seven-track maximum. Keyboard and pointer coverage includes 1024, 1030, 1035 and 1036px measured grids.
- Stacked Chat reserves the visible transcript's measured height, with a 96px allowance when its geometry is unavailable; a genuinely zero-height transcript reserves nothing. A pre-message approval suppresses that empty transcript and holds Chat at its 200px floor so intrinsic approval content cannot push Send below the first screen. Otherwise the natural dock participates in the 200–320px measured Chat height. A tall approval/panel scrolls in the remaining dock space and cannot feed its scrollHeight back into Chat sizing. The dock's single intrinsic-content track starts at zero rather than content width: it stays inside Chat even when long content wants a wider box. Send stays inside the bounded card at phone widths and in measured stacked grids on wider viewports.
- Collapsed evidence panels do not expose an enabled split control; expanding restores independent resizing.
- No graph fit, geometry or evidence record is changed merely to adjust the column dimensions.

## Out of scope
- No changes to supplied node/edge data, run revelation or protocol behavior. The deliberate fitting exception preserves supplied geometry with the 1:1 two-axis scroll fallback described above; automatic graph fitting remains otherwise intact.
- No redesign of typography, other colors, panel content, Console/Details navigation or the floating Details agent; the only color change is the selected Preset prompt pairing in criterion 7.
- No live sign-in, Acts 2–4 automation, PingFederate/tenant changes or credentials.
- No fleet-wide re-vendor, unrelated lab restart or changes to other running containers.

## Verification and publication
Canonical shared-kit regression tests, build/tests, browser evidence and an independent exact-diff review precede publication. A separate Runner PR contains only the canonical re-vendor/pins and its verification. Deployment or submodule-pin changes require separate owner authorization; the current running lab remains available meanwhile.
