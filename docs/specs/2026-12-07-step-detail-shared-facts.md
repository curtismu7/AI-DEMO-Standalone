# Step detail: shared facts and per-token decoding (evidence kit round 5) spec

**Status:** built   **Owner:** Curtis (decided 2026-12-07, option A)

## Goal
The shared step detail (`shared/evidence/StepDetailPanel.jsx`) shows the facts labs were going to add through the round-4 `stepExtra` slot, so every lab gets them without code of its own: who answered the step's call, who decided, and each JWT decoded under the raw value that carries it. The `stepExtra` slot is removed.

## Acceptance criteria
1. A key-facts box (`sdp-facts`, `aria-label="Key facts of this step"`) sits after the call line and before the columns, with up to two rows:
   - **Answered by**: the hop's own `answeredBy` string (trimmed; the server's words, as aeroguard-agent-governance-LAB shows them) when present; otherwise the responding actor's label, read from the data: for an answer hop (`answers: n`, even one that records its own request, or an unambiguous reverse hop paired by `callOf`) the hop's sender; for a hop that made an API call and has a recorded response, or that a later hop in the run answers, the hop's receiver.
   - **Decided by**: `decision.by` when it is a non-blank string (trimmed).
2. A fact the hop does not have is not shown; with neither, the box is not rendered. Never "undefined", never a guess.
3. A hop that did not run (`verdict: "skip"` or `source: "not-run"`) or whose call failed (`verdict: "error"`) names nobody as Answered by, even with a stale `answeredBy` (aeroguard's rule).
4. Each JWT is decoded once per pane that shows its raw value, right under that pane: request tokens right after the Request pane, response tokens right after the Response pane. The combined decoded block at the bottom is gone (it also decoded request tokens a second time). A token echoed in both request and response is decoded under each. Values are the same redacted values shown today (`recordedDetail`); nothing is decoded that is not shown.
5. `stepExtra` is gone from `StepDetailPanel`, `FlowView` and `EvidenceColumn`; no `.sdp__extra` / `sdp-extra` remains. No lab passes it (checked on each lab's origin/main).
6. `actCheck` counts `act` only when `act.sub` is a non-blank string; `{ act: { sub: 5 } }` reads missing (done in #1047; test exists in `tokenAct.test.jsx`).

## Unhappy paths
- `answeredBy` not a string, or blank: falls back to the actor rule; `decision.by` an object or blank: no Decided by.
- A note (from === to) or a chat message with no API call: no Answered by unless the hop carries `answeredBy`.
- A call still waiting (no response and no later answer): no Answered by. A hold the gateway answered with a status (202, 428) was answered: it names the gateway.
- A non-JWT or cut-short token: no decoded card (existing decoder rules).

## Out of scope
HTTP in parts, Pop out / Dock, any change to `shared/json/JsonPane.jsx` or `shared/standalone-ui.css`.

## Verification plan
New tests in `shared/evidence/evidenceFive.test.jsx` and `shared/agent-run/evidenceColumn.test.jsx` fail on origin/main and pass after (except the redaction guard "a hidden value is never decoded", which pins today's behaviour and passes on both); `agent-ui-mocks/web` vitest (evidence, agent-run) and meta `node --test test/*.test.mjs` for evidence; pins checked with `shasum -a 256 -c`; Chromium screenshot of the panel at 1600x950, light and dark, with a JWT in request and response. PR opened, not merged.
