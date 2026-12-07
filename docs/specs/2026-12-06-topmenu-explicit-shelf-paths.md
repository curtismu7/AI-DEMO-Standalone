# TopMenu explicit Shelf endpoint

**Tier:** 2  **Owner:** Curtis Muir  **Status:** draft for an agreed minimal opt-in shared-component change.

## Goal
Let a lab hosted below an explicit path obtain its Shelf link from that same lab's `/api/shelf`, without relying on the shared proxy's stateful cookie/Referer routing. Do not change existing hidden `shelf` consumers, any native Docker origin, endpoint body, response schema or Shelf navigation semantics.

## Acceptance criteria
1. `shelf={true}` still fetches bare `/api/shelf` once with same-origin credentials and any existing headers supplied by the caller.
2. `shelf={{apiUrl:'/privilege-model-armor-lab/api/shelf', …}}` renders a Shelf link only after GET on exactly that explicit endpoint; PMA supplies that prop at its one call site.
3. Direct Docker PMA continues using bare `/api/shelf` with the same native Express handler, query/method headers and JSON body shape expected by `shared/shelf-link-server` (`{shelfUrl: <Shelf URL>}`); no proxy or PMA server route is changed.
4. An unavailable/no-JSON/no-`shelfUrl` response still produces no Shelf link and no retry. A direct `shelfUrl` does not fetch. Cookie, authorization and workspace headers are not generated or captured.
5. No unrelated component prop behavior changes. Unit regression coverage rejects the old PMA bare endpoint, and a real browser verifies both explicit canonical and direct-native routes (including mobile navigation).

## Unhappy paths
- A bad explicit endpoint returns non-2xx / malformed data / no `shelfUrl`: silently no link, no new retry or fallback to another lab.
- Unmounting an in-flight request cannot update rendered UI. A second render cannot fetch twice unless already required by existing `askShelf` semantics.
- An implicit-old-configuration lab keeps native behavior; its identity is never derived from a pathname substring or another lab's state.

## Out of scope
Universal stateless path-based API routing, cookie changes or reduction, proxy precedence, any unrelated labs, modifying all shared path calls, server request authentication, and remote Agent-adapter error logging. Existing shared `shelfUrl` prop and direct `ShelfLink` child remain unchanged. No immediate fleet re-vendor unless the change is merged and separately rolled out.

## Protected / must not break
Backward-compatible shelf prop shape; one request when no direct `shelfUrl` exists; same-origin credential default; supplied-header behavior; native app route `/api/shelf` returning Shelf JSON; one-row/help/menu UI and 375px behavior; no tenant state updates. Only TopMenu JSX + release notes + tests + spec in shared, and PMA App prop + tests in its separate repo change.

## Verification plan
- Unit exercise mounted TopMenu with mocked fetch: explicit vs native paths, headers, malformed/missing endpoints and no fetch for shelfUrl false/direct URL.
- The canonical component receives its source hash; PMA repo re-vendors the accepted exact files and tests its native/prefixed prop behavior.
- Existing TopMenu/UI pin and shared proxy tests; exact-diff independent review.
- Playwright at 1440px and 375px: canonical adds exactly one prefix and renders only after valid `{shelfUrl}`; direct Docker native request is unchanged. Capture actual request paths and screenshots.
- Commit and PR evidence/spec separately. Deployment remains a separate later gate.
