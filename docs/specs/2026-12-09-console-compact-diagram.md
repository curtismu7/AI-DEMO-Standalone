# Compact Console diagram spec

**Status:** agreed  **Owner:** curtismu7

## Goal
Reduce unused vertical space around the shared Console request-flow diagram without changing the run, the actor evidence, the surrounding workspace or the visitor's ability to resize it.

## Acceptance criteria (each one a runnable check)
1. With no stored diagram size, desktop and compact Console render a 120px outer diagram canvas instead of a second, oversized default.
2. The heading, legend, diagram, Reset positions and resize handle remain present. Legend and Reset share the canvas's compact controls row; they no longer cover actors or reserve a second control overlay.
3. The existing keyboard and pointer resize contract remains 120–720px. Home returns to 120px, End reaches 720px, and pointer resizing still changes the mounted canvas.
4. Actor labels and run-derived request/response routes retain their existing geometry and captions. Browser inspection at desktop and phone widths, in light and dark themes, before and after runs, confirms that painted actors, routes and controls stay usable and the page does not auto-scroll on first load.
5. `shared/agent-run` and `agent-ui-mocks/web/src/agent-run` match byte for byte; their sha256 manifests match the changed bytes. Tests, production build and an independent review of the exact committed diff pass before draft publication. Preserve the caller-supplied brand across Console and Details; an adopting lab that supplies a logo keeps that explicit SVG integration. The compact layout must not silently change the shell.

## Unhappy paths (each needs a check too)
- No run or graph: keep the existing explanatory empty state; do not fabricate actors or evidence.
- Existing multi-row cast: keep its existing geometry and manual resize rather than imposing a lab-specific cast layout.
- Expanded actor passport or longer labels: existing fitting and resize controls remain available; no actor text is removed.
- Narrow phone: no first-load scripted scrolling, hidden controls or horizontal page overflow.

## Out of scope
No first-screen workspace redesign, Evidence layout changes, Poppy routing or actor-renaming changes, live tenant traffic, deployment, merge or edits to another active worktree. The separate lab draft owns only its Elicitation wording and byte-for-byte vendoring of this reviewed kit.
