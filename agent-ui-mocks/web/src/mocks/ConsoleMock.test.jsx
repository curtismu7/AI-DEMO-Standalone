import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import ConsoleMock, { INITIAL_GRAPH, initialGraph } from "./ConsoleMock.jsx";
import { groupConsoleRoutes, graphWithRunHops } from "../agent-run/TopologyView.jsx";
import { UC1_RUN } from "../evidence/fixtures.js";

// A deterministic recording adapter at useRun's public boundary: the shared reveal controller's
// timing is covered by its own tests. These cases exercise the complete ConsoleMock composer and
// ConsoleViews while the recorded run is busy, completed, reused, switched and remounted.
vi.mock("./useRun.js", async () => {
  const { useEffect, useState } = await import("react");
  return {
    useRun: () => {
      const [run, setRun] = useState({ hops: [], key: 0 });
      const [shown, setShown] = useState([]);
      const [selected, setSelected] = useState(null);
      useEffect(() => {
        setShown([]);
        if (!run.hops.length) return undefined;
        const timer = setTimeout(() => { setShown(run.hops); setSelected(run.hops.at(-1).n); }, 50);
        return () => clearTimeout(timer);
      }, [run]);
      return {
        hops: run.hops, shown, runKey: run.key, started: run.hops.length > 0,
        running: run.hops.length > 0 && shown.length < run.hops.length,
        done: run.hops.length > 0 && shown.length === run.hops.length,
        held: false, selected, setSelected, last: shown.at(-1) || null,
        start: (hops) => { setSelected(null); setRun((old) => ({ hops, key: old.key + 1 })); },
        reset: () => { setSelected(null); setRun((old) => ({ hops: [], key: old.key + 1 })); },
        replay: vi.fn(), stepForward: vi.fn(),
      };
    },
  };
});

const preset = () => screen.getByTestId("console-prompt-bal");
const sent = () => screen.queryAllByText("Show Alex's account balance", { selector: ".turn__said" });

describe("recorded Console request wiring", () => {
  // A picked prompt types itself unless reduced motion is asked for; these tests read an instant fill (the kit's chatControls tests the typing).
  beforeEach(() => { sessionStorage.clear(); localStorage.clear(); vi.stubGlobal("matchMedia", (query) => ({ matches: /reduced-motion/.test(query), media: query, addEventListener() {}, removeEventListener() {} })); });
  afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

  test.each(["mock", "real"])("%s: one visible preset fill precedes each available send, including busy bursts, switching and remount", async (mode) => {
    vi.useFakeTimers();
    const first = render(<ConsoleMock stress />);
    fireEvent.click(screen.getByTestId("beat-approve")); // this test covers composed requests, not the recorded approval
    if (mode === "real") fireEvent.click(screen.getByTestId("mode-real"));
    // A repeated press cannot manufacture a second pick or engine request.
    act(() => { preset().click(); preset().click(); });
    expect(sent()).toHaveLength(0);
    expect(screen.getByTestId("composer-input")).toHaveValue("Show Alex's account balance");
    expect(screen.getByTestId("composer-input")).toHaveFocus();
    expect(preset()).toHaveAttribute("aria-disabled", "true");
    await act(() => { vi.advanceTimersByTime(599); });
    expect(sent()).toHaveLength(0);
    expect(screen.getByTestId("composer-input")).toHaveValue("Show Alex's account balance");
    await act(() => { vi.advanceTimersByTime(1); });
    expect(sent()).toHaveLength(1);
    expect(screen.getByTestId("composer-input")).toHaveValue("");
    expect(screen.getByTestId("composer-send")).toHaveAttribute("aria-disabled", "true");
    expect(preset()).toHaveAttribute("aria-disabled", "true");

    fireEvent.click(screen.getByTestId("extra-view-switch"));
    fireEvent.click(screen.getByRole("button", { name: "Console view" }));
    fireEvent.click(preset());
    expect(sent()).toHaveLength(1); // the first recorded run is still busy
    await act(() => { vi.advanceTimersByTime(650); });
    expect(sent()).toHaveLength(1);
    await act(() => { vi.advanceTimersByTime(50); });
    expect(preset()).not.toHaveAttribute("aria-disabled", "true");
    fireEvent.click(preset());
    expect(screen.getByTestId("composer-input")).toHaveValue("Show Alex's account balance");
    expect(sent()).toHaveLength(1);
    await act(() => { vi.advanceTimersByTime(600); });
    expect(sent()).toHaveLength(2);
    await act(() => { vi.advanceTimersByTime(50); });
    expect(preset()).not.toHaveAttribute("aria-disabled", "true");

    fireEvent.change(screen.getByTestId("composer-input"), { target: { value: "A recorded-dispatch boundary check" } });
    fireEvent.click(screen.getByTestId("composer-send"));
    expect(screen.getByText("A recorded-dispatch boundary check", { selector: ".turn__said" })).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("composer-send"));
    expect(screen.getAllByText("A recorded-dispatch boundary check", { selector: ".turn__said" })).toHaveLength(1);

    fireEvent.click(preset());
    expect(sent()).toHaveLength(2); // typing must not swallow the next recorded preset
    await act(() => { vi.advanceTimersByTime(600); });
    expect(sent()).toHaveLength(3);
    fireEvent.click(screen.getByTestId("reset"));
    expect(sent()).toHaveLength(0);
    first.unmount();
    render(<ConsoleMock stress />);
    fireEvent.click(screen.getByTestId("beat-approve"));
    expect(sent()).toHaveLength(0);
    expect(screen.getByTestId("composer-input")).toHaveValue("");
    act(() => { preset().click(); preset().click(); });
    expect(sent()).toHaveLength(0);
    expect(screen.getByTestId("composer-input")).toHaveValue("Show Alex's account balance");
    await act(() => { vi.advanceTimersByTime(600); });
    expect(sent()).toHaveLength(1);
  });

  test("preset requests wait for the pending recorded approval", async () => {
    render(<ConsoleMock stress />);
    expect(preset()).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(preset());
    expect(sent()).toHaveLength(0);
    expect(screen.getByTestId("beat-approve")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("beat-approve"));
    fireEvent.click(preset());
    expect(sent()).toHaveLength(0);
    await waitFor(() => expect(sent()).toHaveLength(1));
  });

  test("editing a visible preset preserves the edited draft and cancels automatic Send", async () => {
    vi.useFakeTimers();
    render(<ConsoleMock stress />);
    fireEvent.click(screen.getByTestId("beat-approve"));
    fireEvent.click(preset());
    fireEvent.change(screen.getByTestId("composer-input"), { target: { value: "Show Alex's edited balance request" } });
    await act(() => { vi.advanceTimersByTime(700); });
    expect(sent()).toHaveLength(0);
    expect(screen.getByTestId("composer-input")).toHaveValue("Show Alex's edited balance request");
    fireEvent.click(screen.getByTestId("composer-send"));
    expect(screen.getByText("Show Alex's edited balance request", { selector: ".turn__said" })).toBeInTheDocument();
  });

  test.each(["Reset", "Show details", "unmount"])("%s cancels a visible preset before its automatic Send", async (action) => {
    vi.useFakeTimers();
    const page = render(<ConsoleMock stress />);
    fireEvent.click(screen.getByTestId("beat-approve"));
    fireEvent.click(preset());
    expect(screen.getByTestId("composer-input")).toHaveValue("Show Alex's account balance");
    if (action === "Reset") fireEvent.click(screen.getByTestId("reset"));
    else if (action === "Show details") fireEvent.click(screen.getByTestId("extra-view-switch"));
    else page.unmount();
    await act(() => { vi.advanceTimersByTime(700); });
    expect(sent()).toHaveLength(0);
    if (action === "Show details") {
      fireEvent.click(screen.getByRole("button", { name: "Console view" }));
      expect(screen.getByTestId("composer-input")).toHaveValue("Show Alex's account balance");
      await act(() => { vi.advanceTimersByTime(700); });
      expect(sent()).toHaveLength(0);
      fireEvent.click(preset());
      await act(() => { vi.advanceTimersByTime(600); });
      expect(sent()).toHaveLength(1);
    }
  });

  test.each(["approve", "deny"])("a recorded %s releases the hold, keeps its receipt and restores Send", async (decision) => {
    render(<ConsoleMock stress />);
    fireEvent.click(screen.getByTestId(`beat-${decision}`));
    expect(screen.getByTestId("mock-beat-receipt")).toHaveTextContent(decision === "deny" ? "denied" : "approved");
    expect(screen.queryByTestId("beat")).toBeNull();
    expect(screen.queryByTestId("now-line")).toBeNull();
    expect(preset()).not.toHaveAttribute("aria-disabled", "true");
    expect(screen.getByTestId("composer-send")).toHaveAttribute("aria-disabled", "true"); // still empty, not held
    expect(screen.getByTestId("composer-send")).not.toHaveTextContent("Approval required");
    fireEvent.change(screen.getByTestId("composer-input"), { target: { value: "Available after the decision" } });
    expect(screen.getByTestId("composer-send")).not.toHaveAttribute("aria-disabled", "true");
    fireEvent.click(preset());
    expect(sent()).toHaveLength(0);
    await waitFor(() => expect(sent()).toHaveLength(1));
    fireEvent.click(screen.getByTestId("reset"));
    expect(screen.queryByTestId("mock-beat-receipt")).toBeNull();
    expect(preset()).not.toHaveAttribute("aria-disabled", "true");
  });

  test("the presenter starts with a connected six-actor diagram and no fabricated run", async () => {
    render(<ConsoleMock />);
    expect(screen.getAllByRole("button", { name: /: show details$/ })).toHaveLength(6);
    expect(screen.getByTestId("console-diagram-canvas")).not.toHaveAttribute("data-compact-idle");
    expect(INITIAL_GRAPH.edges.map((edge) => [edge.source, edge.target])).toEqual(groupConsoleRoutes(UC1_RUN).map(({ h }) => [h.from, h.to]));
    expect(graphWithRunHops(INITIAL_GRAPH, []).edges.every((edge) => edge.pending)).toBe(true);
    expect(document.querySelectorAll(".tp-edge--now, .tp-edge--deny")).toHaveLength(0);
    // Supplied routed graphs keep their content fit even without a live run.
    expect(screen.getByTestId("console-diagram-canvas")).toHaveStyle({ height: "260px" });
    expect(screen.queryByTestId("console-progress-status")).toBeNull();
    expect(screen.queryByTestId("console-refusal")).toBeNull();
    expect(screen.getByTestId("tokens-empty")).toHaveTextContent("No token has been carried yet");
    expect(screen.getByText("No trace entries yet. The run’s own requests and responses appear here.")).toBeInTheDocument();
    expect(document.querySelectorAll('[data-testid^="dk-label-"][data-state="complete"]')).toHaveLength(0);
  });

  test("a started run keeps the supplied actors while its first evidence entry is pending", async () => {
    vi.useFakeTimers();
    render(<ConsoleMock />);
    expect(screen.getAllByRole("button", { name: /: show details$/ })).toHaveLength(6);
    fireEvent.click(preset());
    await act(() => { vi.advanceTimersByTime(600); });
    expect(sent()).toHaveLength(1);
    expect(screen.getByTestId("console-progress-status")).toHaveTextContent("Step 1 of 7");
    expect(screen.getAllByRole("button", { name: /: show details$/ })).toHaveLength(6);
    expect(screen.getByTestId("console-diagram-canvas")).not.toHaveAttribute("data-compact-idle");
    expect(screen.getByTestId("console-progress-status")).toHaveTextContent("Step 1 of 7");
    await act(() => { vi.advanceTimersByTime(50); });
    expect(screen.getByTestId("console-progress-status")).toHaveTextContent("Run complete");
    // A revealed self-reply adds its own loop and actor, not duplicate routes.
    expect(screen.getAllByRole("button", { name: /: show details$/ })).toHaveLength(7);
    expect(screen.getByTestId("dk-label-h8")).toHaveTextContent("8");
  });

  test("the phone's supplied long route keeps its operation on a bounded outward corridor", () => {
    const route = initialGraph(true).edges.find((edge) => edge.id === "h7");
    // Desktop's 68px detour is preserved by INITIAL_GRAPH; b→l/sag 68 on the
    // phone crossed the MCP actor and painted beyond the entire actor grid.
    expect(route).toEqual({ id: "h7", source: "gateway", target: "mcp", sourceHandle: "s-t", targetHandle: "t-t", sag: 28 });
    expect(initialGraph().edges.find((edge) => edge.id === "h7")?.sag).toBe(68);
  });

  test("the presenter starts with six supported prompts and no artificial stress fixtures", async () => {
    render(<ConsoleMock />);
    const expected = [
      ["Permitted requests", ["bal", "delegation", "least-privilege"]],
      ["Refusals and controls", ["deny", "scope-refusal", "no-tool"]],
    ];
    for (const [category, ids] of expected) {
      fireEvent.change(screen.getByLabelText("Category"), { target: { value: category } });
      expect(ids.map((id) => screen.getByTestId(`console-prompt-${id}`))).toHaveLength(3);
    }
    expect(screen.queryByText("Chapter-control fixture")).toBeNull();
    expect(screen.queryByText(/Earlier question/)).toBeNull();
    expect(screen.queryByTestId("beat")).toBeNull();
    fireEvent.click(screen.getByTestId("console-prompt-no-tool"));
    await waitFor(() => expect(screen.getByText("Show that a refused request never reaches the banking tool", { selector: ".turn__said" })).toBeInTheDocument());
  });

  test("the scope-refusal preset describes the balance read in its recorded transcript", async () => {
    render(<ConsoleMock />);
    fireEvent.change(screen.getByLabelText("Category"), { target: { value: "Refusals and controls" } });
    expect(screen.getByTestId("console-prompt-deny")).toHaveTextContent("Try a balance read that the token's scope refuses");
    fireEvent.click(screen.getByTestId("console-prompt-deny"));
    await waitFor(() => expect(screen.getByText("The gateway refused this balance read. Nothing reached the banking tool.")).toBeInTheDocument());
    expect(screen.getByTestId("console-trace-5")).toHaveTextContent("Gateway");
    expect(screen.queryByText(/refused this transfer/)).toBeNull();
  });

  test("the recorded later arrival supplies an agent-only turn through the real composer", () => {
    render(<ConsoleMock stress />);
    fireEvent.click(screen.getByTestId("beat-approve"));
    expect(screen.queryByText(/Earlier question/)).toBeNull();
    fireEvent.change(screen.getByTestId("composer-input"), { target: { value: "A " } });
    fireEvent.click(screen.getByTestId("composer-send"));
    fireEvent.change(screen.getByTestId("composer-input"), { target: { value: "Simulate a later reply" } });
    fireEvent.click(screen.getByTestId("composer-send"));
    expect(screen.getByText("A recorded reply arrived while you were reading earlier context.")).toBeInTheDocument();
    expect(screen.queryByText("Simulate a later reply", { selector: ".turn__said" })).toBeNull();
    fireEvent.change(screen.getByTestId("composer-input"), { target: { value: "A real visitor request" } });
    fireEvent.click(screen.getByTestId("composer-send"));
    fireEvent.keyDown(screen.getByTestId("composer-input"), { key: "ArrowUp" });
    expect(screen.getByTestId("composer-input")).toHaveValue("A real visitor request");
    fireEvent.keyDown(screen.getByTestId("composer-input"), { key: "ArrowUp" });
    expect(screen.getByTestId("composer-input")).toHaveValue("A ");
  });
});
