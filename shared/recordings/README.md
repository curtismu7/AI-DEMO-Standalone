# recordings: recorded Real runs in Mock (criterion 30)

Spec: `docs/specs/2026-12-07-recorded-real-runs.md` (owner decisions 1 to 6 are binding).

Mock replays a scrubbed, committed recording of a Real run when one matches the use case and its parameters exactly. Otherwise it keeps its made-up data.

## Vendor (byte for byte, pinned by `recordings.sha256`)

| File | Where in the lab | Does |
|---|---|---|
| `scrub.mjs` | `server/src/recordings/` | Turns raw hops into a recording. It fails closed. It imports `../hop-detail/hopDetail.mjs`, so also vendor `shared/hop-detail/hopDetail.mjs` to `server/src/hop-detail/`. It needs this version (`WRITE_ONLY`, `TOKEN_KEYS` exports), so `recordings.sha256` pins it as `../hop-detail/hopDetail.mjs`: re-vendor the two together. |
| `capture.mjs` | `server/src/recordings/` | Holds the last Real run in memory only. Handles `POST /api/recordings/capture { useCase }`. |
| `replay.mjs` | `server/src/recordings/` | Loads `recordings/*.json` at start and gives Mock the recorded run, or `null`. |
| `check-recordings.mjs` | run from the meta checkout | The CI scan. It runs in meta CI and in `lab-standards.yml`, so labs need no copy. |
| `RecordingBadge.jsx`, `recording-badge.css` | `web/src/recordings/` | The "Recorded from Real, 7 Dec 2026" label. |

A lab that ships recordings also passes the Mock line that says so to its mode modal: `<ModeModal ... lines={{ mock: MOCK_LINE_WITH_RECORDINGS }} />` (exported by `shared/mode-modal/ModeModal.jsx`). Labs without recordings keep the default line.

## Wire it into a lab server

```js
import { createCapture } from "./recordings/capture.mjs";
import { loadRecordings } from "./recordings/replay.mjs";
import config from "../../recordings/recordings.config.json" with { type: "json" };

const capture = createCapture({ mode: () => state.mode, hosted: () => HOSTED, scrub: config });
const recordings = loadRecordings({ dir: path.join(ROOT, "recordings"), labVersion: pkg.version });

app.post("/api/recordings/capture", capture.route);                          // 404 in Mock and hosted
// after each Real run:  capture.hold(useCase, { params, hops: rawHops, reply, outcome, startedAt, labVersion: pkg.version });
// on Start over:        capture.clear();
// a Mock run:           const rec = recordings.find(useCase, params); if (rec) return rec; else run the made-up data
// the doctor:           checks.push(...recordings.doctorChecks());
```

`recordings/recordings.config.json` is committed in the lab:

```json
{ "cast": [{ "name": "Emma Hartley", "email": "emma.hartley@pingair.example" }], "realHosts": ["<the lab's gateway and API hosts>"], "extraClaims": [] }
```

- `cast` is the lab's personas (`shared/brand`). Each real email and name maps to a persona; a cast name found in the run stays itself.
- `realHosts` lists the hosts that must never appear, and it is required: with none, the capture route refuses (422), replay ignores every recording (the doctor says why) and `check-recordings` fails the folder. PingOne, Ping Identity, `ping-eng.com`, `*.ping-devops.com` and `procyon.ai` are always included.
- Secrets are judged by key before value: a `client_secret`, `private_key`, `password` (also `passWord`, `pwd`, `passphrase`), `otp`, `pin`, `mfa_code`, the Privilege agent key (`X-Agent-Access-Key`, `accessKey`, `agentKey`) or `Ocp-Apim-Subscription-Key` is `[write-only]` whatever its type (string, number, object, array), and headers are read as name/value pairs in every shape: a Node `rawHeaders` array, a flat string array under any `headers` key, `[name, value]` tuples, HAR `{ name, value }` and Postman `{ key, value }` objects (also with `val`), and a split `{ type: "Bearer", value }`; the name field is never itself a secret. `key` and `signature` fields (`x_amz_signature`) are secret, and so are `?key=`, `?sig=` and `X-Amz-Signature=` query parameters and `token: <value>` in text. A boolean under a secret-named key is kept (a flag cannot hold a credential). Token types and token counts are shown only by key and value: a `*token_type` that is a token-type URN or `Bearer`/`DPoP`/`N_A`, and a `*_tokens` count that holds only numbers; anything else under those keys is redacted. Opaque credentials in text (Bearer, Basic, API-key prefixes, `x-goog-api-key`, `x-amz-security-token`, `name=value` secrets) use the run-observability masker's patterns. `sub`, `act.sub`, `client_id`, `azp` and `user_id` always get placeholder UUIDs; a person's name becomes a cast persona. Person names are: `given_name`, `username`, `display_name` and the like anywhere; a person-prefixed `*_name` (`customer_name`, `passenger_name`, ...); the parts of a PingOne `name` object (`formatted`, `given`, `family`); and a bare `name` (1) inside a person object (`user`, `customer`, `profile`, `owner`, ...) or token claims, (2) beside a person field (`sub`, `email`, `user_id`, `username`, `given_name`, `phone`), or (3) beside an `id` or under tool-call `arguments` when it looks like a person's name (2-4 capitalised words). Any other `name` (an MCP tool, a header, a fare) stays as it is. Params are scanned too. The scan fails a string under a person key that is not a cast name, and any collected real name that survives the scrub (capture then answers 422). Percent-encoded text (decoded until it stops changing, up to 5 rounds) and UTF-8 base64 blobs are scrubbed and scanned decoded.
- One file per (use case, params): with two, replay keeps the first by file name and the doctor says which it ignored; `check-recordings` fails the folder.
- Limits: the capture route answers 413 to a body over 16 KB. A raw run over 256 KB is not recorded, and a single text over 32 KB in it is dropped (`[omitted: N KB of text]`). Replay ignores a recording file over 256 KB, and the scan fails a string over 32 KB or a dotted word over 253 characters (the doctor or CI says which). The scans run in linear time: emails and hosts are judged word by word.
- `extraClaims` lists claims the lab needs kept beyond the allow-list.

## Rules the code keeps

- **Re-issued tokens**:
  - Allow-listed claims only (`ALLOW_CLAIMS` plus `extraClaims`; `act` and `may_act` are filtered recursively).
  - `kid: "recorded"` and the signature `base64url("recorded-not-valid")`.
  - Time claims and hop times (epoch ms) are stored relative to the run's start; `relTimes` lists the JSON pointer of each rebased hop number (inside a JSON-string body: `<pointer to the string>#<pointer inside it>`). Replay shifts exactly those to now: a small offset (`t: 350`) or epoch seconds stay as recorded.
- **Stable fakes**:
  - UUIDs become `00000000-0000-4000-8000-00000000000N`.
  - Emails and names become the cast.
  - PingOne hosts become `auth.pingone.example`; other Real hosts become `gateway.example`.
  - IPv4 addresses become `192.0.2.N`; session and device ids become `session-N`.
- **Secrets** stay `[write-only]`. Opaque tokens become `[redacted]` (`redact`, `tokens: 'redact'`).
- **Fail closed.** If any of these is left, capture refuses with the reason (never the value):
  - an `eyJ` that was not re-issued;
  - a UUID that is not a placeholder;
  - an email outside the cast;
  - a Real host or a non-placeholder IP;
  - an encoded blob holding any of these;
  - a forbidden string.
- **Stale.** A recording is ignored, and the doctor says why ("re-record UC8: ..."), when:
  - its `labVersion` differs from the lab's;
  - it is more than 90 days old.

  From day 76 the doctor and `check-recordings` warn "expires in N days". The warning never fails CI.
- **`MOCK_RECORDINGS=off`** turns replay off. Use it for goldens and for takes that must not change.
- **Labels.** Every recorded hop carries `source: "recorded"` and `recordedAt`. The badge shows on the details page, never in the consumer views (criterion 29.6).
