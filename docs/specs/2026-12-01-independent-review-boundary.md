# Independent review boundary spec

**Status:** built · documentation checks complete; independent review and owner approval pending  **Owner:** curtismu7

## Goal

Make every final-UI independent review reproducible and credential-free. During the HITL pilot, a builder copied a real provider credential into temporary reviewer configurations and sent the patch through an ad-hoc provider API. That must not recur.

## Acceptance criteria

1. `docs/NEW-UI-1-ONE-APP.md` requires the exact saved merge-base-to-HEAD diff to go through a read-only harness subagent; it forbids copied provider configuration/credentials, ad-hoc provider API review, and reviewer edits to the implementation worktree.
2. The same section distinguishes a failed provider/CLI invocation from an independent review, and requires the reviewer identity, exact head, findings and resolution to be recorded.
3. A shared defect requires a canonical, separately reviewable fix and failing-first proof, not a vendored exception, forced click or weakened checker.
4. `git diff --check origin/main...HEAD` succeeds; the committed diff touches only this specification and the review-boundary runbook paragraph, with no configuration or credential value. A repo-wide fleet drift result is compared with current `origin/main`, not described as caused by a documentation-only diff or silently called V1-only.

## Unhappy paths

- Provider authentication fails or the CLI cannot run: review is not performed and remains pending.
- A reviewer proposes changes: record each finding and its resolution in the PR review and conversion record; give the changed exact head another independent review.
- Evidence came only from the builder: identify it as builder-run, not independent evidence.
- The defect is in a shared source: keep the lab vendored copy unchanged and open a separate canonical repair.

## Out of scope

- HITL implementation, accessibility/phone Story repair, app conversion, deployment or visual approval.
- Credential rotation, storage, source paths or values. Those are handled privately with the owner.
- Any provider integration, new package, server, container or tenant change.

## Protected / must not break

- Existing independent review and owner visual-approval gates.
- Canonical component pins and failing-first regression requirements.
- The already merged final-UI lessons; no rewritten history.

## Verification plan

Read the exact committed diff, verify its two-file scope and `git diff --check`, and obtain independent harness review of that diff. No UI browser or application test is applicable to this documentation-only change. Open a draft PR only; owner review and merge decide completion.
