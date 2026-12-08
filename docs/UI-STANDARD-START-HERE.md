# The lab UI standard: start here

> **Changed 2026-12-08:** labs open on the **Console** view, with **Agent + Decision** as the primary hierarchy. Read `docs/specs/2026-12-08-agent-decision-console.md`, `docs/specs/2026-12-07-console-first-standard.md` and `docs/HANDOFF-2026-12-07-console-view.md`; they win over anything below about the old consumer view or four-column Console.

One page that points to every part of the current lab UI standard: the Console with its Agent and Decision, the full evidence views with step detail, the previous consumer view where it is retained as Classic, Story and recorded runs. Hand this file to a building agent (Kimi or Claude) as the standard. A lab-specific handoff can add work, but where this page and the rules it links to disagree, the linked rule wins: this page only points.

All paths are in `/Users/cmuir/Development/AI-DEMO-Standalone`, on `main`.

## 0. Rules first

1. `docs/HANDOFF-TEMPLATE.md`:
   - section 1, rules that never bend;
   - section 1a, opencode notes (Kimi never merges, even when asked);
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
| **Console: Agent + Decision** | The page opens with one shared Agent beside the shared Decision, not four equal columns or a competing request-flow diagram. Preset prompts, Agent activity, Token chain and Request flow are collapsed supporting panels that reveal only the current run's shown hops. No run means no verdict. | Criterion 29; `docs/specs/2026-12-08-agent-decision-console.md`; `docs/specs/2026-12-07-console-first-standard.md`; rulebook rule 32; template rule 17 | `shared/agent-run` `ConsoleViews.jsx`, `Decision.jsx`; lab supplies run data, prompts and intro, never its own Console |
| **Classic (retained consumer view)** | Only a lab that already has the consumer view retains it as **Classic**, not the default. Show details gives the Agent + Evidence page on the same run. One agent, never two: switching views retains the mounted agent, draft, conversation, selected hop and reveal, and sends no new run. | Criterion 29 (29.1 to 29.3); `docs/specs/2026-12-07-console-first-standard.md` | `shared/agent-run` `ConsoleViews.jsx` and `ConsumerViews.jsx`; existing lab data only |
| **Agent column** | It is a chat (criterion 21), with one shared instance across Console, Details and Classic. It can be resized, floated or opened in its own window in Details. Show each step defaults off everywhere (consumer-view spec 29.7), remembers the choice per lab, and is temporarily on during Story or a take without overwriting that choice. Start over denies a live held call first. | Criteria 20, 21, 24, 25, 29 | `shared/agent-run` `AgentColumn.jsx`, `AgentRunLayout.jsx`; `agentPlacement.js` (`stepsKey`) |
| **Evidence views** | Show details opens the unchanged Agent + Evidence page: Sequence (the default), Movie reel, Topology, Tokens and Flow, plus a Run record toggle, off by default. Each step is coloured by its sender's lane. In a lab whose agent calls tools through a gateway, every tool call passes through the gateway lane. | Criteria 13, 14, 19, 22, 23, 26, 29; `docs/specs/2026-12-06-lane-colour-topology-flow.md` | `shared/agent-run` `EvidenceColumn.jsx`, `FlowView.jsx`; `shared/diagram-kit`; `shared/hop-detail` |
| **Decision and step detail** | Console's **Decision** shows only the run's supplied decision: its outcome word and explanation, with no invented verdict before a decision exists. In Agent activity or an evidence view, expand a step to see its call line and key facts, **Answered by** and **Decided by**, when present. The step's **Decision** section gives its outcome, decision-maker and reasons; tokens are decoded under their own pane. | Criterion 26, step-detail bullet; criterion 29; `docs/specs/2026-12-08-agent-decision-console.md`; `docs/specs/2026-12-07-step-detail-shared-facts.md` | `shared/agent-run` `Decision.jsx`; `shared/evidence/StepDetailPanel.jsx` |
| **Honest outcomes** | A status is a word plus a shape. Red is used only for the primary action and for a deny. A fail-open reads "Not checked". A person's decision (a hold) is never hidden. The mode shown is the mode that runs. | Criteria 3, 4, 15, 17, 18, 20, 24 | `shared/standalone-ui.css` tokens |
| **Header** | One `ShellBar` and `TopMenu`, with one order and one type per control. Light and dark live in the View menu. One page-scroll gesture. | Criteria 9, 27, 28; `docs/specs/2026-12-06-top-menu-standard.md`; `docs/specs/2026-12-06-page-scroll-one-gesture.md` | `shared/top-menu` |
| **Story** | Auto Story is data only: `site.story` plus an outcome tag on each prompt. It starts only once the lab knows its mode. Play for me never approves a hold in Real. | Criterion 16; `docs/specs/2026-12-07-auto-story.md`; consumer handoff B8 | `shared/story` (check it with `shared/story/tools/walk.py`) |
| **Recorded runs** | Mock replays a scrubbed recording when the lab has one. Capture exists in Real only. Mock text must pass `check-mock-text`; reword the lab's text and never loosen the scrubber. | `docs/specs/2026-12-07-recorded-real-runs.md`; consumer handoff B7; `shared/recordings/README.md` | `shared/recordings` |
| **Palette and type** | Use only the theme tokens from `shared/standalone-ui.css`, in dark and light. Nothing smaller than 13 px. Usable at 375 px. | Criteria 1, 2, 10 (palette, contrast, type); 9, 20, 24 (375 px); rulebook rule 30 | `shared/standalone-ui.css` |

**Approved looks:**
- the mock pack: `docs/final-ui-standard/index.html`;
- the agent column: `docs/final-ui-standard/agent-column-mock.html`;
- the top menu: `docs/final-ui-standard/after-top-menu-2026-12-06.html`.

**Reference builds** (to read, not approved and not merged):
- curtismu7/pingair-agent-governance-LAB#101, closed; its top bar and Dark switch break criterion 28;
- curtismu7/poppy-demo-LAB#87, still a draft.

## 2. How to convert a lab

1. **Console with Agent + Decision:** read `docs/specs/2026-12-08-agent-decision-console.md` first, then `docs/HANDOFF-2026-12-07-console-view.md`. Do not follow the superseded four-column Console layout or add a consumer view to a lab that does not already have one.
2. **Agent + Evidence sweep:** `docs/HANDOFF-2026-12-06-agent-evidence-sweep.md`. Record the conversion in the lab's own `FINAL-UI-CONVERSION.md`, as `docs/CONVERT-A-LAB-TO-FINAL-UI.md` describes. Its older landing-view wording is superseded by the Console rules above; Details remains unchanged.
3. Update the lab's row in `~/Development/UI-STANDARD-STATUS.md` in the same step that changes its status.

## 3. Checks before you say done

The full list is section 4 of `docs/HANDOFF-2026-12-07-consumer-agent-ui.md` and the checks block of `docs/HANDOFF-2026-12-06-agent-evidence-sweep.md`. Paste the output of each in the PR. Point the meta checks at your worktree (`--root <worktree parent>` with `--lab` or `--app <lab>`), or they check the pinned copy in `standalone/`:
- `scripts/check-ui-patterns.mjs` and `scripts/check-agent-standard.mjs --enforce` (criteria 24 to 29; `29.default` is report-only);
- the lab's own `scripts/check-ui-standard.sh`; from the meta checkout, `check-css.sh <worktree>`, `check-pins.sh <worktree>` and `check-shelf-link.mjs --root <worktree parent> --app <lab>`; `check-hop-detail.sh` is report-only in CI;
- `node shared/recordings/check-mock-text.mjs <lab dir>`, before wiring capture;
- the lab's full tests, `npm run e2e`, build and doctor;
- gitleaks and forbidden-strings, as CI runs them.

The browser pass starts on Console: Agent and Decision lead at 1600 and stack in that order at 375, supporting panels start closed, and empty, allowed, refused and held runs stay honest. Expand Agent activity and its step detail, switch to Show details (all five views and step detail), then back; Classic where retained. The same agent, draft, conversation and reveal must survive each switch without a new run. Check light and dark at 1600 and 375, including long text and no sideways overflow. Walk Story at 1920×1080 and 1800×1169. Read the screenshots.

The PR body also needs:
- `Doors for the owner: <names, or none>`;
- `Real: wired and stub-tested (<n> Real tests) | BLOCKED: <what>`;
- the five-item Self-check from the template.

## 4. Keeping this page current

When a criterion, spec or kit entry point is added or renamed, update this page in the same PR. The standard's change log is at the top of `docs/specs/2026-11-29-final-ui-standard.md`.
