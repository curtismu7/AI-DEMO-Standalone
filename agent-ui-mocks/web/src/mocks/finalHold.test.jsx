import { useState } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import ConsoleViews from "../agent-run/ConsoleViews.jsx";
import AgentColumn from "../agent-run/AgentColumn.jsx";
import Beat from "../agent-run/Beat.jsx";
import { useRun } from "./useRun.js";

// The real adapter, real reveal hook and real Console composer. A one-entry run gives
// the final approval no later hop that could schedule a misleading successful render.
test("the real animated reveal releases a final held hop after its approval, with no later hops", async () => {
  const held = { n: 1, kind: "tool-call", from: "agent", to: "orders", verdict: "held", title: "Final approval", request: {}, response: {} };
  let controller;
  function FinalHold() {
    const live = useRun();
    controller = live;
    const [approved, setApproved] = useState(false);
    const [draft, setDraft] = useState("");
    return <ConsoleViews labId="/real-final-hold/" run={{ ...live, hops: live.hops, mode: "mock" }}
      agent={<AgentColumn agent={{ name: "Final hold agent" }} composer={{ kind: "chat", value: draft, onChange: setDraft, onSubmit: () => {} }}
        beat={live.held && !approved ? <Beat title="Final approval" phase="pending" onApprove={() => { setApproved(true); live.update(live.hops.map((hop) => ({ ...hop, verdict: "ok" }))); }} onDeny={() => {}} /> : null} />} />;
  }
  render(<FinalHold />);
  act(() => controller.start([held]));
  await waitFor(() => expect(controller.unresolvedHeld).toBe(true));
  expect(controller.playing).toBe(false);
  expect(screen.getByTestId("composer-send")).toHaveAttribute("aria-disabled", "true");
  fireEvent.change(screen.getByTestId("composer-input"), { target: { value: "Draft after approval" } });
  fireEvent.click(screen.getByTestId("beat-approve"));
  await waitFor(() => expect(controller.unresolvedHeld).toBe(false));
  await waitFor(() => expect(screen.getByTestId("composer-send")).not.toHaveAttribute("aria-disabled", "true"));
  expect(screen.getByTestId("console-progress-status")).toHaveTextContent(/complete/i);
});

beforeEach(() => { localStorage.clear(); sessionStorage.clear(); vi.stubGlobal("matchMedia", (query) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} })); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
