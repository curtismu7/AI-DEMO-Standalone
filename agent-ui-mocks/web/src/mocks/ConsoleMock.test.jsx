import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import ConsoleMock, { INITIAL_GRAPH } from "./ConsoleMock.jsx";
import { compactConsoleLayout, compactRouteClear, graphWithRunHops, groupConsoleRoutes } from "../agent-run/TopologyView.jsx";
import { curveOf, sidePoint } from "../diagram-kit/diagramKit.js";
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
        hops: run.hops, shown, runKey: run.key, started: shown.length > 0,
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

  test.each(["deny", "scope-refusal", "no-tool"])("%s keeps authorize/tool geometry out of its refused run", async (id) => {
    render(<ConsoleMock />);
    fireEvent.change(screen.getByLabelText("Category"), { target: { value: "Refusals and controls" } });
    fireEvent.click(screen.getByTestId(`console-prompt-${id}`));
    await waitFor(() => expect(screen.getByTestId("console-prompt-deny")).not.toHaveAttribute("aria-disabled", "true"));
    for (const actor of ["authorize", "mcp"]) {
      expect(screen.getByTestId(`tp-node-${actor}`)).toHaveAttribute("data-state", "idle");
    }
    expect(screen.queryByTestId("dk-label-h6")).toBeNull();
    expect(screen.queryByTestId("dk-label-h7")).toBeNull();
    expect(screen.getByTestId("console-view")).toHaveTextContent(/tool (?:never runs|never reaches|was never dispatched)|nothing (?:was dispatched|reached the banking tool)/i);
    fireEvent.click(screen.getByTestId("reset"));
    for (const actor of ["authorize", "mcp"]) expect(screen.getByTestId(`tp-node-${actor}`)).toHaveAttribute("data-state", "idle");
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
    // Initial and Reset use the shared Console's saved-height default.
    expect(screen.getByTestId("console-diagram-canvas")).toHaveStyle({ height: "240px" });
    expect(screen.queryByTestId("console-progress-status")).toBeNull();
    expect(screen.queryByTestId("console-refusal")).toBeNull();
    expect(screen.getByTestId("tokens-empty")).toHaveTextContent("No token has been carried yet");
    expect(screen.getByText("No trace entries yet. The run’s own requests and responses appear here.")).toBeInTheDocument();
    expect(document.querySelectorAll('[data-testid^="dk-label-"][data-state="complete"]')).toHaveLength(0);
  });

  test("every authored phone route avoids the six actors and fits the 200px readable canvas", () => {
    const positions = compactConsoleLayout(INITIAL_GRAPH.nodes.map((node) => node.id), true, true, false, 305);
    const actors = Object.values(positions).map((point) => ({ ...point, width: 100, height: 70 }));
    const bounds = (controls) => {
      const points = Array.from({ length: 161 }, (_, index) => {
        const t = index / 160, u = 1 - t;
        return [0, 1].map((axis) => controls.reduce((sum, point, k) => sum + [u ** 3, 3 * u * u * t, 3 * u * t * t, t ** 3][k] * point[axis], 0));
      });
      return { x: Math.min(...points.map((point) => point[0])), y: Math.min(...points.map((point) => point[1])), right: Math.max(...points.map((point) => point[0])), bottom: Math.max(...points.map((point) => point[1])) };
    };
    const size = { width: 100, height: 70 };
    const extents = INITIAL_GRAPH.edges.map((route) => {
      const from = positions[route.source], to = positions[route.target];
      const source = sidePoint({ ...from, w: size.width, h: size.height }, route.sourceHandle.at(-1));
      const target = sidePoint({ ...to, w: size.width, h: size.height }, route.targetHandle.at(-1));
      expect(compactRouteClear({ s: route.sourceHandle.at(-1), t: route.targetHandle.at(-1), sag: route.sag }, from, to, size, actors), `${route.id} must miss every actor`).toBe(true);
      return { id: route.id, ...(route.straight
        ? { x: Math.min(source[0], target[0]), y: Math.min(source[1], target[1]), right: Math.max(source[0], target[0]), bottom: Math.max(source[1], target[1]) }
        : bounds(curveOf(source, target, route.sag))) };
    });
    expect(Math.max(...extents.map((extent) => extent.right)) - Math.min(...extents.map((extent) => extent.x))).toBeLessThanOrEqual(300);
    expect(Math.max(...extents.map((extent) => extent.bottom)) - Math.min(...extents.map((extent) => extent.y))).toBeLessThanOrEqual(166);
  });

  test("the wide Gateway-to-tool diagonal takes the shallow lower phone corridor missed by every actor", () => {
    const route = INITIAL_GRAPH.edges.find((edge) => edge.id === "h7");
    expect([route.source, route.target, route.sourceHandle, route.targetHandle]).toEqual(["gateway", "mcp", "s-b", "t-b"]);
    const positions = compactConsoleLayout(INITIAL_GRAPH.nodes.map((node) => node.id), true, true, false, 305);
    const size = { width: 100, height: 70 };
    const from = sidePoint({ ...positions[route.source], w: size.width, h: size.height }, route.sourceHandle.at(-1));
    const to = sidePoint({ ...positions[route.target], w: size.width, h: size.height }, route.targetHandle.at(-1));
    const controls = curveOf(from, to, route.sag);
    // This is the actual authored path, not a helper's hypothetical replacement.
    expect(controls.every(([x, y]) => x >= 0 && x <= 300 && y >= 0 && y <= 200)).toBe(true);
    expect(compactRouteClear({ s: "b", t: "b", sag: route.sag }, positions[route.source], positions[route.target], size, Object.values(positions).map((point) => ({ ...point, ...size })))).toBe(true);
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
