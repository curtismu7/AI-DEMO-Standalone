import { useState } from "react";
import AgentColumn from "../agent-run/AgentColumn.jsx";

// Mock-only browser surface for the shared prompt fill/cancel interaction; no lab or upstream services.
export default function PickerMock({ multiLine = false }) {
  const [turns, setTurns] = useState([]);
  const submit = (text) => {
    setTurns((old) => [...old, { id: old.length + 1, you: text, text: `Mock received: ${text}` }]);
  };
  return (
    <main data-testid="picker-mock" style={{ maxWidth: 760, margin: "0 auto", padding: 16 }}>
      <AgentColumn agent={{ initials: "BA", name: "Picker agent", actingFor: "Alex" }}
        starter={{ title: "Picker cancellation", blurb: "Choose a prompt, then press a pointer or key to cancel; leave it alone to send." }}
        turns={turns} composer={{ kind: "chat", multiLine, onSubmit: submit, placeholder: "Watch the prompt, then cancel or let it send" }}
        picker={{ label: "All prompts", fillInput: true, groups: [{ label: "Prompts", items: [
          { id: "first", text: "First request" }, { id: "second", text: "Second request" },
        ] }] }} />
    </main>
  );
}
