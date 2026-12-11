# Auto Story: completed retries resolve their held answer

## Scope

Owner-authorized follow-up to PR #1306. This repair keeps the published `/api/story` walk keys and order. It must not change `autoScript.js`, approval outcomes, or a consumer's existing view/query defaults.

## Defects

**A completed retry can be mistaken for a still-pending hold.** `autoHost` currently reads only `busy`/`held`. A lab can keep `held` true until its reveal advances, even though the same run has produced a terminal reply. The hold's following answer then records a marker with no matching run transition and is skipped.

There is no second routing change in this repair. An earlier draft referred to `Console.js`, `ConsumerSite.js`, and `clearConsoleView()`, but those symbols are not present on this baseline. Existing route and legacy Story behaviour stays untouched.

## Acceptance

- After one prompt has reached a hold, a visible terminal answer resolves that hold even if the adapter has not yet cleared its reveal status. It is also the target of that prompt's answer step; a resolved wait alone must not cause the answer to be skipped. Without a prior hold, a terminal answer never resolves a hold.
- The host records a non-retry view switch, re-reads the run, and synchronously completes the current wait. No additional prompt, approval click, or transfer is emitted.
- Normal/Play/manual walks cover the sequence allow → approve-and-retry → hard refusal at normal and reduced motion. Next and Play use the same markers, and a late effect cannot use stale data.
- Existing Console query handling, legacy Story routing, and non-Story consumption are not modified.

## Invariants

- The server `/api/story` payload, step keys/order, and `video/captions.md` hashes preserve their documented write-authority/missing-writer/`auto-story-overrides` policy. This PR emits no unrelated wording.
- Only the lab's own run engine emits `/api/transfer`. Shared Story never issues tool requests or fabricates refusals.
- Real mode never auto-approves; an ordinary manual hold keeps its reply blocked until the actual outcome resolves.
- Consumer defaults, hash routes, legacy tabs, and non-Story agents remain unchanged.

## Verification

- Targeted `.mjs` contract tests in `shared/story/`, whose fixture imports are valid, using `node --test`; required red-green mutation against `origin/main`.
- Native `createConsoleRoute` React metrics plus existing shared/agent-run and component suites; production mock build and recursive mirror comparison.
- Independent committed exact-diff review; full exact-head and merged-main GitHub CI (never a smoke-only pass).
- HITL separate byte re-vendor/pin PR with injected-server and production-proxy Chromium matrices: 1600×1000 and 375×812, light/dark, four exact Mock transfers `(120,300,300@retry,2500)`, hold/retry/step counts, zero unexpected page errors, Back/Exit/Reset/drag.
