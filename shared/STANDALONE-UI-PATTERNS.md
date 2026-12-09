# Standalone UI patterns standard

Written for: anyone building or reviewing a standalone app's pages. This sits under
`STANDALONE-STANDARD.md` §6 and `STANDALONE-CSS-STANDARD.md` (which owns colours, fonts
and selectors). This file owns the **layout and component patterns** — what a page is
made of. The visual reference is `shared/ui-standard-mock.html` (open it in a browser);
the mock is normative: if this doc and the mock disagree, fix one of them.

Check conformance with `node scripts/check-ui-patterns.mjs` (run from this repo's root; the older
`scripts/check-ui-patterns.sh` is a thin wrapper around it). It checks every PAGE of every app against
the rules in section 11 and enforces an allowlist: a page listed in `scripts/ui-pattern-converted.txt`
must have no DRIFT (CI fails otherwise); every other page is advisory and only reported. To convert a
page: fix it, then add its `<app>/<page>` line to the allowlist in the same PR.

## Baseline, 2026-11-03

First run of `check-ui-patterns.sh` across the family: every app passes the shell and
banner patterns. Known convergence work for next PRs:

| App | Gap |
| --- | --- |
| id-jag-standalone | P7: status pill styled without semantic tokens; vendored stylesheet missing (uses its own tokens — migrate to `standalone-ui.css`) |
| privilege-demo-LAB | P2: banner markup not found by the checker (verify it renders the simulation banner) |
| mcp-tools-LAB, pingone-lab, ai-gateway-client-LAB, mcp-demo-client-privilege-LAB | Vendored `standalone-ui.css` differs from canonical (pre-existing; tracked by `check-drift.sh`) |


---

## 1. App shell (every page)

- Header bar, Core Dark (`--box-dark`) in both themes, containing: logo + app name,
  pill-shaped nav links, right side: signed-in user, sign-in/out, presenter toggle,
  theme toggle.
- A 3px Ping Red gradient rule under the bar (`border-image: var(--accent-gradient) 1`).
- Nav links: `border-radius: 999px`; current page uses `aria-current="page"` and gets
  the accent-gradient fill.
- The bar wraps at 600px: nav drops to its own row (`flex-basis: 100%`).
- Markup names: `shell-bar`, `shell-brand`, `shell-nav`, `shell-right` (BEM children
  allowed). A light `.topbar` is the legacy pattern — migrate when touching the page.
- Brand sizing (2026-11-24 header standard; sizes live **only** in
  `shared/standalone-ui.css`, checker rule B1 flags app-level overrides):
  `.shell-brand` > `.brand-mark` + `.shell-brand__text` > `.shell-brand__name` +
  `.shell-brand__tag`. Name 1.4rem, mark 1.4rem, tagline 0.9rem at 85% opacity; at
  ≤600px name/mark 1.15rem and the tagline is hidden. rem units, so the TopMenu
  Text-size control scales them. Visual reference: `shared/header-standard-mock.html`.
  Flat-brand labs (the name in a bare `h1` inside `.shell-brand`, no `__name`/`__tag`
  elements) are sized identically by the shared `.shell-brand h1` rule — converting
  the markup to the BEM form is welcome but not required. The sizing is ALSO set at
  `.shell-bar .shell-brand h1` so a lab's own `.shell-bar h1 { font-size }` cannot
  override it (checker rule B1 flags such overrides).

## 2. Simulation / status banner (every page)

- First element inside the page, above the title. `class="banner"`, `role="note"`.
- Mock mode: left edge is the accent (`--accent`), text names the mode and what is
  simulated. Live mode: `data-state="live"` (left edge `--focus`). Never recolour it
  in app CSS.

## 3. Page frame

- One wide centered container, `max-width: 2200px` (owner, 2026-11-16; was 1100px): the page fills a normal screen and stops growing on very large ones. Top padding small, bottom ≥ 2rem. Running text (lead paragraphs, prose) keeps its own `max-width` in `ch` (72–80ch); cards, tables and JSON panes use the full width. Two-column card grids collapse to one column below 900px (was 1100px). The shell bar stays full-bleed.
- Page title is `h1` below the banner. Body text 14px base (per shared stylesheet).
- Sections are labelled with a small uppercase kicker (`section-label` style) or an
  `h2` — not bare whitespace.

## 4. Cards (summary / status surfaces)

- `card`: bordered (`--border`), radius 10px, `--surface` background, padding ~1rem,
  **4px accent top edge** by default.
- Semantic variants carry meaning by top-edge colour AND a status chip (never colour
  alone): `card--ok` (`--status-ok`), warn, danger. Neutral cards use `card--neutral`
  (top edge `--border`).
- Laid out in `card-grid`: `repeat(auto-fit, minmax(0, 1fr))`, gap 0.75rem, children
  `min-width: 0`.
- Card titles `h3` at 1rem; supporting text 0.85rem.

## 5. Key-value data

- `kv`: definition list, `grid-template-columns: minmax(9rem, max-content) 1fr`,
  keys `--muted` 600 weight, values regular; values that are tokens/ids/code use
  the mono font. Collapses to one column at 600px.

## 6. Inspector layout (Tester/Tool tier pages that probe something)

- Three columns: tree (≈220px) + form (1fr) + output (≈1.2fr), gap 0.75rem; each
  column is a bordered panel.
- Tree items are buttons with `aria-selected`; selected = accent fill (shared rule).
- Output has Pretty / Wire tabs (`aria-selected` state) and a `pre.code` block
  (`--surface-2`, bordered, mono, `overflow-x: auto`).
- 900px: two columns, tree becomes a horizontal row. 600px: single column.
- Apps that already use the shared `InspectorShell` component satisfy this pattern.

## 7. Status chips

- `chip`: pill, 1px border, 0.75rem/700 text, leading dot. Colour from the semantic
  tokens only: `chip--ok|warn|info|danger`. Always paired with a word (the chip text
  itself). Never a bare coloured dot.

## 8. Diagram boxes

- Use `--box-dark|blue|grey|red` fills with `--on-box` text, radius 8px, visible
  border in dark theme, dark in BOTH themes. Arrows/edges are `--muted`. (Rule 17:
  real diagrams come from diagram-studio data; these are the box styles.)

## 8b. Diagram edges — per-edge phase colors (owner, 2026-11-03)

- An edge in diagram-studio/1 data may carry `"color": "<role>"` (same six roles as
  groups: red dark grey blue green amber). Validators accept it; unknown colors fail.
- Renderers stroke the edge with the role's `--dg-<role>` token (shared stylesheet).
  The ACTIVE hop still wins: `--accent`, thicker, and its numbered badge accented.
- Phase vocabulary when colouring: requests/setup = blue, person actions/tokens
  returned = green, decisions (deny/permit/policy) = red, results/background = dark,
  neutral = grey, pending/warning = amber. Node and edge colors are independent.
- Reference: pingone-lab `#/run/device` (colored), ciba-hitl-lab (24 edges by phase).
  CSS lives in each app's stylesheet for now; promote to the shared file when the
  second renderer converges (it already has, three times — next touch migrates).


## 8c. Diagram arrow labels and box details (owner, 2026-11-16)

- Every diagram draws its arrow labels in a layer **above** the boxes, placed so no two labels overlap and none sits on a
  box; the label of the arrow being walked turns bold and coloured and is raised above the others. Never an SVG label
  under the boxes, never a fixed nudge that two labels can still collide through.
- Clicking a box expands it in place with its details below its title: group, code pointers (links to the pinned commit,
  called **Source**, never "Verified"), reach (boxes upstream and downstream), and the arrows in and out. Click again,
  Close, or the empty canvas collapses it; Copy link opens the page with that box expanded.
- One implementation for all labs: `shared/diagram-kit` (vendored into `web/src/diagram-kit/`, README there). A lab's
  diagram needs only a graph of boxes and arrows, so a diagram that is not `diagram-studio/1` data still gets it.

## 8c. Token-chain evidence: sequence view, movie reel, step detail (owner, 2026-11-08)

Any lab that shows a chain of hops uses the shared evidence screens in `shared/evidence/` (vendored into `web/src/evidence/`) fed by `demo-hop/1` hops from `shared/hop-detail/`. Do not draw a new sequence diagram or filmstrip by hand.

- Every box opens detail: actor tiles and lifeline boxes open the actor card; step rows and reel frames open the step detail (what happened, gateway filter chain, decision, what changed, request and response, why / what the spec requires / common failure mode).
- Lane colours are the shared `--lane-*` tokens (browser blue, agent orange, tool and gateway green, identity amber, back-end pink). Borders and strokes only, never text colour.
- 2026-12-06 (owner): the agent lane is yellow-orange (`#d97a00` light, `#ff9633` dark), kept away from red. In light mode the agent's outline uses the darker `--lane-agent-line` (`#a35800`), one step thicker than other lanes. Dark is unchanged.
- 2026-12-06 (owner, kit round 4): in dark mode the identity lane `--lane-idp` is gold `#ffd23f` (was `#ffa500`, too close to the agent `#ff9633`), and its siblings `--lane-mcp-as`/`--lane-authorize` are the lighter gold `#ffe38a` (was `#ffc04d`). Light is unchanged. The dark identity lane keeps OKLab dE >= 0.10 and 25 deg of hue from the agent; in both themes the siblings are lighter than `--lane-idp` and OKLab dE >= 0.055 from it (`test/palette-contrast.test.mjs`).
- The teaching text comes from the shared hop catalog; a lab adds catalog entries for its own hop kinds there first, then re-vendors.
- Mock shows MOCK tokens raw; Real redacts on the server; secrets are always write-only.

## 8d. Every modal is a FloatingDialog: movable, resizable, pop-out (owner 2026-11-09, from AI-DEMO2's DraggableModal)

- Every dialog, modal, drawer or floating card renders inside `FloatingDialog` from `shared/floating-dialog/`
  (vendored into `web/src/floating-dialog/` byte for byte, pinned by `floating-dialog.sha256`). Do not hand-roll `role="dialog"` / `aria-modal`.
- It gives: drag by the title bar, resize from 8 edges and corners, keyboard move (arrows, Shift = farther) and resize
  (Alt + arrows) from the focused title bar, pop-out to a real same-origin window that stays live, close button +
  Escape, focus in on open and back to the opener on close, remembered position and size (`storageKey`).
- Modal by default (backdrop, `aria-modal`, Tab held in). A card that floats beside the page uses `noBackdrop`.
- At 600px and below it becomes a full-width bottom sheet; drag and resize are off.
- First user: the evidence actor card (`shared/evidence/ActorCard.jsx`). `scripts/check-ui-patterns.sh` reports a
  hand-rolled dialog as P11 WARN (advisory, never a failure) so apps converge when they next touch the page.

### 8d.2 Shared services catalogue (owner, 2026-11-13)

Reusable per-feature chrome lives under `shared/<name>/` with a README; vendor byte-for-byte, never edit a lab's
copy. Current catalogue: `floating-dialog` (every modal), `talk-track`, `help-dialog`, `signin-dialog`, `rail`
(collapsible sidebar), `story` (StoryPanel + fill.js), `json`, `untrusted`, `error-boundary`, `trace` (server),
`doctor` (server), `health` (server), `shelf-link-server` (server). **2026-11-14 (amended):** `json` has two faces: `Json.jsx` (plain, untrusted-raw payloads) and **`JsonPane.jsx` + `JsonPane.css` (Rule 24: THE standard for every JSON pane — a Form | JSON toggle, one choice per page; important keys highlighted (defaults + a lab's own `hot` list); JWTs in three colored segments; one color standard from theme tokens; FULL VIEW, never a scroll box; vendored with sha256 pins; see `shared/json/README.md`). Promoted from aeroguard-agent-governance-LAB; `JsonView.jsx` is retired. Rule J1 of the static check enforces it. Rule: when two labs need the same feature,
build it here third time at the latest — "shared means change it once and every app gets it."

CSS too: the `.pill`, `.chip`, `.story`, `.presenter-say` and `.mode-toggle` blocks are now canonical in
`shared/standalone-ui.css` (§ "Shared component blocks"). New labs must not re-declare them; existing labs
drop their private copies as they touch the page (their copies currently win the cascade, so nothing breaks
until then).

### 8d.1 Shared dialog services: talk track and help (owner, 2026-11-13)

Two app features are dialog services: every standalone app renders them through the same shared components, only
the content changes. Both are movable, resizable and pop-out-able because they are FloatingDialogs.

- **Talk track** — `shared/talk-track/TalkTrackDialog.jsx` (vendored to `web/src/talk-track/`). Props: `isOpen`,
  `onClose`, `talk` (array of `{ id, title, say }`), `title`, `storageKey`. The TopMenu `talkTrack` prop toggles it;
  the panel is a `noBackdrop`-style FloatingDialog docked right, `singletonKey="talk-track"`, so only one is open.
- **Help** — `shared/help-dialog/HelpDialog.jsx` (vendored to `web/src/help-dialog/`). Props: `isOpen`, `onClose`,
  `sections` (array of `{ heading, body | body[] }`), `docsUrl`, `title`, `storageKey`. The TopMenu Help button
  opens it instead of navigating away; the full-docs URL is shown in the footer.
- Both need `shared/floating-dialog/` vendored beside them. Never edit a lab's copy; change the shared component,
  re-vendor (the sha256 pin convention, same as `return-link`).
- New labs get both for free by vendoring and wiring; a lab that hand-rolls its talk-track or help panel is
  reported by `scripts/check-ui-patterns.sh` as P11 WARN until converted.

## 8f. Diagram walkthrough controls: Simulate / Pause / Prev / Next (owner, 2026-11-21, from diagram-studio-LAB)

Any lab whose diagram walks its arrows in order (a stepper) follows these rules. Reference implementation:
diagram-studio-LAB (`web/src/useStepper.js` + `core/src/stepper.js`, the pure reducer; copy both, do not re-derive).

- **The controls always work.** Nothing that opens during the walkthrough may block them: a detail panel that
  follows the stepped message is a **non-modal** FloatingDialog (`noBackdrop`) — a modal backdrop that covers
  the toolbar while the simulation runs is the bug this section exists to prevent (owner, 2026-11-21).
- **A walkthrough can start either playing or stepped.** `Simulate` starts at step 1 playing. `Next` from a
  fresh page starts the walkthrough **paused at step 1** (Prev does the same from step 2); the buttons are not
  disabled just because the walkthrough has not started. The speed control and Reset stay as they are.
- One pure reducer owns the state (`step: -1` = off; `simulate` / `tick` / `pause` / `resume` / `prev` / `next`
  / `goto` / `speed` / `stop` / `total`); the web hook only drives `tick` on a timer. A lab adds no second
  stepper and no ad-hoc setTimeout walking.
- While stepping, the active edge is accented (`--accent`), its label raised, and the counter reads
  "Message/Arrow N of M" with `aria-live="polite"`.

## 8g. Return link: the way back after a hand-off (2026-11-09)

An app that Customer Agent LAB can hand a use case to vendors `shared/return-link/` into `web/src/return-link/` (byte for byte,
pinned by `return-link.sha256`).

- Opened with `?from=customer-agent&uc=<id>&vertical=<id>`: a strip right BELOW the simulation banner (the banner stays first),
  "Opened from Customer Agent LAB · <uc>", with a **Back to Customer Agent LAB** button; the same button, compact
  (`variant="header"`), in the shell bar's right side.
- Back navigates the same tab. The target comes only from the fixed list in `returnTargets.js`, never from the address bar:
  the proxy path when the page sits under a directory prefix (`/<app>/...`, the lab proxy, also on loopback :8443), the
  direct loopback URL when the app is served at its root. Unknown `from` or a bad id renders nothing.
- Preselect the app's own scenario from `uc` / `vertical` only where it obviously maps; otherwise show the strip only.
- Theme tokens only (the strip's left edge is `--focus`, not the accent, so it never reads as the simulation banner).

## 8h. Two-button page scroll over a diagram canvas (owner, 2026-12-06, from diagram-studio-LAB)

> **Corrected 2026-12-06 (owner: one shared gesture for every page; final UI standard criterion 27).** The gesture below is replaced by
> `shared/top-menu/pageScroll.js`, which `TopMenu` installs on every page. Hold the **left** button, **then** the right; while both are held,
> dragging **or** the wheel moves the page, and nothing under the pointer sees the wheel. The cursor is `shared/top-menu/page-scroll-cursor.svg`
> (in `top-menu.css`), not `grabbing`. "Whichever button came first" is withdrawn: Chrome on macOS opens the menu as the right button goes
> down, so a right-first press keeps the menu. Do not copy `useTwoButtonScroll`; diagram-studio-LAB moves to the shared helper.
> The text below is kept as history of what #49 built.

Hold **both mouse buttons** over a diagram canvas and the page scrolls natively again; the cursor shows
`grabbing` while held. Release either button and the canvas takes the wheel back (wheel zoom on a flow
canvas, wheel pan on a sequence canvas). Reference implementation: diagram-studio-LAB PR #49
(`web/src/useTwoButtonScroll.js` + its test; merge commit 29a608a). Fleet recipe:
`docs/TWO-BUTTON-SCROLL-RECIPE.md`.

- **Why**: React Flow (d3-zoom) calls `preventDefault` on every wheel over the canvas, so a diagram taller
  or wider than its canvas traps page scrolling. The library's supported escape hatch is its `nowheel`
  class: a wheel whose target sits inside a `.nowheel` ancestor is skipped by React Flow's handlers
  **before** `preventDefault`, so the browser scrolls the page natively. The gesture toggles that class.
- **Semantics that must not drift** (copy the hook, byte for byte; do not re-derive): `mousedown` with
  `e.buttons === 3` (left | right) turns the gesture on, whichever button came first; the first `mouseup`
  where `(e.buttons & 3) !== 3` turns it off; a window `blur` ends it, so the class cannot stick after
  alt-tab with the buttons down. While held: `nowheel` on the React Flow wrapper, a window capture `wheel`
  listener calling `stopPropagation()` so React Flow never double-handles the event, and a window capture
  `contextmenu` listener calling `preventDefault()` — the right-hand press must not open the context menu
  mid-gesture (only a real browser catches this; jsdom does not).
- **The cursor says so**: while held the canvas root carries `canvas--grabbing`, ruled
  `.canvas--grabbing, .canvas--grabbing * { cursor: grabbing !important; }` in the lab's own app CSS
  (never the vendored shared sheet — the pin test would fail).
- **Both layouts**: flow and sequence canvases each get the class on their React Flow wrapper. The hook is
  mounted once, at the canvas root, **before any layout branch** (a hook count must not depend on the
  layout), and passes the flag down as a prop.
- **Tests prove it**: the hook's 5 jsdom tests (class on/off from either button first, release restores,
  blur ends, wheel stopped at the window while held and flowing again after, context menu suppressed) plus
  real-browser checks (a wheel pans the diagram while `scrollY` stays put; both buttons held scroll the page
  by the wheel delta while the viewport transform freezes; release restores). A 200 or a unit test is not proof.
- **Embed frames do nothing** — the gesture is harmless where the page cannot scroll; no special case.
- **70 labs vendor `shared/diagram-kit`**: land the hook in the kit (export + a `dk-grabbing` cursor rule in
  `diagram-kit.css`), re-pin, re-vendor per its README; labs not on the kit follow the recipe directly.
- Fleet recipe: `docs/TWO-BUTTON-SCROLL-RECIPE.md`.

## 9. Buttons and tabs

- Primary action: `class="primary"` (shared gradient rule). One primary per view.
- **Important buttons are Ping red (owner, 2026-11-13).** The one action that matters most on a view — sign in,
  submit, start/run, confirm — uses `class="primary"` (the Ping Red gradient, white label). Never a bare
  unstyled button for the action the page exists for. One primary per view still applies: pick the single
  most important action and make it red; everything else is secondary.
- **Sign-in is a dialog (owner, 2026-11-13).** The sign-in form renders in a `FloatingDialog` (section 8d) —
  movable, resizable, pop-out — not as a page or a bare inline form. It must close itself on successful
  sign-in (the app's auth state change is the signal), and the signed-in state replaces the button that
  opened it. Shared component: `shared/signin-dialog/SignInDialog.jsx` (vendored to `web/src/signin-dialog/`).
- Destructive actions use `--danger-text` text, not a filled red button.
- Selected tab/toggle state lives in `aria-selected` / `aria-pressed` (shared rule
  fills it accent). No extra state classes. `aria-current` is a navigation hint, not a selected
  state: a button that only carries `aria-current` is a plain action to the checker (P9).

## 9b. Agent Console: compact diagram and API teaching (owner, 2026-12-09)

Labs with an agent follow final UI standard criterion 29 in
`docs/specs/2026-11-29-final-ui-standard.md`, the Console handoff in
`docs/specs/2026-12-08-console-then-details.md`, and the follow-up acceptance criteria in
`docs/specs/2026-12-09-console-compact-diagram-followup.md`. Use the published shared `agent-run` kit;
do not hand-build the layout. Its request-flow canvas starts at 120px and resizes by keyboard or pointer
from 120 to 720px, preserving run-derived actors and routes. Each supplied `intro.apis[].example` belongs
directly beneath that API item's description; never invent a call for an item without one.

## 10. What app CSS may not do

- No colours (CSS standard §1). No restyling of shared controls, `.banner`, chips or
  diagram boxes — only layout. New pattern-level styles that would be reused across
  apps belong in the shared stylesheet, not in each app.

## 10b. One palette: colour tokens (owner, 2026-11-29)

Every page in every lab draws its page, card, surface and control colours from one place: `shared/standalone-ui.css`.
Changing the palette is one edit to that file plus a re-vendor, nothing else.

Dark theme values (light theme values are in the same file):

| Token | Dark value | Used for |
| --- | --- | --- |
| `--bg` | `#0b2238` | page background |
| `--surface` | `#1b3450` | cards, panels, banners |
| `--surface-2` | `#142c45` | insets, code blocks, table headers |
| `--muted`, `--border`, `--primary-edge` | `#a3b0b6` | muted text, borders, the primary button edge (5.7:1 on `--surface`) |
| `--control-bg` | `#3b4149` | fill of buttons, inputs and selects. Dark only: light keeps `--surface`. |
| `--box-dark` | `#051727` | shell bar and diagram boxes. Dark in both themes, unchanged. |

Rules:

- An app's own CSS, and any shared component, never defines its own page, card, surface or control colour. It reads the tokens
  above. A shared component reads `--control-bg` in the form `var(--control-bg, <old fill>)` so it still works with an older
  vendored sheet.
- Aliasing is fine (`--th-bg-page: var(--bg)`); a literal is not (`--th-bg-page-dk: #0b1220`). Rule T4 flags the literal, including one beside a
  `var()` (`light-dark(#fff, var(--x))`) or as a `var()` fallback (`var(--a, #0b1220)`). It reads the app's own CSS files and `<style>` blocks only:
  a byte-identical copy of a `shared/` stylesheet is exempt (its pin judges it), and inline `style=` attributes are H3.
- A lab that carries the `--th-*` diagram family aliases it to the shared tokens by importing the bridge,
  `shared/th-bridge/th-bridge.css`, instead of defining hex values in its own `tokens.css`.
- Nothing sets a literal `background` or `background-image` (a gradient too) on `html`, `body`, `#root` or `:root`; use `var(--bg-lab)` (it resolves to `--bg`).
- A new app vendors `standalone-ui.css` as it is and writes layout only. It gets these colours with no further work.
- Rule T4 is advisory until every lab has migrated: its DRIFT shows as `DRIFT T4 (advisory)` and does not fail an enforced page. The queue is
  `docs/specs/2026-11-29-conformance-queue.txt`. `T4_ENFORCE=1`, or dropping T4 from `ADVISORY_RULES`, enforces it.

## 11. The static check: rules and allowlist

`node scripts/check-ui-patterns.mjs` (options: `--root <dir>`, `--app <name>`, `--json`, `--strict`,
`--list-advisory`, `--verbose`, `--rules`) reads each app's files, with no browser and no network. A page is a
served `.html` file, or a view of a React app (found from its route table). Its markup, the CSS it loads and its
inline styles are judged together. A status is PASS, DRIFT, WARN or INFO; only DRIFT on an enforced page fails.

| Rule | What it checks |
| --- | --- |
| P1 | One `shell-bar` (or InspectorShell) and one page header, styled (section 1) |
| P2 | The simulation banner is the first content element, has text, and does not hardcode "live" (section 2) |
| P3 | Content in `<main>` inside a centred max-width frame (section 3) |
| P4 | Cards bordered, top edge from tokens (section 4) |
| P6 | Inspector layout has tree + form + output where used (section 6) |
| P7 | Chips carry text and a semantic tone, never colour alone (section 7) |
| P9 | Exactly one primary button per view state, judged on what renders (components expanded at their use sites); a dialog is its own state (section 9) |
| P10 | Button colours read only shared tokens; the primary resolves to the fixed Ping Red gradient |
| P11 | Every modal is a FloatingDialog (section 8d); advisory |
| H1 | Exactly one `h1` and one `main` landmark |
| H2 | Heading levels do not skip, in render order through child components; advisory |
| H3 | No inline style colours or font-size, no colour literals in markup attributes |
| T1 | Theme tokens only in the app's own CSS; no purple, violet or indigo hues |
| T2 | Font-size floor of 10px |
| T3 | Dark and light themes both defined |
| T4 | One palette: no literal colour on a palette token (`--bg`, `--surface*`, `--panel*`, `--card*`, `--th-bg-*`, `--muted`, `--border`, `--text*`, `--control-bg`, `*-dk` surface names) or on the `html`/`body`/`#root`/`:root` background (`background` or `background-image`, gradients included) in the app's own CSS files and `<style>` blocks (section 10b). A sheet is exempt only when it is a byte-for-byte copy (same name, same sha256) of a stylesheet under the meta repo's `shared/`; where it sits does not matter, and an inline `<style>` is always judged. Inline `style=` attributes are H3. A custom property that a page-background declaration reads through `var()` is part of the page background. A literal inside `light-dark()`, `color-mix()` or a `var()` fallback counts; only `var(--token)` arguments pass. Shadow, image, gradient, width and radius tokens (with or without a `-dark`/`-lt` suffix) are not palette unless a page background reads them. Reported as DRIFT but ADVISORY for enforced pages: on an enforced page the row prints as `DRIFT T4 (advisory)` and does not block an `ENFORCED PASS` page (non-enforced pages are all advisory and keep the plain `DRIFT T4`), until the labs have migrated (`T4_ENFORCE=1`, or drop T4 from `ADVISORY_RULES`, enforces it) |
| A1 | Buttons, links and form controls have an accessible name |
| A2 | No `outline: none` without a replacement focus style |
| A3 | Every `img` has `alt` |
| Y1 | Auto Story (spec `docs/specs/2026-12-07-auto-story.md`): judged once the lab vendors `web/src/story/autoScript.js`. Then the lab has no `storyScript.js`, `storyWiring.js` or `StoryRoot.jsx` anywhere outside its vendored folders, nothing of its own inside `web/src/story` or `server/src/story` (only `shared/story`'s files, `captions.md` overrides and tests; a `story/` folder elsewhere is walked like any other folder, so a `storyScript.js` there is still DRIFT, and its assets are not judged), no `storyRoute.js` that does not call `toApi(...)`, and no other server file that registers `/api/story` unless it calls `toApi(...)`, or imports a local module that does (or the lab's `storyRoute.*`, judged on its own; another file calling it is not enough) (tests and specs are not routes), and no own CSS rule on `.story-*` (Story's look is `shared/story`): DRIFT. A lab with no prompt tagged with its Mock `outcome` is WARN (advisory: its Story says it has no prompts to walk yet). Before that: INFO |
| J1 | JSON is shown through the shared JsonPane (Rule 24): no hand-rolled `<pre>{JSON.stringify()}`, no `max-height` / `overflow: auto\|scroll` on a JSON pane (full view; a `pre` cap is a WARN). Reported as DRIFT but ADVISORY for enforced pages (on an enforced page the row prints as `DRIFT J1 (advisory)`; elsewhere it stays `DRIFT J1`) until the Rule 24 sweep has merged (`J1_ENFORCE=1`, or drop J1 from `ADVISORY_RULES`, enforces it) |
| V1 | The page loads a `standalone-ui.css` identical to `shared/standalone-ui.css`. For 14 days after the shared sheet changes, a converted lab may still carry the version just before it ("grace: re-copy by <date>", owner 2026-12-07; dates in `scripts/ui-sheet-versions.txt`) |
| M1 | A visible Mock / Real toggle wired to `/api/mode` (rule 19) |
| C1 | Token contrast: primary gradient, chips, muted text, borders, and the focus ring on content surfaces and on the dark shell bar (4.5:1 text, 3:1 non-text) |
| B1 | Brand font sizes come from the shared stylesheet (section 1): no `font-size` (or `font` shorthand) on `.shell-brand*` in the app's own CSS. The matcher is a substring match on any part of any selector, so BEM children like `.shell-brand-icon` are included. ENFORCED (DRIFT) since 2026-11-25 — every lab's vendored stylesheet is the canonical one, so the rule never fires on a current lab |
| P10-selected | A pressed or selected control (`aria-selected="true"`, `aria-pressed="true"`, `.active`, `.is-active`, `.selected`) must not fill with the accent family (`--accent`, `--accent-deep`, `--accent-gradient`, `#d20e0f`/`#aa0005`, a `color-mix()` of `--accent`): selected is a neutral fill, a red `--accent-line` underline and bold text (final UI standard 2026-11-29, owner decision 4). The shared sheet's own rule is the approved pattern and is exempt |
| S1 | No `border-left` / `border-right` wider than 1px, in the app's own CSS **and** vendored sheets (final UI standard 2026-11-29): notices use a full 1px tone border plus a tint, never a side stripe. The `.dg-*` diagram stripe family is exempt (the owner-approved diagram look, `device-diagram-color-mock`: USE unchanged). ADVISORY while the labs migrate (`S1_ENFORCE=1`, or drop S1 from `ADVISORY_RULES`, enforces it) |
| T5 | Type: no `font-size` below 13px (0.8125rem) anywhere, and no `px` font sizes in shared component CSS (rem and `--fs-*` only) (final UI standard 2026-11-29). The enforced T2 (10px floor) stays until wave 5 retires it into T5. ADVISORY while the labs migrate (`T5_ENFORCE=1`, or drop T5 from `ADVISORY_RULES`, enforces it) |
| K1 | Token reach (kit round 6 A0, 2026-12-07): in the lab's own CSS every colour, background, border, fill, stroke, `font-size` and `border-radius` value reads a shared token through `var()`; a lab custom property that holds a literal counts as a literal. It also WARNs when a vendored kit sheet on the page (`agent-run.css`, `evidence.css`, ...) reads a token with no fallback that the page's `standalone-ui.css` does not define (re-vendor the two together). ADVISORY: a WARN with a count, never DRIFT. `node scripts/check-ui-patterns.mjs --token-reach` prints the count per lab. Phase B labs fix theirs with `node scripts/tokenize-sizes.mjs --write <their css>` (exact token values only) |
| U1 | One change, one file (kit round 6, criterion 29; consumer-agent handoff §2a rule 6): judged once the lab vendors `agent-run/ConsumerViews.jsx`. Then the lab's own CSS has no rule on `.ca`, `.site`, `.agentcol`, `.turn`, `.composer`, `.shell-bar` or `.top-menu` (or their `-`/`__` children), the lab has no copy of a consumer kit file (`ConsumerViews.jsx`, `SiteHome.jsx`, `ConsumerStarter.jsx`, `consumer.css`, `useStartView.js`, `chatResume.js`, `useChatResume.js`, `consumerView.js`) outside its vendored `agent-run/`, and no file outside it uses `data-view`, `SiteHome`, `useStartView` or `saveChat` / `loadChat` / `clearChat`. Before that: INFO |
| C2 | Every `.chip[data-tone]` carries visible text: an empty or icon-only tone chip is DRIFT — the shape and the word together carry the status, never colour alone (final UI standard 2026-11-29). P7 is unchanged. ADVISORY while the labs migrate (`C2_ENFORCE=1`, or drop C2 from `ADVISORY_RULES`, enforces it) |

Not checked statically: contrast of colours computed in the browser (only the shared tokens and the focus ring are), horizontal overflow at 375px, keyboard
behaviour, markup built at run time (`innerHTML`, `createElement`), CSS-in-JS. Keep doing the browser checks
in light, dark and 375px. Also check the actual production build, no-saved-state and returning-user paths,
docked-composer geometry and full-page Story slideshow geometry at every relevant width. See
`docs/specs/2026-11-29-final-ui-standard.md` §11.10 to §11.17. Axe, token checks, route status and static DOM
assertions do not cover Story reading order or workflow completion; an unvisited route or blank rendering is
**NOT VERIFIED**, not an axe pass.
A clean run means none of these patterns were found, not that the page is right.
An unavoidable exception is written as a comment `ui-pattern: allow <RULE> <reason of 8+ characters>` on the
finding's line or the line above; every escape is listed in the report. Report a real, specific reason and
show what the checker cannot measure; never use an exception to bypass a genuine violation without explanation.

### What P9 and H2 follow (the render forest)

P9 and H2 are judged on what the page renders, not on the flat list of elements in its files:

- **Ternary arms, early returns and conditions.** Arms of a ternary are alternatives whether they are single elements,
  components or fragments (`cond ? (<>..</>) : (<>..</>)`), also chained (`a ? X : b ? Y : Z`) and nested. So are the
  states of one function written as `if (..) return`, `else return`, `case x: return`, `default: return`, and sibling
  conditions on one expression with different literals (`tab === "a" && <A/>` next to `tab === "b" && <B/>`; also through
  `const isA = tab === "a"`). Exclusivity that is not written this way (a variable assigned in an `if`, a loose boolean)
  is not proven, so both count.
- **Conditional primary class.** `className={step === 0 ? "btn primary" : "btn"}` on several buttons, each with a
  different literal of the same expression, is at most one primary at a time. Literals of different expressions,
  `>=`, a variable instead of a literal, or one button that is always primary are not proven and count together.
- **Components.** A component used on the page (same file, or imported from under the app root) is expanded where it is
  used: a primary inside a component used in one ternary arm belongs to that arm, a component used twice counts twice,
  and one used in a `.map()` repeats. A component's early-return states are exclusive with the children passed through
  it. Another page's view is never expanded. The page's own view is mounted at the layout's `{children}` slot.
- **JSX in an attribute** (`render={() => <b/>}`, `actions={<b/>}`, `banner={<>..</>}`) is parsed. It renders where the
  receiving component renders the prop (`{actions}`, `{props.actions && ..}`, `{render()}` in that component's definition),
  so an `actions` prop that lands in a `<nav>` is chrome and a `footer` prop that lands in a dialog is that dialog's own
  state. Assumption: when the receiving component cannot be read (not found under the app root, or the prop is not rendered
  as `{name}` / `{props.name}`), the JSX counts at its host element, in the host's ternary arm, dialog or loop.
- **Chrome.** Only the app shell bar is chrome (`.shell-bar`, `role="banner"`, a page-level legacy top bar, `<nav>`, skip
  links): its buttons are not page actions. A `<header>` inside `<main>`, a section, an article, an aside, a form, a list
  item, a table or a dialog, or anywhere in what the page's own view renders, is page content, so a primary-styled button
  in it is counted and a plain action button in it still needs a primary on the page.
- **Notice buttons.** A notice's own recovery button (Dismiss, Try again) is not a page action: a read-only page whose
  only buttons are those passes with no primary. A notice here is an element with class `notice` or role `alert`/`status`
  that holds exactly one button and is not a form, section, article, main, aside or fieldset. A region with two or more
  buttons (Approve / Deny) is page content (checker 2026-12-05).
- **Selectors and disclosures** (`aria-selected`, `aria-pressed`, `aria-expanded`, `aria-checked`, `role` tab, switch,
  checkbox, radio, or a tab/toggle/chip/pill class) are not actions: they never need a primary, and they are not counted
  unless they are styled `.primary`. `aria-current` is not a selector (section 9), so a button with only `aria-current` is a
  plain action.
- **A conditional button in the app layout** (for example `{signedOut && <button className="primary">Sign in</button>}`
  in `App.jsx`) counts as page content on every page. A layout primary plus a view primary is two primaries; make the
  layout button secondary, or put it in an early-return state of the layout.
- **H2** walks the same tree in render order. Arms of one ternary and different early returns each start from the heading
  level before them, and what follows is judged from the lowest level any of them leaves. A skip inside a child component
  is reported at the component's own file and line.
- **C1 focus ring.** The ring is resolved from the CSS: the `--focus` token, or the `outline` / `outline-color` of the
  most specific `:focus-visible` rule that reaches each focusable element in the shell bar, with a `--focus` override
  scoped to the bar honoured. It is compared (3:1, non-text) with the bar's own background and, for content, with
  `--bg`, `--surface` and `--surface-2`, in light and dark. The shared ring is dark blue in the light theme and measures
  2.29:1 on the dark bar. When that shared token is what fails and the app does not override the ring on the bar, C1 is a
  **WARN** that names the token and the surface; the owner decides whether the shared token should change. When the app's
  own CSS sets the ring to something faint on the bar (for example `button:focus-visible { outline: 2px solid var(--brand-blue) }`, which also applies inside the bar),
  or a content ring fails, C1 is **DRIFT**. The usual fix is `.shell-bar :focus-visible { outline: 3px solid var(--on-box); outline-offset: 2px; }`.

Honest limits, still: the check is static. It does not compute colours beyond the tokens and the ring, and it does not see
markup built at run time (`innerHTML`, `createElement`), CSS-in-JS, or values set at run time (customer accent, skin). It does
not follow render helpers called as functions (`{renderRow()}`), components held in variables (`const C = cond ? A : B;
<C/>`, `{ a: A, b: B }[tab]`) or a prop used as a component; that markup counts once where it is written. A conditional
that is not written as one of the shapes above is not proven exclusive, so a state-dependent primary can be flagged although
only one renders (rewrite it as a ternary, an early return or a literal comparison, or write a `ui-pattern: allow` escape
with the reason).

### Checker changelog

- 2026-11-10 (weak spots A-H): fragments are nodes, so fragment arms, nested and chained ternaries and `else`/`case`/`default`
  returns are exclusive states; JSX in attributes is parsed; P9 and H2 follow components (same file and imported) to their use
  sites, so a component's primary counts once per use site and heading order runs through child components; sibling buttons
  with a conditional primary class on distinct literals of one expression are exclusive; only the shell bar is chrome and
  a disclosure is not an action; C1 checks the focus ring on the shell bar and on content surfaces. Documented, unchanged:
  layout-level conditional buttons count as page content; `aria-current` is not a selected state.
- 2026-11-10 (first release, #174): per-page rules P1-P11, H1-H3, T1-T3, A1-A3, V1, M1, C1, the allowlist and the mutation tests.
