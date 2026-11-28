import { useState } from "react";
import Frame from "./Frame.jsx";
import AgentColumn from "../agent-run/AgentColumn.jsx";
import EvidenceColumn from "../agent-run/EvidenceColumn.jsx";
import AgentRunLayout from "../agent-run/AgentRunLayout.jsx";
import { useRevealedHops } from "../agent-run/useRevealedHops.js";
import PingSpinner from "../customer-agent/PingSpinner";
import { Json } from "../json/JsonPane.jsx";
import { UC1_RUN, UC1_DENY_RUN } from "../evidence/fixtures";

// MOCK 1 — a chat-agent lab (customer-agent, meridian-air, appfire class): the same tab pattern with the chat composer. "Agent run" is the
// FIRST and DEFAULT tab (owner 2026-11-28); the lab's existing Chat, Run history and Diagram tabs stay after it. The lab's own panels
// (here: the tool result in the real JsonPane) ride in EvidenceColumn's children, so nothing the lab had is dropped.
const PROMPTS = [
  { id: "bal", text: "Show Alex's account balance", run: UC1_RUN },
  { id: "mort", text: "Show my mortgage balance", run: UC1_RUN },
  { id: "deny", text: "Transfer with the wrong scope (refused)", run: UC1_DENY_RUN },
];
const TALK = [
  { id: "t1", title: "Set the scene", say: "A customer asks the agent for their balance. The agent never holds a password; everything is delegated." },
  { id: "t2", title: "Watch the chain build", say: "Each hop lands in the diagram as it happens. Click any hop for what it carried." },
];
const HELP = [{ heading: "Mock 1", body: "Agent run is the first and default tab. Chat, Run history and Diagram stay after it, and every panel the lab had stays under the reel." }];

// The reply comes from the run's own hops and verdict (nothing the engine did not produce).
const replyOf = (hops) => {
  const denied = hops.find((h) => h.verdict === "deny");
  if (denied) return { who: "Gateway", outcome: "DENY", text: `I could not complete that. The gateway refused the tool call (${denied.response?.body?.error || "refused"}). Nothing was sent to the tool.` };
  return { who: "Agent", outcome: "PERMIT", text: "Here is Alex's account balance, read through the gateway with the delegated token. The policy permitted it at call time." };
};

export default function ChatMock() {
  const live = useRevealedHops();
  const [prompt, setPrompt] = useState(PROMPTS[0].text);
  const [said, setSaid] = useState(null);
  const send = (text, run) => { setPrompt(text); setSaid(text); live.start(run); };
  const submit = () => send(prompt, (PROMPTS.find((p) => p.text === prompt) || PROMPTS[0]).run);
  const reply = live.done ? replyOf(live.hops) : null;
  const turns = said ? [{ id: "t", you: said, working: !live.done, workingNode: <PingSpinner size={28} label="Working on it…" />, ...(reply || {}) }] : [];
  const [tab, setTab] = useState("agent");
  const toolResult = live.shown.find((h) => h.kind === "tool-dispatched" && h.verdict === "ok");

  return (
    <Frame logo="MA" name="Meridian Air — agent demo" tag="Mock 1 · chat lab: Agent run is the default tab, every existing page kept" onReset={live.reset} talk={TALK} help={HELP}
      banner="SIMULATED, Mock mode: the hops come from the shared evidence fixtures. No tenant, gateway or identity provider is touched."
      nav={<>
        <button type="button" aria-current={tab === "agent" ? "page" : undefined} onClick={() => setTab("agent")}>Agent run <span className="newdot" aria-label="new">new</span></button>
        {[["chat", "Chat"], ["history", "Run history"], ["diagram", "Diagram"]].map(([k, l]) => <button key={k} type="button" aria-current={tab === k ? "page" : undefined} onClick={() => setTab(k)}>{l}</button>)}</>}>
      {tab !== "agent" ? <p className="empty-state" data-testid="existing-page">The existing <b>{{ chat: "Chat", history: "Run history", diagram: "Diagram" }[tab]}</b> page: unchanged, exactly as it is in the lab today (placeholder in this mock).</p> : <AgentRunLayout
        agent={<AgentColumn
          agent={{ initials: "AI", name: "Meridian agent", actingFor: "Alex · Meridian Air" }}
          status={live.running ? "running" : live.done ? "done" : "ready"}
          starter={{ title: "Meridian agent at Meridian Air", blurb: "Type what a traveller would say. Each prompt runs one use case and the evidence column draws every hop." }}
          turns={turns}
          chips={{ label: "What to type", items: PROMPTS.map((p) => ({ id: p.id, text: p.text, onPick: () => send(p.text, p.run) })) }}
          composer={{ kind: "chat", value: prompt, onChange: setPrompt, onSubmit: submit, running: live.running, placeholder: "Type what a traveller would say" }} />}
        evidence={
          <EvidenceColumn hops={live.hops.length ? live.hops : UC1_RUN} shown={live.shown} started={live.started} selected={live.selected} onSelect={live.setSelected}
            decision={reply && { outcome: reply.outcome, text: reply.outcome === "PERMIT" ? "The delegated token carried the right scope; the gateway passed; the policy permitted at call time." : "The gateway refused the tool call: insufficient scope. Nothing reached the tool." }}>
            {toolResult && (
              <section className="card card--neutral" aria-label="Tool result (lab panel, kept)" data-testid="kept-panel">
                <h3>Tool result <span className="ev-muted">— this lab's own panel, kept as it was</span></h3>
                <Json value={toolResult.response.body} label="tools/call response" testId="tool-result" hot={["tool", "isError"]} />
              </section>
            )}
          </EvidenceColumn>} />}
    </Frame>
  );
}
