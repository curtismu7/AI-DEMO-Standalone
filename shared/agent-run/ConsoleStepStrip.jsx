import { useEffect, useRef, useState } from "react";
import { callOf, callText, isApiCall, recordedDetail } from "../evidence/calls.js";
import { visible } from "../evidence/safeText.js";
import { laneStroke } from "../evidence/lanes.js";
import { runProgress } from "./ConsoleFlow";

export const FORMAT_STEP_STATUS = ({ verdict, done }) => ["deny", "error"].includes(verdict) ? "✕ refused" : ["held", "obligation"].includes(verdict) ? "◷ held" : done ? "✓ done" : "… working";
export const stepApiOf = (hop, hops) => {
  const call = callOf(hop, hops);
  if (call.kind !== "recorded" || !isApiCall(call.request)) return null;
  return { compact: callText(call, { compact: true }), full: typeof hop.request === "string" ? visible(recordedDetail(hop.request)) : [callText(call), call.request.headers, call.request.body == null ? "" : typeof call.request.body === "string" ? visible(recordedDetail(call.request.body)) : visible(JSON.stringify(recordedDetail(call.request.body)))].filter(Boolean).join("\n") };
};

// A preference is saved only by an explicit switch action. A fresh mount or lab switch restores it,
// while Start over and a Mock/Real change hide this run's strip without erasing that opt-in.
export default function ConsoleStepStrip({ shown = [], hops = shown, live, labId, runKey, mode, onSelect, resetRef, children }) {
  const key = `console-steps:${labId}`;
  const saved = useRef(null);
  const [open, setOpen] = useState(() => {
    let explicit = null;
    try { explicit = localStorage.getItem(key); } catch { /* this page only */ }
    saved.current = explicit;
    return explicit === "true";
  });
  const previous = useRef({ runKey, mode, key });
  useEffect(() => {
    if (previous.current.key !== key) {
      previous.current.key = key;
      // A lab switch restores that lab's choice even when its mode changes too.
      previous.current.mode = mode;
      try { saved.current = localStorage.getItem(key); } catch { saved.current = null; }
      setOpen(saved.current === "true");
    }
  }, [key, mode]);
  useEffect(() => {
    if (previous.current.mode !== mode) {
      previous.current.mode = mode;
      setOpen(false);
    }
    previous.current.runKey = runKey;
  }, [runKey, mode]);
  useEffect(() => {
    if (!resetRef) return undefined;
    resetRef.current = () => setOpen(false);
    return () => { if (resetRef) resetRef.current = null; };
  }, [resetRef]);
  useEffect(() => {
    const reset = () => setOpen(false);
    window.addEventListener("lab:top-menu-reset", reset);
    return () => window.removeEventListener("lab:top-menu-reset", reset);
  }, []);
  const choose = (value) => {
    saved.current = String(value);
    try { localStorage.setItem(key, String(value)); } catch { /* this page only */ }
    setOpen(value);
  };
  return <>
    <div className="console-diagram__header">
      <h2 className="console-label">How your agent works</h2>
      <label className="console-steps__toggle"><input type="checkbox" role="switch" checked={open} onChange={(event) => choose(event.target.checked)} /><span>Show steps and API calls</span></label>
    </div>
    {children}
    {open && <ConsoleStepChips shown={shown} hops={hops} live={live} onSelect={onSelect} />}
  </>;
}

// This strip must remain a sibling after the entire diagram canvas. It never
// borrows space from, or overlays, the actor geometry above it.
export function ConsoleStepChips({ shown = [], hops = shown, live, onSelect }) {
  const revealed = shown.filter((hop) => hop && hop.verdict !== "skip");
  return revealed.length ? <div className="console-step-strip" data-testid="console-step-strip" aria-label="Steps and recorded API calls">
    <ol>{revealed.map((hop) => {
      const stepRun = runProgress({ hops, shown: shown.filter((candidate) => candidate?.n <= hop.n) }, live);
      const status = FORMAT_STEP_STATUS({ verdict: hop.verdict, done: !["pending", "running"].includes(hop.verdict) && (stepRun.complete || hop.verdict === "ok") });
      const api = stepApiOf(hop, hops);
      const stroke = ["deny", "error"].includes(hop.verdict) ? "var(--console-guard)" : ["held", "obligation"].includes(hop.verdict) ? "var(--lane-idp)" : laneStroke(hop.from);
      return <li key={hop.n}><button type="button" data-testid={`console-step-chip-${hop.n}`} className="console-step-chip" style={{ "--step-lane": stroke }} aria-label={`Step ${hop.n}: ${hop.title}, ${status}${api ? `, ${api.full}` : ""}`} title={api?.full || hop.title} onClick={() => onSelect?.(hop.n)}>
        <span className="console-step-chip__title"><span className="console-step-chip__number" aria-hidden="true">{hop.n}</span><span>{hop.title}</span><span className="console-step-chip__status" data-verdict={hop.verdict}>{status}</span></span>
        {api && <span className="console-step-chip__api">{api.compact}</span>}
      </button></li>;
    })}</ol>
  </div> : <p className="console-steps__empty">Steps appear here when the run reports them.</p>;
}
