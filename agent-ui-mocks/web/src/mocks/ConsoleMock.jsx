import { useCallback, useEffect, useRef, useState } from "react";
import ConsoleViews, { nextConsoleStep } from "../agent-run/ConsoleViews.jsx";
import ShellBar from "../top-menu/ShellBar.jsx";
import AgentColumn from "../agent-run/AgentColumn.jsx";
import Beat from "../agent-run/Beat.jsx";
import EvidenceColumn from "../agent-run/EvidenceColumn.jsx";
import "../agent-run/console.css";
import "../top-menu/top-menu.css";
import "../agent-run/consumer.css";
import "../evidence/evidence.css";
import "./ConsoleMock.css";
import { useRun } from "./useRun.js";
import { nowOf } from "../agent-run/nowLine.js";
import { norm } from "../agent-run/tryNext.js";
import { governanceOf } from "../agent-run/governance.js";
import { Json } from "../components/JsonPane.jsx";
import { UC1_RUN, UC1_DENY_RUN } from "../evidence/fixtures";
import { groupConsoleRoutes } from "../agent-run/TopologyView.jsx";

const PROMPTS = [
  { id: "bal", text: "Show Alex's account balance", category: "Permitted requests", run: UC1_RUN, answer: "Here is Alex's account balance, read through the gateway with the delegated token." },
  { id: "delegation", text: "How does the agent get permission to read Alex's account?", category: "Permitted requests", run: UC1_RUN, answer: "The recorded run exchanges the user and agent tokens for a delegated token narrowed to accounts:read, then reads Alex's balance." },
  { id: "least-privilege", text: "Show how the agent's access is limited to reading accounts", category: "Permitted requests", run: UC1_RUN, answer: "The user grants accounts:read; the exchanged token keeps that scope and names the agent in act. The gateway and tool check it before the balance is returned." },
  { id: "deny", text: "Try a balance read that the token's scope refuses", category: "Refusals and controls", run: UC1_DENY_RUN, answer: "The gateway refused this balance read. Nothing reached the banking tool." },
  { id: "scope-refusal", text: "What happens if the token lacks the required scope?", category: "Refusals and controls", run: UC1_DENY_RUN, answer: "The gateway returns insufficient_scope because accounts:read is absent. The tool never runs; that is the expected control working, not an outage." },
  { id: "no-tool", text: "Show that a refused request never reaches the banking tool", category: "Refusals and controls", run: UC1_DENY_RUN, answer: "The evidence stops at the gateway's refusal. The skipped tool entry confirms nothing was dispatched or half completed." },
];
export const INITIAL_GRAPH = {
  nodes: [
    { id: "browser", label: "Browser", sub: "Your browser" },
    { id: "idp", label: "Mock IdP", sub: "Sign-in & tokens" },
    { id: "bff", label: "BFF", sub: "The back end for the front end. A confidential client that keeps the tokens on the server and asks for the exchange." },
    { id: "gateway", label: "Gateway", sub: "Checks every call before a tool sees it: signature, audience, expiry, act, scope and edge policy." },
    { id: "authorize", label: "Authorize", sub: "The policy decision point. It answers PERMIT, DENY or a step-up for each call." },
    { id: "mcp", label: "MCP tool", sub: "The MCP server that runs the tool. It checks the bearer again instead of trusting the gateway." },
  ],
  edges: groupConsoleRoutes(UC1_RUN).map(({ h }) => {
    // Upper arcs separate adjacent calls; lower-side arcs separate their answers.
    // These are geometry only: no route is revealed until its recorded hop arrives.
    // Adjacent sign-in calls are straight links; replies use the lower-edge
    // corridor. Vertical row links and the shallow lower tool return stay clear
    // of every card in the 200px phone canvas, including its reserved controls.
    const request = [1, 3].includes(h.n);
    const sag = h.from === "gateway" && h.to === "mcp" ? 1 : h.to === "gateway" || h.from === "gateway" ? 1 : request ? 1 : 8;
    if (h.to === "gateway") return { id: `h${h.n}`, source: h.from, target: h.to, sourceHandle: "s-b", targetHandle: "t-t", sag };
    if (h.from === "gateway") return { id: `h${h.n}`, source: h.from, target: h.to, sourceHandle: "s-b", targetHandle: "t-b", sag };
    const side = request ? (h.from === "bff" ? "l" : "r") : "b";
    const returnTarget = request ? (h.from === "bff" ? "r" : "l") : side;
    return { id: `h${h.n}`, source: h.from, target: h.to, sourceHandle: `s-${side}`, targetHandle: `t-${returnTarget}`, sag };
  }),
};
// The refusal records no policy decision or tool call. Retain its neutral
// gateway return without the permitted run's authorize/tool route geometry.
export const REFUSAL_GRAPH = {
  ...INITIAL_GRAPH,
  edges: [...INITIAL_GRAPH.edges.slice(0, 4), { id: "h5", source: "bff", target: "gateway", sourceHandle: "s-b", targetHandle: "t-b", sag: 28, phoneAt: { x: 100, y: 250 } }, { id: "refusal-return", source: "gateway", target: "bff", sourceHandle: "s-b", targetHandle: "t-b", sag: 68, phoneAt: { x: 100, y: 290 } }],
};
const INTRO = {
  title: "Agent Console",
  summary: "Ask about an account. The agent calls the banking tools through a gateway on your behalf.",
  steps: [
    { label: "You ask", text: "Pick a preset to fill Chat, watch it, then let it send; or type your own message and press Send." },
    { label: "The agent gets authority", text: "The run signs in and records the delegated token exchange." },
    { label: "Gateways check", text: "The request and its policy decision happen before the tool." },
    { label: "You see the evidence", text: "Only the requests, responses and tokens this run reported appear." },
  ],
  apis: [
    { term: "tools/call", description: "The agent's tool request, after the gateway's check.", example: "POST https://mcp.fabrikam.example/mcp" },
    { term: "Token exchange", description: "RFC 8693 delegation, with the agent named in act.", example: "POST https://idp.mock.example/as/token" },
  ],
};
const replyOf = (hops, answer) => ({ text: answer, outcome: hops.some((h) => h.verdict === "deny" || h.verdict === "error") ? "DENY" : hops.some((h) => h.verdict === "held") ? "HOLD" : "PERMIT" });

export default function ConsoleMock({ externalHeader = false, stress = false }) {
  const [headerExtra, setHeaderExtra] = useState(null);
  const [consoleView, setConsoleView] = useState("console");
  const [story, setStory] = useState("demo");
  const onViewChange = useCallback((view, extra) => { setConsoleView(view); setHeaderExtra(extra); }, []);
  const live = useRun();
  const [turns, setTurns] = useState([]);
  const [approval, setApproval] = useState(stress ? "pending" : null);
  const [decision, setDecision] = useState(null);
  const [history, setHistory] = useState([]);
  const [answer, setAnswer] = useState(null);
  const [selectedRun, setSelectedRun] = useState(null);
  const [draft, setDraft] = useState("");
  const [mode, setMode] = useState("mock"); // recorded Real exercises the same UI without contacting a tenant
  useEffect(() => { sessionStorage.setItem("agentRun.console:agent-ui-mocks-console", JSON.stringify("console")); }, []);
  const busy = approval === "pending" || live.running || Boolean(live.hops.length && !live.done) || turns.some((t) => t.working);
  const sentRun = useRef(null); // synchronous dispatch guard: a reveal's quiet gaps do not release it
  useEffect(() => { if (live.done && sentRun.current === live.runKey) sentRun.current = null; }, [live.done, live.runKey]);
  const submit = (text) => {
    if (busy || sentRun.current != null) return;
    const hit = PROMPTS.find((p) => norm(p.text) === norm(text));
    // This recorded agent-only arrival is neither a visitor turn nor composer history.
    if (norm(text) === norm("Simulate a later reply")) {
      setTurns((old) => [...old, { id: old.length + 1, who: "Agent", text: "A recorded reply arrived while you were reading earlier context." }]);
      setDraft("");
      return;
    }
    setHistory((old) => [...old, text]);
    if (!hit) {
      setTurns((old) => [...old, { id: old.length + 1, you: text, text: "This mock has no example run for that request. Choose a preset to see its recorded evidence." }]);
      setDraft("");
      return;
    }
    sentRun.current = live.runKey + 1;
    setAnswer(hit.answer);
    setSelectedRun(hit.id);
    setDraft("");
    setTurns((old) => [...old, { id: old.length + 1, you: text, working: true }]);
    live.start(hit.run);
  };
  const liveControl = live;
  const reply = liveControl.done ? replyOf(liveControl.hops, answer) : null;
  useEffect(() => { if (live.done) setTurns((old) => old.map((turn, i) => (i === old.length - 1 && turn.working ? { id: turn.id, you: turn.you, ...replyOf(live.hops, answer), governance: governanceOf(live.hops), steps: live.hops } : turn))); }, [live.done]); // eslint-disable-line react-hooks/exhaustive-deps
  const reset = () => { sentRun.current = null; live.reset(); setTurns([]); setApproval(null); setDecision(null); setHistory([]); setDraft(""); setAnswer(null); setSelectedRun(null); };
  const step = nextConsoleStep({ hops: live.hops, live: liveControl });
  const evidence = <EvidenceColumn JsonView={Json} working={live.running} onReplay={live.replay} saveTurns={turns.slice(-1)} hops={live.hops.length ? live.hops : UC1_RUN} shown={live.shown} started={live.started} selected={live.selected} onSelect={live.setSelected} runKey={live.runKey} flowControls={liveControl}
    decision={reply && { outcome: reply.outcome, text: reply.outcome === "PERMIT" ? "The delegated token carried the right scope; the gateway passed; the policy permitted at call time." : "The gateway refused the tool call. Nothing reached the banking tool." }} />;
  const shellBar = { brand: { mark: "AC", name: externalHeader ? "External Console shell" : "Agent Console kit" }, mode: { value: mode, onChange: setMode }, onReset: reset,
    demoStory: { value: story, onChange: setStory },
    ...(externalHeader ? { returnTo: { href: "https://example.invalid/return", label: "Other lab" } } : {}) };
  const labExtra = { node: <span className="tbtn tbtn--squeeze hide-sm" title="External shell lab control">Lab control</span>, sheet: <span className="tbtn">Lab control</span> };
  const agent = <AgentColumn agent={{ initials: "BA", name: "Banking agent", actingFor: "Alex" }}
    now={approval === "pending" || approval === "refused" ? { state: approval === "pending" ? "held" : "refused", word: approval === "pending" ? "Waiting" : "Denied", text: approval === "pending" ? "This recorded request needs a response." : "Start over to choose another recorded request.", announce: "" } : nowOf(liveControl)}
    beat={approval === "pending" ? <Beat title="Approve the deliberately long recorded request" phase={approval} onApprove={() => { setApproval(null); setDecision("granted"); }} onDeny={() => { setApproval(null); setDecision("refused"); }}
      receipt={<div><p>{Array.from({ length: 18 }, (_, index) => `Approval row ${index + 1}: the recorded policy explanation wraps on desktop and phone without moving Send outside Chat.`).join(" ")}</p><p style={{ height: "900px" }}>End of the recorded approval.</p></div>} /> : null}
    foot={decision ? <p data-testid="mock-beat-receipt">Recorded request {decision === "refused" ? "denied" : "approved"}; the held lock is released.</p> : undefined}
    live={liveControl} status={live.running ? "running" : reply?.outcome === "DENY" ? "refused" : reply ? "done" : "ready"}
    starter={{ title: "Ask the banking agent", blurb: "Pick a preset to fill Chat, watch it, then let it send; or type and Send. Step reveals one entry of a paused run." }} turns={turns} scrollKey={turns.map((t) => (t.working ? 1 : 0)).join("")}
    composer={{ kind: "chat", value: draft, onChange: setDraft, onSubmit: () => submit(draft), running: busy, maxLength: 400, placeholder: "Ask about Alex's account", history, step: { disabled: !step, onStep: () => { if (step) live.stepForward(); }, title: step ? "Reveal one entry from the current run; sends nothing" : live.held ? "The current step is held; answer its approval before revealing another entry" : "Available while an existing run is paused with another entry to reveal" } }} />;
  return <>
    {externalHeader && <ShellBar {...shellBar} demoStory={consoleView === "details" ? shellBar.demoStory : undefined}
      extra={{ node: <>{labExtra.node}{headerExtra?.node}</>, sheet: <>{labExtra.sheet}{headerExtra?.sheet}</> }} />}
    <ConsoleViews labId="agent-ui-mocks-console" prompts={PROMPTS} usedPrompts={history} busy={busy} graph={selectedRun && PROMPTS.find((prompt) => prompt.id === selectedRun)?.run === UC1_DENY_RUN ? REFUSAL_GRAPH : INITIAL_GRAPH}
      externalHeader={externalHeader} onViewChange={onViewChange}
      shellBar={shellBar} run={{ ...liveControl, onSelect: live.setSelected, JsonView: Json, mode, runKey: live.runKey, decision: reply && { outcome: reply.outcome, text: reply.outcome === "PERMIT" ? "The delegated token carried the right scope; the gateway passed; the policy permitted at call time." : "The gateway refused the tool call. Nothing reached the banking tool." } }} intro={INTRO} agent={agent}
      layoutProps={{ onStartOver: reset, evidence }} details={(slot) => <main id="main" className="agent-mock-main">{slot}</main>} />
  </>;
}
