# The lab UI standard: start here

One page that points to every part of the current lab UI standard: the consumer view, the agent, the evidence views with the decision, Story and recorded runs. Hand this file to a building agent (Kimi or Claude) as the standard. A lab-specific handoff can add work, but where this page and the rules it links to disagree, the linked rule wins: this page only points.

All paths are in `/Users/cmuir/Development/AI-DEMO-Standalone`, on `main`.

## 0. Rules first

1. `docs/HANDOFF-TEMPLATE.md`:
   - section 1, rules that never bend;
   - section 1a, opencode notes (Kimi never merges, even when asked);
   - section 3, Privilege doors and Real mode.
2. **Real mode is mandatory.** Wire and stub-test the Real path in every view you touch. Your own runs stay Mock or stubbed, and the owner's live Real check closes the lab. See section 3 of `docs/HANDOFF-2026-12-07-consumer-agent-ui.md`.
3. **Use the shared kit; never hand-build.**
   - Copy from `shared/` at current main with `node scripts/revendor-all.mjs`, byte for byte.
   - Never edit a vendored copy. A kit defect is a `BLOCKED: kit` line in your report, fixed by a `shared/` PR.
   - Put no lab code in kit-named folders (`agent-run/`, `story/`, `evidence/`, `top-menu/`, `hop-detail/`): the checks judge those files by their bytes.

## 1. The standard

The whole standard is `docs/specs/2026-11-29-final-ui-standard.md`, section 1:
- criteria 1 to 29;
- the owner decisions, which are binding: do not re-litigate them.

The parts most labs touch:

| Part | What it is | Rule | Code (vendored) |
|---|---|---|---|
| **Consumer view** | The page opens on the lab's site with the agent in a corner panel. Expand gives the full-page chat; Show details gives the Agent + Evidence page on the same run. One agent, never two. | Criterion 29; `docs/specs/2026-12-07-consumer-first-standard.md` (29.1 to 29.11) | `shared/agent-run` `ConsumerViews`, from main at or after `7fe957cb`; lab data in `web/src/site.js` |
| **Agent column** | It is docked by default and can be resized, floated or opened in its own window. It is a chat (criterion 21). It has Show each step, off by default (29.7), and Start over, which denies a held call first. | Criteria 20, 21, 24, 25 | `shared/agent-run` `AgentColumn` |
| **Evidence views** | Sequence (the default), Movie reel, Topology, Tokens and Flow, plus a Run record toggle, off by default. Each step is coloured by its sender's lane. Every tool call passes through the gateway lane. | Criteria 13, 14, 19, 22, 23, 26; `docs/specs/2026-12-06-lane-colour-topology-flow.md` | `shared/agent-run` `EvidenceColumn`, `FlowView`; `shared/diagram-kit`; `shared/hop-detail` |
| **Decision (step detail)** | Click a step to see its call line and the key facts, **Answered by** and **Decided by**. The **Decision** section gives the outcome word, who decided and the reasons. Each token is decoded under its own pane. | Criterion 26, step-detail bullet; `docs/specs/2026-12-07-step-detail-shared-facts.md` | `shared/evidence/StepDetailPanel.jsx` |
| **Honest outcomes** | A status is a word plus a shape. Red is used only for the primary action and for a deny. A fail-open reads "Not checked". A person's decision (a hold) is never hidden. The mode shown is the mode that runs. | Criteria 3, 4, 8, 15, 17, 18 | `shared/standalone-ui.css` tokens |
| **Header** | One `ShellBar` and `TopMenu`, with one order and one type per control. Light and dark live in the View menu. One page-scroll gesture. | Criteria 9, 27, 28; `docs/specs/2026-12-06-top-menu-standard.md`; `docs/specs/2026-12-06-page-scroll-one-gesture.md` | `shared/top-menu` |
| **Story** | Auto Story is data only: `site.story` plus an outcome tag on each prompt. Play for me never approves a hold in Real. A reload in Real with Story saved clears Story and stays in Real, and nothing changes the mode without a click (owner, 2026-12-07, agent-session-guard-LAB #6). | Criterion 16; `docs/specs/2026-12-07-auto-story.md`; handoff B8 | `shared/story` (check it with `shared/story/tools/walk.py`) |
| **Recorded runs** | Mock replays a scrubbed recording when the lab has one. Capture exists in Real only. Mock text must pass `check-mock-text`; reword the lab's text and never loosen the scrubber. | `docs/specs/2026-12-07-recorded-real-runs.md`; handoff B7; `shared/recordings/README.md` | `shared/recordings` |
| **Palette and type** | Use only the theme tokens from `shared/standalone-ui.css`, in dark and light. Nothing smaller than 13 px. Usable at 375 px. | Criteria 1, 2, 10; rulebook rule 30 | `shared/standalone-ui.css` |

**Approved looks:**
- the mock pack: `docs/final-ui-standard/index.html`;
- the agent column: `docs/final-ui-standard/agent-column-mock.html`;
- the top menu: `docs/final-ui-standard/after-top-menu-2026-12-06.html`;
- the consumer reference build: curtismu7/pingair-agent-governance-LAB#101;
- the poppy integration: curtismu7/poppy-demo-LAB#87.

## 2. How to convert a lab

1. **Consumer agent (Phase B):** `docs/HANDOFF-2026-12-07-consumer-agent-ui.md`, steps B1 to B8.
2. **Agent + Evidence sweep:** `docs/HANDOFF-2026-12-06-agent-evidence-sweep.md`. Record the conversion in the lab's own `FINAL-UI-CONVERSION.md`, as `docs/CONVERT-A-LAB-TO-FINAL-UI.md` describes.
3. Update the lab's row in `~/Development/UI-STANDARD-STATUS.md` in the same step that changes its status.

## 3. Checks before you say done

Paste the output of each check in the PR:
- `node scripts/check-ui-patterns.mjs`;
- `node scripts/check-agent-standard.mjs`, which covers criteria 24 to 29 (`29.default` is report-only);
- `node shared/recordings/check-mock-text.mjs <lab>`, if the lab uses recordings;
- the lab's full tests, build and doctor;
- gitleaks and forbidden-strings, as CI runs them.

The browser pass goes through Site, then the corner agent, then the full chat, then Show details (all five views and the step detail), then Story. Do it at 1600 and 375, light and dark, and read the screenshots.

The PR body also needs:
- `Doors for the owner: <names, or none>`;
- `Real: wired and stub-tested (<n> Real tests) | BLOCKED: <what>`;
- the five-item Self-check from the template.

## 4. Keeping this page current

When a criterion, spec or kit entry point is added or renamed, update this page in the same PR. The standard's change log is at the top of `docs/specs/2026-11-29-final-ui-standard.md`.
