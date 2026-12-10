# Quote the recorded refusal text

**Tier:** 2 · **Owner:** curtismu7 · **Scope:** canonical Console refusal wording, then HITL's byte-for-byte vendor copy after merge.

## What and for whom

A presenter must see why a run was refused. HITL's `demo-hop/1` evidence records its exact policy explanation in `response.text`, as other textual demo hops do. Console currently only reads `decision.reasons` or a structured response body, so it substitutes a hop name and hides the recorded reason.

## Acceptance criteria

1. A denial hop with an exact `reason:` line in `response.text` shows that line, not a guessed policy or merely the hop name.
2. Structured `decision.reasons` and response-body reasons retain their existing precedence.
3. The Console quotes only recorded evidence and does not request or call anything differently.
4. A canonical regression fails before the fix and passes after it; the mock mirror and both pins are current.

## Unhappy paths

- An absent or malformed response keeps the existing hop wording fallback.
- A structured body reason avoids repeating the same explanation.
- HITL retains its existing decision engine and mock hops.

## Out of scope / gate

No unrelated Console sizing change, other lab edit, deployment, live tenant or Real gateway call. Vendor only merged canonical bytes. Independent exact-diff review and exact-head CI precede merge; HITL deployment needs separate owner approval.
