import { useState } from "react";
import SequenceView from "../evidence/SequenceView";
import MovieReel from "../evidence/MovieReel";
import StepDetailPanel from "../evidence/StepDetailPanel";
import TopologyView from "./TopologyView";
import TokensView from "./TokensView";

// The evidence column of the standard agent-run page. Four views of ONE run, chosen with small chips: Sequence (default; the live
// SequenceView, lanes drawn from the whole run via castHops so nothing shifts when a hop lands), Movie reel, Topology (diagram-kit)
// and Tokens. The step detail is always below, and a one-row reel strip under every view except Movie reel (which IS the reel).
// The selected hop is shared by every view. `views` limits the chips for a lab that has no tokens or topology to show.
//
//   hops       the whole run (castHops)           shown      the revealed slice (hops.slice(0, n))
//   views      subset of ["sequence","reel","topology","tokens"], default all   graph   optional diagram-studio graph for Topology   tokenKinds   extra token-issuing hop kinds
//   selected / onSelect                           decision   { outcome: "PERMIT"|"DENY"|"HOLD", text } after the run, else null
//   children   the lab's OWN panels (JsonPane result, GatewayTrace, RunObservability, ...). They stay mounted under the reel,
//              so converting a page to the standard never removes a feature.
const BANNER = { PERMIT: ["ALLOWED", "card--ok"], DENY: ["REFUSED", "card--bad"], HOLD: ["WAITING FOR APPROVAL", "card--warn"] };

const LABELS = { sequence: "Sequence", reel: "Movie reel", topology: "Topology", tokens: "Tokens" };

export default function EvidenceColumn({ hops, shown, selected, onSelect, decision, started, children, views = ["sequence", "reel", "topology", "tokens"], graph, tokenKinds, defaultView = "sequence" }) {
  const [view, setView] = useState(defaultView);
  const [word, cls] = decision ? BANNER[decision.outcome] || BANNER.PERMIT : [];
  return (
    <section className="evcol" aria-label="Evidence" data-testid="evidence-column">
      <header className="evcol__head">
        <h2 className="evcol__title"><span className="step-num" aria-hidden="true">2</span>Evidence</h2>
        <span className="ev-muted" data-testid="evidence-count">{started ? `${shown.length} of ${hops.length} hops` : "nothing run yet"}</span>
      </header>
      {decision && (
        <div className={`decision card ${cls}`} data-testid="decision">
          <strong>{word}</strong>
          <p className="ev-muted">{decision.text}</p>
        </div>
      )}
      <div className="evtabs" role="group" aria-label="Evidence view" data-testid="evidence-tabs">
        {views.map((v) => <button key={v} type="button" aria-pressed={view === v ? "true" : "false"} data-view={v} onClick={() => setView(v)}>{LABELS[v]}</button>)}
      </div>
      <div className="evcol__panel" data-testid="evpanel" data-view={view}>
        {view === "sequence" && <SequenceView hops={shown} castHops={hops} selected={selected} onSelect={onSelect} />}
        {view === "reel" && <div className="reel-main" aria-label="Movie reel"><MovieReel hops={shown} selected={selected} onSelect={onSelect} /></div>}
        {view === "topology" && <TopologyView hops={hops} shown={shown} selected={selected} onSelect={onSelect} graph={graph} />}
        {view === "tokens" && <TokensView shown={shown} selected={selected} onSelect={onSelect} tokenKinds={tokenKinds} />}
        <StepDetailPanel hops={shown} selected={selected} onSelect={onSelect} />
        {view !== "reel" && (
          <aside className="reel-vertical" aria-label="Movie reel, one row">
            <MovieReel hops={shown} selected={selected} onSelect={onSelect} />
          </aside>
        )}
        {children}
      </div>
    </section>
  );
}
