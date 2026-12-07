# Handoff: AWS-issued workload tokens in trusted-issuers-LAB and workload-identity-LAB

Written for: the building agent (Kimi Pro, GLM or any other). You work alone and cannot ask questions. **Owner:** curtismu7.
Part of the 2026-12-04 AWS comparison. This item answers **AWS IAM Credential Broker** and **agent and workload identity**: an AWS workload gets its own token, and an outside party (here Ping) trusts it with no stored secret. Two labs, **two separate draft PRs**, in this order: A, then B.

## The prompt the owner pastes

```
Add AWS-issued workload tokens to trusted-issuers-LAB and workload-identity-LAB. In curtismu7/AI-DEMO-Standalone, on main, read docs/HANDOFF-2026-12-04-aws-workload-issuers.md and follow it.
Part A first (trusted-issuers-LAB, branch feat/aws-sts-issuer), then part B (workload-identity-LAB, branch feat/aws-issuers), each in its own worktree and its own draft PR.
The MacBook Air is not available: do not use air-test. Run npm ci, tests and builds locally, one heavy command at a time, and say in the report that they ran locally.
Report per PR: link, test counts, what works, BLOCKED questions, and the command and URL to see it.
You cannot ask questions: write BLOCKED with the question and continue with the next step that does not depend on it.
GitHub account curtismu7 only, no AI attribution, explicit staging, never force-push, never edit a vendored copy, Mock only, never merge. Tests first.
```

## 0. Facts from AWS's own documentation (checked 2026-12-04; use these, invent nothing)

| Token | Issuer | `sub` | Other claims | Source |
|---|---|---|---|---|
| **AWS IAM outbound identity federation, type `AWSIdentity`** (STS `GetWebIdentityToken`) | One issuer URL per AWS account, read with IAM `GetOutboundWebIdentityFederationInfo`. Verified by OIDC discovery and JWKS from `iss`. | The identity that `SubjectMode` selects; for a role session, the role ARN (`arn:aws:iam::<account>:role/<name>`) | `aud`, `exp`, and under the claim namespace `https://sts.amazonaws.com/`: `principal_id` (the ARN of the principal that asked for the token). Tags passed to the API become custom claims. | `https://docs.aws.amazon.com/IAM/latest/APIReference/API_GetOutboundWebIdentityFederationInfo.html`; `https://docs.aws.amazon.com/sdkfornet/v4/apidocs/items/SecurityToken/TGetWebIdentityTokenRequest.html` |
| **Same API, type `JWT_SVID`** | The workload identity provider's public issuer (OIDC discovery and JWKS) | The workload's SPIFFE ID | **Only** `sub`, `aud` (exactly one), `iss`, `iat`, `exp`, `jti`. No tags. | Same .NET SDK page |
| **EKS service-account token (IRSA)** | `https://oidc.eks.<region>.amazonaws.com/id/<cluster id>` | `system:serviceaccount:<namespace>:<service account>` | `aud` is `sts.amazonaws.com` when it is used for AWS; for another party, the audience that party requires | `https://docs.aws.amazon.com/eks/latest/userguide/cross-account-access.html` |

Context, for README and talk-track wording only (not data):
- AWS What's New 2026-12, "AWS IAM announces support for agent and workload identity (preview)": SPIFFE-compliant identities, JWT and X.509, EKS, AgentCore Runtime and Gateway.
- AWS What's New 2026-11, "AWS IAM Credential Broker (public preview)": it names Okta, Microsoft Entra ID and Auth0 as identity providers, and three OAuth flows (client credentials, authorization code, token exchange). It does not name Ping. Do not write that it does.

**Hosts.** Every host the labs show stays on `.example` or `.invalid`. Use `https://sts-issuer.aws-account-1.example` and `https://oidc.eks.region-1.example/id/EXAMPLE0CLUSTER0ID` (the latter is already in trusted-issuers-LAB). A gotcha says: "The real issuer string is on the vendor's documentation. The host shown here is a stand-in on .example." Use ARNs with the AWS documentation account `111122223333`.

## Part A: trusted-issuers-LAB (`curtismu7/trusted-issuers-LAB`; your local copy may be behind, so start the worktree from `origin/main`)

It already has `eks` (measured on Privilege Federated Identity) and `spiffe`. Add **one** issuer: `aws-sts`, "AWS IAM outbound identity federation".

1. **`data/issuers.json`.** Add the entry in group "Workload platform", after `eks`, copying `eks`'s field shape.
   - `sub` is the role ARN.
   - `claims` are `{"https://sts.amazonaws.com/": {"principal_id": "<role ARN>"}}`.
   - `hasIat: true`; `hasNbf`: set it from the source, or `false` with a gotcha saying it is not documented.
   - `shape.evidence: "docs"`, with a new source id.
   - Gotchas:
     - one issuer per AWS account, read with `GetOutboundWebIdentityFederationInfo`;
     - the JWT-SVID variant carries only six claims, so pin `sub` and not `principal_id`;
     - the feature must be enabled in the account before a token is issued (source: the API page above, "enabled/disabled status").
2. **`data/sources.json`.** Add the two AWS doc pages above as `docs` sources. The host rule (`server/src/data.js:194-202`) allows only `docs.pingidentity.com` in `sources[].where`.
   - Extend that exception with **`docs.aws.amazon.com` only**, still in `sources[].where` only.
   - The claim key `https://sts.amazonaws.com/` is a claim name, not a host the lab calls. Allow it **only** as a key inside an issuer's `claims`.
   - Add a test for each: the allowed case passes, and the same host anywhere else still fails.
   - If the validator's design makes either allowance impossible without a wider change, write BLOCKED.
3. **`data/matrix.json`.** Add four cells, one per surface, each with a 1–500-character note:
   - `privilege-fi`: `configurable` / `lab-reading`. "Federated Identity takes an OIDC issuer with a JWKS. An AWS STS token on Privilege is not measured."
   - `p1-exchange`: `configurable` / `lab-reading`, the same limits as `eks`.
   - `p1az-oauth`: `unknown` / `unverified` / `unsourced`.
   - `pf-idjag`: `na`. "An AWS workload token is not an ID-JAG."

   Never `supported`: that needs `docs` or `measured` evidence about the Ping surface, and we have neither.
4. **`server/src/config.js:19` `PLATFORM`.** Leave `aws-sts` on the default `'oidc'` and say why in a comment.
5. **Count pins: 14 becomes 15, 56 becomes 60.**
   - `server/test/data.test.js:15,16,18,23`; rename the test title "fourteen" to "fifteen".
   - `server/test/server.test.js:114,124`.
   - `server/test/engine.test.js:36` (`15 * (17 * 4 + 5)`).
   - `data.test.js:30`: issuers no lab shows becomes `['aws-sts','docker-sensor','eks','pingam']`.
   - Text: README.md:3 and :18 (list and "60 pairings"), docs/talk-track.md:5, package.json:6, CLAUDE.md:3, content-pack.json:111 (`4 surfaces × 15 issuers`), docs/shelf-entry.json:6.
   - Leave the historical `docs/specs/2026-11-27-step2-web-page.md` alone.
6. `engine.test.js:23-36` "every issuer, every surface, every break-it" must pass for `aws-sts` with no special case. If a break-it's expected outcome differs, write BLOCKED with the case; do not special-case it.
7. `npm run doctor` and `/api/health` stay green (`validateData` runs there). Run `npm test` in the worktree (locally, no Air) and paste the counts; the PR's CI is the full proof. Browser check: the new row in the matrix and its four cells at 1600px and 375px, light and dark.

## Part B: workload-identity-LAB (`curtismu7/workload-identity-LAB`; start from `origin/main`)

Today it has **one** hard-coded mock issuer (`server/src/keys.js:7-10`) and one registered gateway identity (`server/src/mockGateway.js:9-14`). Add an **Issuer** choice in Mock with three options:
- **Ping (mock PingFederate)**, the current one and the default;
- **AWS IAM outbound federation**;
- **AWS EKS service account**.

1. **`server/src/issuers.js` (new).** One entry per issuer: `{id, name, issuer (.invalid host), sub, aud, claims, kid, source}`. Shapes as in section 0. The Ping entry equals today's constants exactly.
2. **Keys.** One RSA-2048 key per issuer (RSA only; never EC, `CLAUDE.md:29`).
   - `jwks(issuerId)` publishes that issuer's key.
   - `GET /api/idp/jwks?issuer=<id>` (no parameter means Ping, as today).
   - `GET /api/idp/meta?issuer=<id>`.
3. **Mint.** `POST /api/idp/token {issuer}` mints with that issuer's claims. The `labelled` text names the issuer: "mock-issued AWS-shaped token (education: raw token shown)".
4. **Gateway.** The mock gateway holds one registered identity **per issuer**, and `validateWorkloadToken` picks it by the token's `iss`. The check order stays `signature, issuer, audience, required-claims, lifetime, grant` (pinned by `test/trace.test.js`).
   - New corrupt option **"from another issuer"**: present an AWS-minted token where the Ping identity is expected. It must fail at `issuer` (test).
   - The required claim per issuer: Ping as today; AWS STS `sub` equal to the role ARN; EKS `sub` equal to the service account.
5. **UI** (`web/src/App.jsx`).
   - An Issuer select beside the existing corrupt select, with the same control style.
   - The console-map table (598-612) shows the chosen issuer's Issuer, JWKS URL, Audience and Required claims.
   - Add one sentence under the kinds table: "The token can come from any OIDC issuer: Ping, AWS (outbound federation or EKS), Kubernetes, GitHub Actions."
6. **Diagram.** `server/diagrams/workload-identity.json` node `mint` says "client_credentials → JWT", which is wrong for AWS. Change its label to "issuer mints a JWT", and keep the node ids so tests and the kit still match.
7. **Real is unchanged.** `IDP_PROFILES` (pf, p1) is untouched, and the Issuer select is hidden in Real with one line: "Real uses your PingFederate or PingOne profile; the AWS issuers are Mock only."
8. **Pins and text.**
   - `test/core.test.js:32` (default `iss`) must stay green unedited.
   - `postman/spec.json:35-38` still asserts `.invalid`. Regenerate the collection with the generator (README:35), never by hand.
   - Update README.md:7,18, content-pack.json:7-8, docs/talk-track.md:5-7, and the test counts in `CLAUDE.md:13`.
9. **Tests.**
   - Each issuer mints, verifies and is allowed at its own identity.
   - Each AWS token is refused at `issuer` on the Ping identity.
   - The JWT-SVID shape is out of scope here; trusted-issuers covers the claim list.
   - Netguard stays at zero outbound calls in Mock (the existing test).
10. Run `npm test` in the worktree (locally, no Air) and paste the counts; the PR's CI is the full proof. Browser check: each issuer's run and the "from another issuer" refusal, at 1600px and 375px, light and dark.

**After B merges (park it if it has not):** in trusted-issuers-LAB `data/seen-in.json:187-198`, add `eks` and `aws-sts` to the `workload-identity-lab` entry's `issuers`, with B's merged 7-character commit as `checkedAtCommit`. Shrink `gap-unshown-issuers` and update `data.test.js:30` to match. That is a third small PR on its own branch, `chore/seen-in-workload-identity`.

## Rules
- Rulebook first: `/Users/cmuir/Development/STANDALONE-RULES.md`.
- Never edit vendored files (`standalone-ui.css`, `mode-modal/`, `top-menu/`, `diagram-kit/`, `floating-dialog/`, `run-observability/`, `talk-track/` and anything with a `.sha256` pin).
- Mock only; no live credentials.
- **No Air (owner, 2026-12-04): the MacBook Air is not available.** Do not use `air-test`. Run `npm ci`, tests and builds locally, one heavy command at a time (this Mac is short of memory; check `uptime` first and wait if the load is above 60). Say in the report that they ran locally.
- Worktrees only, explicit staging, no AI attribution, GitHub account `curtismu7`.
- workload-identity-LAB is marked converted in `~/Development/UI-STANDARD-STATUS.md`. Keep it so, and add a dated note to its row with the PR link. Do the same for trusted-issuers-LAB.
- No Privilege object is created or renamed (rule 28 does not change anything here).

## Out of scope
Calling AWS; Real-mode AWS minting; the X.509 variant; Credential Broker's own flows (Ping does those through token exchange; see p1-third-party-exchange-LAB and obo-lab-LAB).
