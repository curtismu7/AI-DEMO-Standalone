import { useState } from "react";
import ConsoleViews from "../agent-run/ConsoleViews.jsx";

// Generic supplied geometry: these routes are not evidence until their hop is revealed.
const LABELS = ["User", "Portal", "Main Agent", "Identity provider", "A2A gateway", "Agent registry", "Specialist agent", "Second identity provider", "Upstream API"];
const HOPS = Array.from({ length: 9 }, (_, n) => ({ n: n + 1, from: `actor${n}`, to: `actor${(n + 1) % 9}`, title: `Route ${n + 1}`, label: `Route ${n + 1}` }));
const GRAPH = {
  nodes: LABELS.map((label, i) => ({ id: `actor${i}`, label, sub: `Actor ${i + 1}` })),
  edges: HOPS.map(({ n, from, to, label }) => ({ id: `h${n}`, source: from, target: to, label })),
};

export default function NineActorMock() {
  const [shown, setShown] = useState([]);
  return <>
    <div className="agent-mock-controls">
      <button type="button" onClick={() => setShown((old) => HOPS.slice(0, Math.min(old.length + 1, HOPS.length)))} disabled={shown.length === HOPS.length}>Reveal returned hop</button>
      <button type="button" onClick={() => setShown([])}>Reset proof</button>
    </div>
    <ConsoleViews labId="/nine-actor-proof/" graph={GRAPH} run={{ hops: HOPS, shown, live: { shown, done: shown.length === HOPS.length, playing: false }, runKey: "nine-idle", mode: "mock" }}
      agent={<section aria-label="Proof agent"><label>Message<input aria-label="Proof message" /></label><button type="button" onClick={() => {}}>Send proof draft</button></section>}
      intro={{ title: "Generic nine-actor startup proof", summary: "A supplied actor graph is geometry, not a run." }} />
  </>;
}
