# Prompt picker fill-only option

**Status:** draft — independent PR #43 reconciliation review reproduction  **Owner:** curtismu7

## Goal

Restore an explicit picker choice that fills a draft without submitting it. Shared #1193 intentionally made `fillInput: true` fill then send after 600 ms; retain that default and add `fillOnly: true` for an editable prompt picker such as mcp-elicitation-LAB's **All prompts**.

## Acceptance criteria

1. With `picker: { fillInput: true, fillOnly: true }`, selecting a prompt fills the existing composer and sends no request after the 600 ms auto-send interval. The visitor can edit it, then submit through the ordinary Send path.
2. Existing `fillInput: true` behavior still fills then submits once. Existing `onPick` callbacks when `fillInput` is absent remain unchanged.
3. The kit API documentation describes both modes and their precedence. Shared and mock vendored bytes/manifests match.

## Unhappy paths

- A draft containing edits is never replaced or sent by a delayed timer from a prior pick.
- A picker with no valid selection sends nothing.
- No extra submission occurs when the visitor sends a fill-only draft during or after the auto-send interval.

## Protected / out of scope

No change to normal picker submission, prompt matching, the multiline composer, Reset, live access, deployments, or any lab pin. No unrelated UI work.

## Verification plan

Add a failing-first timer-based regression using `fillOnly` before implementation, run the focused shared picker/consumer tests, then the mock web and native suites plus the build/security/proxy/diff gates. Obtain independent exact-diff review and exact-head CI before merge. Re-vendor the merged kit into the lab in its existing reconciliation worktree; do not deploy.
