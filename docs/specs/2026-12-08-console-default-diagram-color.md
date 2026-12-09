# Console default diagram, compact layout and failed-row color spec

**Status:** agreed  **Owner:** curtismu7

## Goal
Before any run, show the actors and connecting path the lab already supplies instead of an unexplained empty diagram. Keep expanded failed Activity rows visibly distinct from successful rows. Fit the initial Mock Chat composer into a 1600×1000 viewport without deleting teaching content or diagram resizing, and carry Poppy's reported diagram corrections into opt-in shared behavior.

## Acceptance criteria (each one a runnable check)
1. Given a Console with no reported hops and a supplied actor graph, its diagram contains every supplied actor and every non-self graph edge; no hop caption, token, verdict, completed node or lit edge is present.
2. The same derived default is rendered when a Start over or Mock/Real change replaces the run with empty hops. Existing run-backed rendering and five Evidence views are unchanged.
3. With no graph, the existing explanatory empty state remains; no actor or route is invented.
4. A denied or errored Activity row retains the guard-colored left border when its details are expanded; an ordinary expanded row keeps success color.
5. At 1600×1000 in Mock light and dark at page scrollY 0, the Chat heading, message input and entire Send button have positive rectangles ending at or above y=1000; Preset prompts and the neutral default diagram remain visible. A committed regression fails against the pre-fix CSS, and browser geometry proves it at runtime.
6. The supplied graph and diagram vertical/horizontal resize controls still work after the compact-intro change; all intro copy remains in the DOM. Light/dark desktop 1600×1000 and 1440×900 plus phone 390×844 are inspected with realistic empty and run content. At the fixed desktop 280px height, the legend and renderer share the outer canvas rather than overflowing below it; after permitted and expanded-denied runs, every painted actor and caption remains within the canvas.
7. A new optional `poppyFlow` prop enables Poppy actor naming, four-actor compact placement, unique-operation reserved phone caption centres and otherwise-missing phone reply/sign-in detours only when supplied. Existing generic captions/corridors and supplied-graph labels retain their behavior; default two-actor request/response routes do not change.
8. `diagram-kit` continues to support optional per-edge `at` centres and `FitOpen.fitView`; these PR #95 gaps are already canonical and need no further API. Poppy can activate all of them through `ConsoleViews poppyFlow`, with no local kit edits.
9. `agent-ui-mocks/web/src/agent-run/` and the changed `diagram-kit` match canonical changed files byte for byte and all pin manifests match their bytes. Fresh tests/builds and independent exact-diff review pass.

## Unhappy paths (each needs a check too)
- No supplied graph and no run: explain how to start; do not invent topology.
- Empty hops after reset or a Mock/Real mode change: show the neutral graph again.
- A run with a denied or completed expanded row: keep existing border semantics.
- Long actor labels and narrow widths: preserve full-size actors and measured label collision avoidance; phone Poppy routing uses only unique known operations.
- Default two-actor run or supplied graph: no reserved Poppy centres, actor renaming or replacement of the generic compact corridors.
- Viewport under a short desktop's available height: normal page scrolling remains available; controls are never clipped to force the criterion.

## Out of scope
Synthesized graph data, unrelated CSS, `docs/specs/2026-12-08-console-then-details.md`, edits or pushes to Poppy branches/worktrees, live Real traffic, containers, deployment and merging. Poppy's taller 480px default and semantic actor-anchor restyle are not carried over: the former conflicts with this no-scroll acceptance and the latter is unrelated lab presentation. `AgentColumn.jsx` is not changed: PR #95 names it, but that file contains no compact-flow corrections.
