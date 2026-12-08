import { useEffect, useState } from "react";
import { useRevealedHops } from "../agent-run/useRevealedHops.js";

// What a mock page needs around the shared hook: the run (hops + a key), the selected hop following the newest one, start / update / reset.
export function useRun() {
  const [run, setRun] = useState({ hops: [], key: 0 });
  const live = useRevealedHops({ hops: run.hops, runKey: run.key });
  const [selected, setSelected] = useState(null);
  useEffect(() => { if (live.last) setSelected(live.last.n); }, [live.revealed, run.key]); // eslint-disable-line react-hooks/exhaustive-deps
  return {
    ...live, hops: run.hops, runKey: run.key, started: live.revealed > 0, running: live.playing, selected, setSelected,
    start: (hops) => { setSelected(null); setRun((r) => ({ hops, key: r.key + 1 })); },
    update: (hops) => setRun((r) => ({ ...r, hops })), // the same run, answered hold: carries on from where it stopped
    reset: () => { setSelected(null); setRun((r) => ({ hops: [], key: r.key + 1 })); },
  };
}
