# agent-run: the standard agent-run page, as components

**How to adopt it in a lab: `docs/AGENT-RUN-ADOPTION-GUIDE.md`** (steps, engine contract, code examples, tests, checklist).

The page every standalone `-LAB` with a run engine uses: an agent column (left) and an evidence column (right) in the Ping shell.
Owner decisions 2026-11-28: **"Agent run" is the first and default tab**; the lab's existing tabs stay after it, unchanged;
the evidence column has four views (Sequence, Movie reel, Topology, Tokens). Spec and decisions: `docs/ui-audit-2026-11-27/UI-STANDARD.md`.

## Vendor it
Copy every file in this folder into `web/src/agent-run/`, next to `web/src/evidence/`, `web/src/json/` and `web/src/diagram-kit/` (all four
folders are needed; they import each other by sibling path). Add `import "./agent-run/agent-run.css"` and `@xyflow/react` ^12.12 to the lab.
Never edit a lab's copy: change it here, re-pin (`agent-run.sha256`, added at approval), re-vendor.

| File | What it is |
|---|---|
| `AgentColumn.jsx` | header + status, starter or chat turns, "What to type" / use-case chips, composer. `composer.kind` is `"chat"` (prompt + Send) or `"run"` (one Run button). A turn can carry `extra` (an approval card). |
| `EvidenceColumn.jsx` | verdict banner, the four view chips, the step detail, the one-row reel strip, and `children` (the lab's own panels, which stay mounted). `views` limits the chips; `graph` gives Topology a diagram-studio document (rule 17); `tokenKinds` adds token-issuing hop kinds. |
| `TopologyView.jsx` | who talks to whom, on the shared `diagram-kit` + React Flow, drawn from the run's hops. |
| `TokensView.jsx` | the tokens issued in order and what each exchange changed, through the shared `JsonPane` (rule 24). |
| `AgentRunLayout.jsx` | the two-column frame. |
| `useRevealedHops.js` | `useRevealedHops({ hops, runKey })`: live reveal keyed by the run; pauses on a `held` hop and carries on when it is answered; Play / Pause / Replay and speed; instant in test mode and under reduced motion. |
| `PingSpinner.jsx`, `ping-spinner.css`, `branding/ping-logo.png` | the dancing Ping mark. Copy the logo to the lab's `web/public/branding/`. |
| `agent-run.test.jsx` | the component tests; they run in the lab (vitest + Testing Library + jsdom). |
| `agent-run.css` | tokens only. Includes the quiet look of the evidence column (soft pressed buttons, muted lane colours). |

## Every agent has these (owner 2026-11-28)
- **Up / Down arrow** in the composer walks the prompts used before (Down past the newest restores the half-typed draft).
- **A drop-down of possible prompts** for the use case just selected (`composer.suggestions`); choosing one fills the box, the visitor edits it and presses Enter.
- **The dancing Ping mark** while the agent works (in the turn) and while the run is still arriving (in the evidence header).

## One interface everywhere (owner 2026-11-28)
Going from one agent demo to another, the agent interface is the same: same columns, same chips, same composer, same four views, same colours. A lab supplies data and its own panels through the slots; it does not restyle or rebuild the page. A fleet check enforces it (rule AR1 in `scripts/check-ui-patterns.mjs`, planned): a lab with an agent-run view vendors `agent-run/` with a matching pin and defines no `.agentcol` / `.evcol` rules of its own.

## Needs from the canonical `shared/evidence`
`SequenceView` `castHops` and `actorStrip={false}` (added with this folder). A lab re-vendors `evidence/` first.

## Rules the components keep
- Presentational: they show what the engine produced. The agent's reply, the verdict and every view are derived from the hops; nothing is invented.
- The shared evidence, JsonPane and diagram-kit components are used unmodified; the quiet look is scoped override CSS in `agent-run.css`.
- A lab's own panels go in `EvidenceColumn` children and show only what really ran (never a skipped hop's data).
- Mock and Real: the hops come from the engine in either mode; the Mock/Real toggle stays in the header (rules 19, 26).
