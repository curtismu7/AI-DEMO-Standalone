# Preserve API errors through the lab proxy

**Status:** verified (independent diff review; browser verification after deployment)  **Owner:** Curtis Muir

## Goal
A running lab's non-2xx JSON response must remain machine-readable when requested through the shared proxy. In particular, ID-JAG Runner must show PingFederate's actual `pi.flow` authorization refusal instead of the generic HTML down-page.

## Acceptance criteria
1. A POST to `/api/...` on the proxy preserves a running upstream's status and `application/json` body, including HTTP 502 application errors.
2. API upstream connection failures still receive the proxy's friendly HTML down-page (explicitly verified; `proxy_intercept_errors off` must be paired with a local `error_page`).
3. Existing dynamic upstream resolution, per-lab cookie/Referer selection, forwarded host/scheme and non-API routing are unchanged.
4. The proxy's config script rejects an API route that re-enables JSON interception, and `nginx -t` passes.

## Unhappy paths
- Completed `/api/` upstream responses of any media type pass through; nginx only substitutes the down-page for locally generated upstream transport failures. More-specific `/demo-shelf/api/` routes are unchanged.
- Unavailable API upstream: still show the down-page, not a blank response.
- ID-JAG Runner still returns PF's `unauthorized_client` response; this fix does not change OAuth authorization or enable `pi.flow`.

## Out of scope
Any PingFederate tenant/client configuration change, changes to other proxy routes, redesign of the modal, or submission of passwords.

## Protected / must not break
Host and origin enforcement, API routing, the shared shelf, existing down-pages, and all running lab containers.

## Verification plan
Run a failing-first static route assertion and nginx syntax validation; deploy only after the config diff has independent review. In a normal Chromium browser, confirm the actual PingFederate response appears in the ID-JAG modal. That browser's absent Referer is handled by the existing routing cookie, not a new identifier.
