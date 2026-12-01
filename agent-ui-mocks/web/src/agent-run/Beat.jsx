import { Component, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

export const DEFAULT_STEPS = ["Request", "Policy", "Human", "Receipt", "Executed"];
const STEP_INDEX = { approval: 2, receipt: 3, denied: 2, failed: 2, lapsed: 2, executed: 4 };

function receiptDeadline(expiresAt) {
  if (expiresAt === undefined || expiresAt === null || expiresAt === "") return null;
  return expiresAt instanceof Date ? expiresAt.getTime() : typeof expiresAt === "number" ? expiresAt : Date.parse(expiresAt);
}

export function receiptSeconds(expiresAt, now = Date.now()) {
  const expiry = receiptDeadline(expiresAt);
  if (expiry === null) return null;
  if (!Number.isFinite(expiry)) return NaN;
  return Math.ceil((expiry - now) / 1000);
}

function clockOf(seconds) {
  return `${Math.floor(Math.max(0, seconds) / 60)}:${String(Math.max(0, seconds) % 60).padStart(2, "0")} remaining`;
}

// A failed lazy card (or a lab body that throws) must not blank the whole app. Keep the composer and
// the conversation available, report the onOutcome failure, and offer the same retry as other failed calls.
export class BeatErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch() { this.props.onOutcome?.({ phase: "approval", outcome: "failed", message: "The approval card could not load. Try again." }); }
  render() {
    if (!this.state.error) return this.props.children;
    return <section className="beat beat--approval" data-phase="failed" role="region" aria-label="Approval">
      <div className="beat__head"><h3>The approval card could not load</h3><span className="chip" data-tone="deny">Failed</span></div>
      <div className="beat__notice" data-tone="error" role="alert">The approval card could not load. Try again.</div>
      <button type="button" className="quiet" onClick={this.props.onReset}>Try again</button>
    </section>;
  }
}

export function Beat({
  title = "Approval needed", description, phase: controlledPhase, steps = DEFAULT_STEPS,
  onApprove, onDeny, onExpire, denyLabel = "Deny", showExpire = onExpire !== undefined,
  onOutcome, expiresAt, receiptId, receipt: receiptProp, onReset, runKey, composerRef, children,
}) {
  const cardRef = useRef(null);
  const busyRef = useRef(false);
  const generation = useRef(0);
  const expiredReceipt = useRef(null);
  const latestOnOutcome = useRef(onOutcome);
  latestOnOutcome.current = onOutcome;
  const reduceMotion = useReducedMotion();
  const lastRunKey = useRef(runKey);
  // The lab may hand the receipt over as an id plus expiresAt, or as one object (the shape the server answered with).
  const suppliedReceiptId = receiptId || (typeof receiptProp === "object" ? receiptProp?.id : receiptProp);
  const suppliedReceiptExpiry = expiresAt ?? (typeof receiptProp === "object" ? receiptProp?.expiresAt : undefined);
  const [state, setState] = useState(() => ({
    phase: controlledPhase || "approval", busy: false, action: null, error: "",
    receipt: suppliedReceiptId ? { id: suppliedReceiptId, expiresAt: suppliedReceiptExpiry } : null, remaining: null, announcement: "",
  }));
  const activeReceiptId = suppliedReceiptId || state.receipt?.id;
  const activeExpiresAt = suppliedReceiptExpiry ?? state.receipt?.expiresAt;
  const receiptKey = `${activeReceiptId || ""}\u0000${String(activeExpiresAt || "")}`;
  const phase = expiredReceipt.current === receiptKey || state.phase === "lapsed" ? "lapsed" : controlledPhase || state.phase;
  const remaining = phase === "lapsed" ? 0 : state.remaining;
  const announcement = state.phase === phase ? state.announcement : phase === "receipt"
    ? `Approved. Receipt ${activeReceiptId || ""}.`
    : phase === "denied" ? "Denied. The request was refused."
      : phase === "lapsed" ? "Lapsed. The approval receipt expired." : "";

  if (lastRunKey.current !== runKey) {
    lastRunKey.current = runKey;
    generation.current += 1;
    busyRef.current = false;
    expiredReceipt.current = null;
    setState({ phase: controlledPhase || "approval", busy: false, action: null, error: "", receipt: null, remaining: null, announcement: "" });
  }

  useEffect(() => {
    if (phase !== "receipt") return undefined;
    let disposed = false;
    let timer = null;
    // Always look setTimeout up on window at call time: jsdom tests replace it with their fake timer after mount.
    const setTimer = (callback, delay) => {
      timer = window.setTimeout(callback, delay);
    };
    const update = () => {
      if (disposed) return;
      const seconds = receiptSeconds(activeExpiresAt);
      if (seconds === null) return;
      if (Number.isNaN(seconds)) {
        setState((current) => ({ ...current, error: "Invalid receipt expiry. Try again.", remaining: null }));
        return;
      }
      if (seconds <= 0) {
        generation.current += 1;
        busyRef.current = false;
        expiredReceipt.current = receiptKey;
        const result = { phase: "lapsed", outcome: "lapsed", receipt: activeReceiptId };
        setState((current) => ({ ...current, ...result, busy: false, action: null, error: "", remaining: 0, announcement: "Lapsed. The approval receipt expired." }));
        latestOnOutcome.current?.(result);
        return;
      }
      setState((current) => current.remaining === seconds ? current : { ...current, remaining: seconds });
      setTimer(update, Math.max(0, Math.min(1000, receiptDeadline(activeExpiresAt) - Date.now())));
    };
    update();
    return () => { disposed = true; if (timer !== null) window.clearTimeout(timer); };
  }, [phase, activeExpiresAt, activeReceiptId, receiptKey]);

  useEffect(() => { cardRef.current?.focus(); }, [phase]);
  useEffect(() => () => {
    generation.current += 1;
    busyRef.current = false;
    composerRef?.current?.focus();
  }, [composerRef]);

  const submit = async (kind, callback) => {
    if (busyRef.current) return;
    busyRef.current = true;
    const call = ++generation.current;
    setState((current) => ({ ...current, busy: true, action: kind, error: "" }));
    const fail = (message) => {
      if (call !== generation.current) return;
      const next = { outcome: "failed", phase: "approval", message };
      setState((current) => ({ ...current, ...next, error: message, busy: false, action: null }));
      latestOnOutcome.current?.(next);
    };
    try {
      if (typeof callback !== "function") {
        fail("This decision has no server action. Nothing was sent.");
        return;
      }
      const raw = await callback();
      if (call !== generation.current) return;
      // A proxy may return HTML (a login page or a gateway error) with HTTP 200. Read it defensively,
      // and never take a malformed shape as approval; the caller still owns its HTTP response parsing.
      const answer = typeof raw === "string" ? (() => {
        try { return JSON.parse(raw); } catch { return null; }
      })() : raw;
      if (!answer || typeof answer !== "object" || Array.isArray(answer)) {
        fail("The approval service returned an invalid answer. Try again.");
        return;
      }
      if (answer.ok === false || answer.outcome === "failed" || answer.error) {
        fail(answer?.message || answer?.error || `The ${kind} was not accepted. Try again.`);
        return;
      }
      const nextPhase = answer.phase || (kind === "approve" ? "receipt" : kind === "deny" ? "denied" : "lapsed");
      const id = answer.receiptId || answer.receipt?.id || (typeof answer.receipt === "string" ? answer.receipt : null);
      const receiptExpiry = answer.expiresAt || answer.receipt?.expiresAt;
      if (nextPhase === "receipt" && !id) {
        fail("The approval returned no receipt. Try again.");
        return;
      }
      const next = { outcome: answer.outcome || nextPhase, phase: nextPhase, receipt: id, receiptId: id, expiresAt: receiptExpiry };
      const nextAnnouncement = nextPhase === "receipt" ? `Approved. Receipt ${id}.` : nextPhase === "denied" ? "Denied. The request was refused." : "Lapsed. The approval receipt expired.";
      setState((current) => ({ ...current, ...next, receipt: nextPhase === "receipt" ? { id, expiresAt: receiptExpiry } : null, busy: false, action: null, error: "", remaining: nextPhase === "lapsed" ? 0 : null, announcement: nextAnnouncement }));
      latestOnOutcome.current?.(next);
    } catch (error) {
      fail(error?.message || "The server did not respond. Try again.");
    } finally {
      if (call === generation.current) busyRef.current = false;
    }
  };

  const expired = phase === "lapsed";
  const status = phase === "approval" ? "Waiting" : phase === "receipt" ? "Approved" : phase === "denied" ? "Denied" : "Lapsed";
  return (
    <section ref={cardRef} className="beat beat--approval" data-phase={phase} tabIndex={-1} role="region" aria-label="Approval" aria-busy={state.busy || undefined}>
      <div className="beat__head"><h3>{expired ? "The approval request lapsed" : phase === "denied" ? "Request denied" : phase === "receipt" ? "Approved. The agent now holds a receipt." : title}</h3><span className="chip" data-tone={phase === "receipt" ? "ok" : phase === "denied" ? "deny" : "wait"}>{status}</span></div>
      {steps.length > 0 && <ol className="beat__steps" aria-label="Approval steps">{steps.map((label, index) => <li key={`${index}-${label}`} aria-current={index === (STEP_INDEX[phase] ?? 0) ? "step" : undefined} data-state={index < (STEP_INDEX[phase] ?? 0) ? "done" : index === (STEP_INDEX[phase] ?? 0) ? "current" : "upcoming"}>{label}</li>)}</ol>}
      {state.error && <div className="beat__notice" data-tone="error" role="alert">{state.error}</div>}
      {state.error && phase === "approval" && <button type="button" className="quiet" onClick={() => {
        generation.current += 1;
        busyRef.current = false;
        setState((current) => ({ ...current, busy: false, action: null, error: "" }));
        onReset?.();
      }}>Try again</button>}
      {description && <p>{description}</p>}
      {children}
      {phase === "approval" && <div className="beat__actions">
        <button type="button" className="primary" aria-disabled={state.busy || undefined} onClick={() => submit("approve", onApprove)}>{state.action === "approve" ? "Approving…" : "Approve"}</button>
        {onDeny && <button type="button" className="danger" aria-disabled={state.busy || undefined} onClick={() => submit("deny", onDeny)}>{state.action === "deny" ? "Denying…" : denyLabel}</button>}
        {showExpire && <button type="button" className="quiet" aria-disabled={state.busy || undefined} onClick={() => submit("expire", onExpire)}>{state.action === "expire" ? "Expiring…" : "Let it expire"}</button>}
        {state.action && <span className="sr-only" role="status">Waiting for the server to record this decision.</span>}
      </div>}
      {phase === "receipt" && (reduceMotion ? (
        <div className="beat__receipt" role="group" aria-label="Approval receipt" data-motion-phase="receipt" style={{ opacity: 1, transform: "none" }}>
          <p>One approval, one use.</p>
          {activeReceiptId && <p>Receipt <span className="beat__code code-tag">{activeReceiptId}</span></p>}
          {remaining !== null && <p aria-label="Receipt time remaining">{clockOf(remaining)}</p>}
        </div>
      ) : (
        <AnimatePresence initial={false}>
          <motion.div key="receipt" className="beat__receipt" role="group" aria-label="Approval receipt" data-motion-phase="receipt" initial={false} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.12 }}>
            <p>One approval, one use.</p>
            {activeReceiptId && <p>Receipt <span className="beat__code code-tag">{activeReceiptId}</span></p>}
            {remaining !== null && <p aria-label="Receipt time remaining">{clockOf(remaining)}</p>}
          </motion.div>
        </AnimatePresence>
      ))}
      {remaining === 0 && <p className="beat__receipt" aria-label="Receipt time remaining">{clockOf(0)}</p>}
      {state.error && phase !== "approval" && <button type="button" className="quiet" onClick={() => onReset?.()}>Try again</button>}
      <p className="sr-only" role="status">{announcement}</p>
    </section>
  );
}

export default Beat;
