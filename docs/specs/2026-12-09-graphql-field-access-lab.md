# graphql-field-access-LAB spec

**Status:** draft   **Owner:** curtismu7   **Tier:** Demo, new standalone lab (rulebook: `standalone-demo`)

## Goal
Show Privilege 1.14.0's field-level access for GraphQL applications: a PingAir passenger-service agent asks for bookings, and the gateway lets some fields through and refuses others depending on three layers, so an SE can see which layer decided and tune the rules.

## Source and unknowns
Source: the 1.14.0 release notes (2026-12-05), a Ping claim, UNVERIFIED on our tenant. They say: GraphQL is an application type; the application policy's baseline field lists, a matched access-policy rule and the agent key's own rules can each allow or forbid fields; the gateway composes the three on every call.

## What the console shows (read from the local console, 2026-12-09)
Agentic Apps has a GraphQL app type (a counter and an Add Application card: "queries and subscriptions are terminated at the gateway, which enforces schema validation, introspection control, operation limits and field access"). The Add GraphQL Application wizard has four steps:
1. **Connection:** name (lowercase), backend URL (origin only), endpoint path (`/graphql`), max WebSocket connections (50), Mesh Cluster (required), auth mode (Static Token, User Token, Pass Agent Token, None), headers.
2. **Schema:** optional SDL; left empty, the controller introspects the backend after saving. A pasted schema drives validation, the operations catalog, complexity pricing and field-name autocomplete.
3. **Policy** (the *application policy* layer): block `__schema`/`__type` (on by default) and optionally `__typename`; **Allowed root fields** (e.g. `tickets`, `mutation:createTicket`; empty = all); **Denied fields** (e.g. `salary`, `user.email`); limits: max depth 5, aliases 5, root fields 3, directives 5, complexity 0, flat field cost 0 (0 = off).
4. **Review:** "the gateway enforces this policy from the first request"; the app's details page has a **GraphQL tab** that edits it afterwards.
Also: an existing app's form has a "GraphQL application" checkbox (GraphQL-aware policies, endpoint path, socket cap): do not tick it on an existing lab door.
Not yet seen: the GraphQL tab, the app's Policy screen (the matched access rule layer), and the agent key's field rules.

## Measured from the console's own text (2026-12-09, scratch app `lab-graphql-full`)
- **Application policy** (GraphQL tab): *Allowed root fields* (entry points; typed `query:hello`, `mutation:createTicket`, `subscription:ticker`; empty = all); *Denied fields* ("refuses a field anywhere in a document"; a bare name denies it at any depth, a dotted path like `user.salary` denies the chain from the root); introspection block; limits. Schema box with *Upload* and *Refresh from backend*; the operations catalog needs a schema.
- **Access policy rule** (app page, Create Policy, "GraphQL Field Access"): its own two lists, pre-filled from the application's. The application's lists always apply underneath: a field denied there stays denied, a root field allowed only there still needs allowing in the rule. **A rule narrows the application policy and never widens it**; both lists empty = the application policy as-is.
- **Agent URL:** `{gateway_url}/lab-graphql-full/graphql`, with the bearer token issued when the agent was registered.
- Not yet seen: the **agent key's** own field rules (third layer).

## Measured on the local gateway (2026-12-09, scratch app `lab-graphql-full`, backend `.invalid`)
All refusals are HTTP 422 with `{"data":null,"errors":[{"message":...}]}`; the message names the field or limit but never the layer:
- denied bare name: `field "passportNumber" is denied` (also `email`)
- denied dotted path: `field path "passengers.loyaltyId" is denied`
- allow-list miss: `field "flight" is not allowed on query (operation "query(unnamed)")` (same text for `mutation`)
- introspection: `introspection of __schema is not allowed`; `__typename` passes (box unticked)
- limit: `operation "query(unnamed)" exceeds maximum root fields 3 (found 4)`
- A query that passes the policy reaches the backend: 502 here because the backend is a placeholder. So "502" means allowed, and policy tests need no real backend.
- Before any access policy existed every call was 403 `User <id> doesn't have access to <app host>`, whatever credentials were sent; the caller is identified by the local gateway, not by the key headers sent.
- App host: `<app>.default.applications.procyon.ai:8643/graphql` (resolves to 127.0.0.1).

**Case traps (corrected 2026-12-09 after reading the stored object through the console API, `GET /api/<tenant>/v1/applications?ObjectMeta.Namespace=default`; the GraphQL policy sits at `Spec.HttpAppConfig.GraphQL`, with `AppType` stored as `http`):**
1. The console only DISPLAYS entries and root fields with a capital first letter; what is stored is what you typed. Typing lowercase on the app's GraphQL tab stores lowercase (checked: `passportNumber`, `email`, `passengers.loyaltyId`).
2. The wizard's Policy step offers the capitalised spelling (its Operations box shows `Flight(Number: ...)` for schema `flight(number: ...)`), so entries picked there are stored capitalised; stored `Flight` refused the query `flight`. Matching is case-sensitive: names must match the schema's spelling.
3. NOT established: whether the deny list is case-insensitive. An earlier note claimed so; it was wrong (the entries were stored lowercase).

**With lowercase lists stored (allow `flight myBooking passengers`; deny `passportNumber email passengers.loyaltyId`), 2026-12-09:** allowed queries pass (502 at the placeholder backend); `mutation { changeSeat }` is refused `field "changeSeat" is not allowed on mutation (operation "mutation(unnamed)")`; a denied field is still refused when aliased (`contact: email`) or reached through a fragment (`fragment F on Passenger { email }`), message `field "email" is denied`. The first call of a batch sometimes returned no response (curl status 000) and the same call passed on retry: tests retry once and say so. Depth, alias and directive limits are not yet exercised (the test queries were too shallow).

## Still unknown (Phase 0 measures these; never guess)
1. Where the agent key's own field rules are set, and whether they only narrow.
2. Mutations and subscriptions under a non-empty allow list typed `mutation:changeSeat`; fragments, aliases and a differently named alias of a denied field; the depth, alias and directive limit messages.
3. Whether the access-policy rule layer, once set with its own lists, refuses with a different message.

## Phases
- **Phase 0, spike (owner-run, Real):** one GraphQL app door (created in the wizard above, schema pasted) on the SE gateway in front of a small backend, a probe matrix over the four unknowns, results recorded in `docs/measured-<date>.md`. No Mock work starts before its results, so the Mock models what was seen.
- **Phase 1, Mock + UI:** Console first (shared `ConsoleViews`, never hand-built), Show details = Agent + Evidence; preset prompts fill and send at once (`docs/specs/2026-12-08-console-then-details.md`). The agent turns a request into a GraphQL query; the Mock applies the rules Phase 0 measured; every field shows allowed or blocked with the deciding layer; the three layers are editable.
- **Phase 2, Real:** through the door; stub-tested in CI; owner's live check closes the lab (Real is mandatory, handoff template section 3).

## Backend
A small GraphQL service with invented PingAir data (booking `reference`, `flight`, `seat`, `passengerName`, `passportNumber`, `loyaltyTier`, `paymentCard`, plus a mutation). The SE gateway nodes cannot reach this Mac, so Real needs it deployed in the cluster beside the other lab backends (namespace `ping-devops-cmuir`): **BLOCKED: owner go** for any cluster change. Dependency to vet before adding (maintained, licence, advisories): the `graphql` reference package; prefer a tiny schema over a framework.

## Privilege objects (naming convention §1 to §3; owner creates, agents never)
Doors `lab-graphql-full`, `lab-graphql-limited`, `lab-graphql-blocked` (the trio rule: -limited carries stricter field rules, -blocked has no policy); keys `lab-graphql-key`, `lab-graphql-guest-key` (role-scoped); policies `<door>-permit` and `<key>-grant`. The convention file and its tag map get a GraphQL family in the same change (AI-DEMO2 worktree and PR). Run `gw-policy-check.sh` before any Real door test.

## Acceptance criteria (each a check)
1. Phase 0 results file exists and every unknown above has a measured answer or an explicit "not observed".
2. Each preset yields, per requested field, allowed or blocked and the deciding layer; hand-written expected results for at least: baseline only; forbid in the matched rule; forbid in the key; allow in the rule outside the baseline; a rule trying to allow a root field the application does not allow (still refused: rules never widen); a denied bare name at depth 2; a dotted denial that does not match a sibling chain.
3. Editing a layer changes the result of the same prompt; Reset restores the starting rules.
4. A mutation, an alias and a nested field are handled as measured in Phase 0.
5. Real: the same prompts through the door, tokens shown raw, the gateway's refusal quoted as the gateway's own words; no check is labelled "checked" unless the lab computed it.
6. Mock and Real badges are truthful; Real locked with a reason when its settings are missing; netguard allows only the configured gateway host during a Real run.
7. Standard lab gates: `GET /api/health` `demo-health/1`, doctor, Reset, talk track, content pack, shelf entry, conformance `--new`, gitleaks, history scan 0.

## Unhappy paths
Empty or over-long query, syntax error, deep nesting, a field the schema does not have, introspection, two operations, a backend that is down or slow (timeout, say which fails closed), a revoked or missing key, a refusal that returns partial data, repeated send while a run is in flight.

## Out of scope
Defender or EDR (owner, 2026-12-09: no Mock-only Defender lab), writing to the tenant from code, any claim about how the product works beyond what Phase 0 measured.

## Must not break
Shared vendored kits and pins, masking, loopback-only bind, no identifiers from other projects, naming convention.

## Needs from the owner before Phase 0
The GraphQL tab and the app's Policy screen after a scratch app is created (a scratch app `lab-graphql-full` with a `.invalid` backend and a pasted schema is being tried 2026-12-09; delete it afterwards), a go for the in-cluster backend, creation of the door and keys, a port and repo go (repo creation needs approval each time).

## Verification
Tests on the Air; browser at 1440x900 and 375px through the lab proxy hostname; independent review of the diff; no merge, deploy or repo creation without the owner's go.
