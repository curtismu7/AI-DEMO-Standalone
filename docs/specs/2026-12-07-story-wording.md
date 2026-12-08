# Story request and declined-hold wording spec

**Status:** implemented; verification in progress  **Owner:** curtismu7  **Tier:** 2

## Goal

Auto Story must describe a sign-in request as a request, not as a completed sign-in or token issuance. When a person declines or dismisses an approval hold, Story must say the call was not approved and nothing ran, rather than leaving it described as still waiting.

## Acceptance criteria (each one a runnable check)

1. A `sign-in` hop carrying only a request produces `The browser requests sign-in from the identity provider.` It does not claim sign-in completion or a token issue.
2. A run retaining its historical `held` hop after `holdApproved` becomes `false` produces a `Not approved` verdict, says `The call was not approved, so nothing ran.`, and describes the held step as not approved with nothing run.
3. `autoHost` observes the transition out of a hold, records the explicit `holdApproved: false` result from the view API, and rebuilds that prompt's existing bubbles and verdict with the corrected words. `ConsumerViews` forwards that explicit state; the host also treats an omitted property as unresolved.
4. A hold with no recorded resolution keeps the existing `Held for approval` wording. Existing approved, refused, narrowed and failed run outcomes are unchanged.
5. `node shared/story/checkPin.mjs --write` updates `shared/story/story.sha256`; `node --test shared/story/*.test.mjs` and `node --test test/*.test.mjs scripts/*.test.mjs` pass.

## Unhappy paths (each needs a check too)

- Deny and dismissal both map to `holdApproved: false`; neither claims that the tool ran.
- Missing or unknown approval state does not turn a hold into a decline.
- A historical hold record is retained as evidence; correction changes Story's narration, not the run record.

## Out of scope

No lab or vendored copy edits, UI layout changes, new prompts, approval-controller changes, tenant calls, deployment or merge. Labs supply the new explicit state when they adopt the shared kit.

## Protected / must not break

The Story engine, existing prompt selection, real-run evidence, Mock/Real hold safety, unrelated phrase wording and all vendored copies' byte-for-byte contract.

## Verification plan

Add regressions first and run them against unmodified `origin/main` for red evidence, then on `fix/story-wording` for green. Re-pin, run the two required Node suites, independently review the exact diff, and open a draft PR. Mark ready only after CI is green. No live tenant or lab browser check applies because no lab or visual layout changes in this shared wording-only PR.
