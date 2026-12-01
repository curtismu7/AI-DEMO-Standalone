import CallLine from "../evidence/CallLine";
import { useRunCall } from "./AgentRunLayout";

// The chat's tool row and the evidence views share this run context. A missing record never invents a call.
export default function ToolCallLine() {
  const call = useRunCall();
  return call?.hop ? <span className="agent-tool-call__record"><CallLine hop={call.hop} hops={call.hops} compact testId="agent-api-call" /></span> : null;
}
