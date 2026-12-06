# Sender-lane colour on Topology and Flow spec

**Status:** built (verified in the browser; review and CI on the PR)   **Owner:** Curtis (decision 2026-12-06, "Fix both now")

## Goal
Every evidence view colours a step by its SENDER's lane, in light and dark (criterion 26). Sequence and the Movie reel already do; Topology
draws only the newest arrow in colour (the rest grey, box outlines barely tinted) and Flow colours by status (green active, blue done). Bring
both in line, and fix three smaller drifts found in the same review.

## Acceptance criteria (each one a runnable check)
1. Topology: every drawn arrow has `style["--lane"] = laneStroke(h.from)`; the stylesheet strokes `.tp-edge` paths with `var(--lane)` (not
   `--muted`); the arrowhead (`markerEnd.color`) is the same colour; each label carries `--lane` and `.tp-canvas .dk-label` borders with it.
2. Topology: the newest (or selected) arrow is thicker and `animated` only when motion is allowed (unchanged).
3. Topology: a refused hop's arrow, head and label are `--status-deny` (dashed); a held / needs-approval hop's are `--status-warn` (dashed).
4. Topology: each box's outline is its OWN lane stroke at 3 px (`.tp-node` border `3px solid var(--lane)` with `--lane = laneStroke(id)`),
   background unchanged; label text stays `--text`.
5. Flow: edges, arrowheads and hop-number label outlines in the sender's lane stroke (deny and warn as 3), the newest edge thicker; the
   draw-in animation and packet use the same colour (ArrowAnimation `colorFor` prop).
6. Flow boxes: §4.4 of the final UI standard mandates `--box-dark` fill with `--on-box` text, so the fill stays and each box gains a 3 px
   outline in its own lane stroke. Status stays readable without lane colour: the existing 3 px status ring outside a 2 px canvas gap
   (active info / ok / deny / wait), the dashed idle outline, and the verdict word in the step rail and detail. §4.3/§4.4 are updated to match.
7. Every lane stroke passes 3:1 on each canvas it is drawn on, both themes: Topology on `--surface`, Flow on `--flow-canvas`
   (`test/palette-contrast.test.mjs`).
8. Movie reel filmstrip thumbs use `laneVar(h.from)` (already fixed by #1023; a test pins it).
9. Sequence: the selected row keeps its lane colour (no `--accent` on `.sq-row[data-on]` msg, label box, hit area or the `--on` arrowhead);
   it reads as selected by a heavier line (4 px) and a neutral hit fill.
10. Tokens: the tool switch reads "Run's tokens | Try a change"; test ids `tokens-mode-decode` / `tokens-mode-encode` unchanged.
11. Owner addition (2026-12-06): in the LIGHT theme the agent's outlines are darker and thicker: `--sq-stroke-agent` is
    `var(--lane-agent-line, #a35800)` under `.sq, .rl2, .rl2-strip, .tp-canvas, .flow` (reset to `initial` in both dark blocks), so the
    Sequence actor and lifeline boxes, Topology's and Flow's agent box and the agent's reel card ring take it; every agent outline is one
    step thicker than the other lanes in the same view (coordinator, for the owner): the boxes 4 px (others 3), the actor chip 2.5 px
    (others 1) and the filmstrip card edge 2.5 px (others 2), on `[data-lane="agent"]`. Dark theme unchanged.

## Unhappy paths
- Unknown actor id: falls back to `--lane-neutral` (muted), still drawn, never invisible.
- Refusal and hold win over the lane colour (class rules outrank the lane rule), also when the hop is the newest.
- Reduced motion: lit arrow not animated; Flow has no packet and no draw-in (unchanged).
- Light-theme strokes on Flow's darker `--flow-canvas` (`--surface-2`): a2a and mcp missed 3:1 (2.92) and mix a little more `--text`.
- Supplied diagram-studio graph (`graph` prop): its edges still map to run hops; colour follows the hop's sender.

## Out of scope
Lane palette values, Flow layout, ELK, the Tokens view's behaviour, PR #1025's cursor rule and `rightDragScroll.js`.

## Protected
Test ids, the reduced-motion rules, criterion 19 masking, `agent-ui-mocks/web/src/{agent-run,evidence,diagram-kit}` byte-equal with shared.

## Verification plan
Kit vitest (agent-ui-mocks/web) and `node --test test/palette-contrast.test.mjs`, new tests red before and green after. Browser: the kit
vendored into a scratch poppy-demo-LAB worktree in Mock, "Where's my order?", all five views at 1600 in light and dark, screenshots read by
eye, no console errors. Independent review of the diff, CI green, PR ready; the owner merges.
