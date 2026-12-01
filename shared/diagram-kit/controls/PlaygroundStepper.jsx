import { useEffect, useRef, useState } from "react";
import StepperBar from "./StepperBar.jsx";
import { useRunStepper, planRun } from "./useRunStepper.js";
import { createArrowPlayer } from "../animation/arrowPlayer.js";

const defaultAnimate = () => ({ stop() {} });
function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return undefined;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => setReduced(query.matches);
    change();
    query.addEventListener("change", change);
    return () => query.removeEventListener("change", change);
  }, []);
  return reduced;
}

/** A small host wiring the shared stepper to a React Flow drawing. */
export default function PlaygroundStepper({ hops = [], verdictId = null, getRoot = () => null, getPacket, animate = defaultAnimate, nextFrame, findTries, edgeSelector, boxSelector, resetPositions, onStep, live = true, player: suppliedPlayer, stepMs, extra = null, reducedMotion }) {
  const stepper = useRunStepper(hops, verdictId);
  const preferred = usePrefersReducedMotion();
  const reduced = reducedMotion ?? preferred;
  const player = useRef(suppliedPlayer || null);
  // A paused step owns no animation, and must cancel one already in flight.
  const playerStep = stepper.step;
  const previous = useRef({ run: hops, step: -1, playing: false });
  if (!player.current) player.current = createArrowPlayer({ getRoot, getPacket, animate, nextFrame, findTries, edgeSelector, boxSelector });
  useEffect(() => () => player.current?.cancel(), []);
  useEffect(() => {
    player.current.setHidePacket(reduced);
    if (reduced) { stepper.reset(); player.current.cancel(); }
  }, [reduced]);

  useEffect(() => {
    const prev = previous.current;
    if (reduced) { previous.current = { run: hops, step: playerStep, playing: false }; return; }
    if (prev.run !== hops) { player.current.cancel(); previous.current = { run: hops, step: -1, playing: false }; return; }
    if (playerStep < 0) { player.current.cancel(); previous.current = { run: hops, step: -1, playing: false }; return; }
    const steps = planRun(hops, verdictId).ran;
    const hop = steps[playerStep];
    if (!hop) return;
    if (!(prev.run === hops && prev.step === playerStep)) onStep?.(hop.n);
    const resume = stepper.playing && prev.step === playerStep && prev.playing === false;
    if (!resume && (playerStep <= prev.step || (!stepper.playing && prev.step === playerStep && prev.run === hops))) {
      if (!stepper.playing || playerStep < prev.step) player.current.cancel();
      previous.current = { run: hops, step: playerStep, playing: stepper.playing };
      return;
    }
    player.current.play({ from: prev.step + 1, to: playerStep, steps, colorFor: () => "var(--status-info)", dur: Math.min(0.9, ((Number(stepMs) || 1200) / 1000) * 0.7) });
    previous.current = { run: hops, step: playerStep, playing: stepper.playing };
  }, [hops, verdictId, playerStep, stepper.playing, onStep, stepMs, reduced]);

  const reset = () => { player.current.cancel(); stepper.reset(); resetPositions?.(); };
  return <StepperBar stepper={stepper} live={live} onReset={reset} extra={extra} reducedMotion={reduced} />;
}
