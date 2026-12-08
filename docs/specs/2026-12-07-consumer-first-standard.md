# Consumer-first agent: the UI standard (criterion 29)

> **SUPERSEDED 2026-12-07 by `2026-12-07-console-first-standard.md`.** Do not build from this page.

**Status:** agreed 2026-12-07 (owner). Standard only: the shared kit does not have it yet (kit round 6), and no lab is held to it until that round merges and the lab re-vendors it.
**Owner:** curtismu7. **Extends:** the final UI standard, `docs/specs/2026-11-29-final-ui-standard.md`, as its criterion 29. Criteria 1 to 28 still apply, including the Agent + Evidence conversion (24 to 26) and the one top menu (28).
**Console amendment:** `docs/specs/2026-12-08-agent-decision-console.md` supersedes the later four-column/diagram-led Console interpretation with Agent + Decision primary and collapsed supporting evidence. It does not remove the retained Classic consumer view or change full Details.
**Reference build:** curtismu7/pingair-agent-governance-LAB **#101** (draft, all checks green; it stays open as the reference and is closed when that lab's wave PR lands). **Builder handoff:** `docs/HANDOFF-2026-12-07-consumer-agent-ui.md`.

## 1. What changes, and what does not

Our demos are for consumers, so the agent must look like the assistants they use (ChatGPT, Gemini, Muse). The page now opens on a clean consumer view. The Agent + Evidence page we already built becomes the **details page**: one click away, on the same conversation and the same run, and **unchanged** (criteria 24 to 28).

| View | What the visitor sees | Opens with |
|---|---|---|
| **Site** (the default) | The lab's own small home page for its brand (nav, a hero, two or three cards), with the agent docked in a **corner panel** (a launcher when closed) | the page load |
| **Full page** | The same agent, full width, no evidence | the panel's **Expand** |
| **Details** | Today's Agent + Evidence page: five views, step detail, Run file, every criterion 24 to 28 | **Show details** |

**Consumer view** on the details page goes back to the view the visitor came from. **Back to site** goes from the full page to the site.

## 2. The rules (each is a check; paste evidence in the PR)

**29.1 One agent.** One `AgentColumn` element serves all three views, with one conversation and one run state. Switching views never re-runs, never re-mounts the run state and never loses the conversation (test: switch site → full → details → back, same turns, no new run POST). There is never a second agent component.

**29.2 Opens consumer-first.** The page opens on the site. `?full=1` opens the full page and `?details=1` the details. The tab remembers the visitor's last view (sessionStorage, keyed by the lab id). A lab may set its build-time default with `VITE_START_VIEW` (the test config sets `details`, so suites that test the details page keep working).

**29.3 One header.** Every view uses the lab's one `ShellBar` (criterion 28). There is no second bar and no second theme control: light and dark come from the **View** menu, and the site, panel, full page and details page all follow it. On the consumer views the bar's `nav` is the site's nav. Show details / Consumer view is the bar's **one allowlisted extra** (`{ node, sheet }`, so it stays reachable below 600px). It is a neutral control, never red (criterion 28). Where a lab's bar is already full at 1280px, the extra may sit in the evidence header instead, until the lab moves to `ShellBar`.

**29.4 The site is data.** The site's content is the lab's `site` object (`web/src/site.js`): `nav`, `hero`, two or three `cards`, optional trips strip, and fine print. Every button on it sends a prompt that is **verbatim in the lab's What to type list**; a missing prompt hides its button. Names come from `shared/brand` through the lab's cast (PingAir, flights `PGA###`, never "Ping Air"). Any price or account figure says "made up for this lab". One shared `SiteHome` draws every lab's site.

**29.5 The corner panel.** It sits below the header (`height: min(680px, 100dvh - 104px)`, so the bar's controls stay visible at 734px high), and is full screen below 600px with its close button reachable. Closing it leaves a launcher that reopens it with the conversation. It traps no wheel or pointer events, so the page-scroll gesture (criterion 27) works over it.

**29.6 A consumer turn.** In the consumer views, a turn is the visitor's bubble and the agent's plain answer:
- The agent's avatar is the official **Ping mark** (`branding/ping-logo.png`, via `PingSpinner`). While that turn works it **dances**, with "Working on it…" (criterion 21's existing state). It is still when idle and still under reduced motion.
- The answer waits until the run has been revealed (`useRevealedHops`), then appears.
- No outcome tag, Now/Done line, narrowed tag, "N steps hidden" note or See evidence link in the consumer views. The answer's own words say what happened (for example "economy instead of business"), so nothing is silent.
- A lab-owned reply card (the turn's `extra` / `renderTurn`, build plan Q4) still renders.
- The details page keeps all of these, as criteria 24 to 26 say.

**29.7 Show each step starts off everywhere.** This replaces criterion 25's "on where there is no evidence column". The visitor's own choice is remembered per lab. Story and takes still turn it on while they run. With it on, the steps appear **inside** the reply (`TurnSteps` at the top of the turn body), never after it.

**29.8 Greeting.** Before the first message, the consumer views show a greeting by the persona's first name and three suggestions from the lab's prompts (hand-offs excluded). Each suggestion sends. The details page keeps the lab's own starter (presenter step, empty pack, fare hints).

**29.9 Keep the chat on reload.** A reload restores the conversation as **shown text only**: what was said, the reply text, status, outcome word and use-case id. Never a run, hop, token, header or request (test with a JWT-shaped string). Capped at 30 turns and 32 KB, cleaned field by field on load. In **Mock**, the last restored turn is rebuilt once **in place** (same turn, no new turn, no phone), so the details page has its evidence. In **Real**, nothing re-runs (it would act again), and a hold or a working turn is never restored. **Start over** clears the stored chat as well as the server-side history (criterion 25).

**29.10 Control panel slot.** The planned panel for result-changing controls (build plan P5) sits in the agent column's dock, **above the suggestion chips and the composer**. It travels with the chat into the corner panel, the full page and the pop-out. Start over never resets it. Kit round 6 leaves the slot and builds no controls.

**29.11 The details page is unchanged.** Criteria 20 (Full screen reaches every evidence view), 24 to 26 (agent column, Show each step, Start over, the evidence column as exactly the five shared views) and 27 to 28 hold there as written.

## 3. One change, one file (owner, 2026-12-07)

The owner may change this UI tomorrow. Every part of the consumer look lives in **one shared file**. A change is one edit there, then a mechanical re-vendor of that folder into every lab (`node scripts/revendor-all.mjs`, checked with `node scripts/fleet-drift.mjs --json`), with no lab code changed. If a change ever needs edits in several labs, the shared component is missing a prop: fix that first.

**Reuse, never rebuild:**

| Need | The one place it lives |
|---|---|
| Header, nav, theme (View menu), the view switch | `shared/top-menu` `ShellBar` / `TopMenu` |
| The agent, turns, Start over, Show each step, float, pop-out, Now line, smart scroll | `shared/agent-run` `AgentColumn`, `AgentRunLayout` |
| "Is the run still revealing?" | `shared/agent-run` `useRevealedHops` |
| The dancing Ping mark | `shared/agent-run` `PingSpinner.jsx`, `ping-spinner.css` |
| Steps inside a reply | `shared/agent-run` `TurnSteps` |
| Brand names | `shared/brand` |
| Mode notice, sign-in, approval phone | `shared/mode-modal`, `shared/signin-dialog`, `shared/phone` |
| Colours, type, radius, spacing | the tokens in `shared/standalone-ui.css` (`--fs-*`, `--r-*`, `--s-*`, colour tokens) |

**New in kit round 6 (all in `shared/agent-run`, one pin file):**

| If the owner changes … | Edit only |
|---|---|
| bubbles, spacing, avatar size, panel size and place, launcher | `consumer.css` |
| the site's layout | `SiteHome.jsx` (markup) and `consumer.css` (look) |
| the greeting and the three suggestions | `ConsumerStarter.jsx` |
| a turn while working, or with the steps off | `AgentColumn.jsx` (`DefaultTurn`) |
| how the views fit together, the view switch | `ConsumerViews.jsx` |
| which view opens, the view memory | `useStartView.js` |
| what a reload keeps, the Mock rebuild | `chatResume.js`, `useChatResume.js` |
| when a turn is working, what a custom turn is given | `AgentColumn.jsx` (`renderTurn(t, { showSteps, thinking, stepsNode, mark })`) |
| what one lab's site says | that lab's `web/src/site.js` (the only per-lab file) |

**A lab holds data only:** its `site.js`, cast, brand and prompts, plus **one** `<ConsumerViews>` element in `App.jsx` that passes its agent, its details page and a Mock `rebuild` handler. It never composes the views, stores the chat, or decides when a turn is working or which steps show. It has no consumer JSX or CSS, no selector starting `.ca`, `.site`, `.agentcol`, `.turn`, `.composer`, `.shell-bar` or `.top-menu`, and no edited copy of a shared file. The shared ui-patterns check enforces this (including a lab `data-view` wrapper or a direct `saveChat`, `useStartView` or `SiteHome` call outside the kit), and so do the folder pins. **Proof before rollout:** kit round 6 is accepted only when a change to `consumer.css`, `ConsumerStarter.jsx` and `ConsumerViews.jsx`, re-vendored into the three first labs, changes no lab file outside the vendored folder. Colours, sizes and motion are tokens only; a hex value or literal size in a consumer rule is a defect. Before type, radius or spacing can change in one place, the shared sheets must use tokens for them (readiness audit 2026-12-07: about 150 literal values in the kit CSS; kit round 6 converts them first).

## 4. Out of scope here

- **Polaris writing the agent's reply in Real.** Separate spec: pingair-agent-governance-LAB #103 (owner answers 2026-12-07: tool errors included; template plus the reason in evidence on a guard failure; Polaris off for takes; the byline on the details page only).
- The P5 controls themselves (29.10 only reserves the slot).
- Any change to the evidence views.

## 5. Owner decisions this standard encodes (2026-12-07, binding)

1. Clean consumer view first; Show details reveals today's Agent + Evidence page, unchanged, on the same run.
2. One agent, not two ("we do not have 2 agent code to maintain").
3. Show each step and Start over live in the consumer agent too.
4. The consumer agent has dark mode, and the details page follows it (one theme setting).
5. The red dancing Ping mark is the assistant.
6. A reload keeps the conversation; the details page never makes the visitor run it again.
7. The site with a corner panel is the default ("build mock of the combined, but keep what we already built"); Expand gives the full page.
8. Reusable components only: one change, one file.
9. This is the "light UI update" the build plan's hold waited for (P0).
10. The P5 control panel goes in the agent dock above the chips and composer (option 1).
11. Rollout: the three labs that finished the sweep (poppy-demo, hitl-mfa-lab, pingair-agent-governance) move together first. Every other lab gets this inside its own Agent + Evidence wave PR, from the same kit commit.
12. Every lab gets a site.
13. #101 stays as the reference and is closed when pingair's wave PR lands.
