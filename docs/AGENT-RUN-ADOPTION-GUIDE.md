# Agent-run adoption guide: engine, slots and current shared-kit API

## Start here

**Implementation:** use the self-contained, versioned `docs/HANDOFF-2026-12-12-complete-agent-app-ui.md`. It supersedes the A2A-specific reusable migration handoff and the historical Agent-run-first, Consumer-first, chip and four-view instructions. The A2A implementation is an optional worked example only; it is neither a dependency nor proof that this standard has been adopted elsewhere.

**Status:** current shared-kit background for engineers and building agents. Vendor a coherent package set from one recorded, merged `AI-DEMO-Standalone` commit. Every path is relative to the consuming repository; no A2A checkout or initialized submodule is required.

**Binding behavior:** `docs/UI-STANDARD-START-HERE.md`, `docs/specs/2026-11-29-final-ui-standard.md`, `docs/specs/2026-12-08-console-then-details.md` and `docs/specs/2026-12-12-complete-console-evidence-standard.md`. This guide explains actual component APIs. It never turns a missing capability into a present one.

## 1. Target and scope

An agent lab opens on **Console**: request-flow diagram, Preset prompts, Chat, Agent activity and an accurate returned-record/token heading. Show details opens one `AgentColumn` beside one `EvidenceColumn`, with **Sequence, Movie reel, Topology, Tokens, Flow** in that order. Story, full Diagram, filters, Activity and Talk consume the same authoritative run controller. Console is the default route, not the retired Agent-run or Consumer landing view.

The lab owns its actual actors, use cases, engine and truthful explanations. The shared kit owns common presentation. Every existing destination, prompt, hold, refusal, native return link and workflow remains reachable. Static reference/catalog/diagram tools with no agent or run do not acquire a simulated chat.

| Engine today | Adoption decision |
|---|---|
| Emits or can faithfully map to `demo-hop/1` | Use the complete handoff and the engine adapter below. |
| Static diagram or tool with no run | No agent Console. Keep its honest tool UI. |
| Engine cannot retain exact request/response/refusal records | Stop and fix the engine; never manufacture filler evidence. |

## 2. Package prerequisites

1. Work in an isolated lab worktree on its own branch. Record an inventory and lab spec first. Heavy checks go to the Air; stage intended new files before `air-test` because it synchronizes tracked files only.
2. Re-vendor all packages against one merged canonical commit, following each manifest's own command: `shared/agent-run`, `shared/evidence`, `shared/json` (into `web/src/components`), `shared/diagram-kit`, `shared/hop-detail`, `shared/floating-dialog`, `shared/top-menu`, `shared/error-boundary` (required by `Beat`), and `shared/story` for auto Story. Include the required assets/styles. Do not edit pinned copies or update submodule pointers.
3. Record canonical commit and package hashes. Copy all listed files, tests, pin helpers, styles and the required `branding` assets, not only imported source. Re-vendor matching `standalone-ui.css`: the current kit also uses its spacing/radius tokens.
4. Match the current mock harness: `@xyflow/react` `^12.12.1`, `motion` exactly `14.14.0`, `elkjs` exactly `0.12.2`, and React/ReactDOM `^18.3.1` (production dependencies); `@testing-library/dom` `^10.4.2`, `@testing-library/jest-dom` `^6.9.1`, `@testing-library/react` `^16.3.3`, `@vitejs/plugin-react` `^4.7.0`, `jsdom` `^26.1.0`, `vite` `^6.4.4` and `vitest` `^3.2.7` (development dependencies), lockfile included. Record the actual lockfile resolution rather than calling `@xyflow/react` an exact pin. Carry the `elkjs` EPL-2.0 notice described in `shared/agent-run/README.md`.
5. Import `agent-run.css` after the matching `standalone-ui.css`, then add only thin app-owned integration styles. Delete lab CSS competing for `.agentcol`, `.evcol`, `.turn`, `.composer`, `.turns`, `.wtt` and avatar selectors. Do not add colour literals, `!important`, fixed transcript/dock caps or competing layouts.

**Feature-capability check:** inspect the actual pinned `ConsoleViews` and its CSS before building. A component's existence is not proof of prompt-information, presenter-guidance, configurable returned-record, repeated-route, target guide/order, matching DOM/focus order or Diagram integration support. At the verified base, DOM is intro → diagram → working grid, visible CSS puts the grid before the diagram, four steps are inside the collapsed API disclosure, and phone DOM order is Prompts → Chat → Activity → Tokens even though its visual order is Chat-first. If the handoff names a capability the pinned version lacks, obtain a separately reviewed canonical kit change and re-vendor it, or report `BLOCKED: kit — <capability>`. Never change a supplier's bytes, invent a nonexistent prop, or conceal a DOM/focus mismatch behind visual CSS order.

## 3. Preserve `demo-hop/1` and exact evidence

Map only real engine records. Keep the old API fields and all old workflow endpoints unchanged for existing consumers. The adapter may enrich returned hops; it may not reconstruct calls, claims or success.

```js
import { enrichHop, redact, validateHop } from "./vendor/hopDetail.mjs";
import baseCatalog from "./vendor/hop-catalog.json" with { type: "json" };

const catalog = {
  ...baseCatalog,
  kinds: {
    ...baseCatalog.kinds,
    // App-owned conceptual step with no applicable specification clause.
    // enrichHop reads its default spec from kinds[kind], not from kindFor() or the hop.
    // The explicit preservation loop below retains a spec returned on the hop itself.
    "app-domain-call": {
      title: "Application request",
      fact: "application returned this exact request and outcome",
      spec: {
        none: true,
        why: "This app-owned operation has no protocol clause to present.",
        failure: "Do not infer protocol compliance or another hop's outcome; inspect the returned record.",
      },
    },
  },
};

export function hopsOf(run, { mode }) {
  return run.hops.map((h) => {
    // undefined = field not returned; null = explicitly not applicable; neither is a state.
    const present = (v) => v !== undefined && v !== null;
    const hasStateInput = h.claimsBefore !== undefined || h.claimsAfter !== undefined;
    const pairReturned = present(h.claimsBefore) && present(h.claimsAfter);
    // Do not overwrite a returned claimDiff with a competing raw-state representation.
    if (h.claimDiff !== undefined && hasStateInput) throw new Error("Ambiguous returned transition sources");
    // One-sided/null inputs remain as returned on ...h; enrichHop receives no pair and invents no comparison.
    const transition = pairReturned ? { before: h.claimsBefore, after: h.claimsAfter } : {};
    const out = enrichHop({
      ...h,                                // preserve every returned field, identity, error and explicit null
      kind: kindFor(h, run),               // existing key; otherwise an app-owned entry such as app-domain-call
      from: ACTORS[h.from] ?? h.from,
      to: ACTORS[h.to] ?? h.to,
      verdict: verdictFor(h, run),         // ok | deny | held | obligation | skip | error
      mock: mode === "mock",
      request: parseRecordedRequest(h.request),
      response: parseRecordedResponse(h.response),
    }, catalog, {
      ...transition,
      stages: stagesOf(h),
      kv: kvOf(h),
    }, { tokens: mode === "mock" ? "raw" : "redact" }));
    // enrichHop defaults request/response null to {}, derives title/narrative/fact, and
    // fills catalog spec/fact. Restore each field actually returned by the engine after
    // enrichment. Absent fields keep their shared defaults; there is no ?? {} here.
    if (Object.hasOwn(h, "request")) out.request = redact(parseRecordedRequest(h.request), "", mode === "mock" ? "raw" : "redact");
    if (Object.hasOwn(h, "response")) out.response = redact(parseRecordedResponse(h.response), "", mode === "mock" ? "raw" : "redact");
    for (const field of ["title", "narrative", "spec", "fact"]) {
      if (Object.hasOwn(h, field)) out[field] = h[field];
    }
    out.decision = decisionOf(h, run);
    return out;
  });
}

// Universal validation belongs only to the valid, normalized golden fixture.
const validAdapted = hopsOf(validFixtureRun, { mode: "mock" });
for (const h of validAdapted) assert.deepEqual(validateHop(h, catalog, { tokens: "raw" }), []);

// Use different raw-engine cases for exact preservation, including explicit nulls.
const adapted = hopsOf(fixtureRun, { mode: "mock" });
for (const [index, h] of fixtureRun.hops.entries()) {
  const out = adapted[index];
  for (const field of ["title", "narrative", "fact", "spec", "request", "response"]) {
    if (Object.hasOwn(h, field)) {
      assert.ok(Object.hasOwn(out, field), `returned ${field} must survive`);
      if (h[field] === null) assert.equal(out[field], null, `${field}: null never becomes {}`);
    }
  }
  // Golden fixtures also deep-compare exact unredacted fields and all parsed records.
}
// Explicit-null presentation metadata is intentionally preserved for the renderer's
// truthful null/missing handling; validateHop correctly rejects it as demo-hop/1.
// Assert and explain those expected validation errors in the corresponding fixtures.
```

- Start each adapted hop with the complete returned record (`...h`); never reconstruct a field allowlist. `routeId`, `note`, HTTP status/error variants and any app metadata survive alongside exact request/response objects. `parseRecorded*` normalizes only the app's representation without dropping fields; define those two helpers for the engine's actual input shape before using this skeleton. `decisionOf` must distinguish an actually returned decision from an adapter classification; it cannot infer a successful upstream refusal. In Mock, raw **MOCK** token values remain visible but client secrets/private keys stay `[write-only]`; in Real, credentials/tokens have already been safely redacted server-side. Request and response then retain exact safely viewable structures: method, URL, headers/body, returned status, error, verdict/decision, missing versus explicit `null`; `redact` alone preserves those trinary values. A masked value is not missing. A local no-dispatch refusal, policy denial, skip and upstream failure are different outcomes.
- A returned `claimDiff` remains unchanged. Otherwise, derive a comparison only from two non-null states explicitly returned on that same hop (`claimsBefore`/`claimsAfter`). Pass no `before`/`after` for one-sided, missing or `null` state data; `enrichHop` otherwise manufactures a `{}` counterpart. Keep those source fields intact, use `hop.claimDiff.before/after` for comparisons, show the one-state fallback, and treat conflicting returned transition representations as an engine defect rather than choosing one silently. **The preservation loop is required:** `enrichHop` also converts a returned `request: null`/`response: null` to `{}`, overwrites returned `title`/`narrative`/`fact`, and can replace returned `spec`/`decision`. Return the loop's `out`, not the direct `enrichHop` result. Write a golden-hop test for titles, text, spec, every missing and explicit-null field, returned transitions, unredacted app metadata and every verb/status/error shape, plus redaction fixtures for raw MOCK tokens, write-only values and already-masked Real values.
- Real redacts on the server before rendering. Mock's intentionally raw MOCK tokens remain labelled. Write-only secrets are never displayed.
- Returned refusals and failures remain hops with their own truth. Unperformed steps are `skip`, not successful calls. No issuer, delegation, token or Before/After pair appears without matching returned data.
- Use the established lane registry plus stable app-owned actor IDs and truthful `actorAliases`; an unknown actor gets the shared neutral lane fallback. Add shared hop kinds or a shared catalog entry through canonical review; app-owned `kinds` entries for domain/specification-free calls remain in the app adapter. Both modes use the same presentation but evidence provenance comes from the returned operation, not a global label.

## 4. Current shared component/prop map

| Concern | Current component | Actual prop / app responsibility |
|---|---|---|
| Two Console destinations | `ConsoleViews` | `labId`, `prompts`, `usedPrompts`, `busy`, `graph`, `actorAliases`, `intro`, `run`, one `agent`, `shellBar`, `layoutProps`, `details`, `overlays`. Optional `story` supplies auto Story data. |
| Rendered Console guide | `ConsoleViews` | `intro={{ title, summary, steps, apis, help?, step(hop), node? }}`. Supply exactly four app-specific `{label,text}` steps and accurate APIs. **`step(hop)` is not selected-hop rendering support:** the current supplier invokes it for every revealed Activity row regardless of `run.selected`/expanded state and includes non-null output in collapsed-row summaries/labels. The complete handoff requires a separate canonical selected/expanded-hop slot; until then visual selected-hop explanation is `BLOCKED: kit`, not solved by checking selection in this callback. |
| Current Console prompts | `ConsoleViews` | `prompts: [{ id, text, category }]`, `usedPrompts` (text history). Mounted composer owns visible fill and Send. Plain `shows`/`info`/`talk` fields are retained in app data but are **not rendered by the current supplier**. |
| Prompt information, **Shows**, result card | Required canonical prompt-rendering support | Current pinned `ConsoleViews` has no dedicated information/Shows/result-card slot or callback. Do not claim otherwise. Obtain a separately reviewed canonical kit change or report `BLOCKED: kit`; a thin lab adapter cannot manufacture a nonexistent supplier slot. |
| Chat | `AgentColumn` | Controlled `composer={{ kind:"chat", multiLine:true, value, onChange, onSubmit(), running, history, maxLength, placeholder }}`; submit closure receives no text. No `composer.step`, no `chips`. |
| All-prompts dropdown | `AgentColumn` | `picker={{ heading, label, fillInput:true, groups:[{label,items:[{id,text,title?}]}] }}`. No direct `onPick` engine call. This dropdown is additional to the rendered Console catalog. |
| Current run | `useRevealedHops({hops,runKey})` | One hook at controller level. Equivalent array recreation is not a new `runKey`; new-run identity must change. Hold behavior uses the existing `holds` contract. |
| Activity / fourth Console panel | `ConsoleViews` `run` | `{hops,shown,live,selected,onSelect,runKey,JsonView,expectAct,mode,evidenceReady,error,retry,decision,stop?,retainedError?,emptyTokens?}`. The current supplier renders a `Token chain` heading and accepts only `emptyTokens` for its custom empty body. It has no title/full-record-body prop. |
| Details evidence | `EvidenceColumn` | `{hops,shown,started,selected,onSelect,onCloseDetail,decision,JsonView,working,runKey,flowControls,onSkip,onReplay,saveTurns,holds,starterCast}`. Omit `views`: all five stay enabled. Supply `graph` for reference topology. |
| Existing domain panels | `EvidenceColumn` | `children`, `lead`, `headerExtra`, `starterCast`, `viewContent` only where an existing app view must remain. Keep records and decision faithful. |
| Reset | `AgentRunLayout` plus `ConsoleViews` | Use `layoutProps.onStartOver({generation,story})`, `denyHeld`, `heldAt`; coordinate Console `shellBar.onReset`/`beforeReset` as the current README specifies. `shellBar.resetStartOver: true` is only for the same generation-guarded callback already owned by the mounted Agent. No double Reset. |
| Persistent application header | `ConsoleViews` | `externalHeader`, stable `onViewChange(view,kitExtra)`. Compose current lab shell controls before `kitExtra`; never feed `kitExtra` back into `shellBar.extra`. |
| Shared Dialog | `FullScreen` / established lab floating/pop-out evidence primitive | Named accessible dialog, focus trap/restoration, Escape and working title-bar Close. `FullScreen` is an in-page primitive, not browser OS Fullscreen. |
| Auto Story | `ConsoleViews story` | `{sendPrompt(text),answerHold(approve),runHops(),held,holdApproved,mode,modeKnown,overrides,site}` and prompt outcome tags. `modeKnown` remains false until `/api/info` answered successfully. The forwarding currently uses the outer `busy` prop; it does not read `story.busy`. |
| Turn customization | `AgentColumn` | `renderTurn`; import and compose `PingSpinner`, `CopyButton` and `governanceOf` yourself when replacing the default turn. Preserve waiting, exact visitor wording and holds. |

Read `shared/agent-run/README.md` for the complete low-level props. That README's retained old APIs are not license to restore a retired layout.

## 5. Correct current-generation Console skeleton

```jsx
const live = useRevealedHops({ hops: controller.hops, runKey: controller.runKey });
const agent = <AgentColumn
  agent={agentInfo}
  starter={{ title: appTitle, blurb: appInstructions }}
  turns={turns}
  live={live}
  picker={{ heading: "All prompts", label: "All prompts", fillInput: true, groups: promptGroups }}
  composer={{
    kind: "chat", multiLine: true,
    value: controller.draft, onChange: controller.setDraft,
    onSubmit: () => controller.sendPrompt({ text: controller.draft }),
    running: controller.busy, history: promptHistory,
    maxLength: 400, placeholder: appPlaceholder,
    // no step, no chips, no adjacent engine action
  }}
/>;

<ConsoleViews
  labId={APP_ID}
  prompts={promptCatalog}
  usedPrompts={promptHistory}
  busy={controller.busy}
  agent={agent}
  graph={idleReferenceGraph}
  actorAliases={actorAliases}
  intro={{ title, summary, steps: fourAppSteps, apis: actualApis,
    // NO intro.step: current supplier calls it for every revealed/collapsed row.
    // The selected adapter needs a reviewed selected/expanded-hop slot instead.
    node: explainReferenceActor }}
  run={{
    hops: controller.hops, shown: live.shown, live,
    selected: controller.selectedHopN, onSelect: controller.selectHop,
    runKey: controller.runKey, JsonView: Json,
    mode: controller.mode, decision: controller.decision,
    evidenceReady: controller.evidenceReady,
    error: controller.evidenceError, retry: controller.retryEvidence,
    emptyTokens: truthfulReturnedRecordEmptyState,
  }}
  shellBar={{ brand, mode: modeProps, onReset: controller.reset, theme, fontSize }}
  layoutProps={{ labId: APP_ID, onStartOver: controller.reset,
    denyHeld: controller.denyHold, heldAt: controller.heldAt,
    evidence: <EvidenceColumn
      hops={controller.hops} shown={live.shown} started={controller.started}
      selected={controller.selectedHopN} onSelect={controller.selectHop}
      onCloseDetail={() => controller.selectHop(null)}
      decision={controller.decision} working={controller.busy}
      runKey={controller.runKey} flowControls={live} JsonView={Json}
      onReplay={live.replay} saveTurns={controller.currentTurns}
      holds={controller.holds} />, // same fixed hold configuration passed to useRevealedHops
  }}
  details={(slot) => <>{existingDetailsChrome}{slot}</>}
  overlays={existingOverlays}
  story={storyApi}
/>;
```

Do not add `nextConsoleStep`, `composer.step`, a `views` subset, a second layout, or default `agent`/Consumer route. This skeleton supplies only current actual props; the complete handoff separately lists unsupported additions that require shared-kit work.

## 6. Correct routing

```jsx
const TABS = [
  { id: "console", label: "Agent console" },
  { id: "workflow", label: "Existing workflow" },
  { id: "diagram", label: "Diagram" },
  { id: "talk", label: "Talk track" },
];
const route = () => {
  const h = location.hash.replace(/^#/, "");
  const legacy = /^scenario-([a-z0-9-]{1,40})$/.exec(h);
  if (legacy) return { tab: "workflow", scenario: legacy[1] };
  return { tab: TABS.some((t) => t.id === h) ? h : "console", scenario: null };
};
```

Test every existing nonempty hash and back/forward path, not only the default. Rewrite take/video/test initial URLs deliberately when `/` now means Console; do not erase old destinations. If the same mounted agent also appears in extra workflow routes, keep its host mounted above them and move it via the established host-placement mechanism. Workflow-only hiding uses `display:none` **and** `aria-hidden="true"`; never hide it in Console/Details.

## 7. Story, holds and existing app slots

- Auto Story is data-driven: `site.story` plus `outcome` tags on the app's prompts. Those tags choose a prompt; only its actual run determines the displayed verdict. Captions and phrase overrides describe this domain, not A2A. Mock labels simulation. Real Play for me never approves a hold.
- Keep `modeKnown` false on `/api/info` failure; never catch to a fake successful Mock. Console/Details entry destination and current run survive Story Exit. The current `site|details` API maps a separate full-Diagram route to `site`, so the complete standard's actual Diagram entry/exit needs the separately reviewed Story destination extension; without it report `BLOCKED: kit`.
- Existing person approval components (consent, MFA, CIBA, Privilege) stay app-owned and dock via `beat`/existing `Beat`. Their original handlers remain authoritative. Start over denies an actual hold first and cannot silently approve or clear after a failed deny.
- Extra raw-result, GatewayTrace, RunObservability and existing domain panels remain in `EvidenceColumn.children`. A custom turn renderer must preserve the official waiting mark, copy action and governance output by importing those helpers itself.
- A finished historical run uses `useRevealedHops({animate:false})`; only the newly arrived run animates. Match terminal versus pausable hold configuration between hook and `EvidenceColumn`.

## 8. Required test and browser proof

Start with `web/src/testSetup.js` from the current kit: `@testing-library/jest-dom/vitest`, a complete `localStorage` substitute only when Node's implementation is incomplete, and the DOM APIs needed by React Flow. All examples below use the current Console IDs rather than retired routes:

```jsx
test("Console is default and legacy routes remain", async () => {
  location.hash = "";
  render(<App />);
  expect(await screen.findByTestId("console-view")).toBeTruthy();
  expect(screen.getByLabelText("Agent run console")).toBeTruthy();
  location.hash = "#scenario-hitl-consent";
  // Remount through the app's real hash adapter and assert its original workflow.
});

test("multiline composer shares one engine", async () => {
  render(<App />);
  const input = screen.getByTestId("composer-input");
  expect(input.tagName).toBe("TEXTAREA");
  expect(input).toHaveAttribute("rows", "3");
  fireEvent.change(input, { target: { value: "first line" } });
  fireEvent.keyDown(input, { key: "Enter", shiftKey: true });
  expect(input).toHaveValue("first line\n");
  expect(engine).not.toHaveBeenCalled();
  fireEvent.keyDown(input, { key: "Enter" });
  await waitFor(() => expect(engine).toHaveBeenCalledTimes(1));
});
```

Do not use only presence assertions: spy on the engine and assert exact calls, preservation and selection. Test all prompt information controls, preset fill/edit/busy/double activation, all five Details views, complete redacted evidence, missing versus `null`, true versus local refusals, one-state/missing transitions, deterministic repeated-route mapping, Story exit and holds, reset/generation guards, Mock and completely stubbed Real.

Run every vendored and lab test plus build, doctor, package pin, UI and secret checks. Production Chromium at `https://local.ping-devops.com:8443/<lab>/` exercises first viewport and Reset at 1600×1000 and 375×812, light/dark, representative complete/refused/error/no-token runs, dialogs/pop-outs, Story, Diagram and Talk. Retain console/page/network errors and inspect actual screenshots. Browser measurements, not static detector output, establish overflow, readable text, actor bounds and prompt/Send containment. Store logs/screenshots in scratch and link selected evidence in the PR.

## 9. Definition of done

- [ ] Followed `docs/HANDOFF-2026-12-12-complete-agent-app-ui.md`; lab spec and old/new route/panel inventory complete.
- [ ] All suppliers coherent at one recorded merged commit; pins, licences and assets retained; no supplier or submodule change.
- [ ] Console-first four-column UI and all old destinations work on one mounted controller; no observer-only action runs the engine.
- [ ] Current grouped information/Shows and truthful fourth-column support is actually present or the change is blocked—not silently omitted.
- [ ] Native three-row composer, separate **i**, exact once-only execution, current-run explanations, truthful records and complete evidence everywhere pass tests.
- [ ] Shared Story, deterministic full-Diagram evidence, executable prompts and arrow-only Simulate pass integration tests.
- [ ] Full lab suite, build, doctor and local gates have fresh recorded output; Mock and completely stubbed Real are both tested.
- [ ] Current production Chromium functional matrix, both themes and desktop/phone geometry have inspected evidence.
- [ ] No fabricated domain, token, delegation, HTTP success or live Real compatibility. No broad baseline failure hidden behind a green focused check.
- [ ] Exact committed patch/tree independently reviewed; lab status reflects actual completion; merge/deployment still needs explicit owner authorization.

## 10. Known traps

- Copying historical examples creates the wrong default route, one-line input, chips and Step beside Send. Use only this guide and the complete handoff's current-generation examples.
- Assuming `ConsoleViews` currently renders prompt `info`, `shows`, or a custom returned-record heading is wrong. Its present source renders plain prompt buttons and a `Token chain` heading; `emptyTokens` changes only one empty-state body.
- A direct picker `onPick` can create a second execution path. With `fillInput:true`, let the mounted composer submit; no extra engine callback.
- `composer.onSubmit()` is parameterless when controlled. Capture current draft in its closure. In-flight state must be synchronous before the first `await`, including a turn marked `working` in the same update; the kit's next render alone is not a re-entrancy lock.
- A run identity is not `hops.map(h=>h.n).join(',')`. Equivalent render/array identities retain selection; a new run with those same numbers invalidates it.
- Do not match repeated routes by array index, static arrow position or latest returned hop. Such evidence association is ambiguous and must remain unassociated.
- Static `check-agent-standard` presence results do not prove landing order, behavior, viewport geometry, Story continuity or exact evidence.
- A broad repo gate's baseline/supplier findings must be reported as such. A focused or documentation-only pass does not greenwash those failures or an unfinished app candidate.
