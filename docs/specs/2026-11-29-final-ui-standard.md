# Final UI standard: spec and implementation guide

**Change log**
- **2026-12-10 (a preset types itself; Mock pauses):** owner 2026-12-10, after "I did not see it type the prompt that I selected … like a user would" and "put in slight delay on mock so looks more real", then "make both these standards": criterion 21 now requires a picked preset to be typed into the box before it is sent, and Mock to pause before it answers. First built lab-side in `pingair-airline-LAB` (PR 68); the shared kit types from PR 1247, the Mock pause stays lab-side.
- **2026-12-08 (a pick fills and sends):** owner 2026-12-08: criterion 21, a picked prompt lands in the type box and is sent at once, in Agent + Evidence as in the Console. Replaces the fill-only line below.
- **2026-12-08 (Console first, then Agent + Evidence):** owner: "console is first and then when they hit 'Show details' they see Agent + Evidence. so all apps need both". Criterion 29 follows `docs/specs/2026-12-08-console-then-details.md`. The same day's "Agent + Evidence only" wording was wrong. The consumer view and the Agent + Decision panel stay superseded, and the old `29.default` check stays removed.
- **2026-12-08 (every new agent uses the dancing Ping waiting mark):** owner: "make sure all new agents using dancing Ping icon while waiting on LLM in agent chat. Add to our standard". Criterion 21's existing waiting rule is now explicit in `docs/HANDOFF-TEMPLATE.md` rule 18, `docs/UI-STANDARD-START-HERE.md`, both shared kits' adoption docs and a canonical conformance test. New or forked agents vendor the complete kit and official logo; existing labs get it through their ordinary re-vendor/conversion, not a fleet-wide rewrite. Contract: `docs/specs/2026-12-08-agent-waiting-ping-standard.md`.
- **2026-12-08 (one chooser; a pick fills the box; the reply carries the result):** owner 2026-12-08: criterion 21 drops the Try one chips, a picked prompt fills the type box for Send, and every offered prompt answers with its result. Rollout: `docs/PLAN-2026-12-08-prompt-fill-rollout.md`.
- **2026-12-07 (consumer agent by default, rule 32):** owner 2026-12-07 ("go, report-only"): every lab with an agent opens on the consumer view drawn by the kit's `ConsumerViews` (criterion 29), new or forked (rulebook rule 32). `docs/HANDOFF-TEMPLATE.md` section 1 gains it as standing rule 17. `scripts/check-agent-standard.mjs` gains row `29.default`: a lab that renders the kit `AgentColumn` but never `ConsumerViews` is reported as a NOTE, report-only for every lab (never a FAIL, never red CI) until each lab converts.
- **2026-12-07 (auto Story, proposed criterion 31):** every lab on the kit gets Story built from its data and its run (`docs/specs/2026-12-07-auto-story.md`); the 25 hand-written Stories move to it with their words as per-step overrides. Criterion 31 is written here when the shared code (handoff A4) merges.
- **2026-12-07 (consumer first, one agent):** §1 gains criterion 29: the page opens on a consumer view (the lab's site with the agent in a corner panel, or the full-page chat), and Show details opens the Agent + Evidence page unchanged on the same run. Show each step now starts off everywhere (criterion 25's default for pages with no evidence column is replaced). The rules, the reuse table and the one-change-one-file table are in `docs/specs/2026-12-07-consumer-first-standard.md`. Standard only until shared kit round 6 merges.
- **2026-12-07 (Sequence: air around the arrowheads):** owner 2026-12-07 ("arrows are crammed against the box"): arrowheads are sized in pixels, not by line width (a 9-unit head on a 2.5 px line drew 22 px tall); the label box moves up and the request line down; `ROW` 54 to 62 and `TOP` 80 to 86, so a step label clears the call line above it and a two-line actor box. Criterion 26's Sequence sizes updated.
- **2026-12-07 (evidence column is exactly the five views):** owner 2026-12-07, Q1: criterion 26 gains the bullet; lab evidence panels go to a "Run file" or "Step through" tab; `viewContent`, `lead` and children are no longer allowed.
- **2026-12-07 (kit round 5: shared step facts):** owner 2026-12-07, option A: shared Answered by / Decided by facts and per-token decoding; stepExtra removed. Criterion 26 gains the step-detail bullet (spec `docs/specs/2026-12-07-step-detail-shared-facts.md`).
- **2026-12-06 (the dancing Ping mark while the agent waits):** criterion 21 gains: while the agent waits on the model or the run, its turn shows the dancing Ping mark (`PingSpinner`, label "Working on it…"), never a text placeholder such as "Running…"; it must be gone once the reply lands, while a hold is docked and after Start over (the lab clears `working`; the kit does not) (owner: "we forgot to add dancing P when we are waiting on the LLM in our chat agent"). `AgentColumn` already does this; the HITL mock (`after-hitl-full-app-2026-12-06.html`) now shows it, and the family chat panel `shared/chat-agent/ChatPanel.jsx` swaps its "Running…" text for it (kit PR, then one re-vendor PR per lab that vendors it).
- **2026-12-06 (one top menu):** §1 gains criterion 28. Every lab draws its header with the shared `ShellBar`/`TopMenu`, in one order, with one type per control. The owner approved the draft and its eight recommendations (spec `docs/specs/2026-12-06-top-menu-standard.md`, audit `docs/specs/2026-12-06-top-menu-audit.md`, mock `docs/final-ui-standard/after-top-menu-2026-12-06.html`). §5 now points at that catalogue. Criterion 27 (#1025) merged first; 28 builds on its top-menu.
- **2026-12-06 (Start over clears the server conversation):** criterion 25 gains: Start over also clears the agent's server-side conversation history, so the next message starts a fresh conversation, in Mock and Real (owner). Labs do it in their `onStartOver` handler (the kit already has the hook); no kit change.
- **2026-12-06 (kit round 4: dark identity lane is gold):** in the dark theme `--lane-idp` moves from `#ffa500` to gold `#ffd23f` (owner, 2026-12-06): the amber sat OKLab dE 0.043 and 12 deg of hue from the agent's `#ff9633` and read as the same lane; the gold is dE 0.143 and 32 deg away. Its dark siblings `--lane-mcp-as`/`--lane-authorize` move from `#ffc04d` to the lighter gold `#ffe38a` (owner-approved the same day): `#ffc04d` was dE 0.048 from the new gold and darker than it; `#ffe38a` is dE 0.064 from it, lighter, as in light mode, and dE 0.178 from the agent. The agent lane and the light theme are unchanged. Tests: `test/palette-contrast.test.mjs` (dark idp vs agent and agent line: OKLab dE >= 0.10 and hue >= 25 deg; in both themes the siblings are lighter than idp and OKLab dE >= 0.055 from it). Every converted lab re-copies the sheet.
- **2026-12-06 (kit round 3: every Topology and Flow step in its sender's lane):** criterion 26 now covers every Topology and Flow arrow, arrowhead and label outline (not only the newest), each box outlined 3 px in its own lane (the agent's 4 px in light; Flow keeps the §4.4 `--box-dark` fill; status by ring, dash and verdict word; §4.3 and §4.4 updated), the selected Sequence row keeps its lane colour with a heavier line (no accent red), the Tokens switch reads "Run's tokens | Try a change", and in the light theme the agent's outlines are darker (`--lane-agent-line`, fallback `#a35800`) and one step thicker than the other lanes (boxes 4 px against 3; chip and card edge 2.5 px). The light-theme a2a and mcp strokes mix a little more `--text` (75% and 85%) to hold 3:1 on Flow's `--flow-canvas`. Tests: `shared/agent-run/diagramsFive.test.jsx`, `evidenceFive.test.jsx`, `shared/diagram-kit/DiagramKit.test.jsx`, `test/palette-contrast.test.mjs`. Spec: `docs/specs/2026-12-06-lane-colour-topology-flow.md`.
- **2026-12-06 (agent lane yellow-orange, darker outline in light):** the owner approved the agent lane in yellow-orange, `--lane-agent` `#d97a00` light / `#ff9633` dark (`--lane-a2a` `#e8a24f` / `#ffb873`), moved away from red and `--accent`. New token `--lane-agent-line`: `#a35800` in light (5.18:1 on `--bg`), `var(--lane-agent)` in dark. In light mode every outline that marks the agent uses it, one step thicker than the other lanes (criterion 26). Shared sheet PR #993; the kit draws the outlines.
- **2026-12-06 (one page-scroll gesture, criterion 27):** two gestures had been built for the same both-buttons press: drag on agent-run pages (criterion 26) and wheel on diagram-studio (`shared/STANDALONE-UI-PATTERNS.md` §8h, diagram-studio-LAB #49). The owner chose one gesture for every page: hold left, then right, and drag **or** turn the wheel. It lives in `shared/top-menu/pageScroll.js`, which `TopMenu` installs. It has one standard cursor (`shared/top-menu/page-scroll-cursor.svg`). §8h's "whichever button came first" is replaced: right-first opens the menu on Chrome for macOS. Spec `docs/specs/2026-12-06-page-scroll-one-gesture.md`.
- **2026-12-06 (inspector is AI Guard):** §9.2 gains a row: what labs called the inspector is **AI Guard**, and the service a key uses (Model Armor, Azure AI Content Safety, Bedrock Guardrails) is an **AI Guard provider**. Visitor-facing text only; ids, fields, codes and routes keep their names. privilege-model-armor-LAB renamed in its #23 (pinned here in #1031).
- **2026-12-06 (Sequence outlines in full colour):** the owner removed the evidence column's `saturate(0.3)` filter on Sequence actors, outlines, lifelines and notes (it had been set 2026-11-28 to tone colours down); the 3 px actor outlines now show their lane colour at full strength, still with no fill (criterion 26). Test: `shared/agent-run/evidenceFive.test.jsx`.
- **2026-12-06 (sender-lane colour; mock v2 acceptance):** criterion 26 gains "A step is coloured by its sender's lane, in every view" (owner decision): the reel's filmstrip cards, its stage outline, the strip under Topology and Tokens and Topology's lit arrow take the sender's lane colour, as Sequence already did; the reel's route keeps one colour per box. The reel decision now reads "the current filmstrip card is outlined in its sender's lane colour". Shared kit round 2 (fixes from the mock v2 acceptance) builds it, and also updates the Sequence standard's sizes: Fit never scales below natural size (the chart scrolls sideways at 375), lane boxes fit their names at the chosen text size, and actor outlines are 3 px (owner). Every remembered evidence choice (Run record, Sequence zoom, text size and speed, reel speed, the step detail's RFC info and text size) is keyed by the lab's id in one form (`/<lab>/`), so a saved choice under the old key form starts fresh once.
- **2026-12-06 (a hold the lab cannot deny):** criterion 25 gains the case of a hold answered only outside the page (CIBA by email or push): Start over stops waiting, clears and says where declining is done; never "denied", never a failed deny; Real only (owner, airguard-LAB conflict report Q9, MA6). Not built in the shared kit yet.
- **2026-12-06 (24 to 26 built):** the status lines of criteria 24, 25 and 26 now say the shared kit has them (#987 agent column, #989 evidence five ways with the reel decisions and `fillSpec`), when a lab is held to them (its sweep re-vendor), and that the mock v2 on :5461 becomes the reference once approved. Run record stays a toggle, off by default (criterion 26, unchanged).
- **2026-12-06 (Movie reel decisions):** the owner reviewed the reel and chose five fixes (criterion 26): no red outside primary actions and refusals (method chip plain, "If you skip it" amber, current card in its lane colour), the filmstrip wraps (no sideways scroll; §3.7), the route stacks on a phone, Full screen moves into the reel's bar and Sequence's toolbar (criterion 20), and catalog text names the lab's own actors (criterion 22, `shared/hop-detail`).
- **2026-12-06 (three owner answers):** Sequence's request line shows the path with the query as `?…` (criterion 19's compact places, criterion 26); the Full screen button never sits on a row of its own (criterion 20); "Show each step" is off by default where the evidence column is beside the chat (criterion 25; Story and takes still turn it on while they run, criterion 24).
- **2026-12-06 (one reference for every lab):** criterion 26 gains "The mock is the one reference for every lab": the Evidence mock's Movie reel, Topology and Tokens are the standard for every lab's evidence from today, built once in the shared kit; a lab with its own evidence UI moves to the shared views when it is next changed; criterion 26 also records the approved Sequence standard (sizes and measured label boxes) that every lab is brought to (owner).
- **2026-12-06 (the evidence column, five ways):** §1 gains criterion 26: every agent lab shows all five evidence views (Flow is on the switch everywhere; the default view is still Sequence), the Movie reel becomes a player, Topology draws live on an ELK layout, Tokens becomes a token chain with an encoder, Sequence colours its arrows and box outlines by lane, a Run record table is a toggle, and the page (not the panels) scrolls. Owner decision 1 and the Out of scope line on Sequence, Movie reel and Tokens are amended to match. §4.1 `views` default and §4.4 refit rule updated; new §4.7 vets `elkjs@0.12.2`. Approved look: the Evidence mock, curtismu7/poppy-demo-LAB#81 (owner reviewed it piece by piece on 2026-12-06). **Standard only:** the shared kit does not have 26 yet, and no lab is held to it until the shared port merges.
- **2026-12-06 (the agent column moves; steps or result; Start over):** §1 gains criterion 24 (the agent column is docked by default and can be resized, floated or opened in its own window, with a visible way back) and criterion 25 (a "Show each step" switch and a Start over button in the agent column). Criterion 20's fold is the one-button tab (shared `AgentColumn` since A8; picked from privilege-model-armor-LAB). Start over denies a held call before it clears (owner). Criterion 8 and criterion 16 gain a line each for a moved agent. Independent review on PR #978 applied. Criterion 21 keeps the All prompts drop-down (a "More prompts" chip was mocked and turned down). Approved look: `docs/final-ui-standard/agent-column-mock.html`. **Standard only:** shared `agent-run` does not have 24 and 25 yet, and no lab is held to them until it does.
- **2026-12-05 (tool calls pass through the gateway):** §1 gains criterion 23 (a tool call is never one agent-to-tool arrow; the header counts hops). Found in agent-session-guard-LAB (fixed in its PR #1); the fleet check the same day found no other lab breaking it.
- **2026-12-04 (lab check follows conversion):** the check each lab vendors (`shared/check-ui-standard.sh`) now applies the 2026-12-03 `V1` rule in the lab's own CI: until a lab has `docs/FINAL-UI-CONVERSION.md`, an older shared sheet passes and a hand-edited one still fails. Spec: `docs/specs/2026-12-04-sheet-check-by-conversion.md`. §6b item 4 updated; a lab gets this only once its script is re-copied.
- **2026-12-03 (ui-patterns gate by conversion):** on an enforced page, `V1` (an old copy of the shared sheet) and `P10` (a red selected control) fail only once the lab has `docs/FINAL-UI-CONVERSION.md`; until then they are reported as advisory; a hand-edited sheet still fails. The rule is in §6.
- **2026-12-03 (locked Real on the dark bar):** §5 gains the unpressed and locked segment colours and the both-themes check; `shared/standalone-ui.css` fixed.
- **2026-12-05 (one handler for typed and picked text):** criterion 21 gains the one-handler rule and the three traps found on main (spec `docs/specs/2026-12-05-chat-consistency.md`).
- **2026-12-02 (the agent is a chat; plain step titles):** §1 gains criterion 21 (the agent is a chat: greeting, type box, prompts that send; one Run button only for a tester or tool with no agent; PR #871) and criterion 22 (step titles are plain English; owner 2026-12-02). The shared step list inside the agent's reply (`TurnSteps`, PR #872) is where viewers read those titles first. A conversion that refreshes an earlier one must check both.
- **2026-12-01 (cimd conversion lessons):** added §11.18 to §11.21 from cimd-LAB PR #47 (open, builder-reported checks with its six CI jobs passing): scope the Motion dependency to actual animation users and fix the checker as an open separate change; inspect the combined shared/lab CSS cascade on filled diagram boxes and every page for ARIA-role/landmark errors after vendoring; verify historical shared versions before calling DIVERGED a hand-edit. Clarified that §9.5's Postman folder name omits the generated `(MOCK ONLY)` suffix. No cimd lab or shared checker is changed here, and this is not acceptance of PR #47.
- **2026-12-01 (production-proof lessons):** added §11.10 to §11.17, production-build and browser-evidence lessons from reviewed component branches, plus first-run Story tools, docked-composer scrolling and Story slideshow geometry checks. These are implementation lessons and review requirements, not claims that every app already implements them. Finished-pilot visual approval remains open. App-specific story composition, a different desk ratio or a presenter-film traversal require an explicit owner decision and are **OPEN**, not new fleet-wide approval (§11.9, §11.11, §11.12).
- **2026-12-01 (lessons-update loop):** added §11.9's continuing lessons-update protocol. Per-app acceptance and finished-pilot visual approval remain distinct from merged components.
- **2026-12-01 (A1–A6 follow-up):** recorded the shared A1–A6 implementation merged in PR #836: messages and surfaces, opt-in Flow, docked approval Beat, diagram controls, package pins/test harness and opt-in live Story effects. Updated §3.8's former video-only descriptions, added the manual-reveal, graph-join, focus/failure, toolbar/reset and harness-boundary rules, and documented the shared Node glob in CI. These are **shared implementation contracts only**: no lab has converted; each lab re-vendor still waits for its owner's-go wave.
- **2026-12-01 (readable holds):** §3.8 gains item 6, readable holds (a slide or bubble stays up long enough to read, and no longer), with its checker gate. The numbers come from `shared/story/hold.js` and `docs/specs/2026-11-30-readable-holds.md`.

- **2026-11-30:** added the owner's 2026-11-29/30 rules. §1 criteria 13 to 16 (evidence views, live reveal, honest verdicts and labels, Story wiring) and the Protected rule "Takes keep working". New §3.8 (Story overlay and video), §3.9 (picker group headings), §3.10 (class names) and §9 (Ping product names, with the glossary). §6b (re-vendor passes, which also holds the fleet-hygiene rules) and the rollout status table. §7 gains the video and glossary documents. The numbering of every earlier section is unchanged.
- 2026-12-01 (Real is only for a real call): the owner answered the open question in §5. §1 criterion 17 says what a run nobody checked looks like.
- 2026-12-01 (mode honesty): §1 gains criterion 17 (the mode shown is the mode that runs) and criterion 18 (drawn product windows), §5 says what the Mode control may show. From coding-agents-LAB #38 and #42.
- 2026-11-29: approved (PR #762).
- 2026-12-01 (see the call, full screen): §1 gains criterion 19 (every step shows its API call) and criterion 20 (the agent folds to the side; a view or the details fill the page). Shown in `after-hitl-full-app.html`; components A7 and A8 in `NEW-UI-0-BUILD-COMPONENTS.md`.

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
1. **Flow is the fifth evidence view**: Sequence | Movie reel | Topology | Tokens | **Flow**. Since 2026-12-06 (criterion 26) all five are on the switch in every agent lab; it was opt-in before. Canonical default stays **Sequence**. A lab passes `defaultView="flow"` (or a controlled `view="flow"`) **only with the owner's go for that lab**. Labs with the go: `hitl-mfa-lab-LAB` (owner 2026-11-30).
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
   - A floating agent (criterion 24) first floats over no flow node, and the check above also runs with the agent floating; after that the visitor places it.
9. **Header:**
   - At 1600px the shell bar is one row and at most 64px tall.
   - At 375px it is at most 64px, with nav and tools in a menu sheet.
   - Mode is a neutral segmented control (Mock | Real).
   - The control is named "Present" everywhere.
10. **Type:** no `font-size` below `0.8125rem` (13px) in shared or lab CSS, and no `px` font sizes in shared components (rem only). Checker rule T5, advisory. The enforced T2 (10px floor) stays until wave 5 retires it into T5.
11. **No caps on evidence:** no `max-height` on step detail, tool lists, passports or JSON panes (rule J1 extended). Only the chat transcript scrolls.
12. **Docs:** every document in section 7 marked UPDATE is updated in the same rollout, and every one marked RETIRE carries a "Superseded by" line at the top.
13. **Evidence column: one view of the run at a time** (owner 2026-11-29, main `40adb4e7`).
    - Sequence and Movie reel are two views of one run. Only one is on screen.
    - The one-row reel strip (`aside.reel-vertical`) rides only under Topology and Tokens. Never under Sequence or Movie reel.
    - Check: select Sequence and assert `.reel-vertical` is absent. Select Topology and assert it is present.
    - A lab that vendors the fixed `shared/agent-run/EvidenceColumn.jsx` must also vendor the matching `agent-run.test.jsx`. An old copy of that test asserts the old behaviour (a strip under Sequence) and fails.
14. **Live reveal: the views draw the run as it arrives** (owner 2026-11-30).
    - Every view (Sequence, Movie reel, Topology, Tokens, Flow) draws from the revealed slice (`shown` from `useRevealedHops`) and gains one hop per tick. A view must never draw the whole run before the reveal gets there.
    - While a run is drawing, the evidence header reads "n of N hops". The shared default does this. A lab that passes its own `count` keeps the progress, for example `` `UC12 · ${live.revealed} of ${run.hops.length} hops · MOCK engine` ``. A static "8 hops" string is a defect.
    - A retry after a hold joins the same run: it keeps the same `runKey`, keeps the hops already drawn and draws only the new ones. It never restarts at hop 1. The hook treats a new key as a new run.
    - For the hook to resume, the retry's `hops` must be the whole path (attempt, hold, human beat, executed), not a shorter list. If the held hop is gone from the new list, nothing new is drawn.
    - The hook pauses only on a hop whose `verdict` is `"held"`. The hop that waits for a person (consent, step-up, push, Privilege hold) therefore carries `verdict: "held"`. A hold marked `obligation`, or `ok` because a label did not match, never pauses and the controls below cannot line up with the drawing.
    - The approve and decline controls appear when the held hop is drawn (`live.held`), not when the response arrives. Gating the controls on `live.held` is only safe once every hold hop carries `held`, otherwise the controls never show.
    - **Manual inspection does not bypass a decision.** `stepForward()` stops the reveal timer before advancing and never advances beyond a visible held hop. `stepBack()` also pauses; it may expose earlier evidence, but it does not answer or dismiss the hold. A queued tick must never advance past the requested hop. Prev/Next preserve the detail of skipped (`verdict: "skip"`) hops: they are not animation steps, but remain selectable evidence and are labelled "not in this run". The verdict line stays mounted while the evidence view changes.
    - **Answerable holds pause; terminal simulated holds do not.** The default is `holds: "pause"`; the same value goes to `useRevealedHops` and `EvidenceColumn`. Only a simulated hold that ends the run and has no answer uses `holds: "terminal"` in both places. The held hop remains visible, playback continues to the end, and Replay and Save become available when the last hop is shown. Never use terminal mode for a case with Approve/Deny controls.
    - **Only a newly received run animates.** `animate: false` shows an old result, a persona or Mock/Real mode switch, or a return to the page immediately (up to an unanswered hold). On the first render of a new `runKey`, the previous run's `shown`, `revealed`, `last`, `done`, Replay and Save state are not exposed: there is no stale-result flash.
15. **Honest verdicts and labels** (owner 2026-11-30).
    - The verdict banner and the chat reply come from the call's HTTP status and error. A 4xx answer is never ALLOWED and never "Done". An error the lab does not recognise is DENY or HOLD, never PERMIT. Hops that describe a step that has not happened yet (a CIBA approval, a poll) carry `obligation` or `held`, never `ok`.
    - A run is labelled REAL only when its hops came from a real call. Hops from a mock engine stay `mock: true` and keep the MOCK tag whatever the Mock | Real switch says. Do not write "REAL gateway" over mock hops.
    - Every held case the page offers a way to answer has a working Approve path. A case the tab cannot complete (for example a step-up that needs a challenge the tab never starts) hands off to the lab's own tab and shows no dead Approve button.
16. **Story works on the page it films** (owner 2026-11-30).
    - A lab whose Story targets live on a non-default tab opens that tab before `story.start()` and waits for the first target (up to about 4 s). Steps that need a tab name it (`tab:`), and the host's `switchTab` sets the hash, so Back and Next keep working after the viewer changes tab.
    - A host's run-done wait resolves only after the page has drawn the result: wait a settle time or poll for the step's target. The event that announces the end of a run fires when the fetch resolves, before React draws.
    - One viewer action announces one run. A setup write (a policy POST before the transfer) is a step, not a run.
    - Every page action the lab's take performs between two bubbles is a prompt step in the Story script ("press Approve"). Otherwise Next and Play for me narrate a result the page does not show.
    - Starting Story, Play for me or a take docks the agent, closes its window, uses the default width and turns "Show each step" on (criterion 24), so no bubble is skipped because the agent moved.
    - A PR that changes a lab's default tab, or moves an element a Story step targets, updates the Story wiring (`storyWiring.js`, `storyScript.js`), the take and their tests in the same PR.

17. **The mode shown is the mode that runs** (from coding-agents-LAB, 2026-12-01: its header said Real, the badge said live, and the AI Gateway was never called).
    - Choosing Real sends real. A lab whose own word for Real is `live` or `local` maps it to the path that makes the real call, never to a simulated engine. Check: choose Real in the header, run something, and assert **the request that leaves the page** (or the server path taken) is the real one. The lab's own tests chose Real and asserted that the badge said live, so they pinned the bug.
    - A mode the header does not offer (a lab's own `live` engine) is never drawn as Real.
    - A saved mode is a wish, not a fact. A saved Real without its settings, and a saved word whose meaning changed, open Mock with one plain line saying so. Neither ever opens Real silently.
    - Changing what a mode button does lists first what the page could reach only through the old behaviour, and keeps it.
    - **A fallback is chosen before the run, from the settings, never from a failure.** Where the owner allows a lab to run Real without its gateway (coding-agents-LAB, 2026-12-01), it is "Real, offline", labelled on the run and in its record. With the settings there and the gateway down, slow or refusing, the run shows the gap. With half the settings there it does not run.
    - An action that went ahead because nobody answered (fail open) is not ALLOWED by the product. Criterion 15 applies: the word and the tone say it was not checked. Say the same of a refusal by the failure policy: "Not checked: proceeded" (wait tone) or "Not checked: refused" (deny tone), and no line beside it that names a decision, a rule or an evaluation. The raw answer the agent receives does not change.
    - Text beside a run names its own mode: a note that says "Mock" in Real, or "nothing leaves" in Real, is a defect.
18. **A drawn product window says it is drawn** (coding-agents-LAB, 2026-12-01). A lab may draw a third-party editor or agent window in Mock. A "simulated" chip stays visible inside it, one line says it was drawn by the lab, and there is no product logo or artwork. It shows only outcomes the lab computed, never a block the product did not make, and it never stands in for the real program in Real.
19. **Every step shows its API call** (owner, 2026-12-01: "I see the results but not the actual API call used").
    - A step that sent a call shows the request line (method and full URL), the tool for an MCP call, and the status once there is an answer. The same line, from one shared component, is in: the call bar under every evidence view, the step detail, the step rail and Sequence (method and path), the chat's tool row, and an "API call" column in the run record.
    - The detail shows the whole call: request line, headers, body, then status and response. Long URLs wrap; nothing is cut off.
    - **A step that is an answer shows the call it answers**: "Answer to call 1", that call's request, then this response. The step a run ends on is usually an answer, so without this the visitor sees a result and no call. "Received" and "Passed on" panes are gone.
    - A call with no answer yet (a hold) says "No answer yet". A step that sent nothing says "No API call" and why ("The mock policy runs inside the lab").
    - **Nothing is made up.** The line comes from the hop's recorded `request` and `response`. A Mock run shows the lab's own routes and keeps the "Simulated" chip; a Real run shows what was sent. A hop with no recorded request says so. A secret, key or client secret is a placeholder ("Bearer <agent access key, hidden>"), never the value, in the line, the detail and anything copied. Tokens follow the lab's existing rule.
    - Tests: each kind of step (call, answer, hold, no call, refused, no recorded request), a 200-character URL, a key that must not appear.
    - **Compact places (criterion 26, 2026-12-06):** the Run record's API call column, the Movie reel's stage and **Sequence's request line under each arrow** (owner, 2026-12-06) show the method and the path; the query becomes `?…` (Run record, Sequence) or is left out (reel stage), because the full line is one click away in the step detail and in the arrow's `<title>`. Nothing is cut off with an ellipsis mid-path. Everywhere else the rule above holds.
20. **The agent folds to the side, and a view or the details fill the page** (owner, 2026-12-01).
    - **Fold.** A button in the agent column's header folds it to a narrow tab on the side (from 900px up; a one-line bar below that). The evidence takes the width. The tab is one button, so a click anywhere on it opens the column: "›", "Show the agent", the agent's name and its live status chip, written top to bottom (shared `AgentColumn` since A8, `.agentcol-fold`, with "Answer needed" when held; owner 2026-12-06 picked it from privilege-model-armor-LAB). It supersedes the small rail in `after-hitl-full-app.html`. The chat, a typed draft and a running run are kept: the column is hidden, not unmounted. The choice is remembered per lab.
    - **A person's decision is never hidden.** When a run is held, the column opens by itself. While a view fills the page, its bar says "Waiting for approval" with an Answer button that leaves full screen, opens the column and focuses the approval card.
    - **Full screen.** Every evidence view (Sequence, Movie reel, Topology, Tokens, Flow) and the step detail have a Full screen button. It fills the page, not the monitor (no browser permission, works in a take). The view tabs, walk-through controls, call bar and step rail stay. A Details switch puts the step detail beside the view (from 1000px up; below that, under it).
    - Escape and "Exit full screen" both leave. Focus moves in and returns to the button that opened it. The rest of the page is inert while it is open. The Story bar stays on top, starting Story leaves full screen and opens the column, and changing tab leaves full screen.
    - **No row of its own** (owner, 2026-12-06): the Full screen button sits at the end of the view switch row or of the view's own toolbar (the Movie reel's Prev / Play / Next / Speed bar, Sequence's toolbar), never on a row by itself, so there is no empty band between the tabs and the view. Test: the button's row also holds the view tabs or the toolbar.
    - Sequence draws to the full width. Flow and Topology refit after a fold, a full screen and a resize, and keep the boxes a visitor moved.
    - Tests: fold keeps a draft and a run; a hold unfolds; Answer reaches the card; Escape and focus return; inert; no sideways scroll at 1600, 1280, 900, 768 and 375 in light and dark.
21. **The agent is a chat** (owner, 2026-12-02: "We seem to have lost the Agent interface, which was the whole idea").
    - Every lab with an agent (a persona that acts for someone) talks with the visitor. It has a greeting before the first turn (`starter`), a type box with Send (`composer.kind: "chat"`), a drop-down of prompts to pick (the All prompts list, `picker`, grouped; a pick fills the type box and sends it — owner 2026-12-08: the only prompt chooser; the Try one chip section is removed) and the visitor's own words as the turn. `composer.suggestions` only fills the box: it is not the All prompts list. A held call's approval card docks in the chat (section 4.5).
    - A lab's use cases become prompts in the agent's words. Typed text is read back to a use case, or to an amount or argument the lab's engine decides. Text the lab cannot act on gets a question from the agent and sends nothing. The reply still comes only from the run.
    - One handler for typed and picked text (2026-12-05): Send and an All prompts pick all call the lab's `ask(text)`, which reads the text to a case it can run (`caseFor`) or to `{ question }`; a question is an agent turn and sends nothing. Three traps seen on main: running text it cannot read as the first use case (observability-run), refusing all typed text until a use case is picked while offering no prompt that picks one (cedar-in-privilege), and a `composer.suggestions` list as the only prompt list (privilege-gateway-client). Spec: `docs/specs/2026-12-05-chat-consistency.md`.
    - **A pick fills and sends** (owner, 2026-12-08: "fill and send everywhere", the same as the Console presets). Choosing a prompt puts its exact words in the type box, where the visitor sees them land, then sends them with no further click. Editing or clearing the box before it goes calls the send off. Typed text still needs Send or Enter. This supersedes the fill-only rule written earlier the same day. Tests: the box holds the words before any request goes out; exactly one request follows with those words; an edit first means none.
    - **The visitor watches it being typed** (owner, 2026-12-10). Wherever a prompt is offered for one-click use (the Console's Preset prompts, the chooser, starter cards), the words appear in the type box a few characters at a time, as a person would type them: about 1.2 s at most whatever the length, a 600 ms hold, then the send. A click or a key while it types calls it off and sends nothing. With reduced motion the box fills at once and sends. Tests: the box grows by prefixes; nothing is requested until the whole prompt has been shown; cancelling means no request.
    - **Mock pauses before it answers** (owner, 2026-12-10). A Mock run answers after a short wait (about 0.9 s) with the working state showing, so it reads as a run. Real never gets an added delay: its timing is whatever Real takes. The delay is presentation only (the same request, the same result), is zero in unit tests, and a Reset or newer run during the wait discards the old answer.
    - **Where the code lives.** The shared kit composer types, holds and sends (PR 1247). The Mock pause is the lab's own (`pingair-airline-LAB` `web/src/typing.js`, `MOCK_THINK_MS`). A lab that draws its own composer must resolve `AgentPresetContext` (`agent-run/AgentSlot`) itself: the kit no longer calls `onAsk` for a Console preset, so without it the preset buttons do nothing. Never edit the vendored kit.
    - **The reply carries the result** (owner, 2026-12-08: "if user has prompt 'Show me my bookings' then it should show bookings"). Every offered prompt returns what it asks for, in the agent's own turn: a request for data shows the data, a request to act says what happened. "I ran it, see the evidence" alone is not a reply. This holds in Mock and Real; when Real cannot supply it, the lab says so or answers from clearly labelled sample data, and never swaps in an unrelated answer (check that the Real agent route offers the tool). Tests: one per offered prompt family, asserting the result text.
    - The prompts stay as the All prompts drop-down alone (owner 2026-12-08, superseding the 12-06 chips-plus-drop-down line): the chip section duplicated the same prompts and took chat space for a second chooser. Do not add a Try one chip section, or a "More prompts" chip in place of the drop-down.
    - **The dancing Ping mark while the agent waits** (owner, 2026-12-06). From Send until the reply lands, the agent's turn shows the dancing Ping mark (`PingSpinner` from `shared/agent-run`, label "Working on it…", the official logo from `branding/ping-logo.png`, still under reduced motion). Never a text placeholder ("Running…", "…", "Thinking") and never a generic circular loader. It must be gone once the reply lands, while a held call's approval card is docked, and after Start over. `AgentColumn` shows it exactly while a turn has `working: true`, so the lab clears `working` when the reply lands, when it docks a hold and on Start over (the kit does not do it for the lab); the family chat panel (`shared/chat-agent/ChatPanel.jsx`) shows the same mark while a send is pending. Tests: the mark (`data-testid="ping-spinner"`) is in the turn while a send is pending; it is gone once the reply lands; in a lab with holds, gone while the approval card is docked; gone after Start over.
    - One Run button (`composer.kind: "run"`) is only for a tester or tool with no agent persona. A list of use-case titles with a Run button is not an agent interface.
    - Approved look: `docs/final-ui-standard/after-hitl-full-app.html`. Worked example: hitl-mfa-lab-LAB draft PR #100 (`AgentRunTab.jsx`: `promptOf`, `caseFor`); until it merges, hitl-mfa-lab-LAB `main` still shows the old runner, so read the PR, not `main`.
    - Tests: the greeting and Send are there and no Run button; a typed request and a picked prompt each run in the visitor's words; text with nothing to act on sends nothing.
22. **Step titles are plain English** (owner, 2026-12-02).
    - Every step title a viewer reads (the step list in the agent's reply, Sequence, Movie reel, Flow, Topology labels and the step detail) says what happened in a few plain words a non-engineer understands: "Call the refund tool", "Ask the policy", "Wait for your approval", "Retry with the approval receipt".
    - Never a protocol method, a function, a path or an identifier: not `tools/call`, `evaluateAmountPolicy`, `POST /token` or `create_transfer`. That detail stays visible on the call line under the title (criterion 19), so nothing is lost.
    - The title is the lab's hop data (`hop.title`); the shared components never rewrite it. A hop with no title falls back to its `kind`, which is a slug, so every hop the engine emits has a title, in Mock and in Real. Trap: `enrichHop` (shared/hop-detail) sets `title` from the catalog entry, and the catalog titles a `tool-call` as "tools/call", so set the plain title **after** `enrichHop` (hitl-mfa-lab-LAB #101, `server/src/hopsOf.js`).
    - Product names stay as written (§9): "Ask PingOne Authorize", "Send a PingID push".
    - Tests: a lab test that every hop its engine emits, in every use case and mode, has a `title` that is not its `kind` and does not look like code: no leading HTTP method (`/^(GET|POST|PUT|PATCH|DELETE)\b/`), no `word/word` method (`/^[a-z]+\/[a-z]/i`), no call parentheses (`/\w\(/`), no `snake_case` (`/[a-z]_[a-z]/`).

    - **Catalog text names the lab's actors** (owner, 2026-12-06): narrative, fact and spec text from `shared/hop-detail/hop-catalog.json` uses actor placeholders filled by `enrichHop` with the lab's own labels, never a fixed actor such as "the BFF". A test fails on a catalog string that names an actor the hop's `from`/`to` does not have.
23. **Every tool call passes through the gateway lane** (owner, 2026-12-05).
    - In a lab whose agent calls tools through a gateway (Privilege, an AI Gateway, the lab's mock door), the Sequence draws each call as agent → gateway, then the gateway's answer: gateway → the tool's lane (MCP tool, resource server) when allowed, gateway → agent when refused; a held call stops at the gateway's decision until it is approved. Never one agent → tool arrow: the gateway is what the lab teaches, and an arrow that skips it hides it.
    - If the server records one row per call, map the rows to hops in the lab (`server/src/hopsOf.js`, or a web-side mapper like agent-session-guard-LAB `web/src/evidenceHops.js`) and keep the old field for the lab's other readers (`AGENT-RUN-ADOPTION-GUIDE.md` section 6).
    - How the policy decision is drawn is the lab's choice: its own Authorize lane (cedar-in-privilege-LAB, agent-session-guard-LAB) or a note on the gateway lane (observability-run-LAB, privilege-gateway-client-LAB), since Privilege evaluates policy inside the gateway.
    - The evidence header counts hops: keep `EvidenceColumn`'s default "n of N hops" and never pass a `count` that counts calls. One call is several hops, so a call count disagrees with the step numbers.
    - Tests: a lab test that runs the engine for an allowed and a refused use case (and a held one, if the lab has holds) and asserts that no hop goes from the agent lane straight to a tool lane, and that every tool hop follows an agent → gateway hop.

24. **The agent column is docked by default, and can be resized, floated or opened in its own window** (owner, 2026-12-06: "by default on the page, so it looks part of the page. But then if want to can pull out and move to another monitor").
    - **Status (2026-12-06): built in shared `agent-run`** (#987, merged `c2cfdc1f`). A lab meets criteria 24 and 25 when it re-vendors `shared/agent-run` at or after that commit (the agent-UI sweep, tracker `~/Development/AGENT-UI-SWEEP-TRACKER.md`); a lab on an older copy is not held to them until its sweep PR. Labs with their own chat meet them in their own UI, as for criterion 21. A lab's `take.py` dispatches `agent-run:take` so a take docks the agent (shared `agent-run/README.md`).
    - **Opens docked.** Every visit opens with the agent in the page, reading as part of it (folded, if it was folded last time: criterion 20). Floating or a window is never restored on load. A floating agent's last position and size are kept for the next time it floats.
    - **Resize** (900px and wider). A bar between the agent and the evidence sets the column's width: drag it, or focus it and use the arrow keys (Shift for bigger steps, Home and End for the limits, Enter or a double click for the default width, the shared `clamp(340px, 30vw, 460px)`). It is a `role="separator"` with `aria-valuemin`, `aria-valuemax`, `aria-valuenow` and `aria-valuetext`. Limits: 320px, and the work area's width minus 380px (at most 760px). The width is re-clamped on every resize of the page; the saved value is kept for a wider page.
    - **Float** (900px and wider). Drag the agent by its header (it lifts after 6px), or use the float button in its header. It floats over the page and the evidence takes the width. It first floats at the work area's far edge, at its docked size, over no flow node (criterion 8's check runs with it floating); then it moves by its header and sizes from its left, right and bottom edges and corners. Its header stays on screen, clear of the shell bar, the Story bar and the chapter rail (they count as the viewport edge, §3.8). Moving and sizing a floating agent is pointer-only; the keyboard path is the dock and the window (WCAG 2.1.1 and 2.5.7 exception, recorded here).
    - **Own window** (900px and wider). A pop-out button in the header opens the agent in its own browser window, to move to another monitor. Dragging a floating agent past the browser's edge does the same. It is the same column, not a copy: the chat, the run and the evidence stay one, so a prompt picked in the window updates the evidence in the page. The window follows the page's theme and text size, and its title names the agent and the lab. One window per lab per tab.
    - **Putting it back is one click and always in sight.** While the agent floats or is in its own window: a **Put back** button, in words, in its header; a tab at the side of the page where the column belongs ("Floating" or "In its own window", "Put it back", the status chip; its accessible name includes the status, for example "Put the agent back. Held"); dropping it on the dashed slot shown while it is dragged; a double click on a floating agent's header; closing its window.
    - **Fold only while docked.** The fold button shows only on a docked agent; floating and window agents have Put back instead.
    - **Focus and announcements.** After Float, focus goes to Put back; after Put back, to the float button; after the pop-out, to the side tab in the page. Each move is announced in a polite live region ("The agent is floating", "The agent is in its own window", "The agent is back in the page").
    - **Narrow screens** (under 900px): docked only. The float and pop-out buttons and the resize bar are hidden, and the side tab is a one-line bar. A floating agent docks when the page narrows; a window stays open.
    - **A person's decision is never hidden** (criteria 8 and 20 still apply). Wherever the column is, a held run shows its approval card in the column, and the side tab shows "Held". Full screen's Answer brings the agent to the person: it opens a folded column, docks a floating one, and in a window focuses the approval card (if the browser will not raise the window, the side tab's "Held" is the fallback). During full screen a floating agent is inert like the rest of the page; a window stays live.
    - **Story and takes.** Starting Story, Play for me or a take puts the agent back (docks it, closes its window), uses the default width and turns "Show each step" on, for as long as the Story, Play for me or the take runs. The remembered width and steps choice are not overwritten and come back when it ends. Float and pop-out are unavailable while it runs. Criterion 16 still applies: a bubble must never be skipped because the agent moved.
    - **Modals.** While a true modal is open in the page (the mode modal, "Reset the lab?"), Send, the prompts and Start over in the agent's window are `aria-disabled` with the modal's reason.
    - **Long names and 200% text.** The side tab shows the status chip first and caps its height, so a long name wraps instead of pushing the chip out of sight. At 320px wide and 200% text with a 60-character name, the header's name wraps (never clips) and its buttons may wrap to a second row.
    - **Storage.** "Remembered per lab" means a storage key that includes the lab's id: every lab behind the lab-proxy shares one origin. With the same lab open in two tabs, the last write wins for the width and the floating place.
    - **Build note.** In React, render the column into the new window with a portal (`createPortal` into the window's `document.body`, after copying the page's stylesheets and icon sprite), so there is one React tree and one state. Mirror stylesheets that load after the window opens. Code inside the column uses the element's `ownerDocument` and `defaultView`, never the global `document` or `window` (Beat focus, the 900px `matchMedia`, ResizeObserver, Escape listeners, `inert`). The mock moves the column's DOM node instead. A take or e2e that drives the column keeps working (Protected: "Takes keep working").
    - Tests: width by drag and by keys, remembered, and re-clamped (a saved 760px at a 900px window: no sideways scroll); the header drag floats it beside the flow and the slot docks it; each way back docks it and focus lands as above; the window holds the column, follows theme and text size, and closing it brings the agent back with the run; a held run in a floating or windowed agent shows its approval card and "Held" on the side tab, and Answer reaches the card; Story started while floating, in a window or with steps off docks the agent and reaches every bubble; under 900px no float, pop-out or resize, and no sideways scroll at 1600, 1280, 900, 768 and 375 in light and dark.
25. **The visitor controls the chat: steps or result only, and Start over** (owner, 2026-12-06). Status: as for criterion 24 (built in shared `agent-run`, #987; held from each lab's sweep PR).
    - **Show each step.** A small switch under the agent's header. **Off by default where the evidence column is beside the chat** (owner, 2026-12-06: the chat repeated every step the evidence already shows); on by default only on a lab with no evidence column. On: each reply lists its steps (criterion 22). Off: each reply keeps the agent's own words and the result, and where the steps were it says, as real text, "1 step hidden" or "n steps hidden. The evidence shows each one." The evidence column does not change, and an approval card is never hidden. The switch's on state is neutral, never a red fill (owner decision 4). The choice is remembered per lab. **Superseded by criterion 29.7 (2026-12-07): off by default everywhere, once kit round 6 is re-vendored.**
    - **Start over.** The shared Top Menu Reset is the one Start over control (owner 2026-12-08: the earlier button beside the steps switch is retired). One click, no confirm. It stops a run in progress, clears the conversation and the evidence, goes back to the greeting with the All prompts drop-down reset, and puts the cursor in the type box. It bumps the Beat's `generation` (§4.5), so a late answer from a cleared approval changes nothing. Starting over during Story ends the Story. It keeps the mode, the theme, where the column sits, its width and the steps choice. It is `aria-disabled` until something has run (the standard disabled style: full opacity, muted text) and announces "Started over". Start over and the steps switch stay usable while a beat is open (§4.5 disables the chat's other controls).
    - **Start over clears the server's conversation too** (owner, 2026-12-06). Besides the chat, the run and the evidence, Start over clears the agent's server-side conversation history, so the next message starts a fresh conversation, in Mock and Real. The kit already gives the lab the hook: `onStartOver({ generation, story })` on `AgentRunLayout` (or `AgentColumn`); the lab's handler also resets its server-side conversation (for example a call to its own reset route) before the next message is sent. Test: after Start over, the next message reaches the server with no earlier turns.
    - **The Top Menu Reset performs Start over** (owner 2026-12-08, supersedes the 'beside the switch' button above): the header Reset is the ONE Start over control in every lab that has a chat. (owner 2026-12-08). A lab-wide Reset in the shared top menu stays the server reset every lab already has; when its page wires an agent chat with `onStartOver`, the same click also performs Start over in the chat (the held-call deny first when one is live, the generation bump, the conversation and evidence cleared, the greeting and focus back). The shared top-menu dispatch is `lab:top-menu-reset` and the shared AgentColumn listens once when it has `onStartOver`. A lab that has not wired Start over is unaffected: the header Reset is its only reset.
    - **A held call is denied first** (owner, 2026-12-06). If an approval is waiting when Start over is pressed, Start over first answers it with the lab's Deny (the Beat's `onDeny`: in Real, the product's own deny for that hold, PingID, CIBA where the lab has a decline call, HITL or a Privilege hold; a hold with no such call is the next item), then clears. Start over never calls `onApprove`. Order: Start over waits for the deny's answer, and only then bumps `generation` and clears. If the deny fails, nothing is cleared: the approval card stays pending with Try again (§4.5), and a status line that stays says "The held call could not be denied at <product>: deny it there". Pressing Start over again then clears without a second deny, and the status line stays until the next run.
    - **A hold the lab cannot deny** (owner, 2026-12-06; airguard-LAB conflict report Q9, its MA6 CIBA scene). Real only: in Mock the simulated hold has a deny, and the rule above applies. Some holds are answered only outside the page: a CIBA request reaches the approver by email or push, and the client has no call that declines it. For such a hold, Start over does not pretend to deny. It stops waiting (the lab stops polling and drops the pending run), then clears, and a status line that stays until the next run says "Declining is done in <where it was sent>: the request at <product> expires if no one answers it". It is never reported as denied, and never as a failed deny. The lab marks the hold as one it cannot deny and names where it was sent (the prop is defined when the kit builds this); the shared Start over shows the line. **Status: written into this standard only.** The shared `Beat` and Start over do not have it yet (today a hold with no `onDeny` counts as a failed deny, but only when Start over sees a hold: the lab sets `now.state` or the column's `status` to `"held"`, or shows an open Beat with `onDeny`; a CIBA card with neither is not seen as a hold, and Start over clears at once). Until they do, no lab is held to it, and a lab with such a hold keeps the failed-deny behaviour. Tests, once built: Start over on such a hold calls no deny and no approve, stops the lab's wait, clears, and shows the line; the line never says "denied".
    - Tests: the switch starts off beside an evidence column and on without one; steps on lists every step and off lists none but keeps the result and the hidden-steps line; off still shows a held run's approval card; the choice survives a reload; Start over is `aria-disabled` before the first run, announces "Started over" and leaves the cursor in the type box; Start over during a run and during a hold leaves nothing running afterwards and keeps the settings; during a hold it calls the deny once and never approve, and clears only after the deny answers; a failed deny clears nothing, keeps Try again and shows its line, and a second Start over clears; it works from a floating or windowed agent.

26. **The evidence column shows the run five ways, plus a run record** (owner, 2026-12-06: "They all need Sequence, Movie reel, Topology, Tokens, and Flow options to show the evidence").
    - **Status (2026-12-06): built in the shared kit** (#989: `shared/agent-run`, `shared/evidence`, `shared/diagram-kit`, `shared/hop-detail` with `fillSpec`), including the five Movie reel decisions (#990) and the #985 answers. A lab meets criterion 26 when it re-vendors those folders at or after #989's merge and adds `elkjs` 0.12.2 with its EPL-2.0 notice; a lab on an older copy is not held to it until its sweep PR. A lab whose lanes need their own names in step text passes `names` to `enrichHop` (an unnamed actor reads as its `lanes.js` label). **Reference for every lab:** the from-scratch mock v2 on https://local.ping-devops.com:5461 (poppy-demo-LAB branch `mock/evidence-agent-v2`), built only from the merged kit, once the owner approves it. **Approved look (first mock):** the Evidence mock, draft curtismu7/poppy-demo-LAB#81 (branch `mock/evidence-five-views`, served by `web/vite.mock.config.js`), reviewed by the owner piece by piece on 2026-12-06. It edits Poppy's vendored copies, so it is a reference and never merges. Its `?layout=snake` switch is a mock comparison aid and is not ported. Items marked **(port)** below are required but were not in the mock: the port builds them and its review checks them as new behaviour.
    - **Five views in every agent lab.** `EvidenceColumn`'s `views` default is all five, in this order: Sequence, Movie reel, Topology, Tokens, Flow **(port: the mock passed `views` explicitly; `ALL` changes)**. Tokens no longer needs the lab's `JsonView` to appear, since the view has its own decoder **(port: drop the `JsonView` gate)**. The default view stays Sequence (owner decision 1). Criterion 13 is unchanged: the one-row strip (`aside.reel-vertical`) rides under Topology and Tokens only.
    - **Sequence: colour on the arrows and box outlines, nothing else** (owner: "just to the arrows and box outline color"). Each arrow, its arrowhead and its label box's outline take the sender's lane colour (`--lane` from `lanes.js`, the colours Topology, Flow and the reel already use); each actor box is outlined in its own lane colour. No fill changes. A refused step's arrow and outline are `--status-deny`; a held or needs-approval step's are `--status-warn` (owner decision 4: red is primary and deny only). The selected step keeps its lane colour (or deny / warn) and reads as selected by a heavier line (4 px) and the neutral hit fill, never the accent red (owner, 2026-12-06, kit round 3). **Lanes are decoration, so the verdict never rests on colour:** a refused row keeps its dashed line and bold label in `--danger-text`, a held or needs-approval row gets a dashed line, and both keep the verdict word in the step detail and the reel. **(port)** A lane-coloured stroke keeps 3:1 against the Sequence background in both themes: where a lane token misses it (in light, gateway, credentials, idp and authorize/mcp-as, about 1.7 to 2.1:1 on white), the stroke is mixed toward `--text` until it passes, and the contrast test gains those pairs. Owner, 2026-12-06: the lane colours stay as approved (agent yellow-orange since the same day, IdP and Authorize amber) because the verdict never rests on colour.
    - **The Sequence standard, approved 2026-12-06** (handoff `~/Development/HANDOFF-2026-12-06-sequence-standard-approved.md`; mock commits `ccefe9a` colour and `e009858` label sizing on poppy-demo-LAB#81). Every lab's Sequence matches it, and the sweep brings each lab to it when the lab is touched. Sizes in `SequenceView.jsx`: lane spacing `COL` 220 at 100% (Fit spreads down to `MIN_COL` 96 and never scales the drawing below its natural size: a run too wide for the box scrolls sideways; mock v2 acceptance, 2026-12-06); actor box `BOX_W` 140 × 34 at the top and 28 at the bottom (46 and 40 when a name wraps), never narrower than its longest word at the chosen text size, a name too long for one line on two, `rx` 7, 3 px outline in its lane stroke, no fill tint (owner, 2026-12-06: 2 px read as grey); `ROW` 62, first row at `TOP` 86 (clear of a two-line actor box); lane and step labels 700 and 600 at `max(var(--fs-sm), 1rem × --ev-font)`; the step label box 20 px tall, its bottom 11 px above its arrow, and the request line starting 8 px below it, so an arrowhead never touches either (owner 2026-12-07); the request line `var(--fs-sm)` mono, one line under the arrow: method, path and status, the query shown as `?…` (criterion 19's compact places, owner 2026-12-06), with the full call in its `<title>` and the step detail; A−/A/A+ set `--ev-font` 0.8125/1/1.18; the default zoom is Fit and −, +, 100%, Fit and Reset stay. Arrows are 2.5 px, the selected one 4 px; arrowheads are sized in pixels (`markerUnits="userSpaceOnUse"`, 10 px, 12 px when selected), never by line width. **Label boxes fit their text:** each `.sq-al` is measured with `getComputedTextLength()` in SVG units (zoom-proof), cached by font and label and re-measured once after `document.fonts.ready`; box width = text + 20 (notes + 32, at least 150), with a 9 px × text-scale per character estimate before the first measurement. The regression test stubs `getComputedTextLength` and fails with the old 7 px sizing. Still required: Sequence is the default view, no strip under it, every actor and row clickable with arrow-key movement, plain-English titles with a request line, the gateway rule (criterion 23), Slow and Follow flow as before.
    - **Movie reel is a player.** One stage shows the current step: "n of N", its verdict, its title, the route (from, a moving dot, to), the narrative, the request (method, path and status, compact as allowed by criterion 19's exception below), the spec references as links, and a Teach block from `hop.spec` ("What the spec says", "Why it matters", "If you skip it"; only the parts the hop carries, nothing invented). Above it: Prev, Play (Pause, Replay), Next and Speed (Fast 1.2 s, Steady 2.5 s, Slow 4.5 s per step; remembered), and a progress bar. Below it: a filmstrip of every step; a click picks that step everywhere. The strip under Topology and Tokens is the same thumbnails (number, verdict, title, route). **The player covers only the revealed hops** (`shown`, criterion 14): Play and Next stop at a visible held hop and never answer it **(port: test with a held run)**. The strip under Topology and Tokens scrolls sideways inside its own row, never the page (no `scrollIntoView`), and is a focusable `role="region"` with an `aria-label` (§2.4; §3.7 lists it). **The reel's filmstrip wraps onto rows, so every step is always visible, with no sideways scrolling** (owner, 2026-12-06: desktop cut off card 7 and a phone clipped the second title).
    - **A step is coloured by its sender's lane, in every view** (owner, 2026-12-06, mock v2 acceptance), matching the approved Sequence: Sequence's arrows, the reel's filmstrip cards and stage outline, the strip under Topology and Tokens, and **every** Topology and Flow arrow with its arrowhead and its label outline (owner, 2026-12-06: "Fix both now"; kit round 3). The lit (newest or selected) arrow is thicker and animated where motion is allowed, never the accent red. A refused step keeps `--status-deny` (dashed) and a held or needs-approval step `--status-warn` (dashed). Every box is outlined in its OWN lane colour at Sequence's actor-box weight (3 px): Topology's boxes keep their `--surface` fill; Flow's keep the `--box-dark` fill §4.4 asks for, with the lane outline inside the status ring, so Flow's status stays readable by ring, dash and the rail's verdict words rather than by arrow colour. Label text stays `--text`. Lines use the lane strokes in `lanes.js` (`laneStroke`, `stepStroke`), which hold 3:1 on `--surface` and `--flow-canvas` in both themes (`test/palette-contrast.test.mjs`). **In the light theme the agent's outlines are darker and thicker** (owner, 2026-12-06): `--sq-stroke-agent` is `var(--lane-agent-line, #a35800)` (5.3:1 on white) on Sequence, the reel, Topology and Flow, and every agent outline is one step thicker than the other lanes in the same view (boxes 4 px against 3, the actor chip and filmstrip card edge 2.5 px); the dark theme keeps the lane colour and widths. The reel's route keeps two boxes, each in its own lane colour.
    - **The agent lane is yellow-orange** (owner, 2026-12-06). `--lane-agent` is `#d97a00` in light and `#ff9633` in dark; `--lane-a2a` is `#e8a24f` and `#ffb873`. It stays clearly apart from red and `--accent`, which mean primary actions and refusals. **In light mode the agent's outline is darker and one step thicker than the other lanes:** every outline that marks the agent (the Sequence actor box, the Topology and Flow agent node, the reel's filmstrip card ring) uses `--lane-agent-line` (`#a35800`, 5.18:1 on `--bg`, 5.31:1 on white) at 2.5 px where the other lanes use 1.5 px; in every view the agent's outline is one step thicker than the other lanes in that view: Sequence's actor and lifeline boxes and Topology's and Flow's agent box 4 px (others 3), the actor chip and the filmstrip card edge 2.5 px (others 1 and 2) (kit round 3). Dark mode is unchanged: `--lane-agent-line` is `var(--lane-agent)` there. Labs read the token and add no literal. Test: `test/palette-contrast.test.mjs` holds `--lane-agent-line` at 3:1 on `--bg` and `--surface`.
    - **The identity lane is gold in the dark theme** (owner, 2026-12-06, kit round 4). Dark `--lane-idp` is `#ffd23f` (it was `#ffa500`, which read as the agent orange `#ff9633`); light `--lane-idp` stays `#eda100`. Its siblings `--lane-mcp-as`/`--lane-authorize` are `#f2bd4d` light and `#ffe38a` dark (was `#ffc04d`), the lighter shade of the family in both themes. Rules (`test/palette-contrast.test.mjs`): in the dark theme the identity lane keeps OKLab dE >= 0.10 and at least 25 deg of OKLCH hue from both `--lane-agent` and `--lane-agent-line`; in both themes the siblings are lighter than `--lane-idp` and at least OKLab dE 0.055 from it.
    - **Movie reel decisions** (owner, 2026-12-06, after reviewing the reel; handoff `~/Development/HANDOFF-2026-12-06-movie-reel-decisions.md`, close-ups in `HANDOFF-2026-12-06-movie-reel-closeups/`). **No red outside primary actions and refusals:** the HTTP method in the request chip is normal text; the "If you skip it" panel is amber (`--status-warn`), a warning, not a refusal; the current filmstrip card is outlined in its sender's lane colour with a thicker line, never red. **On a phone the route stacks:** from-box, a down arrow, to-box, so the arrow never points at nothing. **Full screen sits at the right end of the Prev / Play / Next / Speed bar**, with no row of its own (criterion 20); Sequence does the same in its toolbar. **Teaching text names the lab's own actors:** the hop catalog's text uses placeholders that `enrichHop` fills with the lab's actor labels (`shared/hop-detail`), so a Browser → Agent step never says "to the BFF"; the fix is made once in the catalog, never as a lab override.
    - **Topology draws the run as it happens** (criterion 14). Boxes are placed by ELK's layered layout, left to right in the order the run reaches them, computed over the whole cast. **When ELK may move boxes:** its layout is applied only if it lands before the first hop is drawn and no box has been dragged; otherwise the snake layout stays for that run and ELK is used from the next cast or on Reset positions **(port: the mock applied ELK whenever it landed)**. A supplied graph's own x/y always win. An arrow appears only when its hop is revealed. While nothing is selected, the newest arrow is lit and animated and its label is bold; a selected step takes that place. A refused hop's arrow is `--status-deny` and a held or needs-approval hop's is `--status-warn` **(port: the mock only dashed a deny)**. A box the run has not reached yet is dimmed by fill with a dashed outline, never by opacity (§4.4). Reply arrows (bottom to bottom) leave and arrive on their boxes' handles, with the dip in the middle (`diagram-kit` `arrowPath`). Every box is re-measured (`useUpdateNodeInternals`) whenever an arrow is added or the layout lands: React Flow can measure a box's connection points before it is laid out and never again, and then draws the labels without their lines (seen 2026-12-06).
    - **Tokens is a token chain.** Every JWT in the run, found raw (`eyJ…` in headers, bodies and form parameters) or as a decoded header and payload the lab recorded, de-duplicated by `jti`, in order of first appearance. Each is a card: its role (from `typ` or where it was found), issuer and audience, a lifetime bar ("no expiry" when there is no `exp`), where it was sent ("step 6, in the Authorization header"), and its nested `act` chain when it has one. "How they tie together" lists each binding, recomputed in the browser and marked as matching or not: `ath` (SHA-256 of the access token), the `cnf.jwk` thumbprint (RFC 7638) against `kid`, `cnf.jkt`, `client_id` against the agent's proof, the request URL against `htu` (`htm` is shown), and a shared `kid`. Signatures are not verified on the page, and the view says so. Each raw token has an **Encoded | Decoded** switch on its own box (Decoded shows Header, Claims and Signature in colour). A sticky **Run's tokens | Try a change** switch tops the view (owner, 2026-12-06; first named Decoder | Encoder, test ids `tokens-mode-decode` / `tokens-mode-encode` unchanged): the Encoder edits a copy of a token's header and claims and signs it with the original signature (marked no longer valid once anything changes), a throwaway P-256 key made in this browser (its `kid` says so), or none (`alg: none`, marked unsafe). A claim glossary explains each claim in plain words. Nothing pasted, edited or signed leaves the page. **The chain shows only what the lab's token rule already lets the page show (criterion 19):** a token the lab masks stays masked and is listed as masked, never decoded from another copy; a Real take keeps `mask_leaks: 0`.
    - **Flow** (§4) refits the viewport (never the boxes' positions) when a new box joins, unless the visitor has zoomed or panned during this run, so a live run never shows one box at 2x. Outside full screen its detail sits below the step rail, never beside it; in full screen criterion 20's Details switch still applies.
    - **Every fit is at most 1:1** in Topology and Flow: the first fit, the ELK fit, a new box joining, Reset positions **and the refit on resize, fold or full screen** (`useContainerFit`) all pass `maxZoom: 1` **(port: the mock's resize refit did not)**.
    - **Run record** (a toggle in the evidence header, off by default, remembered per lab with a key that includes the lab's id, because every lab behind the lab-proxy shares one origin **(port: the mock used one key for all labs)**). One table at the bottom of the evidence column, after the details: Hop, Who ("Agent to Mock IdP"), What (the step title), API call and Outcome, with a Simulated or Real badge (Real only when the hops came from a real call, criterion 15). API call: method and path, the query shortened to `?…`, then the status; "<status> to call N" for an answer ("reply to call N" when it has no status; "step N" in place of "call N" when the step it answers made no API call, such as a chat message); "No API call" when there is none, the same words Sequence, the reel and the call bar use for a step recorded without a request line (criterion 19's exception below). **Outcome, in this order of precedence:** the hop's verdict first (deny → **Refused**, held → **Held**, obligation → **Needs approval**, error → **Failed**, skip → **Not run**); then the status (5xx → **Failed**, 4xx → **Refused**, 2xx/3xx → **Allowed**); then a reply back to the caller → **Allowed**; otherwise **Sent** (the request went out and no answer is recorded on this hop). A refused tool call's reply therefore reads Refused, never Allowed (criterion 15). Each word has its status chip and is never colour alone. A row click picks that step in every view.
    - **The page scrolls, not the panels** (owner, 2026-12-06: "scrolling is tricky with all these scrolling sections"). The wheel over a diagram scrolls the page; zoom is a trackpad pinch, Cmd/Ctrl + wheel or the +/- buttons (React Flow `zoomOnScroll={false}`, `preventScrolling={false}`). **Hold the left button, then press the right, and drag** to move the page like a hand tool, with a scroll cursor; in full screen it moves the full-screen panel. A right click on its own keeps the browser's menu everywhere (Chrome on macOS opens the menu as the right button goes down, which is why the left button goes first). While both are held no diagram pans, no box drags, no text is selected, and the release is not a click. **During a run the page holds still:** the chat scrolls inside its own column and nudges the page to show the reply only when the run ends, so the evidence beside it stays in view as it draws.
    - **Reduced motion** (§4.3) applies to the reel and Topology too: no moving dot, the newest arrow is lit but not animated, and Play does not auto-advance (Prev and Next stay) **(port)**.
    - **The mock is the one reference for every lab** (owner, 2026-12-06: "we want Movie reel in our mock to be the new standard for all evidence updates. Same with Topology, Tokens"). The Movie reel, Topology and Tokens views of the Evidence mock are the standard look and behaviour for every evidence change in every lab, from today. They live once, in the shared kit (`shared/evidence/MovieReel.jsx`, `shared/agent-run/TopologyView.jsx`, `shared/agent-run/TokensView.jsx`), and a lab gets them by vendoring, never by drawing its own. A lab with its own evidence UI (its own evidence column, reel, diagram or token panel) moves to the shared `EvidenceColumn` and these views when it is next changed, keeping its lab-only content (a Compare page, a custom diagram, extra panels) on other tabs. A lab whose own view does something the shared one cannot, writes the gap into its conversion record and asks the owner; it does not keep a second copy. A later change to any of these views is made once in `shared/`, re-pinned and re-vendored.
    - **The evidence column is exactly the five shared views** (owner, 2026-12-07, Q1: the hitl-mfa-lab rule applies to every lab). A lab passes no `viewContent`, no `lead` and no children to `EvidenceColumn`, and no `views` subset: it shows Sequence, Movie reel, Topology, Tokens and Flow, and nothing else. The lab's own evidence panels (its own diagrams, token panels, traces, Real-proof panels, raw events, import/replay, downloads and step-through forms) move unchanged to a lab tab, named "Run file" (run evidence) or "Step through" (forms that drive the flow step by step). That tab reuses the lab's existing components; no lab CSS restyles the shared kit. No Real proof is dropped: in Real the evidence column is still the shared one, and the lab's Real panels sit on that tab.
    - **Teaching stays out of the demo's way.** The reel's Teach block and the token glossary live inside their views. Talk tracks, training and long explanations go on the lab's other tabs, never in the agent column or above the evidence.
    - **Step detail: key facts and decoded tokens in the shared panel** (owner, 2026-12-07, option A). Under the call line, before the columns, `StepDetailPanel` shows **Answered by:** (the hop's own `answeredBy` words, else the actor that answered: an answer hop's sender, or the receiver of a call that has a recorded response or a later answer; nobody for a step that did not run or failed) and **Decided by:** (`decision.by`), each only when the hop carries it. Each JWT is decoded right under the Request or Response pane that shows its raw value (once per pane), from the same redacted value; there is no combined decoded block at the bottom. Labs add nothing of their own: the round-4 `stepExtra` slot is removed.
    - **Takes and ids.** Keep `aside.reel-vertical`, the `evtab-*`, `frame-<n>`, `movie-reel`, `row-<n>` and `topology-canvas` ids, or update every take and e2e that drives a changed one in the same PR (Protected: "Takes keep working").
    - Tests: the default `views` is all five in order and Tokens shows without a `JsonView`; Sequence rows carry the sender's `--lane`, a deny row is `--status-deny` with its dashed line, and each lane stroke passes 3:1 in both themes; the reel's Play walks the revealed steps at the chosen speed, stops at a held hop and at the end, Prev and Next stop at the ends, Teach shows only the parts a hop carries, the strip never moves the page, and reduced motion stops the dot and auto-advance; Topology has no arrow for an unrevealed hop, exactly one lit arrow while nothing is selected, deny and held arrows in their status colours, idle boxes with full-contrast text, no box moved by a late ELK layout after a drag or the first hop, and all its arrows drawn after a fresh-page run (a browser check); Tokens finds a raw token in a form body and a decoded one, de-duplicates by `jti`, recomputes `ath` and a thumbprint against a fixture, keeps a masked token masked, and never fetches while encoding; Flow shows every box during a live run and a resize refit stays at 1:1; Run record maps each verdict and status to its word by the precedence above (a 503 is Failed, a 403 Refused, a refused reply hop Refused), is off by default and remembers its toggle per lab; a right click alone opens the menu (the event is not prevented), the two-button drag scrolls and swallows the click, and the page's scroll position does not change while a run draws.

27. **One page-scroll gesture on every page** (owner, 2026-12-06: "Both, one shared"; spec `docs/specs/2026-12-06-page-scroll-one-gesture.md`).
    - **Status (2026-12-06): built in the shared header kit** (`shared/top-menu/pageScroll.js`, installed by `TopMenu`). A lab meets criterion 27 when it vendors that `top-menu` (TopMenu.jsx, pageScroll.js, top-menu.css) and drops any gesture of its own (diagram-studio-LAB's `useTwoButtonScroll`, `canvas--grabbing`).
    - **The gesture.** Hold the left button, then press the right. While both are held, **dragging** moves the page like a hand tool, and **turning the wheel** moves the page by the wheel's own distance. In full screen it moves the full-screen panel instead. Nothing under the pointer sees the wheel: a diagram does not zoom or pan, and an inner panel does not scroll. Releasing either button, or the window losing focus, ends it.
    - **The menu stays.** A right press on its own, or Ctrl+click on macOS, opens the browser's menu everywhere. The left button goes first because Chrome on macOS opens the menu as the right button goes down, so a right-first chord cannot be made safe. This replaces §8h's "whichever button came first".
    - **One standard cursor.** While the chord is held, every element shows the page-scroll cursor `shared/top-menu/page-scroll-cursor.svg` (a dark disc with four arrows (up, down, left, right) and a centre dot, 32 px, hotspot 16 16, fallback `all-scroll`), set on `html.rds-armed` and `html.rds-dragging`. It is defined once in `top-menu.css`; `agent-run.css` carries a byte-equal copy until kit round 2 lands. No lab draws its own cursor for it (`grab`, `grabbing` or a new icon).
    - **Every page, no special case.** Where the page cannot scroll, the gesture does nothing. `AgentRunLayout` installs it too, and a second install shares the first one's listeners.
    - Tests: `shared/top-menu/pageScroll.test.jsx` (wheel untouched without the chord; wheel moves the page by line or page units; wheel and drag add up; one release or a blur ends it; a lone right press keeps the menu; two installs handle each event once; TopMenu installs and removes it); `test/top-menu-final-ui.test.mjs` (the cursor in both sheets decodes to the SVG). Browser: on a page with a diagram canvas, the wheel zooms or scrolls as the lab sets it; left then right plus the wheel moves the page while the diagram's transform holds; release gives the wheel back; the cursor shows; light and dark.
28. **One top menu** (owner, 2026-12-06: "one standard that every lab follows, down to each control's type"; approved the same day: "Top Menu standard looks great add it"). The catalogue is `docs/specs/2026-12-06-top-menu-standard.md` §3; the mock is `docs/final-ui-standard/after-top-menu-2026-12-06.html`.
    - **Status (2026-12-06):** agreed. The shared `ShellBar` is being built in `shared/top-menu`. A lab is held to this criterion from its sweep PR, once it re-vendors a `top-menu` that has `ShellBar.jsx`.
    - **One shared bar.** The lab draws its header with `ShellBar` (brand, nav, tools). It passes controls only through the catalogue's props. It never puts its own control in the bar.
    - **Places.** Brand and nav tabs on the left. Tools on the right, in this order: Mode, Demo | Story, Present, Talk track, Reset, one allowlisted extra, Help, View, Sign in, Back to, Shelf. A lab leaves out what it does not have; the rest keep their order.
    - **Types.** Mode and Demo | Story are segmented controls. Present and Talk track are toggle buttons. Reset is a button that asks first. Help is a menu (Help, What's new in vX.Y.Z, Postman). View is a menu with Theme (System, Light, Dark), Text size (Small, Medium, Large) and Business (the vertical). Sign in is a neutral button. Back to and Shelf are links.
    - **One theme control:** the View menu. No sun, moon or other theme toggle anywhere.
    - **Not in the bar:** a MOCK/REAL chip at the brand, VerifyMark (shelf and About only), a Talk track tab beside the toggle, a red control of any kind, a native select, a speed or scenario picker.
    - **No lab CSS on the bar.** A lab has no rule on `.shell-bar`, `.shell-brand`, `.shell-bar__nav`, `.top-menu`, `.tbtn`, `.tbtn__label`, `.shell__menu`, `.pop`, `.sheet` or the bar's `.seg` (the check's `CSS_28`, spec §9).
    - **Size.** One row, never wrapping: a 56px row plus the 3px rule (a 59px bar) from 600px up, at most 64px at 375 including the rule. When the row is too narrow, the overflow guard collapses it in fixed steps. Below 600px, every tool is in the phone sheet, with Mode after nav and before Demo | Story (superseded 2026-12-07: `2026-12-07-phone-sheet-mode.md`).
    - **How it is checked.** Statically by criterion 28 in `scripts/check-agent-standard.mjs` (the kit version, banned components, the extra allowlist, lab bar CSS, a second theme control). In the browser at 1600, 1100, 900, 600 and 375 in both themes: order, types, height, one row, no red control.

29. **Console first, Show details opens Agent + Evidence** (owner, 2026-12-08). Every lab with an agent opens on the Console; Show details opens the Agent + Evidence page (criteria 24 to 26) on the same run. Both come from the shared kit, never by hand. Rules: `docs/specs/2026-12-08-console-then-details.md`.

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
- **Storage blocked** (private window): the chosen view, the speed, the agent column's width and floating place, and the steps choice (24–25) fall back to defaults, with no errors.
- **Pop-ups blocked** (24–25): the agent stays where it is and a message says to allow pop-ups for the page. After a drag past the browser's edge it also points to the pop-out button, which browsers allow more readily than a drag. The message is a status line that stays until the next action, not a passing toast. Nothing breaks.
- **The agent's window is closed or reloaded during a run or a hold** (24–25): the column comes back docked, with the conversation, the run and the approval card.
- **The page is closed or reloaded while the agent has its own window** (24–25): the window closes with it.
- **Start over in Real** (24–25): a call already sent is not undone. A held call is denied first (criterion 25). If the deny fails, nothing is cleared and the page says so; a second Start over clears and the line stays. A hold the lab cannot deny (CIBA by email or push) is not denied: Start over stops waiting, clears and says where declining is done (criterion 25).
- **Story started while the agent floats, is in its own window, or has steps off** (24–25): the agent docks, its window closes, steps turn on while it runs (the remembered choices come back after), float and pop-out are unavailable until it ends, and every bubble is reached.
- **The same lab open in two tabs** (24–25): each tab has its own agent window; the last write wins for the width and the floating place.
- **Text size 200%** (TopMenu text-size control): nothing overlaps, and the shell bar wraps to the menu sheet.
- **A run with no tokens** (26): Tokens says so in a sentence and still offers "Decode your own token" and the Encoder; no empty cards **(port: the mock showed only the sentence)**.
- **A token that does not decode** (26): its card says it could not be read and shows the raw text; the rest of the chain still draws **(port: the mock skipped it silently)**.
- **WebCrypto unavailable** (26; the page is not a secure context): the Encoder's throwaway-key choice is off with the reason, and keep and none still work **(port: the mock offered it and failed at signing time)**.
- **A refused or held run** (26): Sequence and Topology show the refusal in `--status-deny` and the hold in `--status-warn`, the reel's verdict and the Run record's word match the banner, and nothing reads Allowed. Checked first on aeroguard-agent-governance-LAB, which has deny and hold cases (the Poppy mock has only the allowed path).
- **ELK fails or is slow** (26): the snake layout stays for that run and the run still draws on it; a layout that lands after the first hop or after a drag is kept for the next cast or Reset positions, never applied mid-run (test).
- **Real mode with `hop.basis: "inferred"`:** the governance line says "Inferred by this lab", never "Ping checked".
- **A hold hop that is not marked `held`** (the lab marks it `obligation` or `ok`): the reveal does not pause and `live.held` is never true. Check: every case the lab offers a way to approve has a hop with `verdict: "held"`, and a test fails if the controls never appear.
- **A retry that is held again** (a second hold after Approve): the controls come back and the run keeps its key. The run is never stuck with no buttons.
- **A 4xx or 5xx from the lab's own API:** the banner shows the refusal or error word, never ALLOWED. Mock hops in a Real-mode run keep the MOCK tag.
- **Story started from the default tab when its targets live on another tab:** the lab opens that tab first. Check: `shared/story/tools/walk.py` and `play.py`, started from the default tab, reach every bubble. The engine skips a bubble whose target is missing, so a silent skip is the failure to look for.
- **An `@xyflow/react` upgrade changes the DOM:** a test pins the selectors the player uses (`.react-flow__edge[data-id]`, `path.react-flow__edge-path`). The upgrade PR must update the selectors and that test together.

### Out of scope
- Re-recording released videos (labs with videos update `take.py` only). The rules for slide cards, the chapter rail and the receipt are in §3.8.
- AI-DEMO2.
- Real-mode behaviour changes.
- Tailwind, shadcn or Radix: rejected fleet-wide (section 8).
- A persistent MOCK/REAL chip beyond the header's Mode control (rule 2 decision).
- Changing the Sequence view beyond criterion 26 (lane colour on its arrows and box outlines). (Movie reel and Tokens came into scope on 2026-12-06, criterion 26.)

### Protected (must not break)
- Mock/Real switching and the 409 "Real is owner-gated" path.
- Story mode, Play for me and the parity tests.
- **Takes keep working** (owner 2026-11-30). A lab with a video recorder (`video/take.py` or similar) or an e2e script keeps working through every shared change.
  - A take opens the exact route or hash of the tab it films (`/#gate`), and never relies on the default tab. The default tab changed on 2026-11-29 and broke hitl-mfa-lab-LAB's take (its fix is #91).
  - A take pre-dismisses the mode modal for its session (`shared/mode-modal/ROLLOUT.md`).
  - Any shared change that renames or removes a `data-testid`, a tab or a default view that a take or an e2e drives updates that lab's take and e2e **in the same PR**, with a `REHEARSE=1` run attached (`ok: true`, `mask_leaks: 0`).
  - Wave 4 (#782) removed `mode-select`, `theme-select`, `font-select` and `font-stepper` from the top menu, with no compatibility ids (owner 2026-11-30). Takes move to the new controls: `mode-seg` with `mode-mock` and `mode-real`, and the theme and text size buttons inside the View menu (`view-menu`; they exist only while the View popover is open, or in the phone sheet). Set a theme directly with `data-theme` when the take does not film the control.
  - Labs known to drive the old ids: airguard-LAB (`mode-select`, unguarded), cedar-in-privilege-LAB `real-take.py`, poppy-demo-LAB, privilege-a2a-anthropic-demo-LAB and pf-privilege-obo-LAB. Their takes fail at the first `select_option` once they vendor the new top menu.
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

The chat transcript is the only inner scroll region. The Sequence lane chart, and the one-row strip under Topology and Tokens (criterion 26) may scroll horizontally inside their own box; each is a focusable `role="region"` with an `aria-label` (§2.4). The Movie reel's filmstrip wraps instead (criterion 26). Extend checker rule J1 to every pane.

### 3.8 Story overlay and video (W4)

Read first: [`docs/specs/2026-11-29-video-program.md`](2026-11-29-video-program.md) (the video program spec) and [`shared/story/VIDEO.md`](../../shared/story/VIDEO.md) ("Standards added 2026-11-29"). Both landed on `main` with #784, together with the overlay code below. The spec header still names the branch `feat/video-rail-receipt`, which carried them until that merge. The receipt, spotlight, compare, claim chips and proof counter in that spec are prototypes the owner has not yet reviewed. This section standardises only the four things below.

1. **Slide cards are dark in both themes** (owner 2026-11-29; recorded in `VIDEO.md`).
   - The card is the `--box-dark` family with `--on-box` text, in light and in dark. See `.story-slide .card` in `shared/story/overlay.js`.
   - Never `--surface` for the card, and never `--on-box` text on `--surface`. That pair measures 1.03:1 and the title and verdict vanish in light theme. Wave 4 (#782) shipped exactly that, and #784 restored the dark card.
   - "Light by default" is the rule for the app page. It never applies to the slide card. Every take defaults to `THEME=light`, so this is the case that matters.
2. **Chapter rail (video by default; live Story opt-in).** On by default in a video take.
   - `take.py` calls the shared overlay's `rail()` at each scene. `RAIL=0` turns it off.
   - It sits at the bottom, under the bubbles, and is hidden under every slide card, so the opening and closing slides stay clean (rule 29). It never takes clicks.
   - Live Story draws it only when the script supplies scenes (item 5). The video take controls its own rail; the shared live wiring does not change the take's default.
   - A take with the rail also writes `chapters.txt` and the scene start times (`scenes` in `result.json`).
   - A lab gets the rail when its `take.py` adopts the shared `story_bridge` (`shared/story/VIDEO-ROLLOUT.md`). Today the reference lab is airguard-LAB (formerly meridian-air-LAB).
3. **Receipt slide style.** An observability slide may declare `## Style` / `receipt` in `captions.md`. It then draws as a timestamped receipt, one row per log line with its origin tag (logged, simulated, reply, not logged) and a total. Same data and same rule 27 as before. Only the presentation changes. The bridge passes `style` through `story_bridge.slide_payload`.
4. **The overlay reads only `standalone-ui.css` tokens.**
   - No hex colour, no `rgba()` literal and no `var()` hex fallback in `shared/story/overlay.js`. Use the tokens (`--box-dark`, `--on-box`, `--on-box-line`, `--shadow-ink`, `--status-*`).
   - A lab vendors `shared/story` only after it loads the one-palette sheet (rule 30). The labs that vendor it do today.
   - Known gap: a take that captions a raw document with no sheet (spiffe-issuer-LAB captions `/.well-known/jwks.json`) draws a caption with no background. Caption a page of the lab, or inject the sheet first.
   - A change to `overlay.js` regenerates `story.sha256` in the same commit (`node shared/story/checkPin.mjs --write`).
   - The Story contract docs (`shared/story/README.md`, `ROLLOUT.md`, `ADDING-TO-A-LAB.md`) change in the same PR as any change to the "Your turn" style (an amber wait chip, no blink).

5. **The other overlay effects** (built on `main` in #784; the table is from `docs/HANDOFF-2026-11-30-video-effects-into-ui-standard.md`, which has the detail). Each is opt-in per call, so a lab that uses none renders as before, and each reads tokens only.

   | Effect | API (`shared/story/overlay.js` unless noted) | Where it runs today |
   |---|---|---|
   | Spotlight (dims and boxes the target live; video also magnifies it up to 1.7x) | `cap({..., spot})`; script `spot` opts in live | Video magnification by default; opt-in live dim + box |
   | Proof counter (a strip below the header: hops run, allowed, refused, not run) | `proof({cells, tag, elapsed, top})`; `proofCounts`, `proofCells` in `proof.js`; host `runHops()` opts in live | Video by default; opt-in live Story, no live clock |
   | Chapter rail | `rail({scenes, index, step, steps, elapsed})`; script `scene` opts in live | Video by default; opt-in live Story, no live clock |
   | Allow \| Refuse (two halves, same fields, a "what differs" pill) | `slide({style:'compare', left, right, diff})` | Video only |
   | Claim chips (proven in this run, from the spec, simulated) | `cap({..., basis:{kind, source}})`; `basisCheck` | Video only |
   | Run receipt | `slide({style:'receipt'})` | Video only |
   | Three lengths | the lab recorder (`LENGTH=short\|medium\|full`) | airguard-LAB only |

   - **Z-order:** slide cards (z+6) over the bubble and chapter rail (z+5; the rail is drawn first so the bubble stays on top) over the highlight and dim (z+4) over the page. The Story bar is z+7. The proof strip is above the page and below the bubble.
   - **Viewport edges:** the chapter rail (bottom) and the proof strip (top) count as the edge of the viewport. A highlight or bubble never sits under them, and a target is scrolled clear of them.
   - **Receipt tag colours are semantic and never red:** logged is ok, simulated is warn, reply is info, not logged is muted. Their text and background pairs, and the dark-card pairs (title, lead, column headings and verdict on the card), join the pairs in `test/palette-contrast.test.mjs` when that gate is extended. The test does not cover them today.
   - **Motion:** only the rail's fill and the spotlight's instant zoom move. Nothing blinks.
   - **Honesty:** a receipt row is only a line the lab recorded. `logged` is never used for a simulated row. A `proven` chip needs a hop that exists in the run, and is refused in a Mock run. A counter never shows a number it cannot compute: a cell with no data is left out, never drawn as 0. There is no "keys held by the agent" cell, because it has no honest data source.
   - **Live Story (shared implementation merged in PR #836, 2026-12-01): the spotlight, proof counter and chapter rail are opt-in in Story mode.** `engine.js` passes a script's `spot` to `cap`, derives proof from the host and groups script scenes; an app without those inputs renders as before. **S1–S4 only.** No lab has adopted this wiring; S5/S6 are still lab-conversion work, not part of the shared/mock change. The shared contract is:
     - **Spotlight:** the page stays scrollable and usable while the spotlight is up. `createOverlay({ follow: true })` recomputes the target/highlight on scrolling and resize and does not lock document overflow. **Live deliberately does not magnify:** a body transform changes the containing block of fixed headers and docks, so the stable live fallback is dim + red box only. Next, Back, Exit, finish and destroy leave the original inline transform, origin and overflow exactly as they were. **Protected video path:** `follow: false` retains its existing magnification and overflow lock. Test manual wheel and keyboard scrolling as well as style restoration.
     - **Proof counter:** the strip sits **under the shell header**, never over it, using the host's measured `headerBottom()`; `proof()` accepts the resulting `top` option, but `host.top()` is not a supported hook; resize and header-size changes re-measure it. It appears only when `runHops()` supplies a non-empty run with countable cells, refreshes after a run and on `onRun`, and clears on empty/reset, Exit, finish and destroy. Unsupported or malformed host data warns and produces no strip, never an invented zero. Live has no elapsed clock or Logged cell in Mock.
     - **Chapter rail:** the host script supplies `scene: { key, label }` on bubble steps. Membership comes from eligible, target-backed bubbles that declare `scene`: **consecutive members with the same key join a chapter, and a later chapter group with that key is separate**. Slides, ungrouped bubbles, missing targets and `when()`-hidden steps do not advance its counters. The Story bar sits above the rail; the rail reserves its measured height for fixed bottom content and hides under slides. Live has no elapsed clock and reduced motion removes the fill animation.
     - **Every live effect** requires the detailed unhappy-path checks in `docs/specs/2026-11-30-live-story-effects.md`, including missing targets, host exceptions, repeated stories and mid-effect teardown. Browser verification uses both themes, 1600 and 375px, a long lab name and the no-run state; screenshots are read.
   - **Still video-only (not decided):** the receipt, Allow | Refuse, claim chips and three lengths. Receipt and Allow | Refuse need a finished run on the page, so a live version must define the "no run yet" state first. Claim chips need the host to expose the run's hops so `basisCheck` can run.
   - **Visual reference:** `docs/final-ui-standard/after-story.html` (light and dark; mirrors `shared/story/overlay.js`).
   - **Implementation guide for the live wiring:** `docs/specs/2026-11-30-live-story-effects.md` (design, acceptance criteria, work packages, kickoff prompt).
   - **Open (owner):** the overlay's slide CSS is sized in `px` and scaled by the viewport, and its receipt tags, compare stamp and response label are uppercase with tracking. The type and caps rules (§3.6, §3.7) and checker rule T5 do not scan `overlay.js`, because its CSS lives in a JS template. Either exempt slide cards as a video surface or convert them to the scale. The mock page follows the page rules (rem, no caps).
   - **Class names:** the overlay's `.story-slide .verdict` is scoped, but a lab's own global `.verdict` rule leaks into it (hitl draws a box around the verdict line). Prefix the overlay's class (`story-verdict`) when the live wiring is built.
   - **Checker gates to add when built:** no hex or `rgba()` in `shared/story/overlay.js` and `story.css`; every vendored `shared/story` file hashes to `main`; a lab's `captions.md` that uses `## Style` passes `parseCaptions`.; `unreadable()` over a lab's parsed `captions.md` returns nothing (airguard-LAB runs it in `web/src/storyWiring.test.jsx`).

6. **Readable holds** (owner 2026-11-30; spec [`docs/specs/2026-11-30-readable-holds.md`](2026-11-30-readable-holds.md); code `shared/story/hold.js`). Text stays up long enough to read and no longer, in live Story's Play for me and in a take alike (a lab's recorder reads the same `hold.js` through `story_bridge`).
   - **Holds:** a slide holds `min(15, max(6, words x 0.25 + 3))` s, a bubble `max(5, words x 0.30 + 2.2)` s. The ceiling was 10 s until 2026-11-30.
   - **Reading floor:** Faster (x0.67) never takes a hold below `words x 60 / 220` s (`READ_WPM_MAX`), and the floor is capped at the Normal hold, so it never lengthens Normal or Slower. A step with its own fixed seconds (a prompt step) has no floor.
   - **Too many words is a wording problem, not a timing one.** A slide over about 55 words cannot be read at 15 s. Trim it (aim for 40 words or fewer, 13 s) and never stretch the hold. `unreadable(doc)` lists every slide or bubble whose floor is longer than its own Normal hold.
   - **Words counted:** a slide's lead, column lines and verdict (not the title); a bubble's text and fact lines. A slide named `opening` or `closing` is checked under its own key.
   - **Trimming changes the wording hash.** The owner approves wording as one specific `captions.md` sha256, so a trim needs the owner's approval again (airguard-LAB's practice, not a rule in `VIDEO.md`). Gate 1 of `shared/story/VIDEO.md` then makes the lab serve exactly that file before a take, with `sourceSha256` matching.
   - **A lab keeps the old 10 s hold until it re-vendors `hold.js`.** Re-vendoring lengthens its long slides at Normal and changes the golden numbers pinned in its `video/test_story_bridge.py`. A take's target length is re-measured after the change (airguard-LAB's Real short target went from 80 s to 125 s).

**Glossary: three different things are called "rail".** Always write the full name.
- **Chapter rail (video or opt-in live Story)**: the scene bar drawn by the Story overlay (`.story-rail`).
- **Shared rail**: `shared/rail`, the setup sidebar.
- **Flow step rail**: the numbered step strip under the Flow view (§4.4).

### 3.9 Group headings in pickers and menus (owner 2026-11-30)
- A group heading in any picker or menu (an `<optgroup label>`, a menu section title) uses `--link` (blue) at weight 700. Never `--muted`: a muted heading on a dark control reads as disabled.
- The shared prompt picker (`select.wtt__select` in `shared/agent-run/AgentColumn.jsx`) opts into `appearance: base-select` inside `@supports (appearance: base-select)`, so the browser lets the heading be styled. Verified in Chrome 158 on macOS. Other browsers keep the native menu, which ignores the heading style, and nothing breaks.
- This is the rule. The CSS change to the picker is not part of the docs PR that records it.

### 3.10 Class names for new shared rules (owner 2026-11-30)
- New shared component rules are keyed on a data attribute, never on a bare class: `.chip[data-tone]`, `.notice[data-tone]`, `.verdict[data-verdict]`, and the same for any later component.
- Why: 45 to 76 labs already define `.verdict`, `.chip` and `.step-num` in their own CSS, and a bare-class rule in the shared sheet would restyle all of them.
- A bare `.chip` (no `data-tone`) keeps today's code-tag look (§3.2).
- The same collision hits the Story overlay: hitl-mfa-lab-LAB draws its verdict line in its own boxed `.verdict`, which collides with the overlay's class of that name. Prefix the overlay's classes (`story-verdict`) when the owner agrees.

---

## 4. The Flow view (W6), canonical in `shared/agent-run`

### 4.1 Files
| File | Change |
|---|---|
| `shared/agent-run/FlowView.jsx` | The view. Built on the diagram kit (ReactFlow) like `TopologyView.jsx`, plus the animation layer. |
| `shared/diagram-kit/animation/arrowPlayer.js` | Move from `hitl-mfa-lab-LAB` PR #88 (`web/src/components/arrowPlayer.js`). Generalise the edge selector (section 4.3). |
| `shared/diagram-kit/animation/ArrowAnimation.jsx` | Move from PR #88. Keep `animateFrom`, `travelSeconds` and `usePrefersReducedMotion`. |
| `shared/diagram-kit/animation/*.test.js(x)` | Move the PR #88 tests, plus the new cases in section 1, item 6. |
| `shared/agent-run/EvidenceColumn.jsx` | `ALL` gains `"flow"`, `LABELS.flow = "Flow"`, and `STARTER.flow` = "The flow draws here, hop by hop, when the agent runs." `views` defaults to `["sequence","reel","topology","tokens","flow"]` (criterion 26, 2026-12-06; Flow was opt-in before). Props also include `runKey`, `flowControls` (hook controls, `{}` for defaults, or `false` to hide playback), `holds`, `stale` and `active`. The verdict status line moves here (3.4). |
| `shared/agent-run/TopologyView.jsx` | Criterion 26: ELK layout (lazy `elkjs` import, §4.7) with the when-ELK-may-move rule, arrows only for revealed hops, the lit newest arrow, verdict colours, idle boxes by fill, re-measure on change, `maxZoom: 1` on every fit. |
| `shared/agent-run/TokensView.jsx`, `tokenChain.js` (NEW) | Criterion 26: the token chain, bindings, Encoded \| Decoded per token, Decoder \| Encoder, glossary, masked tokens kept masked. |
| `shared/agent-run/rightDragScroll.js` (NEW), `AgentRunLayout.jsx`, `AgentColumn.jsx` | Criterion 26: the two-button page drag (installed once by the layout) and the chat holding the page still during a run (`keepInWindow`). |
| `shared/top-menu/pageScroll.js` (NEW), `TopMenu.jsx`, `top-menu.css`, `page-scroll-cursor.svg` (NEW) | Criterion 27: the one page-scroll gesture (drag or wheel while left then right are held) on every page with the header, and its standard cursor; `rightDragScroll.js` becomes a re-export. |
| `shared/evidence/MovieReel.jsx`, `SequenceView.jsx`, `RunRecord.jsx` (NEW), `evidence.css` | Criterion 26: the Player reel and strip, Sequence lane colour, the Run record table and its precedence. |
| `shared/diagram-kit/diagramKit.js` | Criterion 26: `arrowPath` keeps both ends of a bottom-to-bottom reply on their handles (its test asserts the ends and the 44px dip). |
| `shared/agent-run/useRevealedHops.js` | `{ hops, runKey, intervalMs, animate, holds }` reveals data and returns playback state plus `skip()`, `stepBack()` and `stepForward()`. See §1 item 14 and §4.2 for its run/hold contract. |
| `shared/agent-run/agent-run.css` | Flow canvas, node ring states, packet, badges and the control bar (rules from the mock stylesheet section 12). Tokens only. |
| `shared/agent-run/Beat.jsx` | The docked approval surface (§4.5): supplied steps/actions/content, Promise locking, countdown, stale-generation safety and error boundary. |
| `shared/agent-run/agent-run.sha256`, `diagram-kit.sha256` | Re-pin. Each new vendored subpackage also has its own pin and README. |
| `shared/agent-run/README.md` | Document the public component contracts, `views`, Flow, Beat and package dependencies. |

**Shared implementation status (merged PR #836):** these files and their tests are on `main`. `shared/diagram-kit/controls/` is the optional Simulate/Pause/Prev/Next/Speed/Reset/`Step N of M` package (D7); `Beat.jsx` requires `shared/error-boundary/ErrorBoundary.jsx`. A re-vendor includes all dependencies, not only the visible component.

### 4.2 How the chat drives the flow
- `AgentColumn` sends a prompt and the lab's adapter produces `hops` (the `demo-hop/1` shape).
- `useRevealedHops({ hops, runKey, intervalMs: 650 })` paces them and returns `shown`.
- `EvidenceColumn` passes `hops`, `shown`, `runKey` and the hook's controls to `FlowView`.
- `FlowView` builds `steps = hops.slice(0, shown).filter(h => h.from !== h.to && h.verdict !== "skip")` and gives `ArrowAnimation` the `step` index of the newest drawable hop. The packet therefore leaves exactly when the chat's tool-call row for that hop appears.
- A skipped hop has no packet or drawable arrow but stays in the revealed evidence and numbered detail rail. Following skip hops arrive in the same tick as the preceding drawable hop. Prev moves one raw hop back and pauses; Next pauses, reveals the following skip group and stops at a hold. Skip/self-hop detail keeps the relevant actor selected rather than losing the detail card.
- **A supplied Topology graph joins evidence, not screen order.** For each edge, `graphWithRunHops` prefers an exact `h<n>` edge-id match to hop `n`; otherwise it takes the next unused hop with the same `source` and `target` in run order, even when the graph is drawn in another order. The fallback consumes matched run hops once; explicit-id matches and a pre-existing `edge.hop` fallback are not reserved in a separate pass and can repeat evidence, so a conversion that needs strict uniqueness must supply unique edges and validate this join with its own run. Skip and self hops are not drawable edges. Unknown actors/routes remain explicit: never relabel an unknown id as a familiar Ping product.

Hold behaviour:
- The hook pauses at an answerable `held` hop, the arrow to the approver marches amber, and the beat card docks in the chat.
- Answering the beat resumes the hook (the lab's existing human-beat endpoints).
- The new hops append, so `animateFrom` draws only the new arrows.

### 4.3 Animation rules (from PR #88, generalised)
- **Edge selector is a prop:** `edgeSelector(i)`. Topology and Flow use ids `h${hop.n}`, so `FlowView` passes `(i) => '.react-flow__edge[data-id="h' + steps[i].n + '"] path.react-flow__edge-path'`. Do the same for the box selector, `(id) => '[data-testid="tp-node-' + id + '"]'` (the Topology node test id in `TopologyView.jsx`). Speed: 0.5x / 1x / 2x set `intervalMs = 650 / factor`.
- **Tone of the newest arrow**, from `hop.verdict`:
  - `ok` → ok (`--status-ok`)
  - `deny` / `error` → deny (`--status-deny`)
  - `held` / `obligation` → wait (`--status-warn`)
  - anything else → info

  That tone colours the boxes' status rings. **Arrows** (owner, 2026-12-06, kit round 3, criterion 26): every walked arrow, its head, its hop-number label outline, its draw-in and its packet take the sender's lane stroke (`stepStroke` in `lanes.js`; `ArrowAnimation`'s `colorFor` prop), with `--status-deny` for a refusal and `--status-warn` for a hold, both dashed; the newest is thicker. (Until 2026-12-06 the newest arrow took the tone and earlier ones `--flow-beam-seen`.)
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
  - Node boxes are `--box-dark` with `--on-box` text, 150px wide, outlined 3px in their own lane stroke (kit round 3, 2026-12-06).
  - State is a 3px ring outside a 2px canvas gap: active info, then ok, deny or wait. The ring passes against the canvas in both themes (the audit's fix for rings on navy).
- **Below 600px:** a vertical layout (actors stacked top to bottom). Reuse ReactFlow with positions computed for a column.
- **Idle (not contacted) boxes** are dimmed by fill (`color-mix(in srgb, var(--box-dark) 70%, var(--flow-canvas))`) plus a dashed outline. **Never by opacity**: the text must keep full contrast, and the boxes are still clickable. After a run ends, keep status rings only on the deciding node and the end node.
- **Composition:** the canvas is `clamp(300px, 34vh, 360px)`, with the node row about 35% from the top. Return arcs use the space above, and human actors sit below. Hop numbers are drawn by the kit's `EdgeLabels` (`placeLabels`), never a new placer; they never overlap a box or an earlier label (the mock's `clearOf` is the mock's own version of that rule).
- **Under the canvas:** the step rail sits directly below the flow, then **one** detail card with a `Hop | Box` switch. Clicking a node switches it to Box, so two cards never stack. For return hops, the two wells are labelled "Received" and "Passed on".
- Under the canvas, reuse the **reel strip** as the numbered step rail (the current step gets the neutral pressed style) and `StepDetailPanel` with `JsonPane hot`.
- **Late actors do not undo the viewer's arrangement.** A newly revealed actor joins the cast without moving previously dragged nodes. **Reset positions** is the explicit action that restores computed positions and then fits the canvas. Ordinary reveal ticks do not refit it; a newly joined box refits the viewport only (never positions), at no more than 1:1 zoom, unless the visitor has zoomed or panned during this run (criterion 26).

### 4.4a Optional diagram walkthrough controls (A4)
- `shared/diagram-kit/controls/` is independent of Motion, React Flow and the animation package. `stepper.js` is a pure reducer; `useRunStepper` owns the timer; `StepperBar` is presentational. The component owner owns layout, positions and cancellation. The owner decides which hops are runnable; skipped hops are detail, not walk steps.
- The visible bar uses roving focus among enabled controls, with Home/End boundaries. The native speed select keeps Up/Down value selection; Enter and Space activate a focused button. Test native select behavior, not only left/right toolbar navigation.
- Exactly one visible bar (`live`) announces its polite counter. A hidden/mounted-behind view uses no live announcement; do not confuse this with the always-mounted verdict status line (§3.4). An empty run keeps the diagram and controls mounted with a "No run yet" target; do not remove stable keyboard/browser targets.
- Reset calls stepper.reset once; the hook invokes the owner's `onReset` exactly once. The owner cancels the running draw, restores positions and refits. The bar must never invoke the owner a second time. Reset has an accessible description covering stopping the walk, cancelling drawing and restoring positions.

### 4.5 Human beats dock in the chat (W4)
- `AgentColumn` gains a **`beat` slot**: a node rendered inside `.dock`, above the Now line and the composer, as `.beat` (the warn tint, a 1px warn border, a title and the actions). **The layout that makes this work:**
  - At 900px and wider, `.agentcol` is `position: sticky; top: var(--s-4); max-height: calc(100dvh - 2*var(--s-4))`, and only `.turns` scrolls. Never `overflow:hidden` on the column: it broke the sticky dock in the first mock.
  - Below 900px, the chat column comes first and the evidence follows it (owner, 2026-12-10; this replaces the earlier evidence-first `order:-1`). `.dock` stays with the chat, so the request and the beat share one phone screen.
  - Starter prompts collapse to one row after the first run.
- Labs pass their consent, MFA, push, CIBA and Privilege UIs into it on the Agent run tab, instead of opening FloatingDialog modals.
- While `beat` is present, Send, Run, prompt choices and starter chips are unavailable. They use `aria-disabled` plus the reason "Respond to the approval request first." and remain focusable. The lab removes the beat after the approval closes; the shared column does not infer closure from a phase label.
- Focus:
  - Moves into the beat once: shared Beat moves it on the first actual phase change when initial focus is enabled, so the lab presents a pending card before calling it granted/refused. Title/body rerenders do not move it.
  - Phase changes keep the same container (no re-key), so focus is never lost (fixes the approval desk's known gap).
  - Back to the composer when the beat closes.
- **The lab owns the workflow and its callbacks; Beat owns presentation, countdown and callback safety.** `onApprove`/`onRespond`, `onDeny`, `onExpire` and `onPoll` return Promises. Reject, throw or resolve `false` when the answer was not accepted; failure leaves the card pending with the reason and "Try again", never success.
- An answer in flight locks actions against duplicates. Latch a successful answer before polling: a failed poll is retried through `onPoll` only, never by approving the same request again. A failed expire likewise leaves the card pending.
- Increment `generation` for Start over or a new run. Late answers, errors and expiry from an older generation cannot change the current card or clear its busy flag. A throw must release the pending guard so a retry is possible. A render failure is contained by Beat's error boundary; include `shared/error-boundary/` when vendoring it.
- Phase, failure and lapse use a status region; the changing visual countdown is not a live region. The supplied `steps`, receipt and misuse slots come from the lab; the default `currentStep` is Human, not a workflow decision made by the card.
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
- **Where it lives:** pin it as an exact version in each lab's `web/package.json` together with the vendored `diagram-kit/animation`. A lab that does not vendor `diagram-kit/animation` or import `motion` does not add the dependency merely to satisfy a version check: unused package files must not force a dependency that the application cannot use. On current `main`, `scripts/check-motion-version.mjs` still requires Motion in every supplied package, so this is an **OPEN checker defect, fixed separately from a lab conversion** (§11.18). Until that fix is merged, record the no-animation lab's failure with its import evidence and `main` baseline; never add an import solely to make the checker pass or suppress the error.
- The `scripts/check-motion-version.mjs` gate requires `"motion": "14.14.0"` exactly (no `^` or `~`), resolves that version in the lockfile, and rejects `framer-motion` or a Motion import outside `diagram-kit/animation/`. Once the open defect is fixed, it should require that version at the animations-consuming workspace governed by the lab's lockfile, not at every discovered workspace without regard to whether it uses animation.

---

### 4.7 Dependency vetting: `elkjs@0.12.2` (criterion 26, Topology layout)
- **Why:** the owner asked for the best layout tool for each view (research 2026-12-06). ELK's layered algorithm places boxes in run order and minimises crossings; React Flow's documentation shows it as a layout option for directed graphs. `@dagrejs/dagre` (MIT) is the lighter fallback if ELK is ever dropped.
- **Licence:** `EPL-2.0 OR GPL-3.0-or-later`; we use it under **EPL-2.0**. Unmodified use is allowed provided each lab that ships it carries the EPL-2.0 notice with a link to the source (kieler/elkjs at v0.12.2), in a third-party notices file or the README; the bundled file carries no licence header, so nothing passes the notice on by itself. A modified ELK file would stay EPL-2.0. We never modify it.
- **Maintained:** Eclipse KIELER project (kieler/elkjs, about 2,900 stars, pushed 2026-12-04); 0.12.2 published 2026-11-25.
- **Deps it pulls:** none.
- **Size:** `lib/elk.bundled.js` is 1.65 MB, about 481 kB gzipped. Load it only through a lazy `import("elkjs/lib/elk.bundled.js")` inside `TopologyView.jsx` (EvidenceColumn imports TopologyView statically, so a static import would land in every lab's entry bundle); check the build output for the separate chunk. The mock imported it statically.
- **Advisories:** none published for the repo; `npm audit --omit=dev` 0 in the mock.
- **Where it lives:** an exact version, `"elkjs": "0.12.2"`, in each lab's `web/package.json` together with the vendored `agent-run`, with the lockfile updated in the same commit.

## 5. Header and mode (W5), shared `top-menu`

**The header's full catalogue is `docs/specs/2026-12-06-top-menu-standard.md` (criterion 28, agreed 2026-12-06).** It names every control, its type, label, icon, order, states and test id. Where this section and the catalogue differ, the catalogue wins.

- **Class mapping:** the mock's `.shell` is the shared `.shell-bar`; put the container query on `.shell-bar`.
- **Sizing by container query on the bar** (`container: shell / inline-size`), not viewport media queries, so a preview frame and the live bar agree. Sizes and steps: criterion 28 and the catalogue's §4.
- **One row from 600px up** (the order and types are in the catalogue):
  - brand: logo plus lab name
  - nav: tabs with `aria-current="page"` and the neutral selected style on the dark bar (`--on-box-line` underline)
  - tools on the right:
    - Mode segmented control: Mock | Real (Real shows a lock and the catalogue's tooltip when not configured, and keeps the 409 behaviour). It shows Real only when the real path runs (§1 criterion 17)
      - An unpressed segment has no surface of its own on the bar; a locked one also takes `--on-box` (top-menu dims it and draws the lock). Page-coloured button rules (`button[aria-disabled]`, and `.top-menu button` where `top-menu.css` loads after the shared sheet) made "Real" or "Mock" unreadable in the light theme (1.08:1, found 2026-12-03). The View popover and phone sheet keep the page colours. Check **both** segments, locked and unlocked, in both themes on the real header: a walk with Real configured never draws the locked one, and axe skips disabled controls.
    - **Present**
    - Help
    - **View** menu: theme System/Light/Dark and text size, in one menu (today they are separate controls)
    - Shelf: a link with the external icon
- **Below 600px:** brand plus a Menu button that opens a sheet with nav and tools.
- **Height:** criterion 28 (a 59px bar from 600 up, at most 64px at 375). Today it is 101-115px at 1600 and 258-288px at 375.
- **Gradient rule:** the 3px gradient rule under the bar stays (brand), but **not** under each control.
- **Owner approval:** the top-menu layout was approved on 2026-11-12. This change is the owner's 2026-11-29 approval of the mock, recorded here.
- **Real is only for a real call (owner, 2026-12-01).** The control offers Real only when the lab has a call it makes to a real service (a gateway, PingOne, a real agent program). A lab that has none offers Mock only, and what its own engine did in Real stays reachable in Mock, labelled as the lab's own engine (§1 criterion 17, fourth bullet). Do not delete the engine.
    - **A lab that has both** keeps Real for the real call. Everything its own engine answers stays marked simulated in Real too (§1 criterion 15), next to the result and not only in the pop-up. Its Real is locked when the settings for that call are missing.
    - **How to decide:** read the server for an outbound call. The pop-up line is not evidence. Six labs read from source on 2026-12-01: mcp-surface has no outbound call. intent-purpose-behaviour and data-protection (`POST /api/privilege-check`), and secrets-vault, ai-policies and federated-identity (`gatewayReal.js`) have one, so they keep Real. An earlier version of this line listed intent-purpose-behaviour and secrets-vault as having none. It was read from their pop-up lines and was wrong.
- **Mode modal:** unchanged component (`shared/mode-modal`). Restyle only:
  - the word MOCK or REAL in the `.mode-chip` style
  - two short sentences
  - "Got it" as the one button, not red, because it is not the story's primary action

---

## 6. Rollout (W11), in waves, with the owner's go per wave

**Enforcement follows conversion (owner, 2026-12-03).** On a page in `scripts/ui-pattern-converted.txt`, two findings of this standard fail CI only once the lab carries `docs/FINAL-UI-CONVERSION.md`; until then they are reported as "advisory until converted":

- `V1`, only when every differing `standalone-ui.css` a page loads is byte-identical to a past shared version (`scripts/ui-sheet-versions.txt`). A hand-edited copy, or a page that loads none, fails (the checker's documented `ui-pattern: allow` escape still applies, as for every rule).
- `P10`, only when every finding is a selected control filled with the accent family. Any other button-colour finding always fails.

A lab's own CI applies the same `V1` rule through its copy of `shared/check-ui-standard.sh`: there it covers every unconverted lab, listed or not.

Every other enforced rule applies to every listed page as before. A change to the shared sheet appends its hash to the list in the same PR. **End condition:** when every listed lab has its record, delete this exception and the list.

| Wave | What | Where | Gate |
|---|---|---|---|
| 0 | #741 is merged. Merge #758 (one-palette spec + th-bridge), #759 (rule T4), #760 (`revendor-all`, `colour-census`, `rollout-palette`) and pilot privilege-demo-LAB #47 | meta repo plus privilege-demo-LAB | Owner go |
| 1 | Shared-sheet CSS only: tokens (W1), selection and P10 (W2), the CSS of chips, notices, the verdict banner and cards (W3; its own PR after the rest of wave 1, owner 2026-11-30), the `.kv` fix; new advisory rules S1, T5 and C2. **Not** the verdict JSX, `.evcol` chips, JsonPane or the story overlay. | Exactly: `shared/standalone-ui.css`; `scripts/check-ui-patterns.mjs`; `scripts/check-css.sh`; `scripts/check-ui-standard.sh`; `scripts/ui-walk.mjs` (NEW); `test/*.test.mjs` | The wave 1 hard gates (§6a) green; review |
| 2 | W6 Flow view, W4 beat slot, W7 type and caps, the verdict JSX and always-mounted status line, `.evcol` chips, the JsonPane region and hot rows, the J1 extension, the `motion` version check | Everything under `shared/agent-run/`, `shared/evidence/`, `shared/diagram-kit/` (plus NEW `animation/`), `shared/json/`, `shared/floating-dialog/`, with their pins and READMEs; the `agent-ui-mocks/web` test harness (a byte-for-byte copy of `shared/`, never edited by hand, with `src/diagram-kit/**/*.test.js*` added to its vitest include and `motion` pinned at exactly 14.14.0) | Component tests (§1 item 6, 7, 8, 10, 11 and every unhappy path); a Playwright walk of `agent-ui-mocks`, including the badge-overlap check (`[data-testid^=dk-label-]` vs `.react-flow__node`, at 1600 and 375) |
| 3 | Pilot labs: `hitl-mfa-lab-LAB` (replace PR #88's lab-local copy with the shared one; built first as a runner; being made a chat again in draft PR #100, criterion 21) and `customer-agent-LAB` (chat pattern; wire its own Topology to the shared `shown` so it reveals hop by hop) | 2 labs | Full section 1 checks in a browser, light and dark, 1600 and 375 |
| 4 | W5 header (top-menu) and the story overlay | `shared/top-menu/`, `shared/story/` (every hex value in `overlay.js`); then 112 labs vendor top-menu | `scripts/revendor-all.mjs` and `rollout-palette.mjs` (one-palette branch), in batches of 5 |
| 5 | Lab-owned CSS cleanup: messages, chips, side stripes, caps and `--th-*` palettes through th-bridge, from the conformance queue | Each lab | Checker rules S1, T5, C2 and J1 move from advisory to enforced after the wave |

Every wave:
- one worktree and branch per repo
- explicit staging
- no AI attribution
- the `curtismu7` account
- the meta-repo pin PR after each lab merges, **on the owner's go**
- one PR per repo per wave, titled `final-ui wave N: …`

### Rollout status (updated 2026-12-01)

| Wave | State |
|---|---|
| 0 | Merged. |
| 1: tokens, neutral selection, contrast gate | Merged: #775. |
| 1: checker rules S1, T5, C2 and P10; the §6a hard gates | Merged: #781. |
| 1: **W3 component CSS** (`.chip[data-tone]`, `.code-tag`, `.notice[data-tone]`, `.verdict`, `.now`, `.card`/`.card-grid`, `.well`, `.code .ln.hl`, `.step-num`) | **Shared code merged in #836; not adopted by the fleet.** The re-vendor pass still waits for its owner's-go wave. Key every rule on a data attribute (45 to 76 labs already define `.verdict`, `.chip` and `.step-num` in their own CSS). Fleet conversions remain open. |
| 2 | Shared A1–A5 components, harness and gates merged in #836; labs not converted. |
| 3 | Not started. |
| 4: header, mode modal, story overlay tokens | Merged: #782. |
| 4: story chapter rail, run receipt, light-theme slide fix | Merged: #784. `shared/story` gained a vendored file, `proof.js`. |
| 4: shared diagram control bar (D7) and the pin tests | Shared code merged in #836; not adopted by labs. |
| 4: opt-in live Story spotlight, proof counter and chapter rail (S1–S4) | Shared/mock implementation merged in #836; not adopted by labs. S5/S6 remain lab work; receipt, Allow \| Refuse and claim chips stay video-only. |

| 5 | Only `observability-run-LAB`. |

The fleet re-vendor pass (§6b) starts only after the W3 CSS merges and its `standalone-ui.css` hash is final.

**The airline default (§10):** 52 labs are done, 23 remain (the table in `docs/specs/2026-11-28-airline-default-fleet.md`, "Remaining work").

**Converting a lab, one at a time or as a sweep:** `docs/CONVERT-A-LAB-TO-FINAL-UI.md` (the steps, the protocol for building a missing component, the sweep report and the conversion record). The component-by-component build map is `docs/final-ui-standard/BUILD-MAP.md`.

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
10. **Shared Node tests belong in CI.** The `mocks` job explicitly runs `node --test shared/*/*.test.mjs` alongside the vendored harness suite and production build. A command named only in the component report is not enforcement. Use a glob, not a directory; shared packages include both Node and jsdom/Vite tests. Run the real detector against a DOM fixture rather than adding `jsdom` solely to a Node-only test.
11. **Rendered-content checks, not selectors alone.** Pin foreground/background pairs, non-colour chip shapes, un-dimmed status text, `min-width: 0`, wrapping and evidence strings. Browser and mutation tests cover long names, late errors, Reset, holds and narrow widths; a selector's presence does not prove the component works.
12. **The mock harness is not an adoption implementation.** Copy vendored package files byte-for-byte from `shared/`. `agent-ui-mocks/web/src/mocks/` owns fixture hops, targets, scenes, wrapper layouts and preview tokens. Flow previews may initially select Flow for review; that never changes an adopting lab's Sequence default or the owner's go for that lab.
13. **Narrow proof presentation is harness-only.** `agent-ui-mocks/web/src/mocks/mocks.css` styles the root-mounted `.story-proof` with an explicit two-column narrow grid and typography because the shared overlay injects a later stylesheet. These overrides, its fixture-specific hop data and its simulated controls are not normative shared Story styling and are not copied into labs. Shared overlay code remains responsible for scrolling, measurement, counts, chapter state and teardown.
14. **Expected red, recorded in the PR (not a test).** Changing a vendored shared file makes V1, `check-ui-standard.sh` and each lab's CI fail until the labs are re-vendored. List those as expected, with the `main` baseline run beside them. Never "fix" them by re-vendoring outside the wave's batch.

### 6b. Rolling a shared change out to the labs (re-vendor pass)

Source: the palette rollout of 2026-11-29/30 (runner `scripts/rollout-palette.mjs`, `scripts/revendor-all.mjs`). These rules apply to every pass, for every vendored package (`standalone-ui.css`, `top-menu`, `mode-modal`, `story`, and later the wave 2 packages in the wave 3 lab passes).

1. **Land every shared change first, then run ONE pass on the final main.** A lab that is re-vendored while shared files are still changing has to move again. Before a pass, list the shared PRs still open that touch a vendored package and wait for them.
2. **Compare every file of every vendored package with shared main, never only the files changed since a ref.** `revendor-all.mjs` re-vendors only files that differ from its `--since` ref, so a file whose last change is older than the ref never moves. In the first rollout, 12 of 14 Story labs kept the 11-24 `overlay.js` and 13 of 14 kept an `engine.js` without the "22 of 11" counter fix. Classify each lab file as CURRENT, BEHIND (equals an earlier shared version), DIVERGED (equals no shared version) or MISSING. The fleet drift report (`scripts/fleet-drift.mjs`, its own PR) is the one place that comparison lives; the pass reuses it, and until it is on `main` the comparison is done by hand with the same four classes. Before concluding "no shared version", search the shared file's **complete, unmerged history**, for example `git log --all --find-object=<blob sha> -- shared/<package>/<file>`. A squash merge can eliminate the older shared blob from `main`'s first-parent history while a lab legitimately still holds that old version: that is BEHIND, not a hand-edit. Name the matching commit or leave it DIVERGED pending owner review; never infer that the lab's copy is safe from a new re-vendor just because it was BEHIND.
3. **A real DIVERGED copy is reported and never touched.** After the historical-version check in item 2, a lab that edited a vendored file, or vendored a sheet by hand, is the owner's decision; do not overwrite it and do not open a PR for it.
4. **Lab CI downloads the canonical sheet from the meta repo's `main`** (the CI cliff). A change to the shared sheet turns a **converted** lab's CI red until it re-vendors, so never merge a converted lab's PR that carries a stale sheet: its main goes red when CI reruns. An unconverted lab stays green on an older shared version (`shared/check-ui-standard.sh`); one still carrying the earlier downloading script goes red until its script is re-copied. A lab whose script checks only its pin never turns red on a sheet change, converted or not. Record the expected red in the PR body next to the main baseline (§6a item 14).
5. **The lab PR carries everything the change breaks in that lab:**
   - the take and e2e (§1 "Takes keep working"), with a `REHEARSE=1` run;
   - lab tests that pin an old value, such as a hex colour or a snapshot of the old top-menu markup.
6. **A lab that is red on its own main is fixed or held out of the fleet pin** by the owner's choice. It is not "fixed" by re-vendoring.
7. **One runner per rollout run (`--run-id`).** Other sessions stay out of the runner and the run's branches. A merged lab is terminal in a run; refreshing a merged lab uses a new run id.
8. **Merging a lab PR:** only on the owner's "merge N". Merge after two identical green polls with the named checks passing, using `--match-head-commit <full 40-char sha>`. Right before any merge, re-check that `origin/main` has not moved under `shared/`. Never force-push; catch up by merging main into the branch. A gitlink conflict in the meta pin PR resolves by lab ancestry (`git merge-base --is-ancestor`).
9. **The meta pin PR comes last,** after the lab PRs merge, on the owner's go. If shared files changed in the meantime it is regenerated, not merged stale.
10. **Do not trust a snapshot.** `gh pr checks` right after a push can show old or empty results; a "green" row in the runner's table straight after a push is not proof. Wait for the named checks on the pushed sha.
11. **Rebuild the lab from its own repo at merged `main` after a merge that changes what the browser shows** (never from a temp or side folder). A running container keeps its old bundle: in 2026-11 most containers were older than their lab's main, so the owner saw pre-merge Story, video and Agent-run behaviour. Rebuild through the Demo Shelf. A lab in Real mode is rebuilt only on the owner's go.

---

## 7. Standards documents: what happens to each (audit 2026-11-29; newer wins)

Where things live: `th-bridge` and the one-palette spec are on PR #758; rule T4 on #759; `revendor-all.mjs`, `colour-census.mjs` and `rollout-palette.mjs` on #760; `scripts/ui-walk.mjs` is on `main` (wave 1, #781); everything else is on `main`. The Agent-run standard is `docs/ui-audit-2026-11-27/UI-STANDARD.md`.

| Document | Verdict | Exact change |
|---|---|---|
| `~/Development/STANDALONE-RULES.md` | UPDATE | Rule 30: #741 is merged; the rest of one-palette is on #758, #759 and #760. Add rule 31, "Flow and colour meaning": red is primary and deny only; status is a word plus a shape; human beats never cover the flow; the five evidence views, Flow included, are on every agent lab's switch (criterion 26), with `motion` and `elkjs` from shared. |
| `STANDALONE-RULES-FOR-AGENTS.md` (11-03) | RETIRE | It claims to win, but carries the `ping-sandbox` org and no rules 19 to 30. Add "Superseded by STANDALONE-RULES.md". |
| `STANDALONE-STANDARD.md` (11-11) | UPDATE | §6 banner becomes the mode modal; the palette list gets the rule-30 values; the §12 URL changes. |
| `STANDALONE-CSS-STANDARD.md` (11-11) | UPDATE | Dark surface `#1b3450`; add `--control-bg`, the new tokens and the type scale; replace "Prefer auto-fit" (UI-RELAYOUT wins); §7 motion adds the `motion` rule and the durations. |
| `STANDALONE-README-STANDARD.md` (10-31) | UPDATE | "the simulation banner" becomes "the mode modal's line". |
| `shared/STANDALONE-UI-PATTERNS.md` (11-29) | UPDATE (core) | §2 and P2: mode modal, not banner. §7 chips: section 3.2. New §: notices (3.3). §8b/§8f: active edge uses `--accent-line` and verdict tones. New §: Flow view (section 4). Adopt P12 header order and P13 empty state from the proposal mock. Rules P10, S1, T5, C2 and J1 as above. |
| `shared/ui-standard-mock.html` (11-16) | REPLACE | With the approved mock pack (`docs/final-ui-standard/`). |
| `shared/ui-standard-proposal-mock.html`, `docs/ui-audit-2026-11-27/REPORT.md` | UPDATE | Mark P12 and P13 adopted. P14 (claim banner) is dead under rule 2. |
| `shared/DEMO-STANDARD-MOCKS.md` and mocks a to d | SUPERSEDED | "Interaction reference only; build from `shared/agent-run`". |
| Old component mocks (`top-menu-mock`, `diagram-standard-mock`, `phone-standard-mock`, `device-diagram-color-mock`) | UPDATE | Palette via #741, plus the selection pattern. |
| `docs/ui-audit-2026-11-27/UI-STANDARD.md` | UPDATE (chassis) | §1 banner becomes the mode modal; add Flow as the fifth view (on by default since criterion 26); the chat-drives-flow contract (4.2); the verdict status line; the beat slot. |
| `docs/AGENT-RUN-ADOPTION-GUIDE.md` | UPDATE | L4 "PR #724 not merged" is stale; L73 and L82 banner lines go; §13 gets `--control-bg`, `--accent-line`, the new selection pattern and the 13px floor. |
| `docs/ui-audit-2026-11-27/AGENT-TAB-ROLLOUT-PLAN.md` | UPDATE | L52 "default route unchanged" is superseded: "Agent run" is the default tab (owner, 11-28). |
| `UI-RELAYOUT-PATTERN.md` | UPDATE | The `.step-num` recipe uses tokens (no `#fff`); max-width stays 2200px. |
| `shared/agent-run/README.md`, `shared/diagram-kit/README.md` | UPDATE | New props, the Flow view, the animation folder, the beat slot; criterion 26: the five-view default, the token chain and Encoder, the Run record, the page-scroll handler, `arrowPath`, and the `elkjs` dependency with its EPL-2.0 notice (§4.7). |
| One-palette spec (`docs/specs/2026-11-29-one-palette.md`) | UPDATE | Bring `agent-run` into scope (rule 30 says "every app"). |
| `scripts/check-ui-patterns.mjs`, `scripts/check-css.sh` | UPDATE | P2, P10, T4, plus new S1, T5, C2 and J1. `check-css.sh` must fail lab-defined `--bg`/`--surface*` (rule 30) and stop accepting any `--x: #hex` line. |
| `standalone-demo` skill summary (`~/.claude/skills/standalone-demo/SKILL.md`) | UPDATE | "simulation banner first on every page" becomes the mode modal; add the red and selection rule and the Flow view. |
| `FLEET-STANDARDS-SWEEP-2026-11-18.md`, `HANDOFF-ui-pattern-check-2026-11-10.md`, `HANDOFF-2026-11-24-header-sweep.md`, `HANDOFF-2026-11-10-ping-ui-waves.md`, `NOTE-FOR-SHARED-CSS-OWNER-2026-10-31.md`, `docs/ui-check-baseline-2026-11-10.md` | RETIRE | History only. Add a "Superseded by" line. |
| `header-standard-mock.html`, `docs/specs/2026-11-24-header-standard.md`, `docs/specs/2026-11-28-agent-run-*`, `shared/diagram-kit/README.md` (box expand) | USE | Unchanged |
| `docs/specs/2026-11-29-video-program.md` | USE | The video program spec. §3.8 links it. Its header still names the branch `feat/video-rail-receipt`; update the line when its owner next edits it. |
| `shared/story/VIDEO.md` | UPDATE | Add "Takes keep working" (§1 Protected) and the glossary line for the three rails (§3.8). The slide-card, chapter-rail and receipt rules are already in "Standards added 2026-11-29". |
| `shared/story/VIDEO-ROLLOUT.md` | UPDATE | It says the video branch merges before wave 4 converts hex. Wave 4 merged first (#782) and the video work followed (#784). It also names the lab `meridian-air-LAB`; the path is `airguard-LAB`. |
| `docs/HANDOFF-2026-11-30-video-effects-into-ui-standard.md` | USE | Source for the effects in §3.8 item 5 and the live-Story wiring that is still open. RETIRE it (add "Superseded by") once §3.8 is built out and the mock page exists. |
| `shared/story/README.md`, `ROLLOUT.md`, `ADDING-TO-A-LAB.md` | UPDATE | Change in the same PR as the "Your turn" style (§3.8). |
| `shared/evidence/lanes.js`, `shared/run-observability/RunObservability.jsx` | UPDATE | Actor and layer labels follow §9. The per-lab override is a shared-kit change, built only on the owner's go (§9 questions 1 and 2). |
| `docs/AGENT-RUN-ADOPTION-GUIDE.md` | UPDATE | §9 count example keeps "n of N hops". §10 points at the "Takes keep working" rule. |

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

---

## 9. Ping product names (owner 2026-11-30)

Actor labels, box labels and captions use the official Ping product name. A generic role word is never the label.

Research date 2026-11-30. Each row has a source and a confidence: **confirmed** (named in Ping's docs or product pages), **likely** (consistent with the docs, wording not stated outright) or **owner-must-confirm**. A row that is not confirmed is shown with the owner's chosen wording, or marked UNVERIFIED in role text, until it is (STANDALONE-RULES rule 2: a product claim needs a source).

### 9.1 Rules
1. **One label per thing.** A box, lane, actor chip or caption that depicts a Ping product shows that product's official name. Generic role words (broker, credential broker, token service, policy engine, PDP, IdP, Identity provider, authorization server, Gateway, Authorize, Credential store) are never the label. They may appear in the actor card's role text ("PingOne Authorize, the policy decision point").
2. **Mock marking comes from the run, not the label.** The label stays the product name. The simulated state is a suffix " · mock" on the chip or lifeline ("PingOne · mock", "PingOne Authorize · mock", "AI Gateway · mock"), driven by `hop.mock` and the mode-modal state. The evidence kit already has a MOCK tag from `hop.mock`. Retire "Mock IdP" and any label with "Mock" baked in: the word is wrong the moment the lab runs in Real.
3. **First use spells the full name; later uses may shorten it.** PingOne Authorize becomes Authorize, PingOne DaVinci becomes DaVinci, PingOne Protect becomes Protect, PingOne Privilege becomes Privilege, PingOne Advanced Identity Cloud becomes Advanced Identity Cloud. Never shorten to a word that names two products on one screen: "Gateway" is ambiguous when PingGateway and the AI Gateway both appear, so both keep their full names.
4. **Gateway disambiguation.** PingGateway (web and API gateway, formerly ForgeRock Identity Gateway, also Ping's Identity for AI MCP security gateway) and the AI Gateway in PingOne Privilege are different actors. A lab that shows both uses two lanes with two names. Do not write "Agent Gateway" (mid-rename on pingidentity.com) or "Privilege gateway".
5. **No invented products.** Ping has no product called a credential broker, Privilege Hubs or token service. Brokering is the AI Gateway injecting the credential, with Secrets hubs connecting an external vault. The vault keeps its vendor name. PingOne Credentials means verifiable credentials only.
6. **Non-Ping actors stay generic**: Browser, Page, Agent, BFF, MCP tool, A2A agent, Agent model, Resource server, Database, Lab server, the human approver. They take their real vendor's name when a real third-party product is shown (Claude, Amazon Bedrock AgentCore, Google Cloud Agent Gateway, AWS Secrets Manager). Never put a Ping name on something Ping does not ship, and never put a generic word on something Ping does ship.
7. **Names come from one place:** `shared/evidence/lanes.js` `ACTORS`. Labs vendor it byte for byte and never edit their copy. aeroguard-agent-governance-LAB's copy has diverged (it adds `pingone`, `toolserver`, `hive` and changes `idp` to "Identity provider"), and it is the only one of the 11 vendored copies that differs from shared.
8. **The same lane id depicts different products in different labs** (`gateway` is PingGateway in customer-agent-LAB and the AI Gateway in cedar-in-privilege-LAB, mcp-gateway-lab and privilege-logging; `authorize` is PingOne Authorize in customer-agent-LAB and a Privilege Cedar policy in cedar-in-privilege-LAB; `idp` is PingOne or PingFederate). The shared kit therefore needs a per-lab override, for example `actorOf(id, overrides)` or a lab-owned `actors.override.js` that sets only `label` and `role`. Today `actorOf` takes no override, and `SequenceView`, `TopologyView` and `RunObservability` read `ACTORS` directly, so this is a shared-kit change and not a lab edit. **Not built by this PR.**
9. **diagram-kit carries no actor names.** Box labels come from each lab's graph data (diagram-studio/1 documents, `server/diagrams/*.json`, `pattern.nodes`), so this glossary applies to that data and to `video/captions.md` and the story JSON.
10. **Product names never appear in Privilege object names.** Doors, keys and policies keep AI-DEMO2 `privilege/NAMING-CONVENTION.md` (`lab-banking-full`, `<app>-permit`, `mcpgw-<where>-<role><n>`). The glossary governs display labels, not tenant object names.
11. **Never show internal or retired names as labels:** Procyon (it appears only in hostnames), agentless MCP gateway, ForgeRock Identity Gateway or IG, ForgeRock Identity Cloud, ForgeRock AM and DS (now PingAM and PingDS), PingCLI and PingCli (it is Ping CLI).

### 9.2 Glossary

| Shown today | Ping name | Short form | Use when | Source | Confidence |
|---|---|---|---|---|---|
| "Privilege gateway" (`lanes.js` id `privilege`); "Gateway" (id `gateway`) when it depicts the PingOne Privilege gateway; "agent gateway", "MCP gateway", "LLM gateway", "Hubs gateway", "agentless MCP gateway" | **AI Gateway** | none. Do not shorten to "Gateway" when PingGateway could also be on screen | PingOne Privilege and Agent Privilege labs: the enforcement point an agent key calls (`mcpgw-*` deployments, doors and agentic apps, AI Guard, LLM virtual keys). In role or caption text on first use write "the AI Gateway in PingOne Privilege". The MCP gateway and the LLM gateway are functions of it, not separate actors. | docs.pingidentity.com/privilege/getting-started/key-concepts.html ("AI Gateway (Agent Privilege)": the enforcement point for agent traffic; hosts the MCP gateway, LLM gateway and AI Guard); docs.pingidentity.com/privilege/agent-privilege/index.md; AI-DEMO2 `.claude/skills/privilege-mcpgw-agent-k8s/SKILL.md` ("formerly 'agentless MCP gateway'") | confirmed |
| "PingOne Privilege AI Gateway", "Privilege AI Gateway" (AI-DEMO2, privilege-k8-kits-LAB) | AI Gateway (in PingOne Privilege) | AI Gateway | Long-form prose only, where the product must be disambiguated. Ping's docs write "AI Gateway" inside the PingOne Privilege docs and do not use the run-together form as a product name. | docs.pingidentity.com/privilege/agent-privilege/configuration/ai-gateways.html; AI-DEMO2 `docs/skills-i-use-with-claude.md` | likely |
| "Gateway" (id `gateway`) when it depicts the PingGateway-based agent or MCP security gateway (customer-agent-LAB "SE Agent Gateway (PingGateway, svc ping-gateway:8080)", ai-demo-standalone-LAB, a2a-lab, id-jag, intent-purpose-behaviour, observability-run) | **PingGateway** | PingGateway | Any lab whose gateway is PingGateway (web and API gateway, formerly ForgeRock Identity Gateway), including when it plays Ping's Identity for AI agent gateway or MCP security gateway. Do NOT label it "AI Gateway" or "Agent Gateway" until the owner confirms that Ping's marketed "AI Gateway" is PingGateway in these labs. | developer.pingidentity.com/identity-for-ai/release-notes/idai-whats-new.html (31 Mar 2026: PingGateway now provides runtime security for backend resources and MCP servers; "Agent gateway" is part of Identity for AI); docs.pingidentity.com/pinggateway/2026/installation-guide/preface.html (formerly ForgeRock Identity Gateway); repo `standalone/customer-agent-LAB/deploy/k8s-owner/agent-gateway-ingress.yaml` | confirmed |
| "Agent Gateway" (Identity for AI component name in AI-DEMO2 `docs/GARTNER_2026_DIGITAL_IDENTITY_COVERAGE.md` and the Mar 2026 press release) | AI Gateway (pingidentity.com now titles the product page "AI Gateway") | none | Do not use "Agent Gateway" as a label. The product page now has H1 "AI Gateway"; the Agent IAM Core page and the Mar 2026 press release still say "Agent Gateway". The site is mid-rename, so whether Ping's marketed "AI Gateway" and the PingOne Privilege "AI Gateway" are one product is unresolved. "Google Cloud Agent Gateway" is Google's product: keep that name when it is the actor. | pingidentity.com/en/product/agent-gateway.html (H1 "AI Gateway", fetched 2026-11-30); pingidentity.com/en/product/agent-iam-core.html; press.pingidentity.com/2026-03-24-Ping-Identity-Defines-the-Runtime-Identity-Standard-for-Autonomous-AI | owner-must-confirm |
| "Authorize" (id `authorize`), "policy engine", "PDP", "policy decision point" | **PingOne Authorize** | Authorize | When the decision really comes from PingOne Authorize (customer-agent-LAB, meridian-air-LAB, aeroguard, ai-demo-standalone, a2a-lab). Not when the decision is a Cedar AI policy evaluated by the AI Gateway in PingOne Privilege (cedar-in-privilege-LAB `hopsOf.js` gateway to authorize): that lab needs its own label (next row). PingAuthorize is the separate self-managed product; use it only if the lab depicts that. | docs.pingidentity.com/pingone/introduction_to_pingone/p1_introduction.html; developer.pingidentity.com/pingone-api/ | confirmed |
| Cedar policy check in cedar-in-privilege-LAB (lane `authorize`, label "Authorize"), Privilege grants (`<app>-permit`, `<key>-grant`), AI policies (hold, expiry) | **PingOne Privilege** (AI policy enforced at the AI Gateway) | Privilege policy | Labs where the allow or deny comes from a PingOne Privilege policy or a Cedar AI policy, not from PingOne Authorize. Object names inside it follow `privilege/NAMING-CONVENTION.md`. | docs.pingidentity.com/privilege/agent-privilege/configuration/agentic-apps/mcp-server.html (the AI gateway "enforces PingOne Privilege policies"); AI-DEMO2 `privilege/NAMING-CONVENTION.md` §1 | likely |
| "Privilege" (RunObservability layer), "Privilege console", the product as a whole | **PingOne Privilege** | Privilege | The product or admin console (Human Privilege plus Agent Privilege). Never show "Procyon" (it appears only in internal hostnames such as `local.procyon.ai`). | docs.pingidentity.com/privilege/getting-started/introduction.html | confirmed |
| Agent-side Privilege features (agent keys, agentic apps, AI discovery) | Agent Privilege (a product area inside PingOne Privilege) | none | The product area in captions. Not an actor label: the actors are the AI Gateway and the Agent Registry. pingidentity.com/en/product/agent-privilege.html now has H1 "Agent Control" while the docs still say "Agent Privilege". Do not adopt "Agent Control" until confirmed. | docs.pingidentity.com/privilege/getting-started/introduction.html; docs.pingidentity.com/privilege/agent-privilege/what-is-agent-privilege.html; pingidentity.com/en/product/agent-privilege.html (H1 "Agent Control", fetched 2026-11-30) | owner-must-confirm |
| "Agent registry" (id `registry`) in Privilege labs | **Agent Registry** (PingOne Privilege) | Agent Registry | Privilege labs where an agent key is registered (menu AI Security > Agent Registry). In a PingOne (Agent IAM Core) lab the registry is the PingOne AI Agents directory; see the next row. | docs.pingidentity.com/privilege/agent-privilege/configuration/agent-registry.html | confirmed |
| "Agent registry" (id `registry`) when it depicts PingOne agent identities (AI_AGENT apps, Directory > AI Agents) | **PingOne** (AI Agents, Agent IAM Core) | PingOne | Labs that register the agent as a PingOne AI agent identity. "Agent IAM Core" is the package and licence name, not an actor label. | pingidentity.com/en/product/agent-iam-core.html; docs.pingidentity.com/pingone/introduction_to_pingone/p1_introduction.html; AI-DEMO2 `docs/pingone-ai-agents-migration-plan.md` | likely |
| "Credential store" (id `credentials`), "credential broker" (jit-lab-LAB tab, meridian-air-LAB MA10 caption), "broker", "Privilege Hubs" (privilege-google-secrets-LAB, privilege-shelf) | **AI Gateway** (it injects the credential; the agent never holds it), plus **Secrets hubs** for the vault connection. The vault keeps its vendor name (AWS Secrets Manager, Azure Key Vault, Delinea Secret Server, GCP Secrets Manager) | Secrets hubs (lower-case h, as Ping writes it) | Privilege labs that show a downstream credential swapped in at call time. Ping has no "credential broker" and no "Privilege Hubs" product; the docs name the integration "Secrets hubs". For an LLM key the term is a virtual API key issued by PingOne Privilege. In a non-Privilege lab (customer-agent-LAB's vault behind PingGateway) the vault is a non-Ping actor: use the vendor name or the generic "Secrets vault", never a Ping name. | docs.pingidentity.com/privilege/integrations/index.html ("Secrets hubs"); docs.pingidentity.com/privilege/getting-started/key-concepts.html | likely |
| AI Guard (inspection: prompt injection, exfiltration, tool abuse) | **AI Guard** | AI Guard | A step or note inside the AI Gateway in Privilege labs (ai-guard-demo-LAB and others). Not a separate network actor. | docs.pingidentity.com/privilege/getting-started/key-concepts.html ("AI Guard: inspects agent traffic for threats and applies allow, alert, sanitize, or block") | confirmed |
| "Inspector" (page, tab or lane), "external inspector", "key inspector", "one inspector per key" for the content check an LLM key uses (Model Armor, Azure AI Content Safety, Amazon Bedrock Guardrails; privilege-model-armor-LAB) | **AI Guard** for the feature, page or lane; **AI Guard provider** for the service a key uses | AI Guard provider; "provider" once the sentence has said AI Guard | Privilege labs that show content inspection on a key. Visitor-facing text only: code names, JSON fields (`inspector`, `inspectors`), error codes (`blocked_by_inspector`, `inspector_unavailable`), routes (`#inspector`) and diagram ids (`model-armor-inspector`) keep their names. Not for labs whose own tool is called an inspector (agent-gateway-inspector-LAB, P1AZ Inspector). | AI-DEMO2 Privilege docs: "Per-credential inspection policy (AI Guard)"; owner 2026-12-06 | confirmed |
| "Mock IdP" (id `idp`; 47 labs' copy), "Identity provider", "IdP", "authorization server", "token service" | **PingOne** | PingOne | Default for the lane that signs the user in, records consent, issues tokens, runs RFC 8693 exchange or CIBA (customer-agent, meridian-air, cedar-in-privilege, hitl-mfa, privilege-gateway-client; aeroguard already says "PingOne"). The service name PingOne SSO may go in role text. The mock marker follows rule 2 ("PingOne · mock"), never baked into the label. | docs.pingidentity.com/pingone/introduction_to_pingone/p1_introduction.html; developer.pingidentity.com/pingone-api/ | confirmed |
| "Mock IdP" or `idp` when the lab depicts PingFederate (ai-demo-standalone-LAB PolicyGate "PingFederate (IdP)"; pf-* labs; AI-DEMO2 pftoken doors) | **PingFederate** | PingFederate | Per-lab override wherever the token issuer or exchanger is PingFederate, not PingOne. | docs.pingidentity.com/pingone/introduction_to_pingone/p1_introduction.html; `standalone/ai-demo-standalone-LAB/web/src/components/PolicyGate.jsx` (`ROLE_PRODUCT` idp) | confirmed |
| "MCP auth server" (id `mcp-as`) | PingOne (or PingFederate, per lab) | none | The authorization server in front of the MCP server. Use the Ping product that plays it in that lab. If it is a lab-made or third-party AS (a hostile AS, third-party AS demos), keep the generic "MCP authorization server". | developer.pingidentity.com/identity-for-ai/release-notes/idai-whats-new.html (1 Oct 2026: protect an MCP server with PingOne as the authorization server) | owner-must-confirm |
| "PingOne token endpoint" (id `pingone-auth`) | PingOne token endpoint (`/as/token` on `auth.pingone.<region>`) | PingOne | pingcli-LAB and any lab showing the client-credentials worker token call. The developer docs call the family "Platform Auth APIs"; the label already leads with the product name. | developer.pingidentity.com/pingone-api/; developer.pingidentity.com/pingone-api/auth/introduction.html | likely |
| "PingOne management API" (id `pingone-api`) | **PingOne Management API** | Management API | pingcli-LAB and provisioning hops (`api.pingone.<region>`). Fix the capitalisation: capital M. "PingOne Platform APIs" is the developer site's collective title, not the actor. | developer.pingidentity.com/pingone-api/foundations/authentication-concepts/access-tokens-and-id-tokens.html | likely |
| "Ping CLI" (id `pingcli`) | **Ping CLI** | `pingcli` (binary or command only, in code font) | pingcli-LAB and pingcli demo pages. Not "PingCLI" or "PingCli" (AI-DEMO2 uses both; both are wrong). | developer.pingidentity.com/pingcli/pingcli_landing_page.html; developer.pingidentity.com/blog/ping-cli-v1-0-a-command-line-utility-for-the-ping-platform/ | confirmed |
| Push or step-up approval channel for Workforce users (the "Human approval" lane's device; PingID push in Privilege MFA; hitl-mfa-lab Real) | **PingID** | PingID | Workforce environments and PingOne Privilege approvals (the user approves in the PingID mobile or desktop app). The human stays the generic "Human approval" actor. If the lane is the MFA service, label it PingID. | docs.pingidentity.com/pingone/introduction_to_pingone/p1_introduction.html ("PingID: MFA for Workforce environments"); docs.pingidentity.com/privilege/agent-privilege/configuration/pingid-mfa-app-connect.html | confirmed |
| Customer MFA or CIBA approval (ciba-hitl-lab, customer-agent CIBA hop) | **PingOne MFA** | PingOne MFA | Customer environments (and Singapore Workforce). Not interchangeable with PingID. | docs.pingidentity.com/pingone/introduction_to_pingone/p1_introduction.html ("PingOne MFA: MFA for Customer environments"); docs.pingidentity.com/pingone/strong_authentication_mfa/p1_pid_what_is_the_difference.html | confirmed |
| Risk, bot or agent-traffic detection | **PingOne Protect** | Protect | Labs that score risk or tell agent from human traffic. "Agent Detection" is a capability of PingOne Protect, not a separate actor. | docs.pingidentity.com/pingone/introduction_to_pingone/p1_introduction.html; developer.pingidentity.com/identity-for-ai/release-notes/idai-whats-new.html | confirmed |
| Orchestration or flow ("DaVinci flow", sign-in journey) | **PingOne DaVinci** | DaVinci | First use "PingOne DaVinci", then "DaVinci" (Ping's own docs do the same). | docs.pingidentity.com/pingone/introduction_to_pingone/p1_introduction.html; developer.pingidentity.com/pingone-api/ | confirmed |
| Web access management, reverse-proxy policy enforcement | **PingAccess** | PingAccess | Only where PingAccess is the depicted enforcement point. Do not use it for the AI Gateway or PingGateway. | pingidentity.com/en/product/pingaccess.html | confirmed |
| Document and selfie identity verification | **PingOne Verify** | Verify | Identity-proofing steps. | docs.pingidentity.com/pingone/introduction_to_pingone/p1_introduction.html; developer.pingidentity.com/pingone-api/ | confirmed |
| Verifiable credential issuer or wallet (not secrets) | **PingOne Credentials** | Credentials | Verifiable digital credentials to wallet apps only. Never for a secrets vault or the Privilege credential injection (a common mix-up with "Credential store"). | docs.pingidentity.com/pingone/introduction_to_pingone/p1_introduction.html | confirmed |
| ForgeRock Identity Cloud, AIC, `/aiagent/register` DCR | **PingOne Advanced Identity Cloud** | Advanced Identity Cloud | Labs that depict the ForgeRock-lineage cloud. Never show "ForgeRock Identity Cloud" except as "formerly". The other renames from the same change: ForgeRock AM is PingAM, ForgeRock DS is PingDS, ForgeRock Identity Gateway (IG) is PingGateway. | docs.pingidentity.com/pingoneaic/latest/product-information/new-name-for-forgerock-identity-cloud.html | confirmed |
| "Identity for AI" (solution) and "Agent IAM Core" (package) | Identity for AI (solution name); Agent IAM Core (package) | none | Prose and track or section titles only. Never an actor label, because neither is a runtime component. | developer.pingidentity.com/identity-for-ai/release-notes/idai-whats-new.html; pingidentity.com/en/product/agent-iam-core.html; docs.pingidentity.com/solution-guides/identity-for-ai/identity-for-ai-solutions.md | confirmed |
| "Token service" or "stub token service" (agent-kill-switch-LAB diagram box and copy) | PingOne (if it depicts the token issuer); otherwise keep it generic and mark it "(mock)" | PingOne | agent-kill-switch-LAB: the stub issues and revokes agent tokens. If the owner means it to depict PingOne, label it "PingOne · mock". If it is a pure teaching stub with no product behind it, it stays generic. | repo `standalone/agent-kill-switch-LAB/content-pack.json` lines 67, 109, 177 | owner-must-confirm |
| Non-Ping actors: Browser, Page, Agent, BFF, MCP tool, A2A agent, Agent model, Resource server, Database, Lab server, Human approval (the person) | none: keep the generic role word, or the vendor's own name when a real third-party product is shown (Claude, Amazon Bedrock AgentCore, Google Cloud Agent Gateway, AWS Secrets Manager) | none | Always. | repo `shared/evidence/lanes.js` | confirmed |

### 9.3 Labels in `lanes.js` today, and what they become

| Lane id | Today | Becomes |
|---|---|---|
| `browser`, `page`, `agent`, `bff`, `mcp`, `a2a`, `lab`, `llm`, `api`, `database` | Browser, Page, Agent, BFF, MCP tool, A2A agent, Lab server, Agent model, Resource server, Database | Keep (non-Ping) |
| `idp` | Mock IdP | PingOne, plus " · mock" from `hop.mock` or the mode. Per-lab override "PingFederate" where PingFederate issues tokens (ai-demo-standalone-LAB, pf-* labs) |
| `mcp-as` | MCP auth server | PingOne by default (owner must confirm per lab); generic "MCP authorization server" when it is a third-party or hostile AS |
| `gateway` | Gateway | PingGateway by default. Labs where this id depicts the Privilege gateway (cedar-in-privilege, ai-guard-demo, mcp-gateway-lab, privilege-logging, coding-agents) override it to "AI Gateway", or move those hops to the `privilege` id (owner decision) |
| `authorize` | Authorize | PingOne Authorize (short form "Authorize" after first use). cedar-in-privilege-LAB overrides it with the PingOne Privilege Cedar or AI policy wording |
| `hitl` | Human approval | Keep (a person). The MFA service, if drawn, is PingID (Workforce and Privilege) or PingOne MFA (Customer and CIBA) |
| `privilege` | Privilege gateway | AI Gateway (role text: "the AI Gateway in PingOne Privilege") |
| `registry` | Agent registry | Agent Registry (PingOne Privilege) in Privilege labs. Override "PingOne" (AI Agents) where it depicts PingOne agent identities |
| `credentials` | Credential store | No Ping product. In Privilege labs, fold it into the AI Gateway (credential injection) or label it with the vault vendor via Secrets hubs (for example "AWS Secrets Manager"). In customer-agent-LAB (vault behind PingGateway) use the generic "Secrets vault". Owner to choose |
| `pingcli` | Ping CLI | Keep (confirmed) |
| `pingone-auth` | PingOne token endpoint | Keep (likely) |
| `pingone-api` | PingOne management API | PingOne Management API (capital M) |

Other shared labels: `shared/run-observability/RunObservability.jsx` `LAYERS` (`authorize` "Authorize" becomes "PingOne Authorize"; `privilege` "Privilege" becomes "PingOne Privilege"; `gateway` "Agent gateway" becomes "AI Gateway" or "PingGateway" per lab, with the same override question). `shared/demo-standard-mock-a/b/c.html` arrow labels use "gateway" and "Authorize" (mock A already links "AI Gateway overview" and "PingOne Authorize").

Counts in the lab working trees (2026-11-30, files / labs, excluding `node_modules`, `dist`, `.git`, `vendor`): "Privilege gateway" 539 / 79; "Agent gateway" 493 / 63; "PingOne Privilege" 267 / 59; "PingGateway" 213 / 67; "AI Gateway" 142 / 30; "policy engine" 139 / 30; "Mock IdP" 83 / 47; "broker" 74 / 16; "token service" 65 / 8; "Credential store" 28 / 18; "Privilege AI Gateway" 27 / 12; "credential broker" 17 / 3; "Identity for AI" 6 / 3. Notable: agent-kill-switch-LAB "Token service" diagram box; privilege-google-secrets-LAB "Privilege Hubs is the broker in the middle" and diagram id `google-secret-broker`.

### 9.4 Rows the owner must confirm
These stay as today (or marked UNVERIFIED) until the owner answers:
1. **Gateway product identity.** Is Ping's marketed "AI Gateway" (pingidentity.com agent-gateway page, H1 "AI Gateway") the same product as the PingOne Privilege "AI Gateway" (mcpgw), or is it the PingGateway-based Identity for AI gateway? This decides whether customer-agent-LAB's "SE Agent Gateway (PingGateway)" is labelled "PingGateway" (recommended until confirmed) or "AI Gateway".
2. **Lane ids.** Keep `gateway` as PingGateway and `privilege` as AI Gateway in shared `lanes.js`, and move the Privilege labs that emit `gateway` hops to `privilege`? Or add a per-lab label override to the shared evidence kit (`actorOf(id, overrides)`)? Either is a shared-kit change plus a re-vendor.
3. **Agent Privilege or Agent Control.** The product page now says "Agent Control"; the docs say "Agent Privilege" and "PingOne Privilege". Recommended: the docs wording until Ping's docs change.
4. **Credential store lane.** In Privilege labs, draw credential injection as part of the AI Gateway (no separate lane), or as a Secrets hubs vault lane with the vendor name? Is "Privilege Hubs" (privilege-google-secrets-LAB) an internal or console name you want kept, given the docs only say "Secrets hubs"?
5. **Cedar policy label.** cedar-in-privilege-LAB draws its Cedar check as gateway to authorize labelled "Authorize". What label for a PingOne Privilege AI or Cedar policy decision: "PingOne Privilege policy", "Privilege policy" or something else?
6. **MCP auth server.** In each lab that uses `mcp-as` (aeroguard, customer-agent, meridian-air), is the AS PingOne, PingFederate or a lab-made AS?
7. **agent-kill-switch-LAB "Token service".** Does it depict PingOne (label "PingOne · mock") or stay a generic teaching stub?
8. **Mock marker format.** "PingOne · mock" (middle dot, lower case, from `hop.mock` or the mode) or "PingOne (mock)"? And should aeroguard-agent-governance-LAB's diverged `lanes.js` copy be folded back into shared?

### 9.5 A feature has a real name, never a release label (owner 2026-11-30)

A visitor does not know what "H2 2026" is. **Nothing a visitor can see names a feature by a release or a date**: no "H2 2026", "H1 2027", "Q4", "the new release" or "release tab". Name the thing it does, with the Ping product name where there is one (§9.2). This covers tabs, headings, buttons, modal lines, messages, diagrams, stories and captions, the talk track, help, the README, `content-pack.json`, the shelf entry and Postman collection names.

1. **The names.** Use these; they are the labs' own headings without the label.

   | Lab | Today | Real name |
   |---|---|---|
   | cimd-LAB | "H2 2026: gateway and CIMD", "The H2 2026 tab" | **CIMD on the MCP gateway** |
   | ai-guard-demo-LAB, ai-guard-sidecar-LAB | "H2 2026 release", "AIGuard data protection, H2 2026" | **AIGuard data protection** |
   | ai-guard content packs | "H2 2026: personal-data kinds and secret detectors" (and the two like it) | the same words without the prefix: **Personal-data kinds and secret detectors**, **Prompt logging sealed to your key**, **Your own gitleaks-format rules** |
   | gateway-claims-LAB, agentcore-pingone-demo-LAB | "the two H2 2026 release tabs" | **the On-behalf-of and AgentCore governance tabs** |
   | Postman folder in the generated collection | "H2 2026 gateway-sim (MOCK ONLY)" | **MCP gateway simulation (MOCK ONLY)** |

   For cimd, the source folder is `"name": "H2 2026 gateway-sim"` in `postman/spec.json`; change it to `"name": "MCP gateway simulation"` and leave its existing `mockOnly: true`. `shared/postman/generator.mjs` appends `" (MOCK ONLY)"` when generating `postman/cimd-lab.postman_collection.json`; do not hard-code that suffix into the source name. The same teaching name applies to lab-owned Postman descriptions and the companion MCP tool title (`MCP gateway simulation (MOCK ONLY)`); use "CIMD on the MCP gateway" when naming the lab's tab and its content. Regenerate the collection from the spec rather than editing only the generated JSON.

   A lab not in the table uses its own heading without the label. If that leaves no name, write BLOCKED with the question.
2. **A claim keeps its source and its date.** A citation says where it comes from without the label: `Ping ID4AI Workforce deck, slide 36 (release dated 2026-11-02)`. "Ping release claim" and "UNVERIFIED on our tenant" stay: this rule changes a name, never how honest a page is.
3. **The modal line** in cimd-LAB becomes: "The CIMD on the MCP gateway tab is a local simulation of a Ping release claim, UNVERIFIED on our tenant."
4. **Ids stay.** A route, hash, file, test id, story key or run kind such as `#h2`, `H2View.jsx` or `h2` is not shown, so links, recorded takes and tests keep working. Renaming one is a separate change.
5. **Check, per lab, with a test that fails first:** `git grep -nIE 'H[12] ?20[0-9][0-9]'` finds nothing in text a visitor can see. Released videos are not re-recorded for this; a take that names the tab changes its wording with the lab.
6. **Where it is (2026-11-30):** 23 labs. Three name a tab or heading by it (cimd, ai-guard-demo, ai-guard-sidecar); the others cite the deck or use it in prose: agent-governance, agent-privilege-guide-lab, agentcore-pingone-demo, aggregate-entitlement, ai-demo-standalone, ai-policies, attack-gallery, coding-agents, data-protection, demo-shelf, federated-identity, gateway-claims, hostile-mcp, intent-purpose-behaviour, mcp-surface, mcp-tools, privilege-shelf, saas-access, secrets-vault and trusted-issuers. Also this repo's `postman/` and `shared/postman/README.md`.

## 10. Business story: AirGuard Airlines is the default (owner 2026-11-28, widened 2026-11-30)

Every lab that tells a business story tells the same one: **AirGuard Airlines**, a fictional airline. The detail, the canonical vocabulary, the acceptance checks and the per-lab remaining work are in `docs/specs/2026-11-28-airline-default-fleet.md`. The rules a reviewer checks on every page:

1. **The default and the active vertical are `airlines`.** The server default (`DEFAULT_VERTICAL` or its equivalent) and the web default are both `airlines`, so a fresh run, with no saved config, shows AirGuard Airlines. A lab that already uses `airline` keeps it as an alias. An unknown vertical id falls back to the airline default without crashing.
2. **One airline, one vocabulary.** Host `airguard`, emails `@airguard.example`, flight prefix `AGA`, and the cast names in the airline spec. No other airline name appears on a default page: not Meridian Air, Skyline Air, Northwind Air, Contoso Air, AeroGuard Air, Larkspur Air, Aurelia Airways or Mock Air. Every host is `.example` or `.invalid`.
3. **The older packs still work.** Finance, health and retail stay selectable and render their own brand. A saved config that names one keeps working.
4. **Mock only.** The default changes in Mock. Real mode, tenant objects, scopes and Privilege object names (`privilege/NAMING-CONVENTION.md`) are not renamed by this rule. A lab pinned by a released video changes its Mock cast and default only; re-recording is a separate owner step.
5. **Generated files are regenerated, not hand-edited** (`content-pack.json`, `mockTable.json`, the talk track), and the lab's drift tests pass.
6. **Exceptions (owner):** AI-DEMO2 keeps Super Banking as its default (2026-11-30). A lab with no business story (protocol, token, diagram, tool, launcher) has nothing to change.
7. **Where it lands in a conversion:** step 8 of `docs/CONVERT-A-LAB-TO-FINAL-UI.md`.

---

## 11. Implementation lessons from the component build (2026-12-01)

These lessons come from read-only source review of PR #836 at `bd3a98b1ea5582faffbf09ab01e9aec8f414f5b0` and the existing `main` failure documented in `docs/NEW-UI-0-BUILD-COMPONENTS.md`. They refine the contract above; they do not approve or supersede it. **PR #836 was independently reviewed and merged to `main` on 2026-12-01 once its expected-red V1 baseline was reconciled.** The PR's 617 local tests, 451 mock tests, successful build, 245 browser assertions and 70 inspected screenshots are builder-reported evidence, not independently rerun verification for this note.

### 11.1 The empty state is a reachable state, not a missing value

Keep the empty diagram mounted when the host must expose its test id, toolbar, keyboard navigation or another stable target. Put "No run yet" in the controls and render the explanatory message without unmounting those targets. A component that returns the message before mounting its shell leaves browser tests and keyboard users with disappearing targets. Do not disable a populated walk merely because the default `stepper.step` is `-1`; distinguish `total === 0` from a walk that has not started.

### 11.2 Manual Next and autoplay share one hold and cleanup contract

Route both through the same reveal advance. On a hold, Next pauses without advancing; moving back is not an approval. Manual movement stops the interval before moving the cursor so a queued tick cannot advance beyond the requested hop. Reset calls the hook's reset once; the hook invokes the owner's callback, which cancels drawing and restores positions. Never wire the visible Reset separately to both functions. Skip and self hops remain in evidence but do not create drawable movement or an extra packet.

### 11.3 Only the visible control owns announcements

A view mounted behind another evidence tab must set its live count to empty or `aria-live="off"`. Exactly one visible walkthrough bar owns the polite counter. Screen readers receive the visible step, including waiting for approval, and malformed transitions cannot expose a count greater than the total. This is separate from the always-mounted verdict status in §3.4.

### 11.4 Positioning and refitting preserve user arrangement

A newly revealed actor joins the diagram without resetting actors the visitor dragged. Reset positions is the explicit operation that restores initial positions and refits the canvas. Keep human and identity-provider lanes below their caller on wide screens, use a vertical layout below 600px, and account for a flow fitting inside the evidence column rather than the full viewport. Unknown actor ids remain explicit; never silently rename them to a familiar product or lane.

### 11.5 A shared Beat guards the lab-owned workflow

The lab owns its approval endpoints and phase transitions. Beat owns presentation, countdown, initial focus and the safety of supplied Promise callbacks. Apply these boundaries:

- Reject, throw or resolve `false` when the server did not accept an answer; a fulfilled callback alone does not prove acceptance.
- Latch an accepted response before polling. A failed poll must never send the same approval twice.
- Guard pending, busy and error paths against double activation. A throw must release the pending guard so a retry is possible.
- Invalidate outstanding callbacks on generation change or unmount; late replies cannot change the new request's state.
- Move focus once on an actual phase change, not on every title or body render. Keep the container across phases. Return focus to the composer when the beat closes, as §4.5 requires.
- Announce the phase, action failure and lapse without using the visual countdown as a live region.

### 11.6 Toolbar keyboard tests must exercise native select behaviour

Use roving focus among the enabled toolbar controls, with Home and End at the boundaries. A native speed select retains its Up/Down value-change behaviour; test that path, not only Left/Right toolbar navigation. Enter and Space explicitly activate the focused button in browser and DOM-test environments, and disabled controls do nothing. Give Reset an accessible explanation that it stops the walk, cancels drawing and restores positions.

### 11.7 CSS drift checks include real content, not selectors alone

A rule's presence does not prove a usable component. Tests also pin paired foreground and background tones, non-colour chip shapes, full 1px notice borders, un-dimmed status text, wrapping action and header rows, `min-width:0`, and `overflow-wrap:anywhere` on content containers. Exercise long names, long evidence strings, late errors, narrow widths and both themes in a browser.

### 11.8 Expected-red CI is reconciled; pilot acceptance remains open

- **CI, reconciled on 2026-12-01:** `ui-patterns` fails because unconverted labs carry older `standalone-ui.css` copies. PR #836's merge checkout had 264 enforced failures, all containing V1; fresh `main` before merging had 41, all V1. Merged `main` run [46644470849](https://github.com/curtismu7/AI-DEMO-Standalone/actions/runs/46644470849) at `55618516c` had 43, all V1, zero without V1; its other six checks passed. New lab pins can change the count while keeping it V1-only. The component branch was not called fully green, and no checker was suppressed or lab re-vendored to bypass it.

  After merging a component PR, an independent reviewer must inspect the actual diff, reconcile the exact-head CI with a fresh `main` baseline, and identify any failure outside the documented V1 exception before owner-authorized merging. Then verify the required files on merged `main` and its completed CI as above. §6a item 10 and §6b govern the later re-vendor pass; this reconciliation procedure is separate and no longer pending for #836.
- **HITL:** the full-page HTML mock is approved; the finished-app visual acceptance is not. Component PR #836 and HITL prerequisite PR #94 are merged, so the actual pilot may start from HITL `main` and canonical shared `main`. Conversion from a different component branch and the first three-app sweep before finished-app approval remain blocked by `docs/NEW-UI-2-SWEEP.md`. Stop the pilot builder after its draft PR; the owner reviews and merges, then the gates are checked from fresh `main`.

### 11.9 Keep learning: update this standard with each implementation or review

**Every component build, conversion, shared-defect investigation and independent UI review ends with a lessons pass; "no new durable lesson" is a valid result.** Learning is part of the change, not a later cleanup. Add a durable lesson to the appropriate section of this standard, or append a dated, numbered subsection here when no existing section fits. Update the affected runbook's report step in the same change when its instructions must change.

1. **Record the smallest general rule, with evidence.** Name the symptom, the cause and the expected behaviour; link or name the source file and test, browser check, screenshot or reviewed diff that proves it. Include the unhappy path, not just the final happy path. A lesson supported only by a passing test says so; builder-reported results are not independent verification.
2. **Distinguish verified, reported and open.** A read on an unmerged branch is not evidence that it is on `main`. An unresolved bug, acceptance question or owner decision remains marked **OPEN** or **BLOCKED**, with its question and owner. Never turn a hypothesis or a reported check into an approved rule.
3. **Refine, do not silently reverse.** An existing owner decision or acceptance criterion may be clarified by a verified lesson. A contradiction is an owner question: preserve the old rule, record the conflict and stop the dependent work. A later correction names and dates what it replaces rather than leaving two contradictory instructions active.
4. **Do not broaden scope for documentation.** Record a shared lesson in this meta repo without editing a component or lab merely to accompany it. Keep app-specific findings in the app's conversion record; promote behaviour that later apps must reuse. Do not commit screenshots, credentials, temporary reports or unrelated cleanup to the repo.
5. **Make the lesson actionable.** Add or identify its regression test and, for visual behaviour, the browser widths, themes, keyboard or reduced-motion checks that establish it. Record any existing failure baseline and do not weaken a checker or call expected red "fully green".
6. **Before the report and draft PR:** re-read the changed rule and runbook, resolve local links, run `git diff --check`, and list the lesson, its evidence and what remains open in the PR. If there is no durable lesson, explicitly report that and why (for example, a one-off configuration mistake with no general rule). Documentation needs no browser run; it never substitutes for the implementation's required browser evidence.

**Phone Story captions must clear a tall target's actionable control, including explicit bottom-left placement.** On a live Story at **390×844**, a `prefer: 'below'` target too tall for the available viewport anchors its finite highlight and placement to the first enabled control, rather than a viewport-clamped card edge. A press prompt uses its declared action selector instead; a long instruction that still cannot coexist with the control keeps every word in a keyboard-focusable scroll region, and vertical reading keys belong to that region rather than global Story navigation. Keep the original target, its other controls and its content; scroll that same control with fixed-bar and chapter-rail clearance, and restore its scroll-margin styles. A zero-sized clamped highlight must not intercept the target's click. `place: 'bl'` still runs the same bar/target collision avoidance and draws no tail. Recorded-video (`follow: false`) placement remains unchanged. Verify `shared/story/overlay.js` with geometry regressions and a normal browser click at `sample_pick`; exercise `sample_audit` too, inspect both screenshots, and treat any residual overlap or interception as a failure. If scrolling or a click fails, preserve all controls and evidence and report **NOT VERIFIED**—never force the click or hide the obstruction. For reduced motion, check the actual computed style: a shared `.story-defer .story-hl` transition survives the shared `.story-hl` reduced-motion rule, while shared rail motion stops; a stylesheet-token search alone is insufficient. Regression tests are geometry and computed-style checks, not a claim about a real screen reader.

### 11.10 Prove the production artifact in a browser, not only the harness

**Large Story or a real Graph must exercise the production build in a browser context that permits downloads.** The unit tests and dev-server proof stay; they do not replace this check. A harness with hand-tuned host overrides can produce correct screenshots while the deployed container renders a different layout.

1. Start the production artifact you would ship (container or production build). Compare the bundle actually served with the build just made; identify it by commit or artifact digest so no stale container or port can be mistaken for your work.
2. Use a browser context with `acceptDownloads: true`. Download and read one exported story JSON and one imported file, including their names and parsed contents. Claiming export, import or email-file workflow coverage requires those bytes, not a button click or a mocked adapter.
3. When checks must measure an already-running production browser, attach to it (for example Playwright's `connectOverCDP()` at the browser's configured CDP endpoint) instead of launching a second browser. Test keyboard, reset, import and recovery in that instance. Release debugger and network interception before a final unmodified pass.
4. The production check covers the full Story, a real Graph where the app has one, download/import, and the control path that builds or opens them. If this cannot be run, write **production artifact NOT VERIFIED** and name what is missing.

Skip production-only export/import steps that the component does not provide, and identify that as N/A rather than silently dropping the check. Harness coverage still runs against the component's public behavior. Where the relevant mock offers route-check controls, they are ordinary clickable controls supported by that mock—not arrows on approval cards. A long title wraps without clipping or covering the next control. In an app, keyboard opening, honest approval outcome and cleanup remain separate behavioural requirements. A URL assertion alone does not prove any of them.

### 11.11 Review the first-run and returning-user states, not a pre-expanded workspace

For each advanced story-composition feature an app actually exposes (compare, import, pinning or mapping), prove both the no-saved-state and returning-user views. Do not require a feature merely because this section mentions it. **Whether such a tool is collapsed by default, whether a featured quick start stays beside it, and whether saved sets live in a My stories control remain OPEN product decisions for that app unless its approved mock or owner decision already specifies them.** Do not introduce a new disruption, secondary alert or bespoke full-width rail without that decision. Where progressive disclosure is already approved, keep it in the intent workflow, with heading, explicit primary action, blank, cancelled, invalid and saved states, keyboard access and saved work reachable without entering Story.

1. **First run, no saved state:** the visitor sees the intent, the current story through readable evidence and its next action. An advanced workflow does not obscure those controls or an empty-state error.
2. **Disclosure and persistence:** for each feature that has it, open, use, cancel, save and reload. Confirm its actual storage and navigation behavior; do not assume a pinned set exists.
3. **Unhappy paths:** missing or invalid import data, a failed storage or email/file adapter, and a mapping step that receives no data produce a visible error and recovery; they never present empty output as success. A feature absent from the app is N/A; intended compare presentation remains video-only/undecided under §3.8.
4. **Reduced motion:** the default and return visits do not start a decorative story, fly-in, slide-in or protocol animation. Gate every driver explicitly. `useReducedMotion()` only reports the preference: application code must branch on it. `MotionConfig reducedMotion="user"` suppresses applicable Motion transform/layout animations, not arbitrary autoplay, timers, typewriter effects or reveal sequencing. A CSS `prefers-reduced-motion` rule alone cannot stop those JavaScript effects. Reduced motion does not disable a needed static diagram, control, live-result update or text.

**Review vocabulary:** "default gathering", "return visit", "quick intent path", "progressive disclosure" and "nothing moves automatically" describe checks, not already-implemented behavior. None of them silently overrides §1's unchanged-features protection.

### 11.12 A real case starts beside the chat and reaches its decisive controls

Keep §4.5's approved two-column desk from **900px** up. The normative sizing is `shared/agent-run/agent-run.css` and `docs/final-ui-standard/assets/final-ui.css`: the chat uses a flexible clamped basis (mock `clamp(340px, 30vw, 460px)`; current shared value `clamp(380px, 30vw, 470px)`), the evidence flexes. The shared `.work` currently uses `gap: 12px`; the approved mock uses `gap: var(--s-5)` and token-defined page gutters. **Do not replace this with 44/56 columns, fixed global gaps or a new header/confidence-bar rule without an owner decision.** No third case, settings drawer, console lane or workflow tab belongs in this arrangement.

1. At **1440×900**, a real non-empty run shows the chat's latest request, current human question and decisive control in the first viewport. Its chat starts beside the current evidence and the primary response remains in the chat. Measure the actual final decision as well as the decisive control; if the summary itself does not fit, say so precisely rather than claiming the entire conclusion fits.
2. At **1280×800** and **1024×768**, preserve the two-column desk and reading order. Below 900px the chat precedes the evidence (owner, 2026-12-10; the older evidence-first order is withdrawn). The shared desktop `.agentcol` stays sticky with its bounded viewport height; its `.agentcol__dock` stays visible. Keep that geometry; do not rest its availability on a newly invented sticky/fixed rule or an arbitrarily tall empty approval lane. Where the owner-approved full-app mock's `position:fixed` phone override is adopted, test it in that app rather than imposing it on the shared component.
3. Keep the shell header outside the page's stacking contexts. The chat may stack its current beat while the preceding turn recedes beneath it; the beat and composer must not cover the page header.
4. The run's diagram is supporting evidence, not a second workflow or a new third column. Long realistic content may require scrolling the evidence, but not hide the primary question and its controls.

Any new phase lane using CSS Grid shares one row with `grid-area: 1 / 1`; do not reserve its height from an unrelated large phase. Follow the existing canonical component and its tests rather than imposing this pattern on an already-correct flex layout.

**Production browser test:** complete a real non-empty run at all three widths in both themes, including approval and refusal. Check the visible question, decisive control and eventual outcome with `elementFromPoint` and bounding rectangles. A full-viewport screenshot containing only framing or an irrelevant case is a failure, not a pass.

### 11.13 Keep the transcript scrollable beside an in-flow or owner-approved docked composer

The canonical transcript is the labelled, focusable native `.agentcol__scroll` region, with `.agentcol__body` as its flex wrapper and `.agentcol__dock` / `.dock` as the ending dock. Reuse those contracts. Do not invent a third-party `ScrollArea` component or add a dependency: default to native scroll behavior. Only a quiet, system-style scrollbar belongs here, not constant decorative chrome or a paper-roll thumb.

- `.agentcol` retains its flex-column and viewport-boundary rules from the canonical stylesheet. `.agentcol__scroll` uses `flex: 1 1 auto; min-height: 0; overflow-y: auto`, so it owns the space the header and dock do not use. Equivalent CSS Grid tracks use `minmax(0, 1fr)` when appropriate. **Never cap a scroller with `max-height: 0`**; a candidate CSS rule does not pass merely because its selector appears in a test.
- The canonical mock's `.dock` uses `position: sticky; bottom: 0`; the shared `.agentcol__dock` remains in flow below the bounded, scrolling transcript. Preserve the behavior of the component actually used. A fixed dock, a sticky dock or a column with a stacking/containment context can have a different specific bug; the position property alone neither establishes nor disproves correctness. Prove whichever approved approach is used with measured geometry and screenshot inspection.
- Keyboard focus/Home/End and screen-reader navigation retain their native scroll behavior. Associate concise instructions through `aria-describedby`; visually hidden instructions supplement, rather than pretend to be, visible on-screen help. Any exact prompt must match the shared component's copy; when it includes help text, require "latest question and controls stay at the bottom". Announce meaningful run/phase transitions only in their intended live region, not the scrollbar or decorative timer.
- An overlay escaping the column belongs in an owner-defined portal/root. `data-shell-safe-top` is a possible host contract, not permission to invent one without reading its owner.

Measure `scrollHeight`, `clientHeight`, `scrollTop` and dock/composer rectangles before and after sending, during a long run, after keyboard/assistive-focus travel and at **320×568**, **375×812** and **1024×768**. A focused offscreen control is not a passing test. Check the unmodified production bundle in Mock; do not ship a harness made to expose intermediate states.

### 11.14 Slideshow layout needs geometry and element-at-point checks in Story

A responsive approval diagram cannot be governed by a cover-the-whole-page class or by a caption-only screenshot. Write a measurable contract from the app's approved story/video record: verify a two-column presentation at **1440×900**, one column at **768×1024**, and **Narration first, diagram second** at **375×812** where that record specifies them. Otherwise preserve the approved layout and record any proposed change as **OPEN**, not a silent new standard. Where a two-column grid is approved, sizing such as `grid-template-columns: minmax(0, 40%) minmax(0, 1fr); gap: 24px` lets both narration and figure fit their container. Constrain the text and let the figure use the remaining space rather than overflowing a wrapper. CSS Grid is an implementation option, not permission to rewrite correct existing layout.

**No cover layout** with canvas-like dimension trimming, and no desktop downscale of the phone layout. Long names and content wrap before horizontal scrolling; clipped text is not an acceptable privacy decision. App-specific evidence proportions and any four-column domain state stay in the app's approved record; they do not determine a generic slideshow layout.

For each approved presenter sequence, run at **1440×900**, **1440×1000**, **900×1200**, **768×1024** and **375×812**, including its required handoffs, diagram focus changes and explicit Replay. Preserve the intended transition; do not substitute an incidental lateral slide. Read the full-page screenshots, not only crops of the caption. In Story mode also assert with `elementFromPoint` that the target box is topmost after a spotlight or resize; short and tall rectangles have different cover geometry in viewport-normalised box mapping.

**App-specific traversal is OPEN, not a fleet rule:** a scene such as a named-entity Property Details, its three relation hops, a four-column state or a specific total such as **17 hops** belongs in the owning app's approved story/video record. Preserve that record without silently shortening the film; a `from-hop N` diagnostic does not establish its full traversal. Keep its own breakpoints, loop-size convention and figure-stage viewport bound alongside §3.8 and §6a. **320–599px** remains stacked/tight as its approved record requires; do not infer the phone layout from this responsive narrative surface alone.

**Evidence boundary:** unit tests, viewport screenshots and `elementFromPoint` prove CSS/JS geometry; they do not prove a real screen reader's reading order or a real user's subjective experience. Say which was measured.

### 11.15 A validation tool measures its domain, not the presenter surface

- **axe** can expose semantic and some contrast findings. It cannot prove Readiness, a safe color plan, matching source references, truthful now-lines, a fully visible active node, or an intact domain workflow. Those need source-aware checks and browser observations.
- Contrast checks measure the actual **overlay/backdrop pairs**, not merely the page's semantic tokens. Do not exempt "presentation only" dialogs or e2e-only branches with full axe violations and no explanation; describe a false positive precisely, with any applicable limitation. A `scroll-behavior: smooth` override alone is not a violation explaining exemption.
- Keyboard opening, focus, loading, error display, empowered lab changes and revalidation stay native tests. `axe` says nothing about whether a workflow ran or recovered correctly.
- If a harness cannot measure Story slides, that is **NOT VERIFIED**, not zero violations.

### 11.16 An unreachable branch is not a passing verification claim

Record route, actual `HTTP status`, host commit/artifact, browser and viewport, how overlays were dismissed, scripts and selectors used, what was clicked and what was blocked. Say whether you inspected content, pixels, DOM geometry or source only. Distinguish "served", "changed control", "final state", "partial stage reached" and "full stage verified".

A route that was an error, about:blank, blank, blocked before the relevant content rendered, or showed only framing keeps coverage **OPEN**; the contrast result is separate. Do not clear the blank viewport, reduce its opacity for privacy, ban its inclusion in the required screenshots, or turn an unrelated empty-state screenshot into confirmation that a real case completed. Inspect the actual picture and report the blocker. Dead links, hidden selectors and stale ports cannot be reported as clicks that arrived.

### 11.17 Make review evidence reproducible and portable

The PR or conversion record carries the exact commands, routes, browser widths/themes, artifact tested, test counts and limitations. Avoid computer-specific control scripts, a specific desktop browser-user-data path, Chrome profile coupling, absolute host paths, hardcoded ports or requiring an interactive browser for a headless CI driver. Use `CI=true npm run build` for reproducibility and keep the production-artifact and download/import tests portable.

An independent reviewer follows those instructions against the source and artifact, rather than accepting screenshots, unreachable-stage assertions or builder claims as proof. Where the requested visual sequence or full workflow cannot be run, the report says what is missing and does not promote the branch to acceptance. Any new durable lesson returns to this standard through §11.9, not only to the component's README.

### 11.18 Scope the Motion pin to animation users; a no-animation lab does not import it

**The dependency rule follows the actual dependency graph.** A lab with diagram-kit controls but no vendored `diagram-kit/animation/` and no `motion` or `framer-motion` import is not an animation user. `agent-run/TopologyView.jsx` can be present only because another vendored diagram-kit file imports it: read the complete import graph before adding a package or an import. An unused `motion` dependency and an import whose sole purpose is to satisfy a checker both violate minimum-code and dependency-vetting rules.

Current `scripts/check-motion-version.mjs`'s opening comment says it checks users of shared arrow animation, but `packageProblems()` also requires `motion` exactly at version 14.14.0 when no such use exists. For a lab proven not to use animation, this error is a checker limitation with a `main` baseline, not permission to add Motion or label the suite green. **The correction belongs in that checker and its tests, separate from the lab's UI PR (OPEN): skip only the unconditional version/lockfile requirement for proven non-users; still reject `framer-motion` and any forbidden Motion import.** Under a workspace root's unified lockfile, specify directly which workspace Motion is required in, rather than in every discovered package. Run the regression with a no-`motion`, no-animation workspace and a second Motion-consuming workspace; test a forbidden import in both.

cimd-LAB PR #47 removed its unused Motion dependency and documented this error as expected red. Its no-animation claim is builder-reported source evidence; this section does not accept the PR or make it a canonical lab until its review and merge.

### 11.19 Audit the composed CSS cascade, particularly text in filled diagram boxes

**A shared rule can be correct in its own surface box but unreadable after a lab adds a different fill.** After V1 vendoring, compute the resolved foreground/background pair of every node type in both themes. A shared `.dg-node span { color: var(--text-body) }` can override a filled lab node's inherited `--on-box`, leaving body-text dark blue on a dark diagram box. Lab repair scopes `--on-box` to each filled node variant (for example `.dg-node.dg-blue span`), retains the surface-box rule on surface boxes, and enforces the 13px floor. Never change the vendored shared file to compensate for one lab's fill style.

Include the heading, sub-lines and Passport content, the shared top-menu plus lab content, zero/empty states and small phone widths in the cascade audit. Use computed colors rather than reading one selector, then inspect the actual screenshot. Newly found defects in lab-owned CSS stay in the conversion; a defect in the shared component needs a separate canonical fix and re-vendor.

This is verified only for the changed cimd app: at 375×812 light, axe measured foreground `#263746` on `#12538d` (1.54:1), with 12px sub-line text. Its lab-only `--on-box`/13px repair and subsequent 375/900/1280/1600 light-and-dark walks are builder-reported in cimd PR #47. They do not establish fleet-wide visual approval.

### 11.20 Re-run axe after changing host markup; do not encode a tabpanel role on an unsupported element

**Vendored controls require auditing the surrounding lab's accessibility too.** Check ARIA allowed roles, nested landmarks and content outside a landmark as well as contrast. `axe` reported `aria-allowed-role` on cimd's `<main role="tabpanel">` and `region` failures for its mode line and tagline. Removing the unsupported role on that element while retaining the existing `aria-controls`/`aria-labelledby` id relationships, and grouping the stray text in a labelled `role="region"` sibling before the `<main>`, is a lab-specific minimal repair—not a new global tab-panel markup requirement.

When restoring a landmark, do not put `<main>` inside another `main` landmark: axe next reported `landmark-main-is-top-level` for that first attempt. Where an existing `main` must remain panel content, preserve that boundary or use a non-landmark wrapper with `aria-labelledby`; the application-specific page wrapper and ARIA tab pattern determine the supported alternative. **Removing the unsupported role clears the invalid HTML-ARIA combination, but id references alone do not constitute the APG tab pattern.** If the controls remain tabs, provide `role="tabpanel"` on a supported element, preserving `tablist` / `tab` and the complete keyboard and selection behaviour; otherwise use the navigation semantics already used by the application. Read the application and `shared/top-menu`'s actual roles before selecting one rather than importing cimd's structure.

Update tests to assert the supported semantic structure, not merely to erase the failing assertion. Verify keyboard selection, the panel's accessible label, dark/light contrast and all required widths in a browser. Unit tests alone do not prove assistive-technology compatibility. If the lab's browser walk and screenshots cannot be produced, mark it **visual check NOT DONE** instead of inferring success from green DOM tests. Source, test and CI evidence for the cimd repair are in PR #47; independent whole-app visual acceptance remains pending.

### 11.21 Distinguish squash-merged history from a real lab edit before treating DIVERGED as blocked

An old shared version that is absent from `main`'s current file history may still exist in a side branch before a squash merge. A lab holding its bytes is BEHIND, not a lab that edited the vendored copy. Use the complete version lookup in §6b item 2 and preserve the reported diagnostic when the copies disagree by intent. A real `lanes.js` or agent-run lab edit remains an owner decision; a correctly classified BEHIND file is simply re-vendored after the normal shared-kit review and PR.

For example, observability-run-LAB's mode-modal matched shared v1 from `feat/mode-modal-shared`, not the squash-merged later copy on `main`. This does not clear that lab of genuine agent-run divergences. Caller-side fixes (running a drift script from the wrong root) and under-diagnosed errors are separate failures from this comparison rule; correlate raw stdout and the exit code before making a claim from an external command.

Before relying on `scripts/fleet-drift.mjs` for unattended classification, add the `--all --find-object` side-branch case to its history lookup and regression tests. Its current `parseHistory()` compares blob versions from the chosen shared ref; `--all --find-object` iterates individual matches separately. For hand classification or review, keep the blob/commit evidence in the conversion record rather than relying on a red/green summary.
