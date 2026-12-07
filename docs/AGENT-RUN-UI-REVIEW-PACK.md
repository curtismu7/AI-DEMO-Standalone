# Agent run UI: review pack

> **Superseded in part (2026-12-02):** this document calls the approval lab (hitl-mfa-lab) a "runner". That is no longer the rule: any lab with an agent is a chat, and a hold waits inside the chat (standard criterion 21; `AGENT-RUN-ADOPTION-GUIDE.md` section 8). One Run button is only for a tester or tool with no agent.

**For:** a reviewing agent (UI, accessibility, standards). **Date:** 2026-11-29. **Owner:** curtismu7.
**Job:** read what was added for the agent-run UI, compare it with the other UI standards listed in section 1, and report conflicts, gaps and defects. Report findings with file and line; do not edit the canonical folders (they are byte-pinned copies, change them in `shared/` and re-vendor).

## 1. Read these first (the standards to compare against)

| Document | What it is | Where |
|---|---|---|
| **The agent-run UI standard** (Mock E v2) | the page the owner approved: two columns, four views, amendments 1 to 3 | `docs/ui-audit-2026-11-27/UI-STANDARD.md` |
| Standalone UI patterns (P1 to P11, H, T, A, J, V, M, C, B rules) | the per-page checker's rules, enforced on some labs | `shared/STANDALONE-UI-PATTERNS.md`, checker `scripts/check-ui-patterns.mjs`, enforced list `scripts/ui-pattern-converted.txt` |
| Standalone rulebook (rules 1 to 28+) | demo family rules: shell, Mock and Real banner, JSON pane (rule 24), diagrams (rules 5 and 17), docker, naming | `~/Development/STANDALONE-RULES.md` |
| Header standard, help dialog, phone, floating dialog | shared chrome the agent-run page sits inside | `shared/header-standard-mock.html`, `shared/help-dialog/`, `shared/phone/`, `shared/floating-dialog/`, `shared/top-menu/` |
| Adoption guide (how a lab converts, traps, checklist) | section 18 = lessons from the first real conversions | `docs/AGENT-RUN-ADOPTION-GUIDE.md` |
| Rollout plan (which labs, in what order) | cohorts A to D | `docs/ui-audit-2026-11-27/AGENT-TAB-ROLLOUT-PLAN.md` |
| Canonical amendments spec (acceptance criteria and unhappy paths for the shared components) | | `docs/specs/2026-11-28-agent-run-canonical-amendments.md` |
| Each lab's own CLAUDE.md "Colour", "Diagrams", "Panels" rules | per-lab overrides that collide with the shared look (section 6) | `standalone/<lab>/CLAUDE.md` |
| WCAG 2.2 AA | the accessibility bar | external |

Web link for the main one: https://github.com/curtismu7/AI-DEMO-Standalone/blob/main/docs/ui-audit-2026-11-27/UI-STANDARD.md

## 2. Where the code is

- Canonical components: `shared/agent-run/` (README there lists every file) and `shared/evidence/`. Tests: `shared/agent-run/agent-run.test.jsx` (143), `shared/evidence/evidence.test.jsx`. Pin: `shared/agent-run/agent-run.sha256`.
- Runnable reference pages (no engine needed): `agent-ui-mocks/web/` (`npm install && npm run dev`, then `/#1` chat lab, `/#2` runner lab).
- Converted labs (each vendors `agent-run/` and `evidence/` byte for byte and adds thin adapters):
  - customer-agent-LAB, chat pattern, merged (PR 61): `web/src/components/AgentColumn.jsx`, `EvidenceColumn.jsx`, `Turn.jsx`, `App.jsx`.
  - hitl-mfa-lab-LAB, runner pattern with a hold, merged (PR 83): `web/src/AgentRunTab.jsx`.
  - privilege-gateway-client-LAB, chat pattern, DRAFT (PR 33, branch `feat/agent-run-tab`): `web/src/AgentRunTab.jsx`, `AgentTurn.jsx`, `agentRun.js`.

## 3. What was added

### 3.1 Components (shared, vendored)
1. **`AgentRunLayout`**: the two-column frame (agent left, evidence right), stacks below 900 px.
2. **`AgentColumn`**: header with a status word tag, the **Now line**, starter or turns, a footer (chips, or the lab's own note), the **prompt picker**, the composer. Slots: `renderTurn`, `foot`, `chips`, `picker`, `composer` (`kind: "chat"` or `"run"`).
3. **`EvidenceColumn`**: verdict banner, four view chips (Sequence, Movie reel, Topology, Tokens), the step detail, a one-row reel strip under every view except Movie reel, Replay, Save run (JSON), Show all steps. Slots: `viewContent`, `lead`, `replace`, `children`, `headerExtra`.
4. **`useRevealedHops`**: paces a finished run's hops one at a time (650 ms). `animate: false` shows a re-shown run at once; `holds: "terminal"` makes a simulated hold the end of the run; `skip` hops are not paced; `skip()` shows the rest.
5. **`TopologyView`** (diagram-kit, drawn from hops), **`TokensView`** (through the shared JsonPane), **`PingSpinner`** (dancing Ping mark), **`CopyButton`**, **`nowLine.js`**, **`governance.js`**, **`runFile.js`**, **`smartScroll.js`**, **`tryNext.js`**.
6. `shared/evidence/SequenceView` gained `castHops` (lanes drawn from the whole run so nothing shifts) and `actorStrip={false}`.

### 3.2 Behaviours (every agent gets these; a lab only feeds data)
1. Up and Down arrows in the input walk earlier prompts; Down past the newest restores the draft.
2. A drop-down of possible prompts (`composer.suggestions`) that **fills** the box, never sends.
3. The prompt **picker** (`picker`): a native select with groups ("Runs here", "Opens its own app"); a mouse or touch choice sends at once; with the arrow keys it only browses, Enter sends, Escape cancels (WCAG 3.2.2); disabled while busy; a used prompt reads "· tried".
4. The dancing Ping mark while the agent works and while the run is still arriving.
5. The **Now line**: one sentence read from the newest hop; only held, done and stopped are announced.
6. **Smart scroll**: new turns follow only at the newest end; otherwise a "Jump to latest" pill on the dock.
7. Try-next chips (used prompts drop out, "Show all (N tried)").
8. Copy button on every reply; **governance line** under a reply that claims only what the hops show.
9. Busy means busy: Send, Run and chips are off while the agent works (no double run).
10. An accessible disabled Send or Run (`aria-disabled` plus `aria-describedby` with the reason, stays focusable).
11. **Verdict banner**: PERMIT, DENY and HOLD map to ALLOWED, REFUSED, WAITING FOR APPROVAL. An unknown outcome shows its own word on a neutral card, never ALLOWED. Test id `verdict-banner` (the step detail owns `decision`).
12. **Evidence starter** (amendment 1): before the first run a card shows the cast and each view shows one line about what draws there.
13. **No replay of a finished run**; a hold is shown but unanswerable when `holds: "terminal"`; Replay and Save appear when the run is complete and say why they are unavailable until then.
14. The step detail, Replay and Save, and the spoiler rule: nothing that gives the outcome is shown before the reveal finishes.

### 3.3 Layout and CSS
- **Tall column** (amendment 3): at 900 px and wider `.agentcol` is `height: max(840px, calc(200vh - 392px))`, not sticky; the transcript scrolls inside; the **dock** (foot or note, picker, composer) is one block `position: sticky; bottom: 0`, so nothing can cover another. Below 900 px the column sizes to content.
- Quiet look in the evidence column: soft tint for pressed chips and `.primary` (`--accent-soft`), plus an inset bar so "pressed" is not colour alone; one solid primary on the page (the agent column's Send or Run); muted lane colours; dark theme values for the Topology `--xy-*` tokens.
- `agent-run.css` is tokens only and must load **after** `standalone-ui.css` and **before** the lab's own CSS; a lab's own `.agentcol`, `.evcol`, `.turn`, `.composer` rules must be deleted.

### 3.4 Checks that now know about it
- `scripts/check-ui-patterns.mjs`: `agent-run` joined `VENDORED_DIRS` (P10 had judged the soft-tint chips as the lab's own CSS and failed enforced pages). Test: `test/ui-patterns-agent-run-vendored.test.mjs`.
- Per-lab pin tests (`agent-run.pin.test.js`), per-lab "AR1" tests (the lab's CSS declares no selector `agent-run.css` owns), and per-lab repo scans that had to learn `agent-run` is vendored.

## 4. What each lab decided (deviations on purpose)
- **customer-agent-LAB**: keeps its own Topology and Tokens views (viewContent), hand-off cards, Quick Config. The Movie reel strip stays under every view even when its Quick Config sets reel Off (open question).
- **hitl-mfa-lab-LAB**: runner pattern; the hold pauses inside the turn and the lab's own human-beat endpoints answer it.
- **privilege-gateway-client-LAB** (draft): the lab paints every button Ping Red unless excluded, so `:not(.agentcol *):not(.evcol *)` was added and inside its calm tabs the shared Send is **ink**; the lab's own Diagram and Tokens panels fill Topology and Tokens; the evidence column is drawn only while its tab is on show so no test id exists twice; a Real run's governance line says "Inferred by this lab", never "Ping checked".

## 5. Verification that exists
Vitest per package (canonical 143 + 38; labs 450 to 575), Playwright passes in a real browser (live reveal, no replay, hold, refusal, 1440, 1280, 375 px, light and dark, Presenter), a five-lens independent review per conversion with adversarial verification, mutation checks of new tests, CI on each repo. **Not verified anywhere:** Real mode against a tenant, a real screen reader, Windows or Linux Chromium arrow-key behaviour of the picker (unit tested only), the Air runner.

## 6. Known tensions and gaps (start your review here)
1. **P10 versus the soft tint**: the checker requires a primary's background to be `--accent-gradient`; the owner's standard says the evidence column's pressed chips and `.primary` use `--accent-soft`. Resolved only by exempting the whole vendored folder. Is exemption right, or should the rule know the `.evcol` scope?
2. **Lab-wide red-button rules versus the quiet look** (privilege-gateway-client's "every button is Ping Red", its CLAUDE.md "red is only Sign in"): a per-lab exclusion list was needed. Other labs may hide the same collision.
3. **`.step-num` badge** is not styled in canonical CSS; each lab copies the rule from customer-agent-LAB. Should it move into `agent-run.css`?
4. **`governanceOf`** says "Ping checked this run" when every check hop has `mock === false`, which over-claims for a lab whose Real policy hop is `basis: "inferred"`. Proposed canonical fix: read `hop.basis`. A lab currently post-processes.
5. **Composer**: single line only (Enter sends); no multi-line, no disabled state for `kind: "chat"` (a lab omits the composer instead).
6. **Logo path**: `PingSpinner` defaults to the absolute `/branding/ping-logo.png`; behind the lab-proxy a shared `lab=` cookie can route a bare path to another lab. The header spinner in `EvidenceColumn` cannot take a prefix.
7. **Per-lab scans** (repo scan, diagrams "nothing hand-built" scan, UI-pattern allowlist) each needed their own `agent-run` exemption, three times. A canonical list would remove that repeated work.
8. **Enforced page rename**: privilege-gateway-client-LAB's enforced page `evidence-tabs` becomes `agent-evidence-tabs` in `scripts/ui-pattern-converted.txt` when its pin lands.
9. **Shared SequenceView label overlap** at narrow evidence widths ("Lab server" and "Privilege gateway" lanes touch). Seen in a screenshot; not investigated.
10. **Verdict announcement**: the lab's verdict card is a live region that mounts late on the Agent run tab; a separate always-mounted status line was added in privilege-gateway-client. Is that the pattern every lab should use, or should the shared column own an announcer?
11. **Movie reel strip** shows under every view regardless of a lab's reel setting. **Topology and Tokens**: two labs keep their own, which is two sources for the same view.
12. **Walkthrough controls**: the older Simulate, Pause, Prev, Next, Speed bar does not exist inside the Agent run tab of a lab that had it; the shared reveal has Replay and Show all steps only.

## 7. How to run it
- Mocks: `cd agent-ui-mocks/web && npm install && npm run dev`.
- Canonical tests: `cd agent-ui-mocks/web && npx vitest run` (vendored copies, byte-identical to `shared/`).
- A lab: `PORT=<free> IDP=mock ALLOW_MOCK_SIGNIN=1 npm start` after `npm run build`; labs use hostname URLs through the lab-proxy (`https://local.ping-devops.com:8443/<lab>/`), never raw loopback, when handing a URL to a person.
- Checker: `node scripts/check-ui-patterns.mjs --root standalone --app <lab> --verbose` (or a lab's `e2e/ui-patterns.sh`).
- Heavy runs belong on the MacBook Air (`air-test`); it was unreachable during this work, so tests ran locally with `nice`.

## 8. What to report back
For each finding: the standard or rule it conflicts with (quote it), the file and line, a concrete failing scenario, and a suggested change **in the canonical file** (never in a lab's vendored copy). Mark each: defect, standards conflict, gap, or question for the owner. Say what you could not check.
