import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useRun } from "./useRun.js";


describe("the real Mock run adapter", () => {
  beforeEach(() => {
    vi.stubGlobal("matchMedia", (media) => ({ matches: media.includes("prefers-reduced-motion"), media, addEventListener() {}, removeEventListener() {} }));
  });
  afterEach(() => { vi.unstubAllGlobals(); });

  it("keeps an idle parent render from hiding the first hop, then derives Reset from evidence", () => {
    const { result, rerender } = renderHook(() => useRun());
    expect(result.current.hops).toHaveLength(0);
    expect(result.current.started).toBe(false);
    // A theme or equivalent parent state update must not supply a new empty-hop
    // subscription that consumes the next run's completion transition.
    rerender();
    act(() => { result.current.start([{ n: 1, from: "Agent", to: "Tool", title: "Call", verdict: "permit" }]); });
    expect(result.current.hops).toHaveLength(1);
    expect(result.current.shown).toHaveLength(1);
    expect(result.current.started).toBe(true);
    expect(result.current.running).toBe(false);
    expect(result.current.done).toBe(true);
    expect(result.current.selected).toBe(1);
    act(() => { result.current.reset(); });
    expect(result.current.runKey).toBe(2);
    expect(result.current.shown).toHaveLength(0);
    expect(result.current.started).toBe(false);
    expect(result.current.running).toBe(false);
    expect(result.current.done).toBe(false);
  });
});
