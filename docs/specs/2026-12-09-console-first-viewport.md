# Console first viewport spec

**Status:** agreed (owner, 2026-12-09) · **Owner:** curtismu7

## Goal

The request flow explains the agent without consuming the starting viewport. Compact actor boxes and the default diagram/introduction leave the actual Chat prompt and Send button visible on first load. Use available width for readable labels rather than shrinking a graph to tiny text.

## Acceptance criteria (each one a runnable check)

1. Shared `ConsoleViews` defaults to a 120 px diagram canvas on desktop and phone; existing visitor height choices are retained and keyboard/pointer resizing spans 120–720 px.
2. The required title, summary, four numbered steps and Understand the APIs remain. Desktop introduction uses two rows and no duplicate rendering; phone keeps the four numbered headings in a compact wrap while their explanations remain available in compact two-column cards with all explanations visible. This requires no disclosure clicks, preserves the native reading and focus order, and keeps all four explanations in the accessibility tree. The first-viewport acceptance is binding before a run and after Reset in both light and dark.
3. Desktop six-actor supplied graphs use three columns at 240 px spacing with 88 px row pitch. Explicit compact-phone supplied graphs use three columns at 100 px pitch and 96 px row pitch, keeping all six labels separated. Measured phone actor names are at least 10 px after fitting (0.85 zoom floor) and painted actor cards cannot overlap. The supplied graph's content-bearing labels are part of its refit transaction key. Below the readable fit floor the UI reports `data-fit="false"` rather than claiming success or reducing text further. A 160 px reduced graph can honestly report that failure; acceptance restores the normal 200 px height afterward. Long supplied subtitles use lab data to reduce verbose role copy without concatenating lines.
4. Meridian opens with the heading, four readable guide explanations, six actors, idle explanation, whole Chat composer and Send inside the initial 1600×1000 viewport and the initial 375×812 viewport, in light and dark, with scroll offset zero. Compact desktop uses 2×2 guide cards with a 6px row gap; ≥1550px uses all four in one row beside the API guide. The supplied graph remains at its standard 120px default height. Its retained-run notice is one compact phone line with 4px/8px padding, bounded Chat uses 200–320px height with local transcript scrolling, and the lab-owned external phone ShellBar retains its menu while hiding redundant brand/nav chrome. The phone simulation disclosure stays visible in a compact flex layout. Remove obsolete 400/360px diagram minima and duplicate nested Console padding. Do not resize a visitor's retained diagram preference.
5. Browser proof checks initial empty state, a complete run, a refusal and Console→Show details→the same evidence. Actor names remain legible and within the canvas; each visible actor has its own width and no overlapping subtitle text. Step through keeps all seven editable hops and raw educational tokens. Mock and stubbed Real remain truthful.
6. Tests fail against the preceding height/layout and text wiring. Run canonical and Meridian local gates, real Chromium geometry/screenshots, and an independent exact-diff review before publishing. Merge and local deployment were authorized separately by the owner on 2026-12-09, after this spec was agreed.

## Unhappy paths (each needs a check too)

- Empty state: retains actors/paths and no invented evidence; no canvas overflow.
- The compact Console never auto-scrolls the document through the AgentColumn's legacy sticky-dock `keepInWindow`. Transcript scrolling remains local; preserve that page-follow behavior only in the tall non-Console layout. Reset returns the same mounted Console to scroll offset zero.
- Visitor resizes/drags boxes: no automatic shrink or overwritten position/height on a later run.
- Long actor names and subtitles: wrap within the actor, list roles with visible separators, no horizontal page overflow.
- Refusal: only reported refusals change the diagram/evidence; smaller layout does not discard steps.
- Phone menu/keyboard: all four journey explanations remain visible and Show details remains accessible; no focus trap or reading-order inversion.
- Resolved non-2xx Reset preserves the existing draft, completed evidence and announcement. A failed in-flight Reset releases the turn as cancelled so a new prompt can start; Step through shows the same reset error. Once Reset succeeds, an unavailable catalog refresh leaves all three views reset and must not falsely claim evidence preservation.

## Out of scope

No new UI/workbench, conversion of Details, live tenants, unrelated token/evidence work, fleet source edits, or submodule pin. Deployment and merge are authorized only for the two scoped PRs and the Mock-mode local Docker compose deployment on existing port 7720, per the separate owner authorization on 2026-12-09. Other labs adopt the merged standard through their own reviewed re-vendor.

## Protected / must not break

The single mounted agent/draft/run across Console and Details, redacted Console/Details, editable seven-hop Step through, Mock/stubbed Real behavior, run observability, gateway traces, resizable diagram, Reset and selector accessibility.

## Verification plan

Focused shared and consumer regressions; full gates; real Chromium at 1600×1000 and 375×812 light/dark with measured prompt/Send/actor geometry and inspected screenshots; independent exact-diff review of the canonical and consumer commits. Publication is allowed for separate draft PRs; merge/deployment requires later owner authorization.
