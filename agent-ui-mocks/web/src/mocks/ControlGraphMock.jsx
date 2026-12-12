import ConsoleViews from "../agent-run/ConsoleViews.jsx";

// Browser-only supplied-graph CONTROL: recorded policy self-checks, never a live request.
const b64 = (value) => btoa(JSON.stringify(value)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const token = (jti, role) => [b64({ alg: "HS256", typ: "JWT" }), b64({ iss: "https://control.example", jti, token_use: role }), "recorded-only"].join(".");
const POLICY_TOKEN = token("control-policy", "access");
const CONTEXT_TOKEN = token("control-context", "delegation");
const HOPS = [{
  n: 1, kind: "policy-check", from: "control", to: "control", verdict: "deny",
  caption: "Ask the policy", title: "Ask the policy", mock: true,
  request: { method: "POST", path: "/policy/check", body: { access_token: POLICY_TOKEN, delegation_token: CONTEXT_TOKEN } },
  response: { status: 403, body: { error: "access_denied" } },
  decision: { by: "Recorded CONTROL policy", reasons: ["This fixture always refuses the self-check."] },
}];
const CHECKS = [HOPS[0], { ...HOPS[0], n: 2, verdict: "ok", caption: "Repeat the policy", title: "Repeat the policy" }];

export default function ControlGraphMock() {
  const future = window.location.hash === "#control-future";
  const explicit = window.location.hash !== "#control-graph";
  const run = explicit ? CHECKS : HOPS;
  const graph = {
    nodes: [{ id: "control", label: "CONTROL", sub: "Policy self-check" }],
    edges: explicit ? run.map((hop) => ({ id: `self-${hop.n}`, source: "control", target: "control" })) : [],
  };
  return <ConsoleViews labId="control-graph-proof" graph={graph} futureEdges={future}
    run={{ hops: run, shown: run, live: { shown: run, done: true, playing: false }, runKey: "control-refusal" }}
    agent={<section aria-label="CONTROL agent"><p>Recorded CONTROL refusal evidence.</p></section>}
    intro={{ title: "CONTROL supplied graph", summary: "A supplied actor and its recorded self-check refusal." }} />;
}
