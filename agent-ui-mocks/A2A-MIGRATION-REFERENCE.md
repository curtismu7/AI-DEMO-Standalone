# A2A migration reference — compose the incumbent kit

**Status:** local reference artifact; no shared-kit or production adoption in this change.

## Purpose

Use this artifact to compare the **complete host experience**, then migrate by composing the incumbent components—not by copying this single-file prototype into another lab.

The browser-facing artifact remains a self-contained local mock: no new runtime package, Real issuer, tenant, credential, or deployment. Two local modules demonstrate replaceable boundaries:

- `viewport-resize.mjs`: generic bounded height controller, pointer/keyboard cleanup, and guarded storage. Production equivalent: `shared/agent-run/useConsoleWidths.js` → `useDiagramHeight` (already implemented).
- `a2a-content.mjs`: business vocabulary and categorized prompts. Production equivalent: the lab's prompt/content adapter, supplied through `AgentPresetContext`.

`console-a2a-best-options.html` demonstrates the composition and local evidence adapter. It is not a new Console implementation to vendor.

## Cross-lab reference contract

This is the **executable behavioral reference for lab adoption**, not an assertion that every lab already implements it. A later lab should prove these behaviors through the incumbent components and its own run adapter:

1. **One current agent and run.** Every destination presents the same draft, conversation, pending/completed/refused state and selected evidence. Ordinary Diagram, Talk and Details navigation does not execute, cancel or duplicate a run.
2. **Returned evidence, not imagined success.** Requests expose the actual record's request, response and claim changes. Refusal reasons stay explicit and unusable tokens never acquire invented successful claims. Illustrative decoded claims are not verified credentials.
3. **Shared presentation behavior.** The four working columns, linked topology/activity, readable evidence, responsive layouts, explicit themes and keyboard operation remain usable together. Deliberately saved sizes survive automatic viewport constraints and restore when space returns.
4. **Presenter continuity.** Lab tools reaches Console, Details, Diagram and Talk. The Talk script is draggable, resizable and available in a separate browser window without altering the run.
5. **Lab-owned variation.** Business vocabulary, prompts, actor roles, topology data, scenario outcomes and spoken script are adapters. They do not justify another run lifecycle, token model or evidence renderer.

`show-details.playwright.py` browser-proves this local reference. It does **not** certify the canonical shared kit, any other lab, Real-mode behavior or cross-browser accessibility. Those require the measured A2A pilot below and subsequent review before fleet-wide claims.

## Reuse, do not rebuild

| Reference behavior | Existing production component / boundary |
|---|---|
| Console/Details with stable composer and run state | `shared/agent-run/ConsoleViews.jsx` → `ConsoleViews`; `AgentSlot.jsx` → `AgentSlotProvider`, `AgentSlot`, `AgentPresetContext` |
| Header and cross-destination navigation | `ConsoleViews.externalHeader` / `onViewChange`; `shared/top-menu/ShellBar.jsx` |
| Four evidence columns and selection | `ConsoleViews` and `shared/agent-run/AgentRunLayout.jsx` |
| Responsive panel and diagram sizing | `useConsoleWidths`, `useDiagramHeight`, `useEvidenceHeight` |
| Possible routes joined to returned hops | `shared/agent-run/TopologyView.jsx`, supplied `graph` / `actorAliases`; `graphWithRunHops` |
| Actor/route geometry, labels, inspection | `shared/diagram-kit/DiagramKit.jsx`, `diagramKit.js` (`boxPassport`) |
| Returned request/response evidence | `shared/evidence/StepDetailPanel.jsx`; do not fork its API/token display |
| Raw/decoded tokens and chain bindings | `shared/agent-run/TokensView.jsx`, `RawToken`, `tokenChain.js` |
| Floating windows and presenter script | `shared/floating-dialog/FloatingDialog.jsx`; `shared/talk-track/TalkTrackDialog.jsx` |
| Full-diagram playback | `shared/diagram-kit/controls/` → `StepperBar`, `useRunStepper` |

These APIs were inspected on shared `main` at `cb1cc260` on 2026-12-11. The exact remaining work is in `docs/specs/2026-12-10-console-diagram-standard.md`: the steps/API toggle and independent numbered repeated-route lines are not yet shipped.

## Boundaries worth a small Tier 2 pilot

1. **Lab-supplied supplementary Console view:** an optional neutral panel and controlled active-view boundary for A2A Preparation/readiness. No `a2aPreparation` or registry-specific props in `ConsoleViews`.
2. **Observed actor positions:** optional `onPositionsChange` and controlled `positions` on `TopologyView` only when a lab needs saved arrangements. Topology already accepts supplied x/y, dragging, and reset. Persistence remains an application concern.
3. **Optional alternative expanded-evidence presentation:** reuse `StepDetailPanel` inside `FloatingDialog`, only if a lab requires floating instead of the incumbent modal. No second evidence model.

Everything else should be an adapter, not a new generic component. A2A's actors, actor-chain narrative, registry decisions, six-hop reveal order, Preparation readiness, layouts, business contexts, and spoken script remain lab-specific.

## Reference behavior

- Diagram grip: drag vertically; Up/Down changes 20px, Shift+arrow changes 60px; Home or double-click returns to the 150px default. Bounds are 120–720px (reduced when the window is too short). A valid larger preference is only clamped for display on a short screen, is restored when the viewport grows, and is never overwritten by automatic scaling; deliberate sizing persists, while denied storage degrades to page-only behavior.
- Resizing exits Fit actors and restores the ordinary readable view, but does not alter the nine actor coordinates, six-hop evidence, or saved shared layout.
- Pointer cancellation and window blur end dragging; the last bounded value remains. `destroy()` removes the controller's listeners.
- **View requests** on an actor reveals its related exchanges beneath the compact diagram; for example, the Orchestrator owns hops 1 and 2. **All requests** restores all six in that visible region, independent of the closed actor popover. Cards link to the existing route/Agent activity selection; expanded details and token changes reuse the same evidence, never fabricate extra calls. Use `DiagramKit` / `boxPassport` for actor selection and the incumbent `StepDetailPanel` for evidence in a later pilot, not a second request model.
- Settings, Talk track, layout service, example JWTs, and denial evidence remain local and illustrative.

## Pilot: Console + Details + Preparation

Do not attempt every teaching destination first.

1. **Wrap, do not fork.** Compose the incumbent A2A shell around `ConsoleViews` through `externalHeader`.
2. **Adapt the run once.** Convert the six returned A2A exchanges to the incumbent `run.hops` / `run.shown` shape. Preserve `run.decision`, loading/retry, `runKey`, `mode`, and explicit absent evidence.
3. **Keep the agent mounted.** Supply the agent column through `AgentSlot` and categorized prompts via `AgentPresetContext`; do not construct another send/reveal engine.
4. **Supply authored topology.** Pass actor coordinates, edge geometry, aliases, and `intro.node`; let `graphWithRunHops` join recorded evidence to possible routes.
5. **Add only Preparation.** Use the proposed neutral supplementary view. Readiness blocks Send; it never fabricates a run.
6. **Keep Details.** Reuse `AgentRunLayout`, `StepDetailPanel`, and `TokensView` rather than duplicating evidence rendering.
7. **Use existing presenters.** Put A2A's script into `TalkTrackDialog`; leave dialog geometry and pop-out management to `FloatingDialog`.
8. **Then add layouts and full walkthrough.** Use the observed-position boundary, then `StepperBar` / `useRunStepper` for the separate diagram story.

## Pilot acceptance

- Console ↔ Details preserves draft, conversation, selected hop, and reveal state.
- Preparation failure sends nothing and reveals nothing.
- Scope, actor-chain, and registry refusals explain the actual failure and never imply a denied tool ran.
- Every returned hop is inspectable; neutral possible routes are not claimed as observed evidence.
- Token content comes only from recorded hops; decoding is not signature verification; masked material remains masked.
- Pointer and keyboard sizing work on desktop/phone; empty/pending/refusal and all themes follow the existing shared behavior.
- Complete the separately approved numbered repeated-route labels before claiming A2A diagram-standard parity.

## Running A2A lab comparison — 2026-12-11

**Read-only assessment.** Inspected main `a2a-lab-LAB` in Chromium on port 7700, running **Mock**, with its supplied “nested act chain permits” preset. No Real calls, service restarts, shared-kit edits, or changes to another session's preview candidates. The proxy path `/a2a/` currently opens ID-JAG Runner, not this lab; the lab's own README names `/a2a-lab/`.

### What is still missing from the reference mock

The updated, ranked comparison is [What the A2A Console mock is missing](./A2A-LAB-GAP-REVIEW.md). It distinguishes scenario/evidence contradictions from intentional prototype-only Real-mode boundaries.

| Area | Running lab / existing component | Reference consequence |
|---|---|---|
| One real run model | `useA2aRun` retains source, generation, partial stages, tokens, failure and refusal outcomes across views | Do not turn static records into evidence. The eventual implementation must adapt returned hops and retain the active draft/run |
| Reveal and status | `useRevealedHops`, `AgentColumn`, pending/working states, Step, refusal reasons and Copy reply | Reuse progressive reveal and status, not a second timer or generated banners |
| Request/response fidelity | `StepDetailPanel` supplies separate disclosures, key facts, decisions, claim changes and full JSON/token decoding | The Requests presentation must select this same record, not create a second payload/claims model |
| Pop-out and token chains | `ConsoleViews` evidence pop-out, `TokensView`, `RawToken`, `tokenChain` | Keep expandable evidence and semantic/raw token distinctions, including the honestly stated empty-token case |
| Provenance and observability | Shared `RunObservability` distinguishes simulated, response and not-logged records | A compact top strip alone is not the lab's run/observability contract |
| Working width and height controls | `useConsoleWidths` and `useEvidenceHeight` persist bounded sizes, with keyboard controls and independent evidence collapse | Replace placeholder width gutters with the shared behavior. The lab has **two active width splitters** and a fixed **260px Prompt rail**, not three independent width choices |
| Conversation/view retention | `useChatResume`, `AgentSlot`, `ConsoleViews` route and mounted-agent arrangement | Preserve the draft, conversation, reveal and chosen view across Console ↔ Details and reload behavior |
| Standard presenter/product surfaces | Mock/Real modal, `ModeModal`, `ShellBar`, Help, Talk track, Reset, Present, main Details Delegation/registry and run observability | Reuse the existing surfaces rather than treating only diagram controls as the complete host experience |

### Useful behavior in the mock that can become a small shared addition

The comparison browser pass verified keyboard resizing of Chat and of the evidence pair, Request/Response disclosure, evidence pop-out, both panel collapses, Show details, and return to Console with the completed run. There were no page JavaScript errors. A second desktop browser pass supplied a 1920px screenshot of the actual four working columns. These checks focused on the inspected Mock behavior; they are not full-lab, phone, Real or CI acceptance.

### Updated component opportunities

| Priority | Neutral boundary | Why now / implementation limit |
|---|---|---|
| **1** | **Observed topology positions**: controlled `positions`, `onPositionsChange` and reset with application-owned storage | `TopologyView` already has draggable actors and live positions, but its `onNodesChange` currently exposes none to the lab. Add the neutral change/reset events to the canonical component; keep coordinates and local-service persistence in A2A, not in the kit |
| **2** | **Request navigator / hop-journey slot**: actor filter + request cards around one selection adapter | Existing `StepDetailPanel` already owns full evidence. A pilot can provide compact navigation/selection above it and reuse `FloatingDialog` for optional presentation. Do not extract a generic component until the pilot proves the interaction and other consumers exist |
| **3** | **Available-height Console working row** | The reference's ResizeObserver + remaining-viewport calculation fills the bottom after the teaching/diagram area collapses while allowing intrinsic stacked heights. The lab already exports `useFillHeight`; prove the behavior with its geometry, saved user sizes, panel collapse and short screens before generalizing or rewiring the shared Console |
| **4** | **Supplementary Console view**, with a neutral label/selection contract | Reuse the existing header and mounted agent while supporting an optional A2A-specific destination. Preparation/Delegation data and rules remain lab-owned |
| **5** | **Plain-DOM adapter for sizing**, needed only by this standalone HTML reference | The mature controller is React's `useConsoleWidths`; either isolate and test only its pure sizing calculation without changing the public React hook, or use the published React `ConsoleViews` in the real lab. Do not fork it into a third, one-off drag implementation |

Already reusable **without another extraction**: `ConsoleViews`, `AgentSlot`, `TopologyView`, `DiagramKit`/`boxPassport`, `StepDetailPanel`, `TokensView`, `FloatingDialog`, `TalkTrackDialog`, `RunObservability`, `JsonPane`, `ShellBar`, `useConsoleWidths`, `useEvidenceHeight`, `useDiagramHeight`, `useChatResume` and `useRevealedHops`.

Keep A2A's actor/route data, compact actor details, registry behavior, prompt categories, scope/refusal narratives, nested actor-chain modeling, vertical brands and spoken guidance in adapters. A small actor popup is a presentation choice, not a new evidence component.

### Recommended order after explicit owner approval

1. **Width + remaining-height behavior** in the reference, using the shared sizing model/geometry and the two existing width controls; test all themes, breakpoints, saved sizes and collapse states. Decide separately whether a third Prompt splitter is genuinely required.
2. **Topology positions pilot** in A2A: preserve actor dragging and Reset, add persistence and restore, and distinguish neutral authored routes from observed hops.
3. **Request navigator pilot** in that same A2A run: actor filter, all-requests restore, route/activity linkage, and `StepDetailPanel` for exact request/response evidence.
4. Only after those browser and regression results, propose any repeated pieces as canonical shared-kit changes with independent review.

## Measure before claiming speed

This session did **not** measure migration-time savings. During the Tier 2 pilot, record elapsed implementation and rework time against a comparable previous migration, plus defect count and the size of the lab-specific adapter. Only then decide whether the proposed slots reduce migration effort. A later successful pilot still needs the local gate, independent diff review, and the owner's explicit merge/deploy approval.
