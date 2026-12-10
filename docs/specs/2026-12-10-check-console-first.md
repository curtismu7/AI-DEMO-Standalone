# Console-first static criterion spec

**Status:** draft  **Owner:** curtismu7

## Goal

Extend `scripts/check-agent-standard.mjs` with criterion `29.console`, for owners converting agent labs to the required two UIs. Reuse criterion 24's resolved, rendered, vendored-kit imports: a lab with the agent kit must render `ConsoleViews`; rendering `ConsumerViews` is a failure even beside a valid Console. A lab without the agent kit is N/A.

## Acceptance criteria

1. A rendered, kit-resolved `ConsoleViews` call passes when no kit-resolved `ConsumerViews` call is rendered.
2. An agent lab with no such Console call fails; a consumer-view lab fails at its call site, whether or not it also has a Console call.
3. An edited/non-vendored wrapper, a local same-named component, or a reference only in a comment/string cannot pass.
4. A lab without the agent kit gets N/A. Existing criteria 24–28 retain their behavior.
5. The existing held-lab behavior applies: non-enforced labs are advisory unless `--enforce` is passed. No lab is added to `scripts/agent-standard-enforced.txt`.
6. The checker is run read-only over every available lab and the results are reported, including skipped checkouts.

## Unhappy paths

- Multiple Console calls pass; any resolved consumer call contributes its own failure.
- No rendered call, unresolved imports and edited wrappers produce no location rather than an invented kit location.
- The scanner does not execute lab code. Browser first-screen/first-render behavior, router conditions, spread props and full Console behavior remain unverified by this criterion.

## Out of scope

No lab conversions, real UI compliance approval, browser proof, CI-list additions, deployment or merge. Do not claim this static check proves the Console is what renders first or satisfies first-viewport geometry.

## Protected / must not break

Existing 24.layout/25.startover route resolution, unrelated criteria, the read-only checker contract, and the existing report-only/enforced behavior.

## Verification plan

Add the four required fixtures before implementation and demonstrate the new assertions failing on the unmodified checker. Run the focused test and complete repository Node tests on the MacBook Air. Compare the fleet scan against a saved origin/main baseline, separating pre-existing 24–28 failures from new 29.console findings. Obtain independent review of the exact saved diff, then publish a normal PR and observe its exact-head CI. Never merge, pin submodules or deploy.

## CI effect

The meta workflow does not use `--enforce`, and `agent-standard-enforced.txt` is currently empty, so adding this criterion alone creates no newly held failure on meta `main`. Other labs remain advisory there. The reusable `lab-standards` workflow intentionally calls the checker with `--enforce`: once it consumes this checker from `main`, an opted-in agent lab with a new `29.console` FAIL will fail that already-enforcing job. No workflow or enforced-lab setting is changed by this patch.
