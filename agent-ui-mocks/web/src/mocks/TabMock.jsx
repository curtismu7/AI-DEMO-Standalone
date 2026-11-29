import { useState } from "react";
import Frame from "./Frame.jsx";
import AgentColumn from "../agent-run/AgentColumn.jsx";
import EvidenceColumn from "../agent-run/EvidenceColumn.jsx";
import AgentRunLayout from "../agent-run/AgentRunLayout.jsx";
import { useRun } from "./useRun.js";
import { nowOf } from "../agent-run/nowLine.js";
import { governanceOf } from "../agent-run/governance.js";
import { Json } from "../components/JsonPane.jsx";
import { UC1_RUN } from "../evidence/fixtures";

// MOCK 2 — a runner / tester lab (hitl-mfa, id-jag, delegation class), NO chat: the left column is a use-case picker + one Run button,
// and a hold waits for a human inside the turn. "Agent run" is the FIRST and DEFAULT tab (owner 2026-11-28); every existing tab stays
// after it and opens exactly what it did.
const OK = (h) => ({ ...h, verdict: "ok" });
const HELD = UC1_RUN.map((h) => h.n === 6 ? {
  ...h, verdict: "held", kind: "authorize-decision", fact: "held for approval", title: "Hold",
  narrative: "Authorize returns a hold, not a yes: this read is over the sensitive limit, so a person has to approve it before the tool runs.",
  response: { status: 200, headers: {}, body: { decision: "HOLD", reason: "over the sensitive-read limit; approval required" } },
  decision: { outcome: "HOLD", by: "authorize policy", reasons: ["over the sensitive-read limit", "approver: the account owner"] },
} : h);
const APPROVED = UC1_RUN.map((h) => h.n === 6 ? { ...h, fact: "approved by a person", decision: { outcome: "PERMIT", by: "the approver", reasons: ["approved on the owner's phone"] } } : h);
const DENIED = HELD.map((h) => h.n === 6 ? { ...h, verdict: "deny", fact: "approver declined", title: "Declined",
  narrative: "The approver declined. The hold becomes a refusal and the call never reaches the tool.",
  response: { status: 403, headers: {}, body: { decision: "DENY", reason: "approver declined" } },
  decision: { outcome: "DENY", by: "the approver", reasons: ["declined on the owner's phone"] } }
  : h.n === 7 ? { ...h, verdict: "skip", fact: "not in this path", narrative: "The tool call never happened: the approver declined." }
  : h.n === 8 ? null : h).filter(Boolean);

const CASES = [
  { id: "hold", text: "Sensitive balance — approval needed", run: HELD },
  { id: "ok", text: "Normal balance — allowed at once", run: UC1_RUN.map(OK) },
];
const TALK = [
  { id: "t1", title: "A hold is not a no", say: "Policy can return a hold. The run pauses, a person decides, and the run carries on or ends." },
  { id: "t2", title: "Agent run opens first", say: "Overview, Flow, Tokens and Setup are exactly where they were, one click away. Agent run is the live view of the same engine." },
];
const HELP = [{ heading: "Mock 2", body: "Agent run is the first and default tab. Every existing tab stays after it and opens what it did." }];

export default function TabMock() {
  const live = useRun();
  const [tab, setTab] = useState("agent");
  const [chosen, setChosen] = useState(CASES[0]);   // what the NEXT Run press will start
  const [ran, setRan] = useState(null);                // the use case the run on screen was started from (fixed when it starts)
  const [verdict, setVerdict] = useState(null); // "approved" | "declined"
  const run = (c) => { setChosen(c); setRan(c); setVerdict(null); live.start(c.run); };
  const decide = (v) => { setVerdict(v); live.update(v === "approved" ? APPROVED : DENIED); };
  const outcome = live.done ? (live.hops.some((h) => h.verdict === "deny") ? "DENY" : "PERMIT") : live.held ? "HOLD" : null;
  const text = outcome === "HOLD" ? "I stopped before the tool call: policy held this read for the account owner to approve."
    : outcome === "DENY" ? "The approver declined, so I did not run the tool. Nothing was read." : outcome === "PERMIT" ? "Done. The read ran through the gateway with the delegated token" + (verdict ? " after the owner approved it." : ".") : null;

  const approval = live.held ? (
    <div className="approval" data-testid="approval">
      <p><b>Waiting for the account owner.</b> Approve this sensitive read?</p>
      <div className="approval__actions">
        <button type="button" className="primary" onClick={() => decide("approved")}>Approve</button>
        <button type="button" onClick={() => decide("declined")}>Decline</button>
      </div>
    </div>) : null;
  const turns = (live.started || live.running) && ran ? [{ id: "t", you: `Run: ${ran.text}`, working: live.running, who: "Approval agent", text, outcome, extra: approval, governance: live.done ? governanceOf(live.hops) : null }] : [];
  const status = live.running ? "running" : live.held ? "held" : live.done ? "done" : "ready";

  const old = (name) => <p className="empty-state" data-testid="existing-page">The existing <b>{name}</b> page: unchanged, exactly as it is in the lab today (placeholder in this mock).</p>;
  return (
    <Frame logo="HM" name="HITL MFA lab" tag="Mock 2 · runner lab: Agent run is the default tab, every existing page kept" onReset={() => { live.reset(); setVerdict(null); setRan(null); }} talk={TALK} help={HELP}
      banner="SIMULATED, Mock mode: the hops come from the shared evidence fixtures, with a hold added at the policy step. No tenant, gateway or identity provider is touched."
      nav={<>
        <button type="button" aria-current={tab === "agent" ? "page" : undefined} onClick={() => setTab("agent")}>Agent run <span className="newdot" aria-label="new">new</span></button>
        {[["overview", "Overview"], ["flow", "Flow"], ["tokens", "Tokens"], ["setup", "Setup"]].map(([k, l]) => <button key={k} type="button" aria-current={tab === k ? "page" : undefined} onClick={() => setTab(k)}>{l}</button>)}</>}>
      {tab !== "agent" ? old({ overview: "Overview", flow: "Flow", tokens: "Tokens", setup: "Setup" }[tab]) : (
        <AgentRunLayout
          agent={<AgentColumn
            agent={{ initials: "AI", name: "Approval agent", actingFor: "the account owner" }} now={nowOf(live)} status={status}
            starter={{ title: "Approval agent", blurb: "Pick a use case and press Run. The evidence column draws every hop, and a hold waits for a person here." }}
            turns={turns}
            chips={{ label: "Use cases", tryNext: false, items: CASES.map((c) => ({ id: c.id, text: c.text, pressed: chosen.id === c.id, onPick: () => setChosen(c) })) }}
            composer={{ kind: "run", label: "Run use case", running: live.running, disabled: live.held, disabledReason: "Approve or decline first.", onSubmit: () => run(chosen) }} />}
          evidence={<EvidenceColumn JsonView={Json} working={live.running} onReplay={live.replay} saveTurns={turns.slice(-1)} hops={live.hops.length ? live.hops : HELD} shown={live.shown} started={live.started} selected={live.selected} onSelect={live.setSelected}
            decision={outcome && { outcome, text: outcome === "HOLD" ? "Policy held the call for a person. Nothing has reached the tool yet." : outcome === "DENY" ? "The approver declined. Nothing reached the tool." : "Allowed" + (verdict ? " after the owner approved." : ".") }} />} />
      )}
    </Frame>
  );
}
