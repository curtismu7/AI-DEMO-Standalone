import { describe, expect, it, vi } from "vitest";
import { createArrowPlayer, restoreArrow } from "./arrowPlayer.js";

const flush = () => new Promise((r) => setTimeout(r, 0));
const clean = (p) => ["animation", "strokeDasharray", "strokeDashoffset", "stroke", "markerEnd"].every((k) => p.style[k] === "");

function setup({ missing = [], self = false } = {}) {
  const root = document.createElement("div");
  root.className = "react-flow";
  const paths = [];
  const addEdge = (id) => {
    const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
    group.setAttribute("class", "react-flow__edge"); group.setAttribute("data-id", id);
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("class", "react-flow__edge-path");
    path.getTotalLength = () => 100; path.getPointAtLength = (n) => ({ x: n, y: 5 });
    group.appendChild(path); root.appendChild(group); paths.push(path);
  };
  if (!missing.includes(0)) addEdge("h1");
  if (!missing.includes(1)) addEdge("h2");
  const box = document.createElement("div"); box.dataset.testid = `dk-node-${self ? "a" : "b"}`;
  const animation = { cancel: vi.fn() }; box.animate = vi.fn(() => animation); root.appendChild(box);
  const packet = document.createElement("div");
  const runs = []; const animate = vi.fn((from, to, opts) => { const r = { opts, stop: vi.fn() }; runs.push(r); return r; });
  const pending = []; const nextFrame = () => new Promise((r) => pending.push(r));
  const player = createArrowPlayer({ getRoot: () => root, getPacket: () => packet, animate, nextFrame, findTries: 2 });
  const steps = [{ n: 1, from: "a", to: self ? "a" : "b" }, { n: 2, from: "b", to: "b" }];
  return { root, paths, box, animation, packet, runs, animate, player, addEdge, steps, pending };
}
const opts = (t, extra = {}) => ({ from: 0, to: 0, steps: t.steps, colorFor: () => "var(--status-info)", dur: 0.5, ...extra });

describe("arrowPlayer", () => {
  it("uses the kit selectors, re-reads geometry mid-draw and restores every borrowed style", async () => {
    const t = setup(); const done = t.player.play(opts(t)); await flush();
    expect(t.animate).toHaveBeenCalledOnce();
    t.paths[0].getTotalLength = () => 200;
    t.runs[0].opts.onUpdate(0.5);
    expect(t.paths[0].style.strokeDasharray).toBe("200");
    expect(t.paths[0].style.strokeDashoffset).toBe("100");
    expect(t.packet.style.transform).toBe("translate(92px, -3px)");
    t.runs[0].opts.onComplete(); await done;
    expect(clean(t.paths[0])).toBe(true);
    expect(t.box.animate).toHaveBeenCalledWith([{ transform: "scale(1)" }, { transform: "scale(1.06)" }, { transform: "scale(1)" }], { duration: 420, easing: "ease-out" });
    expect(t.box.style.transform).toBe("");
    expect(t.packet.style.opacity).toBe("0");
  });
  it("cancel stops motion, settles play, and a late frame leaves no styles", async () => {
    const t = setup(); const done = t.player.play(opts(t)); await flush();
    t.runs[0].opts.onUpdate(0.25); t.player.cancel();
    await done; // animate().stop() is not required to call onComplete
    expect(t.runs[0].stop).toHaveBeenCalledOnce();
    t.runs[0].opts.onUpdate(0.8);
    expect(clean(t.paths[0])).toBe(true);
    expect(t.player.busy).toBe(false);
  });
  it("a newer play stops the old draw and ignores its late completion", async () => {
    const t = setup();
    const oldDone = t.player.play(opts(t)); await flush();
    const newDone = t.player.play(opts(t)); await flush();
    expect(t.runs[0].stop).toHaveBeenCalledOnce();
    t.runs[1].opts.onUpdate(0.5);
    const drawn = t.paths[0].style.strokeDasharray;
    await oldDone;
    t.runs[0].opts.onComplete();
    expect(t.paths[0].style.strokeDasharray).toBe(drawn);
    expect(t.box.animate).not.toHaveBeenCalled();
    t.runs[1].opts.onComplete(); await newDone;
    expect(t.box.animate).toHaveBeenCalledOnce();
    expect(clean(t.paths[0])).toBe(true);
  });
  it("missing geometry waits the bounded number of frames then skips it without a pulse", async () => {
    const t = setup({ missing: [0] });
    const done = t.player.play(opts(t));
    await flush(); for (let i = 0; i < 3; i += 1) { t.pending.splice(0).forEach((r) => r()); await flush(); }
    await done;
    expect(t.animate).not.toHaveBeenCalled(); expect(t.box.animate).not.toHaveBeenCalled();
    expect(t.player.busy).toBe(false);
  });
  it("a self hop pulses its node and never draws an arrow", async () => {
    const t = setup({ missing: [0], self: true });
    await t.player.play(opts(t));
    expect(t.animate).not.toHaveBeenCalled();
    expect(t.box.animate).toHaveBeenCalledOnce();
    expect(t.pending).toHaveLength(0);
    expect(t.box.style.transform).toBe("");
  });
  it("restoreArrow is safe on a missing path", () => {
    expect(() => restoreArrow(null)).not.toThrow();
    const t = setup(); t.paths[0].style.stroke = "var(--status-info)"; restoreArrow(t.paths[0]); expect(clean(t.paths[0])).toBe(true);
  });
});
