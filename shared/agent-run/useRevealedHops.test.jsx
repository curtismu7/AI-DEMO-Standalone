import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useRevealedHops } from "./useRevealedHops";

const hops = [
  { n: 1, verdict: "ok" }, { n: 2, verdict: "skip" }, { n: 3, verdict: "held" },
  { n: 4, verdict: "ok" }, { n: 5, verdict: "skip" },
];
const setup = (list = hops) => renderHook((props) => useRevealedHops(props), { initialProps: { hops: list, runKey: "run-1", animate: false } });
const automatic = () => renderHook((props) => useRevealedHops(props), { initialProps: { hops, runKey: "run-1", intervalMs: 100 } });

beforeEach(() => { vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} })); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe("automatic reveal", () => {
  it("starts the first response published into an initially empty run under the same key", () => {
    vi.useFakeTimers(); vi.stubEnv("MODE", "production");
    const first = { n: 1, verdict: "ok" };
    const { result, rerender } = renderHook((props) => useRevealedHops(props), { initialProps: { hops: [], runKey: "run-1", intervalMs: 100 } });
    expect(result.current.revealed).toBe(0);
    expect(result.current.playing).toBe(false);
    rerender({ hops: [first], runKey: "run-1", intervalMs: 100 });
    expect(result.current.playing).toBe(true);
    expect(result.current.revealed).toBe(0);
    act(() => { vi.advanceTimersByTime(100); });
    expect(result.current.revealed).toBe(1);
    expect(result.current.playing).toBe(false);
  });

  it("schedules a new response arriving while the same run waits at its current last hop", () => {
    vi.useFakeTimers(); vi.stubEnv("MODE", "production");
    const only = [{ n: 1, verdict: "ok" }, { n: 2, verdict: "ok" }];
    const { result, rerender } = renderHook((props) => useRevealedHops(props), { initialProps: { hops: only.slice(0, 1), runKey: "run-1", intervalMs: 100 } });
    expect(result.current.revealed).toBe(1);
    expect(result.current.playing).toBe(false);
    rerender({ hops: only, runKey: "run-1", intervalMs: 100 });
    expect(result.current.playing).toBe(true);
    expect(result.current.revealed).toBe(1);
    act(() => { vi.advanceTimersByTime(100); });
    expect(result.current.revealed).toBe(2);
    expect(result.current.playing).toBe(false);
  });

  it.each(["toggle", "stepBack"])("%s remains stopped when an equivalent hops array is recreated", (control) => {
    vi.useFakeTimers(); vi.stubEnv("MODE", "production");
    const { result, rerender } = automatic();
    expect(result.current.playing).toBe(true);
    const revealed = result.current.revealed;
    act(() => result.current[control]());
    expect(result.current.playing).toBe(false);
    rerender({ hops: hops.map((hop) => ({ ...hop })), runKey: "run-1", intervalMs: 100 });
    expect(result.current.playing).toBe(false);
    expect(result.current.revealed).toBe(control === "stepBack" ? revealed - 1 : revealed);
    rerender({ hops: [...hops.map((hop) => ({ ...hop })), { n: 6, verdict: "ok" }], runKey: "run-1", intervalMs: 100 });
    expect(result.current.playing).toBe(false);
    act(() => result.current.toggle());
    expect(result.current.playing).toBe(true);
  });

  it("reveals each same-run partial publication immediately under reduced motion", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
    const only = [{ n: 1, verdict: "ok" }, { n: 2, verdict: "ok" }];
    const { result, rerender } = renderHook((props) => useRevealedHops(props), { initialProps: { hops: only.slice(0, 1), runKey: "run-1", animate: true } });
    expect(result.current.revealed).toBe(1);
    expect(result.current.playing).toBe(false);
    rerender({ hops: only, runKey: "run-1", animate: true });
    expect(result.current.revealed).toBe(2);
    expect(result.current.playing).toBe(false);
  });

  it.each(["replay", "toggle"])("%s at completion does not block a later same-run response under reduced motion", (control) => {
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
    const only = [{ n: 1, verdict: "ok" }, { n: 2, verdict: "ok" }];
    const { result, rerender } = renderHook((props) => useRevealedHops(props), { initialProps: { hops: only.slice(0, 1), runKey: "run-1", animate: true } });
    expect(result.current.done).toBe(true);
    act(() => result.current[control]());
    expect(result.current.revealed).toBe(1);
    rerender({ hops: only, runKey: "run-1", animate: true });
    expect(result.current.revealed).toBe(2);
    expect(result.current.playing).toBe(false);
  });

  it("Skip survives equivalent hops recreation but resumes for an answered hold or a later response", () => {
    vi.useFakeTimers(); vi.stubEnv("MODE", "production");
    const stable = hops.map((hop) => ({ ...hop }));
    const { result, rerender } = renderHook((props) => useRevealedHops(props), { initialProps: { hops: stable, runKey: "run-1", intervalMs: 100 } });
    act(() => result.current.skip());
    expect(result.current.revealed).toBe(3);
    expect(result.current.held).toBe(true);
    const same = hops.map((hop) => ({ ...hop }));
    rerender({ hops: same, runKey: "run-1", intervalMs: 100 });
    expect(result.current.playing).toBe(false);
    expect(result.current.revealed).toBe(3);
    const answered = same.map((hop) => hop.n === 3 ? { ...hop, verdict: "ok" } : hop);
    rerender({ hops: answered, runKey: "run-1", intervalMs: 100 });
    expect(result.current.playing).toBe(true);
    act(() => { vi.advanceTimersByTime(200); });
    expect(result.current.revealed).toBe(5);
    rerender({ hops: [...answered, { n: 6, verdict: "ok" }], runKey: "run-1", intervalMs: 100 });
    act(() => result.current.skip());
    expect(result.current.revealed).toBe(6);
    rerender({ hops: [...answered, { n: 6, verdict: "ok" }, { n: 7, verdict: "ok" }], runKey: "run-1", intervalMs: 100 });
    expect(result.current.playing).toBe(true);
    act(() => { vi.advanceTimersByTime(100); });
    expect(result.current.revealed).toBe(7);
  });

  it("stops on the tick that reaches a held hop, before effect cleanup", () => {
    vi.useFakeTimers(); vi.stubEnv("MODE", "production");
    const { result } = automatic();
    expect(result.current.revealed).toBe(hops.findIndex((hop) => hop.verdict === "held"));
    expect(result.current.playing).toBe(true);
    act(() => { vi.advanceTimersByTime(100); });
    expect(result.current.revealed).toBe(3);
    expect(result.current.held).toBe(true);
    expect(result.current.playing).toBe(false);
    act(() => { vi.advanceTimersByTime(500); });
    expect(result.current.revealed).toBe(3);
  });
});

describe("manual stepping", () => {
  it("Next pauses, honours skip hops and stops at a held hop", () => {
    const { result } = setup();
    expect(result.current.revealed).toBe(3);
    expect(result.current.held).toBe(true);
    act(() => result.current.stepForward());
    expect(result.current.revealed).toBe(3);
    expect(result.current.playing).toBe(false);
    expect(result.current.last.n).toBe(3);
    expect(result.current.shown.map((hop) => hop.n)).toEqual([1, 2, 3]);
    expect(result.current.done).toBe(false);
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

  it("Prev then Next controls onto a hold stays stopped until answering it resumes later hops", () => {
    vi.useFakeTimers(); vi.stubEnv("MODE", "production");
    const { result, rerender } = automatic();
    act(() => result.current.stepBack());
    act(() => result.current.stepForward()); // skipped hop
    act(() => result.current.stepForward()); // hold
    expect(result.current.revealed).toBe(3);
    expect(result.current.held).toBe(true);
    expect(result.current.playing).toBe(false);
    const same = hops.map((hop) => ({ ...hop }));
    rerender({ hops: same, runKey: "run-1", intervalMs: 100 });
    expect(result.current.revealed).toBe(3);
    expect(result.current.playing).toBe(false);
    const answered = same.map((hop) => hop.n === 3 ? { ...hop, verdict: "ok" } : hop);
    rerender({ hops: answered, runKey: "run-1", intervalMs: 100 });
    expect(result.current.revealed).toBe(3);
    expect(result.current.playing).toBe(true);
    act(() => { vi.advanceTimersByTime(100); });
    expect(result.current.shown.map((hop) => hop.n)).toEqual([1, 2, 3, 4, 5]);
    expect(result.current.playing).toBe(false);
  });

  it("no-ops at boundaries", () => {
    const { result } = renderHook((props) => useRevealedHops(props), { initialProps: { hops: [], runKey: "empty", animate: false } });
    expect(result.current.revealed).toBe(0);
    act(() => result.current.stepBack());
    act(() => result.current.stepForward());
    expect(result.current.revealed).toBe(0);
  });
});
