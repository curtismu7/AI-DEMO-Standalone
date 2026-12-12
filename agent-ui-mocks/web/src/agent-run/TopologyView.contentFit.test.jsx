// The opt-in renderer measures wrapped/displaced captions through the real EdgeLabels component.
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import TopologyView from "./TopologyView.jsx";

const graph = {
  nodes: [{ id: "a", label: "Actor A", x: 0, y: 0 }, { id: "b", label: "Actor B", x: 240, y: 0 }, { id: "c", label: "Lower actor", x: 120, y: 260 }],
  edges: [
    { id: "h1", source: "a", target: "b" },
    { id: "h2", source: "b", target: "c" },
    { id: "h3", source: "c", target: "a" },
    { id: "h4", source: "a", target: "b" },
    { id: "h5", source: "b", target: "c" },
  ],
  displayNodes: [{ id: "a", width: 150, height: 54 }, { id: "b", width: 150, height: 54 }, { id: "c", width: 150, height: 54 }],
};
const runs = [
  { n: 1, kind: "api-call", from: "a", to: "b", verdict: "ok", title: "Short first call" },
  { n: 2, kind: "api-response", from: "b", to: "c", verdict: "ok", title: "Short return" },
  { n: 3, kind: "api-call", from: "c", to: "a", verdict: "ok", title: "A wrapped displaced returned caption that must be included in the full diagram measurement" },
  { n: 4, kind: "api-response", from: "a", to: "b", verdict: "ok", title: "A second response caption pushes the real labelled request lower than every actor" },
  { n: 5, kind: "api-response", from: "b", to: "c", verdict: "ok", title: "Another painted response takes a separate measured space beneath the diagram's lower actor" },
];

describe("actual content-fit caption publication", () => {
  beforeEach(() => window.history.replaceState(null, "", "/caption-fit/"));
  afterEach(() => localStorage.clear());
  test("a later real EdgeLabels Map combines painted captions with actor bounds", async () => {
    const heights = [];
    const { rerender } = render(<TopologyView graph={graph} hops={runs.slice(0, 2)} shown={runs.slice(0, 2)} runKey="captions" fitRoutes contentFit onGeometryChange={(height) => heights.push(height)} />);
    await waitFor(() => expect(screen.getByTestId("dk-label-h2")).toBeInTheDocument());
    await waitFor(() => expect(heights.length).toBeGreaterThan(0));
    const initial = heights.at(-1);
    expect(initial).toBe(350);
    rerender(<TopologyView graph={graph} hops={runs} shown={runs} runKey="captions" fitRoutes contentFit onGeometryChange={(height) => heights.push(height)} />);
    await waitFor(() => expect(screen.getByTestId("dk-label-h3")).toBeInTheDocument());
    await waitFor(() => expect(screen.getByTestId("dk-label-h5")).toBeInTheDocument());
    await waitFor(() => expect(heights.at(-1)).toBeGreaterThanOrEqual(350));
    const realLabel = screen.getByTestId("dk-label-h3");
    // The lower actor already establishes most of the extent. Caption-only
    // shrinkage must never discard it when a later placement Map is published.
    const { diagramContentHeight } = await import("./TopologyView.jsx");
    expect(diagramContentHeight({ a: { x: 0, y: 0 } }, [], [], false, false, false, [{ id: "a", width: 150, height: 54 }], true)).toBeLessThan(200);
    expect(diagramContentHeight({ a: { x: 0, y: 0 } }, [], [], false, false, false, [{ id: "a", width: 150, height: 54 }], true, new Map([["a", { x: 0, y: 200, w: 150, h: 30 }]]))).toBeGreaterThanOrEqual(251);
    expect(diagramContentHeight({ a: { x: 0, y: 0 } }, [], [], false, false, false, [{ id: "a", width: 150, height: 1200 }], true, new Map())).toBe(720);
    const withoutLabels = diagramContentHeight(Object.fromEntries(graph.nodes.map(({ id, x, y }) => [id, { x, y }])), [], [], false, false, false, graph.displayNodes, true);
    expect(withoutLabels).toBeGreaterThanOrEqual(291);
    expect(heights.at(-1)).toBeGreaterThanOrEqual(withoutLabels);
    expect(Number(realLabel.dataset.graphY)).toBeGreaterThanOrEqual(120);
    expect(realLabel.style.width).not.toBe("0px");
  });
});
