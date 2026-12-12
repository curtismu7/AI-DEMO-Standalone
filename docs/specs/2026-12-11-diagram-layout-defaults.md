# Shared diagram layout defaults — proposed standard

**Status:** agreed mock design; production proposal not yet adopted
**Owner:** decides adoption of this proposal in the shared diagram kit
**Scope:** A2A Console mock plus a local, revisioned layout service
**Current work:** `agent-ui-mocks/console-a2a-best-options.html`, `layout-server.mjs`, and `layout-store.mjs`

## Goal

Let a presenter arrange actor boxes instead of accepting a congested diagram. **Arrange layout** deliberately unlocks movement; **Done arranging** locks ordinary viewing again. **Save layout as default** replaces the shared arrangement for the current diagram and its *actor inventory*. Other local viewers load it. **Start, permitted Run, and refused Run share the same positions**: execution changes only the observed route overlays, result statuses, and evidence. This applies to any diagram whose host supplies a stable diagram ID, actor IDs, an actor-inventory shape ID, and bounded canvas; A2A is the first interactive illustration. A topology-capable diagram may use this contract independently of where its ordered execution and evidence appear. In this mock they are consolidated into Agent activity in a four-column Console.

## Owner decisions (2026-12-11)

- Dedicated **Arrange layout** mode, not always-draggable actors.
- A separate, explicitly named **Save layout as default** action, next to Reset, with confirmation of its shared impact.
- A **working local shared service**, rather than claims of global persistence backed only by browser-local storage.
- In this mock **every viewer** may update the header diagram's shared default. This deliberately matches a local demonstration; a non-local product deployment would need an explicit authorization policy.
- The saved arrangement belongs to a versioned **actor-inventory shape**, not the transient permitted/refused state. Start and Run share the same saved boxes. A changed inventory uses a new shape with original fallback positions and an arrangement review; known nodes are never merged silently into an incompatible saved map. Saving requires the exact full inventory and rejects unknown actors.
- A visible **stale-revision warning** precedes overwriting a newer shared layout; silent last-writer-wins is not acceptable.
- One canonical map uses a 180px compact readable-scale viewport, **← Actor / Actor →** buttons, fitted bounds, gesture scrolling, expansion and full-screen—not separately maintained desktop and phone diagrams.
- The lower Console has four columns: **Preset prompts, Chat, Agent activity, Token chain**. Numbered execution and request/API evidence share Agent activity; the old separate Sequence column and any horizontal strip are removed.
- Finish the HTML/CSS/JavaScript mock and this proposal now; **do not adopt the standard, change shared kit, migrate labs, or deploy anything**.

## Interaction contract

```text
original reference → current shared default → local draft only while arranging
                 Reset positions     Restore original (confirmed, revision-checked)
             restore shared default                   ↓
                 ↑                         Save as default (confirmed, revision-checked)
                 └─────────────── every viewer using this local service ──────┘
```

- An ordinary actor drag is ignored. Entering Arrange reveals explicit instructions and allows pointer and keyboard movement.
- **Move selected actor with arrow keys** moves by 12 canvas units; Shift+arrow moves by 48. Position is clamped to the canonical canvas.
- **Cancel** discards only the draft and preserves the loaded shared default. **Done arranging** retains the unsaved positions locally and locks the boxes.
- Reset restores the saved default, including after reload. Restoring original requires naming the global action and a confirmation.
- Saving requires a meaningful change; a Save of unchanged positions does not create a new revision.
- The header reports **Original layout**, **Shared layout · revision N**, **Draft not saved**, or a named service error. It never implies a local mock is a deployed global service.

## API proposal

All request bodies are JSON, not form data or HTML. Layout values never contain tokens, claims, chat messages, credentials, scenario text, or viewer identities.

```text
GET    /api/diagrams/:diagramId/layouts/:shapeId
       → {diagram, shape, revision, nodes:{actorId:{x,y}}, updatedAt}
       Missing pair → 404 {error:"layout_not_found"}

PUT    /api/diagrams/:diagramId/layouts/:shapeId
       {"revision":N,"nodes":…} → same successful GET shape
       revision 0 creates from original; otherwise must match current revision

DELETE /api/diagrams/:diagramId/layouts/:shapeId
       {"revision":N} → {ok:true, diagram, shape, revision:0}
       Restores original; the JSON body uses the same stale protection

GET    /api/health → {service:"diagram-layout-mock", version:1, role:"local_layout_editor_and_reader"}
```

`revision` is the stored revision that the local draft was based on, including zero when no shared override existed. Returning‑200 requires valid IDs, complete finite numeric positions inside bounded limits, exact allowed JSON members, request size ≤16KiB, and an allowed local-browser origin (the static mock origin is loopback port 8766; the local hostname may also use its HTTPS origin). No Origin header is accepted for same-origin/local command-line use; this is not an internet authorization model. A mismatch is 409 with `{error:"stale_layout", revision, nodes}` when a saved layout exists. The viewer preserves its draft and can reopen Arrange, refresh the new shared version as a separate comparison, or explicitly overwrite that newer revision. In this small prototype, a second explicit confirmation retries against the reported revision; it does not silently set the retry base.

## Acceptance criteria

1. When the page opens, each of nine actor cards exists at a finite in-canvas position; the permitted run has six ordered hops and six reported chips; Agent activity and API evidence match the selected hop.
2. Dragging a box before Arrange does not move it. Dragging in Arrange updates only that actor’s position and produces a visible draft state. Arrow keys after focusing a selected card perform bounded movement; Shift+arrow has the documented larger step.
3. Pointer and keyboard movement recompute route endpoints and route labels without discarding any numbered route, Agent activity ordering, Token chain, Preparation, or selected API.
4. Cancel discards draft positions. Done locks them but does not send a request. Reset restores the saved default. Restore original and Save have explicit confirmations, not pointer-release network requests.
5. Save confirms both diagram + shape IDs and the effect on everyone using the local service. Success from the current saved revision increments exactly one revision and survives browser reload. Restoring original removes the saved record; the next new arrangement starts again at revision 1. A second context reading the same service reads the same coordinates and revision.
6. After another context saves, a stale draft’s first Save returns 409 and opens a dialog naming the newer revision. A second explicit overwrite based on that newer revision succeeds; cancel does not overwrite anything.
7. `DELETE` with the current revision removes only that actor-inventory shape’s override. Reset following restore shows the original. Original positions and run records cannot be overwritten by malformed coordinates, unknown nodes, or prototype pollution keys.
8. Unavailable service states are visible and ordinary A2A reading/evidence still works with built-in original positions. Failed POST/PUT/DELETE requests roll back no evidence and do not report a shared save as succeeded.
9. The **Show steps and API calls** checkbox retains A2A’s visual control style. There are exactly four Console columns. The Agent activity request/response cards use the agreed two-line format (method/path and result) in a compact two-column grid; the six execution steps remain in order. One technical-detail panel appears for the selected hop only. There is no horizontal strip and no separate Sequence column.
10. Browser acceptance exercises 1600×1000 and 375×812 using the UI theme switch in both themes. No document-level horizontal overflow. At phone width the four Console columns stack in their existing source order. Previous/Next actor buttons move focus and bring all nine actor boxes fully inside the compact map's vertical and horizontal viewing window; Fit actors and expansion show the full map when a presenter wants an overview. Nine-node bounds can be fitted with a sensible minimum readable scale and disclosure.
11. Tests include malformed/body-too-large IDs, coordinates, unknown IDs, stale saves, stale restores, cross-origin writes, forbidden methods, server restart persistence, and repeated/stress requests within the file-storage and prototype constraints.

## Unhappy paths

- **Service down at load:** clearly labeled original/fallback; retry uses read-only GET. Save and restore remain disabled until reachable.
- **Service dies while saving:** error; never show Saved. Local positions remain so the presenter can retry rather than starting over.
- **Missing shape:** GET 404 is normal and initializes original geometry; Save at revision 0 creates exactly that override. Unknown names or arbitrary paths get 400, never created as filesystem paths.
- **Stale save/restore:** 409 supplies the server's current revision and positions, but no automatic overwrite. An explicit second decision is required.
- **Missing actor or future actor:** the host defines a new inventory shape and loads its default rather than silently dropping or merging actors. A new actor falls back to its documented original position for that new shape. Saving requires the complete current actor inventory in the returned nodes member so partial/missing inventory is a host error, not a hidden deletion.
- **Host resets or changes run state:** the saved actor layout stays fixed. Only the observed execution overlay and result states change. This A2A mock has one fixed nine-actor inventory. A future inventory change takes place in a new draft/host revision before loading the new shape and is not an untested behavior claimed for this prototype.
- **Long, odd, hostile input:** bounded IDs, numbers and sizes; no arbitrary keys; request origin checked; no HTML generation on the server; malformed payload gives structured JSON, not a crash.

## Out of scope

- Production standard changes, shared-kit code, application migrations, hosted/global deployments, new standalone lab, tenant calls, logins, credentials, and Real-mode execution.
- Claiming local persistence is deployment authorization. Every viewer here is **local** and on this service; collaborative internet identity/security is not claimed.
- Auto-layout engines, separate mobile maps, arbitrary new actor names, unknown-node persistence, or offscreen actors.
- Export/import, routing-obstacle avoidance, saved edge waypoints, cross-shape inheritance, undo stacks, and multi-editor live cursors. These may emerge from pilot review but are not hidden in this first feature.
- Conformance/shipping as a new lab. This is a mock under `agent-ui-mocks/`, not a new public repo or registered service.

## Protected / must not break

References remain unnumbered and explicitly not observed execution. All six hops retain individual routes, numbers, ordered Agent activity steps and result statuses in actual execution order. No actor or run fact is discarded to make the canvas sparse. Preparing, editing, Reset, Run, themes, responsive behavior, A2A explanatory teaching cards, eight API examples, the **Preset prompts / Chat / Agent activity / Token chain** four-column lower Console, and **Show steps and API calls** remain. Ordered steps, request cards and selected API evidence are consolidated in Agent activity, not a fifth column or horizontal strip.

## Verification plan

Run `node --test agent-ui-mocks/layout-store.test.mjs agent-ui-mocks/layout-server.test.mjs` using the installed Node; those tests need no credentials or external packages. The API test starts an isolated loopback service and temporary file, including a service restart. Run the local service loopback-only and use fresh Chromium contexts for save/share/revision/keyboard/pointer/restore/Reset. Inspect new desktop/phone and light/dark screenshots. Keep all artifacts uncommitted/unpushed for owner evaluation. Implementation of the production standard requires a later Tier 2 owner-approved change, reviewed shared-kit PR, tests and lab-scoped browser evidence; no deployment is authorized by this proposal.
