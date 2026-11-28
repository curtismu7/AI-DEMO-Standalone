import { useCallback, useEffect, useRef, useState } from "react";

// Reveals a run's hops one by one so the sequence diagram fills in live. The parent owns nothing but the call to
// start(hops): this hook keeps the full run, how many hops are shown, the selected hop and the held state.
//   - A hop with verdict "held" pauses the reveal (a human has to decide); resume(fullHops) carries on from there.
//   - In test mode and under prefers-reduced-motion every hop is shown at once, so jsdom tests do not stall at hop 1.
// It never invents a hop: shown is always a slice of what the engine produced.
const instantNow = () => {
  try {
    if (import.meta.env && import.meta.env.MODE === "test") return true;
    return typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch { return false; }
};

export function useRevealedHops({ intervalMs = 700 } = {}) {
  const [hops, setHops] = useState([]);
  const [revealed, setRevealed] = useState(0);
  const [running, setRunning] = useState(false);
  const [held, setHeld] = useState(false);
  const [selected, setSelected] = useState(null);
  const timer = useRef(null);
  const stop = () => clearInterval(timer.current);

  const play = useCallback((full, from) => {
    stop();
    setHops(full); setHeld(false);
    if (instantNow()) {
      const heldAt = full.findIndex((h) => h.verdict === "held");
      const upto = heldAt >= 0 ? heldAt + 1 : full.length;
      setRevealed(upto); setSelected(full[upto - 1]?.n ?? null); setRunning(false); setHeld(heldAt >= 0);
      return;
    }
    setRunning(true);
    let i = from;
    timer.current = setInterval(() => {
      i += 1;
      setRevealed(i); setSelected(full[i - 1].n);
      if (full[i - 1].verdict === "held") { stop(); setRunning(false); setHeld(true); }
      else if (i >= full.length) { stop(); setRunning(false); }
    }, intervalMs);
  }, [intervalMs]);

  const start = useCallback((full) => { setRevealed(0); setSelected(null); play(full, 0); }, [play]);
  const resume = useCallback((full) => play(full, revealed), [play, revealed]);
  const reset = useCallback(() => { stop(); setHops([]); setRevealed(0); setSelected(null); setRunning(false); setHeld(false); }, []);
  useEffect(() => stop, []);

  return {
    hops, shown: hops.slice(0, revealed), revealed, running, held, selected, setSelected,
    started: revealed > 0, done: revealed >= hops.length && revealed > 0 && !held,
    start, resume, reset,
  };
}
export default useRevealedHops;
