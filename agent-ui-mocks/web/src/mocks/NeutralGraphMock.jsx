import ConsoleViews from "../agent-run/ConsoleViews.jsx";

// Native proof of the supplied-graph contract: empty evidence, not manufactured outcomes.
const GRAPH = {
  nodes: [
    { id: "browser", label: "Customer" },
    { id: "agent", label: "Travel agent" },
    { id: "idp", label: "Sign-in service" },
    { id: "api", label: "Trips service" },
  ],
  edges: [
    { source: "browser", target: "agent" },
    { source: "agent", target: "idp" },
    { source: "agent", target: "api" },
    { source: "api", target: "agent" },
  ],
};
const emptyLive = { hops: [], shown: [], live: { shown: [], done: true, playing: false } };

export default function NeutralGraphMock() {
  return <ConsoleViews labId="/neutral-graph-proof/" graph={GRAPH} run={emptyLive}
    agent={<section aria-label="Proof agent"><label>Message<input aria-label="Proof message" /></label><button type="button" onClick={() => {}}>Send proof draft</button></section>}
    intro={{ title: "Neutral graph proof", summary: "A supplied actor graph is geometry, not a run." }} />;
}
