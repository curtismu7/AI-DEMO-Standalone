import ConsoleViews from "../agent-run/ConsoleViews.jsx";
import { UC1_RUN } from "../evidence/fixtures";

// Browser-only proof of the generated request-flow phone branch. These are the
// same fully revealed, recorded hops as the Console; no live request is made.
export default function GeneratedFlowMock() {
  return <ConsoleViews labId="generated-flow-proof"
    run={{ hops: UC1_RUN, shown: UC1_RUN, live: { shown: UC1_RUN, done: true, playing: false }, runKey: "generated-flow" }}
    agent={<section aria-label="Generated flow agent"><p>Recorded generated request flow.</p></section>}
    intro={{ title: "Generated flow proof", summary: "The recorded run supplies every actor and numbered request line." }} />;
}
