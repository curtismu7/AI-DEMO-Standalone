# Console reference sizing spec

**Status:** verified   **Owner:** curtismu7

## Goal

Keep the owner's approved Console proportions and make every unsaved desktop working column reach the page's bottom padding. Current `main` already repaired the squeezed 240px Chat: retain its fixed **260px Preset prompts** and **2:3:2 Chat / Agent activity / Token chain** shares rather than replacing them with the mock's earlier 2.4:1:1 proposal.

## Acceptance criteria

1. With no saved width, desktop tracks are `260px / minmax(300px, 0.8fr) / minmax(220px, 1.2fr) / minmax(220px, 0.8fr)`; the resulting flexible columns are exactly 2:3:2. Saved widths and the evidence split retain their existing precedence.
2. With no saved height, a positive available-bottom measurement determines both evidence panels and the whole working row: `viewport height - document grid top - 44px`. A measured amount below the nominal short/tall minimum or above the 900px manual-resize limit still wins. An unavailable measurement retains the existing 300/560px short/tall fallback; stacked evidence remains 600px, and the saved ordinary evidence baseline remains 560px.
3. Explicit saved evidence heights still win, with 900px as their manual-resize ceiling, not an automatic-fill ceiling; pointer and keyboard resizing retain their existing 200–900px limits and double-click returns to the measured fill.
4. Diagram size, prompt/Send behavior, compact and stacked layouts, Console/Details continuity, run evidence and protocol behavior do not change. Shared and mock `agent-run` directories remain byte-identical with fresh hashes.
5. Mock-only Chromium proof at 1600×1000 and 1440×900 covers fresh storage and old saved widths, a complete preset run, prompt/text readability, measured tracks and bottom positions. Inspect the screenshots, run complete mock tests/build and obtain an independent exact-diff review.

## Unhappy paths

- Missing or invalid local storage uses the flexible default and measured height; resizing remains available for the mounted page.
- A saved Chat width remains clamped to preserve evidence reading minima.
- Collapse and phone stacking do not expose inappropriate controls or change run state.
- No sizing change may hide tokens, expose masked evidence, submit a draft or invent evidence.

## Out of scope

No changed column proportions, typography, color, graph geometry, actor, protocol, run revelation, tenant or consumer-lab branch changes. No merge or deployment.

## Verification and publication

The two height regression cases fail on the unfixed implementation (270px requested vs 300px on a short laptop; 1056px vs 900px on a tall display). Preserve their failing-first evidence in the PR. One Air test attempt exited 3 because it was overloaded; disclose the required local fallback. Push normally, leave the PR open and mark ready only after exact-head CI is green.
