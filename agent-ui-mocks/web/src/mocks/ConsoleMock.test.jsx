import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import ConsoleMock from "./ConsoleMock.jsx";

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
  beforeEach(() => { sessionStorage.clear(); localStorage.clear(); });
  afterEach(() => { cleanup(); vi.useRealTimers(); });

  test.each(["mock", "real"])("%s: a busy burst is one run; completion, switching, typed Send and remount retain one send per available press", async (mode) => {
    vi.useFakeTimers();
    const first = render(<ConsoleMock />);
    if (mode === "real") fireEvent.click(screen.getByTestId("mode-real"));
    // Native clicks in one batch share the pre-render busy closure. The engine ref must reject the second.
    act(() => { preset().click(); preset().click(); });
    expect(sent()).toHaveLength(1);
    expect(screen.getByTestId("composer-send")).toHaveAttribute("aria-disabled", "true");
    // The real-browser probe asserts the submitted draft clears; JSDOM's native batch defers that nested update.
    expect(preset()).toHaveAttribute("aria-disabled", "true");

    fireEvent.click(screen.getByTestId("extra-view-switch"));
    fireEvent.click(screen.getByRole("button", { name: "Console view" }));
    fireEvent.click(preset());
    expect(sent()).toHaveLength(1);
    act(() => { vi.advanceTimersByTime(50); });
    expect(preset()).not.toHaveAttribute("aria-disabled", "true");
    fireEvent.click(preset());
    expect(sent()).toHaveLength(2);
    act(() => { vi.advanceTimersByTime(50); });

    fireEvent.change(screen.getByTestId("composer-input"), { target: { value: "A recorded-dispatch boundary check" } });
    fireEvent.click(screen.getByTestId("composer-send"));
    expect(screen.getByText("A recorded-dispatch boundary check", { selector: ".turn__said" })).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("composer-send"));
    expect(screen.getAllByText("A recorded-dispatch boundary check", { selector: ".turn__said" })).toHaveLength(1);

    fireEvent.click(preset());
    expect(sent()).toHaveLength(3); // typing must not swallow the next recorded preset
    fireEvent.click(screen.getByTestId("reset"));
    expect(sent()).toHaveLength(0);
    first.unmount();
    render(<ConsoleMock />);
    expect(sent()).toHaveLength(0);
    expect(screen.getByTestId("composer-input")).toHaveValue("");
    // Native clicks in one batch share the pre-render busy closure. The engine ref must reject the second.
    act(() => { preset().click(); preset().click(); });
    expect(sent()).toHaveLength(1);
  });
});
