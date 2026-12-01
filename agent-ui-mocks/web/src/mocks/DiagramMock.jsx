import { useEffect, useState } from "react";
import StepperBar from "../diagram-kit/controls/StepperBar.jsx";
import { useRunStepper } from "../diagram-kit/controls/useRunStepper.js";

const HOPS = [
  { n: 1, from: "browser", to: "agent", title: "Ask about a refund", kind: "user-request", verdict: "ok", mock: true },
  { n: 2, from: "agent", to: "gateway", title: "Check delegated authority", kind: "gateway-check", verdict: "ok", mock: true },
  { n: 3, from: "gateway", to: "hitl", title: "Ask the refund reviewer", kind: "hitl-receipt", verdict: "held", mock: true },
];
const ACTORS = [
  ["browser", "Browser"],
  ["agent", "The customer approval agent with a deliberately long name"],
  ["gateway", "Gateway"],
  ["hitl", "Human reviewer"],
];
const EMPTY = [];

/** A plain mock diagram isolates D7 from Motion and from Flow's own controls. */
export default function DiagramMock() {
  const [theme, setTheme] = useState(() => new URLSearchParams(location.search).get("theme") === "dark" ? "dark" : "light");
  const [runKey, setRunKey] = useState(0);
  const [empty, setEmpty] = useState(false);
  const [reduce, setReduce] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const changed = () => setReduce(query.matches);
    query.addEventListener("change", changed);
    return () => query.removeEventListener("change", changed);
  }, []);
  const stepper = useRunStepper(empty ? EMPTY : HOPS, "held");
  const reset = () => { stepper.reset(); setRunKey((value) => value + 1); };
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  return <main data-theme={theme} className="final-flow-mock">
    <h1>Diagram walkthrough shared-component preview</h1>
    <div className="notice" data-tone="info"><span className="notice__body">Mock-only: Reset rewinds the walk and restores the diagram's original layout. The shared controls do not require Motion or React Flow.</span></div>
    <div className="card">
      <StepperBar stepper={stepper} live reducedMotion={reduce} onReset={reset} />
      <button type="button" className="quiet" onClick={() => setTheme((value) => value === "light" ? "dark" : "light")}>Switch light / dark</button>
      <button type="button" className="quiet" onClick={() => setEmpty((value) => !value)}>{empty ? "Show run" : "Show empty state"}</button>
    </div>
    {empty ? <p className="notice" data-tone="empty"><span className="notice__body">No run yet. The diagram is empty and the walk controls are unavailable.</span></p>
      : <div className="diagram-mock-scene" key={runKey} aria-label="Mock refund diagram" data-testid="diagram-mock-scene">
        {ACTORS.map(([id, label]) => <div className="diagram-mock-box" key={id} data-testid={`diagram-box-${id}`}><strong>{label}</strong>{stepper.selected === HOPS.findIndex((hop) => hop.to === id) && <small>Selected detail</small>}</div>)}
        <div className="diagram-mock-arrow" data-testid="diagram-mock-draw" style={{ width: `${Math.max(0, stepper.step + 1) * 33.333}%` }} />
      </div>}
    <p className="ev-muted" data-testid="diagram-mock-state">{empty ? "No run yet" : stepper.counter}</p>
  </main>;
}
