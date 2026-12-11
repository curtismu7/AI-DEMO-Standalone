import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import ConsoleMock from "./ConsoleMock.jsx";

const observedReset = vi.hoisted(() => ({ events: [] }));

vi.mock("../agent-run/Beat.jsx", async (importOriginal) => {
  const { default: Beat } = await importOriginal();
  return { default: (props) => <Beat {...props} onDeny={() => { observedReset.events.push("deny"); return props.onDeny(); }} /> };
});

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
        reset: () => { observedReset.events.push("reset"); setSelected(null); setRun((old) => ({ hops: [], key: old.key + 1 })); },
        replay: vi.fn(), stepForward: vi.fn(),
      };
    },
  };
});

const preset = () => screen.getByTestId("console-prompt-bal");
const sent = () => screen.queryAllByText("Show Alex's account balance", { selector: ".turn__said" });

describe("recorded Console request wiring", () => {
  // A picked prompt types itself unless reduced motion is asked for; these tests read an instant fill (the kit's chatControls tests the typing).
  beforeEach(() => { observedReset.events = []; sessionStorage.clear(); localStorage.clear(); vi.stubGlobal("matchMedia", (query) => ({ matches: /reduced-motion/.test(query), media: query, addEventListener() {}, removeEventListener() {} })); });
  afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

  test.each(["mock", "real"])("%s: one visible preset fill precedes each available send, including busy bursts, switching and remount", async (mode) => {
    vi.useFakeTimers();
    const first = render(<ConsoleMock />);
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
    render(<ConsoleMock />);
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
    render(<ConsoleMock />);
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
    render(<ConsoleMock />);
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
    const page = render(<ConsoleMock />);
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

  // The real useRun/useRevealedHops final-hold integration is in finalHold.test.jsx.
  test.each(["approve", "deny"])("a recorded %s releases the hold, keeps its receipt and restores Send", async (decision) => {
    render(<ConsoleMock />);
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

  test("the external shell uses the Console coordinator before the single recorded reset", async () => {
    render(<ConsoleMock externalHeader />);
    const fallback = vi.fn();
    window.addEventListener("lab:top-menu-reset", fallback, { once: true });
    try {
      fireEvent.click(screen.getByTestId("beat-approve"));
      fireEvent.click(preset());
      await waitFor(() => expect(sent()).toHaveLength(1));
      fireEvent.click(screen.getByTestId("extra-view-switch"));
      fireEvent.click(screen.getByTestId("reset"));
      await waitFor(() => expect(sent()).toHaveLength(0));
      expect(observedReset.events).toEqual(["reset"]);
      expect(screen.queryByTestId("beat")).toBeNull();
      expect(screen.getByTestId("conversation")).toHaveTextContent(/Pick a preset/);
      // The coordinator returns false: only its Start-over CustomEvent, no second plain fallback Event.
      expect(fallback).toHaveBeenCalledOnce();
      expect(fallback.mock.calls[0][0]).toBeInstanceOf(CustomEvent);
    } finally { window.removeEventListener("lab:top-menu-reset", fallback); }
  });

  test("Chapter controls use the supported panel without dispatching a chat turn", () => {
    render(<ConsoleMock />);
    fireEvent.click(screen.getByTestId("chapter-next"));
    expect(screen.getByTestId("chapter-receipt")).toHaveTextContent("Next selected chapter 7.");
    fireEvent.click(screen.getByTestId("chapter-previous"));
    expect(screen.getByTestId("chapter-receipt")).toHaveTextContent("Previous selected chapter 6.");
    expect(sent()).toHaveLength(0);
    expect(screen.getByTestId("composer-send")).toBeInTheDocument();
  });

  test("the recorded later arrival supplies an agent-only turn through the real composer", () => {
    render(<ConsoleMock />);
    fireEvent.click(screen.getByTestId("beat-approve"));
    expect(screen.getAllByText(/Recorded answer 1\./)).toHaveLength(1);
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
