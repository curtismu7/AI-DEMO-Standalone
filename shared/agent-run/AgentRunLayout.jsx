import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";

const AgentFold = createContext({});
const RunCall = createContext(null);
export const useAgentFold = () => useContext(AgentFold);
export const useRunCall = () => useContext(RunCall);

// The two-column frame owns the fold props and the Answer hand-off. Both slots are rendered as given (never cloned), so a
// plain element or the lab's own wrapper component works: AgentColumn and EvidenceColumn find the layout through context.
//   folded / onFold   control the fold (default: AgentColumn keeps it, starting OPEN, remembered per lab)
//   onAnswer          called when the visitor presses Answer in a full-screen view (after the column opens and the card is focused)
export default function AgentRunLayout({ agent, evidence, folded, onFold, onAnswer }) {
  const [answerRequest, setAnswerRequest] = useState(0);
  const [call, setCall] = useState(null);
  const answerProp = useRef(onAnswer);
  answerProp.current = onAnswer;
  const requestAnswer = useCallback(() => { setAnswerRequest((value) => value + 1); answerProp.current?.(); }, []);
  // The chat's tool row: the latest tool call of the run on screen. Kept as is when nothing changed, so a lab's wrapper that
  // builds new hop arrays on every render cannot start a render loop.
  const callChange = useCallback((next) => setCall((prev) => (prev?.hop === next?.hop && prev?.hops?.length === next?.hops?.length ? prev : next)), []);
  const value = useMemo(() => ({ folded, onFold, onAnswer: requestAnswer, answerRequest, onCallChange: callChange }), [folded, onFold, requestAnswer, answerRequest, callChange]);
  return (
    <AgentFold.Provider value={value}>
      <RunCall.Provider value={call}>
        <div className="work" data-testid="agent-run">
          {agent}
          {evidence}
        </div>
      </RunCall.Provider>
    </AgentFold.Provider>
  );
}
