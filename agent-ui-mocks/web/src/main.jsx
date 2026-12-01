import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import ChatMock from "./mocks/ChatMock";
import TabMock from "./mocks/TabMock";
import FlowMock from "./mocks/FlowMock";
import DiagramMock from "./mocks/DiagramMock";
import StoryMock from "./mocks/StoryMock";
import "./agent-run/agent-run.css";
import "./standalone-ui.css";
import "./diagram-kit/controls/diagram-controls.css";
import "./layout.css";
import "./app.css";
import "./components/JsonPane.css";
import "./mocks/mocks.css";

// The dedicated routes isolate Flow, D7 and Story without changing the app's default Sequence view.
function Root() {
  const [h, setH] = useState(location.hash);
  useEffect(() => { const f = () => { setH(location.hash); location.reload(); }; window.addEventListener("hashchange", f); return () => window.removeEventListener("hashchange", f); }, []);
  return h === "#2" ? <TabMock /> : h === "#e" ? <App /> : h === "#flow" ? <FlowMock /> : h === "#diagram" ? <DiagramMock /> : h === "#story" ? <StoryMock /> : <ChatMock />;
}
createRoot(document.getElementById("root")).render(<Root />);
