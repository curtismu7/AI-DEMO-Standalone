# Recorded Real runs in Mock spec (criterion 30, proposed)

**Status:** agreed 2026-12-07 (owner answered all six questions). Build after kit round 6; criterion 30 is added to the final UI standard when the shared folder merges.   **Owner:** curtismu7   **Tier:** 2 (public repos, colleagues and hosted Mock show the result, and the input is a Real token)

## Goal

Mock today draws made-up tokens, claims and gateway answers. When a lab has run a use case in Real, Mock should show **that run's real shape**: the real claims, scopes, `act` chain, policy decision and gateway answer, with every identifier scrubbed. When no recording exists, Mock keeps its made-up data. Owner, 2026-12-07: "We want to use real data, tokens etc in mock mode. If real has never run, then we have to use made up data … if we have run a real prompt already, then try to reuse that data."

The browser never holds a Real token (the server redacts it: `shared/hop-detail/hopDetail.mjs` `redact`, `[redacted-jwt]`), so a recording is made **on the server**, from the raw run, by one shared scrubber.

## Owner decisions (2026-12-07, binding)

1. **Committed in the lab.** A recording is a reviewed file in the lab repo (`recordings/<use-case>.json`). Every clone, colleague and hosted copy gets the same Mock.
2. **Hosted and video takes may show it: committed recordings only**, always labelled. Never a local, uncommitted one.
3. **First labs:** poppy-demo, hitl-mfa-lab and pingair-agent-governance, with their consumer-first PRs. Every other lab adds it in its Agent + Evidence wave PR.
4. **Automatic when present.** Mock uses the recording for a use case when one exists, else made-up data. The evidence always says which.
5. **Any reviewer may approve a recording PR**, with the review checklist filled in and `check-recordings`, gitleaks and forbidden-strings green. The author never approves their own recording, and no agent merges one.
6. **Stale on a lab version change, or after 90 days** (owner, 2026-12-07: "add also after 90 days"). A recording whose `labVersion` no longer matches, or whose `recordedAt` is more than 90 days before today, is ignored and Mock falls back to made-up data; the doctor says "re-record UC8" and why. From day 76 the doctor and `check-recordings` warn ("expires in N days"). The warning never fails CI, so an unrelated PR is never blocked by a recording's age.

## Design

**One shared folder, `shared/recordings/` (one change, one file; vendored byte for byte with a `.sha256` pin):**

| File | Does |
|---|---|
| `capture.mjs` (server) | Holds the **last Real run's raw hops in memory only** (never on disk, never logged), per use case, and builds a recording from it on request. |
| `scrub.mjs` (server) | Turns raw hops into a recording (rules below). Fails closed. |
| `replay.mjs` (server) | Loads `recordings/*.json` at start, validates them, and gives the lab's Mock a run for `(useCase, params)` or `null`. |
| `check-recordings.mjs` (CI) | Scans every committed recording for anything the scrubber should have removed. |
| `RecordingBadge.jsx` + CSS | The "Recorded from Real, <date>" label in the evidence and the step detail. |

**1. Capture (Real only, explicit).** After a Real run, the details page's Run file area shows **Save as recording** (Real mode only, next to Save run). It calls the lab's `POST /api/recordings/capture { useCase }`. The server scrubs the run it holds and returns the scrubbed JSON **as a download**. Nothing is written into the repo by the server. The presenter reviews the file and commits it through a PR. A run that was refused, held or errored can be recorded too (the refusal is the lesson), but a run that is still in flight cannot.

**2. Scrub (allow-list, fail closed).**
- **Tokens are re-issued, never kept.** Each JWT is decoded. Its header keeps `alg`, `typ` and `kid` (the `kid` replaced by `recorded`). Its payload keeps an **allow-list** of claims: `iss`, `aud`, `scope`/`scp`, `act` and `may_act` (recursively), `client_id`, `azp`, `sub`, `exp`, `iat`, `nbf`, `auth_time`, `amr`, `acr`, `cnf`, `authorization_details`, `token_type`, plus a per-lab extra list. Any other claim is dropped. The signature is replaced with the base64url of `recorded-not-valid`, so the token can never be replayed against a real system; a lab whose Mock verifies tokens re-signs with its Mock key instead.
- **Identifiers are replaced with stable fakes.** Each distinct value gets one fake, so the chain still reads (the same `sub` in two tokens stays the same fake):
  - emails and names become the lab's cast persona (`shared/brand`);
  - UUIDs (environment, tenant, user, client and app ids) become `00000000-0000-4000-8000-00000000000N`;
  - PingOne, Privilege and gateway hostnames become the shared placeholders (`auth.pingone.example`, `gateway.example`);
  - IP addresses, device names and session ids become fakes.
- **Bodies.** Request and response bodies go through the same pass, then through `redact` with `tokens: 'redact'` for anything not re-issued. Secrets stay write-only (as today).
- **Times.** They are stored relative to the run's start. Replay shifts them to "now", so an `exp` reads as valid, as it did live.
- **Fail closed.** If, after scrubbing, the output still holds an `eyJ` token that was not re-issued, a UUID that is not a placeholder, an email outside the cast, a hostname on the lab's Real-host list, or any `forbidden-strings` hit, capture refuses with the reason, and nothing is downloaded.

**3. Replay (Mock, automatic).** At start, the lab's Mock server loads `recordings/*.json` through `replay.mjs`. A recording file is `{ format: "recording/1", useCase, params, recordedAt, labVersion, outcome, hops, reply }`. For a Mock run of `(useCase, params)`:
- an exact match on use case **and** parameters (for example the same flight and cabin) gives the recorded hops, with the outcome and reply of the recording;
- anything else, or an invalid file, gives today's made-up run. An invalid file is reported by the doctor and ignored, never fatal.

Recorded hops carry `source: "recorded"` and `recordedAt`. The run's outcome must equal what the made-up run gives for the same input (a test checks this), so the story and the lesson never change. Only the data becomes real.

**4. Labels (never silent).**
- The evidence column shows "Recorded from Real, 7 Dec 2026" (the badge) on every recorded run, and each step detail repeats it.
- The made-up run shows nothing new.
- The mode notice's Mock line becomes: "Nothing on this page reaches a real system. Some runs replay a scrubbed recording of a real one." (`shared/mode-modal`, one string; owner wording check at review.)
- The consumer view shows no badge (criterion 29.6 keeps the turn clean); the details page always does.

**5. Tests and takes.**
- Goldens and unit tests run with `MOCK_RECORDINGS=off` (made-up data, stable), plus one test per committed recording that replays it and checks its outcome.
- Video takes may use committed recordings (decision 2). A take that must not change sets `MOCK_RECORDINGS=off`.

**6. Network and modes.** Replay is a file read: Mock still makes no network call (netguard `attempts: 0`). Capture exists only when Real is opted in. The capture route returns 404 in Mock and in hosted.

## Acceptance criteria (each a runnable check)

1. `node --test shared/recordings/*.test.mjs` passes:
   - a raw run with a real-shaped JWT, an email, a tenant UUID, an `Authorization` header and a `client_secret` comes out with a re-issued token (allow-listed claims, `kid: recorded`, invalid signature), cast persona, placeholder UUIDs, `[write-only]` secret, and the same fake for a repeated `sub`;
   - an unknown claim is dropped;
   - an input the scrubber cannot clean (for example a JWT inside a base64 blob) makes capture refuse.
2. `check-recordings.mjs` fails on a planted real-looking UUID, email, non-re-issued `eyJ` or Real hostname, and passes on the scrubber's own output. It runs in meta CI and each lab's CI.
3. Lab server: with `recordings/uc8.json` present, a Mock UC8 run returns recorded hops labelled `source: "recorded"`. The same run with other parameters, with `MOCK_RECORDINGS=off` or with a corrupt file returns the made-up run (the corrupt file is reported by the doctor). Both runs have the same outcome. With an injected clock, a recording 89 days old replays, one 91 days old gives the made-up run with the doctor's reason, and one 80 days old replays with the "expires in 10 days" warning.
4. The capture route returns 404 in Mock and in hosted; in Real it never writes to disk (test the file system), and the raw run is gone after Start over or a restart.
5. Web: the details page shows the badge on a recorded run and not on a made-up one, in both themes. The consumer view shows none. Save as recording is visible only in Real.
6. Live (owner's go, Real): record UC8 in pingair-agent-governance, review the file against the checklist (below), commit it via PR, then check Mock and the hosted copy show it with the badge.

## Unhappy paths

- No Real run yet: made-up data, no badge.
- A recording from an older lab version (hop kinds changed): `labVersion` mismatch → ignored, doctor says "re-record UC8".
- A recording older than 90 days: ignored on the next server start or run (made-up data, no badge), doctor says "re-record UC8: older than 90 days". Hosted and takes change on that day too, so re-record before it (the day-76 warning).
- The Real run was refused or held: recordable; the replay shows the same refusal.
- A scrub miss: CI's `check-recordings`, gitleaks and forbidden-strings fail the PR; the reviewer's checklist is the last line.
- Two presenters record the same use case: the PR conflict is the signal; the newer recording wins by review.
- A recording revealing policy names or door names: allowed (they are demo objects under the naming convention), but no tenant id.

## Review checklist (in each recording PR; any reviewer but the author, decision 5)

No real email, name, tenant or environment id, hostname or IP; every token's `kid` is `recorded`; `check-recordings` output pasted; the outcome matches the made-up run.

## Out of scope

- Recording the agent's LLM traffic (Polaris; #103) or model output beyond the shown reply.
- Recording in hosted.
- Editing a recording by hand (re-record instead).
- Any change to Real mode's behaviour.

## Protected / must not break

- Mock makes no network call; hosted stays Mock only.
- A raw Real token never reaches the browser, a log or the disk.
- Secrets stay write-only (`hopDetail.mjs`).
- Outcomes, refusal wording and the story's lesson are unchanged.
- The consumer view stays clean (criterion 29).
- Goldens stay stable (`MOCK_RECORDINGS=off`).

## Verification plan

Meta PR for `shared/recordings` (tests first, then an independent review of the diff). Then the three first labs, one PR each, built with their consumer-first PRs. Browser check of badge and wording in both themes. The live capture of criterion 6 happens only after the owner says go. When agreed, the final UI standard gains criterion 30 pointing here, and the consumer-agent handoff gains the per-lab steps.
