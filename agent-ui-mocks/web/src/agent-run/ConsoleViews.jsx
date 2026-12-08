import { useCallback, useState } from "react";
import { createPortal } from "react-dom";
import ShellBar from "../top-menu/ShellBar.jsx";
import StepDetailPanel from "../evidence/StepDetailPanel.jsx";
import ConsumerViews from "./ConsumerViews";
import AgentRunLayout from "./AgentRunLayout";
import FullScreen from "./FullScreen";
import ViewSwitch from "./ViewSwitch";
import TopologyView from "./TopologyView";
import TokensView, { RawToken } from "./TokensView";
import { tokensOf } from "./tokenChain";
import { ConsumerViewContext } from "./consumerView";
import "./console.css";

export const consoleViewKey = (labId) => `agentRun.console:${labId}`;
export function startConsoleViewOf(labId, env, search = globalThis.location?.search || "") {
  try {
    const q = new URLSearchParams(search);
    if (q.has("details")) return "details";
    if (q.has("classic")) return "classic";
    if (q.has("full") || q.has("consumer")) return "classic";
  } catch { /* no address bar */ }
  try {
    const stored = sessionStorage.getItem(consoleViewKey(labId));
    const kept = ["console", "details", "classic"].includes(stored) ? stored : JSON.parse(stored || "null");
    if (["console", "details", "classic"].includes(kept)) return kept;
  } catch { /* no storage, or an older plain-text value */ }
  return ["console", "details", "classic"].includes(env) ? env : "console";
}
function useConsoleView(labId) {
  const [view, setView] = useState(() => {
    try { return startConsoleViewOf(labId, import.meta.env?.VITE_START_VIEW); } catch { return startConsoleViewOf(labId); }
  });
  const go = useCallback((next) => {
    if (!["console", "details", "classic"].includes(next)) return;
    setView(next);
    try { sessionStorage.setItem(consoleViewKey(labId), JSON.stringify(next)); } catch { /* this page only */ }
  }, [labId]);
  return [view, go];
}

// A banner quotes the run, never a guessed policy. Different protocol adapters record this at their own hop.
export function refusalOf(hops = []) {
  const hop = hops.find((h) => h?.verdict === "deny");
  if (!hop) return null;
  const body = hop.response?.body && typeof hop.response.body === "object" ? hop.response.body : {};
  const reason = hop.decision?.reasons?.filter(Boolean).join("; ") || body.error_description || body.reason || hop.label || hop.narrative;
  const policy = hop.decision?.by || hop.policy || body.policy;
  const bodyReason = body.error_description || body.reason;
  const detailedReason = [reason, bodyReason && !reason?.includes(bodyReason) ? bodyReason : null].filter(Boolean).join("; ");
  return { hop, policy, reason: [policy, policy && detailedReason !== policy && detailedReason ? ` — ${detailedReason}` : !policy ? detailedReason : ""].filter(Boolean).join("") || hop.title };
}

// Step is an action on the lab's existing reveal controller. No fetch, ask, replay, local hop index or other cursor.
export const nextConsoleStep = ({ hops = [], live = {} } = {}) =>
  !live.done && !live.playing && (live.shown?.length || 0) < hops.filter((h) => h && h.verdict !== "skip").length && typeof live.stepForward === "function";

function ConsolidatedToken({ token, mode, JsonView, onPop }) {
  return (
    <li className="console-token" data-testid={`console-token-${token.idx}`}>
      <details>
        <summary role="button" tabIndex={0} aria-label={`Expand ${token.role.toLowerCase()}`}><span>{token.idx}. {token.role}</span></summary>
        <button type="button" className="console-pop" onClick={onPop} aria-label={`Pop out token ${token.idx}`}>↗<span className="sr-only">Pop out token {token.idx}</span></button>
        <div className="console-token__evidence">
          {!token.payload && <p>{token.masked ? "Masked by the lab: not decoded on this page" : "Could not be read"}{token.unreadable && <code>{token.raw}</code>}</p>}
          {token.payload && <>
            {token.raw ? <RawToken raw={token.raw} /> : <p>The raw token is redacted in this mode; its decoded header and claims are below.</p>}
            {JsonView && <div className="tk-diff__cols"><JsonView value={token.header} label="Header: how it is signed" testId="console-token-header" /><JsonView value={token.payload} label="Claims: what it says" testId="console-token-claims" /></div>}
          </>}
          {mode === "mock" && <p className="console-mock">MOCK · from this lab’s example run. Decoding is not signature verification.</p>}
        </div>
      </details>
    </li>
  );
}

function TraceEntry({ hop, hops, expanded, onExpand, onPop, select, JsonView, labId }) {
  return (
    <li data-verdict={hop.verdict} data-testid={`console-trace-${hop.n}`}>
      <details open={expanded}>
        <summary role="button" tabIndex={0} aria-label={`Expand step ${hop.n}`} onClick={(e) => { e.preventDefault(); onExpand(expanded ? null : hop.n); }}><span>{hop.n}. {hop.title}</span></summary>
        <button type="button" className="console-pop" aria-label={`Pop out step ${hop.n}`} onClick={onPop}>↗<span className="sr-only">Pop out step {hop.n}</span></button>
        {expanded && <StepDetailPanel hops={hops} selected={hop.n} onSelect={select} onClose={() => onExpand(null)} JsonView={JsonView} labId={labId} />}
      </details>
    </li>
  );
}

function Console({ prompts, busy, onAsk, agent, labId, run, graph }) {
  const hops = run?.hops || [];
  const shown = run?.shown ?? run?.live?.shown ?? hops;
  const [traceExpanded, setTraceExpanded] = useState(null);
  const [expanded, setExpanded] = useState(null); // { kind, id }
  const refusal = refusalOf(shown);
  const selectedHop = expanded?.kind === "trace" ? hops.find((h) => h.n === expanded.id) : null;
  const selectedToken = expanded?.kind === "token" ? tokensOf(hops).find((t) => t.id === expanded.id) : null;
  const select = (n) => run?.onSelect?.(n);
  const step = nextConsoleStep({ hops, live: run?.live });
  const categories = [...new Set(prompts.filter(Boolean).map((p) => p.category))];
  const promptGroups = categories.map((category) => ({ category, items: prompts.filter((p) => p.category === category) }));
  const popToken = selectedToken && <TokensView shown={hops.filter((h) => selectedToken.seen.some((s) => s.n === h.n))} selected={selectedToken.seen[0]?.n} onSelect={select} JsonView={run?.JsonView} />;
  return (
    <main className="console-view" id="main" data-testid="console-view">
      <section className="console-diagram console-card" aria-label="Request flow">
        <h2 className="console-label">Request flow</h2>
        {refusal && <p className="console-refusal" role="status" data-testid="console-refusal"><strong>Refused at {refusal.hop.from}</strong>: {refusal.reason}</p>}
        {!hops.length ? <p className="console-empty" data-testid="console-empty-run">Ask the agent a question. Only the steps the run actually reports will appear here.</p> : (
          <TopologyView hops={hops} shown={shown} selected={run?.selected} onSelect={select} graph={graph} JsonView={run?.JsonView} runKey={run?.runKey} futureEdges />
        )}
      </section>
      <div className="console-grid">
        <section className="console-prompts console-card" aria-label="Preset prompts">
          <h2 className="console-label">Preset prompts</h2>
          {promptGroups.length ? promptGroups.map(({ category, items }) => (
            <div className="console-category" role="group" aria-label={category || "Prompts"} key={category || "Prompts"}>
              <h3>{category}</h3>
              {items.map((p) => <button type="button" key={p.id} aria-disabled={busy ? "true" : undefined} onClick={() => { if (!busy) onAsk?.(p.text); }} data-testid={`console-prompt-${p.id}`}>{p.text}</button>)}
            </div>
          )) : <p className="console-empty" data-testid="console-no-prompts">This lab supplies no preset prompts. Type a message in Chat instead.</p>}
        </section>
        <section className="console-chat console-card" aria-label="Chat">
          <div className="console-chat__head"><h2 className="console-label">Chat</h2><button type="button" className="console-step" aria-disabled={step ? undefined : "true"} title={step ? "Reveal one entry from the current run; sends nothing" : "Available while an existing run is paused with another entry to reveal"} onClick={() => { if (step) run.live.stepForward(); }}>Step</button></div>
          {agent}
        </section>
        <section className="console-trace console-card" aria-label="Trace">
          <h2 className="console-label">Trace</h2>
          {!shown.length ? <p className="console-empty">No trace entries yet. The run’s own requests and responses appear here.</p> : (
            <ol className="console-trace__list">{shown.filter(Boolean).map((h) => <TraceEntry key={h.n} hop={h} hops={hops} expanded={traceExpanded === h.n} onExpand={(n) => { setTraceExpanded(n); if (n != null) select(n); }} onPop={() => setExpanded({ kind: "trace", id: h.n })} select={select} JsonView={run?.JsonView} labId={labId} />)}</ol>
          )}
        </section>
        <section className="console-tokens console-card" aria-label="Active Tokens">
          <h2 className="console-label">Active Tokens {run?.mode === "mock" && <span>MOCK</span>}</h2>
          {!hops.length ? <p className="console-empty" data-testid="tokens-empty">No token has been carried yet. Nothing is fabricated for an empty run.</p> : (
            <ol className="console-token__list">{tokensOf(hops).map((token) => <ConsolidatedToken key={token.id} token={token} mode={run?.mode} JsonView={run?.JsonView} onPop={() => setExpanded({ kind: "token", id: token.id })} />)}</ol>
          )}
          {hops.length > 0 && tokensOf(hops).length === 0 && <p className="console-empty" data-testid="tokens-empty">This run carries no tokens.</p>}
        </section>
      </div>
      {selectedHop && <FullScreen label={`Trace step ${selectedHop.n}: ${selectedHop.title}`} onClose={() => setExpanded(null)}><StepDetailPanel hops={hops} selected={selectedHop.n} onSelect={(n) => { select(n); setExpanded({ kind: "trace", id: n }); }} onClose={() => setExpanded(null)} JsonView={run?.JsonView} labId={labId} /></FullScreen>}
      {selectedToken && <FullScreen label={`Active token ${selectedToken.idx}: ${selectedToken.role}`} onClose={() => setExpanded(null)}>{popToken}</FullScreen>}
    </main>
  );
}

// One lab element, one ShellBar, one agent host. All views move that same host; no view owns an AgentColumn.
// run: { hops (all reported), shown (revealed), live (the lab's useRevealedHops), selected, onSelect,
//        runKey, JsonView, expectAct, mode: "mock" | "real" }. Everything is derived from the existing run.
// classic: { site, prompts, user, greeting, story } reuses ConsumerViews unchanged, for a lab that already has it.
export default function ConsoleViews({ labId, prompts = [], busy = false, onAsk, shellBar = {}, agent, layoutProps = {}, details, overlays = null, run = {}, graph, classic = null }) {
  const [view, go] = useConsoleView(labId);
  const [host] = useState(() => {
    if (typeof document === "undefined") return null;
    const el = document.createElement("div");
    el.className = "console-agent-host";
    el.style.display = "contents";
    return el;
  });
  const slot = <div className="ca-slot" ref={(el) => { if (el && host && host.parentNode !== el) el.appendChild(host); }} data-testid="ca-agent-slot" />;
  const own = shellBar.extra;
  const ownNode = own && typeof own === "object" && "node" in own ? own.node : own;
  const ownSheet = own && typeof own === "object" && "sheet" in own ? own.sheet : null;
  const switches = (sheet = false) => <>
    {view !== "console" && <ViewSwitch sheet={sheet} label="Console view" onSwitch={() => go("console")} title="Back to the Console, same conversation" />}
    {view !== "details" && <ViewSwitch sheet={sheet} label="Show details" onSwitch={() => go("details")} title="Today’s agent and evidence page, same conversation" />}
    {classic && view !== "classic" && <ViewSwitch sheet={sheet} label="Classic view" onSwitch={() => go("classic")} title="The lab’s previous assistant, same conversation" />}
  </>;
  const extra = { node: <>{ownNode}{switches()}</>, sheet: <>{ownSheet}{switches(true)}</> };
  let page;
  if (view === "classic" && classic) page = <ConsumerViews {...classic} consumerView="classic" labId={classic.labId ?? labId} agentSlot={slot} onShowDetails={() => go("details")} overlays={null} />;
  else page = <><ShellBar {...shellBar} extra={extra} />{view === "console" ? <Console prompts={prompts} busy={busy} onAsk={onAsk} labId={labId} agent={slot} run={run} graph={graph} /> : view === "details" ? (typeof details === "function" ? details(slot) : details) : null}</>;
  return <ConsumerViewContext.Provider value={null}>{page}<AgentRunLayout {...layoutProps} labId={layoutProps.labId ?? labId} evidence={view === "details" ? layoutProps.evidence : null} agent={host && createPortal(<div className={view === "console" ? "console-agent" : "console-agent--standard"}>{agent}</div>, host)} />{overlays}</ConsumerViewContext.Provider>;
}
