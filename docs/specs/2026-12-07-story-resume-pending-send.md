# Story Resume during a pending Play send spec

**Status:** built  **Owner:** curtismu7

## Goal

Play for me must survive Pause → Resume while its prompt's asynchronous `host.send()` is still unsettled. The resumed session reuses that request and advances to the prompt's following run step when it settles; it neither duplicates the prompt nor stops permanently.

## Acceptance criteria

1. With a deferred `host.send()`, Play → Pause → Resume → remaining hold leaves Play active on the same prompt and sends once.
2. After that pending send resolves, the current Play session advances exactly once to the following run trigger step and waits for the run.
3. Pause without Resume, manual takeover, Next, Back, Restart and Exit do not let the original send continuation advance their invalidated Play session. Existing regressions must continue to pass.
4. The existing send timeout, late rejection, host-confirmed run-start and already-sent prompt tests must continue to pass. No send is cancelled or retried.
5. `node --test shared/story/*.test.mjs` passes. Every kit lab runs the vendored `web/src/story` tests; run those greppable suites or disclose any that could not be run. No image/pod is started by this shared-code repair.

## Unhappy paths

- A pending send remains pending: the resumed hold waits, displays no duplicate prompt and does not navigate.
- The pending send rejects: the existing bounded error handling stops Play with its send-error wording.
- The pending send never settles: the existing timeout stops Play and leaves manual Next recovery.
- An invalidated send settles late: it does not navigate or overwrite a newer session's message.

## Out of scope

No UI/layout, wording, video, host, provider, Real configuration or dependency change. No merge, deployment or lab vendoring in this PR; consuming labs re-vendor the canonical files in their own PRs.

## Protected / must not break

Untrusted `host.send()` remains the only automatic send. One request per prompt, the run-start/wait boundary, bounded sends, manual-input authority, all Story events and byte-for-byte vendoring remain unchanged.

## Verification plan

Add the deterministic reproduction before changing the engine and capture its failure. After the minimal engine change, run the complete shared Story tests, the A2A worktree's vendored Story tests, and grep the kit lab suites in a clean clone of the pinned kit commit. Request an independent review of the exact base-to-head patch. The PR stays draft and unmerged pending review and the owner's direction.
