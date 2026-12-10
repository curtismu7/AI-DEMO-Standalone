# Console collapse and teaching emphasis spec

**Status:** built, local verification passed  **Owner:** curtismu7

## Goal
Make a collapsed Console evidence section obey its 44px contract across grid layouts, without changing its expanded sibling, and give the canonical teaching definition its intended visible emphasis.

## Failing reproduction
The Elicitation lab's exact `c726b77d` production image on canonical `5a9536e2` measures `.console-trace` at 600px after collapse at 375×812; `.console-summary` computes to weight 400. Focused tests against the unmodified canonical kit fail on both rules.

## Acceptance criteria
1. A collapsed grid evidence section is 44px at desktop and stacked widths; the expanded sibling retains its independently saved height and Chat sizing is unchanged.
2. `.console-summary` computes to weight 700 without changing its content.
3. Focused canonical tests are red before and green after, then the complete local gate/build, independent exact-diff review and exact-head/main CI pass.

## Unhappy paths
Repeated collapse and expansion must preserve panel state; empty evidence must not affect surrounding panels; stacked widths must not inherit `--console-row-height` into a collapsed section.

## Out of scope
No run behavior, markup, API, tenant/gateway, credentials, deployment or unrelated UI changes. The lab re-vendors reviewed canonical bytes in a separate change.

## Protected / must not break
Byte identity for every other kit file, record restoration, 600ms presets, active-operation fencing, 120–720px diagrams and Chat floors.

## Verification plan
Run the full AI-DEMO-Standalone local gate, independently review the exact patch, merge only with green CI, re-vendor the resulting exact canonical commit into mcp-elicitation-LAB and require the deployed browser matrices there.
