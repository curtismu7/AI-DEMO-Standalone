> **Current standard (owner, 2026-12-08):** every lab opens on the **Console**; **Show details** opens **Agent + Evidence** (`docs/specs/2026-12-08-console-then-details.md`). Where this page says otherwise about layout, the standard wins.

# Top menu standard: one header bar for every lab

**Status:** agreed. The owner approved this standard on 2026-12-06 ("Top Menu standard looks great add it"), with all eight
recommendations in §6. It is criterion 28 of the final UI standard.
**Owner:** approved 2026-12-06; the answers are in §6.
**Extends:** `docs/specs/2026-11-29-final-ui-standard.md` §5 ("Header and mode"). Where they differ, this catalogue
wins (standard §5).
**Audit:** `docs/specs/2026-12-06-top-menu-audit.md` (127 labs, per-lab table, variant counts, real screenshots).
**Mock:** `docs/final-ui-standard/after-top-menu-2026-12-06.html`.

## 1. Goal

The owner (2026-12-06): the header bar differs across labs (different light/dark icons, formatting, control types and
places). There is to be **one** header that every lab follows, down to each control's type, written into the standard
and checked in the sweep.

Today, of the 112 labs that render the shared `TopMenu`, 76 still run a pre-final copy (Mode as a red `<select>`, a
second row with Theme and Text size selects), 34 run the final one, and 2 run edited copies. Even the 34 differ:
nav on the left or on the right, nav tabs plain, outlined or red-filled, the Shelf red or neutral, Demo | Story in
`extra` or in `children`, lab-made Vertical and Mode copies in the sheet, and 1 to 58 lab CSS rules on the bar.
The cause is not only drift: TopMenu itself lacks props for Demo | Story, the nav, Return, and a sheet that carries
every control, so labs fill the gaps by hand.

## 2. The bar at a glance

```
[logo] Lab name   Tab  Tab  Tab  Tab            Mode  Demo|Story  Present  Talk track  Reset  [extra]  (?)  (◐)  [Sign in]  Back to X  Shelf  [≡]
└──── brand ────┘ └──────── nav ────────┘       └───────────────────────────── tools, right-aligned, one row ───────────────────────────────┘
```

- **Three regions, in this order:** brand, nav (left, with the brand, as §5 says), tools (right). One row from 600px
  up. Nothing wraps; when it does not fit, things collapse in the fixed order of §4.
- **The tools are always in the order of the catalogue (§3, rows T1 to T12).** A lab omits a control it does not have;
  the rest never move.
- **The shared kit draws the whole bar** (owner question Q7): a new `ShellBar` in `shared/top-menu` renders brand,
  nav and tools; `TopMenu` stays as the tools part so labs migrate one step at a time.

## 3. Catalogue: one entry per control

Common to every control:
- **Tokens only.** The bar is `--box-dark` in both themes; controls on it use `--on-box`, `--on-box-line` and
  `color-mix(in srgb, var(--on-box) N%, transparent)` exactly as `shared/standalone-ui.css` (§5 shell block) and
  `docs/final-ui-standard/assets/final-ui.css` define them. So **the bar looks the same in light and dark**; only the
  View popover and the phone sheet (page-coloured panels, `--surface`, `--text`) change with the theme.
- **Selected** = `aria-pressed="true"` (or `aria-current="page"` for a tab): neutral fill 16% `--on-box`, an inset
  3px `--on-box-line` underline, bold text. **Never red.** The only red in the bar is the brand's logo mark and the 3px
  gradient rule under it; no control is red, since the bar has no primary action (the page's Send or Run is the one red
  control, criterion 3).
- **Sizes:** buttons 36px high from a 600px bar up (`.tbtn`), segmented buttons 32px; 44px targets in the phone sheet.
- **Focus:** `--on-box` outline on the bar (`.shell-bar :focus-visible`), the page focus ring in the panels.
- **Icons** come from `docs/final-ui-standard/assets/icons.svg` (24px grid, stroke 1.75, `currentColor`), drawn by
  TopMenu inline from the same paths. One missing icon is added: `i-talk` (the speech bubble TopMenu already draws).
- **"Squeeze" label** = a visible label that becomes visually hidden (still the accessible name) at 600 to 1299px, or earlier through the overflow guard (§4).
- **Tooltips** (`title`) repeat the name and add the shortcut where there is one.

Breakpoints are the **bar's** width (container query `shell` on `.shell-bar`), not the viewport.

### B1. Brand

| | |
|---|---|
| When | Every lab. |
| Type | Link (`a.shell-brand`, to the lab's first tab). |
| Label | Logo mark (`.brand-mark`, 2 to 4 letters, `--accent` fill) + the lab's name (`.shell-brand__name`). No tagline in the bar. |
| Position | First, left. |
| States | None. |
| Keyboard/ARIA | A link; the name is its text. |
| Look | `--on-box` text, weight bold, `--fs-md`. Same in both themes. |
| 1600 / 1100 / 900 / 600 / 375 | Full name / full / ellipsis after 22ch / ellipsis after 18ch / ellipsis after 16ch (full name in `title`). Never wraps (aeroguard wraps to two lines today). |
| Test id | `shell-brand` |
| Prop | `ShellBar brand={{ mark, name, href }}` |
| Not allowed | A mode chip beside the brand (MOCK/REAL; see Q5), a tagline, a VerifyMark (Q5), a second logo. |

### N1. Nav tabs

| | |
|---|---|
| When | Every lab with more than one page. A one-page lab passes none. |
| Type | Links in a `nav` (`aria-label="Lab sections"`), the current one `aria-current="page"`. Not `role="tablist"` (they change the page, they do not swap a panel in place). |
| Label | The page's name, sentence case, at most 3 words ("Agent run", "Transfer gate", "Diagram"). |
| Position | Left, straight after the brand (§5). **Never** in the tool row and never after the tools. |
| States | Current (neutral fill + `--on-box-line` underline + bold), hover (8% fill), focus. Never a red fill, never an outlined pill. |
| Look | Plain text `color-mix(--on-box 78%)`, current `--on-box`. Same in both themes. |
| 1600 / 1100 / 900 / 600 / 375 | In the bar / in the bar, tighter padding (8px) / in the bar if it fits after §4 steps 1 to 3, otherwise **in the sheet** with the Menu button (the overflow guard; the mock's four-tab lab moves at 900) / sheet / sheet. |
| Test id | `nav-<id>` on each link; the sheet copy `sheet-nav-<id>`. |
| Prop | `ShellBar nav={{ items: [{ id, label, href? }], current, onSelect }}`. Replaces passing the nav as `TopMenu` children. |
| Not allowed | A "Talk track" tab when the lab has the Talk track toggle (Q4); a tab that is a tool (Present, Story); icons in tabs. |

### T1. Mode (Mock | Real)

| | |
|---|---|
| When | Every lab with a real call (§5 "Real is only for a real call"). A lab without one omits it (Mock only). |
| Type | **Segmented control**, two buttons. Never a select, never a toggle switch, never a second lab control (`ModeToggle`). |
| Label | "Mock", "Real". Locked Real: "Real" + `i-lock`. |
| Position | T1, the first tool. |
| States | Pressed (neutral fill + underline). **Locked**: Real `aria-disabled="true"`, `i-lock`, tooltip = `mode.realHint` ("Real is not configured. Mock keeps working."), click does nothing, the 409 behaviour stays. Both segments readable locked and unlocked in both themes (§5 note). |
| Keyboard/ARIA | `role="group" aria-label="Mode"`, buttons `aria-pressed`. Tab to each segment, Space/Enter chooses. |
| Look | §5 shell block: group 8% fill and 30% border, unpressed segment transparent. |
| 1600 / 1100 / 900 / 600 / 375 | In the bar whenever it fits after §4 steps 1 to 3; under the phone/overflow layout its identical controlled selector is first in the sheet after nav. At 375 the segments are 8px padded. **Superseded 2026-12-07:** Mode no longer stays alone in a phone bar whose other controls moved to the sheet. |
| Test id | `mode-seg`, `mode-mock`, `mode-real`; sheet copies `sheet-mode-seg`, `sheet-mode-mock`, `sheet-mode-real` |
| Prop | `mode={{ value, onChange, realAvailable, realHint, realHintAlways }}` (unchanged) |

### T2. Demo | Story

| | |
|---|---|
| When | Labs with a Story (shared `story`). |
| Type | **Segmented control**, two buttons. |
| Label | "Demo", "Story". |
| Position | T2, after Mode. |
| States | Pressed. While a take or "Play for me" runs: both `aria-disabled` with the reason in the tooltip. |
| Keyboard/ARIA | `role="group" aria-label="Demo or Story"` (**not** "View": `StoryToggle` uses "View" today, which collides with the View menu's name). |
| 1600 / 1100 / 900 / 600 / 375 | Segmented / segmented / **one "Story" toggle button** (`aria-pressed`, the Demo segment hidden; as in the full-app mock) / Story toggle / in the sheet as a segmented control. |
| Test id | `story-toggle`, `story-toggle-demo`, `story-toggle-story` (unchanged) |
| Prop | **New** `demoStory={{ value, onChange, disabledReason? }}`, wired with `useStoryView(prefix)` from `shared/story` (it remembers the choice and announces `story:view`). TopMenu draws the control itself, in the bar and in the sheet. Labs stop putting `StoryToggle` in `extra` or `children`. |

### T3. Present

| | |
|---|---|
| When | Labs with a presenter mode. |
| Type | **Toggle button** (`aria-pressed`). |
| Label | "Present"; pressed: "Exit present". Never "Presenter" or "Present (P)" as the label; the tooltip says "Present (P)". |
| Icon | `i-play` |
| Position | T3. |
| Keyboard/ARIA | `aria-keyshortcuts="P"`; Esc leaves present. |
| 1600 / 1100 / 900 / 600 / 375 | Icon + label / icon (squeeze) / icon / icon / in the sheet with its label. |
| Test id | `presenter` (unchanged) |
| Prop | `present={{ active, onToggle }}` (unchanged) |

### T4. Talk track

| | |
|---|---|
| When | Labs with a presenter script. |
| Type | **Toggle button**; opens and closes the shared `TalkTrackDialog` (floating, can pop out). |
| Label | "Talk track". |
| Icon | `i-talk` (new in the sprite). |
| Position | T4. |
| 1600 / 1100 / 900 / 600 / 375 | Icon + label / icon / icon / icon / sheet. |
| Test id | `talk-track-toggle` (unchanged) |
| Prop | `talkTrack={{ active, onToggle }}` (unchanged). Q4: no "Talk track" nav tab beside it. |

### T5. Reset

| | |
|---|---|
| When | Labs whose state can be reset. |
| Type | **Button** that opens the "Reset the lab?" confirm (a true modal). Not a toggle. Not red. |
| Label | "Reset"; accessible name "Reset the lab". |
| Icon | `i-replay` (the sprite's; TopMenu's own reset path is retired). |
| Position | T5, last of the presenting actions. |
| 1600 / 1100 / 900 / 600 / 375 | Icon + label / icon / icon / icon / sheet. |
| Test id | `reset` (unchanged) |
| Prop | `onReset` (unchanged) |

### T6. Lab extra (at most one)

| | |
|---|---|
| When | Only for a control on the allowlist below. |
| Type | `.tbtn` (button or link) or a labelled `.seg`; never a native `<select>` in the bar, never red, never an icon-only control without a label in the sheet. |
| Position | T6, between Reset and Help. |
| 1600 / 1100 / 900 / 600 / 375 | Label / squeeze / icon / icon / sheet (TopMenu repeats it in the sheet from `extra.sheet`). |
| Test id | the lab's own, prefixed `extra-`. |
| Prop | `extra={{ node, sheet }}` (shape change: today `extra` is any node and is missing from the sheet). |
| Allowlist | **Workspace switch** (pingone-LAB, pingfederate-LAB, aeroguard): it changes what the whole lab talks to. Nothing else today. |
| Moves out of the bar | Speed select (cedar-act-sub, pf-array-claims, pf-privilege-obo) to the view's walk-through controls (beside Prev/Next, as the Movie reel does); Quick checks / Quick Config (airguard, customer-agent) to the page; mcp-discovery's view switch to the page; privilege-a2a's Setup link into the locked Real tooltip and the mode modal; idjag-runner's runtime URL into About; `ModeToggle` (rate-limit, salesforce) deleted (T1 is the one mode control). |

### T7. Help menu

| | |
|---|---|
| When | Every lab. |
| Type | **Menu button** (icon) that opens a menu (Q3). Today an icon button that opens Help directly. |
| Items | "Help for this lab" (the shared `HelpDialog`, or the README); "What's new in vX.Y.Z" (the shared `ReleaseNotes`, the version comes from the lab's VERSION file); "Download Postman collection" (only with `postman`). |
| Icon | `i-help` |
| Position | T7. |
| Keyboard/ARIA | `aria-haspopup="menu"`, `aria-expanded`; `role="menu"` with `role="menuitem"`; Down/Up move, Home/End, Esc closes and returns focus, Tab closes. |
| 1600 / 1100 / 900 / 600 / 375 | Icon / icon / icon / icon / its items listed in the sheet. |
| Test id | `help-menu`; items `help-link`, `version` (the release-notes item keeps the id labs' tests use), `postman-download`. |
| Prop | `help`, `version`, `onVersion`, `postman` (unchanged); TopMenu groups them. |
| Retires | The `vX.Y.Z` text button in the bar (91 labs) and the Postman button (19 labs). |

### T8. View menu

| | |
|---|---|
| When | Every lab. **The one theme control.** |
| Type | **Menu button** (icon) that opens a popover (`role="group"`, a non-modal panel; it holds segmented controls, not menu items). |
| Contents | Theme: segmented **System | Light | Dark**. Text size: segmented **Small | Medium | Large** (Q8: no A−/A+ stepper, no percentages). Business (the vertical; Q2, decided). |
| Icon | `i-view` (the half-filled circle). No sun, moon or other theme icon anywhere in a lab. |
| Position | T8. |
| Keyboard/ARIA | `aria-haspopup="true"` (as today), `aria-expanded`, accessible name "View: theme and text size"; Esc and an outside click close it and return focus. |
| Look | The popover is page-coloured: `--surface`, `--text-body`, `--hairline`, `--shadow-1`; pressed segment `--surface-2` + `--accent-line` underline. |
| 1600 / 1100 / 900 / 600 / 375 | Icon / icon / icon / icon / its body repeated at the end of the sheet. |
| Test id | `view-menu`, `view-pop`, `view-theme-<auto|light|dark>`, `view-font-<S|M|L>`, `view-vertical` (sheet: `sheet-…`). |
| Prop | `theme`, `fontSize` (unchanged), `vertical` lives here. |
| Retires | The Theme select, the Text size select and stepper of pre-final copies; lab `ThemeToggle`s (pingcli, privilege-owasp-lab, muse, ai-gateway-client, observability-run). |

### T9. Vertical (Business)

| | |
|---|---|
| When | Labs with verticals (42 today). |
| Type | A **segmented control inside the View menu** labelled "Business" (Q2, decided), options as words ("Airline", "Bank", "Health"), wrapping to two lines in the popover if needed. |
| Test id | `vertical-select` is kept on the control whichever place wins (tests use it). |
| 1600 … 375 | In the View popover at every width, and in the sheet's View block. |
| Prop | `vertical={{ value, onChange, options: [{ id, label }] }}` (options gain labels; ids stay). |

### T10. Sign in

| | |
|---|---|
| When | Real mode is active and the lab needs a sign-in (9 labs). |
| Type | **Button** (signed out: "Sign in"); signed in: a **menu button** with the subject that opens "Signed in as …" and "Sign out". |
| Look | Neutral `.tbtn` (Q6). Not red, not centred, not left of Mode. |
| Icon | `i-user` |
| Position | T10, after View. |
| 1600 / 1100 / 900 / 600 / 375 | Icon + label (subject truncated at 16ch) / icon / icon / icon / sheet. |
| Test id | `sign-in`, `who`, `sign-out` (unchanged) |
| Prop | `showSignIn`, `signedIn` (unchanged); the centred `top-menu__signin-slot` is retired. |

### T11. Back to (return link)

| | |
|---|---|
| When | The lab was opened from another app (`?from=`; shared `return-link`, 29 labs). |
| Type | **Link** to the source app, same tab. |
| Label | "Back to <source label>" (from `returnTargets.js`). |
| Icon | `i-prev` |
| Position | T11, just before Shelf (both leave the lab). |
| 1600 / 1100 / 900 / 600 / 375 | Icon + label / icon / icon / icon / sheet. |
| Test id | `return-link` |
| Prop | **New** `returnTo={{ href, label }}`; the lab gets both from `shared/return-link`'s target. TopMenu draws the link itself. |

### T12. Shelf

| | |
|---|---|
| When | Every lab that knows its shelf URL. |
| Type | **Link**, new tab (`target="_blank" rel="noreferrer"`). |
| Label | "Shelf"; tooltip "Open the Demo Shelf". |
| Icon | `i-out` (external). No "↗" glyph, no red fill. |
| Position | T12, the last tool. |
| 1600 / 1100 / 900 / 600 / 375 | Icon + label / icon / icon / icon / sheet. |
| Test id | `shelf-link` (unchanged) |
| Prop | `shelf` (asks `/api/shelf`) or `shelfUrl` (unchanged). A lab never renders `<ShelfLink/>` in the bar (84 labs do). |

### T13. Menu (phone sheet)

| | |
|---|---|
| When | Shown when anything has moved into the sheet: when the nav has (§4 step 4; never in a lab with no nav), and below 600px always. |
| Type | **Menu button** (icon) that opens the sheet (a `nav` landmark under the bar, full width of the bar). |
| Sheet order | Nav (N1) · Mode (T1) · Demo / Story (T2) · Present, Talk track, Reset · the extra (T6) · Help items (T7) · Sign in (T10) · Back to (T11) · Shelf (T12) · the View body (T8, with Business). |
| Icon | `i-menu`; `i-close` while open. |
| Keyboard/ARIA | `aria-haspopup="true"`, `aria-expanded`, `aria-controls`; Esc closes and returns focus; choosing a nav item or a tool closes it. |
| Test id | `menu-button`, `menu-sheet` (unchanged) |

## 4. Layout, height and wrapping

- **Height:** a 56px row plus the 3px rule (a 59px bar) from 600px up, at most 64px at 375 including the rule (§5). The bar never grows a second row. The 3px gradient
  rule stays under the bar, never under a control.
- **No wrapping.** `flex-wrap: nowrap` on brand, nav and tools. When the bar is too narrow, these steps apply in order.
  Each has a default container breakpoint. TopMenu's **overflow guard** applies a step early when the row still
  overflows. It measures the last visible control against the row's padded edge (`scrollWidth` misses a flex row's
  end padding). It re-measures with a ResizeObserver and after web fonts load. It also steps early when the brand name
  would show fewer than ~14 characters. So a long lab name or seven tabs never wrap:
  1. the long labels go first: the extra, Sign in and Back to become icons (guard only);
  2. below 1300px: every squeeze label is visually hidden (Present, Talk track, Reset, Shelf too);
  3. below 1100px: Demo | Story becomes the one Story toggle; nav padding 8px;
  4. below 900px, or earlier through the guard: nav moves into the sheet and the Menu button appears (§5 keeps nav in
     the bar from 900px up when it fits; with four tabs and the full tool set it does not);
  5. below 600px, or earlier through the guard: every tool moves into the sheet; Mode comes first after nav (the mock's maximum set
     needs this at 600).
- **Measured in the mock:** a lab with the maximum set (four tabs, every tool) drops the long labels (extra, Sign in,
  Back to) even at 1600 (step 1), needs step 3 at 1100, step 4 at 900 and step 5 at 600; a minimum lab (Help, View,
  Shelf) needs no step at any width. Labels are a luxury of wide screens; the tooltip and accessible name always carry the word.
- **Order never changes** with width; a control is either in its place or in the sheet.
- **200% text** (View: Large plus browser zoom): the same steps apply earlier; nothing clips; the sheet scrolls.

## 5. What labs may and may not do

**May:** choose which catalogue controls they pass; pass one allowlisted extra; set their nav items; set their brand
mark and name.

**May not:**
- put any control in the bar other than through the props above (no `children` in the tool row, no `ShelfLink`,
  `StoryToggle`, `VerifyMark`, `ModeToggle`, `ThemeToggle`, theme icons, speed or scenario selects);
- restyle the bar: no lab CSS rule whose selector reaches `.shell-bar`, `.shell-brand`, `.shell-bar__nav`,
  `.top-menu`, `.tbtn`, `.seg` inside the bar, `.pop`, `.sheet` or `.tbtn__label`. Today 111 of the 112 labs that render TopMenu have at least one;
- draw red on a control in the bar (no red nav pill, red Shelf, red Mode, red Sign in); the logo mark and the gradient
  rule are the only red;
- rename a control or change its type ("Presenter (P)", a Theme select, a Mode select);
- edit a vendored `TopMenu.jsx` / `top-menu.css` / `ShellBar.jsx` (2 labs run edited copies).

## 6. Owner answers (2026-12-06)

The owner accepted every recommendation below on 2026-12-06. The overflow guard (§4) and the nav on the left stay too.

### The questions as asked, each with its recommendation (now the decision)

1. **Q1 Tool order.** Three orders exist: §5/after-shell (Mode, Present, Help, View, Shelf), TopMenu code (Mode,
   Vertical, Present, Talk track, Shelf, Help, View, version, Postman, Reset) and the full-app mock (What's new, Mode,
   Demo|Story, Present, Reset, Help, View, Shelf). **Recommend:** Mode, Demo | Story, Present, Talk track, Reset,
   [extra], Help, View, [Sign in], [Back to], Shelf: what runs and how it is told first, presenting actions next,
   utilities, then the two ways out at the far right.
2. **Q2 Vertical (Business).** In the bar as a labelled select (42 labs) or inside the View menu as "Business" (the
   full-app mock, PR #1033). **Recommend:** the View menu. The airline (PingAir Airlines) is the default business (owner 2026-11-30), so it is
   rarely switched mid-demo, and it frees ~150px at 1100.
3. **Q3 Help becomes a menu** holding Help, "What's new in vX.Y.Z" (release notes) and Postman. Today the version is a
   text button in 91 labs and Postman a button in 19. **Recommend:** yes; the bar loses two controls and "What's new"
   gets a name a visitor understands. (The full-app mock's "What's new" toggle is a mock review layer and stays out of
   labs.)
4. **Q4 Talk track: toggle or tab.** 27 labs have both; the full-app mock has only a tab. **Recommend:** the toggle
   (the floating dialog works on every page while presenting); remove the tab.
5. **Q5 Mode chip and VerifyMark beside the brand.** 7 of 10 screenshots show a MOCK/REAL chip next to the brand
   beside the Mode control; 89 labs show the shelf's Verified / In progress badge in the bar. **Recommend:** no mode
   chip (Mode is the indicator, rule 2; at phone widths its copy is the first tool in the sheet, superseded 2026-12-07); VerifyMark only on the shelf and in the About /
   What's new dialog, not in a customer-facing bar.
6. **Q6 Sign in.** TopMenu draws it red and centred; aeroguard draws it red left of Mode. **Recommend:** a neutral
   `.tbtn` with `i-user` at T10, so the page's Send stays the one red control (criterion 3).
7. **Q7 The shared kit draws the whole bar** (`ShellBar`: brand, nav, tools), not only the tools. **Recommend:** yes.
   The nav looks four different ways today (plain, outlined pill, red pill, right of the tools) because each lab draws
   it; one component ends that.
8. **Q8 Text size.** TopMenu: Small | Medium | Large plus A− / A+; full-app mock: 100% | 112% | 125%. **Recommend:**
   Small | Medium | Large only (the stepper repeats it; percentages mean nothing to a visitor).

Not a question (decided by §5 and flagged): nav goes **left** with the brand. TopMenu today draws `children` inside the
tool row, so the 13 labs that pass their nav there, q4-targets and mock v2 show nav on the right. That is a defect.

## 7. What changes in `shared/top-menu`

- **New `ShellBar.jsx`** (Q7): `<ShellBar brand nav …topMenuProps />` renders `header.shell-bar` > brand, `nav.shell-bar__nav`
  and `TopMenu`. Sets `position: relative` itself (today each lab must remember to).
- **TopMenu props:** new `demoStory`, `returnTo`, `nav` (for the sheet; ShellBar passes it), `extra={{ node, sheet }}`;
  `vertical.options` take `{ id, label }`; `children` stays one release as a deprecated alias so labs can move without a flag day. With
  `nav` it is ignored; without `nav` it is drawn in the old place (row and sheet). Criterion 28's check flags it.
- **Order and grouping** per Q1; Help menu (Q3); Sign in moves to T10 as a neutral button (Q6); version and Postman
  move into the Help menu.
- **Sheet carries every control** (Mode after nav, superseded 2026-12-07; Demo|Story, Vertical in the View body, extra, Back to).
- **Overflow guard** (§4): a ResizeObserver sets `data-fit="0..5"` on the bar (the steps of §4); CSS keys the collapse steps on both the
  container query and `data-fit`.
- **Icons:** draw from the sprite's paths (`i-replay` for Reset, `i-prev`, `i-user`, `i-close`), add `i-talk` to
  `docs/final-ui-standard/assets/icons.svg`.
- **`top-menu.css`:** drop `.top-menu__signin-slot`; keep the red `a.shelf-link` rules only for labs not yet on
  ShellBar (a ShellBar lab has no `<ShelfLink/>` child, so they never apply there); stop the last control being cut
  at the bar's right edge (the guard measures the last control against the padded edge, not `scrollWidth`); give a link in the bar (`a.tbtn`: Shelf, Back to) the
  buttons' font and box, since it draws larger, lighter text than its neighbours today; `StoryToggle`'s group label becomes "Demo or Story".
- **Keep:** `pageScroll` install (criterion 27, #1025), the `/api/shelf` fetch, every
  existing test id.
- **Tests** (added with the ShellBar PR #1043): `agent-ui-mocks/web/src/top-menu/topMenuStandard.test.jsx` and `test/top-menu-final-ui.test.mjs` assert: order of the tools for the full set and for the minimum set; each control's
  type (role, `aria-pressed`, `aria-haspopup`); the sheet holds every control the bar hides at 375; one View menu;
  no red in the bar (computed style against `--accent`); a 59px bar (56px row plus the rule) at 1600/1100/900/600 and ≤64px at 375 with a 60-character
  name and seven tabs; Escape and outside click for the View and Help menus.

## 8. Criterion 28 (added to the standard on 2026-12-06; the standard's wording is the one that counts)

> **28. One header bar** (owner, 2026-12-06: "one standard that every lab follows, down to each control's type"; spec
> `docs/specs/2026-12-06-top-menu-standard.md`). Every lab draws its header with the shared `ShellBar`/`TopMenu` at or
> after the version that adds `ShellBar.jsx`, and passes its controls only through the catalogue's props. Brand and nav
> on the left; tools on the right in the catalogue order (Mode, Demo | Story, Present, Talk track, Reset, one allowlisted
> extra, Help, View, Sign in, Back to, Shelf); each control the catalogue's type; one theme control (the View menu); no
> red in the bar; no lab CSS on the bar; a 56px row plus the 3px rule (a 59px bar) from 600px up, at most 64px at 375 including the rule, one row, never wrapping. Tests:
> the tests in §7; in the browser, the walk in §10 at 1600, 1100, 900, 600 and 375 in both themes.

## 9. Machine check (criterion 28 in `scripts/check-agent-standard.mjs`, the checker #1030 added)

Static, per lab, PASS / FAIL / N/A with file:line, held labs only (same `--enforce` / enforced-list rules as 24 to 27):
- **N/A** when the lab has no `web/src` UI, and until it vendors `ShellBar.jsx` (a lab is held to 28 from its sweep PR).
- **Kit version:** `top-menu` copies equal one version of `shared/top-menu/top-menu.sha256` at or after the commit that
  adds `shared/top-menu/ShellBar.jsx` (new `MARK_28`; reuses `makeHistory`). Catches pre-final and edited copies.
- **Rendered through the kit:** a JSX file renders `<ShellBar` imported from the kit. Rendering `<TopMenu` directly fails.
- **Banned in the bar:** `<ShelfLink`, `<StoryToggle`, `<VerifyMark`, `<ModeToggle`, `<ThemeToggle`, a `<select` or a
  `className="…primary…"` inside ShellBar's `extra`; any children on ShellBar (use `nav`). Read from the JSX element with the
  checker's `jsxTags`. An `extra` that is not a literal element is a NOTE.
- **One allowlisted extra:** every element in `extra` is a component on `TOPMENU_EXTRA_ALLOW` (`WorkspaceSwitch`,
  `WorkspaceField`, and `ViewSwitch`: the consumer view switch that the agent-run kit's `ConsumerViews` passes, criterion 29).
  A lab that draws its views with the kit `<ConsumerViews>` draws the bar through it, so 28.bar passes without a lab `<ShellBar>`.
- **No bar CSS:** lab CSS (not the vendored sheets) has no selector matching
  `.shell-bar`, `.shell-brand`, `.top-menu`, `.tbtn` or `.shell__menu` with any BEM suffix (`.shell-bar__nav`, `.tbtn__label`,
  `.tbtn--icon`), or exactly `.pop` or `.sheet` (pattern `CSS_28`; `.popover-card` and `.sheet-music` do not match). A
  copy of a shared stylesheet (the shared sheet, VerifyMark.css) at any version in history is not lab CSS.
- **No second theme control:** no `ThemeToggle` or `data-testid="theme-toggle"` in lab code (a handler named `toggleTheme`
  may feed the View menu).
- **Browser-only (listed, not checked here):** order and types as rendered, heights, no wrap, colours; they run in
  `scripts/ui-walk.mjs` (§10).

## 10. Sweep handoff step (added to `docs/HANDOFF-2026-12-06-agent-evidence-sweep.md` step b10 and the step g checklist)

Add to the agent-UI sweep handoff (tracker `~/Development/AGENT-UI-SWEEP-TRACKER.md`), as one step after the kit
re-vendor. `docs/CONVERT-A-LAB-TO-FINAL-UI.md` Step 3 points at it:

> **Header (criterion 28).** Re-vendor `shared/top-menu` (TopMenu.jsx, ShellBar.jsx, pageScroll.js, top-menu.css and
> the pin). Replace the lab's `<header className="shell-bar">…</header>` with `<ShellBar brand nav … />`; move nav from
> `children` to `nav`; `StoryToggle` → `demoStory`; `ReturnLink` → `returnTo`; delete `ShelfLink`, `VerifyMark`,
> `ModeToggle`, `ThemeToggle` and the brand's mode chip from the header; move any Speed / Quick checks / view switch
> into the page; delete a "Talk track" tab if the toggle is there (Q4). Delete every lab CSS rule on the bar. Run
> `node scripts/check-agent-standard.mjs --lab <lab>` (28 PASS) and the browser walk at 1600, 1100, 900, 600 and 375
> in light and dark, with the View menu and the sheet open; paste the heights and the screenshots in the PR.

## Acceptance criteria for the spec and mock

1. The audit file lists every checked-out lab with each control's type, and variant counts per control. Evidence:
   `docs/specs/2026-12-06-top-menu-audit.md`.
2. Real header screenshots of at least 6 labs plus mock v2, light and dark, 1600 and 375 (in the session scratchpad).
3. One catalogue entry per control with type, label, icon, position, states, ARIA, look, widths, test id and prop (§3).
4. The mock shows the bar at 1600, 1100, 900, 600 and 375 in both themes, every control's states, the View menu open,
   the sheet open, and the maximum and minimum sets; Playwright run: no console errors, no sideways scroll at 375,
   a 59px bar (56px row plus the rule) / ≤64.
5. Owner questions are listed with a recommendation each (§6); nothing in `shared/` or a lab changed.

## Unhappy paths the standard covers

- **No nav** (a one-page lab): brand then tools; no Menu button from 600 up.
- **Long lab name (60 characters) and seven tabs:** brand ellipsis, overflow guard collapses early, still one row.
- **Real not configured:** Real locked with the lock icon and tooltip; the click does nothing.
- **No shelf answer:** no Shelf link (never a broken one).
- **Story running:** Demo | Story disabled with its reason; Reset still opens its confirm.
- **Modal open** (mode modal, Reset confirm): the bar is inert behind it.
- **200% text:** collapse steps apply earlier; nothing clips.

## Out of scope

Changing any lab or `shared/` code (that follows the owner's answers and go); the mode modal (unchanged, §5); the
agent column and evidence (criteria 24 to 27); AI-DEMO2's header.
