import CallLine from "../evidence/CallLine";
import { useRunCall } from "./AgentRunLayout";

// A turn keeps its own recorded run; only the newest unassociated artifact uses the current inspector record.
export default function ToolCallLine({ call: turnCall }) {
  const inspector = useRunCall();
  const call = turnCall || inspector;
  return call?.hop ? <span className="agent-tool-call__record"><CallLine hop={call.hop} hops={call.hops} compact testId="agent-api-call" /></span> : null;
}
