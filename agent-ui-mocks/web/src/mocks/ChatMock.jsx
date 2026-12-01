import { useEffect, useState } from "react";
import Frame from "./Frame.jsx";
import AgentColumn from "../agent-run/AgentColumn.jsx";
import EvidenceColumn from "../agent-run/EvidenceColumn.jsx";
import AgentRunLayout from "../agent-run/AgentRunLayout.jsx";
import { useRun } from "./useRun.js";
import { nowOf } from "../agent-run/nowLine.js";
import { governanceOf } from "../agent-run/governance.js";
import { Json } from "../components/JsonPane.jsx";
import { UC1_RUN, UC1_DENY_RUN } from "../evidence/fixtures";

// MOCK 1 — a chat-agent lab (customer-agent, meridian-air, appfire class): the same tab pattern with the chat composer. "Agent run" is the
// FIRST and DEFAULT tab (owner 2026-11-28); the lab's existing Chat, Run history and Diagram tabs stay after it. The lab's own panels
// (here: the tool result in the real JsonPane) ride in EvidenceColumn's children, so nothing the lab had is dropped.
const PROMPTS = [
  { id: "bal", text: "Show Alex's account balance", run: UC1_RUN, answer: "Here is Alex's account balance, read through the gateway with the delegated token. The policy permitted it at call time.", more: ["What is in my checking account?", "How much money do I have right now?"] },
  { id: "mort", text: "Show my mortgage balance", run: UC1_RUN, answer: "Here is the mortgage balance, read through the gateway with the delegated token. The policy permitted it at call time.", more: ["How much do I still owe on the house?", "What is my mortgage payoff amount?"] },
  { id: "deny", text: "Transfer with the wrong scope (refused)", run: UC1_DENY_RUN, answer: null, more: ["Move 5,000 to savings", "Send 200 to Sam"] },
];
// every phrasing of a use case runs that use case
const norm = (s) => String(s).trim().replace(/\s+/g, " ").toLowerCase();
const PHRASES = PROMPTS.flatMap((p) => [p.text, ...p.more].map((t) => ({ text: t, run: p.run, answer: p.answer })));
const TALK = [
  { id: "t1", title: "Set the scene", say: "A customer asks the agent for their balance. The agent never holds a password; everything is delegated." },
  { id: "t2", title: "Watch the chain build", say: "Each hop lands in the diagram as it happens. Click any hop for what it carried." },
];
const HELP = [{ heading: "Mock 1", body: "Agent run is the first and default tab. Chat, Run history and Diagram stay after it, and every panel the lab had stays under the reel." }];

// The reply comes from the run's own hops and verdict (nothing the engine did not produce).
const replyOf = (hops, answer) => {
  const denied = hops.find((h) => h.verdict === "deny");
  if (denied) return { who: "Gateway", outcome: "DENY", text: `I could not complete that. The gateway refused the tool call (${denied.response?.body?.error || "refused"}). Nothing was sent to the tool.` };
  return { who: "Agent", outcome: "PERMIT", text: answer };
};

export default function ChatMock() {
  const live = useRun();
  const [turns, setTurns] = useState([]);   // a real chat keeps every turn, so the conversation scrolls
  const [sel, setSel] = useState(PROMPTS[0]); // the use case just selected: its possible prompts are in the drop-down
  const [history, setHistory] = useState([]);
  const [answer, setAnswer] = useState(null);   // the answer of the run on screen (from the prompt that started it)
  const busy = turns.some((t) => t.working);
  const send = (text, run, ans) => { if (busy) return; setAnswer(ans); setHistory((h) => [...h, text]); setTurns((t) => [...t, { id: t.length + 1, you: text, working: true }]); live.start(run); };
  const pick = (p) => { setSel(p); send(p.text, p.run, p.answer); };
  const submit = (text) => {
    const hit = PHRASES.find((x) => norm(x.text) === norm(text));
    // Words the scripted agent does not know get an honest answer, not another prompt's reply (the answer must come from a run).
    if (!hit) { if (!busy) { setHistory((h) => [...h, text]); setTurns((t) => [...t, { id: t.length + 1, you: text, who: "Agent", text: "I have no scripted answer for that. Try one of the prompts under What to type, or pick one from the drop-down.", call: null }]); } return; }
    setSel(PROMPTS.find((p) => p.run === hit.run && [p.text, ...p.more].includes(hit.text)) || sel); send(text, hit.run, hit.answer); };
  const reply = live.done ? replyOf(live.hops, answer) : null;
  // Associate the actual tool dispatch and its run with this turn, not with a later run selected in the inspector.
  const answerHop = [...live.hops].reverse().find((h) => h.kind === "tool-dispatched" && h.to === "mcp");
  useEffect(() => { if (live.done) setTurns((t) => t.map((x, i) => (i === t.length - 1 && x.working ? { id: x.id, you: x.you, ...replyOf(live.hops, answer), governance: governanceOf(live.hops), call: answerHop ? { hop: answerHop, hops: live.hops } : null } : x))); }, [live.done]); // eslint-disable-line react-hooks/exhaustive-deps
  const [tab, setTab] = useState("agent");
  const toolResult = live.shown.find((h) => h.kind === "tool-dispatched" && h.verdict === "ok");

  return (
    <Frame logo="MA" name="Meridian Air — agent demo" tag="Mock 1 · chat lab: Agent run is the default tab, every existing page kept" onReset={() => { live.reset(); setTurns([]); setHistory([]); }} talk={TALK} help={HELP}
      nav={<>
        <button type="button" aria-current={tab === "agent" ? "page" : undefined} onClick={() => setTab("agent")}>Agent run <span className="newdot" aria-label="new">new</span></button>
        {[["chat", "Chat"], ["history", "Run history"], ["diagram", "Diagram"]].map(([k, l]) => <button key={k} type="button" aria-current={tab === k ? "page" : undefined} onClick={() => setTab(k)}>{l}</button>)}</>}>
      {tab !== "agent" ? <p className="empty-state" data-testid="existing-page">The existing <b>{{ chat: "Chat", history: "Run history", diagram: "Diagram" }[tab]}</b> page: unchanged, exactly as it is in the lab today (placeholder in this mock).</p> : <AgentRunLayout
        agent={<AgentColumn
          agent={{ initials: "AI", name: "Meridian agent", actingFor: "Alex · Meridian Air" }}
          now={nowOf(live)} status={live.running ? "running" : live.done ? (reply && reply.outcome === "DENY" ? "refused" : "done") : "ready"}
          starter={{ title: "Meridian agent at Meridian Air", blurb: "Type what a traveller would say. Each prompt runs one use case and the evidence column draws every hop." }}
          turns={turns} scrollKey={turns.map((t) => (t.working ? 1 : 0)).join("")}
          chips={{ label: "What to type", items: PROMPTS.map((p) => ({ id: p.id, text: p.text, onPick: () => pick(p), pressed: sel.id === p.id, stops: p.id === "deny" })) }}
          composer={{ kind: "chat", onSubmit: submit, running: live.running, maxLength: 400, placeholder: "Type what a traveller would say", history, suggestions: { label: `Possible prompts: ${sel.text}`, items: [sel.text, ...sel.more].map((t) => ({ id: t, text: t })) } }} />}
        evidence={
          <EvidenceColumn JsonView={Json} working={live.running} onReplay={live.replay} saveTurns={turns.slice(-1)} hops={live.hops.length ? live.hops : UC1_RUN} shown={live.shown} started={live.started} selected={live.selected} onSelect={live.setSelected}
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
