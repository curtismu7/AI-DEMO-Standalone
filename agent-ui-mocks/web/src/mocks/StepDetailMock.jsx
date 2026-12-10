import { useEffect, useState } from "react";
import ShellBar from "../top-menu/ShellBar.jsx";
import { applyFontSize } from "../top-menu/TopMenu.jsx";
import StepDetailPanel from "../evidence/StepDetailPanel.jsx";
import CallLine from "../evidence/CallLine.jsx";
import { callOf, recordedDetail } from "../evidence/calls.js";
import { Tag } from "../evidence/Tag.jsx";
import { actorOf, laneStroke, laneVar, readsReal, stepKey, txt, verdictState, verdictWord } from "../evidence/lanes.js";
import { UC1_DENY_RUN, UC1_RUN } from "../evidence/fixtures.js";
import "../top-menu/top-menu.css";
import "./step-detail-mocks.css";

// Comparison-only presentations. Technical evidence is always the unmodified shared panel,
// selecting the same hop: redaction, claim diffs, decoded tokens and preferences are not rederived.

const VARIANTS = [
  { id: "brief", title: "Decision brief", text: "Start with the response. Open the complete technical panel only when a stage, claim or payload needs inspection." },
  { id: "technical", title: "Technical workspace", text: "Inspect the intact shared panel with the run as a horizontal index. No evidence needs disclosing." },
  { id: "guided", title: "Guided walkthrough", text: "Read where the call sits, what it shows and why the control behaves this way before inspecting raw evidence." },
  { id: "incumbent", title: "Current panel", text: "The unmodified shared panel, shown without the sequence or movie reel around it for a like-for-like comparison." },
];
const has = (v) => Boolean(v);

function StepRail({ hops, selected, onSelect, label = "Steps in this run" }) {
  const move = (e, hop) => {
    const next = stepKey(e, hop.n, hops.map((h) => h.n), onSelect);
    if (next != null) e.currentTarget.closest("ol")?.querySelector(`[data-hop="${next}"]`)?.focus();
  };
  return (
    <nav className="sdm-rail" aria-label={label} data-testid="step-rail">
      <ol className="sdm-rail__list" role="group" aria-label={label}>
        {hops.map((hop) => (
          <li key={hop.n}>
            <button type="button" data-hop={hop.n} className="sdm-rail__step" aria-current={hop.n === selected ? "step" : undefined}
              data-verdict={hop.verdict || "ok"} tabIndex={hop.n === selected || (selected == null && hop === hops[0]) ? 0 : -1}
              onClick={() => onSelect?.(hop.n)} onKeyDown={(e) => move(e, hop)}
              aria-label={`${hop.n} of ${hops.length} ${txt(hop.title)}, ${verdictWord(hop.verdict)}`}>
              <span className="sdm-rail__n" aria-hidden="true">{hop.n}</span>
              <span className="sdm-rail__copy"><b>{txt(hop.title)}</b><small>{verdictWord(hop.verdict)}</small></span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}

function StepLead({ hop, children }) {
  const real = readsReal(hop, [hop]);
  return (
    <div className="sdm-lead">
      <span className="sdm-lead__eyebrow">Step {hop.n}</span>
      <div className="sdm-lead__title"><h3>{txt(hop.title)}</h3><Tag state={verdictState(hop.verdict)}>{verdictWord(hop.verdict)}</Tag>{hop.mock && <Tag state="info">MOCK</Tag>}</div>
      <p>{txt(hop.narrative || hop.label || hop.title)}</p>
      <p className="sdm-route"><span style={{ "--lane": laneVar(hop.from), "--lane-stroke": laneStroke(hop.from) }}>{actorOf(hop.from, real).label}</span><span aria-hidden="true">→</span><span style={{ "--lane": laneVar(hop.to), "--lane-stroke": laneStroke(hop.to) }}>{actorOf(hop.to, real).label}</span></p>
      {children}
    </div>
  );
}

function CheckList({ stages = [], testId = "step-checks" }) {
  if (!has(stages)) return null;
  return <ol className="sdm-checks" data-testid={testId}>{stages.map((stage, i) => <li key={`${stage.name}-${i}`} data-result={stage.result}><Tag state={stage.result === "fail" ? "bad" : stage.result === "skip" ? "info" : "ok"}>{txt(stage.result)}</Tag><div><b>{txt(stage.name)}</b>{stage.note && <p>{txt(stage.note)}</p>}</div></li>)}</ol>;
}

function Disclosure({ label, children }) {
  return (
    <details className="sdm-disclosure">
      <summary aria-label={label}>{label}</summary>
      {children}
    </details>
  );
}

// A refusal after the gateway is attributed to the most recent recorded gateway decision.
// This is a reference to the intact fixture, not a second decision or redaction implementation.
function refusalChecks(hops, hop) {
  if (hop.stages) return hop.stages;
  const at = hops.findIndex((h) => h.n === hop.n);
  return hops.slice(0, at).toReversed().find((h) => h.stages)?.stages ?? [];
}

function DecisionBrief({ hop, hops, onSelect }) {
  const denied = hop.verdict === "deny";
  const errored = hop.verdict === "error";
  const skipped = hop.verdict === "skip";
  const status = callOf(hop, hops).response?.status;
  const failed = Number.isFinite(status) && status >= 400;
  const pending = ["held", "obligation"].includes(hop.verdict) || hop.decision?.outcome === "HOLD";
  const completed = !skipped && !denied && !errored && !pending && !failed && (hop.verdict || hop.decision?.outcome);
  return (
    <>
      <StepLead hop={hop} />
      <div className="sdm-call"><CallLine hop={hop} hops={hops} testId="step-call" /></div>
      {denied ? (
        <section className="sdm-dossier" aria-labelledby="sdm-denial-title">
          <div className="sdm-section-heading"><span className="sdm-index">01</span><h4 id="sdm-denial-title">The control stopped the call</h4></div>
          <p className="sdm-decision" data-testid="brief-decision"><Tag state="bad">{txt(hop.decision?.outcome || verdictWord(hop.verdict))}</Tag>{hop.decision?.by && <span> by {txt(hop.decision.by)}</span>}</p>
          {has(hop.decision?.reasons) && <ul className="sdm-reasons" data-testid="denial-reasons">{hop.decision.reasons.map((reason, i) => <li key={i}>{txt(reason)}</li>)}</ul>}
          <p className="sdm-subheading">Checks completed before this outcome</p>
          <CheckList stages={refusalChecks(hops, hop)} testId="refusal-checks" />
        </section>
      ) : errored ? (
        <section className="sdm-dossier" aria-labelledby="sdm-error-title">
          <div className="sdm-section-heading"><span className="sdm-index">01</span><h4 id="sdm-error-title">The step returned an error</h4></div>
          <p className="sdm-decision" data-testid="brief-decision"><Tag state="bad">{txt(hop.decision?.outcome || verdictWord(hop.verdict))}</Tag></p>
          <CheckList stages={hop.stages} testId="error-checks" />
        </section>
      ) : skipped ? (
        <section className="sdm-dossier sdm-dossier--skip" aria-labelledby="sdm-skip-title">
          <div className="sdm-section-heading"><span className="sdm-index">01</span><h4 id="sdm-skip-title">The requested step did not run</h4></div>
          <p className="sdm-decision" data-testid="brief-decision"><Tag state={verdictState(hop.verdict)}>{verdictWord(hop.verdict)}</Tag></p>
          {has(refusalChecks(hops, hop)) && <p className="sdm-subheading">Earlier gateway checks</p>}
          <CheckList stages={refusalChecks(hops, hop)} testId="refusal-checks" />
        </section>
      ) : (
        <section className={completed ? "sdm-dossier sdm-dossier--permit" : "sdm-dossier"} aria-labelledby="sdm-response-title">
          <div className="sdm-section-heading"><span className="sdm-index">01</span><h4 id="sdm-response-title">{completed ? "The requested step completed" : failed ? "The requested step returned an unsuccessful response" : "The requested step’s recorded outcome"}</h4></div>
          <p className="sdm-decision" data-testid="brief-decision"><Tag state={verdictState(hop.verdict)}>{txt(hop.decision?.outcome || verdictWord(hop.verdict))}</Tag>{hop.decision?.by && <span> by {txt(hop.decision.by)}</span>}</p>
          <CheckList stages={hop.stages} />
        </section>
      )}
      <Disclosure label="Show all technical evidence"><StepDetailPanel hops={hops} selected={hop.n} onSelect={onSelect} labId="step-detail-mock-brief" /></Disclosure>
      <p className="sdm-note"><b>Keep reading:</b> the full panel carries Answered by, Decided by, changes, decoded payloads and the specification exactly as the shared component records them.</p>
    </>
  );
}

function Guided({ hop, hops, onSelect }) {
  const at = hops.findIndex((h) => h.n === hop.n);
  const previous = hops[at - 1], next = hops[at + 1];
  const conclusive = hop.decision || ["deny", "skip"].includes(hop.verdict);
  return (
    <>
      <div className="sdm-walk-controls">
        <button type="button" aria-label="Previous step" disabled={!previous} onClick={() => previous && onSelect?.(previous.n)}>← Previous</button>
        <p aria-live="polite"><b>{at + 1}</b> of {hops.length} in this run</p>
        <button type="button" aria-label="Next step" disabled={!next} onClick={() => next && onSelect?.(next.n)}>Next →</button>
      </div>
      <div className="sdm-guided-grid">
        <section className="sdm-guided-stage" aria-label="Current call">
          <StepLead hop={hop} />
          <CallLine hop={hop} hops={hops} testId="step-call" />
        </section>
        <section className="sdm-guided-explain" data-testid="guided-explanation">
          <p className="sdm-started">What this step tells us</p>
          <h4>{txt(hop.fact || hop.title)}</h4>
          {hop.narrative && <p>{txt(hop.narrative)}</p>}
          {hop.note && <p>{txt(hop.note)}</p>}
          {hop.decision && <p><strong>{txt(hop.decision.outcome)}</strong>{hop.decision.by && <> · decided by {txt(hop.decision.by)}</>}</p>}
          {has(hop.decision?.reasons) && <ul className="sdm-reasons">{hop.decision.reasons.map((reason, i) => <li key={i}><code>{txt(reason)}</code></li>)}</ul>}
          <CheckList stages={hop.stages} testId="guided-checks" />
          {has(hop.claimDiff) && <p data-testid="guided-changes"><b>Claims changed:</b> {has(hop.claimDiff.changed) ? hop.claimDiff.changed.map(txt).join(", ") : "The recorded before and after claims differ."}</p>}
          {has(hop.kv) && <dl className="sdm-walk-kv" data-testid="guided-kv">{hop.kv.map(([key, value], i) => <div key={`${key}-${i}`}><dt>{txt(key)}</dt><dd>{txt(value)}</dd></div>)}</dl>}
          <h4>{hop.verdict === "error" ? "Recorded error explanation" : conclusive ? hop.verdict === "skip" ? "Why nothing happened" : "Why this outcome is expected" : "Why the call takes this route"}</h4>
          {hop.spec?.why ? <p>{txt(hop.spec.why)}</p> : <p>No specification explanation is recorded for this hop.</p>}
          {hop.spec?.failure && <p className="sdm-note"><b>Common failure:</b> {txt(hop.spec.failure)}</p>}
        </section>
      </div>
      <Disclosure label="Request, response and filter chain"><StepDetailPanel hops={hops} selected={hop.n} onSelect={onSelect} labId="step-detail-mock-guided" /></Disclosure>
      <p className="sdm-step-suggestion">{next ? <>Continue to step {next.n}, {txt(next.title)}, to see the next part of the recorded run.</> : "This is the final step in the current scenario."}</p>
    </>
  );
}

export function StepDetailAlternative({ hops = [], selected = null, onSelect, variant = "guided" }) {
  const hop = hops.find((h) => h.n === selected);
  if (!hop) return <p className="ev-empty">No step to inspect.</p>;
  return (
    <section className={variant === "brief" ? "sdm sdm-brief" : variant === "technical" ? "sdm sdm-technical" : "sdm sdm-guided"} data-testid={`step-detail-${variant}`}>
      <StepRail hops={hops} selected={hop.n} onSelect={onSelect} />
      {variant === "brief" ? <DecisionBrief hop={hop} hops={hops} onSelect={onSelect} />
        : variant === "technical" ? <div className="sdm-full-call"><CallLine hop={hop} hops={hops} testId="step-call" /></div>
          : null}
      {variant === "technical" ? <StepDetailPanel hops={hops} selected={hop.n} onSelect={onSelect} labId="step-detail-mock-technical" />
        : variant === "guided" ? <Guided hop={hop} hops={hops} onSelect={onSelect} />
          : variant === "incumbent" ? <StepDetailPanel hops={hops} selected={hop.n} onSelect={onSelect} labId="step-detail-mock-incumbent" />
            : null}
    </section>
  );
}

export function StepDetailMock() {
  const [variant, setVariant] = useState("guided");
  const [scenario, setScenario] = useState("deny");
  const [theme, setTheme] = useState("auto");
  const [fontSize, setFontSize] = useState("M");
  const hops = scenario === "permit" ? UC1_RUN : UC1_DENY_RUN;
  const [selected, setSelected] = useState(6);
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  useEffect(() => { applyFontSize(fontSize); }, [fontSize]);
  useEffect(() => () => { document.documentElement.style.removeProperty("--fs"); }, []);
  const currentVariant = VARIANTS.find((v) => v.id === variant) || VARIANTS[0];
  const switchScenario = (next) => {
    const target = next === "permit" ? UC1_RUN : UC1_DENY_RUN;
    const index = hops.findIndex((h) => h.n === selected);
    setScenario(next);
    setSelected(target.find((h) => h.n === selected)?.n ?? target[Math.max(0, Math.min(index, target.length - 1))]?.n ?? null);
  };
  const reset = () => { setVariant("guided"); setScenario("deny"); setSelected(6); };
  return (
    <div className="page sdm-page">
      <ShellBar brand={{ mark: "SD", name: "Step detail · comparison mock" }}
        mode={{ value: "mock", realAvailable: false, realHint: "Comparison mock only: Real is unavailable." }} theme={{ value: theme, onChange: setTheme }} fontSize={{ value: fontSize, onChange: setFontSize }} onReset={reset} />
      <p className="banner" role="note">SIMULATED: comparison only, using the shared recorded UC1 evidence fixtures. No tenant, gateway or identity provider is called.</p>
      <main className="sdm-main">
        <section className="sdm-intro" aria-labelledby="step-detail-title">
          <div><p className="sdm-started">One selected step · three reading priorities</p><h1 id="step-detail-title">Step Detail Panel alternatives</h1></div>
          <p>Compare hierarchy, not data. The current panel supplies all technical evidence and stays unchanged.</p>
        </section>
        <div className="sdm-toolbar" aria-label="Comparison controls">
          <p className="sdm-started">View</p>
          <div className="sdm-variants" role="group" aria-label="Step detail presentation">
            {VARIANTS.map((v) => <button key={v.id} type="button" aria-pressed={variant === v.id} onClick={() => setVariant(v.id)}>{v.title}</button>)}
          </div>
          <label>Presentation <select data-testid="step-detail-variant" value={variant} onChange={(e) => setVariant(e.target.value)}>{VARIANTS.map((v) => <option key={v.id} value={v.id}>{v.title}</option>)}</select></label>
          <label>Recorded run <select data-testid="step-detail-scenario" value={scenario} onChange={(e) => switchScenario(e.target.value)}><option value="permit">Allowed · scope present</option><option value="deny">Refused · insufficient scope</option></select></label>
          <button type="button" onClick={reset} aria-label="Reset comparison">Reset comparison</button>
        </div>
        <div className="sdm-direction"><h2>{currentVariant.title}</h2><p>{currentVariant.text}</p></div>
        <StepDetailAlternative hops={hops} selected={selected} onSelect={setSelected} variant={variant} />
        <p className="page"><b>Choice:</b> compare the owned Step Detail Panel mock alternatives for Decision-first clarity, Full technical detail, Call sequence clarity and Specification teaching; keep the incumbent component and its evidence intact. This is not a shared-kit adoption.</p>
      </main>
    </div>
  );
}
export default StepDetailMock;
