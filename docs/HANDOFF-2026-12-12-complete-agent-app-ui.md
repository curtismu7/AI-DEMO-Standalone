# Upgrade an agent app to the complete Console, Story, Diagram and evidence UI

**Status: version 2026-12-12 — the previous migration-documentation halt is lifted once this version is independently reviewed and published.** This canonical handoff supersedes the A2A-specific reusable migration and every older Agent-run-first migration path. Use the reviewed, merged version from `AI-DEMO-Standalone` `main`, with the complete specification below. It is not a fleet-completion claim: each app still needs its own implementation and acceptance.

**Owner:** curtismu7. **Tier 2:** build in one isolated lab worktree. Publication, commit, merge, deployment, live Real calls, proxy changes and submodule updates each require separate owner authorization. Real mode must be wired and completely stub-tested; synthetic success is not live Real compatibility.

**Binding inputs:** `docs/specs/2026-12-12-complete-console-evidence-standard.md`, `docs/specs/2026-12-08-console-then-details.md` and criteria 21–32 of `docs/specs/2026-11-29-final-ui-standard.md`. **This file is self-contained:** no A2A checkout or initialized submodule is needed. `docs/AGENT-RUN-ADOPTION-GUIDE.md` supplies current shared-kit engine and slot background; if a retained older example conflicts, this handoff and the specifications win. An optional, non-required A2A worked-example inventory is included near the end. Do not copy A2A actors, token transitions, server or unmerged candidate bytes.

**Definition of done:** all required surfaces below work with the app's real run engine; every section 10 test and section 11 browser case passes in Mock and a completely stubbed Real profile; inspected screenshots prove both themes and desktop/phone layouts; the repo gates pass; an independent reviewer examines the exact diff. The lab's shelf metadata and tag impact are included in the release plan (section 13). The Demo Shelf **`New UI`** tag is applied only to that accepted implementation, with separate merge/release authorization. Live Real requires a separate owner check and is never established by a synthetic success.

## 1. Stop conditions and protected work

1. Follow `docs/HANDOFF-TEMPLATE.md`, including its opencode rules when applicable. Create a one-page lab spec before coding. Work in a unique worktree; run heavy checks on the Air; use `curtismu7` for GitHub operations; add no AI attribution.
2. Inventory every existing route, hash link, prompt, run endpoint, hold/approval, refusal, test ID, panel and Story action. Nothing may silently disappear. Static-only tools without an agent/run do **not** grow a simulated chat.
For your first message to a building session, use:

> Read `docs/HANDOFF-2026-12-12-complete-agent-app-ui.md` on current `curtismu7/AI-DEMO-Standalone` `main`, plus `docs/HANDOFF-TEMPLATE.md`. Implement the complete standard in one isolated lab worktree with your own lab spec, regression tests, production-Chromium evidence and exact-diff independent review. Inventory first, integrate existing supported kit behavior, and stop with `BLOCKED: kit` rather than using DOM/CSS/supplier-byte workarounds for missing capabilities. Commit/push/PR/merge/deploy only with the owner's current-session authorization. Mock/stubbed Real only; no live tenant/credential/submodule changes.

3. Record one canonical merged `AI-DEMO-Standalone` commit. From that same commit, vendor `shared/agent-run`, `shared/evidence`, `shared/json` (into `web/src/components` as its manifest directs), `shared/diagram-kit`, `shared/hop-detail`, `shared/floating-dialog`, `shared/top-menu`, `shared/error-boundary` (required by `AgentColumn`'s `Beat`) and `shared/story` for auto Story, byte for byte with their pins and all required branding assets/styles. Follow every package manifest rather than copying only imported source. Match `agent-ui-mocks/web/package.json` production/test dependencies, vendor `web/src/testSetup.js`, and register it as Vitest's `setupFiles` with the jsdom environment and vendored shared test paths as in `agent-ui-mocks/web/vite.config.js`. Never edit a supplier file to add a lab feature. If a required capability is missing, stop with `BLOCKED: kit — <feature>` or make a separate shared-kit change; do not fork it locally.
4. Keep the app's authoritative engine, response fields, Mock/Real separation, redaction, network guards, holds, token viewer, existing workflows and native return links. No new UI path may call the engine directly except the single controller described below.
5. Do not treat a green static UI detector as proof. It cannot establish submission counts, current-run correlation, Story continuity, contrast or viewport geometry.
6. **Current-kit limitation (verified at canonical base `9a17fb4102ad8c1acc4754bdb2a220ee4e6e0fa3`).** `ConsoleViews` currently renders plain prompt buttons, hard-coded `Token chain`/`Active Tokens` wording, and a Chat hint mentioning Step. It supplies `emptyTokens` only for the empty body; prompt `info`, `shows`, `talk`, a returned-record heading/body slot and a result-card slot are not renderable props. Its preset request is available to its mounted `AgentColumn`, but there is also no supported external `requestPreset` API for a separately mounted full-Diagram control. Hiding supplier content with CSS is not implementation. Obtain a separately reviewed canonical kit change (including the required **i**, **Shows**, presenter/result and returned-record slots, a selected/expanded-hop explanation slot that does not invoke the selected-hop callback for unrelated rows, an external route-independent preset request bridge, actual full-Diagram Story entry/exit destination support (the current `site|details` interface maps Diagram to `site`), target section/visual and DOM/focus order (the current CSS puts the working grid above the diagram and reorders phone panels without changing DOM order), and replacement of the obsolete Step sentence with the factual keyboard hint), then re-vendor it, or report `BLOCKED: kit`. The A2A DOM-prepend/CSS adapters are optional provenance, not a universal API to copy. Do not modify pinned supplier bytes, restyle them into compliance or merely hide the unsupported wording.

## 2. Required result — inspect the approved mock feature by feature

### 2a. Actual reference-mock screenshots — not lab acceptance

These **full-page mock captures using the repository's existing synthetic fixtures** make the required visual/content inventory concrete. Source and provenance: [reference gallery README](complete-agent-ui-reference/README.md). **They are not production-kit or A2A acceptance images.**

| Console, light | Console, dark |
|---|---|
| ![Four-part reference Console with grouped prompts, Chat, Activity and returned records in light theme](complete-agent-ui-reference/console-desktop-light.png) | ![The same reference Console content in dark theme](complete-agent-ui-reference/console-desktop-dark.png) |

| Nested Details | Full Diagram |
|---|---|
| ![Reference nested Agent plus Evidence with all five evidence destinations and current-run records](complete-agent-ui-reference/details-desktop-light.png) | ![Reference full topology and arrow-walkthrough controls; returned-call inspection and executable prompts are target additions not pictured](complete-agent-ui-reference/diagram-desktop-light.png) |

[Workflow/entitlement example](complete-agent-ui-reference/delegation-desktop-light.png) · [Talk example](complete-agent-ui-reference/talk-desktop-light.png) · [Phone light](complete-agent-ui-reference/console-phone-light.png) · [Phone dark](complete-agent-ui-reference/console-phone-dark.png).

**Read the images with the written contract, never in place of it.** The static reference still shows the obsolete adjacent Step, uses some custom colors/type below the canonical floor, visually reorders phone content without equivalent DOM/focus order, and contains illustrative A2A `Controls`/`Gates`. Its guide/API teaching is collapsed, and its Full Diagram has topology/role selection and arrow walkthrough but no returned-call/evidence inspector or executable prompt catalog; the required visible guide layout and these Diagram capabilities are **target additions, not pictured reference features**. Those are explicit **target exceptions**: no adjacent Step; canonical palette/type/geometry; matching phone visual/DOM/focus order; only selected/expanded-hop technical explanation; and Controls/Gates only where a real app capability supplies actual evidence. The mock's existing nested-Details browser-history behavior is also not acceptance proof; implement and test the history contract below in the actual app. Pictures do not prove focus, submissions, correlation or mode behavior. Each lab supplies its own current production acceptance captures, not renamed mock PNGs.

### 2b. Destination and content contract

The shell's top-level destinations are the app-inventoried tabs below. **Console ↔ Details is nested inside Agent console**, not another top-level tab. Every destination retains the same mounted controller; changing destination, nested view, prompt category, evidence filter or diagram box never dispatches a run or answers/reveals a hold.

| Destination | Required rendered content and available actions | State and exit behavior |
|---|---|---|
| **Agent console → Console** | App-specific header/title/summary; four visible guide steps; collapsed API guide; populated idle request flow; four working columns: grouped presets/*Shows*/**i**, three-row Chat, returned/revealed Activity and accurately named tokens/returned records. | Default route. Presets visibly fill and issue one Send; **i**, groups, inspection and resizing issue none. Draft, turns, selection, `runKey` and evidence survive all nested/top-level navigation. Reset clears only run/draft/pending work and restores the truthful idle view. |
| **Agent console → Details** | Same mounted `AgentColumn` beside `EvidenceColumn`; decision and Sequence → Movie reel → Topology → Tokens → Flow; selected exact complete request/response, token evidence, float/pop-out and run record where supplied. | `Show details`/`Console view` changes nested destination only. Retain agent identity, composer/draft/history, run, reveal position and selected `{runKey,hop.n}`; evidence opening/next/previous/Close changes selection/dialog state, never dispatch. Back/forward restores the previous nested destination and valid selection. |
| **Preserved workflow route(s)** | Every inventoried existing scenario/workflow, editor, entitlement or other business content remains reachable with its actual actions. App-specific Controls/Gates appear only when backed by actual capabilities/returned evidence; no universal A2A delegation or empty decorative card. | One tab per inventoried route, with a stable app-owned label. Existing internal tabs/scenarios keep their local state. Workflows execute only through their existing controller; new agent execution sharing is the one app controller. Do not delete a workflow because Console becomes default. |
| **Full Diagram** | Complete reference actors/arrows and inspector, exact returned evidence only for a selected correlated call, ambiguity chooser when required, exact reference-only fallback, full grouped **Prompt to simulate** catalog, separate **Simulate**. | Selecting a box/filter or walking arrows creates no operation. A diagram prompt uses the mounted composer's visible-fill bridge once and leaves Diagram selected; it never becomes a second run engine. Return retains run/draft and valid current-run correlation; stale evidence closes. |
| **Talk** | App-specific presentation sequence; contextual selected-prompt **Shows**/**talk** guidance and truthful business explanation; planned outcomes explicitly labeled. | Merely opening Talk or choosing presenter guidance does not dispatch. Explicit links run/navigate only through the shared controller/catalog. Talk and Console describe the same current selection/run; exit restores the prior selection/draft/evidence. |
| **Story mode** | Shared data-driven Story over the actual app content, prompt catalog and complete current returned run; approved destination highlights and labeled simulation; real hold words/control. | Story is an overlay/mode over the appropriate rendered destination, not a fabricated third Run tab. Enter from Console, Details and Diagram records that exact entry; Exit restores it without a run, hold answer or lost draft/evidence. Full-Diagram restoration is a current kit gap. |

**Routing and history:** unknown or missing hashes open Console; every valid old hash, including `#scenario-<id>`, still resolves to its own preserved workflow/scenario state rather than falling silently to Console. Tab changes push/replace history according to the app's existing navigation convention and do not duplicate entries for a no-op selection. Browser Back/Forward reverses the actual previous destination, nested Console/Details state and scenario, with no new run. Opening **i**, evidence, dialogs or **Shows** does not manufacture a new app tab; its documented focus/Close behavior applies. On direct load, parse old links before rendering the default. Do not encode `runKey`, credentials, raw records or a pending run in the URL.

**State versus run identity:** navigation never clears `draft`, typed history, turns, prompt category, run/reveal state or valid selection. A new Run/Reset/mode/profile generation, not a route change, invalidates them as appropriate. A reference-only Diagram choice may close a previously returned dialog but never delete the run. Keep workflow-specific state on its own route without using a second agent engine.

### 2c. Feature inventory

**Match the approved reference mock's implemented features and behavior, not merely its colors or an approximate four-column screenshot.** Record its versioned reference commit and a before/after inventory for each mock feature: present and preserved, implemented through the real app controller, intentionally superseded (for example, the obsolete adjacent Step), or genuinely inapplicable (with the reason). Use `docs/console-view-mock/index.html` and the approved Evidence/Story references named in the binding specifications. Do not copy the static mock's illustrative data, code or engine into the app; its features operate on the app's actual returned run/evidence. This table is a minimum checklist when the older static reference does not draw a feature. Report any difference explicitly rather than silently omitting a mock capability.

| Surface | Required rendered result | Owner of state/behavior |
|---|---|---|
| Console | Request-flow diagram plus **Preset prompts \| Chat \| Agent activity \| accurate returned-record heading**; app-specific title, summary, four guide steps and collapsed API guide | One `ConsoleViews`, one mounted `AgentColumn`, app controller |
| Preset prompts | Complete grouped catalog; title and **Shows** presenter guidance; each prompt fills visibly and submits once; adjacent **i** opens its explanation without submitting | Required canonical Console prompt-rendering support; never a patched supplier |
| Chat | Three-row native textarea: Enter submits once, Shift+Enter newline; Send, no adjacent Step; grey prompt and light-orange response, with readable dark values | Same `AgentColumn` and controlled draft in both destinations |
| Agent activity | Only returned/revealed hops; separate Request and Response; selected-hop-only technical explanation; floating/pop-out exact evidence | Selected `run.runKey + hop.n`; shared `StepDetailPanel` |
| Returned records | Shared `TokensView`/`RawToken` for actual tokens plus truthful app-specific record/claim/actor meaning; factual empty state otherwise | App adapter over exact returned hops, never inferred calls |
| Details | `AgentColumn` beside `EvidenceColumn`; Sequence, Movie reel, Topology, Tokens and Flow in that order; decision and complete records | `layoutProps.evidence`; same controller and selection |
| Story | Data-driven prompts and current run; accurate destination highlights; labeled simulation; no silent hold approval; Exit returns to actual entry destination | Shared Story wired to same `sendPrompt`, hold and run accessors |
| Full Diagram | Complete reference topology; correlated returned evidence only; exact reference-only fallback; executable prompt catalog | Same run controller, deterministic edge↔hop adapter |
| Diagram controls | **Prompt to simulate** executes through the controller once and stays on Diagram; **Simulate** only traverses arrows | Separate actions; neither owns another run engine |
| Talk/presenter | Existing Talk track, preset guidance and run-result language match the selected actual prompt/run | Same prompt catalog and run, not a parallel script with invented outcomes |
| All evidence | Actor/request filters, All requests and every selected view resolve to the same complete, safely redacted records; floating/pop-out navigation and title-bar Close | Shared evidence components and shared selected hop identity |

**Navigation, tab/view changes, details expansion, filters, pop-outs, resizing, category selection, the separate information button (`i`), Story Exit and Diagram box inspection must not submit a run or reveal a hidden approval.**

## 3. One controller, one prompt catalog, one run identity

Create or retain a single `use<App>Run` mounted above Console, Details, Story and Diagram. It owns:

```js
{
  runKey,                 // unique and changed ONLY when a different run replaces this one
  hops,                   // all exact, already safely redacted returned demo-hop/1 records
  status,                 // idle | running | held | done | refused | failed
  decision,               // the engine's actual outcome, never inferred from CSS or a prompt
  selectedHopN,           // hop.n within runKey; null when none/stale
  draft, setDraft,
  busy,
  sendPrompt,             // single-flight operation: sendPrompt({ promptId: idOrNull, text })
  requestConsolePreset,   // canonical external visible-fill bridge; not available at the base in §1.6
  answerHold, denyHold,   // existing app behavior; never synthetic approval
  reset, retryEvidence,   // existing semantics; retryEvidence never resends the prompt
  live,                   // one useRevealedHops result
  mode, modeKnown,
}
```

- `runKey` is not `hops.map(h => h.n).join(',')`: equivalent re-renders of the same run retain selection, while a new run with the same hop numbers must invalidate it.
- `sendPrompt({ promptId: idOrNull, text })` resolves the object-form prompt ID against the same immutable catalog used by Console, Story and Diagram. Mark the submission in flight **synchronously** before the first `await`; a second activation while pending returns without dispatch. Preserve the visitor's exact text in the turn.
- Presets do not call `sendPrompt` directly: the mounted composer owns visible fill, cancellation and its standard Send. Typed Send, picker Send and full-Diagram prompt execution must be instrumented to prove one dispatch per activation. For Diagram execution, request that same prompt through the mounted composer's supported preset/fill mechanism while leaving Diagram visible; it visibly fills and sends exactly once there. A direct controller invocation is **not** an alternative because it bypasses visible-fill behavior. Keep the displayed Diagram until that run completes; evidence navigates only when the visitor asks.
- Keep old workflow endpoints behind `sendPrompt`/the existing controller. Do not replace an engine with a UI fixture or add client-side credentials. Errors leave evidence and draft truthful; Retry does not automatically submit again.
- Use a generation guard so Reset, a new run or mode/profile change discards late responses. Mode/profile switches remain server-authoritative and do not manufacture a run.

### One prompt schema

Give every catalog row stable app-owned data:

```js
{
  id: "refund-eligible",                 // stable across renders
  category: "Eligible requests",        // real workflow grouping
  title: "C1 · eligible refund",
  shows: "A permitted refund and its returned gateway decision",
  text: "Refund $125 for booking ABC123",
  info: "Runs the app's existing refund workflow; it does not change a real booking in Mock.",
  talk: "The same returned decision appears in Chat and every evidence view.",
  // Expected outcomes are fixture metadata, never evidence. The run determines the rendered result.
}
```

The four guide steps, API guide, actors, prompt information, talk lines and explanations must describe this app. No copied A2A generalist/specialist, RFC 8693 claim, issuer, delegation or successful dispatch appears unless that app actually implements and returns it.

## 4. Route and mount the shell before styling

The default route is **Console**, not the historical Agent-run destination:

```jsx
export const TABS = [
  { id: "console", label: "Agent console" },
  { id: "workflow", label: "<existing workflow>" },
  { id: "diagram", label: "Diagram" },
  { id: "talk", label: "Talk track" },
];

const hashParts = () => {
  const h = window.location.hash.replace(/^#/, "");
  const legacy = /^scenario-([a-z0-9-]{1,40})$/.exec(h);
  if (legacy) return { tab: "workflow", scenario: legacy[1] };
  return { tab: TABS.some((t) => t.id === h) ? h : "console", scenario: null };
};
```

- Preserve every old nonempty destination and its browser back/forward behavior. Console/Details is the kit's nested destination state; do not create another router for it.
- `ConsoleViews` normally owns the only `ShellBar`. Use `externalHeader` and stable `onViewChange(view, kitExtra)` only when the existing app shell is persistent. Compose current lab extras before `kitExtra`; never feed `kitExtra` back into `shellBar.extra`. No second header, agent or layout.
- Pass one `agent` element and one `layoutProps.evidence` element. `details={(slot) => <>{/* existing Details chrome */}{slot}</>}` must not own an `AgentRunLayout`.
- If Story, Diagram or workflow routes also contain the agent, keep its host mounted above those routes and move it through the established host-placement mechanism. Workflow-only hiding uses both `display:none` and `aria-hidden="true"`; never hide the Console/Details agent. See `docs/specs/2026-12-08-console-external-shell-adoption.md`.
- Remove superseded Consumer/Classic/four-view/default-Agent-run routing from the required path. Test old links instead of deleting them.

### Copyable Console wiring skeleton

```jsx
import ConsoleViews from "./agent-run/ConsoleViews.jsx";
import AgentColumn from "./agent-run/AgentColumn.jsx";
import EvidenceColumn from "./agent-run/EvidenceColumn.jsx";

const agent = <AgentColumn
  agent={agentInfo}
  starter={{ title: appTitle, blurb: appSpecificInstructions }}
  turns={turns}
  live={controller.live}
  composer={{
    kind: "chat",
    multiLine: true,                    // required; default is a forbidden one-line input
    value: controller.draft,
    onChange: controller.setDraft,
    onSubmit: () => controller.sendPrompt({ text: controller.draft }),
    running: controller.busy,
    history: promptHistory,
    maxLength: 400,
    placeholder: appSpecificPlaceholder,
    // NO composer.step. Reveal controls live in Activity/Flow and never send.
  }}
  // Converted agents use the grouped picker, not legacy chips.
  picker={{ heading: "All prompts", label: "All prompts", fillInput: true, groups: promptGroups }}
/>;

<ConsoleViews
  labId={APP_ID}
  busy={controller.busy}
  prompts={promptCatalog}
  usedPrompts={promptHistory}
  agent={agent}
  graph={idleReferenceGraph}            // real actors/routes only, no run outcomes
  actorAliases={actorAliases}
  intro={{ title, summary, steps: fourAppSteps, apis: actualApiGuide,
    // NO intro.step here: the current kit calls it for every revealed/collapsed row.
    // Bind explainSelectedReturnedHop only to the reviewed selected/expanded slot.
    node: explainActorFromAppData }}
  run={{
    hops: controller.hops,
    shown: controller.live.shown,
    live: controller.live,
    selected: controller.selectedHopN,
    onSelect: controller.selectHop,
    runKey: controller.runKey,
    JsonView: Json,
    mode: controller.mode,
    decision: controller.decision,
    evidenceReady: controller.evidenceReady,
    error: controller.evidenceError,
    retry: controller.retryEvidence,
    emptyTokens: exactTokenFreeState,
  }}
  shellBar={{ brand, mode: modeProps, onReset: controller.reset, theme, fontSize }}
  layoutProps={{
    labId: APP_ID,
    onStartOver: controller.reset,
    denyHeld: controller.denyHold,
    heldAt: controller.heldAt,
    evidence: <EvidenceColumn
      hops={controller.hops}
      shown={controller.live.shown}
      flowControls={controller.live}
      runKey={controller.runKey}
      selected={controller.selectedHopN}
      onSelect={controller.selectHop}
      onCloseDetail={() => controller.selectHop(null)}
      started={controller.started}
      decision={controller.decision}
      working={controller.busy}
      saveTurns={controller.currentTurns}
      onReplay={controller.live.replay}
      holds={controller.holds}          // match the hook: "terminal" only for unanswerable simulated holds
      JsonView={Json}
      // no views prop: all five shared views remain in their standard order
    />,
  }}
  details={(slot) => <>{existingDetailsChrome}{slot}</>}
  overlays={existingOverlays}
  story={{
    site,
    // Same visible composer/one-flight Send; never a second Story engine.
    sendPrompt: (text) => requestConsolePreset({ text }),
    answerHold: controller.answerHold,
    runHops: () => controller.hops,
    held: controller.held,
    // Current kit consumes outer busy through operation + reveal; see the exact
    // run/reveal boundary below. There is no current story.busy prop.
    holdApproved: controller.holdApproved,
    mode: controller.mode,
    modeKnown: controller.modeKnown,
  }}
/>;
```

For UI implementation, **do not begin with component-by-component lab styling or hide incomplete kit behavior behind `BLOCKED: kit`**. First integrate every already-supported current prop, route and run state through the thin app adapter; write failing tests for each missing supplier capability. Report the exact unsupported bridge/slot and stop only that feature's implementation. Do not ask for a generic kit template: the shared-kit work is a separately reviewed capability change derived from the returned data and current component tests.

`requestConsolePreset` above is the mounted `ConsoleViews` preset/fill bridge required by section 1.6, not an invented current prop and not a direct engine submission. Shared Story uses the displayed Console/Details composer, preserving visible fill and one-flight Send; `prompt`/`hold` data comes from `prompts` and `site.story`.

**Story run/reveal boundary — one coherent reviewed capability, not a guessed flag:** at the recorded base, `ConsoleViews` passes its outer `busy` prop to `useAutoStory`; it ignores `story.busy`, and `useRevealedHops` exposes `playing`, not `revealing`. More importantly, the current `autoHost` contract says `busy` covers both an operation and its evidence reveal: a false transition increments `ends`, then `landed()` snapshots `runHops()` and inserts their narration. That existing behavior is compatible with the skeleton's outer `busy` remaining true through reveal. **Do not narrow outer `busy`, add `story?.busy ?? busy`, subtract `live.playing`, or copy a `revealing` field as a standalone fix:** an operation-only false transition could make Story capture partial hops. Before claiming a different boundary, obtain a coherent canonical kit design and review that (a) keeps every existing consumer's behavior working or explicitly migrates it, (b) distinguishes operation activity from reveal readiness, and (c) captures the complete returned run before Story reads it. Bind only the reviewed API it introduces, then test pending → held → answered → done/refused/failed, delayed reveal, and partial-to-complete evidence without inventing another operation. Until then, report `BLOCKED: kit — Story run/reveal boundary` only if the proposed app controller cannot satisfy the current `busy` contract; the actual `autoHost` contract is the authority, not an assumed preference for reveal-independent `busy`.

Do not copy `chips`, `composer.step`, a `views` subset, a second `AgentRunLayout` or `nextConsoleStep` into the new integration. Existing kit support for an API does not make its retired UI arrangement acceptable.

## 5. Composer, prompts and visual uniformity

1. Set `composer.multiLine: true` everywhere the shared agent is created. Assert a `textarea[rows="3"]`, Enter submission and Shift+Enter newline. Do not approximate this with CSS on a one-line input.
2. Use `picker.fillInput: true` and one grouped catalog. Do not add legacy chips or a direct picker `onPick` engine call. The kit's visible-fill timer is part of the behavior; never shorten it merely to stabilize a test.
3. Every visible preset has a distinct, keyboard-accessible **i** button adjacent to its run button. Its accessible name includes the prompt title, for example **About C1 · eligible refund**. Activation opens only that prompt's `info`, moves focus appropriately and records zero submissions. Escape/Close returns focus to **i**. **Current `ConsoleViews` has no supported slot for this control; Obtain the canonical prompt-rendering capability or stop as a kit gap.** Do not put **i** inside the submit button, mutate supplier DOM, or label a submit button as if it were the information control.
4. Use semantic tokens only; the resolved canonical values below are normative, not colors to approximate by eye. The prompt textarea is `var(--surface-2)` with `var(--text)`. Returned response surfaces use `color-mix(in srgb, var(--lane-agent) 14%, var(--surface))` in light mode and `18%` in dark mode, with `var(--text)`; keep existing borders, focus and status tokens. Scope overrides to the app's agent composer/response, not global inputs, await states, refusal colors or supplier selectors. Never encode evidence status by orange/grey alone.
5. Delete old lab `.agentcol`, `.evcol`, `.turn`, `.composer`, `.turns`, `.wtt` and avatar overrides that compete with the kit. Import the canonical styles in documented order, then only thin app adapters. Do not solve a layout issue with `!important`, colour literals, fixed transcript caps or text below 13px.
6. At 1600×1000 and 375×812, first load and Reset must show the complete prompt and Send without an initial scroll. Keep title, summary, four **visibly rendered** guide steps, collapsed API guide and populated idle diagram. Preserve 260px Preset prompts and the default/saved grid exactly as section 5b specifies; the 2:3:2 ratio applies only when fractional tracks are unconstrained. Phone Chat precedes secondary panels in **both** visual and DOM/focus order; no horizontal document overflow. The current base does not meet these guide/order assertions by itself: obtain the listed reviewed presentation/DOM support rather than concealing missing guide content or moving focus with lab CSS.

### 5a. Exact color and readability contract

These are the **canonical shared palette** values at the recorded base; the source of truth is the vendored `shared/standalone-ui.css`. Compare the same supplier commit, not a remembered color. The older `docs/console-view-mock/index.html` uses legacy aliases such as `--console-fill`; those remain current supplier values only where its scoped `console.css` already owns them. **Do not redefine the global palette, paste the older blue `--console-primary` onto Send, replace the shared typeface with the mock's DM Sans, or use refusal orange to color a normal response.** The shared composer/row geometry stays in force; the static mock's 42px textarea is not a replacement for the current three-row textarea.

| Semantic role | Exact light expression / computed RGB | Exact dark expression / computed RGB | Required use and contrast |
|---|---|---|---|
| Page background | `--bg` = `#fcfcfc` / `rgb(252 252 252)` | `#0b2238` / `rgb(11 34 56)` | Shell page, not arbitrary cards. |
| Card and main surface | `--surface` = `#ffffff` / `rgb(255 255 255)` | `#1b3450` / `rgb(27 52 80)` | Console/evidence/dialog card. |
| Secondary surface | `--surface-2` = `#eff0f1` / `rgb(239 240 241)` | `#142c45` / `rgb(20 44 69)` | Prompt textarea and neutral secondary content. |
| Main text | `--text` = `#051727` / `rgb(5 23 39)` | `#fcfcfc` / `rgb(252 252 252)` | Prompt, response and primary evidence text. |
| Body text | `--text-body` = `#263746` / `rgb(38 55 70)` | `#e0e2e4` / `rgb(224 226 228)` | Supporting prose; never a translucent text hack. |
| Placeholder/muted text | `--muted` = `#556070` / `rgb(85 96 112)` | `#a3b0b6` / `rgb(163 176 182)` | Both use opacity 1 on the actual surface; normal text ≥4.5:1. |
| Control border | `--border` = `#556070` / `rgb(85 96 112)` | `#a3b0b6` / `rgb(163 176 182)` | Strong shared control border; expected contrast **5.59:1 light** on `#eff0f1` and **6.40:1 dark** on `#142c45`. Current response hairline is separately recorded below and must not inherit this assertion. |
| Focus indicator | Base `--focus` = `#12538d`; Console **button/input/select** outline-color `--console-link` = `#0369a1`; resizers 2px `--console-link`, offset −2px | Base `--focus` = `#fcfcfc`; scoped Console counterpart `#6cc3f0` | Base control ring 3px solid, 2px offset; **textarea** also needs computed-style verification because the Console selector does not include it. Expected focus/white-surface contrast: **7.93:1 light shared**, **5.93:1 light Console**, **12.38:1 dark shared**, **6.47:1 dark Console** on `#1b3450`. Focus is never color-only content. |
| Primary action | `--accent-gradient`: `#d20e0f` 55% → `#aa0005`; `--on-accent` = `#ffffff` | Same gradient and white text; `--primary-edge` = `transparent` light / `#a3b0b6` dark | Shared `.button--primary` uses `--on-accent`, but current Console Send uses scoped `--accent-text` = `#fcfcfc` (see base text above). White-on-gradient at the two red stops is **5.51:1 / 7.75:1**; current Send's `#fcfcfc` measures **5.37:1 / 7.55:1**. Only Send/primary action and brand; disabled primary uses `--accent-inactive-gradient`, not faded red. |
| Selected/used preset background | `--selected-prompt-bg` = `--info-bg`; rounded reference `#e7eef4` / `rgb(231 238 244)` from `--status-info` 10% over `#ffffff` | rounded reference `#2a4666` / `rgb(42 70 102)` from `--status-info` 18% over `#142c45` | Informational blue selection, not red action/denial; authoritative value is the computed token at the recorded kit. |
| Selected/used preset border | `--selected-prompt-border` = `--status-info` = `#12538d` | `#8fbcff` / `rgb(143 188 255)` | Strong border and kit's 4px left indicator/bold type; Busy can retain the selection state. |
| Agent-lane color | `--lane-agent` = `#d97a00` / `rgb(217 122 0)` | `#ff9633` / `rgb(255 150 51)` | Lane identity; not normal text color. Light agent outlines use `--lane-agent-line` = `#a35800`. |
| Normal response background | `color-mix(in srgb, var(--lane-agent) 14%, var(--surface))`; rounded integer `#faecdb` / `rgb(250 236 219)` | Same mix at 18%; rounded integer `#44464b` / `rgb(68 70 75)` | Exact mix and base token are normative; integer RGB is a useful computed reference, not a new literal to hard-code. |
| Normal response text/border | `--text`; preserved Console edge `--console-border` = `#cbd4d9`; expected text contrast **15.61:1** | `--text`; preserved Console edge `#3a5570`; expected text contrast **9.21:1** | Tint must never change refusal colors. Expected response edge contrast is only **1.30:1 light / 1.22:1 dark** against its tint, so this hairline is not the bubble's sole visual definition; text and grouping carry meaning. The separately measured request bubble uses `--console-fill` and contrast ≥3:1. A proposed new defining graphical boundary needs an explicitly chosen ≥3:1 token/derived value, not a global-lit `--border` assumption. Return status in label/icon, never tint alone; ordinary text ≥4.5:1. |
| Refusal/error text | `.console-refusal`: `--console-guard` = `#9a3412`; evidence verdict/tone uses `--status-deny` = `#aa0005` | Scoped refusal `#f0996a`; status-deny `#fca5a5` | Actual refusal or error, not generic warning/orange success. These are current supplier values; do not remap the scoped hue into a normal orange response. |
| Refusal/error background | `--console-guard-soft` = `#fff3e8`; deny evidence `--deny-bg` = `#fde8e8` | Scoped refusal `#3a2a1c`; deny evidence `#3a1213` | Pair with refusal text and explicit verdict/error wording; do not reuse as a normal response. Expected scoped text/background contrast is **6.69:1 light / 6.20:1 dark**; deny evidence is **6.60:1 / 8.67:1**. |
| Success / hold-wait / information | `--status-ok` = `#1d7a43`; `--status-warn` = `#8a5a00`; `--status-info` = `#12538d` | `#7fd1a0`; `#f0b34c`; `#8fbcff` | Status pairs include text/icon/rail verdict. Backgrounds are `--ok-bg`, `--warn-bg`, `--info-bg`; no guessing from lane hue. |
| Link | `--link` = `#12538d` | `#8fbcff` | Use shared underline and focus conventions; do not substitute a Console-mock blue. |
| Code | `--text` on `--surface`/`--surface-2`; `--font-mono` | Same | Complete redacted records remain normal readable code; secrets never become colored plaintext. |
| Legacy Console-only aliases | `--console-text` `#051727`; `--console-fill` `#16232e`; `--console-border` `#cbd4d9`; `--console-muted` `#5a6b7d` | `#eef4fa`; `#3b4149`; `#3a5570`; `#a9bacb` | Inherited supplier colors only. Do not globally remap these to the shared tokens or edit supplier bytes. |

**Contrast verification:** canonical stored prompt text/background are approximately **15.89:1 light / 13.87:1 dark**; prompt placeholders are **5.59:1 / 6.40:1** on their respective grey backgrounds. Normal response text is **15.61:1 / 9.21:1** against the integer-rounded reference backgrounds above. These values are reference calculations; acceptance uses Chromium's computed CSS on the mounted response, at actual text size, including placeholder/default text opacity. Verify both the semi-transparent mix and the composited background rather than comparing a token to itself. For any changed palette commit, recalculate and record the actual browser values; do not call the integer-rounded hex another canonical token. Text ≥4.5:1 for ordinary content, large text ≥3:1, meaningful graphic/boundary/focus indication ≥3:1. Never check contrast on a screenshot pixel alone or compensate for a low-contrast literal with opacity/filter.

The required light/dark combination still has the **grey prompt + light-orange response** relationship; in dark mode the response remains a restrained charcoal-orange tint, not saturated orange behind white text. Primary Send is crimson gradient with a white label, selected prompts are blue, and the ordinary response has a neutral boundary rather than a denial-red one. For each theme capture computed `background-color`, `color`, `border-color`, `outline-color`, `font-size`, `line-height` and `opacity` for prompt, placeholder, normal response, used preset, refusal and disabled Send.

### 5b. Exact controls, geometry and state transitions

| Concern | Normative value / invariant | Evidence to retain |
|---|---|---|
| Target section order | Header → title → summary → four visible guide cards → collapsed API guide → request flow → four working columns. **Target, not the current supplier result:** its DOM is intro → diagram → grid, and CSS visually orders the grid before the diagram. It also puts the steps/API guide inside the collapsed disclosure. Reconcile the intended placement through reviewed canonical presentation/DOM support; do not conceal the guide or claim the Pinned base matches. | Before/after inventory, accessibility tree and desktop screenshot distinguishing the visible guide cards from the collapsed API-guide contents. |
| Default and resized grid | Unsaved: `260px 12px minmax(300px, 0.8fr) minmax(220px, 1.2fr) 12px minmax(220px, 0.8fr)`, with Chat : Activity : returned records = **2:3:2** only while fractional minimums are not binding. Saved Chat: `260px 12px <chat>px 12px minmax(220px, <share/50>fr) 12px minmax(220px, <(100-share)/50>fr)`, with share default **60**, bounds **25–75** and Chat minimum **240px**. Collapsed evidence track **48px**, other evidence minimum **220px**. Saved tracks need not retain the default ratio. Initial diagram **240px above 1100px / 200px at 1100px or below**, resizable **160–720px**. | Chromium computed tracks and element bounds at required widths, plus saved/split/collapsed states. |
| Stack and focus order | Working-grid stacking is measured plus viewport-gated at **≤900px**. Phone visual order is **Chat → Preset prompts → Agent activity → returned records**; at the base the DOM is Prompts → Chat → Activity → Tokens and CSS alone reorders presentation, while phone `display:contents` also interleaves working panels with diagram/intro. **Required outcome is matching DOM/focus/visual order**, obtained through reviewed kit work rather than another visual-only CSS trick. All required guide text stays visible. | Actual DOM/focus order and phone screenshot; keyboard traversal proves no CSS-only ordering discrepancy. |
| Composer | Native `textarea rows="3"`, current shared min-height **4.75rem**, max-height **9.5rem**, resize vertical; Send minimum **44px** with nowrap multiline composition. No Step next to Send. Up/Down retains draft/history behavior. | Accessibility snapshot, keyboard recording and exact engine-call counts. |
| Preset | Exact text enters the focused composer, holds for the kit's **600ms fill interval** after the prescribed typewriter effect, then standard Send runs once. Editing cancels auto-Send. Category/**i**/inspection dispatches zero. Used rows keep exact **↻ Run again** outside their accessible name. | Timeline/frame evidence plus request count per activation; reduced-motion variant. |
| Information | Separate **i**, accessible name **About &lt;prompt title&gt;**, adjacent not nested in submit. Focus moves to named dialog/content; Escape/Close returns to that **i**, zero runs/hold answers. | Focus-traversal record and mock payload fixture. |
| States | Before first run: populated reference graph, no returned evidence; after Send: coherent pending spinners/Now line and no duplicate controls; hold: exact hold words/card and new runs suppressed; complete/refused/failed: corresponding returned outcome, never success; Reset: fresh `runKey`/selection/evidence and reference graph only. | Eight screenshots per mode/theme/viewport: idle, pending, held, complete, refused, failed, empty records, Reset; real returned data each time. |
| Details/panels | Exact sequence **Sequence → Movie reel → Topology → Tokens → Flow**. Activity and returned record collapse; saved resize/hide behavior remains. Evidence open/close/next/previous/float/pop-out selects records only. | Every view name, selected identity and screenshot at desktop/phone. |
| Typography | Montserrat text, IBM Plex Mono code. Shared type tokens floor **13px**; response/body **14–16px** as supplied; never lab text below **13px**. Shared `fs-sm` **0.875rem**, `fs-md` **1rem**, `fs-lg` **1.2rem**, `fs-xl` **1.44rem**, line height body **1.55**, tight **1.2**. | Computed font/size values; no fixed-transcript clipping. |
| Dialog | Accessible title, shared placement, title-bar **Close**, Escape, focus containment/restoration, previous/next within same run, usable in-page fallback if pop-out fails. | Keyboard/focus trace and screenshot; opening/closing zero engine calls. |
| Error/hostile content | Long names/messages wrap; horizontal records may scroll in their own labelled/focusable region; no document horizontal overflow; missing data remains distinct from empty/redacted/error; network loss does not erase retained evidence/draft. | Long token/error/long prompt fixtures at **375×812** and **1600×1000**. |

For every observable action record its **trigger → visible result → same-run identity → engine-call delta**. A screenshot without this record cannot prove behavior. Do not change a current kit timer, breakpoint, minimum, saved-size behavior or keyboard contract to make acceptance easier.

## 5c. Wire Real mode to the existing run engine

**Real is a separately implemented server adapter, not a changed mode label or a Mock response with different wording.** Preserve the app's Mock engine and existing workflow while adding the actual issuer, gateway/tool or service calls required by its domain. Every Console/Details/Story/Diagram action uses the same controller and sees only the actual, safely redacted records returned by this adapter. Do not copy A2A's token-exchange parameters or gateway route into another app: inventory the protocol, actors, token/credential sources and expected response shape for the app being converted.

### Configuration and server wiring

1. **Inventory and specify the Real protocol.** In the lab spec, list every real external call in order: endpoint purpose, method, authentication/credential source, request fields, response fields required by the UI, policy refusals, errors, tracing and any optional discovery/Agent Card call. Identify which fields become `demo-hop/1` request/response records and which remain server-internal. A reference diagram is not evidence that an upstream call exists. Also state whether the subject is a configured service identity, an owner-supplied bearer or an actual signed-in person; a machine-only client-credentials flow explicitly records **no human subject** rather than fabricating one. Where a person is the subject, specify which existing component owns Real sign-in, how its server-side session supplies and validates the subject, and how that subject, actor, workspace, run and downstream audience are bound. An actor-only gateway call or static `.env` bearer cannot masquerade as the signed-in person; absent, expired, revoked or wrong-person input is refused without dispatch. Keep the required `pi.flow` constraint (or its explicit owner exception) and provide corresponding synthetic sign-in/subject tests, without inventing a browser login shortcut.
2. **Keep credentials and bearer values on the server.** Check `docs/REAL-PREREQUISITES.md` for the lab's recorded prerequisites, and update that inventory if its classification changes. Put the app's real settings only in its untracked `.env` beside its compose file; document names and public profile labels in `.env.example`, never values. No client secret, private key, subject/actor/access token or gateway key goes into React, browser storage, a prompt, a URL query/hash, logs or `GET /api/info`. New credentials need owner review and the Bitwarden queue process; do not create them implicitly.
3. **Resolve complete configuration bundles.** Existing labs may offer named profiles such as two separately configured gateways. Resolve `<APP>_REAL_<PROFILE>_...` into one complete server-side bundle—issuer, clients, subject/credential inputs, gateway/service and discovery settings. Never combine fields from different profiles, accept an arbitrary profile/env name/URL from the browser or silently fall back to a different profile. Expose only stable allow-listed profile `{ id, label, configured }` choices and the selected id; no endpoint, client id, token, secret or arbitrary environment name.
4. **Fail closed to Mock before configuration.** Follow the app's source-selection and `POST /api/mode {source:"mock"|"real"}` contract. A missing/incomplete selected profile makes Real unavailable; explicitly requested incomplete Real returns the existing 409 error and never substitutes Mock. Invalid profile/mode/inputs leave the current profile and upstream network untouched. Mock must not resolve optional Real configuration.
5. **Select profiles server-side and fence old work.** Where selectable profiles exist, a same-origin `POST /api/<app>/real-profile {profile:<allow-listed id>}` is permitted only in Real. Enumerate calls sharing the selected configuration through the existing in-flight barrier. Capture source/mode, profile (or the single bundle), generation, workspace and subject ownership at each run/operation's start; check them before every outbound exchange, tool call or look-up, not only at run start. A switch to Mock, Reset/Start over, a new run or profile change first denies a held Real call and invalidates its handle/pending continuations. Already-started requests finish or cancel under their original capture; no queued operation dispatches after the transition and no old response attaches. Then increase the generation monotonically and clear run/evidence as the app's mode/profile contract requires. A new Real entry requires a deliberate fresh run—never implicit retry/resume with an old handle.
6. **Constrain network access.** HTTPS except loopback-only test HTTP; no embedded credentials or fragments; reject redirects; explicit origin allow-listing/netguard open only around each actual Real request; timeouts and response-size/stream caps; no browser-directed arbitrary origin. Preserve existing host/same-origin/workspace guards. A lab must not start a duplicate shared privileged service without following the shared-infrastructure rules.

### Adapter shape and evidence

Keep an app-owned server `createRealAdapter({ config, fetchImpl })` (or the app's named equivalent) behind the same authoritative run functions used by the controller. Production receives the real `fetch`; tests inject a finite in-process stub server. Do not add another run engine or put protocol calls in the UI adapter. The server adapter owns protocol composition, returned bearer storage/handles, redaction and terminal outcomes.

```js
// Illustrative app-owned controller boundary; parameter names follow the app spec.
async function runRealOperation(operation, context) {
  const { source, bundle, profile, generation, workspace, subject } = context.capturedRequest();
  assertCurrent({ source, bundle, profile, generation, workspace, subject }); // before every new outbound operation
  // 1. Obtain broker/actor/subject inputs according to the protocol spec.
  // 2. Call exact configured service/issuer/gateway endpoints using bundle only.
  // 3. Redact at capture and return the same record shape as the existing engine.
  return {
    decision: actualUpstreamDecision,
    result: safeReturnedResult,
    hops: [{
      n: returnedSequenceNumber(),
      from, to, label, traceparent,
      request: completeRedactedRequest,
      response: completeRedactedResponse,
      verdict: actualOutcome,
      claimsBefore, claimsAfter, // only if the real upstream returned both
    }],
  };
}
```

- Return complete records, including upstream status, returned traceparent/headers/body, error or JSON-RPC/A2A result and any verdict actually returned there. Preserve returned metadata and missing versus explicit `null`; no invented Before/After states, issuer, delegated actor, tool result or success. If a call was skipped, withheld or refused locally, say so rather than creating a response. Label every decision/fact **observed** (supplied by the upstream) or **inferred** (classified locally from status, response or outcome); preserve raw observations. A real Privilege gateway that supplies no per-check reasoning has not reported checks as computed. A local 401 outcome or successful tool response is never an observed policy `PERMIT`, and local classifications stay explicitly inferred.
- Redact credentials and issued bearers at capture before any hops, errors or public token projections leave the adapter. Include raw, URL/form-encoded, base64/basic and copies echoed in unsupported fields. Whitelist public claim projections; do not recursively dump unreviewed upstream claims. Do not expose decoded-but-unverified claims as signature verification. Preserve **Missing**, `null`, **redacted** and **withheld** as different states.
- Classify outcomes independently: local no-dispatch refusal; policy/user denial; expected domain refusal in an HTTP 200; upstream HTTP 401/403; rate limit/5xx; unreachable/timeout; oversized/malformed/invalid protocol result. HTTP 200 alone is never `PERMIT`. Return a bounded, redacted structured error and retain the actual response hop when one exists; a failure never swaps to an alternate profile, retries on a new credential or erases a preceding valid hop.
- Link redacted handles to workspace, profile and generation. Invalidate them locally on mode/profile/Reset/new-run boundaries as appropriate; revoke upstream only when the protocol explicitly provides revocation, using the original captured bundle, without manufacturing evidence or delaying Reset. No stale response may attach to a new run. Preserve the existing `runKey` and hop-number correlation rules above, rather than using adapter-local counters that collide across runs.

### Real regression and acceptance gates

1. **Configuration and subject tests:** legacy/default and single-bundle compatibility; every incomplete configuration; explicit unknown input; public API contains **only** allow-listed id/label/availability and never private endpoint/client/credential data; Mock has zero outbound calls; unavailable toggle semantics and 409 are unchanged. For an applicable person/delegation flow, cover absent, expired, revoked, wrong-person and actor/subject-mismatched credentials and a valid subject/workspace/audience-bound run. Machine-only flows explicitly assert no human-subject claim.
2. **Protocol contract tests:** with unique synthetic fixture values for each applicable bundle, assert every outbound URL, method, auth, audience/scope/protocol parameter, content type and bounded display/redacted record in order. Cover successful discovery/exchange/tool calls, domain refusal, 401/403, 429/5xx, hang/timeout/body-timeout, truncated/oversized/non-JSON response, malformed token/protocol response and secrets echoed in unexpected fields. Prove observed versus inferred verdict/fact provenance: HTTP 200 or tool success cannot become an observed policy approval.
3. **Isolation/concurrency tests:** queue every operation type—not just the first exchange—behind Mock, Reset/Start over, new run and profile changes, and prove no queued operation dispatches after the transition. Assert held-call denial, pending multi-hop Real→Mock, exit/re-entry to Real, old-handle refusal, reset-run ownership, stale-response rejection and no secret in any public record/error/log. For labs exposing selectable profiles, additionally run complete profile A → B → A round trips and prove queued old-profile work cannot obtain or send a new-profile bearer/actor to its original upstream and cannot cross-retry. Do not manufacture a second profile for a single-bundle app.
4. **Isolated synthetic-upstream harness:** own disposable server/upstream processes with isolated synthetic-only environment and no real or ambient credentials. Use loopback/in-process **HTTP upstream stubs** that receive the production server adapter's real `fetch`; browser request interception does not substitute for this. Run the actual production server and bundle, through an isolated lab-proxy configuration for proxy acceptance without changing the shared proxy. Record received stub requests and netguard openings; no live endpoint may be contacted.
5. **Browser evidence:** perform the complete Mock and completely stubbed Real matrix in section 11 through that harness. Record `/api/info` mode/availability and any allow-listed profile choice, actual upstream requests, response/status/evidence correlation and zero upstream calls during navigation/inspection. Test network failure without losing draft or preceding evidence, and pending multi-hop Real→Mock, held→Start over, new run and re-entry without post-transition dispatch or stale handles. Synthetic profiles and upstreams are not live compatibility.
6. **Explicit live boundary:** stop and record **not configured**, **not verified**, the exact endpoint/protocol capability lacking verification, and any incompatibility discovered. The owner must separately configure/provide live inputs and authorize the specific call. Run `gw-policy-check.sh` for any Privilege door; verify actual issuer/client scopes, door/policy, Agent Card/tool/card, workspace and subject-token entitlement before declaring compatibility. Record result or refusal without printing credentials. No Docker/proxy restart, tenant change, credential creation, publication or live claim follows from synthetic green gates.

When a required real subject-token/sign-in source, issuer flow, gateway implementation or protocol is not built, that is an implementation gap to specify and build—not a reason to mark Real unavailable as a permanent product decision. It is likewise not permission to invent a sign-in shortcut, weakening pi.flow/other login constraints, or exercising the live tenant.

## 6. Exact evidence and selected-hop meaning

### Identity and records

- Every evidence action selects the pair `{ runKey, hop.n }`. `hop.n` is the returned call identity **within that run**, not a guessed diagram arrow index. Preserve `title`, `request`, `response`, `verdict`, `decision`, `fact`, returned metadata, missing fields, explicit `null`, masking and errors exactly.
- Expand Request and Response independently. Actor filters, request filters, All requests, Activity, Sequence, Topology, Tokens and Diagram open the same `StepDetailPanel`/shared token components over that exact record. Floating and pop-out forms retain next/previous selection and one working title-bar Close.
- Never reconstruct a response from a domain summary, token claim or verdict. A local refusal with no dispatch is not an upstream HTTP refusal; an upstream 403 is not a timeout; a skipped call has no successful response; redacted is not missing.

### Selected Activity explanation

**Current-kit boundary (blocks visual acceptance, not the pure adapter):** at the recorded base, `ConsoleViews` computes `explanation={explain(h)}` inside its map over every revealed Activity row. `run.selected` only supplies selected-row state; it does not filter that callback, and the non-null explanation is rendered in the row summary and accessible label even when the row is collapsed. Only `traceExpanded` controls expanded Request/Response disclosure. Therefore `intro.step=explainSelectedReturnedHop` plus `run.selected` does **not** satisfy selected-hop-only presentation: it either repeats output on unrelated rows or invokes the selected-hop fallback for unrelated rows. The adapter must still gracefully return nothing for unrelated/stale input, but checking `run.selected` in that callback only conceals the supplier defect and leaves the selected comparison absent. Obtain a separately reviewed canonical slot/callback that receives selection/expanded identity and renders the explanation only for that selected expanded row. Test an unrelated neighbor and collapsed rows, with exact fallback placement; then re-vendor. Until that capability exists, report `BLOCKED: kit — selected/expanded Activity explanation rendering`; do not ship repeated explanations, global text, CSS hiding or DOM mutation.

Implement `explainSelectedReturnedHop(hop, { runKey })` from only the selected record. A domain adapter may compare `hop.claimDiff.before` and `hop.claimDiff.after` only when that same hop returned both paired states. Preserve raw returned state fields too; `undefined` means Missing and explicit `null` means returned but not applicable. One-sided or `null` data never becomes an empty-object counterpart, and a returned `claimDiff` is not silently replaced. See the exact-state adapter in `docs/AGENT-RUN-ADOPTION-GUIDE.md`. Do not inherit a comparison from another hop, repeat it on unrelated Activity rows or duplicate the returned-record role summary.

Use these canonical factual fallbacks, adding only facts supported by the record:

| Condition | Required meaning |
|---|---|
| No returned request | **No returned request for this hop in the current run.** |
| Exactly one non-null returned state | **This hop returned one state; there is no Before / After transition to compare.** |
| No returned before-and-after pair | **This hop returned no Before / After state pair to compare.** |
| No tokens | **The current run returned no tokens.** |
| No delegation transition | **This app has no delegation transition in the current run.** |
| No app-specific summary available | **Inspect this hop’s returned request and response; no further behavior is inferred.** |

A no-token/no-delegation app names its fourth column after what it actually returns, such as **Returned records** or **API responses**. It must not label absent data “Active tokens,” “Token chain,” “delegation narrowed” or a successful issuer call. Preserve explicit `null` versus **Missing** in comparisons and provide the exact objects below the summary.

## 7. Full-Diagram correlation — do not guess parallel calls

The topology is a reference graph until correlated with returned evidence. Supply stable graph `edge.id`, `source` and `target`; the run supplies `runKey` and each returned `hop.n`. An app adapter may supply stable semantic `edge.routeId` and `hop.routeId` when the engine actually distinguishes repeated operations.

### Required matching algorithm

1. Index only returned hops belonging to the current `runKey`. Ignore malformed, unmatched-run and skipped entries for returned-call evidence.
2. Candidate matches require normalized graph `source`/`target` to equal the returned hop's mapped `from`/`to`. Aliasing is app data, not fuzzy text matching.
3. If `edge.routeId` or `hop.routeId` is present, require both to be present and equal. Then select the unique `{ edge.id, runKey, hop.n }` association. A route ID without endpoints or endpoints without a required route ID is insufficient.
4. Without route IDs, associate only a **one-to-one** unique edge and unique returned hop for those endpoints. If multiple graph edges, multiple returned calls or multiple possible pairings share those endpoints, associate none automatically. Never use array position, static arrow number, title similarity or “latest call” to disambiguate them.
5. A box may touch several independently correlated calls. Show a returned-call chooser containing each call's `hop.n` and exact title; do not silently choose the latest. Open evidence only after a unique call is chosen. A single correlated call may open directly.
6. Store selection as `{ runKey, hop.n }`. Equivalent re-renders, reordered arrays or new object identities preserve it while that exact record remains. A changed `runKey`, Reset or removed returned hop clears the dialog and selection. A reference-only selection also closes stale returned evidence.
7. A reference-only box, unmatched box or ambiguous selection with no chosen call displays exactly **No returned calls for this box in the current run.** and opens no evidence dialog. An ambiguous available-call selection may additionally present the chooser, but never fabricated evidence.

Test two identical `A → B` calls with different `hop.n`/content, two parallel `A → B` reference edges, reordered equivalent re-renders, a new run reusing hop numbers, reference-only selection after returned selection, Reset and refusal/error records. Exact evidence bytes must remain unchanged by mapping.

## 8. Diagram execution and arrow-only Simulate

- Render every row of the same grouped prompt catalog under **Prompt to simulate**. Choosing a prompt publishes the exact catalog item into the mounted composer's supported preset/fill mechanism once—without navigating away from Diagram—so the visitor sees the fill and the composer Send executes it. Activity, Story, Console, Details and Diagram then observe the same `runKey` and exact hops. Keep the composed preset request independent of destination routing; do not call the engine a second time when publication completes.
- **Simulate** changes only the diagram's step index and highlighting. It performs no `sendPrompt`, fetch, token issuance, policy decision, hold answer or evidence synthesis. Its caption comes from reference graph metadata, not a claimed run result.
- During a pending/busy/held run, activation is blocked with a word explanation. Double clicks, Enter key repeat and repeated selection cannot dispatch twice. Reset cancels the pending preset and clears correlation.
- Keep Diagram's reference actors and unreturned routes visible. Do not reduce the full Diagram to the Console's returned-only request flow.

## 9. Story, Talk and dialogs

1. Wire shared Story to the same catalog, `sendPrompt`, `runHops`, `held`, `answerHold`, `mode` and `modeKnown`. Story captions use the complete returned run and app-specific phrases; simulated narration is labeled and never promoted to Real evidence.
2. Story does not construct runs, replay one implicitly, retry a failed operation or approve a hold. Real `Play for me` never answers a hold. Entry from Console or Details preserves that actual nested destination through the current `site|details` API. Full Diagram entry/exit also requires the actual-destination extension explicitly listed in section 1.6; obtaining only the external preset bridge is not enough, and claiming Diagram-to-site restoration is Diagram restoration is a false acceptance. Exit must restore the actual rendered destination without submission or losing the draft/run.
3. Talk/presenter copy comes from the selected catalog row and actual run result. A planned outcome is labeled as such and never replaces returned evidence.
4. Reuse the shared docked/resizable/floating/pop-out placement and `FloatingDialog`/`FullScreen` primitives. A dialog has an accessible title, focus containment/restoration, Escape and a working title-bar Close. Pop-out failure leaves the in-page dialog usable; opening another view does not dispatch a run.

## 10. Required regression tests — assert behavior, not only presence

Use Testing Library with the real lab adapters and a spy on the single controller/engine. Keep all existing workflow and pin tests. Add these cases in `web/src/console.app.test.jsx` or clearly named focused equivalents:

1. Empty/default/old-route cases: four Console columns and populated idle graph; Console, Details, Story, Diagram and Talk mount; every old hash still resolves. Tab/view/category/filter/resize/**i**/box inspection each leave the dispatch count at zero.
2. Composer: `textarea[rows="3"]`; Shift+Enter adds a newline without dispatch; Enter and Send each dispatch once; no `composer-step`; Up/Down history restores prompts/draft.
3. Every prompt group has a separate named **i**; activation shows its own exact info and no run. Each preset's exact text visibly fills then reaches the one engine spy exactly once. Editing cancels auto-Send; busy/double activation and Enter repeat do not duplicate; failed operation preserves draft; Retry does not resend.
4. Console ↔ Details preserves mounted agent identity, draft, turns, `runKey`, shown hops and selection. Remount-equivalent props do not replay an old run.
5. Activity explanation matches the selected hop only. Cover a genuine two-state hop, unrelated neighbor, one-state response, absent request, refusal and local no-dispatch failure; assert the exact section 6 fallback and absence of unsupported token/delegation/Before/After claims.
6. Complete exact request/response objects survive Activity, actor/request filters, All requests, all five Details views and floating/pop-out navigation. Assert missing versus explicit `null`, redaction, masked values, HTTP status, policy denial, no-dispatch refusal and upstream error without conflation.
7. Tokenful records use shared token components and truthful domain explanation. A token-free fixture names returned records, displays **The current run returned no tokens.** and contains no token/delegation claim. Repeat with no delegation and no state pair.
8. Diagram mapper implements every section 7 case. The exact reference-only string is present and no dialog exists; selecting it after returned evidence closes the old dialog. Ambiguity does not auto-associate; a call chooser selects only its exact `hop.n`.
9. Every **Prompt to simulate** dispatches through the same spy once and remains on Diagram. **Simulate** changes only arrow state and dispatches nothing. Repeated activation creates no duplicate run.
10. Story consumes the current run, identifies simulation, highlights the real destination, never silently answers a hold and Exit restores each actual entry destination. Talk lines follow the selected catalog row.
11. Reset cancels late/pending work, a new run invalidates old selection and a same-run array recreation does not. Existing approval, sign-in, refusal and profile-switch contracts remain intact.
12. Repeat the applicable integration assertions in Mock and a completely stubbed Real profile. Assert displayed provenance comes from actual responses, not just the global mode. Never call live infrastructure in the suite.

Also test the visual contract as computed CSS in light and dark for grey input/light-orange response, then confirm with the browser screenshots below. A component-presence test is not proof of readability, alignment or viewport containment.

## 11. Production-browser acceptance — run every case

Use production assets in Chromium through the lab-proxy URL `https://local.ping-devops.com:8443/<lab>/`. Raw `127.0.0.1:<port>` is permitted only for an isolated disposable container's boot/health probe; it is not the URL handed to the owner or used for proxy acceptance. Use `webapp-testing`/Playwright, retain console/page/network errors, and inspect every screenshot. Run the functional matrix in Mock and completely stubbed Real at **1600×1000** and **375×812** (plus the existing 1600×950 evidence matrix where it belongs to the app), in light and dark; Story also uses the existing 1920×1080 and 1800×1169 gates.

1. **Idle and run-free navigation:** verify all four columns, app content and idle reference diagram; measure no horizontal overflow and prompt/Send first-viewport containment before and after Reset. Click every destination, group/filter, **i**, disclosure, returned-record tab and resize control; assert zero new engine calls.
2. **Composer and grouped presets:** exercise Enter, Shift+Enter, Send and history; inspect grey prompt and light-orange response in both themes. For every group, use **i** (no run), then a prompt (visible fill, one run), editing cancellation, busy/double activation and exact request counts.
3. **Shared run and evidence:** run representative success, policy refusal, local no-dispatch refusal, upstream failure and an empty/no-token fixture. From Activity, each of the five Details views, actor/request filters and All requests, open exact records. Compare the selected `runKey + hop.n`, full redacted objects, missing/`null`, status/error and selected-hop explanation; test Next/Previous, float, pop-out and title-bar Close.
4. **Domain truth:** inspect two-state before/after on only its owning hop, unrelated one-state hops and every section 6 fallback. Verify the fourth-column name and token/delegation absence. No screenshot may imply a fabricated call, token, issuer, delegation or Real success.
5. **Diagram:** select a correlated call, a repeated-route ambiguous box and a reference-only box; assert exact evidence/chooser/fallback and no stale dialog. Reorder/re-render without losing same-run selection, then Reset/new run. Execute every Diagram prompt through the same run with one dispatch while staying on Diagram; verify **Simulate** walks arrows only.
6. **Story and Talk:** enter Story from Console, Details and Diagram; play representative prompts/current run, verify actual destination highlighting and labeled simulation, test hold behavior and Exit back to each actual entry. Confirm Talk/preset **Shows** text follows the same selected catalog and returned result.
7. **Layout/dialogs:** inspect 1600×950 and 375×812 in both themes, including long prompt/info/error content, long returned records, empty states and approvals. Check readable contrast, no clipping/overlap, actor bounds, dialog focus/Escape/Close, phone menu and pop-out fallback. Emulate reduced motion and verify all current-run entries appear without timers controlling evidence.
8. **Mode/profiles:** switch Mock → stubbed Real → Mock and every configured synthetic profile. Verify actual `/api/info` mode/profile, isolation of server credentials and no phantom upstream success. Do not contact live Real for candidate acceptance.

Save screenshots and results only in scratch, then attach the selected evidence to the eventual PR. Name files by mode/theme/width/scenario. Record browser version, app commit/worktree, exact URL, viewport, stub provenance and failures; do not report a previous build's screenshots as the current result.

## 12. Optional A2A worked-example provenance (not an adoption dependency)

The separate `curtismu7/a2a-lab-LAB` document `docs/HANDOFF-2026-12-11-a2a-cimd-story-console.md` is retained only as a redirect and an optional A2A implementation inventory. No builder needs that repository, its submodule or its candidate checkout. Before using any example, record its exact repository commit and independently verify that it is complete and applicable; an unmerged, unfinished candidate is never a pin source.

Reusable ideas, not source to copy:

| A2A-owned concern | Reusable lesson; required independent implementation |
|---|---|
| `ConsoleHost` | One mounted agent and controller with an external shell; current `story` interface uses the complete run only after Stop clears obsolete hops. Never copy its non-current `onFill`/`onAsk` props. |
| `consoleAdapter` | Derive Console edges from returned hops; keep complete reference topology on full Diagram; domain explanation only for selected returned hop. No RFC 8693/general actor wording elsewhere. |
| `ConsoleTokenRoles` | Preserve exact public returned records and truthful actor-role summaries. Its comment explicitly notes a DOM-prepend workaround for a missing token slot; do **not** generalize that workaround into the standard. Use approved returned-record support instead. |
| `DelegationTransition` | Compare only the same two-state evidence-bearing object/hop; preserve `null` versus Missing and make full records authoritative. Do not repeat comparison on every Activity row. |
| `PatternDiagram` / `DiagramTab` | Reference-only boxes use the exact required empty sentence and close stale dialogs; repeat-route identity must use the deterministic section 7 algorithm rather than older latest-hop behavior. |
| `SimulatePromptSelect` | Every app prompt enters the one mounted composer/run controller while Diagram stays selected; Simulate itself is arrow-only. Preserve visible fill and one-dispatch tests. |
| `console-followup.css` | App-owned grey-input/light-orange-response tokens, light 14% / dark 18%, without supplier modification. Scope the response surface, not generic status/error or holder colors. |

## 13. Shelf metadata and the `New UI` release tag

Include the Demo Shelf entry and tag inventory in every implementation and release plan; do not treat a documented, partial, blocked or unmerged UI candidate as released. Standard criterion 32 defines the canonical tag **id `new-ui` / display label `New UI`**. It means this lab implements the accepted current UI standard, not that every future component is present or that live Real is compatible.

1. **During implementation:** inspect `docs/shelf-entry.json`, the shelf registration and its existing product/use-case/mode/protocol tags. Record whether descriptions, routes or tags need an update. Include the necessary lab shelf metadata in the exact implementation review.
2. **Prepare the taxonomy as a shelf-owned change:** add a **UI status** group to the Demo Shelf's `data/tags.json`, with `new-ui`, label **New UI**, and meaning `This lab implements the accepted current UI standard.` Do not infer that every lab gets the tag from this one definition or update an active shelf/local registry implicitly. Creating the group and per-lab eligibility remain separate.
3. **Apply only after acceptance:** after every applicable implementation/test/browser gate and exact-diff independent review passes, retain all applicable existing tags and add `new-ui` to the registered lab's `data/demos.json` entry, matching its lab `docs/shelf-entry.json`. Use `data/catalog-tags.json` only while the entry is still a planned catalog row. Do not backfill other labs, declare partial work converted, or remove meaningful mode/domain tags. No application is tagged while its selected/expanded-hop or other mandatory work is **BLOCKED: kit**.
4. **Review and publish separately:** the lab's metadata change and shelf registration/taxonomy change have their own isolated worktrees, shelf registry/tag tests, exact-diff reviews and owner publication authorization. Do not modify runtime `.data` files as the release mechanism. Record the tag's intended/applied state separately from implementation, review, merge and live-Real status. Verify the published entry shows the exact label **New UI**; deployed rebuilds, submodule pins and proxy changes retain their existing separate gates.

For `a2a-lab-LAB`, the release checklist is entry id `a2a-lab` / catalog `D122`. Its current URL, compose route and existing tags must be checked rather than blindly changed. The token-transition candidate must not receive `new-ui` or be described as the current UI while its kit blockers, complete application acceptance or live-Real boundary remain unresolved.

## 14. Final gates and handback


- [ ] Lab spec and before/after inventory complete; all routes/workflows and old links accounted for.
- [ ] Coherent supplier pins recorded; no supplier or submodule edit; no unrelated server/auth changes.
- [ ] Every row of section 2 implemented and all section 10 regressions pass in Mock and stubbed Real.
- [ ] Full existing tests, build, doctor, pin checks, `check-ui-patterns.mjs`, `check-agent-standard.mjs --enforce`, CSS/UI gates and secret scans run; actual counts/output pasted, baseline findings not hidden.
- [ ] Every section 11 browser case completed on the current production build, with inspected light/dark desktop/phone screenshots and no unexplained console errors.
- [ ] No obsolete Step beside Send, default Agent-run/Consumer route, legacy chips, fixed-dialog-only evidence, optional-required-feature wording or invented domain evidence remains in the shipped path.
- [ ] Change is staged explicitly and reviewed independently as the exact patch/tree. Resolve all material findings and re-review a changed artifact.
- [ ] Update `~/Development/UI-STANDARD-STATUS.md` and the lab conversion record only for the status actually achieved.
- [ ] Section 13 shelf metadata/tag inventory and standard criterion 32 `New UI` eligibility completed; tag prepared for this accepted implementation and published only with separate owner release authorization.
- [ ] Stop unmerged and undeployed unless the owner separately authorizes the next action in this conversation. Synthetic acceptance is not live Real compatibility.

Report **Done / Evidence / Not done / BLOCKED** separately. List any missing kit capability rather than silently simplifying the UI or forking a supplier.
