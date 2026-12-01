import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useRevealedHops } from "./useRevealedHops";

const hops = [
  { n: 1, verdict: "ok" }, { n: 2, verdict: "skip" }, { n: 3, verdict: "held" },
  { n: 4, verdict: "ok" }, { n: 5, verdict: "skip" },
];
const setup = (list = hops) => renderHook((props) => useRevealedHops(props), { initialProps: { hops: list, runKey: "run-1", animate: false } });

beforeEach(() => { vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} })); });
afterEach(() => { vi.unstubAllGlobals(); });

describe("manual stepping", () => {
  it("Next pauses, honours skip hops and stops at a held hop", () => {
    const { result } = setup();
    expect(result.current.revealed).toBe(3);
    expect(result.current.held).toBe(true);
    act(() => result.current.stepForward());
    expect(result.current.revealed).toBe(3);
    expect(result.current.playing).toBe(false);
    expect(result.current.last.n).toBe(3);
  });

  it("Prev includes skipped hops in the detail rail and stops playing", () => {
    const { result } = setup();
    const { result: r } = setup([{ ...hops[0], verdict: "held" }, { n: 2, verdict: "ok" }]);
    act(() => result.current.stepBack());
    expect(result.current.revealed).toBe(2);
    expect(result.current.playing).toBe(false);
    expect(result.current.last.n).toBe(2);
    expect(result.current.held).toBe(false);
    act(() => result.current.stepForward());
    act(() => result.current.stepForward());
    expect(result.current.last.n).toBe(3);
    expect(result.current.held).toBe(true);
    expect(r.current.held).toBe(true);
    act(() => r.current.stepForward());
    expect(r.current.last.n).toBe(1);
  });

  it("no-ops at boundaries", () => {
    const { result } = renderHook((props) => useRevealedHops(props), { initialProps: { hops: [], runKey: "empty", animate: false } });
    expect(result.current.revealed).toBe(0);
    act(() => result.current.stepBack());
    act(() => result.current.stepForward());
    expect(result.current.revealed).toBe(0);
  });
});
