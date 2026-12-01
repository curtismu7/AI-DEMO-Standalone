import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import StepperBar from "./StepperBar.jsx";
import { initial } from "./stepper.js";

const state = (extra = {}) => ({
  ...initial(3), started: false, playing: false, atStop: false, counter: "Step 0 of 3",
  toggle: vi.fn(), prev: vi.fn(), next: vi.fn(), setSpeed: vi.fn(), reset: vi.fn(), ...extra,
});

describe("StepperBar", () => {
  it("is a keyboard-operable toolbar, with exactly one live counter", () => {
    const stepper = state();
    const onReset = vi.fn();
    const { rerender } = render(<StepperBar stepper={stepper} live onReset={onReset} />);
    expect(screen.getByRole("toolbar", { name: "Walkthrough controls" })).toBeInTheDocument();
    expect(screen.getByTestId("step-counter")).toHaveTextContent("Step 0 of 3");
    expect(screen.getByTestId("step-counter")).toHaveAttribute("aria-live", "polite");
    for (const key of ["step-toggle", "step-prev", "step-next", "step-reset"]) screen.getByTestId(key).focus();
    fireEvent.click(screen.getByRole("button", { name: "Simulate" }));
    fireEvent.click(screen.getByRole("button", { name: "Prev step" }));
    fireEvent.click(screen.getByRole("button", { name: "Next step" }));
    fireEvent.click(screen.getByRole("button", { name: "Reset positions" }));
    expect(stepper.toggle).toHaveBeenCalledOnce();
    expect(stepper.prev).toHaveBeenCalledOnce();
    expect(stepper.next).toHaveBeenCalledOnce();
    expect(onReset).toHaveBeenCalledOnce();
    rerender(<StepperBar stepper={stepper} live={false} onReset={onReset} />);
    expect(screen.getByTestId("step-counter")).toHaveAttribute("aria-live", "off");
  });
  it("changes Pause/Resume labels and chooses speed without disabling Reset", () => {
    const stepper = state({ started: true, playing: true, counter: "Step 1 of 3" });
    render(<StepperBar stepper={stepper} />);
    expect(screen.getByRole("button", { name: "Pause" })).toBeEnabled();
    expect(screen.getByRole("group", { name: "Speed" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "1x" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "0.5x" }));
    expect(stepper.setSpeed).toHaveBeenCalledWith(0.5);
    expect(screen.getByTestId("step-reset")).toBeEnabled();
  });
  it("disables walk controls only when there are no hops", () => {
    const stepper = state({ total: 0, counter: "Step 0 of 0" });
    render(<StepperBar stepper={stepper} />);
    for (const id of ["step-toggle", "step-prev", "step-next"]) expect(screen.getByTestId(id)).toBeDisabled();
    expect(screen.getByTestId("step-reset")).toBeEnabled();
  });
  it("keeps manual navigation and reset under reduced motion", () => {
    render(<StepperBar stepper={state()} reducedMotion />);
    expect(screen.queryByTestId("step-toggle")).not.toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Speed" })).not.toBeInTheDocument();
    expect(screen.getByTestId("step-prev")).toBeEnabled();
    expect(screen.getByTestId("step-next")).toBeEnabled();
    expect(screen.getByTestId("step-reset")).toBeEnabled();
  });
});
