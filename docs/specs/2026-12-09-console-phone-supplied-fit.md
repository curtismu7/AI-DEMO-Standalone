# Console supplied graph on a phone

**Status:** agreed narrow follow-up to the Console acceptance criteria; **Owner:** curtismu7

## What, for whom
A supplied diagram can place its actors over a desktop-wide canvas. On a phone, that width cannot fit at the existing 0.85 zoom floor without making actor text smaller than the required 10px. The shared Console must preserve every recorded hop and keep every actor usable, including dragging, without requiring a lab-local kit patch.

## Acceptance criteria
1. A 375×812 production browser can read, fit, drag and reset all actors in the supplied ID-JAG four-actor graph. Initial phone fitting is not falsely reported successful while an actor is outside the canvas.
2. A graph which fits its canvas keeps its supplied coordinates. A graph which cannot fit at the established minimum may use a compact two-column phone arrangement; coordinates must not move merely because a resize is possible.
3. Matching supplied edges retain their original ids, labels and per-edge geometry. Evidence-route fallback still uses every recorded hop, including refusals. No supplied position or unrevealed verdict alters ordinary Evidence Topology.
4. Focused tests fail on canonical `90a11e84`, then pass alongside the full mock and repository suites, build, pin/mirror checks, and independent exact-diff review.
5. Only the merged canonical change may be vendored into Runner. Desktop/phone × light/dark production checks and inspected screenshots follow; no live credentials, PF configuration, running lab restart or deployment.

## Unhappy paths
- Empty or actor-only supplied graphs still render; absent canvas measurements return a failed fit instead of claiming success.
- A viewport change, reveal, passport open/close or Reset cannot erase matching supplied edges or a visitor's dragged positions.
- A supplied graph which already fits must not take the phone fallback merely because compact mode is enabled.

## Out of scope
Lowering the font/zoom floor, a new diagram component, changing recorded data, routing around a failed touch assertion, changing desktop supplied layouts, and any live system operation.
