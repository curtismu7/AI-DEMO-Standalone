# Sequence Fit width spec

**Status:** proposed (inferred from the reported defect) **Owner:** curtismu7

## Goal

The default Fit view should use the evidence panel's available width, especially for two-lane runs, instead of clustering actors at the left of a mostly empty diagram.

## Acceptance criteria (each one a runnable check)

1. With a measured container wider than the old two-lane drawing, Fit places the lanes near its left and right edges, with equal outer padding, and the SVG fills that container.
2. Narrow containers retain readable text and lane boxes; the diagram scrolls horizontally rather than shrinking below its minimum spacing.
3. Explicit zoom, long labels, later hop revelation and resizing continue to use the existing measured-layout behavior.

## Unhappy paths (each needs a check too)

- A container too narrow for the lanes keeps the minimum spacing and overflows horizontally.
- A wide container does not truncate labels or actor controls.
- A container with no useful ResizeObserver measurement retains the existing natural-size fallback.

## Out of scope

- Prompt-picker behavior, scenario data, diagram colors and unrelated evidence views.

## Protected / must not break

- Manual zoom semantics, actor and row interactions, label measurement, mobile overflow behavior, and byte-identical shared vendoring and pins.

## Verification plan

- Add a resizing regression test that fails with the old 220px lane-spacing cap and passes without it.
- Run all MCP Elicitation server/web/repository tests and the production build.
- Browser-check the live two-lane sequence at desktop and narrow widths with screenshots.
- Independent diff review before merge; deploy only after owner approval in this conversation.
