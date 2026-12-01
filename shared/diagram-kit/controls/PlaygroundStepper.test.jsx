import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import PlaygroundStepper from "./PlaygroundStepper.jsx";
import { initial } from "./stepper.js";

const hops = [{ n: 1, from: "a", to: "b" }, { n: 2, from: "b", to: "b" }];
const noAnimation = () => ({ stop: vi.fn() });

function mount(extra = {}) {
  const resetPositions = vi.fn();
  const animate = vi.fn(noAnimation);
  const view = render(<PlaygroundStepper hops={hops} resetPositions={resetPositions} getRoot={() => null} animate={animate} nextFrame={() => Promise.resolve()} {...extra} />);
  return { ...view, resetPositions, animate };
}

describe("PlaygroundStepper", () => {
  it("Reset stops a running draw and restores positions; unmount also cancels", async () => {
    const cancel = vi.fn();
    // A player is injectable so the shared host can prove cancellation without SVG geometry.
    const player = { play: vi.fn(), cancel, setHidePacket: vi.fn(), busy: false };
    const resetPositions = vi.fn();
    const { unmount } = render(<PlaygroundStepper hops={hops} resetPositions={resetPositions} player={player} />);
    fireEvent.click(screen.getByRole("button", { name: "Simulate" }));
    expect(player.play).toHaveBeenCalled();
    const beforeReset = cancel.mock.calls.length;
    fireEvent.click(screen.getByRole("button", { name: "Reset positions" }));
    expect(resetPositions).toHaveBeenCalledOnce();
    expect(screen.getByTestId("step-counter")).toHaveTextContent("Step 0 of 2");
    expect(cancel.mock.calls.length).toBeGreaterThan(beforeReset);
    const afterReset = cancel.mock.calls.length;
    unmount();
    expect(cancel).toHaveBeenCalledTimes(afterReset + 1);
  });
  it("does not animate on first paint, calls a supplied onStep and tolerates missing geometry", async () => {
    const onStep = vi.fn();
    const { animate } = mount({ onStep });
    expect(animate).not.toHaveBeenCalled();
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Next step" })); });
    expect(onStep).toHaveBeenCalledWith(1);
    // The null diagram resolves instead of leaving Reset or unmount waiting on SVG.
    fireEvent.click(screen.getByRole("button", { name: "Reset positions" }));
  });
  it("Pause stops an active draw before Resume starts a newer one", () => {
    const player = { play: vi.fn(), cancel: vi.fn(), setHidePacket: vi.fn() };
    render(<PlaygroundStepper hops={hops} player={player} />);
    fireEvent.click(screen.getByRole("button", { name: "Simulate" }));
    expect(player.play).toHaveBeenCalledOnce();
    const beforePause = player.cancel.mock.calls.length;
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    expect(player.cancel.mock.calls.length).toBeGreaterThan(beforePause);
    fireEvent.click(screen.getByRole("button", { name: "Resume" }));
    expect(player.play).toHaveBeenCalledTimes(2);
  });
  it("reduced motion still works without matchMedia and never asks the player to draw", () => {
    const player = { play: vi.fn(), cancel: vi.fn(), setHidePacket: vi.fn() };
    render(<PlaygroundStepper hops={hops} player={player} reducedMotion />);
    expect(screen.queryByTestId("step-toggle")).not.toBeInTheDocument();
    expect(screen.getByTestId("step-prev")).toBeEnabled();
    expect(screen.getByTestId("step-next")).toBeEnabled();
    expect(player.setHidePacket).toHaveBeenCalledWith(true);
    expect(player.play).not.toHaveBeenCalled();
  });
  it("follows a live reduced-motion preference and never starts a draw", () => {
    let change;
    const query = { matches: false, addEventListener: vi.fn((_, fn) => { change = fn; }), removeEventListener: vi.fn() };
    vi.stubGlobal("matchMedia", () => query);
    const player = { play: vi.fn(), cancel: vi.fn(), setHidePacket: vi.fn() };
    const { unmount } = render(<PlaygroundStepper hops={hops} player={player} />);
    expect(screen.getByTestId("step-toggle")).toBeEnabled();
    act(() => { query.matches = true; change(); });
    expect(screen.queryByTestId("step-toggle")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next step" }));
    expect(screen.getByTestId("step-counter")).toHaveTextContent("Step 1 of 2");
    expect(player.play).not.toHaveBeenCalled();
    expect(player.setHidePacket).toHaveBeenLastCalledWith(true);
    unmount();
    expect(query.removeEventListener).toHaveBeenCalledWith("change", change);
    vi.unstubAllGlobals();
  });
});
