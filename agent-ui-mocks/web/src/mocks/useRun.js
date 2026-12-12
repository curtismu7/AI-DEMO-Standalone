import { useEffect, useRef, useState } from "react";
import { useRevealedHops } from "../agent-run/useRevealedHops.js";

// What a mock page needs around the shared hook: the run (hops + a key), the selected hop following the newest one, start / update / reset.
export function useRun() {
  const [run, setRun] = useState({ hops: [], key: 0 });
  // The reveal hook subscribes to each genuine hop-array change. A fresh empty
  // array on every parent render hides progress forever in a production build.
  const emptyHops = useRef([]);
  const live = useRevealedHops({ hops: run.hops.length ? run.hops : emptyHops.current, runKey: run.key });
  const [selected, setSelected] = useState(null);
  useEffect(() => { if (live.last) setSelected(live.last.n); }, [live.revealed, run.key]); // eslint-disable-line react-hooks/exhaustive-deps
  return {
    ...live, hops: run.hops, runKey: run.key, started: run.hops.length > 0, running: live.playing || run.hops.length > 0 && !live.done, selected, setSelected,
    start: (hops) => { setSelected(null); setRun((r) => ({ hops, key: r.key + 1 })); },
    update: (hops) => setRun((r) => ({ ...r, hops })), // the same run, answered hold: carries on from where it stopped
    reset: () => { setSelected(null); setRun((r) => ({ hops: [], key: r.key + 1 })); },
  };
}
