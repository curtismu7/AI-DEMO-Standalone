# Paused Story terminal sends spec

**Status:** draft  **Owner:** curtismu7

## Goal
A send that rejects or reaches its bound while Play is paused must not disappear or be sent again when the viewer resumes.

## Acceptance criteria
1. With a send rejected while paused, Resume stops Play with `Play stopped: the question could not be sent.`, remains on the prompt, and makes exactly one `host.send` call.
2. With a send timed out while paused, Resume stops Play with the existing timeout message and makes exactly one `host.send` call; Next still carries on without resending that prompt.
3. Pending-send Resume still reuses the original request and bound, successful settlement advances once, and a later prompt can send after an earlier timeout. Back → Next → Play reuses the unresolved send by prompt and session; only the current replay waiter may advance its success, while old waiters and new sessions cannot.
4. `node --test shared/story/*.test.mjs` passes; the new regressions fail before the engine repair.

## Unhappy paths
- The old waiter must not overwrite a pause or manual-takeover message.
- Restart remains a new story whose own prompt may be sent.
- Late settlement after a timeout changes nothing.

## Out of scope
Retrying a failed or abandoned request, network timeouts in the host, new UI text, or any lab-specific Story wiring.

## Protected / must not break
One request and one bound per Play send; successful and pending Resume; Next/Back without timers; existing run waiting and manual-input behavior.

## Verification plan
Run the focused canonical tests red then green, the whole canonical Story Node suite, and an independent diff review. Re-vendor only the reviewed shared files into the A2A lab, then run its full test/build and paused-send browser gate. No live/Real calls or deployment.
