# Run observability: compact table on a narrow panel spec

**Status:** built   **Owner:** Curtis

## Goal
On a panel 900px wide or less, "What each layer logged for this run" stacked every log row into a tall card of six labelled fields. That
was too wordy to scan. A narrow panel now shows a compact table; a click on a line shows its details.

## Acceptance criteria (each one a runnable check)
1. Narrow panel (data-narrow="true"): the table has three columns, Time, Layer, Result. Time is the clock to the second (a dash for a row
   with no time); Result holds the outcome chip, the origin chip and the honesty tags (UNVERIFIED shape, time window, multi-line entry). Test: "a narrow panel is a compact table".
2. A click anywhere on a line opens a detail row under it (Product, Message, full timestamp, tags, then the existing Detail JSON); a second
   click closes it. The Time button is the keyboard path: Enter toggles it, `aria-expanded` and `aria-controls` follow the open state, and its
   accessible name holds the full timestamp and the layer. Tests: the compact test, "a click on the Time button opens the line once".
3. The narrow table stays a native table: no ARIA roles are added (the old card layout needed them because CSS turned the table into blocks).
4. A wide panel is unchanged: six columns, same content. Only addition: the whole line is clickable there too.
5. Browser: 375 and 1280 wide, light and dark, no sideways scroll in the panel, no console errors.

## Unhappy paths
- Row with no time: dash in the table, "no timestamp" in the details.
- Long layer names ("Resource server", "Agent gateway") wrap at spaces, never mid-word; chips never overflow the panel.
- Selecting text on a line to copy it: does not toggle the line.
- Panel resized across 900px after mount: switches between the 3- and 6-column tables (existing resize tests, updated).

## Out of scope
Re-vendoring into labs other than verify-transactions-LAB (later, per the owner); changing the lanes, chain or summary.

## Verification plan
Shared tests run inside verify-transactions-LAB (39/39; the four narrow tests fail against the old component); the full lab suite and build;
Playwright at 375/1280 light/dark against the worktree build in Mock; independent review of both diffs; the owner says go before merge.
