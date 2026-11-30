# Final UI standard: spec and implementation guide

**Status:** agreed. The owner approved the mocks and this guide on 2026-11-29 (PR #762). Each implementation wave still needs the owner's go before it merges.
**Owner:** curtismu7. **Date:** 2026-11-29.
**Tier:** 2. Colleagues and customers use these labs, so these apply: spec first (this file), a failing test with every fix, the local gate, independent review of each diff, and merge only on the owner's go.

Written for: implementing agents (builders and reviewers) who have not seen the design conversation. Read all of section 1 before touching code. Sections 2 to 6 say exactly what to build. Section 7 lists the standards documents that change.

**Visual reference:** the mock pack (before/after pages), built from one stylesheet (`assets/final-ui.css` + `assets/icons.svg`). The after pages, stylesheet and brief are in `docs/final-ui-standard/` on this branch. The before screenshots are not committed (owner rule); they are in the owner's private review artifact. That stylesheet is the **normative reference for values**: when this text and the stylesheet disagree, the stylesheet wins, and you report the gap.

---

## 1. Contract

### Goal
Every lab tells one run as a story a room can follow: the chat asks, the flow shows each hop arrive and the decision land, and the raw evidence is one click away. Colour gets meaning back: red is the one primary action and deny, nothing else. Every status is a word plus a shape, and contrast is AA in both themes. Shared pieces change once in `shared/` and are re-vendored, never hand-edited in 119 labs.

### Owner decisions this standard encodes (2026-11-29, binding; do not re-litigate)
1. **Flow is an opt-in fifth evidence view**: Sequence | Movie reel | Topology | Tokens | **Flow**. Canonical default stays **Sequence**. A lab passes `defaultView="flow"` (or a controlled `view="flow"`) **only with the owner's go for that lab**.
2. **Packet: soft glow in token colours.** A solid dot carries the 3:1 contrast, with a 25% halo in the verdict colour (decoration only).
3. **Engine: `motion` (Framer Motion) in `shared/`**, version `motion@14.14.0` (MIT), used through `motion/react`. Vetted once here (section 4.6). Labs get it by vendoring, never by choosing their own version.
4. **Red = primary + deny only.** A selected tab, toggle, mode or chip is a neutral fill, a red underline and bold text. Red never fills a selection.
5. Already decided earlier and still binding:
   - **Rule 2 (2026-11-28): the simulation banner is gone.** The lab opens on the shared `mode-modal`, and the header's Mode control is the persistent indicator.
   - **Rule 30 (2026-11-29): one palette** (`standalone-ui.css` tokens only; PR #741 values).
   - The Agent-run page (`docs/ui-audit-2026-11-27/UI-STANDARD.md`) is the chassis.

### Acceptance criteria (each is a check; paste evidence in the PR)
1. **Tokens:** `shared/standalone-ui.css` defines every token marked NEW in section 2 in `:root`, and redefines it in both dark blocks where the value differs. `node scripts/check-ui-patterns.mjs` (T4) and `scripts/check-css.sh` pass on the shared sheet and on each migrated lab.
2. **Contrast:** `test/palette-contrast.test.mjs` (NEW, wave 1) parses `shared/standalone-ui.css` (`:root` and both dark blocks) and resolves `var()` and `color-mix()` with the checker's exported `resolveVars`/`tokenMaps`. It asserts a PAIRS table at AA (4.5:1 text, 3:1 UI) in both themes; the §2.3 numbers are informational. It **fails on any colour token that is in neither PAIRS nor EXEMPT**, and asserts that both dark blocks define the same values. A second test asserts that every token in `docs/final-ui-standard/assets/final-ui.css` resolves to the same value in the shared sheet, except an explicit mock-only allowlist.
3. **Selection:** no element with `aria-pressed="true"`, `aria-selected="true"` or `aria-current="page"` has a background equal to `--accent` or `--accent-gradient` in a rendered page. Checked by Playwright in `scripts/ui-walk.mjs` (NEW in wave 1), which ships with a fixture it must fail on. It checks `[aria-pressed=true]`, `[aria-selected=true]`, `[aria-current]`, `.active`, `.is-active` and `.selected` against the resolved `--accent`, `--accent-deep`, `--danger-text` and gradient stops; a background within ΔE<10 fails. Exactly one solid-red control is visible per view when idle: Send or Run.
4. **Status chips:** every `.chip[data-tone]` contains visible text (checker rule C2: an empty or icon-only chip fails). C2 is advisory; P7 is unchanged.
5. **Notices:**
   - Every message block is `.notice[data-tone]`.
   - `role="alert"` is used only with `data-tone="error"`.
   - No `border-left`/`border-right` wider than 1px anywhere in lab or shared CSS (checker rule S1, advisory). S1 ignores `isVendoredPath`, so vendored sheets are checked too; `VENDORED_DIRS` itself is not edited.
6. **Flow view** (shared `agent-run`), each its own test in `shared/agent-run/agent-run.test.jsx` or a new `FlowView.test.jsx`:
   - (a) The Flow chip renders only when `views` includes `"flow"`. The default view stays `"sequence"`.
   - (b) With `shown = k`, exactly arrows `1..k` are drawn (seen). Arrow `k` carries the tone of hop `k`'s verdict.
   - (c) Replay restarts from arrow 1. A new run (`runKey` change) restarts from arrow 1. A run that grows by one hop animates only the new arrow.
   - (d) After an animation ends or is cancelled, no inline style remains on any kit-owned path or box (style restore test against a fake diagram, as `hitl-mfa-lab-LAB` `arrowPlayer.test.js` does).
   - (e) `prefers-reduced-motion: reduce`: no packet is rendered, the end state shows at once, and Replay is hidden.
   - (f) Clicking a node opens the kit's box details with raw request and response, exactly as Topology does.
7. **Walkthrough controls:** the Flow view's control bar exposes Replay, Pause/Play, Prev, Next and Speed (0.5x, 1x, 2x), all keyboard operable with visible focus. This closes review-pack tension 12.
8. **Human beats never cover the flow:**
   - On the Agent run tab, consent, MFA code, PingID push, CIBA and Privilege approval render as a docked `.beat` card in the chat column's dock (new `beat` slot).
   - On lab-owned tabs they use FloatingDialog with `noBackdrop`.
   - A Playwright check clicks a flow node while a beat is open and the click lands.
9. **Header:**
   - At 1600px the shell bar is one row and at most 64px tall.
   - At 375px it is at most 64px, with nav and tools in a menu sheet.
   - Mode is a neutral segmented control (Mock | Real).
   - The control is named "Present" everywhere.
10. **Type:** no `font-size` below `0.8125rem` (13px) in shared or lab CSS, and no `px` font sizes in shared components (rem only). Checker rule T5, advisory. The enforced T2 (10px floor) stays until wave 5 retires it into T5.
11. **No caps on evidence:** no `max-height` on step detail, tool lists, passports or JSON panes (rule J1 extended). Only the chat transcript scrolls.
12. **Docs:** every document in section 7 marked UPDATE is updated in the same rollout, and every one marked RETIRE carries a "Superseded by" line at the top.

### Unhappy paths (each needs a test or a recorded browser check)
- **Zero hops** (before the first run): the Flow view shows its starter line ("The flow draws here, hop by hop, when the agent runs"), with no canvas errors.
- **A hop whose `from` or `to` is not a known actor:** the node is added at the end of the row with its raw id as the label. Never crash, never drop the hop silently.
- **A self-hop** (`from === to`, for example a gateway evaluating): no arrow. The node pulses and the step rail still lists it.
- **`verdict` unknown or missing:** neutral tone (info), and the verdict banner shows the raw word on a neutral card, never ALLOWED.
- **Hold never answered:** the beat card shows its countdown, then "Lapsed" (wait chip), and the flow stops amber. Replay is still allowed.
- **Edges not yet in the DOM** when the animation starts (a fresh run): the player waits up to 10 frames before skipping that arrow.
- **A box dragged mid-draw:** the arrow's length is re-read every frame. **Reset positions** cancels a running draw.
- **Very long names** (an agent "acting for Maximiliana Oyelaran-Featherstonehaugh", a 60-character tool name): wrap, never clip. Labels use `overflow-wrap:anywhere`.
- **50-hop run:** the step rail scrolls horizontally inside its own box, and the canvas fits the view (`fitView`).
- **Storage blocked** (private window): the chosen view and the speed fall back to defaults, with no errors.
- **Text size 200%** (TopMenu text-size control): nothing overlaps, and the shell bar wraps to the menu sheet.
- **Real mode with `hop.basis: "inferred"`:** the governance line says "Inferred by this lab", never "Ping checked".
- **An `@xyflow/react` upgrade changes the DOM:** a test pins the selectors the player uses (`.react-flow__edge[data-id]`, `path.react-flow__edge-path`). The upgrade PR must update the selectors and that test together.

### Out of scope
- Re-recording released videos (labs with videos update `take.py` only).
- AI-DEMO2.
- Real-mode behaviour changes.
- Tailwind, shadcn or Radix: rejected fleet-wide (section 8).
- A persistent MOCK/REAL chip beyond the header's Mode control (rule 2 decision).
- Changing the Sequence, Movie reel or Tokens views beyond tokens and type.

### Protected (must not break)
- Mock/Real switching and the 409 "Real is owner-gated" path.
- Story mode, Play for me and the parity tests.
- Vendored pins: every pin is updated with its file in the same commit.
- Box details, drag, zoom, `?box=` and Reset on every diagram.
- The mode modal.
- `JsonPane` full view (rule 24).
- No secrets or tenant values in public repos.

### Verification plan
- Per shared component: its vitest suite, plus the new tests above. Run on the Air (`air-test`). Fall back to local, one file at a time with `--testTimeout=60000`, and say so.
- Per lab: `npm test`, `npm run build`, `scripts/check-ui-standard.sh`, `check-css.sh` and `check-ui-patterns.mjs`. Then a Playwright walk at 1600x950 and 375x812, light and dark, with reduced motion, through the lab-proxy hostname where the lab runs behind it.
- Screenshots go in the PR description (or are listed by path when the CLI cannot upload). Never commit them.
- Independent `/code-review` of each diff (hand the reviewer the diff, not your summary).
- Merge only on the owner's go in the conversation.

---

## 2. Tokens (W1)

### 2.1 Where
`shared/standalone-ui.css`, the `:root` block and the two dark blocks (`@media (prefers-color-scheme: dark) :root:not([data-theme="light"])` and `:root[data-theme="dark"]`).

- The `--th-*` labs get the new names through `shared/th-bridge/th-bridge.css` (one-palette branch). Add matching aliases there: `--th-ok` maps to `--status-ok`, `--th-deny` to `--status-deny`, `--th-status-warning` to `--status-warn`, and `--th-status-info` to `--status-info`.
- Prerequisite: PR #741 (dark lift) and the three one-palette PRs are merged (owner go).

### 2.2 Token list (NEW marked; values light / dark)
| Token | Light | Dark | Role |
|---|---|---|---|
| `--link` NEW | `#12538d` | `#8fbcff` | All links. Add the base rule `a, a:visited { color: var(--link); text-decoration: underline; text-underline-offset: 2px }`. Visited links are never purple. |
| `--accent-line` NEW | `#d20e0f` | `#fca5a5` | Red used as a LINE: the selected underline, the active edge. Never `--accent` for a line in dark (2.3:1 fails). |
| `--hairline` NEW | `color-mix(in srgb, var(--muted) 28%, transparent)` | same formula | Decorative separators only. Never a control's only edge. |
| `--status-deny` NEW alias | `var(--danger-text)` | same | Deny text, strokes and packet. Deny never uses `--accent`. |
| `--ok-bg` NEW | `color-mix(in srgb, var(--status-ok) 8%, var(--surface))` | `color-mix(in srgb, var(--status-ok) 18%, var(--surface-2))` | Allow tint. Light 8% keeps ok text 4.8:1; dark: status 5.3, body 7.4 |
| `--warn-bg` NEW | `var(--surface-2)` | `var(--surface-2)` | Wait state (owner 2026-11-29, option A): the column's own surface with a 1px `--status-warn` edge. The amber edge, icon, chip and word carry "waiting", and no tint can go muddy. Amber text 5.2 light / 7.6 dark; muted 5.6 / 6.4 |
| `--info-bg` NEW | 10% mix of `--status-info` over `--surface` | 18% over `--surface-2` | Info tint. Dark: status 5.0, body 7.5 |
| `--deny-bg` NEW | `var(--accent-soft)` | `var(--accent-soft)` | Deny tint. A red mixed into navy turns violet (no-purple rule), so deny keeps the maroon. Dark: danger-text 8.7, body 12.7 |
| `--shell-edge` NEW | `transparent` | 18% `--on-box` | 1px line under the navy shell bar, so it separates from the navy page in dark |
| `--node-rest` NEW | `transparent` | 26% `--on-box` | Resting 1px ring on navy diagram boxes, so they stand off the dark canvas |
| `--flow-canvas` NEW | `var(--surface-2)` | `#102840` | Flow and Topology canvas |
| `--flow-beam-idle` NEW | 55% mix of `--muted` | same | Beam not reached yet |
| `--flow-beam-seen` NEW | `var(--status-info)` | same | Beams already walked |
| `--flow-glow` NEW | `25%` | same | Packet halo mix |
| `--on-box-line` NEW | `#fca5a5` | same | Selected underline on the dark shell bar (9.55:1 on `--box-dark`) |
| `--on-box-mock` / `--on-box-real` NEW | `#fcd38a` / `#9fe3b9` | same | Mode words on the shell bar (12.8 / 12.2 on `--box-dark`) |
| `--fs-xs` … `--fs-2xl` NEW | 0.8125 / 0.875 / 1 / 1.2 / 1.44 / 1.728 rem | — | Type scale, ratio 1.2. The floor is 0.8125rem. |
| `--w-regular` / `--w-semi` / `--w-bold` NEW | 400 / 600 / 700 | — | Only three weights |
| `--s-1` … `--s-7` NEW | 4 / 8 / 12 / 16 / 24 / 32 / 48 px | — | Spacing |
| `--r-sm` / `--r-md` / `--r-lg` / `--r-pill` NEW | 6 / 10 / 14 / 999 px | — | Radius |
| `--t-micro` / `--t-short` / `--t-long` NEW | 120 / 220 / 420 ms | — | Motion |
| `--ease-out` NEW | `cubic-bezier(0.2, 0.7, 0.2, 1)` | — | Motion |
| `--z-dock` / `--z-modal` / `--z-toast` / `--z-tip` NEW | 300 / 400 / 500 / 600 | — | Layers |
| `--control-bg` | unset in light (the button rule falls back to `--surface`; do not add a light value unless it equals light `--surface`) | `#3b4149` | Already in #741 |
| `--lh-body` / `--lh-tight` NEW | 1.55 / 1.2 | — | Line heights |
| `--shadow-1` NEW | `0 1px 2px var(--shadow-ink), 0 4px 16px color-mix(in srgb, var(--shadow-ink) 50%, transparent)` | same | The one soft shadow (floating panels, modals) |
| `--hop-ms` NEW | 650 | — | `useRevealedHops` pacing; arrow travel = min(0.9 s, 0.7 × hop) |

These do not change (PR #741 values): `--bg`, `--surface`, `--surface-2`, `--text`, `--text-body`, `--muted`, `--border`, `--accent`, `--accent-deep`, `--accent-soft`, `--focus`, `--danger-text`, `--status-ok`, `--status-warn`, `--status-info`, `--box-dark`, `--on-box`, `--font-primary` (Montserrat) and `--font-mono` (IBM Plex Mono).

### 2.3 Contrast pairs the test must assert (computed 2026-11-29 by `docs/final-ui-standard/research/contrast.mjs`, on #762)

Text pairs need 4.5:1; UI pairs (borders, rings, beams, the packet, focus) need 3:1. Status pairs below are on `--surface` unless a background is named.
| Pair | Light | Dark |
|---|---|---|
| body text on surface | 12.2 | 9.8 |
| muted on surface | 6.4 | 5.7 |
| link on surface | 7.9 | 6.5 |
| accent-line on surface | 5.5 | 6.7 |
| danger-text on surface | 7.8 | 6.7 |
| status ok | 5.4 | 7.0 |
| status warn | 5.9 | 6.8 |
| status info | 7.9 | 6.5 |
| ok text on ok-bg | ≥4.8 | ≥5.2 |
| text on control-bg (dark) | — | 10.0 |
| placeholder on control-bg (dark) | — | 4.6 |
| focus ring | 7.9 | 12.4 |
| border on surface | 6.4 | 5.7 |

**Rule: on a status tint, secondary text uses `--text-body`, never `--muted`.** Muted measures 4.31 to 4.47 on the dark tints. This applies to `.beat .kv dt`, `.notice .field-hint` and the like.

**Code highlight** (`.code .ln.hl`) mixes its tone at 16% over `--surface-2`, because wells are `--surface-2`. Text on it is at least 7.7, and JSON keys inside it use `--text-body`.

Added pairs (the test asserts these too):

| Pair | Kind | Light | Dark |
|---|---|---|---|
| status warn on `--surface-2` (the waiting card, option A) | text | 5.19 | 7.63 |
| muted on `--surface-2` | text | 5.59 | 6.40 |
| `--accent-line` on `--surface-2` | text | 4.83 | 7.50 |
| text and text-body on `--warn-bg`, `--info-bg` and `--deny-bg` | text | ≥ 7.4 | ≥ 7.4 |
| `--on-box-line` / `--on-box-mock` / `--on-box-real` on `--box-dark` | text | 9.55 / 12.8 / 12.2 | same |
| focus on `--box-dark` (`.shell-bar :focus-visible` uses `--on-box`) | UI | 17.7 | 17.7 |
| beams and packet (info / ok / warn / deny) on `--flow-canvas` | UI | 6.95 / 4.70 / 5.19 / 6.79 | 7.72 / 8.24 / 8.04 / 7.91 |
| on-accent on the gradient stops | text | 5.51 / 7.75 | same |

Known exemptions:
- Disabled controls.
- `--hairline`, which is decorative only.

### 2.4 Also fix in the shared sheet
- The top-level `.story__summary, .poison dl, .hashes, .kv { grid-template-columns: 1fr }` rule in `standalone-ui.css` (find it by selector, not line number) which forces every `.kv` into one column. Wrap it in `@media (max-width: 599px)`. Add a test.
- Add `::selection`, `caret-color: var(--accent-line)` and `scrollbar-color`, as in the mock stylesheet.
- Add `[hidden]{display:none}` as the **last** rule, with equal-specificity variants for `.seg`, `.notice`, `.card`, `.modal-scrim`, `.float`, `.pop`, `.sheet` and `.beat`. Component `display` values were beating the `hidden` attribute.
- The page `--focus` (dark blue in light) is 2.3:1 on the navy bar. This is **already on main** as `.shell-bar :focus-visible { outline: 3px solid var(--on-box) }`; keep it. The mock class `.shell` = shared `.shell-bar`.
- `.well` and anything that scrolls sideways needs `tabindex="0" role="region" aria-label="…"` (WCAG 2.1.1; axe `scrollable-region-focusable`). The shared JsonPane must render that.
- Story overlay (`shared/story/`): drop the hex fallbacks (`#e3002b`, `#1d232b`, `#ff2a2a`), read tokens and Montserrat, and replace the blinking red "Your turn" with an amber `.chip[data-tone=wait]` "Your turn". This is wave 4; replace every hex value in `overlay.js`, not only the three named.

---

## 3. Components in the shared sheet (W2, W3)

Exact markup and CSS are in the mock stylesheet, sections 5 to 13. Copy the rules, not the mock-only `.review` chrome. **Never vendor `final-ui.css` whole**; `.review*` rules are mock chrome and must not appear in `shared/` or a lab (`check-css.sh` fails on them, wave 1).

### 3.1 Buttons and selection (W2)
- `button.primary`: `--accent-gradient` with `--on-accent` text. **Exactly one per view**, and it is the action that moves the story forward (Send, Run). Inside `.evcol` there is none.
- Default button: `--control-bg` fill with a `--border` edge.
- `button.quiet`: text-style, using `--link`.
- `button.danger`: `--danger-text` on `--control-bg`, with a mixed edge.
- Disabled: `--surface-2` fill and `--muted` text. Use `aria-disabled="true"` plus `aria-describedby` with the reason, so the button stays focusable.
- **Selected state: change the `button[aria-selected="true"], button[aria-pressed="true"]` rule in `standalone-ui.css`** (`button[aria-selected="true"], button[aria-pressed="true"]` currently fills `--accent`) to:
  ```css
  button[aria-selected="true"], button[aria-pressed="true"] {
    background: var(--surface-2); color: var(--text); font-weight: var(--w-bold);
    box-shadow: inset 0 -3px 0 var(--accent-line); border-color: var(--text);
  }
  ```
  Apply the same pattern to the `.mode-toggle button[aria-pressed="true"]` rule, `.story__step[aria-pressed]`, top-menu nav `aria-current` (`--on-box-line` on the dark bar) and `agent-run.css`'s `.evcol` pressed chips (replace the `--accent-soft` tint plus bar with this neutral pattern).
- **Checker P10** (`scripts/check-ui-patterns.mjs`):
  - "a pressed or selected button must not have an accent background" (`--accent`, `--accent-deep`, `--accent-gradient`, a literal `#d20e0f`, or a `color-mix()` of `--accent`)
  - add `--accent-line`, `--link`, `--hairline`, `--status-deny`, `--on-box-line`, `--on-box-mock` and `--on-box-real` to `SHARED_TOKENS`
  - lint `shared/agent-run/agent-run.css` directly in a test. **Do not edit `VENDORED_DIRS`**: it applies to every rule, and `test/ui-patterns-agent-run-vendored.test.mjs` pins it.
  - "one primary per view" stays in **P9** (already enforced); P10 does not take it over.
- Touch targets: `min-height: 44px` for buttons and segmented items below 600px. Desktop minimum is 34 to 38px.

### 3.2 Status chip (W3)
`.chip[data-tone="ok|deny|wait|info|neutral"]`: a pill with the word, plus a CSS-drawn shape (dot for ok and info, square for deny, ring for wait). The shape plus the word carries the meaning; colour is reinforcement.

**Migration without breaking 113 labs:**
- `.chip` with no `data-tone` keeps today's mono code-tag look and is deprecated.
- Add `.code-tag` as its new name.
- Labs move off the old `.chip` wave by wave.

Retire these dialects as labs migrate: `.pill.yes|partial|no`, `.ro-chip[data-outcome]`, `.ev-pill`, `.story-chip`, `.dk-call-verdict`, `.wtt__chip`, `.jform__chip` (keep its layout, take the tones), and VerifyMark's chip (keep the component, take the tones).

### 3.3 Notices: one message vocabulary (W3)
`.notice[data-tone="error|warn|info|ok|empty"]`:
- a 1px full border in the tone colour, the tint background, an SVG icon, a bold title, one sentence, and an optional action button on the right
- no side stripes
- text in rem
- **Copy rule:** say what happened and what to do next ("Could not reach the lab server. Check the lab is running, then Retry.").
- **ARIA:** `role="alert"` only for error; `role="status"` for the others; empty has no role.
- Field errors are `.field-error` text under the field, linked by `aria-describedby`, with `aria-invalid="true"` on the input.

Replace these in labs: `app-error`, `field-error` (the restyle only), `ro-error`, `pgc-error`, `error`, `empty-state`, `ev-empty`.

Side stripes to remove (checker S1):
- in the shared sheet: `.banner` (deleted by rule 2), `.story`, `.story__say`, the FloatingDialog placeholder, the approval card, `.flow-now`, the return-link strip, `.ro-lane`, `.ro-error`, and JsonPane hot rows (use the tint plus a 1px edge)
- in labs: `privilege-gateway-client-LAB` (7), `privilege-demo-LAB` (3) and the others the checker lists

### 3.4 Verdict banner and Now line (W3)
- `.verdict[data-verdict="allow|deny|wait|none"]`: an SVG mark, a large word (ALLOWED, REFUSED, WAITING FOR APPROVAL, or the raw outcome word on `none`) and a one-line reason. It lives in `shared/agent-run/EvidenceColumn.jsx`.
- The **shared column owns an always-mounted `role="status"` line that announces the verdict** (closes tension 10). Labs delete their own late-mounting live regions.
- `.now` replaces `.agentcol__now` and the lab-local `.flow-now`: a 1px hairline box, a bold key word and plain text. Only held, done and stopped are announced (unchanged `nowLine.js`).

### 3.5 Cards, key-value, wells, code (W3)
- Move `.card`, `.card__head`, `.card-grid`, `.kv`, `.well` and `.code .ln(.hl[data-tone])` from the mock stylesheet into the shared sheet.
- **Never a card inside a card.** Raw request and response sit in a `.well`, not a nested card.
- `.code .ln.hl` marks the deciding line with the tone tint plus a 1px edge.
- `JsonPane` already takes `hot` keys. Its hot rows switch to the tint plus 1px edge (W3), and the Flow view passes `hot={["decision", "outcome", "error"]}` so the deciding line is lit.

### 3.6 Type (W7)
- rem only in shared components:
  - `floating-dialog.css`, `JsonPane.css`, `evidence/*`, `agent-run.css` and `diagram-kit.css` convert px font sizes to the `--fs-*` scale.
  - The 0.6875rem labels and 0.66rem verdict tags go to `--fs-xs`.
  - The 10px avatar initials stay inside a 34px circle at `--fs-xs`.
- Body text is 16px, and chat turns are `--fs-md`.
- Mono only for ids, code and JSON.
- No italics anywhere: replace run-observability's italic "missing" with `--muted` regular plus the word.

### 3.7 Caps (W7)
Remove these:
- agent-run tool list `132px`, step detail `380px`, footer `108px`
- the diagram-kit passport `max-height: 7.5rem`
- evidence `.sq-scroll` `72vh`
- privilege-gateway-client `820px`
- privilege-demo `420px`

The chat transcript is the only inner scroll region. The Sequence lane chart may scroll horizontally inside its own box. Extend checker rule J1 to every pane.

---

## 4. The Flow view (W6), canonical in `shared/agent-run`

### 4.1 Files
| File | Change |
|---|---|
| `shared/agent-run/FlowView.jsx` NEW | The view. Built on the diagram kit (ReactFlow) like `TopologyView.jsx`, plus the animation layer. |
| `shared/diagram-kit/animation/arrowPlayer.js` NEW | Move from `hitl-mfa-lab-LAB` PR #88 (`web/src/components/arrowPlayer.js`). Generalise the edge selector (section 4.3). |
| `shared/diagram-kit/animation/ArrowAnimation.jsx` NEW | Move from PR #88. Keep `animateFrom`, `travelSeconds` and `usePrefersReducedMotion`. |
| `shared/diagram-kit/animation/*.test.js(x)` NEW | Move the PR #88 tests, plus the new cases in section 1, item 6. |
| `shared/agent-run/EvidenceColumn.jsx` | `ALL` gains `"flow"`, `LABELS.flow = "Flow"`, and `STARTER.flow` = "The flow draws here, hop by hop, when the agent runs." `views` defaults to `["sequence","reel","topology","tokens"]` (Flow is **not** in the default list: opt-in). New props: `runKey`, `flowControls` (boolean, default true). The verdict status line moves here (3.4). |
| `shared/agent-run/useRevealedHops.js` | Add `stepBack()` and `stepForward()`, which pause and move `revealed` by one, to the returned object. `speed`, `setSpeed`, `toggle` and `replay` already exist. |
| `shared/agent-run/agent-run.css` | Flow canvas, node ring states, packet, badges and the control bar (rules from the mock stylesheet section 12). Tokens only. |
| `shared/agent-run/agent-run.sha256`, `diagram-kit.sha256` | Re-pin. |
| `shared/agent-run/README.md` | Document `views` including `"flow"`, `runKey`, `flowControls` and the beat slot (4.5). |

### 4.2 How the chat drives the flow
- `AgentColumn` sends a prompt and the lab's adapter produces `hops` (the `demo-hop/1` shape).
- `useRevealedHops({ hops, runKey, intervalMs: 650 })` paces them and returns `shown`.
- `EvidenceColumn` passes `hops`, `shown`, `runKey` and the hook's controls to `FlowView`.
- `FlowView` builds `steps = hops.slice(0, shown).filter(h => h.from !== h.to && h.verdict !== "skip")` and gives `ArrowAnimation` the `step` index of the newest drawable hop. The packet therefore leaves exactly when the chat's tool-call row for that hop appears.

Hold behaviour:
- The hook pauses at a `held` hop, the arrow to the approver marches amber, and the beat card docks in the chat.
- Answering the beat resumes the hook (the lab's existing human-beat endpoints).
- The new hops append, so `animateFrom` draws only the new arrows.

### 4.3 Animation rules (from PR #88, generalised)
- **Edge selector is a prop:** `edgeSelector(i)`. Topology and Flow use ids `h${hop.n}`, so `FlowView` passes `(i) => '.react-flow__edge[data-id="h' + steps[i].n + '"] path.react-flow__edge-path'`. Do the same for the box selector, `(id) => '[data-testid="tp-node-' + id + '"]'` (the Topology node test id in `TopologyView.jsx`). Speed: 0.5x / 1x / 2x set `intervalMs = 650 / factor`.
- **Tone of the newest arrow**, from `hop.verdict`:
  - `ok` → ok (`--status-ok`)
  - `deny` / `error` → deny (`--status-deny`)
  - `held` / `obligation` → wait (`--status-warn`)
  - anything else → info

  Earlier arrows use `--flow-beam-seen`.
- **Packet:** 16px dot in the tone colour, with a 1.5px `--surface` ring and a soft glow (`0 0 14px 4px color-mix(in srgb, <tone> var(--flow-glow), transparent)`).
- **Durations:**
  - arrow travel `min(0.9 s, 0.7 × speed)`, where speed is 650 ms by default, so about 0.46 s
  - node pulse: scale 1 → 1.06 → 1 over 420 ms through WAAPI, with no fill
  - ease: `easeInOut` for travel, `--ease-out` for the rest
- **Reduced motion** (live `matchMedia` listener): no packet and no draw-in. Arrows render in their end state, and Replay and the play controls are hidden (Prev and Next stay; they move the step detail).
- **Cleanup:** every inline style the player sets (`animation`, `stroke-dasharray`, `stroke-dashoffset`, `stroke`, `marker-end`) is removed on finish, cancel, a newer run, Reset positions and unmount. The test from section 1, item 6d proves this against a fake diagram.

### 4.4 Layout
- **Desktop:** actors in reading order along one row: agent, gateway, policy, tool/MCP, resource. Human and IdP actors go below their caller.
  - Use `lanes.js` order, then `fitView`.
  - Node boxes are `--box-dark` with `--on-box` text, 150px wide.
  - State is a 3px ring outside a 2px canvas gap: active info, then ok, deny or wait. The ring passes against the canvas in both themes (the audit's fix for rings on navy).
- **Below 600px:** a vertical layout (actors stacked top to bottom). Reuse ReactFlow with positions computed for a column.
- **Idle (not contacted) boxes** are dimmed by fill (`color-mix(in srgb, var(--box-dark) 70%, var(--flow-canvas))`) plus a dashed outline. **Never by opacity**: the text must keep full contrast, and the boxes are still clickable. After a run ends, keep status rings only on the deciding node and the end node.
- **Composition:** the canvas is `clamp(300px, 34vh, 360px)`, with the node row about 35% from the top. Return arcs use the space above, and human actors sit below. Hop numbers are drawn by the kit's `EdgeLabels` (`placeLabels`), never a new placer; they never overlap a box or an earlier label (the mock's `clearOf` is the mock's own version of that rule).
- **Under the canvas:** the step rail sits directly below the flow, then **one** detail card with a `Hop | Box` switch. Clicking a node switches it to Box, so two cards never stack. For return hops, the two wells are labelled "Received" and "Passed on".
- Under the canvas, reuse the **reel strip** as the numbered step rail (the current step gets the neutral pressed style) and `StepDetailPanel` with `JsonPane hot`.

### 4.5 Human beats dock in the chat (W4)
- `AgentColumn` gains a **`beat` slot**: a node rendered inside `.dock`, above the Now line and the composer, as `.beat` (the warn tint, a 1px warn border, a title and the actions). **The layout that makes this work:**
  - At 900px and wider, `.agentcol` is `position: sticky; top: var(--s-4); max-height: calc(100dvh - 2*var(--s-4))`, and only `.turns` scrolls. Never `overflow:hidden` on the column: it broke the sticky dock in the first mock.
  - Below 900px, the evidence column comes first (`order:-1`) and `.dock` sticks to the bottom of the screen, so the request, the beat and the flow share one phone screen.
  - Starter prompts collapse to one row after the first run.
- Labs pass their consent, MFA, push, CIBA and Privilege UIs into it on the Agent run tab, instead of opening FloatingDialog modals.
- Focus:
  - Moves into the beat when it appears.
  - Phase changes keep the same container (no re-key), so focus is never lost (fixes the approval desk's known gap).
  - Back to the composer when the beat closes.
- On lab-owned tabs (for example `hitl-mfa-lab-LAB` Transfer gate), open the same content in `FloatingDialog` with `noBackdrop` (it docks at the right edge, as today).
- **True modals** (backdrop, focus trap, scroll lock) only for:
  - the mode modal (rule 2)
  - a destructive confirm ("Reset the lab?": Cancel takes the default focus, the danger button is second)
- Help stays a non-blocking floating panel.

### 4.6 Dependency vetting: `motion@14.14.0`
- **Why:** owner decision 3. It gives springs and gestures for later work. The player itself uses only `animate(from, to, {onUpdate, onComplete})`.
- **Licence:** MIT.
- **Maintained:** by the Framer Motion author; last publish 2026-11-13.
- **Deps it pulls:** `framer-motion`, `motion-dom`, `motion-utils`, `tslib`.
- **React 18 compatible:** yes, verified in `hitl-mfa-lab-LAB` PR #88.
- **Advisories:** `npm audit --omit=dev` 0.
- **Where it lives:** pin it as an exact version in each lab's `web/package.json` together with the vendored `diagram-kit/animation`. NEW in wave 2: `scripts/check-ui-standard.sh` checks `"motion": "14.14.0"` exactly (no `^` or `~`), that the lockfile resolves 14.14.0, and that there is no `framer-motion` dependency or import outside `diagram-kit/animation/`.

---

## 5. Header and mode (W5), shared `top-menu`

- **Class mapping:** the mock's `.shell` is the shared `.shell-bar`; put the container query on `.shell-bar`.
- **Sizing by container query on the bar** (`container: shell / inline-size`), not viewport media queries, so a preview frame and the live bar agree. Measured in the mock: 56px at 1600 and at 900 (the Present and Shelf labels become visually hidden below 1200px), and at most 64px at 375.
- **One row from 900px up:**
  - brand: logo plus lab name
  - nav: tabs with `aria-current="page"` and the neutral selected style on the dark bar (`--on-box-line` underline)
  - tools on the right:
    - Mode segmented control: Mock | Real (Real shows a lock and "owner only" when not configured, and keeps the 409 behaviour)
    - **Present**
    - Help
    - **View** menu: theme System/Light/Dark and text size, in one menu (today they are separate controls)
    - Shelf: a link with the external icon
- **Below 600px:** brand plus a Menu button that opens a sheet with nav and tools.
- **Height:** at most 64px at both widths. Today it is 101-115px at 1600 and 258-288px at 375.
- **Gradient rule:** the 3px gradient rule under the bar stays (brand), but **not** under each control.
- **Owner approval:** the top-menu layout was approved on 2026-11-12. This change is the owner's 2026-11-29 approval of the mock, recorded here.
- **Mode modal:** unchanged component (`shared/mode-modal`). Restyle only:
  - the word MOCK or REAL in the `.mode-chip` style
  - two short sentences
  - "Got it" as the one button, not red, because it is not the story's primary action

---

## 6. Rollout (W11), in waves, with the owner's go per wave

| Wave | What | Where | Gate |
|---|---|---|---|
| 0 | #741 is merged. Merge #758 (one-palette spec + th-bridge), #759 (rule T4), #760 (`revendor-all`, `colour-census`, `rollout-palette`) and pilot privilege-demo-LAB #47 | meta repo plus privilege-demo-LAB | Owner go |
| 1 | Shared-sheet CSS only: tokens (W1), selection and P10 (W2), the CSS of chips, notices, the verdict banner and cards (W3), the `.kv` fix; new advisory rules S1, T5 and C2. **Not** the verdict JSX, `.evcol` chips, JsonPane or the story overlay. | Exactly: `shared/standalone-ui.css`; `scripts/check-ui-patterns.mjs`; `scripts/check-css.sh`; `scripts/check-ui-standard.sh`; `scripts/ui-walk.mjs` (NEW); `test/*.test.mjs` | The wave 1 hard gates (§6a) green; review |
| 2 | W6 Flow view, W4 beat slot, W7 type and caps, the verdict JSX and always-mounted status line, `.evcol` chips, the JsonPane region and hot rows, the J1 extension, the `motion` version check | Everything under `shared/agent-run/`, `shared/evidence/`, `shared/diagram-kit/` (plus NEW `animation/`), `shared/json/`, `shared/floating-dialog/`, with their pins and READMEs; the `agent-ui-mocks/web` test harness (a byte-for-byte copy of `shared/`, never edited by hand, with `src/diagram-kit/**/*.test.js*` added to its vitest include and `motion` pinned at exactly 14.14.0) | Component tests (§1 item 6, 7, 8, 10, 11 and every unhappy path); a Playwright walk of `agent-ui-mocks`, including the badge-overlap check (`[data-testid^=dk-label-]` vs `.react-flow__node`, at 1600 and 375) |
| 3 | Pilot labs: `hitl-mfa-lab-LAB` (runner pattern: replace PR #88's lab-local copy with the shared one) and `customer-agent-LAB` (chat pattern; wire its own Topology to the shared `shown` so it reveals hop by hop) | 2 labs | Full section 1 checks in a browser, light and dark, 1600 and 375 |
| 4 | W5 header (top-menu) and the story overlay | `shared/top-menu/`, `shared/story/` (every hex value in `overlay.js`); then 112 labs vendor top-menu | `scripts/revendor-all.mjs` and `rollout-palette.mjs` (one-palette branch), in batches of 5 |
| 5 | Lab-owned CSS cleanup: messages, chips, side stripes, caps and `--th-*` palettes through th-bridge, from the conformance queue | Each lab | Checker rules S1, T5, C2 and J1 move from advisory to enforced after the wave |

Every wave:
- one worktree and branch per repo
- explicit staging
- no AI attribution
- the `curtismu7` account
- the meta-repo pin PR after each lab merges, **on the owner's go**
- one PR per repo per wave, titled `final-ui wave N: …`

### 6a. Hard gates built in wave 1 (so later waves cannot drift)
1. **`test/palette-contrast.test.mjs`** (NEW). As acceptance criterion 2: PAIRS at AA in both themes; any unpaired, unexempted colour token fails; both dark blocks equal; mock-to-shared token parity.
2. **`test/ui-patterns-final-ui.test.mjs`** (NEW). One pass and one fail fixture per rule:
   - S1: a side border over 1px is DRIFT, including under a folder named `agent-run`.
   - T5: text under 13px is DRIFT, and so is a px `font-size` in a `shared/` component.
   - C2: an empty or icon-only `.chip[data-tone]` is DRIFT.
   - P10: a selected button on the accent family is DRIFT; the neutral pattern with `--accent-line` passes.
   - It also asserts that S1, T5 and C2 are in `ADVISORY_RULES`, and that T2, P7 and P9 are unchanged.
3. **`test/ui-patterns-mutation.test.mjs`** (extend). One mutation case each for S1, T5, C2 and P10.
4. **`test/ui-patterns-agent-run-vendored.test.mjs`** stays green, plus an assertion that `VENDORED_DIRS` equals today's set, so nobody quietly drops a folder.
5. **`test/standalone-ui-structure.test.mjs`** (NEW). Asserts:
   - the `.kv` rule is inside `@media (max-width: 599px)`
   - `[hidden]` is the last rule, with its variants
   - the selected-state rule has no accent background
   - `.shell-bar :focus-visible` still uses `--on-box`
   - there is no `.review` selector
6. **`scripts/ui-walk.mjs`** (NEW). Playwright, run from the scratchpad (never a repo dependency). Per cell it emits JSON: url, build sha, width, theme, reduced motion, console errors, axe count, screenshot path. It fails on:
   - a selected element in the accent family
   - more than one red control per idle view
   - an axe serious finding
   - a console error

   It ships with `test/fixtures/ui-walk-bad.html`, which it must fail on. Its `--compare` mode compares a mock page with the branch build at the same width and theme: `.shell-bar` height, `button.primary`, the selected button, each `.chip[data-tone]`, `.notice` and `.verdict`.
7. **`scripts/check-pins.sh`** (NEW, report-only in wave 1). A lab's `<pkg>.sha256` must equal `shared/<pkg>/<pkg>.sha256` at **some** commit in the meta repo's history. This catches a lab that edits a vendored file and re-hashes it.
8. **Allowlist-shrink guard** (NEW CI step and `scripts/check-allowlist-shrink.sh`). CI fails if `scripts/ui-pattern-converted.txt` loses a line compared with the base branch, unless the PR body says `Owner go: allowlist removal`.
9. **`check-css.sh`** (extend). Fails on any reference to `final-ui.css`, `.review` or `review__` in `shared/` or in lab CSS.
10. **Expected red, recorded in the PR (not a test).** Changing a vendored shared file makes V1, `check-ui-standard.sh` and each lab's CI fail until the labs are re-vendored. List those as expected, with the `main` baseline run beside them. Never "fix" them by re-vendoring outside the wave's batch.

---

## 7. Standards documents: what happens to each (audit 2026-11-29; newer wins)

Where things live: `th-bridge` and the one-palette spec are on PR #758; rule T4 on #759; `revendor-all.mjs`, `colour-census.mjs` and `rollout-palette.mjs` on #760; `scripts/ui-walk.mjs` is NEW in wave 1; everything else is on `main`. The Agent-run standard is `docs/ui-audit-2026-11-27/UI-STANDARD.md`.

| Document | Verdict | Exact change |
|---|---|---|
| `~/Development/STANDALONE-RULES.md` | UPDATE | Rule 30: #741 is merged; the rest of one-palette is on #758, #759 and #760. Add rule 31, "Flow and colour meaning": red is primary and deny only; status is a word plus a shape; human beats never cover the flow; the Flow view is opt-in with `motion` from shared. |
| `STANDALONE-RULES-FOR-AGENTS.md` (11-03) | RETIRE | It claims to win, but carries the `ping-sandbox` org and no rules 19 to 30. Add "Superseded by STANDALONE-RULES.md". |
| `STANDALONE-STANDARD.md` (11-11) | UPDATE | §6 banner becomes the mode modal; the palette list gets the rule-30 values; the §12 URL changes. |
| `STANDALONE-CSS-STANDARD.md` (11-11) | UPDATE | Dark surface `#1b3450`; add `--control-bg`, the new tokens and the type scale; replace "Prefer auto-fit" (UI-RELAYOUT wins); §7 motion adds the `motion` rule and the durations. |
| `STANDALONE-README-STANDARD.md` (10-31) | UPDATE | "the simulation banner" becomes "the mode modal's line". |
| `shared/STANDALONE-UI-PATTERNS.md` (11-29) | UPDATE (core) | §2 and P2: mode modal, not banner. §7 chips: section 3.2. New §: notices (3.3). §8b/§8f: active edge uses `--accent-line` and verdict tones. New §: Flow view (section 4). Adopt P12 header order and P13 empty state from the proposal mock. Rules P10, S1, T5, C2 and J1 as above. |
| `shared/ui-standard-mock.html` (11-16) | REPLACE | With the approved mock pack (`docs/final-ui-standard/`). |
| `shared/ui-standard-proposal-mock.html`, `docs/ui-audit-2026-11-27/REPORT.md` | UPDATE | Mark P12 and P13 adopted. P14 (claim banner) is dead under rule 2. |
| `shared/DEMO-STANDARD-MOCKS.md` and mocks a to d | SUPERSEDED | "Interaction reference only; build from `shared/agent-run`". |
| Old component mocks (`top-menu-mock`, `diagram-standard-mock`, `phone-standard-mock`, `device-diagram-color-mock`) | UPDATE | Palette via #741, plus the selection pattern. |
| `docs/ui-audit-2026-11-27/UI-STANDARD.md` | UPDATE (chassis) | §1 banner becomes the mode modal; add Flow as an opt-in fifth view; the chat-drives-flow contract (4.2); the verdict status line; the beat slot. |
| `docs/AGENT-RUN-ADOPTION-GUIDE.md` | UPDATE | L4 "PR #724 not merged" is stale; L73 and L82 banner lines go; §13 gets `--control-bg`, `--accent-line`, the new selection pattern and the 13px floor. |
| `docs/ui-audit-2026-11-27/AGENT-TAB-ROLLOUT-PLAN.md` | UPDATE | L52 "default route unchanged" is superseded: "Agent run" is the default tab (owner, 11-28). |
| `UI-RELAYOUT-PATTERN.md` | UPDATE | The `.step-num` recipe uses tokens (no `#fff`); max-width stays 2200px. |
| `shared/agent-run/README.md`, `shared/diagram-kit/README.md` | UPDATE | New props, the Flow view, the animation folder, the beat slot. |
| One-palette spec (`docs/specs/2026-11-29-one-palette.md`) | UPDATE | Bring `agent-run` into scope (rule 30 says "every app"). |
| `scripts/check-ui-patterns.mjs`, `scripts/check-css.sh` | UPDATE | P2, P10, T4, plus new S1, T5, C2 and J1. `check-css.sh` must fail lab-defined `--bg`/`--surface*` (rule 30) and stop accepting any `--x: #hex` line. |
| `standalone-demo` skill summary (`~/.claude/skills/standalone-demo/SKILL.md`) | UPDATE | "simulation banner first on every page" becomes the mode modal; add the red and selection rule and the Flow view. |
| `FLEET-STANDARDS-SWEEP-2026-11-18.md`, `HANDOFF-ui-pattern-check-2026-11-10.md`, `HANDOFF-2026-11-24-header-sweep.md`, `HANDOFF-2026-11-10-ping-ui-waves.md`, `NOTE-FOR-SHARED-CSS-OWNER-2026-10-31.md`, `docs/ui-check-baseline-2026-11-10.md` | RETIRE | History only. Add a "Superseded by" line. |
| `header-standard-mock.html`, `docs/specs/2026-11-24-header-standard.md`, `docs/specs/2026-11-28-agent-run-*`, `shared/diagram-kit/README.md` (box expand) | USE | Unchanged |

**Minimum reading set for an implementing agent:**
1. this file
2. the mock pack
3. `STANDALONE-RULES.md` (rules 2, 5, 17, 19, 24, 30)
4. `shared/STANDALONE-UI-PATTERNS.md`
5. `UI-STANDARD.md`, the adoption guide and `shared/agent-run/README.md`
6. the one-palette spec and the th-bridge README
7. the mode-modal spec
8. the gates (`check-ui-patterns.mjs`, `check-css.sh`, `check-ui-standard.sh`, `check-top-menu.sh`)

---

## 8. What was considered and why (scoring summary)

Criteria (owner may re-weight): Simplicity ×2, Detail ×2, Colour contrast ×2, Learnability ×2, Standards fit ×1, Fleet cost ×1, Presenter fit ×1, Honesty ×1 (max 60).

| Proposal | Score | Verdict |
|---|---|---|
| Agent-run UI (shared `agent-run`, review pack 11-29) | 46 | **Chassis.** Keep the two-column chat-left frame, verdict words, Now line, busy-means-busy, accessible disabled Send, spoiler rule and evidence starter. Fix the 12 known tensions as listed in section 4 and the review pack. |
| Animated diagram layer (PR #88 plus the walkthrough mock) | 45 | **The new Flow view.** Moved into shared, chat-driven, opt-in (section 4). |
| Impeccable trials (customer-agent, hitl, 11-29) | 44 | **Adopt as standard changes, not lab polish.** Stale-evidence guard into `EvidenceColumn`; quiet (now neutral) selection fleet-wide; border instead of side stripe; 44px targets below 600px. Reject `.intro` at 110ch, and reject committing `PRODUCT.md` and `.impeccable/` into labs. |
| shadcn Approval desk (PR #87) | 36 | **Reject the stack** (Tailwind, shadcn and Radix in 119 labs; no raw evidence). **Adapt** its stepper (Request → Policy → Human → Receipt → Executed) as plain CSS inside the beat card, and its receipt countdown with misuse buttons as lab content. |
| Hallmark (Nutlope/hallmark v2.0.0, 2026-10-21, MIT; Tool Nerd 2026-11-05: Hallmark 95, Impeccable 92) | n/a | **Adopted rules:** accent under 5%, word plus shape, 120/220/420ms motion state not decoration, three weights, the 13px floor, no eyebrows or tracked capitals, hairline before card, four data states. **Not adopted:** no-glow (owner chose the soft glow). A comparison page is in the mock pack. Do not install it into lab repos; if used, run it on a scratch copy only. |
| Impeccable update | n/a | Installed v4.1.1 (2026-08-14); latest v4.12.0 (2026-11-28). Updating is worth it for app-screen and motion review, but only with `DO_NOT_TRACK=1`, no login, and reports off. |
