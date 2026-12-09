> **Current standard (owner, 2026-12-08):** every lab opens on the **Console**; **Show details** opens **Agent + Evidence** (`docs/specs/2026-12-08-console-then-details.md`). Where this page says otherwise about layout, the standard wins.

# Standards checks for criteria 24 to 27 spec

**Status:** built   **Owner:** curtismu7

## Goal
The owner asked (2026-12-06) that nobody can push, open a PR or merge a lab that misses the final UI standard. This adds two of the three layers the owner chose: machine checks for criteria 24 to 27 (`scripts/check-agent-standard.mjs`, layer 4) and a reusable standards job each lab adds to its own CI (`.github/workflows/lab-standards.yml`, layer 2). Layer 3 (the local merge-gate hook) is already done and is not touched.

## What the checker checks (static, cheap, no browser)
Per lab it prints PASS, FAIL or N/A for each criterion, with the file and line of every finding. A lab with no shared agent kit (no `AgentColumn.jsx` / `AgentRunLayout.jsx` under `web/src`) is N/A for 24 to 26; a lab with no `TopMenu.jsx` under `web/src` is N/A for 27.

"A shared version since X" means: the lab's copies equal, byte for byte, the files listed in one version of the kit's pin file (`shared/<pkg>/<pkg>.sha256`) at or after commit X, read from the meta repo's git history (the commit that added X's marker file). A hand-edit, a re-hash or an older copy fails.

| Criterion | Check | Fails when |
|---|---|---|
| 24 | `24.kit` | `agent-run` is not a shared version since the commit that added `useAgentPlacement.js` (#987) |
| 24 | `24.layout` | no lab file renders `<AgentRunLayout>` imported from the kit, directly or through a vendored `ConsoleViews` / `ConsumerViews` that renders it (without it there is no resize, float, window or Put back) |
| 24 | `24.css` | a lab-own CSS rule targets the placement UI (`.agentcol-split`, `.agentcol__tools`, `.agentcol__putback`, `.agentcol-slot`, `.agentcol--floating`, `[data-agent-place]`, ...) |
| 25 | `25.kit` | as `24.kit` |
| 25 | `25.startover` | no `<AgentRunLayout>` or `<AgentColumn>` in lab code passes `onStartOver`, and no accepted `<ConsoleViews>` / `<ConsumerViews>` has an `onStartOver` key at the top level of its `layoutProps` object literal (the kit then shows Start over as unavailable). A spread, comment, string, nested key or key that merely contains that text does not count |
| 25 | `25.css` | a lab-own CSS rule targets the steps switch or Start over (`.agentcol__controls`, `.agentcol__switch`, `.agentcol__startover`, `.turn__hidden-steps`, ...) |
| 26 | `26.kit` | `agent-run`, `evidence`, `diagram-kit` or `diagram-kit/animation` is not a shared version since the commit that added `shared/evidence/RunRecord.jsx` (#989) |
| 26 | `26.column` | no lab file renders the kit's `<EvidenceColumn>` (the lab has its own evidence UI) |
| 26 | `26.views` | a `views` prop is not the literal list of all five, in order |
| 26 | `26.default` | `defaultView` or a literal `view` is anything but `"sequence"` (allowlist: hitl-mfa-lab-LAB `"flow"`, owner 2026-11-30) |
| 26 | `26.record` | lab code touches the Run record's storage key (`cal.ev.record`), i.e. forces it |
| 26 | `26.elkjs` | `web/package.json` does not pin `"elkjs": "0.12.2"` exactly |
| 26 | `26.notice` | no README / NOTICE / THIRD_PARTY file names elkjs with the EPL-2.0 |
| 27 | `27.kit` | `TopMenu.jsx`, `pageScroll.js` and `top-menu.css` are not one shared version since the commit that added `pageScroll.js` |
| 27 | `27.gesture` | lab-own JS has `useTwoButtonScroll`, `canvas--grabbing` or a `buttons === 3` handler |
| 27 | `27.cursor` | lab-own CSS has a rule for the chord (`rds-armed`, `rds-dragging`, `canvas--grab*`) |
| 29 | `29.default` | **Report-only (a NOTE, never a FAIL; rule 32, owner 2026-12-07):** a lab file renders the kit's `<AgentColumn>` but none renders the kit's `<ConsumerViews>` (a copy of `ConsumerViews.jsx` that is never rendered, or a lab's own component of that name, does not count). PASS when it renders the kit's `ConsumerViews`; N/A with no agent |

Lab-own code is everything under `web/src` except `node_modules`, `dist`, `*.test.*` files and vendored files: the kit files a kit check judges by hash, and any `web/src/<pkg>/<file>` equal byte for byte to `shared/<pkg>/<file>`. History versions count only from commits that carry the marker file (a branch started before the criterion and merged after it is not a version of it). Notes (never fail): a `viewContent` override of a shared view, a prop spread on `EvidenceColumn`.

## Enforcement
- `scripts/agent-standard-enforced.txt` lists labs held to the checks in the meta CI; it starts empty, so main stays green while the fleet converts. A listed lab that fails, or (with `--require-checkout`) is not checked out, fails the run. Every other lab is advisory and exits 0.
- `--enforce` holds every lab given on the command line (the lab-standards workflow uses it: a lab adds the job in its sweep PR, so it is converted by then).

## Acceptance criteria
1. `node --test test/agent-standard.test.mjs` passes, with a passing and a failing fixture lab for every check above, N/A for a lab with no agent, and exit codes for advisory, enforced and `--enforce` runs.
2. Meta CI has a job `agent-standard` that runs the tests and `node scripts/check-agent-standard.mjs --require-checkout`; it is green on the PR.
3. `node scripts/check-agent-standard.mjs --root <main checkout>/standalone` reads the fleet read-only and prints a result per lab with agent-run (reported in the PR).
4. `lab-standards.yml` is `on: workflow_call`, checks out the meta repo at main (full history) and the calling lab, and runs this checker with `--enforce`, `check-ui-patterns.mjs` for the lab's pages and `check-chat-agents.mjs` for the lab. A lab adopts it with a four-line job.
5. The sweep handoff gains a step that adds the job and a checklist line that it is green.

## Unhappy paths
- Meta checkout is shallow: the history lookup sees only the current pin, so an older-but-valid lab copy fails; the workflow fetches full history and the script says "history: current pin only" when it falls back.
- Marker file missing from the meta checkout (for example `pageScroll.js` before #1025 merges): the kit check fails with that reason, never passes silently.
- A lab folder with no `web/src`: skipped with a note (not a pass) and, if enforced under `--require-checkout`, a failure.
- `views` or `defaultView` given as an expression the checker cannot resolve: FAIL with "not static"; a lab that needs one asks the owner.

## Out of scope (needs a browser, stays in the sweep's browser checklist)
Docked on load, resize limits and keys, float placement, the window and its theme, focus moves and announcements, narrow widths (24); the switch's default state and hidden-steps text, Start over behaviour, deny-first (25); what each view draws, Sequence sizes, reel decisions, Topology arrows, token chain content, Run record words (26); the chord working, the cursor showing, the menu staying (27). Also out of scope: editing `scripts/check-ui-patterns.mjs` (PR #1016 is in flight), `shared/agent-run`, `shared/evidence`, `shared/diagram-kit` (kit round 2), and the merge-gate hook.

## Verification plan
Tests on the Air (`air-test`), the meta CI job green, a read-only fleet run over the main checkout's submodules pasted in the PR, an independent review of the diff. No deploy.
