# Lab stylesheet check follows conversion: spec

**Status:** draft   **Owner:** curtismu7

## Goal
A change to `shared/standalone-ui.css` no longer turns CI red in labs that are not converted to the final UI. Each lab's `scripts/check-ui-standard.sh` applies the rule the meta repo's `ui-patterns` gate already applies (standard §6, 2026-12-03): an old copy of the sheet waits for conversion; a hand-edited copy never passes.

## Acceptance criteria (`node --test test/check-ui-standard.test.mjs`)
1. A copy equal to the shared sheet passes.
2. No `docs/FINAL-UI-CONVERSION.md`, copy equal to a version listed in `scripts/ui-sheet-versions.txt`, pin matching: passes and says the copy is older.
3. The same copy in a lab that has `docs/FINAL-UI-CONVERSION.md`: fails.
4. A copy matching no listed version fails, converted or not, even when re-pinned.
5. A listed older copy that does not match the lab's pin fails.
6. CI path (no local meta checkout): the sheet and the version list are both downloaded.
7. A pin written as `<hash>  <path>` (some labs) is accepted.
8. `--pin` still refuses a copy that differs from the shared sheet.

## Unhappy paths
- Version list cannot be downloaded (outage): say so and check the pinned hash only, as today when the sheet cannot be downloaded.
- Downloaded list is not a list (error page): treated as unreadable.
- Local sheet with no readable list beside it (not an outage): a copy that differs fails.
- No copy, or no pin file: fails, as today.

## Out of scope
- Re-vendoring any lab's stylesheet.
- Converted labs: they still need the newest sheet.
- Other vendored files (top-menu, story and so on).
- The Rule 24 block after `exit` that never runs (recorded in `docs/final-ui-standard/BUILD-MAP.md`).

## Protected / must not break
A hand-edited vendored sheet must still fail CI.

## Rollout (owner's go before any lab is touched)
Copy `shared/check-ui-standard.sh` over `scripts/check-ui-standard.sh` in each unconverted lab whose script downloads the shared sheet, keeping that lab's `copy_rel` line. One PR per lab, merged only when that lab's CI is green. Labs whose script checks the pin alone are not affected and are left as they are.

## Verification plan
The tests above; a dry run of the new script against every lab's `origin/main` files before the rollout; an independent review of the diff before merge.
