import ConsoleViews from "../agent-run/ConsoleViews.jsx";

// Browser-only supplied-graph CONTROL: one recorded policy self-check, already refused.
// This is evidence fixture data, not a live request or a second source of diagram geometry.
const HOPS = [{
  n: 1, kind: "policy-check", from: "control", to: "control", verdict: "deny",
  caption: "Ask the policy", title: "Ask the policy", mock: true,
  request: { method: "POST", path: "/policy/check" },
  response: { status: 403, body: { error: "access_denied" } },
  decision: { by: "Recorded CONTROL policy", reasons: ["This fixture always refuses the self-check."] },
}];
const GRAPH = {
  nodes: [{ id: "control", label: "CONTROL", sub: "Policy self-check" }],
  edges: [],
};

export default function ControlGraphMock() {
  return <ConsoleViews labId="control-graph-proof" graph={GRAPH}
    run={{ hops: HOPS, shown: HOPS, live: { shown: HOPS, done: true, playing: false }, runKey: "control-refusal" }}
    agent={<section aria-label="CONTROL agent"><p>Recorded CONTROL refusal evidence.</p></section>}
    intro={{ title: "CONTROL supplied graph", summary: "A supplied actor and its recorded self-check refusal." }} />;
}
