import { useCallback, useEffect, useMemo, useReducer, useState } from "react";
import { counterText, initial, reduce, speedMs } from "./stepper.js";
export { counterText } from "./stepper.js";

const EMPTY = [];

/** Self hops stay in the walk (they pulse a box); hops marked skip never ran. */
export function planRun(hops = EMPTY, verdictId = null) {
  const ran = (Array.isArray(hops) ? hops : EMPTY).filter((h) => h.verdict !== "skip");
  const last = (p) => { for (let i = ran.length - 1; i >= 0; i -= 1) if (p(ran[i])) return i; return -1; };
  const first = (p) => ran.findIndex(p);
  let at = -1;
  if (verdictId === "upstream") at = last((h) => h.kind === "tool-dispatched" && h.verdict === "error");
  else if (verdictId === "held") at = last((h) => h.verdict === "held");
  else if (["blocked", "needs-sign-in", "bad-request"].includes(verdictId)) at = first((h) => h.kind === "policy-check" && h.verdict === "deny");
  if (at < 0 && verdictId !== "allowed") at = first((h) => h.verdict === "deny" || h.verdict === "error" || h.verdict === "held");
  const stop = at >= 0 ? at : Math.max(ran.length - 1, 0);
  return { ran, ns: ran.map((h) => h.n), stop, stopsEarly: at >= 0 && at < ran.length - 1, stopHop: ran[stop] ?? null, all: Array.isArray(hops) ? hops : EMPTY };
}

export function useRunStepper(hops = EMPTY, verdictId = null) {
  const plan = useMemo(() => planRun(hops, verdictId), [hops, verdictId]);
  const total = plan.ns.length;
  const [s, dispatch] = useReducer(reduce, total, initial);
  const [extra, setExtra] = useState(null);
  const [planSeen, setPlanSeen] = useState(plan);
  if (planSeen !== plan) { setPlanSeen(plan); dispatch({ type: "total", total }); setExtra(null); }

  useEffect(() => {
    if (s.step < 0 || s.paused) return undefined;
    const id = setTimeout(() => dispatch({ type: s.step >= plan.stop ? "pause" : "tick" }), speedMs(s.speed));
    return () => clearTimeout(id);
  }, [s.step, s.paused, s.speed, plan.stop]);

  const playing = s.step >= 0 && !s.paused;
  const simulate = useCallback(() => { setExtra(null); dispatch({ type: "simulate", total }); }, [total]);
  const toggle = useCallback(() => {
    if (total < 1) return;
    if (s.step < 0 || (s.paused && s.step >= plan.stop)) { simulate(); return; }
    setExtra(null); dispatch({ type: playing ? "pause" : "resume" });
  }, [total, s.step, s.paused, plan.stop, playing, simulate]);
  const startPaused = useCallback(() => { setExtra(null); dispatch({ type: "simulate", total }); dispatch({ type: "pause" }); }, [total]);
  const next = useCallback(() => { if (total < 1) return; if (s.step < 0) { startPaused(); return; } setExtra(null); dispatch({ type: "pause" }); dispatch({ type: "next" }); }, [total, s.step, startPaused]);
  const prev = useCallback(() => { if (total < 1) return; if (s.step < 0) { startPaused(); return; } setExtra(null); dispatch({ type: "pause" }); dispatch({ type: "prev" }); }, [total, s.step, startPaused]);
  const reset = useCallback(() => { setExtra(null); dispatch({ type: "stop" }); }, []);
  const setSpeed = useCallback((speed) => dispatch({ type: "speed", speed }), []);
  const select = useCallback((n) => {
    const at = plan.ns.indexOf(n);
    if (at >= 0) { setExtra(null); dispatch({ type: "goto", step: at }); return; }
    if (plan.all.some((h) => h.n === n)) { setExtra(n); dispatch({ type: "pause" }); }
  }, [plan]);
  const selected = extra ?? (s.step >= 0 ? plan.ns[s.step] ?? null : null);
  return {
    hops: plan.all, total, step: s.step, playing, paused: s.paused, started: s.step >= 0, speed: s.speed, selected,
    counter: counterText({ total, step: s.step, extra }), atStop: s.step >= plan.stop,
    stopsEarly: plan.stopsEarly, stopHop: plan.stopHop,
    toggle, simulate, next, prev, reset, setSpeed, select,
  };
}
