# Console compact follow-up spec

**Status:** agreed  **Owner:** curtismu7

## Goal
Make the shared Console diagram more compact, and make its API teaching consistent across adopting labs.

## Acceptance criteria
1. With no stored choice, the diagram outer canvas is 120px. Keyboard and pointer resizing span 120–720px; Home returns to 120px and End reaches 720px.
2. Heading, legend, run-derived actors/routes and Reset positions retain the existing geometry and fitting behavior. Desktop/phone, light/dark inspection confirms usable painted content and no first-load scrolling or horizontal overflow.
3. In **Understand the APIs**, each supplied `intro.apis[].example` renders directly under that item's description, in order; no API call is moved to a separate list. Items without a supplied request invent none.
4. The canonical final UI standard and shared agent-run README record both rules for other agents. The shared-folder rulebook points them to this standard.
5. Canonical and mock-harness copies and their manifests match. Tests, build, browser evidence and an independent exact-diff review pass before draft publication.

## Unhappy paths
- Empty run retains its explanatory empty state; no fabricated actors, routes or API examples.
- Ordinary Evidence keeps its overlay Reset; no phone auto-scroll.
- Long request examples wrap without moving to another item or overflowing the page.
- A refreshed active record keeps `animate: false`: later recorded hops append immediately without resetting or replaying the already-restored prefix, including when the record parks or finishes. An unchanged held hop still pauses the reveal; an append never skips past it.

## Out of scope
Lab run restoration and Elicitation wording belong to the separate lab draft. No merge, deployment, tenant/gateway action or other worktree edits.
