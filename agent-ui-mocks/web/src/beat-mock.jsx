// A3 (WP-J) harness: the approval Beat docked in the agent chat, with the sticky column and the blue picker headings.
// Run: cd agent-ui-mocks/web && npm run dev, then open /src/beat.html
//   ?theme=light|dark|system   (default system)
//   ?reduced=1                 harness preference; the browser's reduced-motion emulation controls motion
// Buttons in the toolbar drive the same card through its phases so the focus, the one-container rule and the
// countdown can be walked by keyboard. Nothing here is vendored into a lab: the lab passes its own human bodies.
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import AgentColumn from "./agent-run/AgentColumn.jsx";
import EvidenceColumn from "./agent-run/EvidenceColumn.jsx";
import AgentRunLayout from "./agent-run/AgentRunLayout.jsx";
import Beat from "./agent-run/Beat.jsx";
import { nowOf } from "./agent-run/nowLine.js";
import { governanceOf } from "./agent-run/governance.js";
import { useRevealedHops } from "./agent-run/useRevealedHops.js";
import { UC1_RUN } from "./evidence/fixtures";
import "./standalone-ui.css";
import "./layout.css";
import "./app.css";
import "./agent-run/agent-run.css";

const params = new URLSearchParams(location.search);
const theme = params.get("theme") || "system";

function Harness() {
  const [turns, setTurns] = useState([]);
  const [beat, setBeat] = useState(null);
  const [outcome, setOutcome] = useState("");
  const [ttl, setTtl] = useState(125);
  const [failNext, setFailNext] = useState(false);
  const [runKey, setRunKey] = useState("run-1");
  const live = useRevealedHops({ hops: UC1_RUN, runKey });
  const now = nowOf(live);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme === "system" ? "light dark" : theme;
  }, []);

  const open = () => {
    setOutcome("");
    setTurns([{ id: 1, you: "Move $300 from my checking account to Alex's mortgage", who: "Agent", text: "That amount needs an approval. I am holding here until you answer.", governance: governanceOf(UC1_RUN) }]);
    setBeat({ key: "b" });
  };
  const decide = (kind) => async () => {
    await new Promise((r) => setTimeout(r, 300));
    if (failNext || kind === "deny-fail") return { outcome: "failed", message: "The gateway did not record that decision. Try again." };
    if (kind === "deny") return { outcome: "denied" };
    if (kind === "expire") return { outcome: "lapsed" };
    return { outcome: "receipt", receipt: `rc-${Math.floor(Date.now() / 1000) % 100000}`, expiresAt: new Date(Date.now() + ttl * 1000).toISOString() };
  };
  const reset = () => { setBeat(null); setTurns([]); setOutcome(""); setRunKey(`run-${Date.now()}`); };

  return (
    <main style={{ padding: "16px", display: "grid", gap: "12px" }}>
      <h1 style={{ margin: 0, fontSize: "var(--fs-lg)" }}>A3 · Approval Beat docked in the chat</h1>
      <p style={{ margin: 0 }}>
        Theme <b>{theme}</b> (use <code>?theme=dark</code> / <code>?theme=light</code>). Reduced motion:{" "}
        <b>{params.get("reduced") === "1" ? "requested in the URL; also honour your OS setting" : "follows your OS setting"}</b>.
        {" "}The card keeps one container and focus returns to the composer when it closes.
      </p>
      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
        <button type="button" className="quiet" onClick={open}>Open the approval card</button>
        <button type="button" className="quiet" onClick={() => setFailNext((v) => !v)} aria-pressed={failNext}>{failNext ? "Next decision fails" : "Next decision succeeds"}</button>
        <button type="button" className="quiet" onClick={() => setTtl((v) => (v === 125 ? 4 : 125))}>Receipt lifetime: {ttl}s</button>
        <button type="button" className="quiet" onClick={reset}>Reset</button>
        <label style={{ display: "flex", alignItems: "center", gap: "4px" }}>
          <input type="checkbox" checked={Boolean(beat?.withBody)} onChange={(e) => setBeat((b) => (b ? { ...b, withBody: e.target.checked } : b))} /> MFA code body (lab content)
        </label>
      </div>
      <p role="status" style={{ margin: 0 }}>{outcome}</p>
      <AgentRunLayout
        agent={<AgentColumn
          agent={{ initials: "AG", name: "AirGuard refunds agent", actingFor: "Alex Rivera" }}
          status={beat ? "held" : "ready"}
          now={now}
          turns={turns}
          chips={{ label: "What to type", items: [{ id: "refund", text: "Refund $300 to Alex Rivera for the cancelled AirGuard flight AG-204", onPick: open }, { id: "deny", text: "Transfer with the wrong scope (refused)", onPick: open, stops: true }] }}
          picker={{ heading: "What to type", label: "Pick a prompt to run", groups: [
            { label: "Runs here", items: [{ id: "p1", text: "Refund $300", onPick: open }, { id: "p2", text: "Show my balance", onPick: open }] },
            { label: "Opens its own app", items: [{ id: "p3", text: "Open the receipts app", onPick: open }] },
          ] }}
          composer={{ kind: "chat", onSubmit: () => open(), running: false, placeholder: "Ask the agent to refund a passenger" }}
          beat={beat ? <Beat title="Approve moving $300?" description="The agent asked PingOne Authorize; the policy needs a human for this amount."
            runKey={beat.key} steps={["Request", "Policy", "Human", "Receipt", "Executed"]}
            onApprove={decide("approve")} onDeny={decide("deny")} onExpire={decide("expire")}
            onOutcome={(r) => setOutcome(`onOutcome: ${r.outcome} · ${r.phase}${r.receipt ? ` · ${r.receipt}` : ""}`)}
            onReset={reset}>
            {beat.withBody && <form onSubmit={(e) => e.preventDefault()} style={{ display: "grid", gap: "4px" }}>
              <label htmlFor="harness-code">Six-digit code</label>
              <input id="harness-code" inputMode="numeric" autoComplete="one-time-code" placeholder="123456" />
            </form>}
          </Beat> : null}
        />}
        evidence={<EvidenceColumn hops={UC1_RUN} shown={live.shown} started decision={live.done ? { outcome: "HOLD", text: "Waiting for a human approval." } : null} />}
      />
    </main>
  );
}

createRoot(document.getElementById("root")).render(<Harness />);
