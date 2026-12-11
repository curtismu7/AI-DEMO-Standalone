# Console selection token scope spec

**Status:** draft  **Owner:** curtismu7

## Goal

Repair canonical CI without changing the reviewed Console appearance. Moving the global shared stylesheet forward invalidates the one-version grace allowance in already-converted labs that have still older copies. Keep the two Console aliases local to the Console stylesheet instead; restore `shared/standalone-ui.css` and its history list to their exact pre-#1322 bytes.

## Acceptance criteria

1. `git diff 12150ab85 -- shared/standalone-ui.css scripts/ui-sheet-versions.txt` is empty: no global sheet version transition remains.
2. Canonical, mock and lab `agent-run` trees stay byte-identical and pinned. `TopologyView.jsx` stays canonical-upstream-identical.
3. In light/dark desktop/phone, selected, selected-hover and busy-selected prompts retain the existing blue aliases, **4px** left indicator, underline, bold text, focus and **↻ Run again**. The aliases resolve to `--info-bg` and `--status-info`.
4. Canonical `ui-patterns` and the remaining CI jobs pass on the corrected exact head. Lab all-five CI passes after the synchronized re-vendor.
5. Existing fail-first run/Reset/Real/timing regressions remain unchanged and pass.

## Unhappy paths

- Selected while typewriter/busy/Reset-pending: alias and indicator remain; no duplicate send.
- Missing global aliases: the component still renders its blue state, proving component ownership.
- Fleet labs on any previous shared sheet: unchanged global sheet and history list cause no new V1 finding.
- Hostile caller/unsupported Real: no new traffic, run, credential disclosure or fabricated evidence.

## Out of scope

- No grace-rule/checker changes, unrelated lab re-vendors, UI redesign, deployment or live gateway contact.
- No edits to unrelated untracked files or production containers.

## Protected / must not break

All behavior and layout verified for #1322 and #16; vendored bytes/pins and canonical TopologyView; mock/synthetic-Real no-traffic and single-call assertions.

## Verification plan

Re-pin all three trees; run focused and full canonical/mock/lab gates, browser selection/flow matrix and CI. Independent review must inspect the exact new diff including this spec. Merge only green exact heads. Deployment still needs explicit owner approval.
