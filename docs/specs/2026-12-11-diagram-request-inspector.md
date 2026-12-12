# Diagram request inspector spec

**Status:** agreed for local prototype  **Owner:** Curtis Muir

## Goal

Let a presenter reveal the returned protocol exchanges beneath the existing compact A2A diagram, or select an actor for a compact popup of its role and related request links. Keep the four-column Console and compact default Diagram intact. A direct actor click opens the small popup, not the full request inspector.

## Acceptance criteria (each one a runnable check)

1. A **Requests** toggle reveals six numbered evidence cards using the restrained three-column card composition supplied by the owner; toggling again hides the inspector without changing run evidence or diagram size.
2. Pointer and Enter/Space selection of an actor opens a roughly 280px non-modal popup with the actor's role and related hop links. It leaves the request inspector closed, does not move the Console, supports Escape and restores actor focus. Activating **View requests** or a hop number reveals and filters the inspector to the matching returned evidence; Arrange layout is undisturbed.
3. Every evidence card names its exchange, participants, operation, and returned API/claims evidence. Token hops identify changes in subject, actor chain, audience, and scope without claiming illustrative JWTs are verified credentials.
4. **All requests** restores all six records after actor filtering. Selecting a card also selects its matching numbered route and Agent activity row and exposes that row's existing detailed evidence.
5. Desktop and phone, light and dark: cards fit their container, no document overflow occurs, keyboard selection works, and no issuer request is made.
6. Existing four-column, route/activity, layout persistence, resize, DENY, token-inspection, and navigation checks still pass.

## Unhappy paths (each needs a check too)

- No returned run / pending run: the inspector explains that records appear when the run returns; it does not show stale or fabricated evidence.
- User or Portal selected: explain in the popup that they have no returned protocol record in the six-hop model; offer **View all requests**.
- Registry, scope, or actor-chain refusal: refusal records remain explicit and `tool_dispatch=NOT_RUN`; no permitted tool request replaces the denial.
- Arrange layout: dragging continues to move boxes rather than opening evidence; a deliberate subsequent actor activation can inspect it.

## Out of scope

New production components, an additional Console column or Sequence tab, Real protocol calls, credentials, dependencies, deployment, commits, or measured migration savings.
