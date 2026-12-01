import { describe, expect, it } from "vitest";
import { counterText, initial, reduce, SPEEDS, speedMs } from "./stepper.js";

const run = (state, ...actions) => actions.reduce((s, a) => reduce(s, typeof a === "string" ? { type: a } : a), state);

describe("diagram stepper", () => {
  it("starts off and Simulate begins playing at Step 1, except for an empty diagram", () => {
    expect(initial(3)).toEqual({ total: 3, step: -1, paused: false, speed: 1 });
    expect(counterText(initial(3))).toBe("Step 0 of 3");
    expect(run(initial(3), "simulate")).toMatchObject({ step: 0, paused: false });
    expect(counterText(run(initial(3), "simulate"))).toBe("Step 1 of 3");
    expect(run(initial(0), "simulate").step).toBe(-1);
    expect(counterText(initial(0))).toBe("Step 0 of 0");
  });
  it("clamps Prev and Next and pauses on a manual step", () => {
    expect(run(initial(2), "simulate", "prev").step).toBe(0);
    expect(run(initial(2), "simulate", "next", "next", "next").step).toBe(1);
    expect(run(initial(3), "simulate", { type: "goto", step: 99 })).toMatchObject({ step: 2, paused: true });
    expect(run(initial(3), "simulate", { type: "goto", step: -10 })).toMatchObject({ step: 0, paused: true });
  });
  it("stops on the terminal hop, resumes from the middle, and resets", () => {
    expect(run(initial(3), "simulate", "tick", "tick", "tick")).toMatchObject({ step: 2, paused: true });
    expect(run(initial(3), "simulate", "tick", "pause", "resume")).toMatchObject({ step: 1, paused: false });
    expect(run(initial(3), "simulate", "tick", "tick", "tick", "resume")).toMatchObject({ step: 0, paused: false });
    expect(run(initial(3), "simulate", "stop")).toMatchObject({ step: -1, paused: false });
    expect(run(initial(3), { type: "speed", speed: 0.5 }, "simulate", { type: "total", total: 8 })).toMatchObject({ step: -1, total: 8, speed: 0.5 });
  });
  it("keeps only the 0.5x, 1x and 2x speed contract", () => {
    expect(SPEEDS.map((s) => s.id)).toEqual([0.5, 1, 2]);
    expect(run(initial(3), { type: "speed", speed: 0.5 }, "simulate").speed).toBe(0.5);
    expect(run(initial(3), { type: "speed", speed: 4 }).speed).toBe(1);
    expect(speedMs(0.5)).toBeGreaterThan(speedMs(1));
    expect(speedMs(2)).toBeLessThan(speedMs(1));
  });
});
