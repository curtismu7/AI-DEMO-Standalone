import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import ChatMock from "./mocks/ChatMock";
import ConsoleMock from "./mocks/ConsoleMock";
import NeutralGraphMock from "./mocks/NeutralGraphMock";
import ControlGraphMock from "./mocks/ControlGraphMock";
import NineActorMock from "./mocks/NineActorMock";
import GeneratedFlowMock from "./mocks/GeneratedFlowMock";
import TabMock from "./mocks/TabMock";
import FlowMock from "./mocks/FlowMock";
import BeatMock from "./mocks/BeatMock";
import DiagramMock from "./mocks/DiagramMock";
import StoryMock from "./mocks/StoryMock";
import StepDetailMock from "./mocks/StepDetailMock";
import PickerMock from "./mocks/PickerMock";
import "./agent-run/agent-run.css";
import "./standalone-ui.css";
import "./diagram-kit/controls/diagram-controls.css";
import "./layout.css";
import "./app.css";
import "./components/JsonPane.css";
import "./mocks/mocks.css";

// #1 / default = Mock 1 (replace the page), #2 = Mock 2 (new tab), #e = Mock E v2 as adopted (reference).
// #picker = shared pick typing/cancellation browser fixture (Mock only).
function Root() {
  const [h, setH] = useState(location.hash);
  useEffect(() => { const f = () => { setH(location.hash); location.reload(); }; window.addEventListener("hashchange", f); return () => window.removeEventListener("hashchange", f); }, []);
  return h === "#nine-actors" ? <NineActorMock /> : h === "#generated-flow" ? <GeneratedFlowMock /> : h === "#control-graph" || h === "#control-edge" || h === "#control-future" ? <ControlGraphMock /> : h === "#neutral-graph" ? <NeutralGraphMock /> : h === "#console" ? <ConsoleMock /> : h === "#console-approval" ? <ConsoleMock initialApproval="pending" /> : h === "#console-history" ? <ConsoleMock initialTurns={12} /> : h === "#console-external" ? <ConsoleMock externalHeader /> : h === "#step-detail" ? <StepDetailMock /> : h === "#2" ? <TabMock /> : h === "#e" ? <App /> : h === "#picker" || h === "#picker-multiline" ? <PickerMock multiLine={h === "#picker-multiline"} /> : h === "#flow" ? <FlowMock /> : h === "#beat" ? <BeatMock /> : h === "#diagram" ? <DiagramMock /> : h === "#story" ? <StoryMock /> : <ChatMock />;
}
createRoot(document.getElementById("root")).render(<Root />);
