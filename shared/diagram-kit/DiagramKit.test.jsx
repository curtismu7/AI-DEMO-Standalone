// The kit's component tests (diagramKit.test.js has the pure ones). They run wherever the kit is vendored.
// React Flow does not render edges in jsdom (nothing is measured), so the arrow's own drawing is checked in a real browser.
import { useEffect } from "react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ReactFlow, ReactFlowProvider, useReactFlow, ViewportPortal } from "@xyflow/react";

// Isolate only the no-observer fallback from React Flow's own ZoomPane observer.
// Ordinary label tests still mount the real ReactFlow above.
const portal = vi.hoisted(() => ({ isolated: false }));
vi.mock("@xyflow/react", async (load) => {
  const actual = await load();
  return { ...actual, ViewportPortal: ({ children }) => portal.isolated ? <div data-testid="isolated-viewport">{children}</div> : <actual.ViewportPortal>{children}</actual.ViewportPortal> };
});
import * as Kit from "./DiagramKit.jsx";
const { ArrowNoLabel, EdgeLabels, FitOpen, Passport, PassportActions } = Kit;
import { boxPassport, labelHasBoxClearance, placeLabels, sidePoint } from "./diagramKit.js";

// React Flow fits the view on a short timer; let it finish before the page is torn down, or it fires into a closed window.
afterEach(async () => { await act(async () => { await new Promise((r) => setTimeout(r, 120)); }); cleanup(); vi.restoreAllMocks(); });

const nodes = [{ id: "a", position: { x: 0, y: 0 }, data: {} }, { id: "b", position: { x: 400, y: 0 }, data: {} }];
const items = [
  { id: "e0", text: "first", source: "a", target: "b", sourceHandle: "r", targetHandle: "l" },
  { id: "e1", text: "second", source: "b", target: "a", sourceHandle: "l", targetHandle: "r", active: true },
  { id: "e2", text: "third", source: "a", target: "b", sourceHandle: "r", targetHandle: "l", dim: true, selected: true },
  { id: "e3", text: "", source: "a", target: "b", sourceHandle: "r", targetHandle: "l" },
];
it("keeps pending captions readable with the theme text token", () => {
  const css = readFileSync(join(process.cwd(), "src/diagram-kit/diagram-kit.css"), "utf8");
  expect(css).toContain(".dk-label--dim { color: var(--text, var(--th-text)); border-style: dashed; }");
});

const mount = (extra = {}) => render(
  <div style={{ width: 800, height: 400 }}>
    <ReactFlow nodes={nodes} edges={[]} fitView><EdgeLabels items={items} pointFor={sidePoint} {...extra} /></ReactFlow>
  </div>,
);
const label = (id) => screen.getByTestId(`dk-label-${id}`);

function Adapter({ fitView }) {
  Object.assign(useReactFlow(), { fitView });
  return null;
}

describe("FitOpen", () => {
  it("fits the expanded actor and the whole route through the supplied adapter", async () => {
    const fitView = vi.fn();
    const { rerender } = render(<ReactFlowProvider><Adapter fitView={fitView} /><FitOpen open={null} fitView={fitView} closePadding={0.17} /></ReactFlowProvider>);
    rerender(<ReactFlowProvider><Adapter fitView={fitView} /><FitOpen open="agent" fitView={fitView} closePadding={0.17} /></ReactFlowProvider>);
    await act(() => new Promise((resolve) => setTimeout(resolve, 140)));
    expect(fitView).toHaveBeenCalledWith({ nodes: [{ id: "agent" }], padding: 0.2, maxZoom: 1, duration: 250 });
    rerender(<ReactFlowProvider><Adapter fitView={fitView} /><FitOpen open={null} fitView={fitView} closePadding={0.17} /></ReactFlowProvider>);
    await act(() => new Promise((resolve) => setTimeout(resolve, 140)));
    expect(fitView).toHaveBeenLastCalledWith({ padding: 0.17, maxZoom: 1, duration: 250 });
    expect(fitView).toHaveBeenCalledTimes(2);
  });
});

describe("EdgeLabels", () => {
  it("draws one label per arrow that has text, in a layer above the boxes", () => {
    mount();
    for (const [id, text] of [["e0", "first"], ["e1", "second"], ["e2", "third"]]) { expect(label(id)).toHaveTextContent(text); expect(document.querySelector(".react-flow__viewport-portal").contains(label(id))).toBe(true); }
    expect(screen.queryByTestId("dk-label-e3")).toBeNull(); // no text, no label
  });
  it("retains measured-at-mount labels when ResizeObserver is unavailable", () => {
    const originalObserver = globalThis.ResizeObserver;
    // Only the kit's label content renders here, without React Flow's DOM panes,
    // which have their own required ResizeObserver on the first mount.
    try {
      delete globalThis.ResizeObserver;
      portal.isolated = true;
      render(<ReactFlowProvider initialNodes={nodes}><EdgeLabels items={items} pointFor={sidePoint} /></ReactFlowProvider>);
      expect(label("e0")).toBeVisible();
      expect(label("e0").style.transform).toContain("translate(");
    } finally {
      globalThis.ResizeObserver = originalObserver;
      portal.isolated = false;
    }
  });
  it("feeds fractional label measurements into Console clearance placement", () => {
    const originalObserver = globalThis.ResizeObserver;
    globalThis.ResizeObserver = class {
      constructor(callback) { this.callback = callback; }
      observe(element) { this.callback([{ target: element }]); }
      unobserve() {}
      disconnect() {}
    };
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ width: 100.375, height: 24.25 });
    try {
      mount({ items: items.slice(0, 1).map((item) => ({ ...item, clearance: 12 })) });
      // With that fractional label, the old rounded-height layout left too little air.
      expect(labelHasBoxClearance(new Map([["e0", { x: 350, y: 30 + 24 / 2 + 12 + 24.25 / 2, w: 100.375, h: 24.25 }]]), [{ x: 0, y: 0, w: 180, h: 60 }], 12)).toBe(true);
      // An 18px actor ends at the caption's rounded top edge. Its actual
      // fractional caption starts 0.1875px inside that actor and must not pass.
      expect(labelHasBoxClearance(new Map([["e0", { x: 0, y: 30, w: 40, h: 24.375 }]]), [{ x: -10, y: 0, w: 20, h: 18 }], 0)).toBe(false);
    } finally { globalThis.ResizeObserver = originalObserver; }
  });
  it("keeps a fractional painted border-box inside its 12px graph-space clearance", async () => {
    const originalObserver = globalThis.ResizeObserver;
    let notify;
    globalThis.ResizeObserver = class {
      constructor(callback) { this.callback = callback; notify = callback; }
      observe(element) { this.callback([{ target: element, contentRect: { width: element.offsetWidth, height: element.offsetHeight } }]); }
      unobserve() {}
      disconnect() {}
    };
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(function () { return this.classList.contains("dk-label") ? 141 : 190; });
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function () { return this.classList.contains("dk-label") ? 26 : 70; });
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function () {
      if (!this.classList.contains("dk-label")) return { width: 190, height: 70 };
      if (this.__unmeasured) return { width: 141, height: 26 };
      this.__unmeasured = true;
      const match = /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(this.style.transform);
      const x = Number(match[1]), y = Number(match[2]);
      return { left: x - 70.6875, top: y - 12.8125, right: x + 70.6875, bottom: y + 12.8125, width: 141.375, height: 25.625 };
    });
    const onMeasure = vi.fn();
    try {
      mount({ items: items.slice(0, 1).map((item) => ({ ...item, clearance: 12 })), onMeasure });
      await waitFor(() => expect(notify).toBeDefined());
      act(() => notify([{ target: label("e0") }]));
      await waitFor(() => expect(onMeasure).toHaveBeenCalled());
      const measured = [...onMeasure.mock.calls.at(-1)[0].values()];
      expect(labelHasBoxClearance(new Map(measured.map((bounds) => ["e0", { x: bounds.x + bounds.w / 2, y: bounds.y + bounds.h / 2, w: 141.375, h: 25.625 }])), [{ x: 0, y: 0, w: 180, h: 60 }], 12)).toBe(true);
    } finally { globalThis.ResizeObserver = originalObserver; }
  });
  it("measures newly revealed caption text before reporting its bounds", async () => {
    const originalObserver = globalThis.ResizeObserver;
    const originalRect = HTMLElement.prototype.getBoundingClientRect;
    globalThis.ResizeObserver = class { constructor(callback) { this.callback = callback; } observe(element) { this.callback([{ target: element, contentRect: { width: element.offsetWidth, height: element.offsetHeight } }]); } unobserve() {} disconnect() {} };
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(function () { return this.classList.contains("dk-label") ? this.textContent.length * 10 : 190; });
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function () { return this.classList.contains("dk-label") ? 26 : 70; });
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function () {
      return this.classList.contains("dk-label") ? { width: this.offsetWidth, height: this.offsetHeight } : originalRect.call(this);
    });
    const onMeasure = vi.fn();
    const drawing = (visible) => <div style={{ width: 800, height: 400 }}><ReactFlow nodes={nodes} edges={[]}><EdgeLabels items={[{ ...items[0], text: visible ? "new caption" : "old", clearance: 12 }]} pointFor={sidePoint} onMeasure={onMeasure} /></ReactFlow></div>;
    try {
      const mounted = render(drawing(false));
      await waitFor(() => expect(onMeasure).toHaveBeenCalledTimes(1));
      expect(onMeasure.mock.calls.at(-1)[0].get("e0").w).toBe(30);
      mounted.rerender(drawing(true));
      await waitFor(() => expect(onMeasure).toHaveBeenCalledTimes(2));
      expect(onMeasure.mock.calls.at(-1)[0].get("e0").w).toBe(110);
    } finally { globalThis.ResizeObserver = originalObserver; portal.isolated = false; }
  });
  it("reports changed graph-space caption bounds without refitting for equivalent renders or zoom", async () => {
    const originalObserver = globalThis.ResizeObserver;
    let notify;
    globalThis.ResizeObserver = class {
      constructor(callback) { this.callback = callback; notify = callback; }
      observe(element) { this.callback([{ target: element, contentRect: { width: element.offsetWidth, height: element.offsetHeight } }]); }
      unobserve() {}
      disconnect() {}
    };
    let width = 80;
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(function () { return this.classList.contains("dk-label") ? width : 200; });
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function () { return this.classList.contains("dk-label") ? 24 : 80; });
    const originalRect = HTMLElement.prototype.getBoundingClientRect;
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function () {
      return this.classList.contains("dk-label") ? { width: width / 2, height: 12 } : originalRect.call(this);
    });
    try {
      function Zoom({ value }) {
        const flow = useReactFlow();
        useEffect(() => { flow.setViewport({ x: 0, y: 0, zoom: value }); }, [flow, value]);
        return null;
      }
      const onMeasure = vi.fn();
      const edge = [{ ...items[0], clearance: 12 }];
      const hidden = { ...items[2], text: "", pendingPlaceholder: true };
      const drawing = (value, visible = true) => <ReactFlowProvider><ReactFlow nodes={nodes} edges={[]} defaultViewport={{ x: 0, y: 0, zoom: value }}><Zoom value={value} /><EdgeLabels items={[...(visible ? edge : []), hidden]} pointFor={sidePoint} onMeasure={onMeasure} /></ReactFlow></ReactFlowProvider>;
      const mounted = render(drawing(1));
      await waitFor(() => expect(notify).toBeDefined());
      act(() => notify([{ target: label("e0") }]));
      await waitFor(() => expect(onMeasure).toHaveBeenCalledTimes(1));
      expect(onMeasure.mock.calls[0][0].get("e0")).toEqual(expect.objectContaining({ w: 80, h: 24 }));
      expect(onMeasure.mock.calls[0][0].has("e2")).toBe(false);
      const initial = label("e0").style.transform;
      mounted.rerender(drawing(0.5));
      await waitFor(() => expect(document.querySelector(".react-flow__viewport").style.transform).toContain("scale(0.5)"));
      act(() => notify([{ target: label("e0") }]));
      await waitFor(() => expect(label("e0").style.transform).toBe(initial));
      expect(onMeasure).toHaveBeenCalledTimes(1);
      width = 110;
      act(() => notify([{ target: label("e0") }]));
      await waitFor(() => expect(onMeasure).toHaveBeenCalledTimes(2));
      expect(onMeasure.mock.calls[1][0].get("e0").w).toBe(110);
      // Removing the sole visible label clears settled actor-only bounds. A later
      // identical caption-set effect must not erase that fresh measurement key.
      mounted.rerender(drawing(0.5, false));
      await waitFor(() => expect(onMeasure).toHaveBeenCalledTimes(3));
      expect(onMeasure.mock.calls[2][0].size).toBe(0);
      const rerenderWithNewCallback = vi.fn();
      mounted.rerender(<ReactFlowProvider><ReactFlow nodes={nodes} edges={[]}><EdgeLabels items={[hidden]} pointFor={sidePoint} onMeasure={rerenderWithNewCallback} /></ReactFlow></ReactFlowProvider>);
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(rerenderWithNewCallback).not.toHaveBeenCalled();
    } finally { globalThis.ResizeObserver = originalObserver; }
  });
  it("measures each caption in its own diagram, including observer and matrix fallbacks", async () => {
    const originalObserver = globalThis.ResizeObserver;
    const originalMatrix = globalThis.DOMMatrixReadOnly;
    globalThis.ResizeObserver = class { constructor(callback) { this.callback = callback; } observe(element) { this.callback([{ target: element }]); } unobserve() {} disconnect() {} };
    try {
      const onMeasure = vi.fn();
      const visible = (id, zoom) => <div className={`test-diagram-${id}`} style={{ width: 800, height: 400 }}><ReactFlow nodes={nodes} edges={[]} defaultViewport={{ x: 0, y: 0, zoom }}><EdgeLabels items={[{ ...items[0], id }]} pointFor={sidePoint} onMeasure={onMeasure} /></ReactFlow></div>;
      // jsdom does not parse React Flow's translate(...) scale(...) CSS. Supply
      // each diagram's actual transform matrix and include that zoom in its rect.
      globalThis.DOMMatrixReadOnly = class { constructor(css) { this.a = Number(/matrix\(([^,]+)/.exec(css)?.[1]) || 1; } };
      const drawing = (id, zoom) => <div className={`test-diagram-${id}`} style={{ width: 800, height: 400 }}><ReactFlow nodes={nodes} edges={[]} defaultViewport={{ x: 0, y: 0, zoom }}><EdgeLabels items={[{ ...items[0], id, pendingPlaceholder: true, text: "" }]} pointFor={sidePoint} onMeasure={onMeasure} /></ReactFlow></div>;
      const mounted = render(<>{drawing("first", 2)}{drawing("second", 0.5)}</>);
      await waitFor(() => expect(label("first").closest(".react-flow__viewport").style.transform).toContain("scale(2)"));
      await waitFor(() => expect(label("second").closest(".react-flow__viewport").style.transform).toContain("scale(0.5)"));
      for (const id of ["first", "second"]) {
        const element = label(id);
        const scale = element.closest(".react-flow__viewport").style.transform.includes("scale(2)") ? 2 : 0.5;
        element.closest(".react-flow__viewport").style.transform = `matrix(${scale},0,0,${scale},0,0)`;
        Object.defineProperties(element, { offsetWidth: { configurable: true, value: 160 }, offsetHeight: { configurable: true, value: 80 } });
        element.getBoundingClientRect = () => ({ width: 160 * scale, height: 80 * scale });
      }
      mounted.rerender(<>{visible("first", 2)}{visible("second", 0.5)}</>);
      const first = await waitFor(() => {
        const entry = onMeasure.mock.calls.map(([bounds]) => bounds.get("first")).filter(Boolean).at(-1);
        expect(entry).toBeDefined(); return entry;
      });
      const second = await waitFor(() => {
        const entry = onMeasure.mock.calls.map(([bounds]) => bounds.get("second")).filter(Boolean).at(-1);
        expect(entry).toBeDefined(); return entry;
      });
      expect(first.w).toBe(160); expect(second.w).toBe(160);
      // The same branch stays readable with both observer APIs absent.
      delete globalThis.ResizeObserver;
      delete globalThis.DOMMatrixReadOnly;
      portal.isolated = true;
      const noMatrix = vi.fn();
      vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(160);
      vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(80);
      vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ width: 160, height: 80 });
      const fallback = render(<ReactFlowProvider initialNodes={nodes}><EdgeLabels items={items.slice(0, 1)} pointFor={sidePoint} onMeasure={noMatrix} /></ReactFlowProvider>);
      const caption = within(fallback.container).getByTestId("dk-label-e0");
      expect(caption).toBeVisible();
      expect(noMatrix.mock.calls.at(-1)[0].get("e0").w).toBe(caption.getBoundingClientRect().width);
    } finally {
      globalThis.ResizeObserver = originalObserver;
      globalThis.DOMMatrixReadOnly = originalMatrix;
      portal.isolated = false;
    }
  });
  it("renders the number in a separate circle and exposes the full caption in the tooltip", () => {
    mount({ items: [{ ...items[0], text: "over $250: needs a person", fullText: "over $250: needs a person, with the full explanation", number: 3 }] });
    expect(label("e0").querySelector(".dk-label__number")).toHaveTextContent("3");
    expect(label("e0").querySelector(".dk-label__caption")).toHaveTextContent("over $250: needs a person");
    expect(label("e0")).toHaveAttribute("title", "over $250: needs a person, with the full explanation");
  });
  it("marks the active arrow's label and raises it; dim and selected are marked too", () => {
    mount();
    expect(label("e1").className).toContain("dk-label--on"); expect(label("e1").style.zIndex).toBe("3");
    expect(label("e0").className).not.toContain("dk-label--on"); expect(label("e0").style.zIndex).toBe("1");
    expect(label("e2").className).toContain("dk-label--dim"); expect(label("e2").className).toContain("dk-label--sel");
  });
  it("uses an item's supplied coordinates and retains automatic placement for the others", () => {
    mount({ items: [{ ...items[0], at: { x: 37, y: -24 } }, items[1]] });
    const supplied = label("e0");
    expect(supplied.style.transform).toContain("translate(37px, -24px)");
    expect(supplied.style.transform).toContain("translate(-50%, -50%)");
    const automatic = label("e1").style.transform;
    expect(automatic).toContain("translate");
    expect(automatic).not.toBe(supplied.style.transform);
  });
  it("uses a colliding supplied phone coordinate only as a preferred candidate, preserving 12px actor clearance", () => {
    mount({ items: [{ ...items[0], at: { x: 30, y: 30 }, clearance: 12 }] });
    const transform = label("e0").style.transform;
    expect(transform).not.toContain("translate(30px, 30px)");
    const match = /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(transform);
    expect(match).not.toBeNull();
    const automatic = placeLabels({ edges: [{ id: "e0", text: "first", from: [180, 30, "right"], to: [400, 30, "left"], prefer: 0 }], boxes: [{ x: 0, y: 0, w: 180, h: 60 }, { x: 400, y: 0, w: 180, h: 60 }], fontPx: 11, clearance: 12 });
    expect(labelHasBoxClearance(new Map([["e0", automatic.get("e0")]]), [{ x: 0, y: 0, w: 180, h: 60 }, { x: 400, y: 0, w: 180, h: 60 }], 12)).toBe(true);
    expect({ x: Number(match[1]), y: Number(match[2]) }).toEqual({ x: automatic.get("e0").x, y: automatic.get("e0").y });
  });
  it("passes an item's style through (the sender's lane colour, kit round 3) and keeps its own placement and stacking", () => {
    cleanup();
    render(
      <div style={{ width: 800, height: 400 }}>
        <ReactFlow nodes={nodes} edges={[]} fitView><EdgeLabels items={[{ ...items[0], style: { "--lane": "var(--lane-agent)" } }, items[1]]} pointFor={sidePoint} /></ReactFlow>
      </div>,
    );
    expect(label("e0").style.getPropertyValue("--lane")).toBe("var(--lane-agent)");
    expect(label("e0").style.transform).toMatch(/translate/);
    expect(label("e0").style.zIndex).toBe("1");
    expect(label("e1").style.getPropertyValue("--lane")).toBe("");
  });
  it("takes no clicks unless asked: labels are clickable only when onSelect is given, and the click names its arrow", () => {
    mount(); expect(label("e0").className).not.toContain("dk-label--click");
    cleanup();
    const onSelect = vi.fn(); mount({ onSelect });
    expect(label("e0").className).toContain("dk-label--click");
    fireEvent.click(label("e1")); expect(onSelect).toHaveBeenCalledTimes(1); expect(onSelect.mock.calls[0][0].id).toBe("e1");
  });
  it("lets keyboard visitors focus a revealed caption and select its arrow with Enter or Space", () => {
    const onSelect = vi.fn();
    mount({ onSelect });
    expect(label("e0")).toHaveAttribute("role", "button");
    expect(label("e0")).toHaveAttribute("tabindex", "0");
    expect(label("e0")).toHaveAccessibleName("Select diagram connection: first");
    expect(screen.getByRole("button", { name: "Select diagram connection: first" })).toBe(label("e0"));
    cleanup();
    mount({ onSelect, items: [{ ...items[0], text: "Sign-in", number: undefined }] });
    expect(label("e0")).toHaveAccessibleName("Select diagram connection: Sign-in");
    cleanup();
    mount({ onSelect, items: [{ ...items[0], text: "Request · step 7" }] });
    expect(label("e0")).toHaveAccessibleName("Select step 7: Request · step 7");
    cleanup();
    mount({ onSelect, items: [{ ...items[0], text: "3 requests · steps 4, 5" }] });
    expect(label("e0")).toHaveAccessibleName("Select steps 4, 5: 3 requests · steps 4, 5");
    cleanup();
    mount({ onSelect });
    label("e0").focus();
    expect(label("e0")).toHaveFocus();
    fireEvent.keyDown(label("e0"), { key: "Enter" });
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenLastCalledWith(items[0]);
    fireEvent.keyDown(label("e0"), { key: " " });
    expect(onSelect).toHaveBeenCalledTimes(2);
    expect(onSelect).toHaveBeenLastCalledWith(items[0]);
    fireEvent.keyDown(label("e0"), { key: "Tab" });
    fireEvent.keyUp(label("e0"), { key: "Enter" });
    expect(onSelect).toHaveBeenCalledTimes(2);
  });
  it("keeps a pending route's placement without revealing its future caption or selecting it", () => {
    const onSelect = vi.fn();
    const future = { ...items[2], text: "Future operation" };
    const pending = { ...future, text: "", pendingPlaceholder: true };
    const mounted = mount({ items: [items[0], pending], onSelect, clearance: 12 });
    expect(label("e2")).toHaveTextContent("");
    expect(label("e2")).not.toBeVisible();
    expect(label("e2").className).not.toContain("dk-label--click");
    expect(label("e2").style.transform).toContain("translate");
    fireEvent.click(label("e2"));
    expect(onSelect).not.toHaveBeenCalled();
    mounted.rerender(<div style={{ width: 800, height: 400 }}><ReactFlow nodes={nodes} edges={[]} fitView><EdgeLabels items={[items[0], future]} pointFor={sidePoint} onSelect={onSelect} clearance={12} /></ReactFlow></div>);
    expect(label("e2")).toHaveTextContent("Future operation");
    expect(label("e2")).toBeVisible();
    fireEvent.click(label("e2"));
    expect(onSelect).toHaveBeenCalledWith(future);
    expect(placeLabels({ edges: [], boxes: [] }).size).toBe(0);
  });
  it("places the labels clear of each other", () => {
    mount();
    const spots = ["e0", "e1", "e2"].map((id) => label(id).style.transform);
    expect(new Set(spots).size).toBe(3); // three arrows between the same two boxes do not share one spot
  });
});

describe("Passport", () => {
  const graph = { repo: { url: "https://github.com/o/r.git", rev: "e".repeat(40) }, groups: { g: { label: "Group G", color: "dark" } },
    nodes: [{ id: "a", label: "Alpha", group: "g", sources: [{ path: "server/src/jobs.js", line: 88, end_line: 97, label: "apply gate" }] }, { id: "b", label: "Beta" }, { id: "c", label: "Gamma" }],
    edges: [{ source: "a", target: "b", label: "a to b" }, { source: "b", target: "c" }, { source: "b", target: "a", label: "b back" }] };
  const mountPassport = (id = "a", actions = {}) => {
    const acts = { open: vi.fn(), close: vi.fn(), link: (x) => `http://lab.example/?box=${x}`, ...actions }; const outer = vi.fn();
    render(<div onClick={outer}><PassportActions.Provider value={acts}><Passport p={boxPassport(graph, id)} /></PassportActions.Provider></div>);
    return { acts, outer };
  };
  it("shows the group, the source as a link to the pinned commit, the reach and both lists", () => {
    mountPassport();
    expect(screen.getByText("Group G")).toBeInTheDocument();
    const src = screen.getByTestId("dk-passport-sources");
    expect(src).toHaveTextContent("o/r @ eeeeeee"); expect(src).toHaveTextContent("apply gate: server/src/jobs.js:88-97");
    const a = src.querySelector("a"); expect(a.getAttribute("href")).toBe(`https://github.com/o/r/blob/${"e".repeat(40)}/server/src/jobs.js#L88-L97`); expect(a.getAttribute("rel")).toBe("noopener noreferrer");
    expect(screen.getByTestId("dk-passport-reach")).toHaveTextContent("Upstream 1 · Downstream 2");
    expect(screen.getByTestId("dk-passport-outgoing")).toHaveTextContent("Outgoing · 1"); expect(screen.getByTestId("dk-passport-incoming")).toHaveTextContent("Incoming · 1");
    expect(screen.getByTestId("dk-passport-outgoing").querySelector(".dk-passport-arrow").getAttribute("title")).toBe("a to b");
  });
  it("marks each section for its colour: Source, Reach, Outgoing and Incoming, with upstream and downstream counts of their own", () => {
    mountPassport();
    expect(screen.getByTestId("dk-passport-sources").className).toContain("dk-sec--source");
    expect(screen.getByTestId("dk-passport-reach").className).toContain("dk-sec--reach");
    expect(screen.getByTestId("dk-passport-outgoing").className).toContain("dk-sec--out");
    expect(screen.getByTestId("dk-passport-incoming").className).toContain("dk-sec--in");
    expect(screen.getByTestId("dk-passport-reach").querySelector(".dk-up")).toHaveTextContent("Upstream 1");
    expect(screen.getByTestId("dk-passport-reach").querySelector(".dk-down")).toHaveTextContent("Downstream 2");
  });
  it("leaves out what the box does not have: no chip without a group, no Source without pointers", () => {
    mountPassport("b");
    expect(screen.queryByText("Group G")).toBeNull(); expect(screen.queryByTestId("dk-passport-sources")).toBeNull(); expect(document.querySelector(".dk-passport-chip")).toBeNull();
  });
  it("an item opens the box at the other end, Close closes, and clicks inside never reach the box", () => {
    const { acts, outer } = mountPassport();
    fireEvent.click(within(screen.getByTestId("dk-passport-outgoing")).getByRole("button", { name: "Beta" })); expect(acts.open).toHaveBeenCalledWith("b"); // Beta is also in Incoming, so look in Outgoing
    fireEvent.click(screen.getByTestId("dk-passport-close")); expect(acts.close).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByTestId("dk-passport-reach")); fireEvent.click(screen.getByTestId("dk-passport-sources").querySelector("a"));
    expect(outer).not.toHaveBeenCalled(); // the surrounding box's click handler never ran
  });
  it("is marked nodrag nopan nowheel, so using it never moves the box or pans the canvas", () => {
    mountPassport(); const el = screen.getByTestId("dk-passport-a"); for (const c of ["nodrag", "nopan", "nowheel"]) expect(el.classList.contains(c)).toBe(true);
  });
  it("Copy link puts the box's link on the clipboard; when nothing can write there, the link is shown to copy by hand", async () => {
    const writeText = vi.fn(async () => {});
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    mountPassport();
    await act(async () => { fireEvent.click(screen.getByTestId("dk-passport-copy")); });
    expect(writeText).toHaveBeenCalledWith("http://lab.example/?box=a"); expect(screen.getByTestId("dk-passport-copy")).toHaveTextContent("Copied");
    cleanup();
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async () => { throw new Error("denied"); } } });
    document.execCommand = vi.fn(() => false);
    mountPassport("b");
    await act(async () => { fireEvent.click(screen.getByTestId("dk-passport-copy")); });
    expect(screen.getByTestId("dk-passport-url").value).toBe("http://lab.example/?box=b");
  });
});

describe("Passport calls (rule 24/24b: API calls and responses in the pop-up)", () => {
  const sampleJwt = (payload) => `eyJhbGciOiJIUzUxMiJ9.${btoa(JSON.stringify(payload)).replace(/=+$/, "")}.s${"i".repeat(10)}g`;
  const hop = (n, verdict = "ok") => ({ n, kind: "token-exchange", from: "a", to: "b", title: `Exchange ${n}`, narrative: "", fact: "tokens issued", verdict, spec: { refs: [{ label: "RFC 8693", title: "Token Exchange", url: "https://www.rfc-editor.org/rfc/rfc8693" }], mandate: "m", why: "w", failure: "f" }, request: { method: "POST", body: { grant_type: "urn:ietf:params:oauth:grant-type:token-exchange", access_token: sampleJwt({ sub: "user" }) } }, response: { status: 200, body: { access_token: sampleJwt({ sub: "agent" }) } } });
  const graph = {
    nodes: [{ id: "a", label: "Alpha" }, { id: "b", label: "Beta" }],
    edges: [{ id: "e0", source: "a", target: "b", label: "exchange", hop: hop(1) }, { id: "e1", source: "b", target: "a", hop: hop(2, "deny") }],
  };
  const JsonView = ({ value, label }) => <div data-testid={`jsonview-${label}`}>{JSON.stringify(value)}</div>;
  const mountCalls = (id = "a", extra = {}) => render(
    <PassportActions.Provider value={{ open: vi.fn(), close: vi.fn(), link: () => "" }}><Passport p={boxPassport(graph, id)} JsonView={JsonView} {...extra} /></PassportActions.Provider>,
  );
  it("groups the calls Sent (outgoing) and Received (incoming), each with its verdict and fact", () => {
    mountCalls();
    expect(screen.getByTestId("dk-passport-sent")).toHaveTextContent("Sent · 1");
    expect(screen.getByTestId("dk-passport-sent")).toHaveTextContent("Exchange 1");
    expect(screen.getByTestId("dk-passport-sent")).toHaveTextContent("tokens issued");
    expect(screen.getByTestId("dk-passport-received")).toHaveTextContent("Received · 1");
    expect(screen.getByTestId("dk-passport-sent")).toHaveClass("dk-sec--out", "dk-sec--sent");
    expect(screen.getByTestId("dk-passport-received")).toHaveClass("dk-sec--in", "dk-sec--received");
    expect(screen.getByTestId("dk-passport-received").querySelector(".dk-call")).toHaveClass("dk-call--deny");
    expect(screen.getByText("deny")).toBeInTheDocument();
  });
  it("a box with no hops shows none and no sections crash", () => {
    mountCalls("b");
    // b has one of each direction (both edges touch b)
    expect(screen.getByTestId("dk-passport-sent")).toHaveTextContent("Sent · 1");
  });
  it("expanding a call shows request and response through the lab's JsonView, head as text for a wire transcript, and the spec refs", () => {
    mountCalls();
    expect(screen.queryByTestId("dk-call-request")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Exchange 1" }));
    const req = screen.getByTestId("dk-call-request");
    expect(req).toHaveTextContent("grant_type");
    expect(screen.getByTestId("jsonview-Request")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Exchange 1" })); // collapse again
    expect(screen.queryByTestId("jsonview-Request")).toBeNull();
    // a wire-transcript response: head stays text, body parsed into the pane
    const wt = { ...hop(3), request: "POST /token HTTP/1.1\nContent-Type: application/json\n\n{\"grant_type\":\"x\"}", response: "HTTP/1.1 200 OK\n\n{\"token_type\":\"Bearer\"}" };
    const g2 = { nodes: graph.nodes, edges: [{ id: "e0", source: "a", target: "b", hop: wt }] };
    cleanup();
    render(<PassportActions.Provider value={{ open: vi.fn(), close: vi.fn(), link: () => "" }}><Passport p={boxPassport(g2, "a")} JsonView={JsonView} /></PassportActions.Provider>);
    fireEvent.click(screen.getByRole("button", { name: /Exchange 3|token-exchange/ }));
    expect(screen.getByTestId("dk-call-request")).toHaveTextContent("POST /token HTTP/1.1");
    expect(screen.getByTestId("jsonview-Request")).toHaveTextContent("x");
  });
  it("without a JsonView the parts fall back to plain text (and the README says that is not the standard)", () => {
    render(<PassportActions.Provider value={{ open: vi.fn(), close: vi.fn(), link: () => "" }}><Passport p={boxPassport(graph, "a")} /></PassportActions.Provider>);
    fireEvent.click(screen.getByRole("button", { name: "Exchange 1" }));
    expect(screen.getByTestId("dk-call-request").querySelector(".dk-call-plain")).toBeInTheDocument();
  });
  it("calls stay inert: clicking inside never collapses the box", () => {
    const outer = vi.fn();
    render(<div onClick={outer}><PassportActions.Provider value={{ open: vi.fn(), close: vi.fn(), link: () => "" }}><Passport p={boxPassport(graph, "a")} /></PassportActions.Provider></div>);
    fireEvent.click(screen.getByRole("button", { name: "Exchange 1" }));
    expect(outer).not.toHaveBeenCalled();
  });
});

// Mock v2 acceptance (2026-12-06, finding 9): React Flow hands an edge component its own props (animated, the handle ids, pathOptions...);
// spread onto the SVG <path> they made React print an unknown-prop error on every Topology render.
describe("ArrowNoLabel", () => {
  it("passes only SVG-safe props to its path: no React warnings, no React Flow props on the element", () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const { container } = render(
      <svg><ArrowNoLabel id="h1" source="a" target="b" sourceX={0} sourceY={0} targetX={100} targetY={0} sourcePosition="right" targetPosition="left"
        animated selected={false} selectable deletable={false} sourceHandleId="s-r" targetHandleId="t-l" pathOptions={{ curvature: 0.3 }} interactionWidth={12}
        markerEnd="url(#m)" style={{ stroke: "red" }} data={{ sag: 60 }} label="x" labelX={1} labelY={2} /></svg>,
    );
    expect(err).not.toHaveBeenCalled();
    const path = container.querySelector("path.react-flow__edge-path");
    expect(path).not.toBeNull();
    for (const a of ["animated", "sourcehandleid", "targethandleid", "pathoptions", "source", "target"]) expect(path.hasAttribute(a)).toBe(false);
    expect(path.getAttribute("marker-end")).toBe("url(#m)");
    expect(path.style.stroke).toBe("red");
  });
  it("draws a same-side detour with the edge's own sag (data.sag)", () => {
    const { container } = render(<svg><ArrowNoLabel id="h2" sourceX={0} sourceY={100} targetX={600} targetY={100} sourcePosition="top" targetPosition="top" data={{ sag: 90 }} /></svg>);
    const d = container.querySelector("path.react-flow__edge-path").getAttribute("d");
    expect(d).toBe("M0,100 C0,-20 600,-20 600,100");
  });
});
