# Agent-run adoption guide: give a lab the standard agent interface

**For:** engineers and AI agents converting a standalone `-LAB` to the shared agent interface (the "Agent run" tab).
**Status:** the components are in PR #724 (`feat/agent-ui-mocks`, stacked on #695), not merged yet. Until it merges, vendor from that branch. Owner decisions are dated 2026-11-28.
**Read first:** `docs/ui-audit-2026-11-27/UI-STANDARD.md` (the standard), `shared/agent-run/README.md` (the component API), `docs/specs/2026-11-28-agent-run-pilot-customer-agent-hitl-mfa.md` (the pilot spec, with the two pilot labs).

---

## 1. The goal in one paragraph

Every agent-based demo has the **same agent interface**. Going from one demo to another, the page looks and behaves the same: an "Agent run" tab that opens first, an agent column on the left (a chat with the agent; one Run button only for a tester or tool with no agent, standard criterion 21), an evidence column on the right with four views (Sequence, Movie reel, Topology, Tokens), the live hop-by-hop reveal, the quiet colour look, the same composer. A lab brings **data and its own panels**; it does not restyle or rebuild the page. Nothing a lab does today is removed.

Owner rules this guide implements:

| Rule | Meaning |
|---|---|
| One interface everywhere | Same columns, chips, composer, views, colours in every agent demo. No per-lab look. |
| "Agent run" is the first and default tab | Existing tabs stay after it, unchanged and reachable. |
| Never lose functionality | Lab panels go into slots (`children`, `lead`, `headerExtra`, `viewContent`, `renderTurn`). A conversion that cannot keep something does not ship. |
| Real components only | Shared evidence, JsonPane, diagram-kit, TopMenu. No hand-drawn diagrams, no hand-rolled JSON. |
| Every agent has | Up/Down arrow prompt history; a drop-down of possible prompts for the selected use case; the dancing Ping mark while waiting; a Now line; smart scroll with a Jump-to-latest pill; Try next chips; Save run and Replay; a copy button on replies; a governance line; an accessible Send. Built in; you only feed them data (section 7). |
| The reply comes from the evidence | The agent's answer is derived from the run's hops and verdict. Nothing the engine did not produce. |

## 2. Does this lab get the tab?

Decide with this table before writing code.

| Lab kind | Verdict | Why |
|---|---|---|
| Runs a use case through an engine that can name its steps (hops) | **Yes** | Cohort A (already emits `demo-hop/1`) or B (needs a hop mapper, section 6). |
| Only draws a diagram (`diagram-kit` boxes and arrows), no run | **Not yet** | Add the tab only when its engine can name hops. Never fake hops. |
| Reference, catalog, launcher, no run (shelf, map, learning hub, field notes, pdf-to-md...) | **No** | Nothing to stream. |

Cohort lists and the rollout order are in `docs/ui-audit-2026-11-27/AGENT-TAB-ROLLOUT-PLAN.md`.

Pilots: **customer-agent-LAB** (chat pattern, already has its own columns and views; swap to the shared ones through the slots) and **hitl-mfa-lab** (a chat with holds in draft hitl-mfa-lab-LAB PR #100, not on its `main` yet: read the PR; its human beats stay in their existing components). Look at their PRs for a worked example before starting another lab.

## 3. Prerequisites (in this order)

Work in an isolated git worktree of the lab on its own branch (never in the shared checkout). Heavy work (`npm ci`, tests, build) goes to the Air: `air-test . -- npm test`. If `air-test` exits 3, run locally and say so. Commit and push early: worktrees have been deleted by other sessions' cleanups, and only pushed work survived.

1. **Evidence folder is current.** The lab's `web/src/evidence/` must be the canonical `shared/evidence/` including `SequenceView` `castHops` and `actorStrip` (added in PR #724). Many labs have an older or locally edited copy: **diff it against the canonical before assuming it is current** (`diff -r shared/evidence web/src/evidence`). If it differs, re-vendor first, as its own PR. A lab that had edited its copy (for example a different JsonPane path) must keep those differences out of the vendored files: put an adapter next to them instead.
2. **JsonPane** (rule 24) vendored and pinned, `diagram-kit` vendored and pinned, `top-menu` vendored and pinned, `@xyflow/react` ^12.12.
3. **The engine emits `demo-hop/1` hops** (section 6). Cohort A already does.
4. **A lab test setup** for vitest + jsdom + Testing Library (see section 11, `testSetup.js`).

## 4. Vendor the components

From the canonical repo (`AI-DEMO-Standalone/shared/agent-run/`):

```bash
LAB=~/Development/<lab>-wt/<name>/web          # your worktree
SRC=~/Development/AI-DEMO-Standalone/shared/agent-run
mkdir -p $LAB/src/agent-run $LAB/public/branding
cp $SRC/*.jsx $SRC/*.js $SRC/*.css $SRC/agent-run.sha256 $SRC/README.md $LAB/src/agent-run/
cp $SRC/branding/ping-logo.png $LAB/public/branding/ping-logo.png     # the dancing Ping mark
```

Then:

- The first line of `web/src/agent-run/agent-run.sha256` says it was vendored byte for byte; keep it and add the commit hash of the canonical you copied from.
- Add a pin test (copy the shape of `web/src/diagram-kit.pin.test.js`): hash each listed file in `web/src/agent-run/` against `agent-run.sha256`. **Never edit a vendored file.** A needed change is made in the canonical first (PR to AI-DEMO-Standalone), then every lab re-vendors.
- `main.jsx`: `import "./agent-run/agent-run.css";` after `standalone-ui.css`.
- `package.json`: `@xyflow/react` ^12.12 (the fleet already uses it; MIT).
- Keep `agent-run.test.jsx` in the folder; it runs in the lab with the rest of the web tests.
- **Required for every new agent (owner 2026-12-08):** vendor `PingSpinner.jsx`, `ping-spinner.css` and `branding/ping-logo.png` with the rest of the kit; never substitute a generic loader for an LLM-pending turn. Keep the visible logo and reduced-motion behavior, and check pending and completed states in a browser. See `docs/specs/2026-12-08-agent-waiting-ping-standard.md`.

The `agent-run/` folder imports its neighbours by sibling path: `../evidence/*` (Tag, SequenceView, MovieReel, StepDetailPanel, lanes) and `../diagram-kit/*`. The JsonPane is **passed in** (`JsonView` prop), so your own path to it does not matter.

## 5. The page contract

```
┌ shell-bar: brand · tabs [Agent run (first, default) | your existing tabs...] · shared TopMenu (Mock/Real, Present, Talk track, Help, Reset, Theme) ┐
│ banner (SIMULATED, Mock mode ... / Real mode ...) directly under the shell                                                                       │
├ agent column (left, sticky, 380-470px) ────────────┬ evidence column (right, flexible) ───────────────────────────────────────────────────────┤
│ header: avatar · "<agent> acting for <user> · <co>" │ header: "2 · Evidence"  <n of N hops>  [spinner]  [your headerExtra]                     │
│ starter (first open) or chat turns                  │ verdict banner (ALLOWED / REFUSED / WAITING FOR APPROVAL) after the run                   │
│ foot: What to type chips (or your own foot)         │ view chips: Sequence | Movie reel | Topology | Tokens                                     │
│ composer: prompt drop-down + input + Send           │ the selected view · step detail · one-row reel strip · your own panels (children)         │
└─────────────────────────────────────────────────────┴───────────────────────────────────────────────────────────────────────────────────────────┘
```

Rules that do not bend: shell-bar + shared TopMenu stay (rule 22); the banner is the first content element; the Mock/Real toggle stays in the header (rules 19, 26); colours are `standalone-ui.css` tokens only; no `.agentcol` / `.evcol` rules of your own (planned fleet check AR1 fails a lab that has them); no `localhost` URLs in shipped text.

## 6. The engine side: `demo-hop/1`

The evidence components draw **hops** (`shared/hop-detail/README.md` is the contract; `enrichHop(hop, catalog, extra, opts)` and `validateHop(hop, catalog, opts)` are in `shared/hop-detail/hopDetail.mjs`). Cohort A engines already emit them. If yours emits something else (for example `{ n, from, to, label, request: "text", response: "text" }`), add a **mapper** on the server and keep the old field in the API response so the lab's existing UI still works.

```js
// server/src/hopsOf.js: map the lab's own hops to demo-hop/1. Same decisions, same text; nothing invented.
import { enrichHop, validateHop } from "./vendor/hopDetail.mjs";            // vendored from shared/hop-detail
import catalog from "./vendor/hop-catalog.json" with { type: "json" };

// The catalog already has: tool-held, step-up, ciba-authorize, ciba-poll, hitl-receipt, policy-check, verdict, agent-reply, gateway-check ...
const ACTOR = { policy: "authorize", approver: "hitl", human: "hitl", pingid: "idp", transfer: "mcp" };  // ids lanes.js knows; else add one to shared/evidence/lanes.js first

export function hopsOf(run, { mode }) {
  return run.hops.map((h) => enrichHop(
    { n: h.n, kind: kindFor(h, run), label: h.label,
      from: ACTOR[h.from] ?? h.from, to: ACTOR[h.to] ?? h.to,
      verdict: verdictFor(h, run),                 // ok | deny | held | obligation | skip | error
      mock: mode === "mock", traceparent: h.traceparent,
      request: parse(h.request), response: parse(h.response) },     // objects: { method, url, headers, body } / { status, headers, body }
    catalog,
    // extra: what the screens show beyond the catalog text. All optional, all from the engine's own data:
    { before: h.claimsBefore, after: h.claimsAfter,                 // -> claimDiff (drives the Tokens view; the fact "scope narrowed 4 -> 1" is computed)
      decision: decisionOf(h, run),                                // { outcome: "PERMIT" | "DENY" | "HOLD", by, reasons: [...] }
      stages: stagesOf(h),                                         // gateway filter chain [{ name, result: "pass"|"fail"|"skip", note }]
      kv: kvOf(h) },                                               // [[key, value], ...]
    { tokens: mode === "mock" ? "raw" : "redact" },                // Mock keeps MOCK tokens raw (rule 4); Real redacts (the default)
  ));
}
// In a test every hop must validate. validateHop returns [] when valid (Mock: pass { tokens: "raw" } so a raw MOCK JWT is not flagged):
//   for (const h of hopsOf(run, { mode: "mock" })) assert.deepEqual(validateHop(h, catalog, { tokens: "raw" }), []);
```

Engine rules (enforced by `hopDetail.mjs` and its tests):

- **Mock** shows MOCK tokens raw and labelled (rule 4: education). **Real** redacts tokens on the server. Secrets (`client_secret`, `password`, `api_key`, ...) are `[write-only]` in both modes.
- A refusal, a hold or a network failure is **a hop with a verdict** (`deny`, `held`, `error`), never a missing hop.
- Steps the run did not take are listed after the ones that ran with `verdict: "skip"` and an empty request/response. In Real mode, steps that could not run are `skip`; mock is never mixed into a real run.
- Add a catalog entry (in the canonical `shared/hop-detail/hop-catalog.json`, then re-vendor) for any new `kind`; a hop no spec governs says `spec.none: true`.
- Every `kind` you emit must exist in the catalog; every actor id must be in `shared/evidence/lanes.js` or it gets a neutral lane.

## 7. Wire the page: chat lab (the "Chat" pattern)

This is the runnable `agent-ui-mocks/web/src/mocks/ChatMock.jsx`, with the engine call made real. Run the mocks to see it: `cd agent-ui-mocks/web && npm install && npm run dev`, then `/#1` (chat lab) and `/#2` (a tester page: one Run button, no agent).

```jsx
// web/src/AgentRunTab.jsx
import { useEffect, useState } from "react";
import AgentColumn from "./agent-run/AgentColumn.jsx";
import EvidenceColumn from "./agent-run/EvidenceColumn.jsx";
import AgentRunLayout from "./agent-run/AgentRunLayout.jsx";
import useRevealedHops from "./agent-run/useRevealedHops.js";
import { nowOf } from "./agent-run/nowLine.js";
import { governanceOf } from "./agent-run/governance.js";
import { Json } from "./components/JsonPane.jsx";          // your own pinned JsonPane (rule 24)
import { postRun } from "./api";

// The reply is DERIVED from the run. Never write an answer the engine did not produce.
const replyOf = (run) => {
  const denied = run.hops.find((h) => h.verdict === "deny");
  if (denied) return { who: "Gateway", outcome: "DENY", text: `I could not complete that. ${denied.fact || denied.title}. Nothing reached the tool.` };
  if (run.hops.some((h) => h.verdict === "held")) return { who: "Policy", outcome: "HOLD", text: "I stopped before the tool call: it needs approval." };
  const reply = run.hops.find((h) => h.kind === "agent-reply");
  return { who: "Agent", outcome: "PERMIT", text: run.answer ?? reply?.narrative ?? "Done." };   // run.answer is the engine's own sentence
};

export default function AgentRunTab({ agent, prompts, ucId }) {
  const [run, setRun] = useState({ hops: [], key: 0 });          // key identifies the run; a new key plays from hop 1
  const [turns, setTurns] = useState([]);
  const [selected, setSelected] = useState(null);
  const live = useRevealedHops({ hops: run.hops, runKey: run.key });
  useEffect(() => { if (live.last) setSelected(live.last.n); }, [live.revealed, run.key]);   // the newest hop follows the reveal

  const say = async (text) => {
    const id = Date.now();
    setTurns((t) => [...t, { id, you: text, working: true }]);
    setSelected(null);
    const res = await postRun({ said: text, uc: ucId });          // the lab's existing API; hops are demo-hop/1
    setRun((r) => ({ hops: res.hops, key: r.key + 1 }));
    setTurns((t) => t.map((x) => (x.id === id ? { id, you: text, ...replyOf(res), governance: governanceOf(res.hops) } : x)));
  };

  const last = turns[turns.length - 1];
  const reply = live.done ? replyOf(run) : null;
  return (
    <AgentRunLayout
      agent={<AgentColumn
        agent={{ initials: "AI", name: agent.name, actingFor: `${agent.user} · ${agent.company}` }}
        now={nowOf(live)}                                          // the Now line, read from the hops
        status={live.playing || last?.working ? "running" : live.held ? "held" : reply ? (reply.outcome === "DENY" ? "refused" : "done") : "ready"}
        starter={{ title: `${agent.name} at ${agent.company}`, blurb: "Type what a customer would say. Each prompt runs one use case and the evidence column draws every hop." }}
        turns={turns}
        scrollKey={last?.id}
        chips={{ label: "What to type", items: prompts.map((p) => ({ id: p.id, text: p.text, stops: p.expectedOutcome === "DENY", onPick: () => say(p.text) })) }}
        composer={{
          kind: "chat", onSubmit: say, running: live.playing || !!last?.working, maxLength: 400,
          placeholder: "Type what a customer would say",
          suggestions: { label: `Possible prompts: ${ucId}`, items: promptsFor(ucId) },   // 3+ phrasings of THIS use case
        }} />}
      evidence={<EvidenceColumn
        hops={run.hops} shown={live.shown} started={live.revealed > 0} selected={selected} onSelect={setSelected} onCloseDetail={() => setSelected(null)}
        working={live.playing} JsonView={Json} onReplay={live.replay} saveTurns={turns.slice(-1)}
        decision={reply && { outcome: reply.outcome, text: reply.text }}>
        {/* the lab's own panels stay: the raw result, GatewayTrace (rule 25), RunObservability (rule 27), hand-off card ... */}
        <GatewayTracePanel run={run} />
        <RunObservabilityPanel run={run} />
      </EvidenceColumn>} />
  );
}
```

(`promptsFor`, `GatewayTracePanel`, `RunObservabilityPanel` stand for the lab's own data and panels.)

Things worth knowing:

- `turns` items: `{ id, you, who, text, outcome, working, workingNode, extra }`. `working: true` shows the dancing Ping mark by itself (do not pass your own spinner). `extra` is a node shown under the reply (an approval card). `outcome` is `"PERMIT" | "DENY" | "HOLD"` and shows as a word tag.
- `status` accepts `idle | ready | running | waiting | held | handoff | done | refused` (always a word, never colour alone).
- **History** (Up/Down) is built from `turns` (`you` or `said`). If your lab persists conversations, pass `composer.history` (oldest first) instead.
- **Suggestions**: `composer.suggestions = { label, items: [{ id, text }] }`, the possible prompts for the use case the visitor just selected. Choosing one fills the box; the visitor edits it and presses Enter. With no alternatives the drop-down is hidden. **Add at least three phrasings per use case to the lab's data**: that is lab content work, not component work.
- **The seven built-in extras** (feed them, do not rebuild them): `now={nowOf(live)}` (the Now line, from the hops); `turn.governance = governanceOf(hops)` (the governance line; it claims only what the hops show: Mock reads "Simulated check", only real hops say "Ping checked this run", PERMIT needs every check to say ok, an obligation is a HOLD, a check that could not complete is ERROR, anything else claims nothing); `chips.items[].stops` (or `outcome: "DENY" | "HOLD"`) for the "Try a case that stops" group, and `chips.tryNext = false` for a tester's use cases; `onReplay={live.replay}` and `saveTurns={turns.slice(-1)}` on `EvidenceColumn` for Replay and Save run (JSON) (both stay in the header once a run has started and say "Available when the run is complete." until it is); `scrollKey` on `AgentColumn` (anything that changes when the newest turn changes) for smart scroll; `composer.disabledReason` for a Run button that is off. The copy button and the accessible Send are automatic. A lab with its own `foot` or `renderTurn` can import `CopyButton`, `tryNext` and `governanceOf` and use them itself.
- `composer.onSubmit(text)` is uncontrolled and clears the box; pass `value` + `onChange` for a controlled one (then `onSubmit()` takes no argument).

## 8. Wire the page: a lab whose runs stop for a person (a chat, with a hold)

Approval, MFA, CIBA and Privilege labs are agent labs, so they are a **chat** (standard criterion 21, owner 2026-12-02: "We seem to have lost the Agent interface, which was the whole idea"). Their use cases become prompts in the agent's words, and a hold waits for a person **inside the chat**. Worked example: hitl-mfa-lab-LAB draft PR #100 (`web/src/AgentRunTab.jsx`: `promptOf`, `caseFor`), not on its `main` yet. The one-Run-button page (`composer.kind: "run"`, `agent-ui-mocks/web/src/mocks/TabMock.jsx`) is only for a tester or tool with no agent persona.

```jsx
import AgentColumn from "./agent-run/AgentColumn.jsx";
import Beat from "./agent-run/Beat.jsx";
import useRevealedHops from "./agent-run/useRevealedHops.js";
// The lab's own (as in section 7): cases (its use cases), runCase(case, said) (starts a run, adds the turn with the visitor's words),
// addAgentTurn(said, text) (a turn that sends nothing), postDecision (its existing endpoint), usd, turns/setRun state.

const live = useRevealedHops({ hops: run.hops, runKey: run.key });

// Each use case gets a prompt worded from its own call, so the chips, the list and the tests say the same thing.
const promptOf = (c) => `Refund ${usd(c.call.amount)}`;            // the lab's own wording, read from the case's data
// Typed text: a listed prompt runs its case; otherwise read what the engine needs (here an amount) and let the engine decide.
// Nothing the lab can act on, or two readings (two amounts, an amount that is not the case's): the agent asks, and nothing is sent.
const ask = (text) => {
  const c = caseFor(text, cases);                                     // hitl-mfa-lab-LAB #100 has a worked caseFor
  if (!c) { addAgentTurn(text, "How much should I refund? For example: refund $300."); return; }
  runCase(c, text);                                                   // the turn shows the visitor's own words
};

// A hold is a hop with verdict "held". The hook pauses on it (live.held === true) and the status shows "Waiting for approval".
// When the person answers, give the SAME run (same key) its new hops: the hook carries on from where it stopped.
// Beat locks its buttons while the answer is in flight (no double POST) and, when the promise rejects or resolves false,
// keeps the card pending with the reason and "Try again" (standard §4.5). So: pass onApprove / onDeny, not your own buttons.
const decide = async (approved) => {
  const res = await postDecision({ id: run.id, approved });        // the lab's existing endpoint
  if (!res.ok) throw new Error(res.reason || "The approval could not be sent.");
  setRun((r) => ({ ...r, hops: res.hops }));                       // same key: resumes
};

const approval = live.held ? (
  <Beat title="Your approval is needed" generation={run.key} onApprove={() => decide(true)} onDeny={() => decide(false)}>
    <p><b>Waiting for you.</b> Approve this refund?</p>
  </Beat>) : null;

// Group every case for the All prompts list: all of them, not only the held ones.
const groupOf = (c) => (c.expected === "DENY" ? "Refused" : c.expected === "PERMIT" ? "Runs on its own" : "A person decides");
const groups = ["Runs on its own", "A person decides", "Refused"].map((label) => ({ label,
  items: cases.filter((c) => groupOf(c) === label).map((c) => ({ id: c.id, text: promptOf(c), onPick: () => runCase(c) })) }));
const last = turns[turns.length - 1];

<AgentColumn
  agent={{ initials: "AI", name: "Refunds agent", actingFor: "Jordan Lee" }}
  status={live.playing || last?.working ? "running" : live.held ? "held" : live.done ? "done" : "ready"}
  starter={{ title: "Ask me to refund a passenger", blurb: "Type it in your own words, or pick a prompt below." }}
  turns={turns /* { you: <the visitor's words>, working, who, text, outcome, governance, steps } */}
  beat={approval}                                                     /* docks above the type box; focus goes to the card, never Approve */
  chips={{ label: "Try one", items: cases.filter((c) => groupOf(c) === "Runs on its own").map((c) => ({ id: c.id, text: promptOf(c), onPick: () => runCase(c) })) }}
  picker={{ heading: "All prompts", label: "All prompts", groups }}
  composer={{ kind: "chat", placeholder: "Try: refund $300", running: live.playing || Boolean(last?.working), onSubmit: ask }} />
```

If the lab already has human-beat components (a consent modal, an MFA code box, a CIBA phone panel, a Privilege approval), **reuse them**: mount them where `approval` is, wired to the same handlers. Do not rebuild them; they carry tested decision logic.

## 9. Keep what the lab already has: the slots

| You have... | Put it in... |
|---|---|
| Your own turn rendering (hand-off cards, notes, restored turns) | `AgentColumn` `renderTurn={(t) => <MyTurn key={t.id} turn={t} />}` (return an `<li className="turn">`) |
| First-open starter cards | `starter={<MyStarters />}` (a node instead of `{ title, blurb }`) |
| "What to type" grouped (Runs here / Opens its own app) | `picker={{ heading, label, groups: [{ label: "Runs here", items: [{ id, text, title, testId, onPick }] }, { label: "Opens its own app", items }] }}`: a drop-down above the composer (owner amendment 2); choosing sends. `foot={<p>No demo pack yet</p>}` for a stub or loading state. |
| A finished run shown again (an old result, a persona or Mock \| Real switch) | `useRevealedHops({ animate: false })`; animate only the run just received (set a `freshKey` when the run arrives and pass `animate: runKey === freshKey`) |
| A simulated hold nobody answers | `useRevealedHops({ holds: "terminal" })` and `EvidenceColumn holds="terminal"` |
| A run with no verdict to claim (guided, identity-provider-only) | `decision={null}` (an unknown outcome shows its own word on a neutral card, never ALLOWED) |
| Before the first run | nothing to do: the evidence column shows its starter card and a line per view; pass `starterCast` to change the actors |
| Setup sidebar, use-case picker, Quick Config | Outside the two columns (the page around `AgentRunLayout`); they are lab chrome |
| "Go deeper", Why list, hop-source tags | `EvidenceColumn` `lead={<>...</>}` (above the view chips) |
| A hand-off summary shown instead of the views | `replace={<HandoffSummary ... />}` |
| Full-page button, Play/Pause/Replay | `headerExtra={<>...</>}` |
| Your own Topology (a diagram-studio `DiagramView`) or Tokens | `viewContent={{ topology: <DiagramView .../>, tokens: <TokenView .../> }}`, or `graph={studioGraph}` to let the shared Topology draw your studio document (rule 17) |
| Quick Config chooses which view is embedded | controlled `view={cfg.tab}` `onView={...}` and `views={embeddedViews}`; `view={null}` shows "No evidence view is embedded" |
| The use-case panel, raw result, GatewayTrace, RunObservability | `children` of `EvidenceColumn` (they stay mounted at the bottom) |
| A different count text | Keep the progress: `` count={`UC12 · ${live.revealed} of ${run.hops.length} hops · MOCK engine`} `` (the shared default already reads "n of N hops"). A fixed string such as `"UC12 · 8 hops"` reads "8 hops" from the first frame, while one arrow is drawn, and is a defect. |
| A hint while no step is selected | `hint="Click a step, an actor or a tool-call pill for its full detail."` |

Keep the `data-testid`s your existing tests use. The shared components use the customer-agent ones: `agent-column`, `agent-status`, `turns`, `composer-input`, `composer-send`, `evidence-column`, `evidence-count`, `evidence-tabs`, `evtab-<view>`, `evpanel`, `step-detail`.

## 10. Tabs and routing

```jsx
export const TABS = [
  { id: "agent", label: "Agent run" },           // first and default
  { id: "gate", label: "Transfer gate" },        // your existing tabs, in their old order, unchanged
  { id: "diagram", label: "Diagram" },
  { id: "talk", label: "Talk track" },
];
const hashParts = () => {
  const h = window.location.hash.replace("#", "");
  const m = /^scenario-([a-z0-9-]{1,40})$/.exec(h);
  if (m) return { tab: "gate", scenario: m[1] };      // hand-off links keep landing where they did
  return { tab: TABS.some((t) => t.id === h) ? h : "agent", scenario: null };   // the default is now "agent"
};
```

- Every old hash (`#gate`, `#scenario-*`, a return link) still opens what it opened. Only the empty hash changes: it opens "Agent run".
- Changing the default tab breaks anything that opens `/` and expects the old tab: the lab's take (`video/take.py`), its Story wiring, `walk.py`, `play.py` and e2e. Update them in the same PR. A take opens the exact hash it films (`/#gate`). See "Takes keep working" in `docs/specs/2026-11-29-final-ui-standard.md` §1 (Protected) and criterion 16.
- A lab with a "More" menu of extra pages keeps it; the tab goes first.
- Reset (TopMenu) clears the run, the turns and the selection; a run that finishes after Reset is dropped (a generation counter, as customer-agent-LAB's `gen`).

## 11. Tests

Add `web/src/testSetup.js` (Node 26 has a half-working `localStorage`; React Flow needs a few DOM APIs) and set it in the vitest config as `setupFiles`:

```js
import "@testing-library/jest-dom/vitest";
if (typeof globalThis.localStorage?.clear !== "function") {
  const store = new Map();
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
    getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k), clear: () => store.clear() } });
}
Element.prototype.scrollTo = Element.prototype.scrollTo || function () {};
Element.prototype.scrollIntoView = Element.prototype.scrollIntoView || function () {};
window.scrollTo = () => {};
```

Required in every converted lab (copy the shapes):

```jsx
test("Agent run is the default tab and every old tab still opens", async () => {
  window.location.hash = "";
  render(<App />);
  expect(await screen.findByRole("tab", { name: /Agent run/ })).toHaveAttribute("aria-selected", "true");
  for (const name of ["Transfer gate", "Diagram", "Talk track"]) {
    fireEvent.click(screen.getByRole("tab", { name }));
    expect(screen.getByRole("tab", { name })).toHaveAttribute("aria-selected", "true");   // and assert one thing only that tab shows
  }
});

test("old hash links still land where they did", () => {
  window.location.hash = "#scenario-hitl-consent";
  render(<App />);
  expect(screen.getByRole("tab", { name: "Transfer gate" })).toHaveAttribute("aria-selected", "true");
});

test("the reply is derived from the run (nothing invented)", async () => {
  mockRun({ hops: DENY_HOPS });
  // ...send a prompt...
  expect(await screen.findByTestId("turn-answer-text")).toHaveTextContent(/refused|could not complete/i);
  expect(screen.getByTestId("decision")).toHaveTextContent("REFUSED");
});

// server test (node --test): the server's hops are valid demo-hop/1 and the old field is untouched
test("hopsOf gives valid demo-hop/1 for every decision", () => {
  for (const decision of ["PERMIT", "HITL", "STEP_UP", "DENY"]) {
    const run = runFor(decision);
    for (const h of hopsOf(run, { mode: "mock" })) assert.deepEqual(validateHop(h, catalog, { tokens: "raw" }), []);
    assert.deepEqual(run.hops, OLD_HOPS[decision]);       // byte-identical: the existing UI keeps working
  }
});
```

Also keep: the lab's whole existing suite green; the vendored-pin tests; a golden comparison (verdict, receipt, hop count per decision) between the old tab and the new one for the same scenario.

`agent-run.test.jsx` (vendored with the folder, 28 tests) covers the components: history, suggestions, spinner, composer rules, slots, four views, the hook's holds and replay. It passes in any lab that has the sibling folders.

### Tests the standard's criteria 21 to 23 add (every agent lab)

- **The agent is a chat (criterion 21):** the greeting (`starter`) and the type box with Send are there and there is no Run button; a typed request and a picked prompt (a chip and an All prompts option) each run, with the visitor's own words as the turn; text the lab cannot act on gets the agent's question and sends nothing; text with two readings (two amounts, a keyword case with a different amount) sends nothing either.
- **Plain step titles (criterion 22):** every hop the engine emits, in every use case and mode, has a `title` that is not its `kind` and does not look like code (the patterns are in the standard).
- **Tool calls pass through the gateway (criterion 23):** for an allowed and a refused use case (and a held one, if the lab has holds), no hop goes from the agent lane straight to a tool lane, and every tool hop follows an agent → gateway hop. Worked example: agent-session-guard-LAB `web/src/evidenceHops.test.js`.

## 12. Verify in a real browser (rule 9: not optional)

Drive the page with Playwright (or the `webapp-testing` skill). Cover, at 1600x950 and 375 wide, light and dark:

1. Start state: "Agent run" is selected, lanes drawn, "nothing run yet", no console errors.
2. Type a prompt, press Enter: the dancing Ping mark shows in the turn and in the evidence header; hops fill in one by one with **no layout jump**; the spinner is gone the moment the last hop lands.
3. Up arrow recalls the last prompt; Down restores the draft; the drop-down lists this use case's prompts and fills the box without sending.
4. Each of the four views; click a hop in each view: the same hop is selected in all of them.
5. A refused run (REFUSED banner, red edge, no tool result in your panels), and for a hold: waiting state, approve, decline.
6. Every old tab opens and works. The Mock/Real toggle still switches both ways (`GET /api/info` `source` / `realAvailable` unchanged after a rebuild, rule 26).
7. 375px: no horizontal scroll. Reduced motion: every hop shown at once.
8. Look at the screenshots; put them in the PR description, not in the repo (scratchpad / `$TMPDIR`).

```python
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={"width": 1600, "height": 950})
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("https://local.ping-devops.com:8443/<lab>/")          # lab-proxy hostname, never 127.0.0.1 (owner rule)
    pg.locator("#composer-input").fill("Show my balance"); pg.locator("#composer-input").press("Enter")
    pg.wait_for_function("/\\d+ of \\d+ hops/.test(document.body.innerText)")
    pg.screenshot(path="<scratchpad>/live.png"); assert not errs
```

## 13. Look and feel rules

- Tokens only (`standalone-ui.css`): no colour literals, no purple, no `!important`, no italics, breakpoints 600px and 900px. `check-css.sh` and `check-ui-standard.sh` fail otherwise.
- The **quiet look** is built into `agent-run.css` (soft pressed buttons, muted lane colours, calm progress bar). Do not add colour to the evidence column; if something looks loud, fix it in the canonical `agent-run.css`.
- One solid red primary button on the page: the agent column's Send / Run. Evidence-column buttons are soft.
- Every status is a word (Ready, Running, Waiting for you, Refused, Done, ALLOWED, REFUSED), never colour alone.
- JSON anywhere goes through your pinned `JsonPane` (rule 24: no capped panes; `<pre>{JSON.stringify()}</pre>` fails check J1).

## 14. Definition of done (copy into the PR)

- [ ] Spec for the lab in `docs/specs/<date>-agent-run-<lab>.md` (what the lab has today, what moves where, unhappy paths).
- [ ] Inventory table: every page, panel, route and test id the lab had, and where each lives now. Nothing dropped.
- [ ] `agent-run/` vendored byte for byte + pin test; `evidence/` current (diffed against the canonical).
- [ ] Engine emits valid `demo-hop/1` in both modes; old fields unchanged.
- [ ] "Agent run" first and default; old tabs and hash links work; tests added and updated.
- [ ] History, prompt drop-down (3+ phrasings per use case) and the dancing Ping mark verified in a browser.
- [ ] A lab with an agent is a chat (standard criterion 21): greeting, type box with Send, Try one chips and All prompts that send; no Run button. Tests from section 11.
- [ ] Every step title is plain English (standard criterion 22), with the section 11 test.
- [ ] Every tool call passes through the gateway lane and the header counts hops (standard criterion 23), with the section 11 test.
- [ ] Lab suite + repo checks green on the Air (`air-test`); output pasted in the PR.
- [ ] Browser checklist (section 12) done; screenshots in the PR.
- [ ] Mock/Real toggle intact; no secrets; no AI attribution in commits, PR or files; GitHub account `curtismu7`.
- [ ] Independent review of the diff (`/code-review` on the branch, handing the reviewer the diff). Deploy only after the owner says go.

## 15. Mistakes already made (do not repeat)

- **Assuming the vendored `evidence/` is canonical.** It was not: the mock had a local `castHops` patch the canonical lacked, and customer-agent-LAB's copy was both older and edited. Diff first.
- **Capping the reel with a fixed height.** A 120px cap clipped the frames out of the card and overlapped any panel after it. The strip is one row by its own grid; leave the wrapper uncapped.
- **`card--bad` had no style.** A refusal banner had no red edge until `agent-run.css` defined it.
- **Showing a lab panel's data for a hop that never ran.** Show tool results only from hops with `verdict: "ok"`.
- **Stopping on a hold in a React effect.** Several timer ticks can run before a re-render and pass the hold. The hook now stops inside the tick; do not copy an older version.
- **`aria-disabled` on Send** (it stays focusable): Playwright will not click it until the box has text. Fill the input first.
- **A lab's own copy of the column CSS overrides the shared one.** The lab's `layout.css` / `app.css` usually still carry `.agentcol`, `.evcol`, `.turn`, `.composer`, `.wtt*`, `.avatar*`, `.decision`, `.reel-vertical` rules (copied from appfire), and they load after `agent-run.css`, so they silently win (a sticky composer overlapped the chips; a 520px max-height ignored the fix). **Delete every such rule from the lab's stylesheets when you convert**; the planned check AR1 fails a lab that keeps them.
- **`running` is not enough to stop a double send.** Two Enter presses in one breath both see `running: false`. The column therefore treats any turn with `working: true` as busy (Send, Run and the chat chips are off); so mark the turn `working` in the same event as the send, as the examples do.
- **`composer.history` must be cleared on Reset.** "Tried" prompts are derived from it; a lab that keeps it across Reset keeps hiding chips.
- **Freeze what a run was started from.** A tester's use-case chips stay clickable during a run; build the turn text and the saved file from the use case the run STARTED with (a `ran` state set when Run is pressed), not from the currently selected chip.
- **Unknown typed words get an honest answer**, not another prompt's reply (the reply must come from a run).
- **`saveTurns` is the turn of the run on screen** (`turns.slice(-1)`), not the whole chat: the file's `hops` are that one run's.
- **`.sr-only` was not in the shared stylesheet**; it is in `agent-run.css` now.
- **Node 26 `localStorage`** breaks jsdom tests without the `testSetup.js` above.
- **React warnings about `selectable` / `deletable`** come from the shared `diagram-kit` arrow. They are known and harmless; do not patch the vendored file.
- **Worktree basename must be unique** (`air-test` names its remote folder after it), and **uncommitted work in a worktree can be deleted by another session's cleanup**: commit and push often.
- **The Air can be unreachable.** `air-test` exits 3: run locally, say so.

## 16. Where things are

| What | Where |
|---|---|
| Components, README, pin, tests | `AI-DEMO-Standalone/shared/agent-run/` |
| Canonical evidence (with `castHops`, `actorStrip`) | `shared/evidence/` |
| Hop format, catalog, `enrichHop` / `validateHop` | `shared/hop-detail/` |
| Runnable reference pages (chat; runner with a hold, for testers only) | `agent-ui-mocks/web/src/mocks/ChatMock.jsx`, `TabMock.jsx` (`npm run dev`, `/#1`, `/#2`) |
| The standard and the rollout plan | `docs/ui-audit-2026-11-27/UI-STANDARD.md`, `AGENT-TAB-ROLLOUT-PLAN.md` |
| Pilot spec (customer-agent, hitl-mfa) | `docs/specs/2026-11-28-agent-run-pilot-customer-agent-hitl-mfa.md` |
| The PR | `curtismu7/AI-DEMO-Standalone` #724 (stacked on #695) |
| Rulebook | `~/Development/STANDALONE-RULES.md` (rules 4, 9, 17, 19, 22, 24, 24b, 25, 26, 27) |

## 17. Features taken from AI-DEMO2's agents

A survey of AI-DEMO2's agents (the main chat `components/AIAgent.js`, the A2A client `features/privilegeA2aClient/PrivilegeA2aTab.jsx`, `AgentClientSkin.jsx`, and others, under `demo_api_ui/src`) found the items below. **All seven recommended ones are built in** (owner, 2026-11-28, "do all 7"); the rest are proposals for the owner to pick. New features go into the canonical `shared/agent-run` first, with tests, and every lab picks them up by re-vendoring.

**Built in (README "Every agent has these", items 4 to 10):**

| # | Feature | Where it came from |
|---|---|---|
| 1 | "Now" narration line | `PrivilegeA2aTab.jsx:313-322` |
| 2 | Smart scroll with a "N new / Jump to latest" pill | `AIAgent.js:3173-3213`, `:13801-13812` |
| 3 | "Try next" chips and a "try a case that stops" group | `AgentClientSkin.jsx:468-482`, `config/dotSuggestions.js:72`, `PrivilegeA2aTab.jsx:51-65` |
| 4 | Save run as JSON, Replay run | `PrivilegeA2aTab.jsx:95-114`, `:562-563` |
| 5 | Copy button on a reply | promoted from `standalone/pf-array-claims-LAB/web/src/copyButton.jsx` |
| 6 | Governance line under a reply | `AgentClientSkin.jsx:366-388` |
| 7 | Accessible disabled Send | `AgentConsentModal.js:104-125` |

**Still proposals (the lab's engine must help):**

| # | Feature | What the engine must provide | Where |
|---|---|---|---|
| 8 | Cancel (Stop replaces Send while running, focus returns) | an abort signal the engine honours; the shared column can stop the reveal on its own | `PrivilegeA2aTab.jsx:153-158`, `CodeExplorerPage.jsx:221` |
| 9 | Token and cost per step and per run | token counts in the hops | `PrivilegeA2aTab.jsx:37-45`, `:649-653` |
| 10 | Presenter fallback "Show the expected result (REPLAY)", always labelled as a replay with its capture date | captured golden runs per use case | `AIAgent.js:7185-7210` |

**Not recommended:** chat text-size zoom (a TopMenu setting already exists), drag / resize / pop-out chat (our column is a fixed layout), the consent / MFA / CIBA modals (tied to that app's login; our approval card covers it), streaming text (needs a token-emitting engine; our replies are derived from hops), markdown rendering (optional, only if a lab's replies carry markdown), the engine-mode selector, summaries, slash commands, voice, attachments, thumbs, regenerate and chat export (the survey found none of these in AI-DEMO2's chats either).

**Candidate tweak:** AI-DEMO2 caps the Up/Down history at 10 prompts; the shared one is unbounded (a cap of 50 is a candidate).

## 18. Lessons from the first real conversion (customer-agent-LAB, 2026-11-28)

A worked example: `curtismu7/customer-agent-LAB` PR #61 (`web/src/components/AgentColumn.jsx` and `EvidenceColumn.jsx` are the thin adapters, `Turn.jsx` the lab's own turn, `App.jsx` owns the reveal). Do it the same way.

1. **Vendor `evidence/` first, as its own commit** (canonical `shared/evidence`, since PR #734 it imports `../components/JsonPane.jsx`), then `agent-run/` with its pin and a lab pin test (`web/src/agent-run.pin.test.js`; the logo lives in `web/public/branding/`). Import `agent-run/agent-run.css` in `main.jsx` AFTER `standalone-ui.css` and BEFORE `app.css`.
2. **Adapters, not rewrites.** Keep the lab's component file names; each becomes a wrapper that renders the shared component and fills its slots. The lab's tests keep importing what they imported. Map the lab's turn to the shared turn shape in one function (`sharedTurn`: `you`, `working`, `text`, `extra`, `governance`, and the real turn rides along as `lab`); a lab note turn must NOT carry `you` / `said` (it would count as a prompt, scroll the column and enter the Up-arrow history). Give `composer.history` explicitly: only prompts the visitor typed or picked from What to type, never lines the lab writes for its own list picks.
3. **`renderTurn` replaces the default turn**, so the Ping mark, the Copy button and the governance line are NOT automatic. Import `PingSpinner`, `CopyButton` and use `governanceOf(run.hops)` inside the lab's turn.
4. **Lift the live reveal into the page component** (above anything that swaps or unmounts the evidence column: Quick Config, a full-page view), key it by the run (`run.traceId`), and animate only the run just received: `useRevealedHops({ hops, runKey, animate: runKey === freshKey, holds: "terminal" })`, set `freshKey` in the same batch as the result, and clear it when another run is on screen. Showing a finished run again (a pick from the list, a persona or Mock | Real switch, closing Quick Config) must not replay it.
5. **What to type is the drop-down** (`picker`), grouped; the tests choose a prompt with `userEvent.selectOptions(screen.getByTestId("wtt-select"), "UC1")` and e2e with `page.getByTestId("wtt-select").selectOption("UC1")`. An `<option>` cannot be clicked.
6. **Delete the lab's CSS for the columns** (`.agentcol`, `.evcol`, `.turn`, `.composer`, `.wtt`, `.avatar`, `.turns`...). Keep what shares a rule with something else (the lab's `.qc` Quick Config panel shared a declaration with `.evcol`). Add a test that fails if a lab stylesheet declares a selector `agent-run.css` owns (see the AR1 test in customer-agent-LAB `agno.test.jsx`).
7. **Gate what spoils the run** on `live.done`: Why, hop sources, the verdict banner, a raw result panel. Offer `onSkip={live.skip}` ("Show all steps") so nobody waits ~10 s for a 20-hop run.
8. **The banner never over-claims.** Map only outcomes you can name to PERMIT / DENY / HOLD; anything else (guided, identity-provider only, an error, Mock in Real mode) is a neutral card with its own word or `decision={null}`. A use case routed as a Guide has no reply, so no banner.
9. **The tall column changes testing.** The page now scrolls to keep the newest reply above the pinned dock; measure geometry after `window.scrollTo(0, 0)`, and check "in view" against the dock's top, not only the window. e2e: run the contexts with `reducedMotion: 'reduce'` (instant reveal) except one dedicated live-reveal context.
10. **Test ids:** the step detail owns `decision`; the shared banner is `verdict-banner`. The actor chip strip above the Sequence is gone (the standard): open an actor from its lifeline box (`getByRole("button", { name: "Gateway actor details (top)" })`).
11. **Baseline first.** Run the lab's e2e on an unmodified main build before you change anything; this lab already failed six "shell bar is one row at 1280px" checks and had a 14px overflow at 800px. Compare, do not guess.
12. **The lab needs `ALLOW_MOCK_SIGNIN=1`** to run on a dev machine (its e2e sets it), `PORT` in 5603-5696, and `npm ci` at the repo root.
13. **Keyboard:** on the closed picker the arrow keys only browse (a hint says "Press Enter to run"), Enter sends, Escape cancels. The select is `disabled` while the agent works.
