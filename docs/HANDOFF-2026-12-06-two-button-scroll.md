# Handoff: two-button page scroll over diagram canvases (2026-12-06)

Written for: the owner (decisions below) and the next agent picking up the fleet sweep. The standard:
`shared/STANDALONE-UI-PATTERNS.md` **§8h** (merged). The per-lab steps: `docs/TWO-BUTTON-SCROLL-RECIPE.md`
(merged). Reference implementation: `standalone/diagram-studio-LAB` PR #49 (merged, live).

**Owner:** curtismu7. Built by Polaris (this session) on 2026-12-06, same day: feature → PR → merge →
deploy → standard → recipe. Everything below is merged unless a section says otherwise.

## 0. What the feature is

Hold **both mouse buttons** over a diagram canvas and the page scrolls natively again; the cursor shows
`grabbing` while held; release either button and the canvas takes the wheel back (wheel zoom on a flow
canvas, wheel pan on a sequence canvas). Why it exists: React Flow (d3-zoom) calls `preventDefault` on
every wheel over the canvas, so a diagram taller or wider than its canvas traps page scrolling. The
library's supported escape hatch is its `nowheel` class — a wheel whose target sits inside a `.nowheel`
ancestor is skipped by React Flow's handlers **before** `preventDefault`. The gesture toggles that class
while both buttons are down.

Semantics that must not drift (all in the one hook, `useTwoButtonScroll`):

- `mousedown` with `e.buttons === 3` (left | right) turns the gesture **on, whichever button came
  first**; the first `mouseup` where `(e.buttons & 3) !== 3` turns it **off**.
- A window `blur` ends the gesture, so the class cannot stick after alt-tab with buttons down.
- While held: `nowheel` on the React Flow wrapper; a window capture `wheel` listener calling
  `stopPropagation()` so React Flow never double-handles the event; a window capture `contextmenu`
  listener calling `preventDefault()` — the right-hand press must not open the browser's context menu
  mid-gesture. **jsdom does not catch the context-menu bug; only the real-browser check does.**
- The hook mounts **once, at the canvas root, before any layout branch** (a hook count must not depend
  on the layout) and passes the flag down as a prop to both the wrapper (`nowheel`) and the root div
  (`canvas--grabbing`).

## 1. State of the world (all done)

| Piece | Where | State |
|---|---|---|
| Feature (hook + wiring + CSS + e2e checks) | diagram-studio-LAB PR [#49](https://github.com/curtismu7/diagram-studio-LAB/pull/49), merge `29a608a` | **MERGED 12:50**, CI 4/4 green |
| Fleet standard §8h + recipe | AI-DEMO-Standalone PR [#1010](https://github.com/curtismu7/AI-DEMO-Standalone/pull/1010), merge `ef0bc5c7` | **MERGED 13:37** (see §4 for the CI caveat) |
| Live instance rebuilt | `local.ping-devops.com:8443/diagram-studio/` (docker compose, from merged main) | **Live and verified**: 5/5 gesture checks PASS in Chromium through the lab-proxy |
| mcp-gateway-lab CI on main | ui-patterns job failing since 13:09 | **NOT MINE — pre-existing**, see §3.1 |

Verification detail (diagram-studio-LAB): 5 new jsdom tests (`web/src/useTwoButtonScroll.test.jsx`),
209 web tests green, `npm test` (core+server+web+scripts) exit 0, build clean, full `npm run e2e` all
checks passed (133 PASS incl. 7 new gesture checks). Tests ran **locally** — the Air was unreachable
all run (`air-test` SSH timeout, exit 3). Try `air-test` first next session; fall back and say so.

## 2. The sweep (what is NOT done)

The standard now applies to every lab that draws diagrams from diagram-studio data (rule 17) and to
`shared/diagram-kit` itself. Nothing beyond diagram-studio-LAB is converted yet. Order that costs least:

1. **Land the hook in `shared/diagram-kit` first** (recipe step 2): a `useTwoButtonScroll` export + a
   `dk-grabbing` cursor rule in `diagram-kit.css`, kit tests extended, re-pin `diagram-kit.sha256`.
   This is ONE PR to AI-DEMO-Standalone and makes ~70 vendoring labs one `re-vendor` away.
2. **Re-vendor the labs that carry full-page diagrams first** (the studio's own instance, the labs whose
   diagram pages scroll under a tall/wide diagram). Single-viewport embeds gain nothing but lose nothing —
   the gesture is a no-op there; no special case exists or is wanted.
3. **Labs not on the kit** (diagram-studio-LAB's own two canvases are the pattern): vendor the hook +
   test from the reference, wire per PR #49's diff, cursor rule in the lab's OWN app css (never the
   vendored `standalone-ui.css` — the sha pin test fails).
4. **Prove every conversion in a real browser** — the recipe's four gesture checks (wheel pans diagram
   while `scrollY` holds; both buttons set the cursor; wheel while held scrolls the page by the delta
   while the transform freezes; release restores). A 200 or a unit test is not proof.

Process per lab, unchanged from every other sweep: own worktree off the lab's `origin/main`, PR as
`curtismu7`, CI green before merge, update `UI-STANDARD-STATUS.md` rows in the same step if the lab's
page status changes, no AI attribution anywhere.

## 3. Flags for the owner

1. **mcp-gateway-lab ui-patterns red on main (pre-existing, not this sweep).** The chat batch's
   mcp-gateway-lab #39 (merged 12:58 today) added `ChatPanel` to `App.jsx` and two new pages
   (`DiagramTab.jsx`, `TalkTrack.jsx`) that were in `ui-pattern-converted.txt` as enforced-clean; the
   ChatPanel renders 4 buttons with no `primary`, so `P9` fails `mcp-gateway-lab-LAB/diagram` and
   `/talk`. Proven: the checker PASSes those pages at the pin one commit earlier (`b0058dc`), FAILs at
   the merged pin (`2b38cdd`). Main's ui-patterns job is red on every push since 13:09. Fix belongs to
   the chat sweep's owner: either make one ChatPanel button `primary` (kit change, re-vendor) or drop
   those two rows from the enforced list with a dated reason. My PR #1010 merged past it (docs-only);
   **every future meta PR inherits this red until fixed.**
2. **The `chat-agents` guard failed transiently during this run** (poppy-demo's stale allowlist line)
   and was already fixed by another stream (PR #1012, merged 13:18) while I was working. Nothing to do;
   noted because it briefly looked like my PR's failure.
3. **`shared/diagram-kit` carries uncommitted working-tree edits** (per the chat batch's handoff §3.1).
   Before the §2.1 kit PR, resolve those (commit or revert) — a re-pin on top of a half-migrated kit
   would poison every lab's next re-vendor.
4. **The Air was unreachable the whole run** (`air-test` exit 3, SSH timeout). Heavy suites ran locally
   on this memory-starved Mac and passed; next session should retry `air-test` first.

## 4. Decisions taken without asking (flag if wrong)

- **Merged my own PRs after green CI** (#49 in diagram-studio-LAB, #1010 in the meta repo): the owner
  said "merge" mid-run for the diagram-studio PR, and chose "Merge now" when asked about #1010 despite
  the pre-existing red.
- **Rebased and merged the stalled draft PR #45** (agent-session-guard flow) in diagram-studio-LAB on
  the owner's explicit "Rebase, verify, merge" choice: resolved 4 files keeping BOTH new flows, marked
  it ready, forced the rebased branch, all 4 CI jobs green, merged (`411888c`).
- **Rebuilt and restarted the live diagram-studio container** (`docker compose up --build -d`) after
  #49 merged, and verified through the lab-proxy with a read-only Playwright session.
- **Deleted the one-off CI-check automation** (`aut_24b65a041001JsVVGyICRHDjF6`) after merging #49 by
  hand before its scheduled fire.

## 5. Pointers

- Reference diff: diagram-studio-LAB `29a608a` (`git show 29a608a` in that repo) — hook, test, both
  canvases, CSS, e2e block.
- Standard: `shared/STANDALONE-UI-PATTERNS.md` §8h at `ef0bc5c7`.
- Recipe: `docs/TWO-BUTTON-SCROLL-RECIPE.md` (same commit) — its "Lab list" table is empty and waiting
  for the sweep to fill.
- Live check script pattern: `scripts/e2e.mjs` gesture block (diagram-studio-LAB), reusable verbatim
  for any lab's e2e.
- Worktrees used (all removable): `~/Development/diagram-studio-LAB-wt/two-button-scroll` (branch
  merged; also hosts the node_modules symlink the agent-session-guard worktree reuses), 
  `~/Development/diagram-studio-LAB-wt/agent-session-guard` (branch merged; worktree still checked out
  on `feat/agent-session-guard-flow` at `587cf90` — safe to remove).
