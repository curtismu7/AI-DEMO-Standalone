# A2A migration reference — implementation and verification

**Date:** 2026-12-11
**Worktree / branch:** `AI-DEMO-Standalone-wt/a2a-console-mock` / `mock/a2a-console-diagram-clean`
**Scope:** Tier 1 local migration-reference artifact; production kit not modified
**Reference:** [`console-a2a-best-options.html`](./console-a2a-best-options.html)
**Migration recipe:** [`A2A-MIGRATION-REFERENCE.md`](./A2A-MIGRATION-REFERENCE.md)
**Current gap inventory:** [What the A2A Console mock is missing](./A2A-LAB-GAP-REVIEW.md)

## Latest Ping Air presentation verification — 2026-12-11

The header now has **Agent console**, **Delegation & entitlement**, **Diagram** and **Talk track**. The new Delegation page explains the Ping Air PA 218 use case, nested delegation, protocol and refusal boundaries; the full Talk track page supplies a numbered demonstration script while the movable/pop-out script remains available. The obsolete How it works and Previous / Preparation / Next navigation strips are not present.

The multi-line composer grows with the full prompt and supports Enter to send / Shift+Enter for a line break. Send resolves the complete typed scenario, so a typed refused request cannot inherit an earlier successful preset. Unmatched text asks for a listed preset and produces no evidence or claimed run. Widescreen Prompt/Chat defaults are **320/520px**, with three persistent keyboard/pointer gutters and responsive two-/one-column layouts. Newly saved column choices survive reload; legacy 260/450 values migrate to the wider defaults once.

Fresh Chromium checks passed at **1920, 1280, 1050, 800, 390 and 320px**, and in light/dark: all five Ping Air scenarios, denial reasons and unchanged-booking results; six expanded steps with explanation, API request, illustrative response and claims; all four destinations; contained Actor request/response inspection; three keyboard width changes and reload restore; mobile divider disabling and wide-layout restoration; floating Talk track; unmatched prompts; no horizontal overflow or JavaScript page errors. The light/dark 1920, 1280 and 390px captures were inspected. **Enter** was separately verified to retain and send the entire Ping Air prompt.

Fresh `node --test agent-ui-mocks/viewport-resize.test.mjs agent-ui-mocks/layout-store.test.mjs agent-ui-mocks/layout-server.test.mjs`: **14/14 passed**, including restoring a saved 600px diagram after a short viewport grows, deliberate keyboard persistence, and continuous pointer movement until release with the final height saved. The pointer case was red-green verified: it stopped after one movement before the fix, then passed after `stop()` was made responsible for drag cleanup. This dependency-free suite passed both locally and on the MacBook Air after syncing only its seven source/test files; the standard `air-test` wrapper requires a root `package.json`, which this repository does not have. No `npm ci`, credentials or other repository files were needed. Extracted inline module `node --check` and `git diff --check` pass. Everything from **Historical implementation verification** onward is an older-revision record, not current acceptance evidence.

Four working columns remain: **Preset prompts → Chat → Agent activity → Token chain**. The diagram header contains Diagram navigation, compact guidance/evidence/map tools, and Hide/Show. It deliberately does not duplicate Agent activity as a tab. An actor's **View requests** action reveals its related returned records beneath the diagram. Header **Previous / Next** switches between Diagram and Preparation; **Previous actor / Next actor** navigates actor boxes; **Previous step / Next step** navigates returned-hop evidence. **Understand the APIs** remains the collapsed top-level disclosure with eight examples. The compact Diagram, full Diagram and Talk track remain available without introducing a standalone Sequence display. All examples are invented local Mock content, with no issuer calls, credentials, production adoption, dependencies or deployment.

## Show Details verification — 2026-12-11

`Lab tools → Show details` opens a read-only Agent + Evidence view at `#details`; `Console view`, both Lab tools entries, and browser Back/Forward restore the correct page without discarding the current run. Evidence includes Sequence, Movie reel, Topology, Tokens and Flow. Replay exposes returned records only. Pending runs retain their pending state and update through the existing mock timer.

The expanded `python3 agent-ui-mocks/show-details.playwright.py` passed **443/443 checks** on the current working candidate, without retries or skipped card loops; the prior completed runs passed 434/434 and, before four keyboard-tab containment assertions were added, 430/430. Coverage exercises permit and all three refusals, pending completion while Diagram/Talk stays selected and return without duplication, Orchestrator-filtered hops 1–2 and all six request cards, three populated evidence panes for each record, scope/chain unusable-token response and claims evidence, registry's retained exchanged token, full-width record presentation, short-to-tall preference restoration, and Talk drag, supported Alt+Arrow keyboard resize/pop-out behavior, alongside the viewport/theme/keyboard checks. The 443 is the suite's terminal count of executed assertions, not a static tally of what every viewport exercises: both explicit themes and pending runs are covered at desktop width, while phones cover light Details, denial views and keyboard-tab containment. The four-column Console is retained by the unchanged source/adapters and its separate width unit tests, not re-rendered as four columns at phone width. It exposed and now tests fixes for positional token lookup, the Requests region being hidden inside its closed actor opener, and the old three-column wrapper shrinking the one-record view. Final-diff review and fresh CI on the committed candidate are still required before merge.

The browser captures in the script's output directory were visually inspected. They exposed and led to fixes for generic descendant-grid sizing of returned evidence, the mount inheriting the white header surface in dark mode, and keyboard-selected phone tabs remaining partly clipped; rendering now scrolls the active Details tab fully into its contained tab-row viewport. The test server was already running on port 8766 with the loopback layout service on 8767; the suite does not start or stop them. Set `A2A_DETAILS_URL` or `A2A_DETAILS_OUTPUT` to override its local defaults.

A separate two-context Chromium workflow passed against an isolated Node layout service and scratch data file: shared revisions, stale-write conflict and warning, cancellation preserving the newer remote layout, explicit confirmed overwrite, Reset preserving the local saved baseline, original restore, and reload persistence. Test-only request interception preserved the approved browser origin while forwarding to the isolated service; the application's origin allow-list and the live preview's layout data were not changed.

```sh
python3 agent-ui-mocks/show-details.playwright.py
```

## Historical implementation verification — older revisions

The remaining scripts, counts and screenshots in this section are retained as implementation history. They are not a current acceptance matrix; several scratch scripts are no longer present, and the Requests scripts below target the removed `#requests-toggle` control. Use the maintained `show-details.playwright.py` for the current Requests gate.

### Earlier local preview

```sh
cd /Users/cmuir/Development/AI-DEMO-Standalone-wt/a2a-console-mock
python3 -m http.server 8766 --directory agent-ui-mocks
DATA_FILE="$HOME/.local/share/a2a-console-layout-mock/layouts.json" node agent-ui-mocks/layout-server.mjs
```

Open <http://127.0.0.1:8766/console-a2a-best-options.html>. Static files use port 8766; the loopback-only layout API uses 8767. An initial `404 layout_not_found` means use the original arrangement. Serve over HTTP: the reference uses local ES modules, not `file://` loading.

## Reference architecture

`a2a-content.mjs` contains replaceable business vocabulary and categorized scenarios. `viewport-resize.mjs` contains the host-independent diagram-sizing reference with validated storage, keyboard/pointer controls and cleanup. Their production destinations are the lab's content adapter and the incumbent `useDiagramHeight`, respectively. These plain-DOM adapters do not establish another production component library.

The inspected inventory maps the rest of the experience to `ConsoleViews`, `AgentSlot`, `TopologyView`, `DiagramKit`, `StepDetailPanel`, `TokensView`, `FloatingDialog`, `TalkTrackDialog`, and `StepperBar`. The small proposed kit extensions are a neutral Preparation view and observed actor-position callback. No measured migration-time savings are claimed before a timed Tier 2 pilot.

## Current feature coverage

- Nine shared actor positions across compact/full Diagram; six individually inspectable returned hops; real DENY-specific evidence for missing nested chain, ungranted scope, and unregistered specialist.
- Three complete illustrative JWTs with Encoded/Decoded tabs, nested `act`, dates, plain-language claims, and explicitly unverified example signatures.
- Four business contexts with matching greeting, audience, scope, specialist claims, and vocabulary; System/Light/Dark themes and Small/Medium/Large text choices persist.
- Six-beat Talk page and independent movable/resizable presenter with keyboard controls, persistence, real pop-out, return, and Escape close.
- Separately revisioned local arrangement storage. No token, chat, business, credential or viewer identity is stored by the layout service.
- **Show Details** in Lab tools provides read-only current-run evidence through Sequence, Movie reel, Topology, Tokens and Flow, without rerunning the request or discarding the Console.
- **Requests** reveals six returned request/response cards beneath the Diagram. Click or keyboard-activate an actor to filter related records; **All requests** restores all six. Each card opens its request, response, and claims, explains illustrative token changes, and selects the matching route/Agent activity row. The inspector does not replace the four columns or trigger an issuer call.

## Destination pages and compact Diagram

Delegation & entitlement is a dedicated destination at `#delegation-entitlement`, not a modal. Desktop and mobile menu navigation, page reload, browser Back/Forward, active-page indication, and the return to Agent console are verified. The informational Details, Help and Presenter dialogs and the separate floating Talk track retain their existing behavior.

The compact Diagram retains its original **1400 × 385 reference size** rather than scaling up with a widescreen Console. Its default viewport is **150px high**, with its established scrolling, Fit actors, Full screen, arrangement and resizing controls. The 17 diagram-resize checks pass. This sizing does not change the wide evidence-column allocation below.

Selecting an actor in the compact Diagram opens a non-modal **280 × 151px** popup with the actor's name, role and related hop links. It no longer automatically opens the large request inspector. Choosing **View requests** or a hop number deliberately reveals the matching evidence; Reset, outside-click dismissal, navigation and Escape clear the popup, and keyboard activation is supported. Arrangement dragging and the full Diagram's actor details retain their existing behavior. The focused browser matrix passed **68 checks** across widescreen/phone and light/dark, including popup containment, unchanged column positions, mouse/keyboard activation, explicit evidence links, dismissal, Reset, no overflow, and no JavaScript errors; desktop and phone captures were inspected.

## Wide-screen Console allocation

The current Console has no 1800px outer-width cap. At **2560px**, the measured Preset prompts / Chat / Agent activity / Token chain columns are **260 / 450 / 1052 / 702px**. The right edge of Token chain is at 2527px, leaving the normal 32px outer padding and grid border instead of the former wide empty margin. The two evidence panels retain their independent scrolling regions.

The narrow-intermediate browser check passed at **2560px in light and dark**, **1920, 1600, 1280, 1200 and 1050px**, and **375px in light and dark**. It confirms fixed 260/450px Prompt/Chat tracks above the narrow-desktop transition, no page-level horizontal overflow, four columns at large sizes, and the normal two-column/one-column responses. At 375px all four stacked columns measure 345px. The check also opens a request card and confirms route/Agent activity linking. Its desktop and phone light/dark captures were visually inspected; Requests and token content remain contained. Header and diagram-control wrapping at intermediate widths prevent the full page from scrolling sideways, while the mobile-header tools remain in their existing menu.

## Diagram resizing: reproduced and fixed

Before the fix, a 60px pointer drag left the map at its original 180px because the grip only toggled `data-enlarged`.

The grip is now a named horizontal separator with a 32px hit target. Drag changes height within 120–720px (bounded further on a short window). Up/Down changes 20px; Shift+arrow 60px; Home/double-click restores 150px. Pointer capture, cancellation, blur cleanup and guarded local persistence are implemented. Entering a resize exits Fit without changing actor coordinates, observed hops or named shared layout.

Fresh script:

```sh
python3 /private/var/folders/mr/z8wwjmr13c30csw2p9btb1q00000gp/T/opencode/a2a-diagram-resize.py
```

**17 checks passed:** original failure reproduced, pointer delta, ARIA separator, both keyboard increments, Home, bounds, reload persistence, unchanged actor coordinates, unchanged six evidence records, Fit interaction, view reset, phone persistence, phone keyboard resizing and touch target. `phone-dark-resized-diagram.png` in the acceptance output directory was visually inspected: expanded viewport, unchanged readable actor labels and intact evidence.

## Fresh full browser matrix

```sh
python3 /private/var/folders/mr/z8wwjmr13c30csw2p9btb1q00000gp/T/opencode/a2a-console-acceptance.py
```

**50 checks passed in each of desktop-light, phone-light, desktop-dark, phone-dark; all four combinations passed.** Checks include four columns, initial empty evidence, nine actors, three Ping waits, six returned hops, three complete example tokens, mouse and keyboard activity expansion, repeated/cancelled runs, specific DENY evidence, full Diagram and simulation, Talk track, themes/text/business persistence, no document overflow, no JavaScript page errors, and no `idp.example.com/as` request.

A supplementary UI-and-business script passed **91 checks**: all four business vocabularies and decoded/displayed claim equality, all three scenario-specific summaries/chats/red run statuses, all nine full-map actors on desktop and phone via Actor controls, keyboard actor selection/navigation, shared-layout save followed by explicit restoration, floating-panel pointer drag/resize/pop-out/return, and zero captured page errors or issuer traffic.

```sh
python3 /private/var/folders/mr/z8wwjmr13c30csw2p9btb1q00000gp/T/opencode/a2a-console-extra.py
```

## Returned request inspector

The former scratch scripts `a2a-requests.py` and `a2a-requests-edge.py` targeted the removed `#requests-toggle` control and cannot be used against this revision. The maintained suite's `check_request_cards`, filtered short-cut and **All requests** checks replace those scripts.

**Historical result: 32 checks passed in each desktop/phone light/dark case; 21 extended edge checks also passed.** The focused matrix checks six default cards; actor filtering and restoration; pointer/Enter/Space activation; request, returned response and complete illustrative decoded JWT claims; token-change evidence; route ↔ activity linking; pending, empty, scope and registry refusal states; diagram height preservation; native disclosure controls; and desktop/phone light/dark overflow, JavaScript and issuer traffic. The extended checks cover permitted tool requests, business vocabulary, Preparation cancellation, Arrange-mode dragging, retained keyboard focus, native Space activation and Reset returning to the closed inspector state. Screenshots are in `/private/var/folders/mr/z8wwjmr13c30csw2p9btb1q00000gp/T/opencode/a2a-requests/`. The Arrange-mode check confirms pointer movement produces no actor inspection or changed evidence.

## Desktop columns and collapsed sections

At desktop and four-column tablet widths, the columns use the remaining viewport height with a **24px bottom reserve**. They retain a **430px minimum** when collapsed and use a **240px minimum** when the open Diagram leaves less vertical room; this permits the grid to fit shorter desktop windows. Hiding the compact Diagram immediately extends all four columns to the bottom of the screen; restoring it reduces their height again. Closing the API guide or How it works disclosure also returns its space to the columns. A resize observer follows section expansion, font-size changes, header wrapping and viewport resizing. Intermediate two-column and stacked phone panels retain their existing content-sized heights; no column width changes. **146 focused checks passed** across 2560, 1920, 1280 and 390px in light/dark, with Medium/Large desktop text: remaining-height bottom alignment, unchanged widths, aligned borders, Chat composer padding, disclosure expansion/closure, Diagram restoration, viewport resizing, phone containment and no JavaScript errors.

## Diagram navigation, colapse and API disclosure

```sh
python3 /private/var/folders/mr/z8wwjmr13c30csw2p9btb1q00000gp/T/opencode/a2a-diagram-navigation.py
```

**17 checks passed on desktop and 17 on phone:** no old Topology/Agent activity/Preparation tabs; Diagram-only initial section; Previous/Next Diagram ↔ Preparation; nested evidence-step controls; Hide/Show retains the run, coordinates and resize; the APIs disclosure stays collapsed and opens to eight API examples; explicit actor-only navigation does not trigger a run; no page errors. The generated `desktop-diagram-navigation.png` and `phone-diagram-navigation.png` were visually inspected.

## Module and layout verification

```sh
node --check agent-ui-mocks/viewport-resize.mjs
node --test agent-ui-mocks/viewport-resize.test.mjs agent-ui-mocks/layout-store.test.mjs agent-ui-mocks/layout-server.test.mjs
```

The HTML module was extracted to a scratch file and passed `node --check`. The fresh combined module run passed **10/10 tests**: layout store/API **9/9**, including revision conflicts, exact actor inventory, bounds, malformed input, concurrency, restart, atomic persistence, origin/body/method rejection; numeric viewport validation **1/1**. These tests require no credentials or new dependencies.

## Captures and limits

Fresh screenshots are in `/private/var/folders/mr/z8wwjmr13c30csw2p9btb1q00000gp/T/opencode/a2a-console-acceptance/`. Inspected captures include full-map desktop/phone light/dark, DENY evidence, phone large settings, floating Talk track, rightmost full-map scrolling, and resized phone Diagram. The readable map is intentionally scrollable on phone; its arrow controls focus each actor and bring the full box into view.

The compact SVG uses fixed authored label offsets, not obstacle-avoidance. Shared-layout file serialization is limited to one local Node process. The layout endpoint is not an authorization service. Mock token decoding is not signature verification. This is not a comprehensive accessibility/cross-browser certification, nor a measured migration pilot.

## Change boundary

No canonical shared component, UI-standard status inventory, production application, live tenant, credentials, service deployment or Real authorization flow was changed. Owner authorization permits the focused branch push, PR/merge and local preview deployment. Follow-on production extraction is explicitly Tier 2: approved pilot spec, regression tests, local gate, independent diff review, measured result, and further owner approval before merge or deployment.


## Open the mock

```sh
cd /Users/cmuir/Development/AI-DEMO-Standalone-wt/a2a-console-mock
python3 -m http.server 8766 --directory agent-ui-mocks
DATA_FILE="$HOME/.local/share/a2a-console-layout-mock/layouts.json" node agent-ui-mocks/layout-server.mjs
```

Open <http://127.0.0.1:8766/console-a2a-best-options.html>. The two processes serve different roles: static HTML on port 8766 and the loopback-only layout API on port 8767. The initial `GET` may return `404 layout_not_found`; that is the normal original-layout state, not a failed Run.

The HTML itself needs no package dependencies. The API uses installed Node built-ins. Both are illustrative local processes, not deployed services. There is no Real issuer connection.

## Implemented and retained

- Compact navy **Delegated agent calls** header. **How it works** and **Understand the APIs** are initially collapsed; the API guide retains eight examples.
- Nine tinted A2A actors, individually selectable numbered routes, permitted and refused runs, nested actor/token evidence, Preparation, and the original scenario and dialog controls.
- Lower Console order: **Preset prompts → Chat → Agent activity → Token chain**—exactly four desktop columns, stacked in that order on phone. There is no separate left-to-right Sequence display below the diagram or fifth Console column.
- **Show steps and API calls** reveals six numbered two-line request/result cards inside Agent activity, plus the selected hop's technical detail. The numbered execution steps remain independently scrollable in that same column—not six open API payloads and not a horizontal strip.
- Start, permitted Run and refused Run share actor coordinates. Reset clears execution evidence without changing the saved actor layout.
- **Arrange layout** enables pointer dragging and focused arrow-key movement (12 canvas units; Shift+arrow 48). Done preserves a local draft while locking movement; Cancel discards it.
- **Reset positions** restores the saved default. Confirmed, revision-checked **Restore original layout** is separate.
- Saving requires typing `SAVE FOR EVERYONE`. A stale save names the newer revision, preserves the draft, and requires a second explicit decision before overwriting it.
- A compact **150px** diagram viewport, **← Actor / Actor →** buttons that focus and scroll to each actor in both dimensions, ordinary gesture scrolling, fitting, expansion, explicit theme switching, mobile Reset and browser fullscreen.
- No tokens, claims, chat, scenario text, credentials, or viewer identities are sent to the layout API. It stores only the diagram/shape IDs, revision, actor coordinates and update time.

## Service verification

Executed:

```sh
node --test agent-ui-mocks/layout-store.test.mjs agent-ui-mocks/layout-server.test.mjs
```

**Result: 9 tests, 9 passed, 0 failed.** The API test starts an isolated loopback service using a temporary file, so it does not write the preview's saved layout.

Coverage includes revision creation/no-op saves, concurrent stale writes, malformed JSON, missing/unknown actors, unsafe coordinates and IDs, non-JSON bodies, oversized requests, disallowed origins and methods, stale and repeated restores, and service-restart persistence. The store uses a single commit chain and atomic file replacement within this one-process prototype.

The two-context Chromium acceptance script is:

```sh
python3 /private/var/folders/mr/z8wwjmr13c30csw2p9btb1q00000gp/T/opencode/check-a2a-layout-browser.py
```

**Fresh full-workflow result against the current inspector revision: PASS.** Two independent browser contexts loaded the same revision and coordinates. Another viewer saved revision 2; the original viewer got a real `409` and visible warning naming it. Cancel preserved both the draft and remote revision. Reset restored that viewer's saved revision-1 coordinates rather than silently loading revision 2 or the original. The explicit stale-overwrite retry created revision 3 and was shared on reload. Confirmed original restoration returned revision 0, and a newly created arrangement correctly restarted at revision 1.

Expected initial/restored `404` responses and deliberate stale `409` responses appear in the web console. Reloads also logged aborted read requests in that headless trace; final read-back assertions and original coordinates passed. This test was rerun against the current four-column revision; it is not reliant on the earlier run. The new four-viewport run captured no JavaScript page errors.

## Browser verification

Executed with native Python Playwright and Chromium, against the static preview and the isolated verification layout file:

```sh
python3 /Users/cmuir/.claude/skills/webapp-testing/scripts/with_server.py \
  --server "python3 -m http.server 8766 --directory agent-ui-mocks" --port 8766 -- \
  python3 /private/var/folders/mr/z8wwjmr13c30csw2p9btb1q00000gp/T/opencode/check-a2a-four-columns.py
```

**Fresh result: desktop light, desktop dark, phone light and phone dark all passed.** There were no captured JavaScript page errors. On each phone run the Actor → button reached all nine actors, each became keyboard-focused, and its entire box was inside the scroll viewport. Fit actors and compact/expanded resizing were also exercised through their controls.

| Check | Desktop 1600×1000 | Phone 375×812 |
|---|---:|---:|
| Light and dark selected through actual UI controls | PASS | PASS |
| Exactly four columns in the requested order; no sequence element or horizontal strip | PASS | PASS (stacked) |
| Six request cards and only selected-hop technical detail inside Agent activity | PASS | PASS |
| Compact map viewport: 150px desktop / 148px phone including border | PASS | PASS |
| Previous/Next actor buttons reach and focus all nine actors | Not needed at full width | PASS, fully visible |
| Fit and compact/expand map controls | PASS | PASS |
| Theme selected through the desktop/mobile UI controls | PASS | PASS |
| Document width does not exceed viewport | PASS (1600px) | PASS (375px) |

The request cards use a compact two-column grid within Agent activity, and the technical-detail block appears below them. The execution list owns its scrolling region. No independent Sequence element remains (`#sequence` count: zero).

### Captures inspected

Fresh captures are in `/private/var/folders/mr/z8wwjmr13c30csw2p9btb1q00000gp/T/opencode/four-columns-scroll/`: `desktop-light.png`, `desktop-dark.png`, `phone-light.png`, and `phone-dark.png`. Desktop and phone light and dark captures were inspected. Earlier permitted/refusal and stale-warning captures remain in the sibling `faithful-console/` directory.

The compact phone map deliberately uses a readable 1200px-wide SVG in a roughly 150px-high scroll viewport. It shows a partial map initially; **← Actor / Actor →** scroll the focused box fully into view vertically and horizontally. **Fit actors** expands and scales the entire SVG to the frame width; the resize grip restores the compact window. This is a responsive viewing choice, not a separate mobile topology.

The Impeccable detector was run once and returned **DEGRADED**: parser modules were unavailable, so custom properties and computed contrast were not evaluated. Its two side-border warnings concern deliberate, existing A2A styling and were not used to justify unrelated redesign. The fallback report is not a clean accessibility/design certification; browser inspection remains the visual evidence.

## Known limits

- This manual SVG has fixed label offsets for the reference arrangement. Dragging follows actor coordinates, but is not an automatic route/label obstacle-avoidance system; arbitrary saved arrangements need presenter review.
- Phone Fit necessarily reduces the readable map's scale. The ordinary phone view remains scrollable.
- Saved layouts use the fixed `shared-nine-actors` inventory. A future inventory uses a new shape and explicit original/fallback positioning; no silent merging is claimed.
- Local file persistence is serialized only inside one Node process. This is not multi-process concurrency, internet sharing, authenticated collaboration or a production database.
- The Mock/Real controls explain the boundary; no real token exchange, tenant call or signed JWT validation is performed.
- No comprehensive accessibility audit, cross-browser matrix or production standard adoption is claimed.

## Historical verification boundary and scope

The commands and counts above are evidence for their stated older revisions, not current acceptance. Current acceptance results are recorded only in the two sections at the top of this file and in `docs/specs/2026-12-11-show-details.md`.

Owner authorization covers this focused branch, PR/merge and local preview deployment. No canonical UI standard, production application, shared kit, deployed lab/tenant/cluster service, submodule pin, UI-status inventory, credentials or Real authorization flow was changed. The interaction/service proposal is [`docs/specs/2026-12-11-diagram-layout-defaults.md`](../docs/specs/2026-12-11-diagram-layout-defaults.md), not an adopted standard.
