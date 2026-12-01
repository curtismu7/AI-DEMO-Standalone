import { useEffect, useState } from "react";
import EvidenceColumn from "../agent-run/EvidenceColumn";
import { useRevealedHops } from "../agent-run/useRevealedHops";
import JsonPane from "../components/JsonPane";

const HOPS = [
  { n: 1, from: "browser", to: "agent", title: "Request a refund", kind: "user-request", verdict: "ok", mock: true, label: "The customer asks for a refund." },
  { n: 2, from: "agent", to: "gateway", title: "Check delegated refund", kind: "gateway-check", verdict: "held", mock: true, label: "The gateway asks a person to approve the refund.", decision: { outcome: "HOLD", by: "Human approval", reasons: ["The refund exceeds the agent's standing grant."] } },
  { n: 3, from: "gateway", to: "hitl", title: "Human approval", kind: "hitl-receipt", verdict: "skip", mock: true, label: "Approval appears here once the reviewer decides." },
  { n: 4, from: "gateway", to: "api", title: "Refund request", kind: "tool-call", verdict: "skip", mock: true, label: "The tool is called only after approval." },
];

/** Preview-only wiring of the shared Flow. It is mock data and changes no app or tenant. */
export default function FlowMock() {
  const [theme, setTheme] = useState("light");
  const live = useRevealedHops({ hops: HOPS, runKey: "flow-preview" });
  const [selected, setSelected] = useState(null);
  useEffect(() => { if (live.last) setSelected(live.last.n); }, [live.last?.n]);
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  return <main data-theme={theme} className="final-flow-mock">
    <h1>Flow shared-component preview</h1>
    <button type="button" className="quiet" onClick={() => setTheme((t) => t === "light" ? "dark" : "light")}>Switch light / dark</button>
    <div className="notice" data-tone="info"><svg className="notice__icon" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M12 11v6m0-10v1" stroke="currentColor" strokeWidth="2" /></svg><p className="notice__body">Mock only. Every hop is supplied by the preview, never fetched or invented by Flow.</p></div>
    <EvidenceColumn hops={HOPS} shown={live.shown} started selected={selected} onSelect={setSelected} decision={{ outcome: "HOLD", text: "Waiting for the refund reviewer." }}
      views={["sequence", "reel", "topology", "tokens", "flow"]} defaultView="flow" runKey="flow-preview" flowControls={live} JsonView={JsonPane} />
  </main>;
}
