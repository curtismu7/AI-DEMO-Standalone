# The lab UI standard: start here

> **The standard (owner, 2026-12-08): two UIs.** Every lab opens on the **Console**; **Show details** opens **Agent + Evidence**. Read `docs/specs/2026-12-08-console-then-details.md`. It wins over anything older here or elsewhere. Before the first run the diagram shows the lab's default diagram, never a large blank box. **First screen (owner, 2026-12-09):** on first load and after Reset the whole chat prompt box and **Send** are visible without scrolling. Bigger actor boxes use the full diagram width, the diagram section is as short as it can be, and the one-line explanation sits directly under the title, above the four steps. Rules and checks: `docs/specs/2026-12-08-console-then-details.md`, "Diagram size and layout".
>
> **All features everywhere (owner, 2026-12-12):** every agent app also implements `docs/specs/2026-12-12-complete-console-evidence-standard.md`. This covers the four-column Console and grouped prompts with a separate **i**, multiline Enter/Shift+Enter composer, shared-run Story and full Diagram, selected-hop explanations and truthful returned-record meaning, complete floating/pop-out evidence, executable full-Diagram prompts, arrow-only Simulate and grey-prompt/light-orange-response styling. These are required surfaces, not optional A2A decorations. Use the app's own actors and returned facts: an app with no tokens, delegation or before/after object says so rather than inventing evidence.
>
> **Updated handoff ready (owner, 2026-12-12):** use `docs/HANDOFF-2026-12-12-complete-agent-app-ui.md` from `AI-DEMO-Standalone` `main`. It is self-contained, versioned and supersedes both the previous halt and the A2A-specific reusable migration. Each lab still requires its own worktree/spec/tests/browser evidence, exact-diff review and explicit owner authorization to publish, merge or deploy. Current-kit feature gaps must be reported or fixed in a separate shared change—not patched into suppliers.

## What Show details looks like (Agent + Evidence)

![Agent + Evidence reference](final-ui-standard/agent-evidence-reference.png)

- **All five views, always, in this order:** Sequence, Movie reel, Topology, Tokens, Flow. Do not pass a `views` prop to `EvidenceColumn`.
- **The decision card** (outcome word and reason) sits above the view tabs, and each step's Decision is in its detail.
- **Reference:** Poppy's **Show details** page (the picture above), plus the intro line, mode badge and explainer card.
- **Agent : Evidence = 1:2 on desktop** (owner, 2026-12-10). Agent's measured default is one third of the usable content width after the gap; Evidence takes the rest. Existing saved widths still win, Reset restores the ratio, and the 320px small-desktop minimum and 760px wide-screen maximum are intentional exceptions. Ordinary docked Agent is `min(760px, available viewport height)` tall, with a separate scrolling transcript and a visible composer. Keep float/pop-out, Console geometry and narrow-screen single-column behavior unchanged. Canonical implementation: `shared/agent-run/AgentRunLayout.jsx`, `useAgentPlacement.js` and `agent-run.css`; spec: `docs/specs/2026-12-10-agent-evidence-one-two.md`.
- **Sign-in belongs in the reply as well as the header.** If a picked or typed prompt needs authentication, the agent returns a clear reply with a keyboard-accessible **Sign in** button that opens the lab's existing **pi.flow modal**. Do not redirect and do not silently retry after authentication. Wire the button through the turn's `extra` (or custom turn renderer) to the same handler as the header; Mock may use its supported simulated sign-in. Prompt selection still fills visibly, pauses 600 ms and submits exactly once; typed Send/Enter remains unchanged.
- **Do not copy these:** Privilege Model Armor's three views and old kit.
- **Upgrading a lab:** re-vendor `agent-run`, `evidence`, `diagram-kit`, `hop-detail` and `top-menu` from current `main`, pin `elkjs` as `check-agent-standard.mjs` asks, then run that check with `--enforce` until 24 to 28 pass.

One page that points to every part of the current lab UI standard: the layout, the agent, the evidence views with the decision, Story and recorded runs. Hand this file to a building agent (Kimi or Claude) as the standard. A lab-specific handoff can add work, but where this page and the rules it links to disagree, the linked rule wins: this page only points.

All paths are in `/Users/cmuir/Development/AI-DEMO-Standalone`, on `main`.

## 0. Rules first

1. `docs/HANDOFF-TEMPLATE.md`:
   - section 1, rules that never bend;
   - section 1a, opencode notes (Kimi merges only after the owner's explicit `merge N` and its exact-head approval/CI gate);
   - section 3, Privilege doors and Real mode.
2. **Real mode is mandatory.** Wire and stub-test the Real path in every view you touch. Your own runs stay Mock or stubbed, and the owner's live Real check closes the lab, unless the owner waives it. See section 3 of `docs/HANDOFF-2026-12-07-consumer-agent-ui.md`.
3. **Use the shared kit; never hand-build.**
   - Copy from `shared/` at current main, byte for byte, as step B1 of `docs/HANDOFF-2026-12-07-consumer-agent-ui.md` says. `scripts/revendor-all.mjs` is a dry run without `--apply`, never adds a file the lab does not already have (copy new files by hand) and skips edited copies (diff those first).
   - Never edit a vendored copy. A kit defect is a `BLOCKED: kit` line in your report, fixed by a `shared/` PR.
   - Put no lab code in kit-named folders (such as `agent-run/`, `story/`, `evidence/`, `hop-detail/`, `diagram-kit/`, `recordings/`). The checks judge stylesheets there by their bytes; code files are still judged by folder and pins.

## 1. The standard

The whole standard is `docs/specs/2026-11-29-final-ui-standard.md`. All of it is binding; section 1 has:
- criteria 1 to 29;
- the owner decisions, which are binding: do not re-litigate them.

The parts most labs touch:

| Part | What it is | Rule | Code (vendored) |
|---|---|---|---|
| **Console, then Agent + Evidence** | Every lab with an agent opens on the **Console**. **Show details** opens **Agent + Evidence** on the same run: `AgentColumn` docked left at one third, `EvidenceColumn` right at two thirds, with all five views and the Decision. | Criteria 24 to 26 and 29; `docs/specs/2026-12-08-console-then-details.md`; `docs/specs/2026-12-10-agent-evidence-one-two.md` | `shared/agent-run` `AgentRunLayout`, `AgentColumn`, `EvidenceColumn`; `shared/top-menu` `ShellBar`. The Console is `shared/agent-run` `ConsoleViews` |
| **Console diagram** | White actor boxes with lane-coloured borders (light and dark); a short what-happens label on every line, with room around it; a **Show steps and API calls** toggle, off by default, for one compact row of step chips with each step's API call. Applies to every Console diagram; existing Consoles are migrated to it. **Presenter guidance:** labelled presets (title and Shows line), a Talk track toggle and the result card on the Console (`docs/specs/2026-12-10-console-presenter-guidance.md`). | Owner 2026-12-10; `docs/specs/2026-12-10-console-diagram-standard.md`; look: `docs/console-diagram-standard/mock.html` | `shared/agent-run` `TopologyView` and the Console step strip (kit change pending; until it is on `main`, re-vendor when it lands, never hand-build) |
| **Agent column and waiting mark** | It is docked by default and can be resized, floated or opened in its own window. It is a chat (criterion 21): one All prompts drop-down and no chips; a pick is typed into the box where the visitor sees it, then sent (owner 2026-12-10), and Mock waits about 0.9 s before answering (Real never gets a delay); the reply shows the result asked for (rollout: `docs/PLAN-2026-12-08-prompt-fill-rollout.md`). It has Show each step, off by default (29.7), and Start over, which denies a held call first. **Every new agent shows the dancing official Ping mark while it waits on the model/run**, not a generic loader or text-only placeholder; reduced motion leaves the mark visible but still. Vendor the kit and `branding/ping-logo.png`, and clear the pending state on reply, a docked hold and Start over. Existing labs pick this up in their normal re-vendor. | Criteria 20, 21, 24, 25; owner 2026-12-08; `docs/specs/2026-12-08-agent-waiting-ping-standard.md` | `shared/agent-run` `AgentColumn` and `PingSpinner`; `shared/chat-agent` `ChatPanel` for the family chat |
| **Evidence views** | Sequence (the default), Movie reel, Topology, Tokens and Flow, plus a Run record toggle, off by default. Each step is coloured by its sender's lane. In a lab whose agent calls tools through a gateway, every tool call passes through the gateway lane. | Criteria 13, 14, 19, 22, 23, 26; `docs/specs/2026-12-06-lane-colour-topology-flow.md` | `shared/agent-run` `EvidenceColumn`, `FlowView`; `shared/diagram-kit`; `shared/hop-detail` |
| **Decision (step detail)** | Click a step to see its call line and the key facts, **Answered by** and **Decided by**, when the step has them. The **Decision** section gives the outcome word, who decided and the reasons. Each token is decoded under its own pane. | Criterion 26, step-detail bullet; `docs/specs/2026-12-07-step-detail-shared-facts.md` | `shared/evidence/StepDetailPanel.jsx` |
| **Honest outcomes** | A status is a word plus a shape. Red is used only for the primary action and for a deny. A fail-open reads "Not checked". A person's decision (a hold) is never hidden. The mode shown is the mode that runs. | Criteria 3, 4, 15, 17, 18, 20, 24 | `shared/standalone-ui.css` tokens |
| **Header** | One `ShellBar` and `TopMenu`, with one order and one type per control. Light and dark live in the View menu. One page-scroll gesture. | Criteria 9, 27, 28; `docs/specs/2026-12-06-top-menu-standard.md`; `docs/specs/2026-12-06-page-scroll-one-gesture.md` | `shared/top-menu` |
| **Story** | Auto Story is data only: `site.story` plus an outcome tag on each prompt. It starts only once the lab knows its mode. Play for me never approves a hold in Real. | Criterion 16; `docs/specs/2026-12-07-auto-story.md`; consumer handoff B8 | `shared/story` (check it with `shared/story/tools/walk.py`) |
| **Recorded runs** | Mock replays a scrubbed recording when the lab has one. Capture exists in Real only. Mock text must pass `check-mock-text`; reword the lab's text and never loosen the scrubber. | `docs/specs/2026-12-07-recorded-real-runs.md`; consumer handoff B7; `shared/recordings/README.md` | `shared/recordings` |
| **Selected Preset Prompt (owner, 2026-12-10)** | A selected Console prompt is light-blue/lavender, with a stronger full blue border and 4px left indicator, bold text and the existing focus/dark selection ring. Used prompts display **↻ Run again** and remain rerunnable, including while busy. Generic tabs/toggles stay neutral; red stays for Send/deny. Existing labs get this on their next ordinary kit re-vendor; the global palette version does not change. | `docs/specs/2026-12-10-selected-preset-highlight.md`; final-UI standard §3.1 | `shared/agent-run` `console.css` (the two semantic aliases), `ConsoleViews` |
| **Palette and type** | Use only the theme tokens from `shared/standalone-ui.css`, in dark and light. Nothing smaller than 13 px. Usable at 375 px. | Criteria 1, 2, 10 (palette, contrast, type); 9, 20, 24 (375 px); rulebook rule 30 | `shared/standalone-ui.css` |

**Approved looks:**
- the complete agent app reference-mock gallery: `docs/complete-agent-ui-reference/README.md` (actual Console light/dark, desktop/phone, nested Details, Full Diagram, workflow and Talk images). It is not lab acceptance; read the listed target exceptions and the canonical handoff's destination contract;
- the mock pack: `docs/final-ui-standard/index.html`;
- the agent column: `docs/final-ui-standard/agent-column-mock.html`;
- the top menu: `docs/final-ui-standard/after-top-menu-2026-12-06.html`;
- the Console diagram: `docs/console-diagram-standard/mock.html` (light and dark side by side).

**Reference builds** (to read, not approved and not merged):
- curtismu7/pingair-agent-governance-LAB#101, closed; its top bar and Dark switch break criterion 28;
- curtismu7/poppy-demo-LAB#87, still a draft.

## 2. How to convert a lab

1. **Complete Console/Story/Diagram/evidence upgrade:** `docs/HANDOFF-2026-12-12-complete-agent-app-ui.md`. The older `docs/HANDOFF-2026-12-06-agent-evidence-sweep.md` is historical background only. Record actual conversion in the lab's own `FINAL-UI-CONVERSION.md`, with `docs/CONVERT-A-LAB-TO-FINAL-UI.md` as its historical process reference.
2. Update the lab's row in `~/Development/UI-STANDARD-STATUS.md` in the same step that changes its status.

## 3. Checks before you say done

The full list is section 4 of `docs/HANDOFF-2026-12-07-consumer-agent-ui.md` and the checks block of `docs/HANDOFF-2026-12-06-agent-evidence-sweep.md`. Paste the output of each in the PR. Point the meta checks at your worktree (`--root <worktree parent>` with `--lab` or `--app <lab>`), or they check the pinned copy in `standalone/`:
- `scripts/check-ui-patterns.mjs` and `scripts/check-agent-standard.mjs --enforce` (criteria 24 to 28);
- the lab's own `scripts/check-ui-standard.sh`; from the meta checkout, `check-css.sh <worktree>`, `check-pins.sh <worktree>` and `check-shelf-link.mjs --root <worktree parent> --app <lab>`; `check-hop-detail.sh` is report-only in CI;
- `node shared/recordings/check-mock-text.mjs <lab dir>`, before wiring capture;
- the lab's full tests, `npm run e2e`, build and doctor;
- gitleaks and forbidden-strings, as CI runs them.

The browser pass covers the Agent + Evidence page (all five views and the step detail), at 1600 and 375, light and dark. Walk Story at 1920×1080 and 1800×1169. Read the screenshots.

The PR body also needs:
- `Doors for the owner: <names, or none>`;
- `Real: wired and stub-tested (<n> Real tests) | BLOCKED: <what>`;
- the five-item Self-check from the template.

## 4. Keeping this page current

When a criterion, spec or kit entry point is added or renamed, update this page in the same PR. The standard's change log is at the top of `docs/specs/2026-11-29-final-ui-standard.md`.
