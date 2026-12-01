import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { counterText, planRun, useRunStepper } from "./useRunStepper.js";

const hops = [
  { n: 1, from: "agent", to: "gateway", verdict: "ok" },
  { n: 2, from: "gateway", to: "gateway", verdict: "held" },
  { n: 3, from: "gateway", to: "tool", verdict: "skip" },
  { n: 4, from: "tool", to: "resource", verdict: "ok" },
];

describe("run plan and counter", () => {
  it("walks self hops but leaves skipped hops out, and stops on an unanswered hold", () => {
    const plan = planRun(hops, "held");
    expect(plan.ns).toEqual([1, 2, 4]);
    expect(plan.stop).toBe(1);
    expect(plan.stopsEarly).toBe(true);
    expect(planRun(undefined).stopHop).toBe(null);
  });
  it("uses the diagram's Step vocabulary", () => {
    expect(counterText({ total: 3, step: 0 })).toBe("Step 1 of 3");
    expect(counterText({ total: 3, step: -1 })).toBe("Step 0 of 3");
    expect(counterText({ total: 0, step: -1 })).toBe("Step 0 of 0");
  });
});

describe("useRunStepper", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());
  it("Next/Prev start paused, a new run resets in the same render, and timers stop at a hold", () => {
    const { result, rerender } = renderHook(({ run }) => useRunStepper(run), { initialProps: { run: hops } });
    act(() => result.current.next());
    expect(result.current).toMatchObject({ step: 0, paused: true, selected: 1 });
    act(() => vi.advanceTimersByTime(3000));
    expect(result.current.step).toBe(0);
    act(() => result.current.toggle());
    act(() => vi.advanceTimersToNextTimer());
    act(() => vi.advanceTimersToNextTimer());
    expect(result.current).toMatchObject({ step: 1, playing: false, selected: 2, atStop: true });
    act(() => result.current.next());
    expect(result.current).toMatchObject({ step: 2, selected: 4 });
    rerender({ run: [...hops] });
    expect(result.current).toMatchObject({ step: -1, selected: null });
  });
  it("unmount cancels its timer", () => {
    const { result, unmount } = renderHook(() => useRunStepper(hops, "allowed"));
    act(() => result.current.simulate());
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
