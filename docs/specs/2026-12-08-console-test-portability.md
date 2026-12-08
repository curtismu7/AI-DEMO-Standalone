# Console consumer portability

**Status:** Tier 2 prerequisite for mcp-elicitation-LAB PR #43. **Owner:** curtismu7

## What and for whom

Make the published Console consumer tests run both in the canonical mock harness and in independent standalone labs. The failing consumer is mcp-elicitation-LAB: its Vitest 2 suite rejects `toHaveBeenCalledExactlyOnceWith`, and the byte-comparison test tries to open a meta-repo-only `shared/` path that no standalone checkout has. Its real-browser matrix also found that a tall embedded elicitation form overflows stacked Chat's fixed 520px height, putting the next Console panel over the form's actions.

## Acceptance criteria

1. Replace Jest-only matchers with equivalent Vitest 2/3 assertions without reducing their call-count or argument checks.
2. Run the canonical source/pin comparison in `agent-ui-mocks`, where `../../shared/agent-run` exists. Skip that comparison in a downstream standalone; the downstream's own mandatory pin tests still compare every retained byte.
3. In the stacked Console layout, let Chat grow around a tall embedded approval while retaining the 520px minimum. A regression test fails on the old fixed height. Desktop tracks, unclipped dock content, evidence heights, and component behavior stay otherwise unchanged.
4. Update both `agent-run.sha256` copies after the test/CSS edits, and keep all mock copies byte-identical.
5. The mock component suite and relevant vendoring tests pass. The mcp-elicitation full suite and real-browser stacked-form check pass after re-vendoring the published correction.
6. Obtain an independent review of the exact diff and exact-head CI before merging. No deployment or submodule pin.

## Unhappy paths

- A path heuristic must not mistake a downstream `ConsoleViews.jsx` for the canonical source.
- The skip applies only to the meta-source comparison, not to Console behavior tests or downstream pin checks.
- A long approval at 375px must not spill into Agent activity or leave Submit/Decline/Cancel unclickable.
- A changed test, CSS rule or pin must be copied to both canonical and mock locations.

## Out of scope

No Console workflow or protocol change, lab-specific kit override, live tenant/gateway, credential, deployment, or meta submodule change.
