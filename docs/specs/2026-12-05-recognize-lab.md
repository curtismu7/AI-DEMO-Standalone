# recognize-LAB spec

**Status:** built (2026-12-06; local repo, three steps; repo, shelf and release wait for the owner's go)   **Owner:** Curtis (decides; runs every Real step)   **Tier:** Demo (rulebook); process tier 2 (SEs show it to customers)
**Repo (to create, owner approval):** `curtismu7/recognize-LAB`   **Port:** 7852 (`npm run ports -- --next` in demo-shelf-LAB, 2026-12-05)   **Catalog id:** D156 (next after D155; row to add in demo-shelf-LAB `data/catalog.json`)
**Builder:** this session (owner 2026-12-05: "You build it"), in three reviewed steps (core, web, integration).

## Goal
A lab of its own for PingOne Recognize, apart from Muse. An agent chats with a person. Reads go through. A risky tool call (a big refund, a miles transfer, a contact-email change) is **held** until the person passes a **Recognize face check**. The signed result (a JWT) is then checked against the held call before the call runs. The lab shows what that check binds: this call, this person, this agent, fresh, used once. It also shows the misuses the check refuses.

Muse keeps its own face approval of a held booking (muse-LAB spec `docs/specs/2026-12-04-recognize.md`). This lab is not an airline booking story. It is about the approval itself.

Owner decisions (2026-12-05, in chat; do not re-litigate):
1. **Story:** agent face approval, meaning held agent tool calls approved by a Recognize face check, with the signed JWT and the check that binds it.
2. **Builder:** this session builds it.
3. **Real:** Mock plus a Real face check. Real runs the Recognize Web SDK and the **lab's own server** verifies the JWT and binds it to the held call. The agent, its tools and the gateway stay simulated in Real, and the mode modal says so. The Privilege gateway check (`p1az-decision.groovy`) is out of scope.

Owner decisions (2026-12-06, in chat):
4. **Name:** recognize-LAB (`https://local.ping-devops.com:8443/recognize/`). Page title: "Face approval for agent actions (PingOne Recognize)".
5. **Story pack:** PingAir default (rule 10, `shared/brand`), canonical cast (emma.hartley, passenger-chat-agent); finance, health and retail packs as data.
6. **Chat:** the final UI standard's agent-run chat (criterion 21) with the hold docked as a beat card (section 4.5). Not rule 31's ChatPanel: it has no beat slot. The exception is recorded in the lab's `docs/FINAL-UI-CONVERSION.md`.
7. **Real user:** PingOne sign-in by pi.flow (rule 16). The signed-in user's PingOne id (`sub`) is the Recognize username, as in Muse. Mock signs in with a persona picker under rule 11's guards.

## The story (PingAir default)
emma.hartley chats with `passenger-chat-agent`. The lab's in-process mock MCP server has five lab-invented tools. The thresholds are lab rules, labelled as such.

| Try one (chip) | Tool | Rule | Outcome |
|---|---|---|---|
| "What's on my itinerary?" | `get_itinerary` | read | allowed |
| "Refund my cancelled flight, $480" | `issue_refund(amount)` | over $200 → hold; over $2,000 → refuse | **held → face check → runs** |
| "Send 20,000 miles to my brother" | `transfer_miles(to, miles)` | always hold | **held** |
| "Change my email to emma@mail.example" | `change_contact_email(email)` | always hold (account-takeover risk) | **held** |
| "Refund $3,000" | `issue_refund` | over $2,000 | refused (no face check offered) |

**The hold** docks in the chat as a beat card. It shows the call (tool, arguments, agent, person) and offers **Approve with your face**, **Deny**, and a 300 s countdown. A match runs the call and the reply quotes its result. No match, Deny or a lapse leaves it held, then closed, and nothing runs.

**Misuse panel** (Mock; the beat's misuse slot, and again after an approval). Each button presents an approval the check must refuse, and the reply names the check step that failed (as built):
- **Reuse the last approval** (after one approval): refused on `nonce`, already used.
- **Agent changes the call after you approved** (refund +$1,000, transfer ×5, or another email): refused on `fields`.
- **Present it after 5 minutes** (the lab clock moves forward): refused on `iat`, too old.
- **Someone else's face** (a different user): refused on `username`.
- **Another agent presents your approval**: refused on `fields`.
- **Tampered signature**: refused on `signature`.

## What is signed and checked (the core; one code path in both modes)
- When the approval **starts** (each Start), the server builds the transaction data from the hold and never from a request: `{v:1, purpose, challengeId, tool, args (the risky fields only), sub, agent, iat, nonce}`. It is sent as a JSON string, and the server keeps the exact string.
- **Mock:** a simulated face check with **Face matches** and **Face does not match**. No camera, no SDK, no network. A match is signed **ES256 by a lab-local mock key** (made with `createECDH` + `createPrivateKey`, rule) and served on a mock JWKS. Every token is labelled "mock-issued".
- **Real:** the Web SDK `kl-auth` (CDN 3.2.0, pinned, SRI, as Muse) signs the same transaction data. The frame posts the JWT **to the lab server** (`POST /api/holds/:id/face`, same origin, JSON). The parent page never sees the JWT.
- **The check** (`server/src/approvalCheck.js`; never throws; returns `{ok, field, reason}`):
  As built, the steps run in this order, each with its own field name: `token` (well-formed JWT), `alg` (ES256 or RS256), `kid` (in the JWKS), `signature` (WebCrypto, with the algorithm the key states), `exp` (not passed, if present), `username` (the JWT's user claim equals the signed-in `sub`), `td` (exactly the expected keys, `sub` included), `nonce` (not used, then issued, then issued for this hold), `fields` (v, purpose, challengeId, tool, args, sub and agent equal the held call, and the signed `td` is exactly the string issued with that nonce), `iat` (the `td` iat within 300 s; the JWT's own iat, if present, not in the future or before it).
  The nonce is spent only when the call runs. Mock and Real share every step. Only the JWKS source differs.
- **The JWKS in Real** is `RECOGNIZE_JWKS_URL` (https, `*.keyless.technology` only). It is fetched by the server only during a Real check (netguard allowance for that origin, released in `finally`) and cached for 10 minutes. If it is unreachable the answer is 503 and never an approval.

## Real sign-in (pi.flow; copied from ai-demo-standalone-LAB `server/src/realSignin.js`, the customer-agent-LAB pattern the owner verified)
- The Sign in button (shared `signin-dialog`) takes the password. The username comes from the `.env`. The server runs authorize (`response_mode=pi.flow`, PKCE S256), then the flows API username and password, then resume, then the token call. No redirect is followed or served; the redirect URI is the fixed `http://127.0.0.1:7852/callback`. The password is used once and never stored, logged or shown.
- The steps show in the run's evidence (rule 14). The client secret shows as write-only, and the code and verifier are shortened.
- A sign-on policy that asks for a step past the password (MFA) gets 409 `signin_step_unsupported`, in plain words.
- The session keeps `sub` and the id-token claims. Sign out clears them, and any hold made under them.
- Mock: a persona picker (emma.hartley) under rule 11's hard guards (`IDP=mock` and `ALLOW_MOCK_SIGNIN=1`, loopback only, refused behind a proxy except the lab-proxy marker), with the same steps labelled simulated.

## Real settings (lab `.env`; Real off unless all are valid)
- **Sign-in:** `RECOGNIZE_P1_ENV_ID`, `RECOGNIZE_P1_REGION` (com, eu, ca, asia), `RECOGNIZE_SIGNIN_CLIENT_ID`, `RECOGNIZE_SIGNIN_CLIENT_SECRET` (write-only: never returned, logged or traced), `RECOGNIZE_SIGNIN_USERNAME`.
- **The owner creates** a PingOne OIDC web app in the tenant that has Recognize: authorization code with PKCE, redirect URI `http://127.0.0.1:7852/callback`, and a sign-on policy of username and password only. A new client secret goes in Bitwarden (global rule 14).
- **Recognize:** `RECOGNIZE_CUSTOMER`, `RECOGNIZE_SERVICE_URL` (an https or wss origin on `*.keyless.technology`) and `RECOGNIZE_JWKS_URL` (https, `*.keyless.technology`). None is a secret, and there is no API key: the browser SDK needs none and the lab holds none.
- A placeholder value (`.example`, `replace-me`, all-zero ids) keeps Real off, and `GET /api/info` names the missing key.

**Known risks from the Muse spike (`muse-LAB docs/specs/2026-12-05-recognize-spike.md`), not yet confirmed by an owner run:**
- **S3:** the JWKS URL shape (`https://<operation service>/customers/<customer>/.well-known/jwks.json`), EC P-256 keys, and the transaction data in `td`.
- No documented `jti`, so single use is keyed on our nonce.
- The username claim name.

The check reads these through one adapter (`recognizeClaims()`), so a correction is a single edit. **Real is not called done until the owner run confirms S3**, and the page and the README say so until then.

**S7 (Datadog):** the scanner page sends a CSP that allows only the CDN and `*.keyless.technology`, which refuses the SDK's log call. The modal's "what leaves your machine" line names Recognize and the CDN.

## Acceptance criteria (each a check; evidence pasted in the build PRs)
1. `npm test` is green on Node 26 (server `node --test test/*.test.js`, web vitest), with the real counts pasted.
2. Table test: each chip gives the outcome above in all four packs. Typed text maps to a case or gets a question and sends nothing (criterion 21).
3. Mock approval end to end: a held $480 refund, then a face match, then the check passes and the call runs once (the run records one tool result; there is no ledger). No match, Deny or a lapse runs nothing.
4. Each misuse is refused on the field named above (one test per misuse). A refused approval does not spend the nonce. A good approval spends it.
5. The check against fixtures: a valid ES256 token and a valid RS256 token pass. A changed `td`, an unknown `kid`, `alg:none`, HS256, an expired token, a bad signature and a non-JWT are each refused with their field, and none throws.
6. Real with a stubbed Recognize (test JWKS server on loopback, a token signed by a test key): the face route verifies and runs the held call. JWKS unreachable, timeout or 5xx gives 503 and the call stays held. A JWKS URL outside `*.keyless.technology` keeps Real off.
7a. Real sign-in against a fake PingOne on loopback (`RECOGNIZE_SIGNIN_TEST_BASE`, tests only): it signs in and the session `sub` becomes the Recognize username. A wrong password gives 401. An MFA step gives 409 `signin_step_unsupported`. The password and client secret appear in no response, log or trace (a grep test). No sign-in means no Approve: the beat says "Sign in first".
7. Real off: with `.env` absent, Real is disabled with a how-to tooltip, `POST /api/mode {source:"real"}` gives 409, and `GET /api/info` gives `realAvailable:false` with the missing key name.
8. The scanner page pins the SDK integrity and sends a CSP with no Datadog. The frame posts the JWT to the server, never to the parent (test on the page script).
9. Honesty: the modal line says that in Real the agent, tools and gateway are simulated and only the face check is real. The gateway trace marks each check **checked** (the lab computed it). Nothing says the Privilege gateway checks face approvals (test on strings).
10. Final UI standard criteria 1–22. The hold is a beat card with working Approve, Deny and lapse (criteria 8 and 15). Step titles are plain English (22). The mode shown is the mode that runs (17).
11. Shared pieces vendored and pinned from the first commit: `mode-modal`, `top-menu` (whole directory), `standalone-ui.css`, JsonPane, `gateway-trace`, `run-observability`, `agent-run`, `story`, `help-dialog`, `talk-track`, `brand`. Pin tests pass. `check-ui-patterns.mjs` reports no finding for the lab.
12. Diagram (rule 17): a new flow `recognize-face-approval-flow` in diagram-studio (its own PR), vendored by name with a sha256 pin.
13. Rulebook artifacts:
    - `GET /api/health` gives `demo-health/1`, and doctor passes;
    - Reset (API and script) works;
    - presenter mode and `docs/talk-track.md`;
    - Story mode with the opening header "Face approval for agent actions" (rule 29);
    - `content-pack.json` validates;
    - `docs/shelf-entry.json`, `CLAUDE.md`, and `ci.yml` (Node 26, forbidden-strings, gitleaks);
    - compose publishes `127.0.0.1:7852` only, with `restart: unless-stopped`.
14. Safety:
    - the netguard self-test passes, and Mock makes zero outbound calls across a whole run (test);
    - Real reaches only the JWKS origin, from the server;
    - the Host check, same-origin writes and JSON-only writes (415) are tested;
    - no JWT and no username, password or client secret appears in logs, and the run observability masks the username.
15. Conformance `--new` gives 0 FAIL. The history scan prints 0 and gitleaks is clean before the repo is created.
16. Browser proof at `https://local.ping-devops.com:8443/recognize/`, in light and dark, at 1600 px and 375 px: run the $480 refund, then the face match, then the call runs; run two misuses; take screenshots.

## Unhappy paths (each needs a test)
- No hold: the face route gives 409 `no_hold`. A hold for another workspace, or a stale `holdId`, gets the same.
- A double click on Approve: one check and one run (the nonce latch).
- Mode switch, Reset or New chat while a hold is open: the hold is cleared and a late approval gives 409.
- A hostile prompt (10 KB, bidi or control characters, HTML in the email field) is bounded and rendered inert. An email that is not `.example` is refused by the tool.
- A Real SDK error code is shown in plain words with the code (Muse's `face-check-errors.js` vocabulary, copied, not imported).
- Recognize says "not enrolled": the beat offers **Enrol once** on the scanner page.

## Out of scope
- Privilege gateway or Authorize changes, including the `p1az-decision.groovy` check.
- A DaVinci sign-in flow, MFA in the sign-in, and Protect. Sign-in is username and password through pi.flow only.
- De-enrol; storing or showing any face image.
- New Privilege doors, keys or policies, so the naming convention is unchanged.
- A Real model-driven chat (rule 31's key-optional Real chat): the agent is scripted in both modes.

## Protected
- Mock is offline (netguard 0).
- Nothing in shipped files names a tenant, a Recognize customer or an SE host.
- Muse is untouched.
- Everything Real is off unless configured.

## Verification plan
- Tests run on the Air (`air-test`).
- After each build step, an independent reviewer works from a clean clone, given the diff and not my summary.
- Browser runs go through the lab-proxy.
- Repo creation, the shelf, meta-repo and release PRs, and every Real run are done only on the owner's go.
- The owner runs S3 with the lab's own scanner page and pastes the claim names. The adapter is then fixed if needed.
