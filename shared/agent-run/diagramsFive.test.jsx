// Criterion 26 (final UI standard, 2026-12-06): Topology draws the run live on an ELK layout that never moves a box mid-run, every fit in
// Topology and Flow is at most 1:1, and Flow stops refitting once the visitor zooms or pans. React Flow and ELK are wrapped so the test can
// see the props, the fits and when the layout lands.
import fs from "node:fs";
import path from "node:path";
import { useRef } from "react";
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const rf = vi.hoisted(() => ({ fit: [], last: null }));
vi.mock("@xyflow/react", async (load) => {
  const actual = await load();
  return {
    ...actual,
    useReactFlow: () => ({ ...actual.useReactFlow(), fitView: (opts) => { rf.fit.push(opts); return Promise.resolve(true); } }),
    ReactFlow: (props) => { rf.last = props; return <actual.ReactFlow {...props} />; },
  };
});
const elk = vi.hoisted(() => ({ pending: [], calls: 0 }));
vi.mock("elkjs/lib/elk.bundled.js", () => ({
  default: class {
    layout(graph) {
      elk.calls += 1;
      return new Promise((resolve) => { elk.pending.push(() => resolve({ children: graph.children.map((c, i) => ({ id: c.id, x: 1000 + i * 300, y: 700 })) })); });
    }
  },
}));
import TopologyView, { clearLayoutCache } from "./TopologyView";
import FlowView, { useContainerFit } from "./FlowView";

const H = (n, from, to, extra = {}) => ({ n, from, to, title: `Step ${n}`, kind: "call", verdict: "ok", mock: true, ...extra });
const run = [H(1, "agent", "gateway"), H(2, "gateway", "authorize", { verdict: "held" }), H(3, "gateway", "mcp", { verdict: "deny" }), H(4, "gateway", "agent")];
const motion = (reduce) => vi.stubGlobal("matchMedia", (q) => ({ matches: Boolean(reduce) && /reduce/.test(q), media: q, addEventListener() {}, removeEventListener() {} }));
const flush = async () => { await act(async () => { await Promise.resolve(); await new Promise((r) => setTimeout(r, 0)); }); };
const landElk = async () => { await flush(); const go = elk.pending.splice(0); go.forEach((f) => f()); await flush(); await act(async () => { await new Promise((r) => setTimeout(r, 40)); }); };
const pos = () => Object.fromEntries(rf.last.nodes.map((n) => [n.id, n.position]));
const elkPlaced = () => Object.values(pos()).every((p) => p.x >= 1000);

beforeEach(() => { clearLayoutCache(); rf.fit.length = 0; rf.last = null; elk.pending.length = 0; elk.calls = 0; motion(false); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); });

describe("Topology", () => {
  it("loads ELK lazily: no static import in TopologyView or EvidenceColumn", () => {
    const src = (f) => fs.readFileSync(path.join(process.cwd(), "src", "agent-run", f), "utf8");
    expect(src("TopologyView.jsx")).not.toMatch(/^import[^\n]*elkjs/m);
    expect(src("TopologyView.jsx")).toMatch(/import\("elkjs\/lib\/elk\.bundled\.js"\)/);
    expect(src("EvidenceColumn.jsx")).not.toMatch(/elkjs/);
  });

  it("applies the ELK layout when it lands before the first hop is drawn", async () => {
    render(<TopologyView hops={run} shown={[]} selected={null} onSelect={() => {}} runKey="a" />);
    expect(elkPlaced()).toBe(false);
    await landElk();
    expect(elkPlaced()).toBe(true);
    expect(rf.fit.length).toBeGreaterThan(0);
    rf.fit.forEach((opts) => expect(opts?.maxZoom).toBe(1));
  });

  it("a layout that lands after the first hop never moves a box mid-run; it is kept for the next cast", async () => {
    const { rerender } = render(<TopologyView hops={run} shown={[]} selected={null} onSelect={() => {}} runKey="b" />);
    await flush();
    const snake = pos();
    rerender(<TopologyView hops={run} shown={run.slice(0, 1)} selected={null} onSelect={() => {}} runKey="b" />);
    await landElk();
    expect(pos()).toEqual(snake);
    cleanup();
    render(<TopologyView hops={run} shown={[]} selected={null} onSelect={() => {}} runKey="c" />);
    await flush();
    expect(elkPlaced()).toBe(true);
  });

  it("a layout that lands after a box was dragged never moves a box", async () => {
    const hops = run.map((h) => ({ ...h, title: `${h.title} drag` }));
    const other = [...hops, H(5, "agent", "llm")];
    render(<TopologyView hops={other} shown={[]} selected={null} onSelect={() => {}} runKey="d" />);
    await flush();
    act(() => { rf.last.onNodesChange([{ type: "position", id: "agent", dragging: true, position: { x: 5, y: 5 } }]); });
    const before = pos();
    expect(before.agent).toEqual({ x: 5, y: 5 });
    await landElk();
    expect(pos()).toEqual(before);
  });

  it("draws only revealed arrows, lights exactly one while nothing is selected, and colours refused and held arrows", async () => {
    render(<TopologyView hops={run} shown={run.slice(0, 3)} selected={null} onSelect={() => {}} runKey="e" />);
    await flush();
    const edges = rf.last.edges;
    expect(edges.map((e) => e.id)).toEqual(["h1", "h2", "h3"]);
    expect(edges.filter((e) => /tp-edge--now/.test(e.className))).toHaveLength(1);
    expect(edges.find((e) => e.id === "h3").className).toMatch(/tp-edge--deny/);
    expect(edges.find((e) => e.id === "h2").className).toMatch(/tp-edge--warn/);
    expect(edges.find((e) => e.id === "h3").animated).toBe(true);
    const idle = rf.last.nodes.filter((n) => n.data.state === "idle").map((n) => n.id);
    expect(idle).toEqual([]);
  });

  it("a box the run has not reached is idle (dimmed by fill, never by opacity)", async () => {
    render(<TopologyView hops={run} shown={run.slice(0, 1)} selected={null} onSelect={() => {}} runKey="f" />);
    await flush();
    expect(rf.last.nodes.filter((n) => n.data.state === "idle").map((n) => n.id).sort()).toEqual(["authorize", "mcp"]);
    const css = fs.readFileSync(path.join(process.cwd(), "src", "agent-run", "agent-run.css"), "utf8");
    const rules = [...css.matchAll(/\.tp-node\[data-state="idle"\][^{]*\{([^}]*)\}/g)].map((m) => m[1]).join(" ");
    expect(rules).toMatch(/border-style:\s*dashed/);
    expect(rules).not.toMatch(/opacity/);
    const edgeCss = css.replace(/\s+/g, " ");
    expect(edgeCss).toMatch(/\.tp-edge--deny [^{]*\{[^}]*stroke: var\(--status-deny\)/);
    expect(edgeCss).toMatch(/\.tp-edge--warn [^{]*\{[^}]*stroke: var\(--status-warn\)/);
  });

  it("reduced motion: the newest arrow is lit but not animated", async () => {
    motion(true);
    render(<TopologyView hops={run} shown={run.slice(0, 2)} selected={null} onSelect={() => {}} runKey="g" />);
    await flush();
    const now = rf.last.edges.find((e) => /tp-edge--now/.test(e.className));
    expect(now.id).toBe("h2");
    expect(now.animated).toBe(false);
  });

  it("every fit option it hands React Flow is at most 1:1, and the wheel scrolls the page", async () => {
    render(<TopologyView hops={run} shown={run} selected={null} onSelect={() => {}} runKey="h" />);
    await flush();
    expect(rf.last.fitViewOptions.maxZoom).toBe(1);
    expect(rf.last.zoomOnScroll).toBe(false);
    expect(rf.last.preventScrolling).toBe(false);
  });
});

describe("refits", () => {
  it("the refit on resize, fold or full screen (useContainerFit) stays at 1:1", () => {
    let observed = null;
    vi.stubGlobal("ResizeObserver", class { constructor(cb) { observed = cb; } observe() {} unobserve() {} disconnect() {} });
    const fit = vi.fn();
    function Probe() {
      const ref = useContainerFit(fit);
      const set = useRef(false);
      return <div ref={(el) => { ref.current = el; if (el && !set.current) { set.current = true; Object.defineProperty(el, "clientWidth", { value: 300 }); Object.defineProperty(el, "clientHeight", { value: 200 }); } }} />;
    }
    render(<Probe />);
    observed([{ contentRect: { width: 300, height: 200 } }]);
    observed([{ contentRect: { width: 600, height: 200 } }]);
    expect(fit).toHaveBeenCalledTimes(1);
    expect(fit.mock.calls[0][0].maxZoom).toBe(1);
  });

  it("Flow refits when a new box joins, at most 1:1, unless the visitor zoomed or panned during this run", async () => {
    vi.useFakeTimers();
    const hops = [H(1, "agent", "gateway"), H(2, "gateway", "mcp"), H(3, "mcp", "api")];
    const view = (shown, runKey = "r1") => <FlowView hops={hops} shown={shown} runKey={runKey} controls={{ revealed: shown.length, total: hops.length }} />;
    const { rerender } = render(view(hops.slice(0, 1)));
    act(() => { vi.advanceTimersByTime(200); });
    rf.fit.length = 0;
    rerender(view(hops.slice(0, 2)));
    act(() => { vi.advanceTimersByTime(200); });
    expect(rf.fit.length).toBeGreaterThan(0);
    rf.fit.forEach((opts) => expect(opts.maxZoom).toBe(1));
    rf.fit.length = 0;
    act(() => { rf.last.onMoveStart?.(new MouseEvent("wheel"), { x: 0, y: 0, zoom: 1 }); });
    rerender(view(hops.slice(0, 3)));
    act(() => { vi.advanceTimersByTime(200); });
    expect(rf.fit).toEqual([]);
    rerender(view(hops.slice(0, 1), "r2"));
    rerender(view(hops.slice(0, 2), "r2"));
    act(() => { vi.advanceTimersByTime(200); });
    expect(rf.fit.length).toBeGreaterThan(0);
  });
});
