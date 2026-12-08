# Phone/overflow sheet exposes the mode control

**Owner:** curtismu7. **Tier:** 2. **Status:** implementation verified; independent review pending. **Date:** 2026-12-07.

## What and for whom

A phone or overflow-shell user needs the same controlled Mock/Real selector as the main ShellBar. The current sheet omits Mode when CSS moves the bar's other tools out of view.

## Acceptance criteria

- With nav present, Mode is the first tool after nav and before Demo | Story (catalogue T1 then T2).
- The controlled `mode.value` chooses the pressed state and `mode.onChange` receives requests; the current mode is not resent.
- Unavailable Real retains `aria-disabled`, its plain-text tooltip and refusal to request a switch.
- TopMenu's reference mock is the identical component and the shared pin is regenerated.

## Unhappy paths

- Real unavailable: no mode POST is initiated; a separate app-provided setup action stays visible after Reset in the sheet's tools.
- No mode prop: the sheet adds no Mode group.
- Repeated mode clicks: only a change invokes `onChange`.

## Out of scope

No lab integration, deployment, provider or tenant behavior, CSS changes, other catalogue/control changes or merges. Consuming labs re-vendor exact canonical bytes in their own PRs.

## Verification

- Before the component change, two new reference tests fail: missing `sheet-mode-seg` and missing `sheet-mode-real` (25/27 pass).
- After: focused sheet suite 27/27; all five reference TopMenu suites 54/54.
- Independent exact-diff review is required before the canonical PR can advance.
- The 2026-12-06 standard's always-in-bar Mode placement is explicitly superseded by this repair; its sheet order, layout steps, owner-answer wording and reference mock are updated in the same diff.
