import { useEffect, useState } from "react";
import AgentColumn from "../agent-run/AgentColumn";
import Beat from "../agent-run/Beat";
import EvidenceColumn from "../agent-run/EvidenceColumn";
import JsonPane from "../components/JsonPane";

const HOPS = [
  { n: 1, from: "browser", to: "agent", title: "Request a refund", kind: "user-request", verdict: "ok", mock: true, label: "The customer asks for a refund." },
  { n: 2, from: "agent", to: "gateway", title: "Check delegated refund", kind: "gateway-check", verdict: "held", mock: true, label: "The gateway asks a person to approve the refund." },
];

/** Mock-only approval dock: the lab owns the card's outcome and supplies its actions. */
export default function BeatMock() {
  const [theme, setTheme] = useState(() => new URLSearchParams(location.search).get("theme") === "dark" ? "dark" : "light");
  const [open, setOpen] = useState(true);
  const [phase, setPhase] = useState("pending");
  const [sent, setSent] = useState("");
  const [message, setMessage] = useState("Refund $300 for Ada Lovelace, whose full name wraps without moving the buttons.");
  const [selected, setSelected] = useState(null);
  const [failure, setFailure] = useState(false);
  const [expiry, setExpiry] = useState(null);
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  return <main data-theme={theme} className="final-flow-mock">
    <h1>Approval dock shared-component preview</h1>
    <button type="button" className="quiet" onClick={() => setTheme((t) => t === "light" ? "dark" : "light")}>Switch light / dark</button>
    <div className="work">
      <AgentColumn agent={{ initials: "AG", name: "Refund approval agent with a deliberately long name", actingFor: "AirGuard Airlines support" }}
        status={open ? "waiting" : "done"} turns={[{ id: 1, you: "Refund $300", text: "The request is recorded. No money moved yet." }, { id: 2, text: "The last conversation line stays above the approval and composer." }]}
        now={{ state: open ? "held" : "done", word: open ? "Waiting" : "Done", text: open ? "Your approval is needed before the tool runs." : "The approval has an answer.", announce: open ? "Waiting for approval" : "Done" }}
        beat={open ? <Beat title="Approve the $300 refund" phase={phase} currentStep={2} expiresAt={Date.now() + 600000} receipt={<dl className="kv"><div><dt>Amount</dt><dd>$300</dd></div><div><dt>Authority</dt><dd>A person must approve this request.</dd></div></dl>}
          onApprove={async () => { if (failure) throw new Error("The approval service is unavailable."); setPhase("granted"); }} onDeny={async () => { setPhase("refused"); }} onExpire={expiry ? async () => expiry === "ok" : null} /> : null}
        composer={{ kind: "chat", onSubmit: setSent }} />
      <EvidenceColumn hops={HOPS} shown={HOPS} started selected={selected} onSelect={setSelected}
        decision={{ outcome: "HOLD", text: "Waiting for the refund reviewer." }}
        views={["flow"]} defaultView="flow" runKey="beat-preview" flowControls={false} JsonView={JsonPane} />
    </div>
    <div className="beat__actions">
      <button type="button" className="quiet" onClick={() => { setOpen(true); setPhase("pending"); }}>Open approval</button>
      <button type="button" className="quiet" onClick={() => setOpen(false)}>Close approval</button>
      <button type="button" className="quiet" aria-pressed={failure} onClick={() => setFailure((value) => !value)}>Approve fails: {failure ? "on" : "off"}</button>
      <button type="button" className="quiet" onClick={() => { setOpen(true); setPhase("pending"); setExpiry("fail"); }}>Expiry call fails</button>
      <button type="button" className="quiet" onClick={() => { setOpen(true); setPhase("pending"); setExpiry("ok"); }}>Expiry call succeeds</button>
    </div>
    <p className="ev-muted" role="status">{sent ? `Sent: ${sent}` : "Send waits while the approval is open."}</p>
    <label className="field">Optional mock reply<input value={message} onChange={(event) => setMessage(event.target.value)} /></label>
  </main>;
}
