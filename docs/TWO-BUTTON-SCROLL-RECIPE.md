# Two-button page scroll recipe (fleet sweep, §8h)

> **Superseded 2026-12-06 by final UI standard criterion 27** (owner: one shared gesture for every page). Do not copy
> `useTwoButtonScroll`. A lab gets the gesture by vendoring `shared/top-menu` (TopMenu.jsx, pageScroll.js, top-menu.css),
> which its Agent + Evidence sweep PR does (`docs/HANDOFF-2026-12-06-agent-evidence-sweep.md`, step a). diagram-studio-LAB removes
> its own hook and `canvas--grabbing` in that PR. The real-browser checks in step 4 below still apply, with left-then-right.

Apply this identically to each lab that draws diagrams from diagram-studio data (rule 17). Reference
implementation, merged and verified: `standalone/diagram-studio-LAB` PR #49 (`feat/two-button-scroll`,
merge commit 29a608a) — files `web/src/useTwoButtonScroll.js`, `web/src/useTwoButtonScroll.test.jsx`,
wiring in `web/src/Canvas.jsx` / `web/src/SequenceCanvas.jsx`, the cursor rule in `web/src/app.css`,
and the real-browser checks in `scripts/e2e.mjs`.

Hold **both mouse buttons** over a diagram canvas and the page scrolls natively again; the cursor shows
`grabbing` while held. Release either button and the canvas takes the wheel back (wheel zoom on flow
canvases, wheel pan on sequence canvases).

## What the standard requires (STANDALONE-UI-PATTERNS §8h)

1. One hook, window-level, capture phase, with the exact semantics of the reference implementation
   (buttons === 3 turns it on from either button first; first release turns it off; window blur ends it;
   while held: `nowheel` on the React Flow wrapper + window capture `wheel` stopped + `contextmenu`
   prevented). Copy the hook byte for byte — do not re-derive it.
2. The cursor says so: `canvas--grabbing` on the canvas root while held.
3. Both layouts honour it (flow + sequence); the hook mounts once at the canvas root, before any layout
   branch, and passes the flag down as a prop.
4. Tests prove it: the hook's 5 jsdom tests + real-browser gesture checks. A 200 or a unit test is not proof.
5. Embed frames do nothing (their page does not scroll); no special case.

## Steps

1. Branch: `git worktree add ../<repo>-wt/two-button-scroll -b feat/two-button-scroll origin/main`
   (`EnterWorktree` is fine). Link or install node_modules — symlink the family checkout's
   `node_modules` only if the dependency versions match, else `npm install`.
2. **Labs on `shared/diagram-kit` (the default, 70 labs)**: land the hook in the kit first —
   a `useTwoButtonScroll` export in `shared/diagram-kit/DiagramKit.jsx` (or its own file), a
   `dk-grabbing` cursor rule in `shared/diagram-kit/diagram-kit.css`, the kit tests extended — then
   re-pin `diagram-kit.sha256` and re-vendor byte for byte per the kit's README. Never edit a lab's
   vendored copy by hand. In the lab, mount the kit's hook at the canvas root and pass `nowheel` to the
   React Flow wrapper while held.
3. **Labs not on the kit** (diagram-studio-LAB itself, SequenceCanvas labs): vendor
   `web/src/useTwoButtonScroll.js` + `web/src/useTwoButtonScroll.test.jsx` from diagram-studio-LAB at
   commit 29a608a, wire the canvas per the reference PR #49 diff, and add the cursor rule to the lab's
   own app CSS.
4. Never touch the vendored `standalone-ui.css` for the cursor rule (the sha pin test fails).
5. Verify: the lab's unit suite (`npm test`), `npm run build`, then a real-browser check (Playwright or
   the lab's `npm run e2e`) with the four gesture checks from the reference e2e block:
   - a wheel over the canvas pans the diagram and leaves the page alone (`scrollY` unchanged, the
     viewport transform moves);
   - both buttons held set the `canvas--grabbing` cursor;
   - a wheel while held scrolls the page (assert the `scrollY` delta) while the transform freezes;
   - release hands the wheel back (class gone, the diagram pans again).
6. Commit (no AI attribution), push as `curtismu7`, PR, wait for CI green, merge.

## Lab list

To be filled per sweep, as with `DIAGRAM-KIT-CONVERSION-RECIPE.md`: list each lab, its diagram
component(s), and its conversion state (converted / in-flight / blocked). Start from the labs that
ship full-page diagrams (the studio, the labs whose diagram pages scroll under a tall or wide
diagram); single-viewport embeds gain nothing but lose nothing.
