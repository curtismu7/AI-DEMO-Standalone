# Final UI standard: design brief for the mock pages (2026-11-29)

Written for: the agents building the review mocks. Every page is built ONLY from `assets/final-ui.css` and `assets/icons.svg`. If something you need is missing there, add a small page-local rule that uses tokens only, and list it in your final report so it can be folded into the standard.

## 0. Direction contract (Impeccable section 5, established-world extension)
- **THESIS:** every lab tells one run as a story a room can follow: the chat asks, and the flow shows each hop arrive and the decision land, with the raw evidence one click away. It refuses the category default of a dashboard of equal panels and five red buttons.
- **OWN-WORLD:** Ping demo family. Dark navy shell bar in both themes, a calm light or dark page, and Ping Red used only for the one primary action and for deny. Statuses are a word plus a shape: allow is green with a check, deny is red with a stop, wait is amber with a clock, info is blue. Diagram boxes are always navy (`--box-dark`) with white text and a status ring outside. Montserrat for all text, IBM Plex Mono only for ids, code and raw JSON.
- **STORY:** the viewer sees the person's request in the chat. The flow lights each hop in order. A hold docks an approval card in the chat, and the flow pauses amber. The verdict word lands (ALLOWED, REFUSED or WAITING FOR APPROVAL). Clicking any box or step shows the raw request and response.
- **FIRST VIEWPORT (agent page):** the shell bar (one row) on top. The chat column on the left (about 30%) and the evidence column on the right, which holds the verdict banner, the view chips with Flow selected, the flow canvas (about 360px tall), and under it the step rail and step detail. The one primary button is Send.
- **FORM:** extension of an established world. Impeccable's concept roll was skipped on purpose: the brief pins the world (rule 30 palette, the owner's mock, a chat-driven flow).
- **FINISH:** unreviewed and undocumented is unfinished. This build ends with the finish review, the verdict, the implementation guide, and every image carrying its source.

## 1. Owner decisions (2026-11-29, binding)
1. **Flow is an opt-in fifth view** in the shared evidence column: Sequence | Movie reel | Topology | Tokens | **Flow**. The canonical default stays Sequence. A lab may set `defaultView="flow"`. In the mocks, show the chip row with Flow selected, and add a small note: "Flow is opt-in; Sequence stays the default".
2. **Packet: soft glow in token colours.** A solid dot carries the 3:1 contrast, with a 25% halo in the verdict colour (`.packet` already does this).
3. **Engine: `motion` (Framer Motion) in `shared/`** for the real component (motion@14, `motion/react`). The mock pages are plain HTML, so they load the vanilla build `https://cdn.jsdelivr.net/npm/motion@11.18.2/dist/motion.js`, which gives a global `Motion` (`Motion.animate`). Fall back to a CSS or instant end state if it fails to load.
4. **Red = primary + deny only.** A selection is a neutral fill, a red underline and bold text (`.seg`, `.pick`, nav `aria-current`). Never fill a selected thing with red.
5. **Rule 2 (2026-11-28): there is no simulation banner any more.** The lab opens on a Mock/Real **mode modal** (shared `mode-modal`). The header's Mode control (Mock | Real segmented) is the persistent indicator. "Banners" in this pack means: the mode modal, the verdict banner, and notices (messages).

## 2. Rules every page follows
- **Supporting-page skeleton:** start with `<!doctype html>`, `<html lang="en">`, `<meta charset="utf-8">`, `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`, a `<title>`, the Google Fonts link (`https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700&family=IBM+Plex+Mono:wght@400;600&display=swap`), then `<link rel="stylesheet" href="assets/final-ui.css">`.
- **Icons:** `<svg class="ic" aria-hidden="true"><use href="assets/icons.svg#i-ok"/></svg>`. Ids: ok, deny, wait, info, warn, empty, menu, play, pause, prev, next, replay, close, help, view, out, agent, gate, policy, tool, bank, user, phone, key, send. No emoji, no Unicode glyphs as icons.
- **Review bar** (mock chrome, first thing in `<body>`):
  - `<nav class="review" aria-label="Review pack"><div class="review__in">` holding links to `index.html` (Overview), `after-agent-run.html`, `after-shell.html`, `after-dialogs.html`, `after-components.html` and `alt-hallmark.html`, with `aria-current="page"` on the current one.
  - Then a spacer, a Before/After `.seg` (buttons `data-ba="before"` and `data-ba="after"`, After pressed by default), and a theme `.seg` (System | Light | Dark, which sets `document.documentElement.dataset.theme`, or removes it for System).
  - Wrap page content in `<div class="ba-pane" data-pane="after">` and `<div class="ba-pane" data-pane="before" hidden>`. A tiny inline script toggles `hidden`, and stores the choice in `localStorage` inside try/catch.
- **Before pane:** real screenshots from `before/` (names below), each in a `<figure class="shot">` with a caption saying lab, tab, theme, width and date 2026-11-29, then an `<ol class="problems">` of what is wrong, each problem pointing at the After fix. Say plainly when a screenshot shows Real mode (hitl was in Real during capture).
- **No colour literals** anywhere in HTML, CSS or JS: tokens only. No inline `style` colours (inline `left`/`top` for positions is fine). No `!important`.
- **No eyebrows or kickers** above headings, no "01/02/03" section numbers (numbered steps in a real sequence are fine), no side-stripe borders over 1px, no gradient text, no glass. Sentence case for labels. No italics.
- **Text:** Montserrat via `--font-primary` for all text. Mono only for ids, code and JSON. Smallest text is `--fs-xs` (13px). Body is 16px.
- **Responsive:** must work at 375px with no horizontal page scroll (wide things scroll inside their own `overflow-x:auto` box). Columns stack below 900px. Controls are 44px tall below 600px.
- **Themes:** must look right in light AND dark. Test both.
- **Motion:** only under `prefers-reduced-motion: no-preference`. Under reduce, show the end state at once. Animate transform and opacity (and SVG stroke-dashoffset for beams). Durations come from the tokens (`--t-*`, hop 650ms).
- **Data:** every value is mock and labelled "Mock" where a viewer could take it as real. Hosts are `.example` only. No real tenant ids, emails or names.
- **Accessibility:** real buttons, `aria-pressed` on toggles, a live region for the Now line (`role="status"`), focus visible, dialogs with `role="dialog"` + `aria-modal` (only the true modals) + `aria-labelledby`, Escape closes, focus returns to the opener.

## 3. Shared mock scenario data (use these exact values)
- Lab: **HITL MFA Lab**. Agent: **Banking assistant** (avatar "BA"), acting for **Jordan Lee** (on one page, also test the long name **Maximiliana Oyelaran-Featherstonehaugh**).
- Privilege door `lab-banking-limited`, key `lab-banking-key`, policy `lab-banking-limited-permit`, gateway host `gateway.bank.example`, MCP server `banking-mcp`, tool `transfer_funds`. Amount bands: confirm $250, MFA $500, ceiling $2,000.
- **Flow nodes (left to right):** AI agent (`i-agent`, sub "banking-assistant"), Privilege gateway (`i-gate`, "mcpgw"), Policy check (`i-policy`, "lab-banking-limited-permit"), MCP server (`i-tool`, "banking-mcp"), Bank API (`i-bank`, "/accounts"). One extra node **Approver** (`i-user`, "Jordan Lee · PingID") sits below Policy check and is used only by the hold.
- Scenario **Allow:** "Move $120 from checking to savings". Hops:
  1. agent→gateway: tools/call transfer_funds
  2. gateway→policy: check the door's policy
  3. policy→gateway: ALLOW (under $250)
  4. gateway→mcp: forward
  5. mcp→bank: POST /transfers
  6. bank→agent: 200 OK, receipt `tr_7Q2K`

  Verdict ALLOWED. Deciding line in the JSON: `"decision": "PERMIT"`.
- Scenario **Refuse:** "Move $2,500 to an outside account". Hops:
  1. agent→gateway
  2. gateway→policy
  3. policy→gateway: DENY (over the $2,000 ceiling)
  4. gateway→agent: 403 `tool_not_permitted`

  Verdict REFUSED, with the reason. The MCP server and Bank API stay idle and are labelled "not contacted".
- Scenario **Hold:** "Move $300 to savings". Hops:
  1. agent→gateway
  2. gateway→policy
  3. policy→approver: HOLD, needs Jordan's consent (over $250). The flow pauses amber, and the chat shows a docked consent card (Approve / Deny).
  4. After Approve: approver→gateway (single-use receipt `rcpt_3F9A`, bound to $300)
  5. gateway→mcp
  6. mcp→bank
  7. bank→agent: 200

  Verdict WAITING FOR APPROVAL while held, then ALLOWED. If the user picks Deny: verdict REFUSED, "Jordan said no".

## 4. Pages

### A. `after-agent-run.html`: the hero (chat drives the Flow view)
- Shell bar (see page B for its exact markup; copy it). The page head is only a short h1 "Agent run" plus one sentence.
- Two columns `.work` > `.agentcol` + `.evcol`.
- **Chat column:**
  - Head: avatar, name, "acting for Jordan Lee", status chip.
  - Starter: three suggested prompts as `.pick` buttons, one per scenario.
  - Turns: the user bubble. Then agent text that streams in a few words at a time. Then one `.toolcall` row per hop (n, label, status chip), revealed at 650ms per hop in step with the flow.
  - Dock: Now line (`role="status"`) and composer (input + Send `.primary` with `i-send`). Typing any text that includes "2500" or "$2,500" runs Refuse, "300" runs Hold, anything else runs Allow.
  - Busy means busy: Send and picks are disabled with `aria-disabled` and a reason while a run plays.
- **Evidence column:**
  - Verdict banner (`.verdict`, starts `data-verdict="none"`: "No run yet. Pick a prompt on the left").
  - Views row: a `.seg` with Sequence | Movie reel | Topology | Tokens | Flow, Flow pressed. Other views can show a simple placeholder card saying what draws there.
  - Flow-controls on the right of the row: Replay, Pause/Play, Prev, Next, speed `.seg` 0.5x / 1x / 2x. This closes the review pack's tension 12.
  - The note "Flow is opt-in; Sequence stays the default".
  - **Flow canvas** (`.flow`, about 360px tall at desktop): nodes `.fnode` positioned in percent, beams drawn in SVG between node centres (curved paths). Badges `.fbadge` (hop number) sit at the path midpoint. The packet is `.packet`.
  - Per hop: the beam draws in (stroke-dashoffset), the packet travels the path (`getPointAtLength`), and the target node pulses (scale 1→1.06→1, 420ms) and takes its state ring. The newest beam is `data-tone` per verdict (ok/deny/wait, else info); earlier beams are `.beam--seen`. On a hold the waiting beam marches amber and the node shows a `.chip[data-tone=wait]` tag "Waiting".
  - Clicking a node opens its details inline under the canvas: name, role, "Sent / Received" hops, and the raw request and response in a `.well .code`. This mimics the kit's passport. Drag and zoom are not needed in the mock, but write "Drag, zoom and ?box= links work as today" as a caption.
  - **Under the canvas:** the step rail, a horizontal list of numbered steps (button per hop, current pressed with the underline), and the step detail card. The detail card has the title, one plain sentence, a `.kv` (from, to, status, latency), and the JSON request/response in `.well .code` with the **deciding line highlighted** (`.ln.hl` with `data-tone`).
- 375px: the columns stack, the flow canvas becomes vertical (nodes stacked top to bottom with beams between), or scrolls inside its box. Pick vertical.
- Before pane:
  - `before/ca-after-prompt-light.png`, `before/ca-after-prompt-dark.png`, `before/hitl-agent-run-idle-dark.png`, `before/hitl-agent-run-idle-mobile-375-dark.png`.
  - Problems to list:
    1. 7 to 10 solid-red controls per screen; selected looks like denied.
    2. The default Sequence view reads as a protocol chart and does not tell the story in 10 s.
    3. Step detail and tool list are capped (380px / 132px), which hides the raw evidence.
    4. Text is cut off ("hop the gate took.", the last starter chip).
    5. 10 to 12px text in badges and diagram labels.
    6. The mobile header takes 258 to 288px.
    7. The walkthrough controls (Pause, Prev, Next, Speed) are missing in the tab.

### B. `after-shell.html`: header, mode modal, notices, Now line, verdict banner, chips
- **Shell bar markup:**
  - `<header class="shell"><div class="shell__in">`.
  - Brand: `.shell__brand` with `.shell__logo` "P" and "HITL MFA Lab".
  - Nav: `.shell__nav` with Agent run (`aria-current`), Transfer gate, Diagram, Talk track.
  - Tools: `.shell__tools` holding:
    - Mode `.seg` with Mock (pressed) | Real, plus a lock icon and "owner only" title on Real
    - a Present button `.tbtn`
    - Help `.tbtn` with `i-help`
    - a View menu `.tbtn` with `i-view` (theme and text size inside)
    - Shelf link `.tbtn` with `i-out`
    - a `.shell__menu` button (`i-menu`) that shows below 600px and opens a sheet with the nav and tools.
  - One row at 900px and wider. Show it at three widths (a framed 1600, 900 and 375 preview: use `iframe`-free scaled containers or just responsive sections; real resizing is fine).
  - Measured goal: 56px tall at desktop and at most 64px at 375 (versus 101-115px and 258-288px today).
- **Mode modal** (rule 2), shown in two static frames, MOCK and REAL, plus a "Show the modal" button that opens it live (true modal, focus on "Got it", Escape closes, focus returns):
  - Title "You are in **Mock** mode", with a `.mode-chip`-style word.
  - Two short sentences: what is simulated, and what stays real.
  - Button "Got it".
- **Notices:** error, warn, info, ok and empty, each with icon, title, one sentence and a next-step action. Examples:
  - error: "Could not reach the lab server. Check that the lab is running, then Retry."
  - warn: "The approval lapses in 60 s. Ask Jordan to answer on the phone."
  - info: "Flow is opt-in. Sequence stays the default view."
  - ok: "Receipt spent. The transfer ran once."
  - empty: "No runs yet. Pick a prompt to start."
  - Show the `role` rule: alert for errors only, status for the rest.
- **Now line** in its three announced states: held, done, stopped.
- **Verdict banner** in its four states: allow, deny, wait, and none (unknown outcome word).
- **Status chips:** ok, deny, wait, info and neutral, each with its shape (dot, square, ring), with a caption saying the shape plus the word carries the meaning, never the colour alone.
- Before pane:
  - Screenshots: `before/hitl-header-banner-crop-light.png`, `before/hitl-header-banner-crop-dark.png`, `before/ca-header-banner-crop-light.png`, `before/ca-start-mobile-375-dark.png`.
  - Problems:
    1. The header is 101-115px on two rows, with up to 10 controls.
    2. The Mode select is solid red in both Mock and Real.
    3. "Present (P)" and "Presenter (P)" name the same control.
    4. The MOCK pill is filled red while REAL is outlined.
    5. The long banner paragraph (3 lines at 1600, 13 at 375) is now replaced by the mode modal (rule 2, 11-28).
    6. Messages come in 7 class names (`app-error`, `field-error`, `ro-error`, `pgc-error`, `error`, `empty-state`, `ev-empty`) with side stripes.
    7. There are about 9 chip dialects and three greens.

### C. `after-dialogs.html`: human beats dock, modals are the last resort
- **Docked beat cards** (`.beat`) as they appear inside the chat column, each in a small framed chat column:
  1. Consent: "Jordan, approve moving $300 to savings?", with amount, receipt rules and Approve (primary) / Deny (danger). The flow stays visible beside it.
  2. MFA code: a 6-digit field with the demo hint "Mock: the code is 123123", an error state ("That code did not match. 2 tries left."), and Verify.
  3. PingID push waiting: a phone icon, "Waiting for Jordan to answer on the phone" and a countdown. After 30 s: "No answer yet. Open the PingID app, or Send another push."
  4. CIBA: a binding message shown as a code-tag, expires in 300 s.
- **Floating help dialog** (`.float`): non-blocking, the page stays usable, with Close; opened from Help.
- **Confirm modal** (`.modal-scrim` + `.modal`): "Reset the lab?", saying exactly what is cleared, Cancel (default focus) and "Reset" (danger). Used only for destructive actions.
- **The mode modal** (cross-link to page B).
- A short rules table: when to use docked, floating or modal; focus in/out; Escape; scroll lock only for true modals.
- Before pane:
  - Screenshots: use `before/hitl-transfer-gate-mfa-modal-dark.png`, `before/hitl-transfer-gate-mfa-modal-light.png` and `before/hitl-agent-run-hold-dark.png` if they exist (a capture agent is producing them). Otherwise use `before/hitl-diagram-box-open-dark.png` and say the modal capture was not possible.
  - Problems:
    1. Consent, MFA, push, CIBA and Privilege dialogs are true modals with a backdrop, so they cover the flow they are about.
    2. Phase changes re-key the card and focus is lost.
    3. The placeholder has a 4px red side stripe.
    4. Fixed px fonts do not follow the text-size control.

### D. `after-components.html`: tokens and components sheet
- **Palette table:** token, light swatch, dark swatch, role, and contrast numbers from the audit:
  - body text: 12.2 light / 9.8 dark
  - muted: 6.4 / 5.7
  - link: 7.9 / 6.5
  - accent-line: 5.5 / 6.7
  - danger-text: 7.8 / 6.7
  - status ok: 5.4 / 7.0
  - status warn: 5.9 / 6.8
  - status info: 7.9 / 6.5
  - text on control-bg (dark): 10.0
  - placeholder (dark): 4.6

  Swatches are divs with `background: var(--token)`; label the NEW tokens.
- **Type scale:** 13, 14, 16, 19, 23 and 28, each with a real sample line.
- **Buttons:** primary, default, quiet, danger, disabled with its reason, and loading (a 16px spinner ring using `--border` and `--text`; no Ping logo spinner here).
- **Selection:** `.seg`, `.pick`, nav current.
- **Chips, cards, `.kv` and wells:** a `.card-grid` of three cards (Request, Decision, Receipt) with `.kv` and a `.well .code` with a highlighted line.
- **Forms:** a field with hint, an error, and disabled.
- **Four data states for one region** ("Recent runs"): loading (a skeleton shaped like rows), empty, error and full.
- **Tabs:** the nav and view chips.
- Before pane:
  - Screenshots: `before/hitl-transfer-gate-idle-light.png`, `before/hitl-diagram-box-open-light.png`, `before/ca-start-light.png`.
  - Problems:
    1. Red carries five meanings.
    2. `.chip` is a red mono code tag.
    3. Cards and `.kv` are not in the shared sheet, and `.kv` is forced to one column by a bug at `standalone-ui.css:584`.
    4. Content is capped at 132px, 380px, 7.5rem, 72vh and 820px.
    5. There are two page backgrounds across labs.

### E. `alt-hallmark.html`: the same agent page under Hallmark's restraint (for comparison)
- Same layout and data as A, frozen mid-run at the hold (static, plus one gentle draw-in on load).
- Hallmark rules (from its `flow.md` App screens and `craft.md`):
  - no glow (solid dot with a 1px ring)
  - accent under 5% of the viewport
  - hairlines instead of cards where possible, never a card in a card
  - sentence-case labels, no tracked capitals: the verdict word becomes sentence case, "Waiting for approval", larger weight
  - 120 / 220 / 420ms motion
  - tabular numbers
  - more whitespace
  - status = word + icon
- A short panel at the top compares it with A (what is calmer, what is lost). Cite Hallmark: github.com/Nutlope/hallmark, MIT, v2.0.0 (2026-10-21), and The Tool Nerd review of 2026-11-05 (Hallmark 95, Impeccable 92).
- No before pane needed: replace it with a note that the before is the same as page A's.

## 5. Output
Write your page to `docs/final-ui-standard/<page>.html`. Do not edit `assets/` (report needed additions instead). Before you finish, check it yourself once with Playwright (`python3`, not `python3 -I`) by serving the folder (`python3 -m http.server <free port> --bind 127.0.0.1` in the final-ui folder; stop it by its PID):
- 1600x950 light and dark, and 375x812 dark
- no console errors, no horizontal scroll at 375, the scenario runs end to end

Save screenshots to `final-ui/shots/<page>-<w>-<theme>.png`. Report: the file path, page-local CSS rules you added, anything you could not do, and the screenshot paths.
