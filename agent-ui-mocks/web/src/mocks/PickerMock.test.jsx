import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import PickerMock from "./PickerMock.jsx";


describe("PickerMock", () => {
  beforeEach(() => { vi.stubGlobal("matchMedia", (query) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} })); });
  afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

  test("cancel preserves the visible draft; an uninterrupted second pick sends once", () => {
    vi.useFakeTimers();
    render(<PickerMock />);
    const input = screen.getByTestId("composer-input");
    const select = screen.getByTestId("wtt-select");
    fireEvent.change(select, { target: { value: "first" } });
    act(() => { vi.advanceTimersByTime(50); });
    const partial = input.value;
    expect(partial.length).toBeGreaterThan(0);
    expect(partial.length).toBeLessThan("First request".length);
    fireEvent.keyDown(input, { key: "Escape" });
    act(() => { vi.advanceTimersByTime(3000); });
    expect(input).toHaveValue(partial);
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
    fireEvent.change(select, { target: { value: "second" } });
    act(() => { vi.advanceTimersByTime(1300); });
    act(() => { vi.advanceTimersByTime(700); });
    expect(screen.getByText("Second request", { selector: ".turn__said" })).toBeInTheDocument();
    expect(screen.getByText("Mock received: Second request")).toBeInTheDocument();
  });
});
