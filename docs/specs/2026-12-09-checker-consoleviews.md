# Recognise ConsoleViews in criterion 24 spec

**Status:** draft  **Owner:** curtismu7

## Goal
`check-agent-standard` must accept the shared ConsoleViews/ConsumerViews composition instead of requiring every lab to render AgentRunLayout itself. It must prove that the composition resolves to the vendored kit.

## Acceptance criteria
1. `24.layout` PASSes when a lab renders a kit-imported ConsoleViews or ConsumerViews whose resolved vendored file renders kit AgentRunLayout. The message names the route and lab call site.
2. A direct kit AgentRunLayout still PASSes, including an alias. A local same-named component, an edited/non-vendored wrapper, or a wrapper that does not render AgentRunLayout FAILs.
3. Fixture tests fail without the implementation and pass with it. Other rows are unchanged by this patch.
4. The complete before/after fleet diff contains only legitimate `24.layout` FAIL-to-PASS transitions.

## Unhappy paths
- A lab cannot fake a kit route by naming its local component ConsoleViews or by rendering a non-vendored/edited wrapper.
- Unresolved or indirect wrappers fail the static proof; no execution of lab code or broad wrapper recursion is added.
- Read-only fleet results are compared by every lab/criterion/row/status, not just summaries.

## Related-row findings
- `25.startover` review correction (2026-12-09): an exact top-level `onStartOver` key in an accepted `ConsoleViews` / `ConsumerViews` `layoutProps={{ ... }}` literal now passes, using the same vendored-kit route as `24.layout`. Direct AgentRunLayout/AgentColumn selection stays first. Missing, comment-only, string-only, lookalike, nested and spread-only keys still fail. Console header `shellBar.onReset` remains a static limitation.
- `26.column` already scans EvidenceColumn elements supplied through `layoutProps.evidence` as ordinary lab JSX. A kit-owned evidence UI passed wholly through a lab prop would remain a static limitation, not something to infer from its name.
- `28.bar` originally recognized ConsumerViews but not ConsoleViews. A later integration correction recognizes the ordinary ConsoleViews-owned bar and explicit `externalHeader`, where the surrounding lab owns the ShellBar. Explicit `externalHeader={false}` retains kit ownership; resolving a dynamic external-header prop remains a static limitation.

## Out of scope
No shared kit, lab, ConsoleFlow, TopologyView or stylesheet changes. No recursive analysis of lab wrappers, browser validation of Console behavior, changes to 25, 26 or 28, or automatic acceptance of props the checker cannot read. Static layout mediation is not full Console acceptance.

## Protected / must not break
Direct AgentRunLayout/AgentColumn/EvidenceColumn routes, all unrelated criteria, CSS checks, and the read-only checker contract.

## Verification plan
Run focused regressions on origin/main before implementation, then the full CI-equivalent Node/script/shell gate locally because Air is unavailable. Compare read-only results over every lab under `standalone/` and the populated `agent-ui-mocks`; disclose the checked-out/skipped counts. Review the exact diff with an independent opencode reviewer. Leave a draft PR and observe its checks; no deploy or merge.
