// ModeModal tests (vitest + Testing Library + jsdom).
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import ModeModal, { DEFAULT_LINES } from "./ModeModal";

beforeEach(() => sessionStorage.clear());
afterEach(() => cleanup());

describe("ModeModal", () => {
  test("says MOCK with the default line, and closes on Got it", () => {
    render(<ModeModal mode="mock" />);
    const m = screen.getByTestId("mode-modal");
    expect(m.textContent).toMatch(/MOCK/);
    expect(m.textContent).toContain(DEFAULT_LINES.mock);
    fireEvent.click(screen.getByTestId("mode-modal-ok"));
    expect(screen.queryByTestId("mode-modal")).toBeNull();
  });
  test("says REAL with the lab's own line", () => {
    render(<ModeModal mode="real" lines={{ real: "Runs against your tenant." }} />);
    expect(screen.getByTestId("mode-modal").textContent).toMatch(/REAL.*Runs against your tenant\./);
    expect(screen.getByTestId("mode-modal").dataset.mode).toBe("real");
  });
  test("an unknown mode reads as MOCK (fail toward the cautious label)", () => {
    render(<ModeModal mode={undefined} />);
    expect(screen.getByTestId("mode-modal").dataset.mode).toBe("mock");
  });
  test("once dismissed it stays away for the session, and comes back for the other mode", () => {
    const { rerender } = render(<ModeModal mode="mock" />);
    fireEvent.click(screen.getByTestId("mode-modal-ok"));
    rerender(<ModeModal mode="mock" />);
    expect(screen.queryByTestId("mode-modal")).toBeNull();
    rerender(<ModeModal mode="real" />);
    expect(screen.getByTestId("mode-modal").dataset.mode).toBe("real");
  });
  test("Escape closes it", () => {
    render(<ModeModal mode="mock" />);
    fireEvent.keyDown(screen.getByTestId("mode-modal"), { key: "Escape" });
    expect(screen.queryByTestId("mode-modal")).toBeNull();
  });
  test("suppress keeps it off, and it shows when suppress ends", () => {
    const { rerender } = render(<ModeModal mode="mock" suppress />);
    expect(screen.queryByTestId("mode-modal")).toBeNull();
    rerender(<ModeModal mode="mock" suppress={false} />);
    expect(screen.getByTestId("mode-modal")).toBeTruthy();
  });
  test("blocked sessionStorage does not break it: it shows, and closes for this render", () => {
    const orig = Object.getOwnPropertyDescriptor(window, "sessionStorage");
    Object.defineProperty(window, "sessionStorage", { get() { throw new Error("blocked"); }, configurable: true });
    try {
      render(<ModeModal mode="mock" />);
      expect(screen.getByTestId("mode-modal")).toBeTruthy();
      fireEvent.click(screen.getByTestId("mode-modal-ok"));
      expect(screen.queryByTestId("mode-modal")).toBeNull();
    } finally { Object.defineProperty(window, "sessionStorage", orig); }
  });
  test("a different storageKey is a different memory", () => {
    const { unmount } = render(<ModeModal mode="mock" storageKey="a" />);
    fireEvent.click(screen.getByTestId("mode-modal-ok"));
    unmount();
    render(<ModeModal mode="mock" storageKey="b" />);
    expect(screen.getByTestId("mode-modal")).toBeTruthy();
  });
});
