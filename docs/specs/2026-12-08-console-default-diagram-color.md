# Console default diagram and failed-row color spec

**Status:** draft  **Owner:** curtismu7

## Goal
Before any run, show the actors and connecting path the lab already supplies instead of an unexplained empty diagram. Keep expanded failed Activity rows visibly distinct from successful rows.

## Acceptance criteria (each one a runnable check)
1. Given a Console with no reported hops and a supplied actor graph, its diagram contains every supplied actor and every non-self graph edge; no hop caption, token, verdict, completed node or lit edge is present.
2. The same derived default is rendered when a Start over or Mock/Real change replaces the run with empty hops. Existing run-backed rendering and five Evidence views are unchanged.
3. With no graph, the existing explanatory empty state remains; no actor or route is invented.
4. A denied or errored Activity row retains the guard-colored left border when its details are expanded; an ordinary expanded row keeps success color.
5. At 1600×1000 in Mock light and dark, Preset prompts and the Chat composer are visible at page scrollY 0; the default diagram is present initially, after Start over and after mode changes.
6. `agent-ui-mocks/web/src/agent-run/` matches canonical changed files byte for byte and both pin manifests match their bytes.

## Unhappy paths (each needs a check too)
- Empty graph: retain the text fallback and do not crash.
- Missing graph nodes: reveal no fabricated verdict, token or numbered operation.
- Failure with details open: color must not be overridden by the generic expanded-row rule.
- Long actor labels and narrow widths: no new layout contract; existing fit and compact routing own them.

## Out of scope
New lab props, synthesized graph data, topology geometry changes, unrelated CSS, `docs/specs/2026-12-08-console-then-details.md`, Poppy vendor files, containers, deployment and merging.

## Protected / must not break
Reported run evidence, future-hop reveal behavior, Start over and mode persistence, actor labels, theme palettes and shared-kit pin checks. `console-blockers` is another writer; the PR must disclose its `console.css` overlap without touching it.

## Verification plan
Run the new component tests before and after the fix and preserve the red/green results. Run the mock component suite/build, canonical Node checks and manifest/mirror checks sequentially on this Mac because the Air is unreachable and local load is above 60. Inspect isolated Mock Chromium at 1600×1000 in both themes. Give an independent reviewer the exact diff. #1207 has since merged; open the draft against `main`. Do not merge or deploy without the owner's separate go.
