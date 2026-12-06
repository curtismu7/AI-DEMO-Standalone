# Top menu audit (2026-12-06)

**Companion to** `docs/specs/2026-12-06-top-menu-standard.md`. Read-only audit of every lab checked out under
`standalone/` in the meta checkout on 2026-12-06 (136 folders; 127 labs after dropping `-wt` worktree copies and
`old-files`; 10 submodules were not checked out and are skipped). Nothing in a lab was changed.

## Method

- **Static read** (`audit.mjs`, `table.mjs`; kept in the session scratchpad, not in the repo): for each lab, every
  `web/src/**/TopMenu.jsx` is hashed (`git hash-object`) and matched to a version of `shared/top-menu/TopMenu.jsx`
  in `origin/main` history (14 versions, 2026-11-11 to 2026-12-05). Every `<TopMenu …>` element is parsed for its
  props, its `extra` and its `children`, and the 4 KB before it for a `<nav>` (nav to the left of the tools).
  Lab CSS (excluding vendored shared sheets) is grepped for rules on `.shell-bar`, `.top-menu`, `.tbtn`,
  `.shell__nav`, `.shell__menu`, `.shell-right`, `.mode-chip`.
- **What a control looks like follows from the TopMenu version:** before `ae015cd6` (2026-11-30, final-UI wave 4)
  TopMenu draws Mode as a red `<select>`, a second row with a Theme `<select>` and a Text size `<select>` plus A−/A+,
  Help as a text button and Shelf as a red text link. From `ae015cd6` on it draws Mode as a segmented control, one row,
  Present/Talk track/Reset as icon+label buttons, Help and View as icon buttons, and theme and text size inside the View
  popover.
- **Limits:** a static read cannot see a lab's runtime overrides; `...spread` props (8 labs) and wrapper components
  (`CompactTopMenu` in diagram-prove-lab and privilege-api-explorer-LAB) hide some props. Screenshots below cover what
  the static read cannot.

## Screenshots (real headers, 2026-12-06, through the lab-proxy; light and dark, 1600 and 375)

In the session scratchpad, not the repo: `/private/tmp/claude-502/s/177090568700/scratchpad/topmenu/shots/audit/`
(`<lab>-<light|dark>-<1600|375>.png`): hitl-mfa-lab, airguard (meridian-air), pingcli, aeroguard, rate-limit, owasp,
q4-targets, cimd, semantic-cache, and mock v2 (`:5461/#chat`).

Measured header height (the bar's box):

| Lab | TopMenu | 1600 | 375 |
|---|---|---|---|
| hitl-mfa-lab-LAB | final (11-30) | 59 | 61 |
| privilege-semantic-cache-LAB | final (12-03) | 53 | 57 |
| q4-targets-LAB | final (12-03) | 62 | 60 |
| aeroguard-agent-governance-LAB | edited copy | 71 (brand wraps to 2 lines) | 61 |
| cimd-LAB | final (11-30) | 102 (nav on a 2nd row) | 285 |
| pingcli-LAB | pre-final (11-17) | 102 | 367 |
| privilege-owasp-lab-LAB | pre-final (11-17) | 102 | 259 |
| airguard-LAB (running image) | pre-final | 143 (3 rows) | 323 |
| privilege-rate-limit-LAB | pre-final (11-24) | 155 (3 rows) | 431 |
| mock v2 (`:5461`) | mock | 109 (tools on a 2nd row) | 211 |

The standard allows a 59px box from 600 up (a 56px row plus the 3px rule) and at most 64px at 375. Both include the rule. Seven of ten are over 64px at 1600 and six of ten at 375.

What the screenshots show that the counts do not:

- **Nav tabs have four looks:** plain text with an underline (hitl, semantic-cache), outlined pills (airguard, cimd,
  aeroguard), a **red-filled** selected pill (rate-limit, pingcli, mock v2: breaks owner decision 4, "red never fills a
  selection"), and plain text **to the right of the tools** (q4-targets, mock v2).
- **Two Mode looks side by side with a second mode word:** the brand carries its own MOCK/REAL chip in 7 of 10
  (hitl "Real", airguard "MOCK", pingcli "REAL", rate-limit "MOCK", semantic-cache "Real"), next to the Mode control.
- **Light and dark differ in the bar itself on pre-final labs:** the old controls take page colours, so in the light
  theme they are light-grey buttons on the navy bar, and in dark they are navy-on-navy. The final controls are the same
  in both themes, as §5 intends.
- **Theme control:** half-circle View icon (final labs), a "Theme Auto" select (pre-final), and in pingcli and
  privilege-owasp-lab a separate light/dark toggle as well.
- **Shelf:** a red filled "Shelf↗" (84 labs, lab `ShelfLink`), or the neutral outlined icon+label link whose label
  is cut at its right edge at 1600 (q4, hitl, aeroguard, mock v2): the row overflows into its own right padding, and
  `scrollWidth` does not count a flex row's end padding, so nothing notices. The first version of this mock did the same
  until its overflow guard measured the last control against the padded edge.
- **Sign in** is a red filled button left of Mode in aeroguard (a second solid red beside the page's Send; criterion 3
  allows one).
- **Labels hidden at 1600** in semantic-cache (lab CSS hides `.tbtn__label` at every width), so Present, Talk track,
  Shelf and Reset are bare icons on a wide screen.
- **Mock v2** ships the old order and nav-on-the-right, so the newest mock does not match §5 either.

## Variant counts (112 labs that render TopMenu; 15 without)

- **topmenu:** pre-final TopMenu (11-14 to 11-24) 76; final-UI TopMenu (11-30 or later) 34; no TopMenu 13; edited copy (not any shared version) 2; vendored but not rendered 2
- **mode:** select 72; seg 33; none (mock-only or own control) 5; none + lab ModeToggle in extra 2
- **vertical:** - 69; select (prop) 35; select (prop) + sheet copy 7; select in children 1
- **present:** text toggle "Present (P)" 67; icon+label toggle 30; - 15
- **talkTrack:** text toggle 72; icon+label toggle 32; - 8
- **demoStory:** none 97; StoryToggle in extra 12; StoryToggle in children 3
- **reset:** text button 68; icon+label button 32; - 12
- **help:** text button/link 66; icon button 31; - 15
- **theme:** Theme select 72; View menu (icon) 33; - 4; Theme select + own lab toggle 3
- **textSize:** select + A-/A+ 55; in View menu 30; - 27
- **shelf:** lab ShelfLink (red, ↗) 84; TopMenu link (neutral, icon) 15; TopMenu link (red text) 6; - 3; TopMenu link (neutral, icon) + lab ShelfLink (red, ↗) 2; TopMenu link (red text) + lab ShelfLink (red, ↗) 2
- **version:** text button "vX.Y.Z" 91; - 21
- **postman:** - 93; icon+label button 19
- **signin:** - 103; centred primary 9
- **verifyMark:** VerifyMark badge 89; - 23
- **returnLink:** - 83; ReturnLink "Back to …" 29
- **nav:** left (before TopMenu) 72; none in bar 25; children (inside the tool row, right) 13; left + sheet copy in children 2
- **labBarCss:** 1-5 rules 63; 6-20 rules 35; >20 rules 13; 0 rules 1
- **otherExtras:** Workspace switch 3; badges left of tools 3; Speed select 3; Quick checks button 2; runtime URL text 1; view switch (red when selected) 1; Setup link 1

Read the counts as "how many labs show this variant of this control". Not on the list:

- **Own theme toggles outside TopMenu:** pingcli-LAB and privilege-owasp-lab-LAB (`ThemeToggle.jsx`, a light/dark
  `aria-pressed` button), muse-LAB (`ThemeToggle.jsx`), ai-gateway-client-LAB (`InspectorShell` theme label),
  observability-run-LAB (its own `TopMenu.jsx` with a Light/Dark/Auto dropdown), demo-shelf-LAB.
- **Labs without TopMenu (15):** the five `ap-*` labs, demo-field-guide, deploy-test, learning-hub, mcp-demo-client-privilege,
  mcp-resource-server (status page, waived), pdf-to-md, ping-provisioning-mcp, privilege-k8-kits; demo-shelf-LAB and
  ping-services-stub-LAB vendor TopMenu but do not render it.
- **Talk track twice:** 27 labs have a Talk track nav tab and the Talk track toggle in the bar (for example a2a-lab, agent-governance, ciba-approval-sequence, customer-agent, pingcli, privilege-owasp-lab, worker-demo; static match on a `Talk track` tab label or a `talk` tab id).
- **StoryToggle's group is labelled "View"** (`shared/story/StoryToggle.jsx`), the same accessible name as the View menu
  button: two controls called View in one bar in the 15 labs that carry it.
- **Converted labs patch the sheet themselves:** 8 labs add their own Vertical select (and hitl-mfa-lab its own Mode
  segmented control) to TopMenu's `children`, because the phone sheet has no Vertical and no Mode.
- **`children` is drawn inside the tool row** (after the Menu button), so the 13 labs that pass their nav as children get
  nav on the right at 900px and up, against §5 ("brand plus nav on the left").

## Worst offenders

| Lab | Why |
|---|---|
| privilege-rate-limit-LAB | 3 rows (155px) at 1600, 431px at 375; red nav pill; a second Mode control (`ModeToggle` in `extra`) |
| airguard-LAB (running image) | 3 rows (143px); red Mode select, red Shelf, "Presenter (P)", Theme select on its own row; Quick Config button in the bar |
| pingcli-LAB | 102px; red nav pill; red Mode select; Theme select plus its own ThemeToggle |
| privilege-api-explorer-LAB, aeroguard-agent-governance-LAB | edited TopMenu copies (match no shared version); 62 and 39 bar CSS rules; aeroguard's red Sign in |
| ciba-approval-sequence-LAB, hitl-mfa-lab-LAB | final TopMenu but 58 and 51 lab CSS rules on the bar; own Mode/Vertical in the sheet (hitl) |
| cedar-act-sub, pf-array-claims, pf-privilege-obo | a Speed `<select>` in the bar (belongs to the walk-through controls) |
| mcp-discovery-LAB | a view switch in the bar that turns red when selected |

## Per-lab table

Columns: TopMenu generation and the shared version it matches; then each control's type as drawn. `-` = absent.
`css` = number of lab CSS rule lines that target the bar.

| Lab | TopMenu | mode | vertical | story | present | talk | reset | help | theme | size | shelf | version | postman | signin | verify | ret | nav | other | css |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| a2a-lab-LAB | final 2026-12-03 | seg | select (prop) | - | icon+label toggle | icon+label toggle | icon+label button | icon button | View menu (icon) | in View menu | TopMenu link (neutral, icon) | - | - | - | VerifyMark badge | ReturnLink "Back to …" | children (inside the tool row, right) | - | 10 |
| aeroguard-agent-governance-LAB | edited NOT | - | - | Demo\|Story seg (children) | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | select + A-/A+ | TopMenu link (red text) | text button "vX.Y.Z" | - | centred primary | VerifyMark badge | - | none in bar | Workspace switch | 39 |
| agent-audit-trail-LAB | pre-final 2026-11-17 | select | select (prop) | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | ReturnLink "Back to …" | left (before TopMenu) | - | 6 |
| agent-gateway-inspector-LAB | pre-final 2026-11-17 | select | - | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | - | left (before TopMenu) | - | 1 |
| agent-governance-LAB | final 2026-11-30 | seg | select (prop) + sheet copy | - | icon+label toggle | icon+label toggle | icon+label button | icon button | View menu (icon) | in View menu | TopMenu link (neutral, icon) + lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | ReturnLink "Back to …" | children (inside the tool row, right) | - | 15 |
| agent-identity-academy-LAB | final 2026-11-30 | seg | - | - | icon+label toggle | icon+label toggle | icon+label button | icon button | View menu (icon) | in View menu | TopMenu link (neutral, icon) | text button "vX.Y.Z" | - | - | VerifyMark badge | - | children (inside the tool row, right) | - | 7 |
| agent-kill-switch-LAB | final 2026-11-30 | seg | - | - | - | icon+label toggle | icon+label button | icon button | View menu (icon) | - | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | ReturnLink "Back to …" | left (before TopMenu) | - | 7 |
| agent-mcp-door-demo-LAB | pre-final 2026-11-17 | select | - | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | - | - | - | VerifyMark badge | - | left (before TopMenu) | - | 5 |
| agent-preferences-lab | final 2026-12-03 | seg | select (prop) + sheet copy | - | icon+label toggle | icon+label toggle | icon+label button | icon button | View menu (icon) | in View menu | TopMenu link (neutral, icon) | text button "vX.Y.Z" | - | - | VerifyMark badge | - | children (inside the tool row, right) | - | 33 |
| agent-privilege-guide-lab-LAB | pre-final 2026-11-17 | select | - | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | - | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | - | left (before TopMenu) | - | 5 |
| agent-registry-demo-LAB | final 2026-11-30 | seg | select (prop) + sheet copy | - | icon+label toggle | icon+label toggle | icon+label button | icon button | View menu (icon) | in View menu | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | ReturnLink "Back to …" | left + sheet copy in children | - | 16 |
| agent-session-guard-LAB | final 2026-12-03 | seg | select (prop) | Demo\|Story seg (extra) | icon+label toggle | icon+label toggle | icon+label button | icon button | View menu (icon) | in View menu | - | text button "vX.Y.Z" | - | - | - | - | none in bar | - | 6 |
| agentcore-pingone-demo-LAB | pre-final 2026-11-17 | select | select (prop) | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | - | left (before TopMenu) | - | 5 |
| aggregate-entitlement-LAB | pre-final 2026-11-17 | select | - | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | - | left (before TopMenu) | - | 5 |
| ai-demo-standalone-LAB | pre-final 2026-11-17 | select | - | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | - | left (before TopMenu) | - | 10 |
| ai-gateway-client-LAB | pre-final 2026-11-17 | select | - | - | - | text toggle | text button | text button/link | Theme select + own toggle (InspectorShell.jsx) | - | - | text button "vX.Y.Z" | - | - | VerifyMark badge | - | none in bar | - | 1 |
| ai-guard-demo-LAB | pre-final 2026-11-24 | select | - | Demo\|Story seg (extra) | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | - | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | ReturnLink "Back to …" | left (before TopMenu) | badges left of tools | 5 |
| ai-guard-sidecar-LAB | pre-final 2026-11-17 | select | - | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | - | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | ReturnLink "Back to …" | left (before TopMenu) | badges left of tools | 5 |
| ai-policies-LAB | pre-final 2026-11-17 | select | select (prop) | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | - | - | - | VerifyMark badge | - | left (before TopMenu) | - | 5 |
| airguard-LAB | pre-final 2026-11-17 | select | - | Demo\|Story seg (extra) | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | - | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | centred primary | VerifyMark badge | - | left (before TopMenu) | Quick checks button | 11 |
| ap-agentic-apps-lab | none |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| ap-fed-identity-lab | none |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| ap-platform-agents-lab | none |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| ap-registry-lab | none |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| ap-self-hosted-lab | none |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| attack-gallery-LAB | pre-final 2026-11-17 | select | - | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | - | - | - | VerifyMark badge | - | none in bar | - | 4 |
| cedar-act-sub-LAB | pre-final 2026-11-17 | select | - | Demo\|Story seg (extra) | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | - | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | - | left (before TopMenu) | Speed select | 1 |
| cedar-in-privilege-LAB | final 2026-11-30 | seg | - | - | icon+label toggle | icon+label toggle | icon+label button | icon button | View menu (icon) | in View menu | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | - | left + sheet copy in children | - | 1 |
| chatgpt-mcp-flow-LAB | pre-final 2026-11-17 | select | - | - | text toggle "Present (P)" | text toggle | text button | - | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | - | - | - | VerifyMark badge | - | left (before TopMenu) | - | 5 |
| ciba-approval-sequence-LAB | final 2026-12-03 | seg | - | - | icon+label toggle | icon+label toggle | icon+label button | icon button | View menu (icon) | in View menu | TopMenu link (neutral, icon) | text button "vX.Y.Z" | icon+label button | - | - | - | children (inside the tool row, right) | - | 58 |
| ciba-hitl-lab | pre-final 2026-11-24 | select | - | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | - | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | icon+label button | - | VerifyMark badge | ReturnLink "Back to …" | left (before TopMenu) | - | 5 |
| cimd-LAB | final 2026-11-30 | seg | - | Demo\|Story seg (extra) | icon+label toggle | icon+label toggle | icon+label button | icon button | View menu (icon) | in View menu | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | icon+label button | centred primary | VerifyMark badge | ReturnLink "Back to …" | none in bar | - | 8 |
| coding-agents-LAB | pre-final 2026-11-17 | select | select (prop) | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | - | - | - | VerifyMark badge | - | left (before TopMenu) | - | 5 |
| coding-agents-LAB-cursor-mock | pre-final 2026-11-17 | select | select (prop) | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | - | - | - | VerifyMark badge | - | left (before TopMenu) | - | 5 |
| customer-agent-LAB | pre-final 2026-11-17 | select | - | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | - | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | centred primary | VerifyMark badge | - | left (before TopMenu) | Quick checks button | 11 |
| data-protection-LAB | pre-final 2026-11-17 | select | select (prop) | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | - | - | - | VerifyMark badge | - | left (before TopMenu) | - | 5 |
| delegation-lab-LAB | pre-final 2026-11-24 | select | select (prop) | - | text toggle "Present (P)" | text toggle | text button | text button/link | - | - | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | icon+label button | - | VerifyMark badge | ReturnLink "Back to …" | left (before TopMenu) | - | 5 |
| demo-field-guide-LAB | none |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| demo-map-LAB | pre-final 2026-11-17 | select | - | - | - | text toggle | text button | text button/link | Theme select | - | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | - | none in bar | - | 8 |
| demo-shelf-LAB | copy, unused |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| deploy-test-LAB | none |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| diagram-prove-lab | final 2026-11-30 | - | - | - | - | - | - | - | - | - | - | - | - | - | - | - | none in bar | - | 22 |
| diagram-studio-LAB | pre-final 2026-11-17 | select | - | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | - | none in bar | - | 1 |
| env-map-LAB | pre-final 2026-11-17 | select | - | - | - | text toggle | text button | text button/link | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | - | none in bar | - | 8 |
| federated-identity-LAB | pre-final 2026-11-17 | select | select (prop) | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | - | left (before TopMenu) | - | 5 |
| field-notes-LAB | pre-final 2026-11-17 | select | - | - | - | text toggle | - | text button/link | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | - | left (before TopMenu) | - | 8 |
| gateway-claims-LAB | pre-final 2026-11-24 | select | select (prop) | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | icon+label button | - | VerifyMark badge | - | left (before TopMenu) | - | 5 |
| gateway-suite-LAB | pre-final 2026-11-17 | select | - | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | - | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | ReturnLink "Back to …" | left (before TopMenu) | - | 5 |
| hitl-mfa-lab-LAB | final 2026-11-30 | seg | select in children | Demo\|Story seg (children) | icon+label toggle | icon+label toggle | icon+label button | icon button | View menu (icon) | in View menu | TopMenu link (neutral, icon) | text button "vX.Y.Z" | - | - | VerifyMark badge | ReturnLink "Back to …" | children (inside the tool row, right) | - | 51 |
| hostile-a2a-LAB | pre-final 2026-11-17 | select | - | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | - | left (before TopMenu) | - | 7 |
| hostile-mcp-LAB | pre-final 2026-11-17 | select | - | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | - | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | - | left (before TopMenu) | - | 5 |
| id-jag-standalone-LAB | pre-final 2026-11-24 | select | - | - | text toggle "Present (P)" | text toggle | - | text button/link | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | icon+label button | - | VerifyMark badge | ReturnLink "Back to …" | left (before TopMenu) | - | 3 |
| idjag-runner-LAB | pre-final 2026-11-17 | - | - | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | - | left (before TopMenu) | runtime URL text | 5 |
| intent-console-lab-LAB | pre-final 2026-11-17 | select | - | - | text toggle "Present (P)" | text toggle | text button | - | Theme select | - | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | - | left (before TopMenu) | - | 5 |
| intent-par-inspector-LAB | pre-final 2026-11-24 | select | select (prop) | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | icon+label button | - | VerifyMark badge | ReturnLink "Back to …" | none in bar | - | 5 |
| intent-purpose-behaviour-LAB | pre-final 2026-11-17 | select | select (prop) | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | - | left (before TopMenu) | - | 5 |
| jev-lab-LAB | final 2026-11-30 | seg | - | - | icon+label toggle | icon+label toggle | icon+label button | icon button | View menu (icon) | in View menu | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | ReturnLink "Back to …" | none in bar | - | 5 |
| jit-lab-LAB | final 2026-11-30 | seg | - | - | icon+label toggle | icon+label toggle | icon+label button | icon button | View menu (icon) | in View menu | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | ReturnLink "Back to …" | left (before TopMenu) | - | 5 |
| learning-hub-LAB | none |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| mcp-auth-conformance-LAB | pre-final 2026-11-17 | select | select (prop) | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | - | left (before TopMenu) | - | 6 |
| mcp-demo-client-privilege-LAB | none |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| mcp-discovery-LAB | final 2026-11-30 | seg | - | - | - | icon+label toggle | icon+label button | icon button | View menu (icon) | in View menu | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | - | left (before TopMenu) | view switch (red when selected) | 5 |
| mcp-elicitation-LAB | final 2026-11-30 | seg | - | - | icon+label toggle | icon+label toggle | icon+label button | icon button | View menu (icon) | in View menu | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | - | left (before TopMenu) | - | 5 |
| mcp-gateway-lab-LAB | pre-final 2026-11-24 | select | select (prop) | - | text toggle "Present (P)" | text toggle | text button | text button/link | - | - | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | icon+label button | - | VerifyMark badge | ReturnLink "Back to …" | left (before TopMenu) | - | 6 |
| mcp-resource-server-LAB | none |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| mcp-scanner-lab-LAB | pre-final 2026-11-17 | select | - | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | - | - | left (before TopMenu) | - | 4 |
| mcp-skills-LAB | final 2026-11-30 | seg | - | - | icon+label toggle | icon+label toggle | icon+label button | icon button | View menu (icon) | - | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | - | left (before TopMenu) | - | 8 |
| mcp-surface-LAB | pre-final 2026-11-17 | select | select (prop) | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | - | left (before TopMenu) | - | 5 |
| mcp-tools-LAB | pre-final 2026-11-17 | select | - | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | - | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | ReturnLink "Back to …" | left (before TopMenu) | - | 6 |
| meridian-a2a-hop-LAB | final 2026-11-30 | seg | - | - | icon+label toggle | icon+label toggle | icon+label button | icon button | View menu (icon) | in View menu | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | ReturnLink "Back to …" | left (before TopMenu) | - | 5 |
| mfa-admin-mcp-lab | pre-final 2026-11-17 | select | - | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | select + A-/A+ | TopMenu link (red text) | text button "vX.Y.Z" | - | - | VerifyMark badge | ReturnLink "Back to …" | none in bar | badges left of tools | 1 |
| mock-authorize-LAB | pre-final 2026-11-24 | select | - | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | icon+label button | - | VerifyMark badge | ReturnLink "Back to …" | left (before TopMenu) | - | 5 |
| muse-LAB | pre-final 2026-11-17 | - | - | - | - | - | - | text button/link | Theme select + own toggle (Frame.jsx,main.jsx) | select + A-/A+ | lab ShelfLink (red, ↗) | - | - | - | VerifyMark badge | ReturnLink "Back to …" | left (before TopMenu) | - | 9 |
| no-tool-no-promise-LAB | final 2026-11-30 | seg | - | - | icon+label toggle | icon+label toggle | icon+label button | icon button | View menu (icon) | in View menu | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | ReturnLink "Back to …" | left (before TopMenu) | - | 6 |
| obo-lab-LAB | final 2026-11-30 | seg | - | - | icon+label toggle | icon+label toggle | icon+label button | icon button | View menu (icon) | - | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | icon+label button | - | VerifyMark badge | ReturnLink "Back to …" | left (before TopMenu) | - | 5 |
| observability-LAB | pre-final 2026-11-17 | select | select (prop) | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | - | left (before TopMenu) | - | 5 |
| observability-run-LAB | pre-final 2026-11-17 | select | - | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | - | left (before TopMenu) | - | 6 |
| p1-third-party-exchange-LAB | pre-final 2026-11-24 | select | select (prop) | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | icon+label button | - | VerifyMark badge | - | none in bar | - | 8 |
| p1az-inspector-LAB | pre-final 2026-11-17 | select | - | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | - | left (before TopMenu) | - | 5 |
| pdf-to-md-LAB | none |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| personal-agent-demo-LAB | final 2026-11-30 | seg | - | - | icon+label toggle | icon+label toggle | icon+label button | icon button | View menu (icon) | in View menu | TopMenu link (neutral, icon) + lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | - | left (before TopMenu) | - | 4 |
| personal-agents-LAB | final 2026-12-03 | seg | select (prop) | Demo\|Story seg (extra) | icon+label toggle | icon+label toggle | icon+label button | icon button | View menu (icon) | in View menu | TopMenu link (neutral, icon) | text button "vX.Y.Z" | - | - | - | - | none in bar | - | 34 |
| pf-agent-client-sync-lab | pre-final 2026-11-17 | select | - | - | - | text toggle | - | - | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | - | - | - | - | - | none in bar | - | 2 |
| pf-array-claims-LAB | pre-final 2026-11-24 | select | - | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | - | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | icon+label button | - | - | - | left (before TopMenu) | Speed select | 1 |
| pf-privilege-obo-LAB | pre-final 2026-11-17 | select | - | Demo\|Story seg (extra) | text toggle "Present (P)" | text toggle | - | - | Theme select | - | lab ShelfLink (red, ↗) | - | - | - | VerifyMark badge | - | left (before TopMenu) | Speed select | 1 |
| ping-gateway-route-LAB | pre-final 2026-11-17 | select | select (prop) | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | select + A-/A+ | TopMenu link (red text) + lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | - | left (before TopMenu) | - | 7 |
| ping-provisioning-mcp-LAB | none |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| ping-services-stub-LAB | copy, unused |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| pingcli-LAB | pre-final 2026-11-17 | select | select (prop) | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | - | - | - | VerifyMark badge | - | left (before TopMenu) | - | 6 |
| pingfederate-LAB | pre-final 2026-11-17 | select | - | - | text toggle "Present (P)" | text toggle | - | text button/link | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | centred primary | VerifyMark badge | ReturnLink "Back to …" | left (before TopMenu) | Workspace switch | 6 |
| pingone-LAB | pre-final 2026-11-17 | select | select (prop) | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | centred primary | VerifyMark badge | - | left (before TopMenu) | Workspace switch | 7 |
| pingone-events-LAB | pre-final 2026-11-17 | select | select (prop) | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | - | left (before TopMenu) | - | 9 |
| pingone-signin-LAB | pre-final 2026-11-17 | select | select (prop) | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | - | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | ReturnLink "Back to …" | left (before TopMenu) | - | 5 |
| poppy-demo-LAB | final 2026-12-05 | seg | select (prop) | Demo\|Story seg (extra) | icon+label toggle | icon+label toggle | icon+label button | icon button | View menu (icon) | in View menu | TopMenu link (neutral, icon) | text button "vX.Y.Z" | - | - | VerifyMark badge | - | children (inside the tool row, right) | - | 5 |
| poppy-verification-LAB | pre-final 2026-11-14 | select | select (prop) | Demo\|Story seg (extra) | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | select + A-/A+ | TopMenu link (red text) | text button "vX.Y.Z" | - | - | - | - | left (before TopMenu) | - | 5 |
| privilege-a2a-anthropic-demo-LAB | pre-final 2026-11-17 | select | - | Demo\|Story seg (extra) | - | - | text button | - | Theme select | select + A-/A+ | TopMenu link (red text) | - | - | - | - | - | none in bar | Setup link | 5 |
| privilege-api-explorer-LAB | edited NOT | - | - | - | - | - | - | - | - | - | TopMenu link (red text) | - | - | - | - | - | none in bar | - | 62 |
| privilege-bedrock-assume-role-LAB | final 2026-12-03 | seg | select (prop) + sheet copy | - | icon+label toggle | icon+label toggle | icon+label button | icon button | View menu (icon) | in View menu | TopMenu link (neutral, icon) | text button "vX.Y.Z" | - | - | - | - | children (inside the tool row, right) | - | 35 |
| privilege-bulk-users-LAB | pre-final 2026-11-14 | select | - | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | select + A-/A+ | TopMenu link (red text) | - | - | - | VerifyMark badge | - | left (before TopMenu) | - | 7 |
| privilege-demo-LAB | pre-final 2026-11-17 | select | - | - | text toggle "Present (P)" | text toggle | - | text button/link | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | - | left (before TopMenu) | - | 3 |
| privilege-gateway-client-LAB | pre-final 2026-11-24 | select | select (prop) | - | text toggle "Present (P)" | text toggle | text button | - | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | - | - | centred primary | - | - | none in bar | - | 4 |
| privilege-google-secrets-LAB | pre-final 2026-11-17 | select | - | - | text toggle "Present (P)" | text toggle | text button | - | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | - | left (before TopMenu) | - | 6 |
| privilege-k8-kits-LAB | none |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| privilege-logging-LAB | pre-final 2026-11-17 | select | - | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | select + A-/A+ | TopMenu link (red text) + lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | - | left (before TopMenu) | - | 8 |
| privilege-map-LAB | final 2026-11-30 | seg | - | - | icon+label toggle | - | - | - | View menu (icon) | in View menu | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | - | none in bar | - | 5 |
| privilege-model-armor-LAB | final 2026-12-05 | seg | select (prop) + sheet copy | - | icon+label toggle | icon+label toggle | icon+label button | icon button | View menu (icon) | in View menu | TopMenu link (neutral, icon) | text button "vX.Y.Z" | - | - | - | - | children (inside the tool row, right) | - | 28 |
| privilege-model-fallback-LAB | final 2026-12-05 | seg | select (prop) + sheet copy | - | icon+label toggle | icon+label toggle | icon+label button | icon button | View menu (icon) | in View menu | TopMenu link (neutral, icon) | text button "vX.Y.Z" | - | - | - | - | children (inside the tool row, right) | - | 26 |
| privilege-owasp-lab-LAB | pre-final 2026-11-17 | select | - | - | text toggle "Present (P)" | text toggle | text button | - | Theme select + own toggle (App.jsx) | - | lab ShelfLink (red, ↗) | - | - | - | VerifyMark badge | - | left (before TopMenu) | - | 6 |
| privilege-rate-limit-LAB | pre-final 2026-11-24 | -+lab ModeToggle | select (prop) | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | - | - | left (before TopMenu) | - | 6 |
| privilege-semantic-cache-LAB | final 2026-12-03 | seg | select (prop) + sheet copy | - | icon+label toggle | icon+label toggle | icon+label button | icon button | View menu (icon) | in View menu | TopMenu link (neutral, icon) | text button "vX.Y.Z" | - | - | - | - | children (inside the tool row, right) | - | 26 |
| privilege-shelf-LAB | pre-final 2026-11-17 | select | - | - | text toggle "Present (P)" | - | - | - | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | - | none in bar | - | 5 |
| progressive-trust-ladder-LAB | pre-final 2026-11-17 | select | - | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | - | left (before TopMenu) | - | 5 |
| q4-targets-LAB | final 2026-12-03 | seg | select (prop) | Demo\|Story seg (children) | icon+label toggle | icon+label toggle | icon+label button | icon button | View menu (icon) | in View menu | TopMenu link (neutral, icon) | text button "vX.Y.Z" | - | - | - | - | children (inside the tool row, right) | - | 3 |
| recognize-LAB | final 2026-12-05 | seg | - | Demo\|Story seg (extra) | icon+label toggle | icon+label toggle | icon+label button | icon button | View menu (icon) | in View menu | TopMenu link (neutral, icon) | text button "vX.Y.Z" | - | centred primary | - | - | none in bar | - | 26 |
| saas-access-LAB | pre-final 2026-11-24 | select | select (prop) | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | icon+label button | - | VerifyMark badge | - | left (before TopMenu) | - | 5 |
| salesforce-privilege-LAB | pre-final 2026-11-17 | -+lab ModeToggle | select (prop) | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | - | left (before TopMenu) | - | 7 |
| secrets-vault-LAB | pre-final 2026-11-17 | select | select (prop) | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | VerifyMark badge | - | left (before TopMenu) | - | 5 |
| session-LAB | final 2026-11-30 | seg | select (prop) | - | icon+label toggle | icon+label toggle | icon+label button | icon button | View menu (icon) | in View menu | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | icon+label button | - | VerifyMark badge | - | left (before TopMenu) | - | 5 |
| spiffe-issuer-LAB | pre-final 2026-11-17 | select | - | Demo\|Story seg (extra) | - | - | - | text button/link | Theme select | - | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | - | - | - | none in bar | - | 3 |
| stolen-token-LAB | pre-final 2026-11-24 | select | select (prop) | - | text toggle "Present (P)" | text toggle | text button | text button/link | Theme select | - | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | icon+label button | - | VerifyMark badge | ReturnLink "Back to …" | left (before TopMenu) | - | 5 |
| token-workbench-LAB | pre-final 2026-11-24 | select | - | - | - | text toggle | text button | text button/link | Theme select | - | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | icon+label button | - | VerifyMark badge | ReturnLink "Back to …" | left (before TopMenu) | - | 6 |
| trusted-issuers-LAB | pre-final 2026-11-24 | select | - | - | - | - | text button | text button/link | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | - | icon+label button | - | - | - | none in bar | - | 0 |
| verify-transactions-LAB | final 2026-12-03 | seg | select (prop) | - | icon+label toggle | icon+label toggle | icon+label button | - | View menu (icon) | in View menu | TopMenu link (neutral, icon) | text button "vX.Y.Z" | - | - | - | - | children (inside the tool row, right) | - | 23 |
| wimse-lab-LAB | pre-final 2026-11-24 | select | - | - | text toggle "Present (P)" | text toggle | text button | - | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | - | icon+label button | - | - | - | none in bar | - | 3 |
| worker-demo-LAB | final 2026-11-30 | seg | - | - | icon+label toggle | icon+label toggle | icon+label button | icon button | View menu (icon) | in View menu | lab ShelfLink (red, ↗) | text button "vX.Y.Z" | - | centred primary | VerifyMark badge | ReturnLink "Back to …" | left (before TopMenu) | - | 5 |
| workload-cert-lab-LAB | pre-final 2026-11-17 | select | - | - | text toggle "Present (P)" | text toggle | text button | - | Theme select | select + A-/A+ | lab ShelfLink (red, ↗) | - | - | - | - | - | none in bar | - | 3 |
| workload-identity-LAB | final 2026-12-03 | seg | - | - | - | icon+label toggle | icon+label button | icon button | View menu (icon) | in View menu | TopMenu link (neutral, icon) | text button "vX.Y.Z" | icon+label button | - | VerifyMark badge | - | left (before TopMenu) | - | 5 |
