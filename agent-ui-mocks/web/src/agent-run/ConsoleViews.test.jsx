// Console first, then Show details opens the unchanged Agent + Evidence UI
// (docs/specs/2026-12-08-console-then-details.md).
import { StrictMode, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import ConsoleViews, { nextConsoleStep, refusalActorOf, startConsoleViewOf } from "./ConsoleViews";
import { runProgress } from "./ConsoleFlow";
import { AgentSlot } from "./AgentSlot";
import AgentColumn from "./AgentColumn";
import AgentRunLayout from "./AgentRunLayout";
import ShellBar from "../top-menu/ShellBar";
import TopologyView, { compactConsoleLayout, compactRouteClear, compactSuppliedGraph, consoleLegend, consoleRoute, diagramCaption, fitConsoleRoutes, graphWithRunHops, phoneLabelAt, routeViewport, topologyForConsole, ConsoleRouteFit } from "./TopologyView";
import { tokensOf } from "./tokenChain";
import { labelHasBoxClearance, placeLabels } from "../diagram-kit/diagramKit.js";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const rf = vi.hoisted(() => ({ fitView: vi.fn(() => Promise.resolve(true)), setViewport: vi.fn(() => Promise.resolve(true)), getViewport: () => ({ x: 0, y: 0, zoom: 1 }), getNodes: () => [], remeasure: vi.fn() }));
const media = vi.hoisted(() => ({ compact: false, reduced: true, short: false }));

vi.mock("@xyflow/react", async (importOriginal) => {
  const actual = await importOriginal();
  const React = await import("react");
  const provider = ({ children }) => <div>{children}</div>;
  return {
    Background: () => null, BackgroundVariant: { Dots: "dots" }, Controls: () => <span data-testid="inherited-zoom-controls" />, getBezierPath: actual.getBezierPath, getViewportForBounds: actual.getViewportForBounds,
    Handle: () => null, MarkerType: { ArrowClosed: "arrow" }, Panel: ({ children }) => <div>{children}</div>, Position: { Top: "top", Bottom: "bottom", Left: "left", Right: "right" },
    ReactFlow: ({ nodes = [], edges = [], nodeTypes, children }) => <div data-testid="console-topology-mock"><div><svg>{children}</svg></div><span data-testid="console-edge-classes">{edges.map((e) => `${e.id}:${e.className}`).join(",")}</span><span data-testid="console-nodes">{nodes.map((n) => `${n.id}:${n.position.x},${n.position.y}:${n.data?.state || "seen"}:${n.data?.sub || ""}:${n.data?.refused ? "refused" : ""}`).join(",")}</span><span data-testid="console-edges">{edges.map((e) => `${e.id}:${e.sourceHandle}>${e.targetHandle}:${e.data?.sag || 0}:${e.className || ""}`).join(",")}</span><span data-testid="console-edge-styles">{edges.map((e) => `${e.id}:${e.style["--lane"]}:${e.markerEnd?.color || ""}`).join(",")}</span>{nodes.map((n) => { const Node = nodeTypes[n.type]; return <div key={n.id}><Node data={n.data} /></div>; })}</div>,
    ReactFlowProvider: provider, useNodesInitialized: () => true, useNodesState: (initial) => [initial, vi.fn(), vi.fn()], useReactFlow: () => rf, useUpdateNodeInternals: () => rf.remeasure,
  };
});
vi.mock("../diagram-kit/DiagramKit.jsx", () => ({
  ArrowNoLabel: () => null, EdgeLabels: ({ items, onSelect }) => <>{items.map((item) => <div key={item.id} data-testid={`dk-label-${item.id}`} data-label-number={item.number || undefined} data-lane={item.style?.["--lane"]} data-state={item.pendingPlaceholder ? "pending" : item.dim ? "pending" : "complete"} title={item.fullText || undefined} hidden={item.pendingPlaceholder || undefined} onClick={item.pendingPlaceholder ? undefined : () => onSelect(item)}>{item.text}</div>)}</>, FitOpen: ({ fitView }) => <button type="button" data-testid="passport-close-fit" onClick={() => fitView({ padding: 0.12, maxZoom: 1 })}>Close passport fit</button>,
  Passport: ({ p }) => <pre data-testid="node-passport">{JSON.stringify(p)}</pre>, PassportActions: { Provider: ({ children }) => children },
}));
vi.mock("../diagram-kit/diagramKit.js", async (importOriginal) => ({ ...await importOriginal(), DETOUR_SAG: 44, sidePoint: () => ({ x: 0, y: 0 }) }));
vi.mock("./FlowView", () => ({ useContainerFit: () => ({ current: null }) }));
vi.mock("./FlowControls", () => ({ useMediaQuery: (query) => query.includes("max-height") ? media.short : query.includes("600px") ? media.phone : query.includes("max-width") ? media.compact : media.reduced }));

const b64 = (value) => btoa(JSON.stringify(value)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const TOKEN = [b64({ alg: "HS256", typ: "JWT" }), b64({ iss: "https://mock.example", aud: "orders", sub: "casey" }), "made-up-signature"].join(".");
const hops = [
  { n: 1, kind: "prompt", from: "browser", to: "agent", verdict: "ok", title: "Ask the agent", mock: true, request: { body: { text: "Where is my order?" } }, response: { body: { text: "Read the Company." } } },
  { n: 2, kind: "sign-in", from: "agent", to: "idp", verdict: "deny", title: "Sign-in refused", mock: true, label: "The test policy requires a different identity.", decision: { by: "Order access policy", reasons: ["The supplied sign-in request is outside the allowed audience."] }, request: { body: { access_token: TOKEN } }, response: { status: 403, body: { error: "access_denied", reason: "Order access policy: audience not allowed" } } },
];
const prompts = [
  { id: "order", text: "Where is my order?", category: "Your order" },
  { id: "unknown", text: "A very unusual request with enough words to wrap on a small screen without leaving the panel", category: "Your order" },
  { id: "refused", text: "Try the refusal", category: "Stopping cases", outcome: "DENY" },
];
const Json = ({ value, label }) => <pre aria-label={label}>{JSON.stringify(value)}</pre>;
function MountedComposer({ onAsk, running = false }) {
  const [draft, setDraft] = useState("");
  return <AgentColumn agent={{ name: "Preset agent" }} composer={{ kind: "chat", running, value: draft, onChange: setDraft, onSubmit: () => { onAsk(draft); setDraft(""); } }} />;
}
function Agent({ turns, surface = "" }) {
  // The real AgentColumn is tested elsewhere. This stable sentinel proves ConsoleViews never moves it between React trees.
  return <section className={surface} data-testid="one-agent"><input aria-label="Persistent draft" defaultValue="" /><ol>{turns.map((t) => <li key={t.id}>{t.you}: {t.text}</li>)}</ol></section>;
}
const turns = [{ id: "one", you: "Where is my order?", text: "A long answer. ".repeat(30) }];
function fixture(overrides = {}) {
  const onAsk = vi.fn();
  const stepForward = vi.fn();
  const onSelect = vi.fn();
  const onFill = vi.fn();
  const props = {
    labId: "/console-test/", prompts, busy: false, onAsk, onFill,
    agent: <Agent turns={turns} />, shellBar: { brand: { mark: "CT", name: "Console test" } },
    layoutProps: { onStartOver: vi.fn(), evidence: <aside data-testid="details-evidence">Evidence</aside> }, details: (slot) => <main data-testid="unchanged-details">Unchanged details{slot}</main>,
    run: { hops, shown: hops, live: { shown: hops, done: true, playing: false, stepForward }, selected: null, onSelect, onClose: vi.fn(), JsonView: Json, mode: "mock", runKey: "run-one" },
    ...overrides,
  };
  const viewRun = props.run;
  const stepEnabled = nextConsoleStep({ hops: viewRun.hops, live: viewRun.live });
  const steppedAgent = props.composerStep ? <AgentColumn agent={{ name: "Step agent" }} composer={{ kind: "chat", value: "draft", onChange: vi.fn(), onSubmit: onAsk, step: { disabled: !stepEnabled, onStep: () => { if (stepEnabled) viewRun.live.stepForward(); }, title: stepEnabled ? "Reveal one entry from the current run; sends nothing" : viewRun.live?.held ? "The current step is held; answer its approval before revealing another entry" : "Available while an existing run is paused with another entry to reveal" } }} /> : props.agent;
  delete props.composerStep;
  return { ...props, onAsk, onFill, stepForward, onSelect, result: render(<ConsoleViews {...props} agent={steppedAgent} />) };
}
beforeEach(() => {
  // A picked prompt types itself unless reduced motion is asked for; these tests read an instant fill (chatControls tests the typing).
  vi.stubGlobal("matchMedia", (query) => ({ matches: /reduced-motion/.test(query), media: query, addEventListener() {}, removeEventListener() {} }));
  localStorage.clear(); sessionStorage.clear(); media.compact = false; media.phone = false; media.reduced = true;
  rf.fitView.mockClear(); rf.setViewport.mockReset(); rf.setViewport.mockImplementation(() => Promise.resolve(true)); rf.remeasure.mockClear(); rf.getNodes = () => [];
  window.history.replaceState(null, "", "/console-test/");
  vi.stubGlobal("fetch", vi.fn());
});
afterEach(() => { cleanup(); document.querySelectorAll("[data-fit-fixture]").forEach((node) => node.remove()); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("29.1-29.3: one persistent agent, Console default, one shell", () => {
  test("Console uses A2A's light Ping Identity shell; Details keeps the standard brand", () => {
    fixture();
    expect(screen.getByTestId("shell-bar")).toHaveClass("shell-bar--console");
    expect(screen.getByRole("img", { name: "Ping Identity" })).toBeInTheDocument();
    const shellCss = readFileSync(join(process.cwd(), "src/top-menu/top-menu.css"), "utf8");
    // This stays light under dark themes and fixes --on-box locally: the shared dark header cannot leak through.
    expect(shellCss).toMatch(/--on-box: var\(--console-shell-text\);/);
    expect(shellCss).toMatch(/\.shell-bar--console \.top-menu__row \.seg button\[aria-disabled\]:not\(\[aria-disabled="false"\]\) \{ opacity: 1; background: var\(--on-accent\); color: var\(--on-box\); \}/);
    expect(shellCss).toMatch(/\.shell-bar--console \.top-menu__row \.tbtn\s*\{\s*color: var\(--on-box\);/);
    expect(shellCss).not.toMatch(/\.shell-bar--console \.top-menu__row \.seg button\[aria-pressed="true"\] \{ color: var\(--text\);/);
    expect(shellCss).toMatch(/\.shell-bar--console \.top-menu__row \.tbtn \.ic\s*\{\s*color: var\(--on-box\);/);
    expect(readFileSync(join(process.cwd(), "src/top-menu/top-menu.css"), "utf8")).toContain(".shell-bar.shell-bar--std.shell-bar--console");
    fireEvent.click(screen.getByRole("button", { name: "Show details" }));
    expect(screen.getByTestId("shell-bar")).not.toHaveClass("shell-bar--console");
    expect(screen.queryByRole("img", { name: "Ping Identity" })).toBeNull();
    expect(screen.getByTestId("shell-brand")).toHaveTextContent("Console test");
    fireEvent.click(screen.getByRole("button", { name: "Console view" }));
    expect(screen.queryByText("Console test")).toBeNull();
    expect(screen.getAllByTestId("shell-bar")).toHaveLength(1);
  });

  test("Console opens first, query overrides it, and the last view is remembered per lab", () => {
    expect(startConsoleViewOf("/console-test/", undefined, "")).toBe("console");
    expect(startConsoleViewOf("/console-test/", undefined, "?details=1")).toBe("details");
    expect(startConsoleViewOf("/console-test/", undefined, "?story=1")).toBe("details");
    expect(startConsoleViewOf("/console-test/", undefined, "?story=0")).toBe("console");
    for (const search of ["?classic=1", "?full=1", "?consumer=1", "?site=1"]) expect(startConsoleViewOf("/console-test/", undefined, search)).toBe("console");
    sessionStorage.setItem("agentRun.console:/console-test/", "details");
    expect(startConsoleViewOf("/other-lab/", undefined, "")).toBe("console");
    expect(startConsoleViewOf("/console-test/", undefined, "")).toBe("details");
    for (const env of ["classic", "full", "consumer", "site"]) {
      expect(startConsoleViewOf(`/query-${env}/`, env, "?details")).toBe("details");
      expect(startConsoleViewOf(`/story-${env}/`, env, "?story=1")).toBe("details");
      expect(startConsoleViewOf(`/console-${env}/`, "details", `?${env}`)).toBe("console");
      sessionStorage.setItem(`agentRun.console:/saved-${env}/`, "details");
      expect(startConsoleViewOf(`/saved-${env}/`, env, "")).toBe("details");
    }
    sessionStorage.clear();
    expect(startConsoleViewOf("/console-test/", "classic", "")).toBe("console");
    sessionStorage.setItem("agentRun.console:/console-test/", "classic");
    expect(startConsoleViewOf("/console-test/", undefined, "")).toBe("console");
  });

  test("development StrictMode keeps the one portal host attached and removes it on real unmount", () => {
    const { result, ...props } = fixture();
    result.unmount();
    const view = render(<StrictMode><ConsoleViews {...props} /></StrictMode>);
    const host = document.querySelector(".ca-agent-host");
    expect(host?.parentNode).toBe(screen.getByTestId("ca-agent-slot"));
    expect(screen.getByTestId("one-agent")).toBeVisible();
    fireEvent.change(screen.getByLabelText("Persistent draft"), { target: { value: "survives Strict Effects" } });
    fireEvent.click(screen.getByRole("button", { name: "Show details" }));
    expect(host?.parentNode).toBe(screen.getByTestId("ca-agent-slot"));
    expect(screen.getByTestId("unchanged-details")).toContainElement(host);
    expect(screen.getByLabelText("Persistent draft")).toHaveValue("survives Strict Effects");
    expect(document.querySelectorAll(".ca-agent-host")).toHaveLength(1);
    view.unmount();
    expect(document.querySelector(".ca-agent-host")).toBeNull();
  });

  test("Show details and back preserve the agent and draft; only Details offers the outer Story control", () => {
    const f = fixture({ shellBar: {
      brand: { mark: "CT", name: "Console test" },
      demoStory: { value: "demo", onChange: vi.fn() },
    } });
    const draft = screen.getByLabelText("Persistent draft");
    fireEvent.change(draft, { target: { value: "keep this unfinished draft" } });
    expect(document.querySelector('[data-testid="shell-bar"')).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Classic view" })).toBeNull();
    expect(screen.queryByTestId("story-toggle-demo")).toBeNull();
    expect(screen.queryByText("Not rendered by ConsoleViews.")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Show details" }));
    expect(screen.getByTestId("unchanged-details")).toBeTruthy();
    expect(screen.getByTestId("story-toggle-demo")).toBeInTheDocument();
    expect(screen.getByLabelText("Persistent draft")).toBe(draft);
    expect(draft.value).toBe("keep this unfinished draft");
    fireEvent.click(screen.getByRole("button", { name: "Console view" }));
    expect(draft.value).toBe("keep this unfinished draft");
    expect(f.onAsk).not.toHaveBeenCalled();
    expect(JSON.parse(sessionStorage.getItem("agentRun.console:/console-test/"))).toBe("console");
  });

  test("the shared external Console host compacts its phone header without lab ShellBar CSS", () => {
    const css = readFileSync(join(process.cwd(), "src/agent-run/console.css"), "utf8");
    expect(css).toMatch(/@media \(max-width: 600px\)[\s\S]*\.console-host--console > \.shell-bar\s*\{[^}]*min-height:\s*36px;/);
    expect(css).toMatch(/\.console-host--console > \.shell-bar \.shell-brand,\s*\.console-host--console > \.shell-bar \.shell-bar__nav\s*\{\s*display:\s*none;\s*\}/);
    expect(css).toMatch(/\.console-host--console > \.shell-bar \.top-menu\s*\{[^}]*margin-left:\s*auto;/);
    expect(css).toMatch(/\.console-host--console > \.shell-bar \.top-menu__row\s*\{\s*justify-content:\s*flex-end;\s*\}/);
  });

  test("an external shell preserves its own controls and never nests its emitted destination switches", async () => {
    function ExternalShell() {
      const [current, setCurrent] = useState({ view: "console", extra: null });
      const [story, setStory] = useState("demo");
      const [locked, setLocked] = useState(false);
      const onViewChange = useCallback((view, extra) => setCurrent({ view, extra }), []);
      const labExtra = useMemo(() => ({ node: <button onClick={() => setLocked((v) => !v)}>Lab control {locked ? "locked" : "open"}</button>, sheet: <span>Phone lab control {locked ? "locked" : "open"}</span> }), [locked]);
      const demoStory = { value: story, onChange: setStory, disabledReason: locked ? "Lab workflow locked Story" : undefined };
      return <><ShellBar extra={{ node: <>{labExtra.node}{current.extra?.node}</>, sheet: <>{labExtra.sheet}{current.extra?.sheet}</> }} brand={{ mark: "CT", name: "External Console test" }} demoStory={current.view === "details" ? demoStory : undefined} />
        <ConsoleViews externalHeader onViewChange={onViewChange} labId="/external-console/" prompts={[]} agent={<Agent turns={[]} />}
          shellBar={{ brand: { mark: "CT", name: "External Console test" } }} layoutProps={{ onStartOver: vi.fn(), evidence: <aside>Evidence</aside> }}
          details={(slot) => <main data-testid="unchanged-details">Unchanged details{slot}</main>} run={{ hops: [], shown: [], mode: "mock", JsonView: Json }} /> </>;
    }
    render(<ExternalShell />);
    expect(document.querySelectorAll('[data-testid="shell-bar"]').length).toBe(1);
    expect(await screen.findByRole("button", { name: "Lab control open" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Menu" }));
    expect(screen.getByText("Phone lab control open")).toBeTruthy();
    expect(screen.queryByTestId("story-toggle-demo")).toBeNull();
    screen.getByTestId("extra-view-switch-sheet").focus();
    fireEvent.click(screen.getByTestId("extra-view-switch-sheet"));
    expect(screen.queryByTestId("menu-sheet")).toBeNull();
    expect(screen.getByRole("button", { name: "Menu" })).toHaveFocus();
    expect(await screen.findByTestId("unchanged-details")).toBeTruthy();
    await screen.findByRole("button", { name: "Console view" });
    expect(document.querySelectorAll('[data-testid="shell-bar"]').length).toBe(1);
    expect(screen.queryByRole("button", { name: "Show details" })).toBeNull();
    expect(screen.getByRole("button", { name: "Console view" })).toBeTruthy();
    fireEvent.click(screen.getByTestId("story-toggle-story"));
    expect(screen.getByTestId("story-toggle-story")).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getAllByRole("button", { name: "Lab control open" })[0]);
    expect(screen.getByRole("button", { name: "Lab control locked" })).toBeTruthy();
    expect(screen.getByTestId("story-toggle-story")).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByTestId("story-toggle-story")).toHaveAttribute("title", "Lab workflow locked Story");
    expect(screen.queryByRole("button", { name: "Show details" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Menu" }));
    fireEvent.click(screen.getByTestId("extra-view-switch-sheet"));
    expect(screen.queryByTestId("menu-sheet")).toBeNull();
    await screen.findByRole("button", { name: "Show details" });
    expect(screen.queryByRole("button", { name: "Console view" })).toBeNull();
    expect(screen.queryByTestId("story-toggle-demo")).toBeNull();
    expect(screen.getByRole("button", { name: "Lab control locked" })).toBeTruthy();
  });

  test("the unchanged Details page's AgentSlot receives the persistent agent AND its run layout", () => {
    fixture({ details: <main data-testid="slot-details"><AgentSlot /></main>, layoutProps: { evidence: <aside data-testid="details-evidence">Evidence</aside> } });
    const agent = screen.getByTestId("one-agent");
    fireEvent.click(screen.getByRole("button", { name: "Show details" }));
    const page = screen.getByTestId("slot-details");
    expect(within(page).getByTestId("one-agent")).toBe(agent);
    expect(within(page).getByTestId("agent-run")).toContainElement(agent);
    expect(within(page).getByTestId("details-evidence")).toBeTruthy();
    expect(within(page).getByTestId("agent-split").getAttribute("aria-label")).toBe("Agent column width");
    fireEvent.click(screen.getByRole("button", { name: "Console view" }));
    expect(screen.getByTestId("one-agent")).toBe(agent);
  });

  test("legacy element Details wrapper receives one full persistent placement layout", () => {
    const legacy = <main data-testid="legacy-details"><AgentSlot /></main>;
    fixture({ details: legacy });
    fireEvent.click(screen.getByRole("button", { name: "Show details" }));
    expect(screen.getAllByTestId("agent-run")).toHaveLength(1);
    expect(screen.getAllByTestId("agent-split")).toHaveLength(1);
    expect(screen.getByTestId("details-evidence")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Console view" }));
    expect(screen.getAllByTestId("agent-run")).toHaveLength(1);
    expect(screen.queryByTestId("details-evidence")).toBeNull();
  });

  test.each([
    ["at the root", <AgentRunLayout agent={<AgentSlot />} />],
    ["inside a wrapper", <main><AgentRunLayout agent={<AgentSlot />} /></main>],
  ])("an element that already owns a whole layout %s is refused instead of nesting placement controllers", (_where, invalid) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => fixture({ details: invalid })).toThrow(/must wrap <AgentSlot/);
  });

  test("a saved Details width cannot constrain Console Chat at desktop widths", () => {
    // The sized Details selector has three classes, an attribute and two :not()s. Console must outrank it,
    // including its flex basis; width alone would leave the saved basis constraining the grid item.
    const consoleCss = readFileSync(join(process.cwd(), "src/agent-run/console.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, " ");
    const sized = ".console-view .work[data-agent-sized] .agentcol:not(.agentcol--floating):not(.agentcol--window)";
    expect(consoleCss).toContain(`${sized} { flex: 1 1 auto; width: 100%; max-width: 100%;`);
    // The saved docked geometry must not turn a shared floating/windowed agent back into a static block.
    expect(consoleCss).toContain(".console-view .agentcol:not(.agentcol--floating):not(.agentcol--window) { position: static; width: 100%; height: 100%; }");
    expect(consoleCss).not.toMatch(/\.console-view \.agentcol \{ position: static/);
  });

  test("the unsaved Console splits the working row 2 : 3 : 2 between Chat, Agent activity and Token chain", () => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(function () { return this.classList.contains("console-grid") ? 1400 : 0; });
    fixture();
    expect(document.querySelector(".console-grid").style.gridTemplateColumns)
      .toBe("260px 12px minmax(300px, 0.8fr) 12px minmax(220px, 1.2fr) 12px minmax(220px, 0.8fr)");
    expect(screen.getByRole("separator", { name: "Resize Chat and Agent activity" })).toHaveAttribute("aria-valuenow", "240");
    expect(screen.getByRole("separator", { name: "Resize Agent activity and Token chain" })).toHaveAttribute("aria-valuenow", "60");
  });

  test("the reserved fourth track is a gap and seven tracks fit the grid's inner content box", () => {
    const css = readFileSync(join(process.cwd(), "src/agent-run/console.css"), "utf8");
    // React emits an empty attribute for the desktop tracks and omits it in compact mode.
    expect(css).toContain(".console-grid[data-seven-tracks=\"\"] > .console-trace { grid-column: 5; }");
    expect(css).toContain(".console-grid[data-seven-tracks=\"\"] > .console-tokens { grid-column: 7; }");
    expect(css).toContain(".console-grid > .console-chat, .console-grid > .console-trace, .console-grid > .console-tokens { border-left: 1px solid var(--console-border); }");
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(function () { return this.classList.contains("console-grid") ? 1400 : 0; });
    fixture();
    const grid = document.querySelector(".console-grid");
    expect(grid.style.gridTemplateColumns).toBe("260px 12px minmax(300px, 0.8fr) 12px minmax(220px, 1.2fr) 12px minmax(220px, 0.8fr)");
    expect(grid.querySelectorAll(":scope > section")).toHaveLength(4);
    expect(grid.querySelectorAll(":scope > .console-resize")).toHaveLength(2);
    expect(document.querySelector(".console-resize-spacer")).toBeNull();
  });

  test("a wide page keeps Agent activity the widest of the three working columns", () => {
    const css = readFileSync(join(process.cwd(), "src/agent-run/console.css"), "utf8");
    expect(css.match(/\.console-view \{[\s\S]*?max-width: ([^;]+);/)?.[1]).toBe("none");
    Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get() { return this.classList.contains("console-grid") ? 2100 : 0; } });
    fixture();
    expect(document.querySelector(".console-grid").style.gridTemplateColumns)
      .toBe("260px 12px minmax(300px, 0.8fr) 12px minmax(220px, 1.2fr) 12px minmax(220px, 0.8fr)");
  });

  test("Chat-only agent overrides never follow its shared host into Details, the phone sheet or outer Story", async () => {
    fixture({ composerStep: true });
    const host = await waitFor(() => {
      const attached = document.querySelector(".console-agent");
      expect(attached).not.toBeNull();
      return attached;
    });
    expect(host).toHaveClass("console-agent");
    expect(host).toHaveAttribute("data-flow", "console");
    const agent = screen.getByTestId("agent-column");
    // AgentSlot moves this same mounted agent outside the page's Console root.
    // The layout it is moved into must carry the scope, and surrender it in Details.
    expect(host.closest(".console-view")).toBe(screen.getByTestId("agent-run"));
    expect(screen.getByTestId("agent-run")).toHaveAttribute("data-flow", "console");
    expect(host.querySelector(".agentcol__dock").matches('[data-flow="console"] *')).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Show details" }));
    expect(host.closest(".console-view")).toBeNull();
    expect(screen.getByTestId("agent-run")).toHaveAttribute("data-flow", "details");
    expect(screen.getByTestId("agent-run")).not.toHaveClass("console-view");
    expect(host.querySelector(".agentcol__dock").matches('[data-flow="console"] *')).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Console view" }));
    expect(host.closest(".console-view")).toBe(screen.getByTestId("agent-run"));
    expect(host.closest(".work")).toBe(screen.getByTestId("agent-run"));
    const css = readFileSync(join(process.cwd(), "src/agent-run/console.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, " ");
    const selectors = [...css.matchAll(/([^{}]+)\{[^{}]*\}/g)].flatMap((m) => m[1].split(",").map((s) => s.trim()));
    const compact = selectors.filter((s) => s.includes('data-flow="console"'));
    expect(compact.length).toBeGreaterThan(30);
    // The same persistent host matches while Console and surrenders every Chat-only
    // rule in Details; the transparent wrapper and detached controls remain covered.
    expect(compact.every((s) => s.startsWith('[data-flow="console"]') || s.startsWith(".console-view "))).toBe(true); // includes the moved host, its Chat slot, phone-sheet detach and outer Story
    expect(selectors.filter((s) => /(^|\s)\.console-agent(?:\s|$|[:.[])/.test(s))).toEqual([".console-agent"]);
  });

  test("System dark uses the explicit Dark palette, including nested Chat and evidence", () => {
    const css = readFileSync(join(process.cwd(), "src/agent-run/console.css"), "utf8");
    const declarations = (selector) => {
      const rule = css.match(new RegExp(`${selector} \\{([^}]+)\\}`));
      expect(rule, `missing ${selector}`).toBeTruthy();
      return rule[1].replace(/\s+/g, " ").trim();
    };
    // Nothing outside the Console changes: System only follows the OS, Light always opts out, Dark always opts in.
    expect(declarations(':root:not\\(\\[data-theme="light"\\]\\) \\.console-view')).toBe(declarations(':root\\[data-theme="dark"\\] \\.console-view'));
    // Actor surfaces define white locally, so no dark-theme override can turn them into luminous cards.
    expect(css).not.toMatch(/:root(?:\[data-theme="dark"\]|:not\(\[data-theme="light"\]\))[^{]*\.tp-node\[data-console="true"\]\s*\{[^}]*--console-actor-fill/);
    // Pop-outs live beside the Console so they must read the shell palette, not inherit .console-view aliases.
    const modalPalette = css.match(/\/\* The modal is a sibling[\s\S]*?\.console-modal \{([^}]+)\}/)?.[1].replace(/\s+/g, " ").trim();
    expect(modalPalette).toContain('--console-card: var(--surface)');
    expect(modalPalette).toContain('--console-text: var(--text)');
    expect(css).not.toContain('--console-text: initial');
  });

  test("Console removes Start over and fold controls but Details retains the same persistent agent and recovery controls", () => {
    fixture({ agent: <AgentColumn agent={{ name: "Recovery agent" }} composer={{ kind: "chat", onSubmit: vi.fn() }} /> });
    // jsdom has no ancestor layout or visibility inheritance; read the Console-scoped declaration explicitly.
    const css = readFileSync(join(process.cwd(), "src/agent-run/console.css"), "utf8");
    expect(css).toMatch(/\[data-flow="console"][^{]*\.agentcol__startover,\n[\s\S]*?\{ display: none; \}/);
    expect(css).toMatch(/\[data-flow="console"][^{]*\.agentcol__fold \{ display: none; \}/);
    expect(screen.queryByTestId("start-over")).toBeNull();
    expect(screen.queryByTestId("agent-status")).toBeNull();
    expect(screen.getByTestId("agent-column")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Show details" }));
    expect(screen.queryByTestId("start-over")).toBeNull(); // current details Start over is the Top Menu Reset
    const fold = screen.getByRole("button", { name: "Fold the agent" });
    expect(fold).toBeVisible();
    fireEvent.click(fold);
    const restore = screen.getByRole("button", { name: /Show the agent — Recovery agent/ });
    expect(restore).toBeInTheDocument();
    const agent = screen.getByTestId("agent-column");
    fireEvent.click(screen.getByRole("button", { name: "Console view" }));
    expect(screen.getByTestId("agent-column")).toBe(agent);
    expect(agent).not.toHaveAttribute("hidden");
    expect(screen.getByTestId("composer-input")).toBeInTheDocument();
    expect(localStorage.getItem("agent-run.folded:/console-test/")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Show details" }));
    expect(screen.getByRole("button", { name: /Show the agent — Recovery agent/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Show the agent — Recovery agent/ }));
    expect(agent).not.toHaveAttribute("hidden");
  });
});

describe("Console optional props, held runs and neutral actors", () => {
  test("omitted prompt, shell and layout props render a usable empty Console", () => {
    const ask = vi.fn();
    expect(() => render(<ConsoleViews labId="optional-console" onAsk={ask} agent={<Agent turns={[]} />} run={{ hops: [], shown: [] }} details={<main />} />)).not.toThrow();
    expect(screen.getByTestId("console-no-prompts")).toHaveTextContent("Type a message in Chat instead.");
    expect(screen.getByTestId("one-agent")).toBeInTheDocument();
  });
  test("a held approval blocks a new preset even when the lab is not busy; answering resumes presets", () => {
    const held = { ...hops[1], n: 2, verdict: "held", title: "Approval needed" };
    const alreadyRecorded = [hops[0]];
    const f = fixture({ busy: false, run: { hops: [...alreadyRecorded, held], shown: [...alreadyRecorded, held], live: { shown: [...alreadyRecorded, held], done: false, playing: false, held: true }, mode: "mock", runKey: "held-run" } });
    const preset = screen.getByTestId("console-prompt-order");
    expect(preset).toHaveAttribute("aria-disabled", "true");
    expect(preset).toHaveAttribute("title", "Answer the pending approval before starting another run");
    fireEvent.click(preset);
    expect(f.onAsk).not.toHaveBeenCalled();
    f.result.rerender(<ConsoleViews {...f} run={{ ...f.run, live: { ...f.run.live, done: true, held: false } }} />);
    fireEvent.click(preset);
    expect(f.onAsk).not.toHaveBeenCalled();
    expect(preset).toHaveAttribute("title", "Watch the prompt fill before it sends");
  });
  test("a mocked canvas preserves supplied route ids without proving phone geometry", () => {
    const calls = [
      { n: 1, from: "app", to: "as1", title: "Password grant" },
      { n: 2, from: "app", to: "as1", title: "Token exchange" },
      { n: 3, from: "app", to: "as2", title: "Redeem" },
      { n: 4, from: "as2", to: "app", title: "Access token" },
      { n: 5, from: "app", to: "mcp", title: "Call" },
    ];
    media.compact = true;
    media.phone = true;
    fixture({
      graph: {
        nodes: ["app", "as1", "as2", "mcp"].map((id) => ({ id, label: id, x: id === "app" ? 0 : id === "mcp" ? 1040 : 520, y: id === "app" ? 220 : id === "as1" ? 0 : 440 })),
        edges: calls.map((hop) => ({ id: `h${hop.n}`, source: hop.from, target: hop.to, label: hop.title })),
      },
      run: { hops: calls, shown: calls, live: { shown: calls, done: true, playing: false }, mode: "mock", runKey: "phone-supplied" },
    });
    const rendered = screen.getByTestId("console-nodes").textContent;
    for (const id of ["app", "as1", "as2", "mcp"]) expect(rendered).toContain(`${id}:`);
    expect(rendered).toContain("app:0,220");
    expect(screen.getByTestId("console-edge-classes").textContent.split(",").map((edge) => edge.split(":")[0]).sort()).toEqual(["h1", "h2", "h3", "h4", "h5"]);
    for (const call of calls) expect(screen.getByTestId(`dk-label-h${call.n}`)).toHaveTextContent(call.title);
    expect(screen.getByTestId("console-edges")).toHaveTextContent("h4:");
  });

  test("a phone reflows seven actors into readable two-column rows", () => {
    expect(compactConsoleLayout(["app", "as1", "as2", "mcp"], true, true, false, 313)).toEqual({ app: { x: 0, y: 0 }, as1: { x: 200, y: 0 }, as2: { x: 200, y: 96 }, mcp: { x: 0, y: 96 } });
  });

  test("the diagram retains its supplied actors in the resizable canvas before a run", () => {
    fixture({ graph: { nodes: [{ id: "agent", label: "Travel agent" }], edges: [] }, run: { hops: [], shown: [], live: { shown: [], done: true, playing: false } } });
    expect(screen.getByTestId("console-diagram-canvas")).toContainElement(screen.getByRole("button", { name: "Travel agent: show details" }));
  });

  test("an unconfigured idle or Reset diagram uses one compact 60px actor row, without changing supplied or run sizing", () => {
    fixture({ run: fixtureRun({ hops: [], shown: [] }) });
    expect(screen.getByTestId("console-diagram-canvas")).toHaveStyle({ height: "60px" });
    // There is no actor canvas to resize: do not expose a keyboard control whose minimum is 160px.
    expect(screen.queryByRole("separator", { name: "Diagram height" })).toBeNull();
    expect(document.querySelector(".console-diagram__resize")).toHaveAttribute("aria-hidden", "true");
    expect(document.querySelector(".console-diagram__resize")).not.toHaveAttribute("tabindex");
    expect(document.querySelector(".console-diagram__resize")).not.toHaveAttribute("aria-valuenow");
    expect(screen.queryByRole("button", { name: /show details/ })).toBeNull();
    expect(screen.getByTestId("console-diagram-canvas")).toContainElement(screen.getByTestId("console-empty-run"));
    cleanup();
    fixture({ graph: { nodes: [{ id: "agent", label: "Travel agent" }], edges: [] }, run: fixtureRun({ hops: [], shown: [] }) });
    expect(screen.getByTestId("console-diagram-canvas")).toHaveStyle({ height: "240px" });
    expect(screen.getByRole("separator", { name: "Diagram height" })).toHaveAttribute("aria-valuemin", "160");
    cleanup();
    fixture({ run: fixtureRun() });
    expect(screen.getByTestId("console-diagram-canvas")).toHaveStyle({ height: "240px" });
    expect(screen.getByRole("separator", { name: "Diagram height" })).toHaveAttribute("aria-valuemin", "160");
  });

  test("a supplied graph draws its neutral default before a run, after Start over and across mode changes", () => {
    const graph = {
      nodes: [{ id: "browser", label: "Customer" }, { id: "agent", label: "Travel agent" }, { id: "idp", label: "Sign-in service" }, { id: "api", label: "Trips service" }],
      edges: [
        { id: "legacy-0", source: "browser", target: "agent" },
        { id: "legacy-1", source: "agent", target: "idp" },
        { id: "legacy-2", source: "agent", target: "api" },
      ],
    };
    const f = fixture({ graph, run: { hops: [], shown: [], live: { shown: [], done: true, playing: false }, mode: "mock", runKey: "before" } });
    const expectNeutral = () => {
      expect(screen.queryByTestId("topology-empty")).toBeNull();
      expect(screen.getByTestId("console-empty-run")).toHaveTextContent("Only the steps the run actually reports");
      expect(screen.getByTestId("console-nodes")).toHaveTextContent("browser:0,0:idle");
      expect(screen.getByTestId("console-nodes")).toHaveTextContent("api:720,0:idle");
      expect(screen.getByRole("button", { name: "Travel agent: show details" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Trips service: show details" })).toBeInTheDocument();
      expect(screen.getByTestId("console-edges")).toHaveTextContent("tp-edge tp-edge--console");
      expect(screen.getByTestId("console-edges")).toHaveTextContent("tp-edge--future");
      expect(screen.getByTestId("console-edges")).not.toHaveTextContent(/tp-edge--now|tp-edge--deny/);
      expect(screen.queryByText(/1\. |2\. |Ask$|Push$|Token$/)).toBeNull();
      expect(screen.queryByTestId("console-progress-status")).toBeNull();
      expect(screen.getByTestId("tokens-empty")).toHaveTextContent("No token has been carried yet");
      for (const id of ["0", "1", "2"]) expect(screen.getByTestId(`dk-label-legacy-${id}`)).toHaveAttribute("data-state", "pending");
      expect(screen.getByTestId("console-edges")).not.toHaveTextContent(/undefined/);
      expect(document.querySelectorAll('[data-testid^="dk-label-h"][data-state="complete"]')).toHaveLength(0);
      expect(document.querySelectorAll('[data-testid^="tp-node-"][data-state="deny"]')).toHaveLength(0);
    };
    expectNeutral();
    f.result.rerender(<ConsoleViews {...f} run={{ ...f.run, runKey: "reset", mode: "real" }} />);
    expectNeutral();
  });

  test("actor-only and self-edge supplied graphs keep every actor neutral before a run", () => {
    for (const edges of [[], [{ source: "agent", target: "agent" }]]) {
      fixture({ graph: { nodes: [{ id: "browser", label: "Customer" }, { id: "agent", label: "One agent" }], edges }, run: { hops: [], shown: [], live: { shown: [], done: true, playing: false }, mode: "mock", runKey: "actors-only" } });
      expect(screen.queryByTestId("topology-empty")).toBeNull();
      expect(screen.getByRole("button", { name: "Customer: show details" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "One agent: show details" })).toBeInTheDocument();
      expect(screen.getByTestId("console-nodes")).toHaveTextContent("browser:0,0:idle");
      expect(screen.getByTestId("console-nodes")).toHaveTextContent("agent:240,0:idle");
      if (!edges.length) expect(screen.getByTestId("console-edges")).toBeEmptyDOMElement();
      else expect(screen.getByTestId("console-edges")).toHaveTextContent("hdefault-0:s-loop>t-loop:68:tp-edge tp-edge--console tp-edge--future");
      expect(screen.getByTestId("tokens-empty")).toHaveTextContent("No token has been carried yet");
      expect(screen.queryByTestId("console-progress-status")).toBeNull();
      cleanup();
    }
  });

  test("Console actors and pending or revealed routes use the diagram lane palette", () => {
    const graph = {
      nodes: [{ id: "agent", label: "Recovery agent" }, { id: "api", label: "Orders API" }],
      edges: [{ source: "agent", target: "api", id: "ask" }, { source: "api", target: "agent", id: "reply" }],
    };
    const css = readFileSync(join(process.cwd(), "src/agent-run/console.css"), "utf8");
    const actor = css.match(/\.console-diagram \.tp-node\[data-console="true"\] \{([^}]+)\}/)?.[1] || "";
    expect(actor).toContain("--console-actor-border: var(--lane");
    expect(actor).toContain("--console-actor-fill: var(--console-actor-white)");
    expect(actor).toContain("--console-actor-text: var(--console-actor-ink)");
    expect(actor).toContain("--console-actor-sub: var(--console-actor-sub-ink)");
    expect(actor).toContain("border: 2.5px solid var(--console-actor-border)");
    expect(css).toContain("--console-actor-white: #ffffff;");
    expect(css).toContain("--console-actor-ink: #14202c;");
    expect(css).toContain("--console-actor-sub-ink: #5b6876;");
    expect(css).toContain("border-radius: 9px;");
    expect(actor).toContain("width: 190px;");
    expect(actor).toContain("min-width: 190px;");
    expect(actor).toContain("height: 70px;");
    expect(actor).toContain("min-height: 70px;");
    expect(actor).toContain("padding: 6px 10px;");
    expect(actor).toContain("box-shadow: 0 1px 2px #0000001f;");
    for (const theme of ["light", "dark"]) {
      document.documentElement.dataset.theme = theme;
      expect(css).not.toMatch(new RegExp(`:root\\[data-theme="${theme}"\\][^{]*\\{[^}]*--console-actor-fill\\s*:`));
    }
    delete document.documentElement.dataset.theme;
    expect(actor).toContain("--console-label-fill: var(--console-card)");
    // Actor and label surfaces stay white in both themes; the surrounding Console still darkens.
    expect(css).toContain('.console-diagram { --console-card: #ffffff; }');
    expect(css).toMatch(/@media \(prefers-color-scheme: dark\) \{\s*:root:not\(\[data-theme="light"\]\) \.console-view \{[^}]*--console-card: #1b3450;/);
    expect(css).not.toMatch(/\[data-lane="agent"\] \{ --console-actor-fill/);
    expect(css).not.toMatch(/\.console-diagram \.tp-edge--future[^}]*--lane:\s*var\(--console-unused-edge\)/);
    expect(css).toMatch(/\.console-diagram \.tp-edge--future path, \.console-diagram \.tp-edge--future \.react-flow__edge-path \{ stroke: var\(--lane\); stroke-dasharray: 4 4; \}/);

    fixture({ graph, run: { hops: [], shown: [], live: { shown: [], done: true, playing: false }, mode: "mock", runKey: "pending-lanes" } });
    expect(screen.getByTestId("console-edge-styles")).toHaveTextContent("ask:var(--sq-stroke-agent, var(--lane-agent)):var(--sq-stroke-agent, var(--lane-agent))");
    expect(screen.getByTestId("console-edge-styles")).toHaveTextContent("reply:var(--sq-stroke-api, var(--lane-api)):var(--sq-stroke-api, var(--lane-api))");
    expect(screen.getByTestId("console-edge-classes")).toHaveTextContent("ask:tp-edge tp-edge--console tp-edge--future");
    expect(screen.getByTestId("console-edge-classes")).toHaveTextContent("reply:tp-edge tp-edge--console tp-edge--future");
    expect(screen.queryByTestId("console-progress-status")).toBeNull();
    cleanup();

    const steps = [{ n: 1, from: "agent", to: "api", kind: "request", verdict: "ok", title: "Call" }, { n: 2, from: "api", to: "agent", kind: "response", verdict: "ok", title: "Response" }];
    fixture({ run: { hops: steps, shown: steps, live: { shown: steps, done: true, playing: false }, mode: "mock", runKey: "shown-lanes" } });
    expect(screen.getByTestId("console-edge-classes")).not.toHaveTextContent("tp-edge--future");
    expect(screen.getByTestId("console-edge-styles")).toHaveTextContent("h1:var(--sq-stroke-agent, var(--lane-agent)):var(--sq-stroke-agent, var(--lane-agent))");
    expect(screen.getByTestId("console-edge-styles")).toHaveTextContent("h2:var(--sq-stroke-api, var(--lane-api)):var(--sq-stroke-api, var(--lane-api))");
    cleanup();

    const held = [{ ...steps[0], verdict: "held" }, { ...steps[1], verdict: "deny" }];
    fixture({ run: { hops: held, shown: [], live: { shown: [], done: false, playing: false }, mode: "mock", runKey: "pending-outcome-lanes" } });
    expect(screen.getByTestId("console-edge-classes")).toHaveTextContent("h2:tp-edge tp-edge--console tp-edge--future");
    expect(screen.getByTestId("console-edge-styles")).toHaveTextContent("h1:var(--sq-stroke-agent, var(--lane-agent)):var(--sq-stroke-agent, var(--lane-agent))");
    expect(screen.getByTestId("console-edge-styles")).toHaveTextContent("h2:var(--sq-stroke-api, var(--lane-api)):var(--sq-stroke-api, var(--lane-api))");
    cleanup();

    fixture({ run: { hops: held, shown: held, live: { shown: held, done: true, playing: false }, mode: "mock", runKey: "outcome-lanes" } });
    expect(screen.getByTestId("console-edge-styles")).toHaveTextContent("h1:var(--lane-idp):var(--lane-idp)");
    expect(screen.getByTestId("console-edge-styles")).toHaveTextContent("h2:var(--console-guard):var(--console-guard)");
    expect(readFileSync(join(process.cwd(), "src/agent-run/console.css"), "utf8")).toMatch(/\.console-diagram \.tp-edge\.tp-edge--deny \.react-flow__edge-path \{ stroke: var\(--console-guard\); \}/);
  });

  test("an expanded failed Activity row outranks the generic expanded-row success color", () => {
    const css = readFileSync(join(process.cwd(), "src/agent-run/console.css"), "utf8");
    const failed = css.match(/\.console-trace li\[data-verdict="deny"\], \.console-trace li\[data-verdict="error"\]([^{}]*)\{([^}]+)\}/);
    expect(failed).not.toBeNull();
    expect(failed[1]).toContain(', .console-trace__list > li[data-verdict="deny"]:has(details[open]), .console-trace__list > li[data-verdict="error"]:has(details[open]) ');
    expect(failed[2]).toMatch(/border-left-color:\s*var\(--console-guard\)/);
    fixture();
    fireEvent.click(screen.getByRole("button", { name: "Expand step 2" }));
    const row = document.querySelector('.console-trace li[data-verdict="deny"]');
    expect(row.querySelector("details").open).toBe(true);
  });

  test("generic actors use the registry and a supplied graph keeps its domain wording", () => {
    fixture();
    expect(screen.getByRole("button", { name: "Agent: show details" })).toBeInTheDocument();
    expect(within(screen.getByTestId("tp-node-agent")).getByRole("button")).toHaveTextContent("Agent");
    expect(screen.getByTestId("tp-node-agent").getAttribute("data-role")).toBe("The AI agent. It plans the call and asks the back end to run a tool for the customer.");
    expect(screen.queryByRole("button", { name: "Personal agent: show details" })).toBeNull();
    fixture({ run: { hops: [...hops, { n: 3, from: "agent", to: "api", kind: "poppy-session-call", verdict: "ok", title: "Call" }], shown: [], live: { shown: [], done: true, playing: false }, mode: "mock" }, graph: { nodes: [{ id: "browser" }, { id: "agent" }, { id: "api" }], edges: [] } });
    expect(screen.getByRole("button", { name: "Resource server: show details" })).toBeInTheDocument();
    cleanup();
    fixture({ graph: { nodes: [{ id: "browser", label: "Customer" }, { id: "agent", label: "Refund specialist", sub: "Acting for the customer" }, { id: "idp", label: "Sign-in service" }, { id: "api", label: "Orders service" }], edges: [] } });
    expect(screen.getByRole("button", { name: "Customer: show details" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Refund specialist: show details" })).toBeInTheDocument();
    expect(within(screen.getByTestId("tp-node-agent")).getByText("Acting for the customer")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Orders service: show details" })).toBeInTheDocument();
  });
  test("the token pop-out forwards the run's expected actor", () => {
    const tokenHops = [{ ...hops[0], response: { body: { access_token: TOKEN } } }];
    const expectAct = vi.fn(() => true);
    fixture({ run: { hops: tokenHops, shown: tokenHops, live: { shown: tokenHops, done: true, playing: false }, selected: null, onSelect: vi.fn(), JsonView: Json, expectAct, mode: "real" } });
    fireEvent.click(screen.getByRole("button", { name: "Pop out token 1" }));
    expect(within(screen.getByRole("dialog")).getByTestId("tokens-detail-act")).toHaveTextContent("No act claim: this token should name the agent acting for the user, and it does not.");
    expect(expectAct).toHaveBeenCalledWith(expect.objectContaining({ id: expect.any(String), raw: TOKEN }));
  });
});

// ConsumerViews' tab memory and Story are not a dependency of ConsoleViews. Keep the topology fit
// adapter and independent component tests covered by the other shared suites.
describe("required Console teaching", () => {
  test("a header, four steps, collapsed API guide and run-backed trace subtitles teach without changing evidence", () => {
    fixture({ intro: {
      title: "Poppy · Your personal agent", summary: "Your agent makes a signed request for you.",
      steps: [{ label: "You ask", text: "Tell Poppy what you need." }, { label: "Poppy calls", text: "The Company receives a signed request." }, { label: "Gateways check", text: "Each request passes policy." }, { label: "You inspect", text: "See the recorded evidence." }],
      apis: [{ term: "poppy.json", description: "The Company’s public connection instructions.", example: "GET https://company.example/.well-known/poppy.json" }, { term: "Poppy-Session", description: "Poppy’s signature on this request." }],
      help: { href: "#why", label: "More about Poppy" },
      step: (hop) => hop.kind === "sign-in" ? "Approve access on the identity provider’s own page." : undefined,
    } });
    expect(screen.getByRole("heading", { name: "Poppy · Your personal agent" })).toBeTruthy();
    expect(screen.getByText("Your agent makes a signed request for you.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "More about Poppy" }).getAttribute("href")).toBe("#why");
    expect(screen.getByText("The Company’s public connection instructions.")).not.toBeVisible();
    fireEvent.click(screen.getByText("Understand the APIs"));
    expect(screen.getByText("GET https://company.example/.well-known/poppy.json")).toBeVisible();
    expect(screen.getByText("The Company’s public connection instructions.")).toBeVisible();
    expect(screen.getByText("Poppy’s signature on this request.")).toBeVisible();
    const row = screen.getByTestId("console-trace-2");
    fireEvent.click(within(row).getByRole("button", { name: "Expand step 2: Approve access on the identity provider’s own page." }));
    fireEvent.click(within(row).getByRole("button", { name: "Response", exact: true }));
    expect(within(row).getByText(/access_denied/)).toBeTruthy();
  });
  test("a mounted composer retains its own editable draft across the filled-then-sent run", () => {
    const ask = vi.fn();
    const f = fixture({ agent: <MountedComposer onAsk={ask} /> });
    expect(f.onAsk).not.toHaveBeenCalled(); // Free typing uses this composer's existing Send engine only.
    fireEvent.change(screen.getByTestId("composer-input"), { target: { value: "My own request" } });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(ask).toHaveBeenCalledTimes(1);
    expect(ask).toHaveBeenCalledWith("My own request");
    expect(screen.getByTestId("composer-input")).toHaveValue("");
  });

  test("the complete teaching layer has neutral defaults; a preset fills the visible composer then submits once", async () => {
    const ask = vi.fn();
    fixture({ agent: <MountedComposer onAsk={ask} /> });
    expect(screen.getByRole("heading", { name: "Agent Console" })).toBeTruthy();
    expect(within(screen.getByRole("list", { name: "How the agent works" })).getAllByRole("listitem")).toHaveLength(4);
    expect(screen.getByText("Understand the APIs")).toBeInTheDocument();
    expect(document.querySelector(".console-api-guide").open).toBe(false);
    fireEvent.click(screen.getByTestId("console-prompt-order"));
    expect(ask).not.toHaveBeenCalled();
    expect(screen.getByTestId("composer-input")).toHaveValue("Where is my order?");
    expect(screen.getByTestId("composer-input")).toHaveFocus();
    await waitFor(() => expect(ask).toHaveBeenCalledWith("Where is my order?"));
    expect(ask).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("composer-input")).toHaveValue("");
    fireEvent.change(screen.getByTestId("composer-input"), { target: { value: "Type my own request" } });
    expect(ask).toHaveBeenCalledTimes(1);
  });
});

describe("Console route placement", () => {
  test("revealed labels have a short numbered caption, their full wording in a tooltip, and no request protocol path", () => {
    const steps = [{ n: 1, kind: "request", from: "agent", to: "mcp", caption: "Ask for a refund, but explain that its receipt is over the amount limit", title: "A request", verdict: "ok" }, { n: 2, kind: "response", from: "mcp", to: "agent", title: "Response", verdict: "ok" }];
    const f = fixture({ run: fixtureRun({ hops: steps, shown: steps.slice(0, 1), live: { shown: steps.slice(0, 1), done: false, playing: false } }) });
    const label = screen.getByTestId("dk-label-h1");
    expect(label).toHaveTextContent("Ask for a refund, but explai…");
    expect(label).toHaveAttribute("data-label-number", "1");
    expect(label).toHaveAttribute("title", steps[0].caption);
    expect(label).not.toHaveTextContent("tools/list");
    expect(screen.queryByTestId("dk-label-h2")).not.toBeVisible();
    fireEvent.click(label);
    expect(f.run.onSelect).toHaveBeenCalledWith(1);
    expect(diagramCaption({ caption: "refund $300", title: "A longer title" })).toBe("refund $300");
  });

  test("Console self-checks have a caption and route above the actor instead of disappearing", () => {
    const self = { n: 2, from: "authorize", to: "authorize", caption: "Ask the policy", title: "Policy result", verdict: "deny" };
    fixture({ run: fixtureRun({ hops: [self], shown: [self] }) });
    expect(screen.getByTestId("dk-label-h2")).toHaveTextContent("Ask the policy");
    expect(screen.getByTestId("dk-label-h2")).toHaveAttribute("data-label-number", "2");
    expect(consoleRoute(self, true, [self])).toEqual({ s: "t", t: "t", sag: 68 });
    expect(screen.getByTestId("console-edges")).toHaveTextContent("h2:s-loop>t-loop:68");
  });

  test("repeated self-checks use distinct bounded arcs without changing a lone check", () => {
    const checks = [2, 3].map((n) => ({ n, from: "privilege", to: "privilege", caption: `Policy check ${n}`, title: "Policy result", verdict: "ok" }));
    fixture({ run: fixtureRun({ hops: checks, shown: checks }) });
    expect(consoleRoute(checks[0], true, checks)).toEqual({ s: "t", t: "t", sag: 30 });
    expect(consoleRoute(checks[1], true, checks)).toEqual({ s: "t", t: "t", sag: 68 });
    expect(screen.getByTestId("console-edges")).toHaveTextContent("h2:s-loop>t-loop:30");
    expect(screen.getByTestId("console-edges")).toHaveTextContent("h3:s-loop>t-loop:68");
    expect(screen.getByTestId("dk-label-h2")).toHaveTextContent("Policy check 2");
    expect(screen.getByTestId("dk-label-h3")).toHaveTextContent("Policy check 3");
  });

  test("repeated or supplied phone operations retain automatic collision-avoiding placement", () => {
    const steps = [{ n: 1, kind: "poppy-discovery" }, { n: 2, kind: "poppy-session-call" }, { n: 3, kind: "poppy-session-call" }];
    const first = phoneLabelAt(steps[1], steps, false, true);
    const second = phoneLabelAt(steps[2], steps, false, true);
    expect(first).toBeUndefined();
    expect(second).toBeUndefined();
    expect(phoneLabelAt(steps[1], steps, true, true)).toBeUndefined();
    expect(phoneLabelAt(steps[0], steps, false, true)).toEqual({ x: 286, y: 74 });
    expect(phoneLabelAt(steps[0], steps)).toBeUndefined();
  });

  test("Poppy-only phone detours and actor names are opt-in; generic two-actor routes do not change", () => {
    const reply = { n: 1, kind: "agent-reply", from: "agent", to: "browser" };
    const signIn = { n: 2, kind: "redirect-sign-in", from: "browser", to: "idp" };
    expect(consoleRoute(reply, true, [reply], true)).toEqual({ s: "l", t: "r", straight: true });
    const ordinary = [{ n: 1, kind: "request", from: "agent", to: "browser" }, reply];
    expect(consoleRoute(reply, true, ordinary, true)).toEqual({ s: "l", t: "r", straight: true }); // Existing named route ordering wins.
    expect(consoleRoute(reply, true, [reply], true, true)).toEqual({ s: "t", t: "t", sag: 68 });
    expect(consoleRoute(signIn, true, [signIn], true, true)).toEqual({ s: "l", t: "l", sag: 72 });
    // Canonical already had these named routes; the flag adds the phone detours, not a new generic map.
    const named = [
      { hop: { n: 3, kind: "poppy-session-call", from: "agent", to: "api" }, route: { s: "r", t: "r", sag: 16 } },
      { hop: { n: 4, kind: "par", from: "agent", to: "idp" }, route: { s: "l", t: "r", straight: true } },
    ];
    for (const { hop, route } of named) {
      expect(consoleRoute(hop, true, [hop], true)).toEqual(route);
      expect(consoleRoute(hop, true, [hop], true, true)).toEqual(route);
    }
    expect(consoleRoute(reply, true, [reply, signIn], true, true)).toEqual({ s: "t", t: "t", sag: 68 });
    expect(consoleRoute(ordinary[1], true, ordinary, true)).toEqual({ s: "l", t: "r", straight: true });
    expect(consoleRoute(ordinary[1], true, ordinary, true, true)).toEqual({ s: "t", t: "t", sag: 68 });
    expect(consoleRoute(signIn, true, [reply, signIn], true, true)).toEqual({ s: "l", t: "l", sag: 72 });
    const generic = [
      { n: 1, kind: "request", from: "agent", to: "api" },
      { n: 2, kind: "response", from: "api", to: "agent" },
      { n: 3, kind: "request", from: "agent", to: "api" },
      { n: 4, kind: "response", from: "api", to: "agent" },
    ];
    for (const steps of [generic, generic.map((hop, index) => ({ ...hop, n: index + 11 }))]) {
      const before = steps.map((hop) => consoleRoute(hop, true, steps));
      expect(steps.map((hop) => consoleRoute(hop, true, steps, false, true))).toEqual(before);
      expect(new Set(before.map((route) => `${route.s}>${route.t}:${route.sag}`)).size).toBe(4);
    }
    const css = readFileSync(join(process.cwd(), "src/agent-run/console.css"), "utf8");
    expect(css).toMatch(/\.console-intro__head \{\s*grid-area: intro;/);
    expect(css).toMatch(/\.console-journey \{\s*grid-area: journey;/);
    expect(css).toMatch(/\.console-summary \{\s*grid-area: summary;/);
    expect(css).toMatch(/\.console-api-guide \{\s*grid-area: guide;/);
  });

  test("Poppy's actor captions and phone detours require the ConsoleViews opt-in", () => {
    const steps = [
      { n: 1, kind: "prompt", from: "browser", to: "agent", title: "Ask" },
      { n: 2, kind: "redirect-sign-in", from: "browser", to: "idp", title: "Sign in" },
      { n: 3, kind: "agent-reply", from: "agent", to: "browser", title: "Answer" },
    ];
    const run = { hops: steps, shown: steps, live: { shown: steps, done: true, playing: false }, JsonView: Json, mode: "mock" };
    media.compact = true;
    media.phone = true;
    fixture({ run });
    expect(screen.getByRole("button", { name: "Browser: show details" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "You: show details" })).toBeNull();
    expect(screen.getByTestId("console-edges").textContent).not.toContain("h3:s-t>t-t:68");
    cleanup();
    fixture({ run, poppyFlow: true });
    expect(screen.getAllByTestId("dk-label-h3")[0]).toHaveTextContent("Answer");
    expect(phoneLabelAt(steps[2], steps, false, true)).toEqual({ x: 130, y: -58 });
    expect(screen.getByRole("button", { name: "You: show details" })).toBeInTheDocument();
    expect(screen.getByTestId("tp-node-agent")).toHaveAttribute("data-role", "Poppy · your agent");
    expect(screen.getByTestId("console-edges").textContent).toContain("h2:s-l>t-l:72");
    expect(screen.getByTestId("console-edges").textContent).toContain("h3:s-t>t-t:68");
  });

  test("a desktop contract keeps the whole teaching intro compact, left aligned and independent of API height", () => {
    const css = readFileSync(join(process.cwd(), "src/agent-run/console.css"), "utf8");
    for (const [width, columns] of [[1101, 2], [1550, 4]]) {
      const compact = css.match(new RegExp(`@media \\(min-width: ${width}px\\) \\{([\\s\\S]*?)\\n\\}`))?.[1] || "";
      expect(compact).toContain('grid-template-areas: "intro" "summary" "journey" "guide"');
      expect(compact).toContain("grid-template-columns: minmax(0, 1fr)");
      expect(compact).toContain(`.console-journey { grid-area: journey; grid-template-columns: repeat(${columns}, minmax(0, 1fr));`);
    }
    const compact = css.match(/@media \(min-width: 1101px\) \{([\s\S]*?)\n\}/)?.[1] || "";
    expect(compact).toContain("font-size: 24px");
    expect(compact).toContain(".console-summary, .console-api-guide { align-self: start; margin: 0; border: 0; padding: 0; }");
    expect(css).not.toMatch(/\.console-journey span\s*\{[^}]*display:\s*none/);
    // A long multiline example occupies the guide row, never a shared step-card row.
    expect(css).toMatch(/\.console-intro \{[^}]*"journey" "guide"[^}]*grid-template-columns: minmax\(0, 1fr\)/);
    expect(css).toMatch(/\.console-api-guide \{ grid-area: guide; \}/);
  });

  test("an opened multiline API guide is after every journey step and never changes their equal-card content", () => {
    fixture({ intro: { apis: [{ term: "A long operation", description: "A detailed explanation", example: "GET /a/long/operation\n  Authorization: Bearer …\n  Content-Type: application/json\n\n{\"query\":\"a deliberately long multiline example\"}" }] } });
    const intro = document.querySelector(".console-intro");
    const journey = intro.querySelector(".console-journey");
    const guide = intro.querySelector(".console-api-guide");
    expect(journey.compareDocumentPosition(guide) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const before = [...journey.children].map((step) => step.innerHTML);
    fireEvent.click(screen.getByText("Understand the APIs"));
    expect([...journey.children].map((step) => step.innerHTML)).toEqual(before);
    expect(guide.querySelector("code").textContent).toContain("Content-Type: application/json");
  });

  test("one scoped rule releases only ancestors of Console, not unrelated cards or dialogs", () => {
    const css = readFileSync(join(process.cwd(), "src/agent-run/console.css"), "utf8");
    expect(css).toMatch(/\*:has\(> \.console-view\), main:has\(\.console-view\), \.page:has\(\.console-view\), \.wrap:has\(\.console-view\), \.container:has\(\.console-view\), body:has\(\.console-view\) \{ max-width: none; \}/);
    const unrelated = css.match(/\*:has\(> \.console-view\), [^{]+ \{([^}]*)\}/)?.[1];
    expect(unrelated).not.toMatch(/(?:^|;)\s*width:/);
    expect(css).toMatch(/\.console-modal \{[^}]*max-width: calc\(100vw - 32px\)/);
    expect(css).not.toMatch(/\.console-view \* \{ max-width: none/);
  });
});

describe("Console flow, details and adjustable working widths", () => {
  test("Poppy's approved request-flow geometry requires the opt-in; defaults stay balanced", () => {
    const cast = ["browser", "agent", "idp", "api"];
    expect(compactConsoleLayout(cast, false, false, true)).toEqual({
      browser: { x: 0, y: 0 }, agent: { x: 300, y: 0 }, api: { x: 600, y: 0 }, idp: { x: 225, y: 170 },
    });
    expect(compactConsoleLayout(cast)).toEqual({
      browser: { x: 0, y: 0 }, agent: { x: 240, y: 0 }, idp: { x: 480, y: 0 }, api: { x: 720, y: 0 },
    });
  });

  test("six desktop actors use the full available width with readable cards instead of a compressed two-row grid", () => {
    const cast = ["browser", "bff", "idp", "gateway", "authorize", "mcp"];
    const placed = compactConsoleLayout(cast, false, false, false, 1514);
    expect(new Set(Object.values(placed).map((point) => point.y))).toEqual(new Set([0]));
    expect(placed.browser).toEqual({ x: 0, y: 0 });
    expect(placed.mcp).toEqual({ x: 1000, y: 0 });
    expect(placed.mcp.x + 190).toBeLessThanOrEqual(1514);
    // A narrow consumer's measured fit cannot change the agreed actor centres.
    expect(new Set(Object.values(compactConsoleLayout(cast, false, false, false, 700)).map((point) => point.y))).toEqual(new Set([0]));
  });

  test("desktop and compact supplied casts use the agreed compact actor geometry", () => {
    const cast = ["browser", "bff", "idp", "gateway", "authorize", "mcp"];
    expect(Object.values(compactConsoleLayout(cast)).map((p) => p.y)).toEqual([0, 0, 0, 0, 0, 0]);
    expect(Object.values(compactConsoleLayout(cast)).map((p) => p.x)).toEqual([0, 200, 400, 600, 800, 1000]);
    expect(Object.values(compactConsoleLayout(cast, true, true)).map((p) => p.y)).toEqual([0, 0, 96, 96, 192, 192]);
    expect(Object.values(compactConsoleLayout(cast, true, true)).map((p) => p.x)).toEqual([0, 200, 200, 0, 0, 200]);
    expect(Object.values(compactConsoleLayout(cast, true)).some((p) => p.y > 0)).toBe(true);
    // Four or fewer non-no-pop-up actors already sit in one row.
    expect(compactConsoleLayout(["browser", "agent", "idp", "api"])).toEqual({
      browser: { x: 0, y: 0 }, agent: { x: 240, y: 0 }, idp: { x: 480, y: 0 }, api: { x: 720, y: 0 },
    });
  });

  test("a 1600x1000 supplied CONTROL refusal fits every arc and caption and reserves the legend without routing through an actor", () => {
    const rect = (x, y, width, height) => ({ left: x, right: x + width, top: y, bottom: y + height, x, y, width, height });
    const child = (element, r) => ({ getBoundingClientRect: () => r, querySelectorAll: () => [] });
    const paths = [rect(330, -110, 360, 190), rect(40, 65, 260, 40)];
    const boxes = [rect(40, 65, 180, 58), rect(690, 65, 180, 58), rect(350, 170, 180, 58)];
    const labels = [rect(400, -138, 240, 28), rect(130, 40, 220, 28)];
    const legend = child("legend", rect(0, -8, 360, 36));
    const children = [...boxes, ...labels].map((bounds, index) => {
      return { getBoundingClientRect: () => bounds, matches: () => index < boxes.length };
    });
    const root = {
      clientWidth: 1200, clientHeight: 240, closest: () => ({ dataset: { maxZoom: "1" } }),
      getBoundingClientRect: () => rect(0, 0, 1200, 240),
      querySelector: (selector) => selector === ".tp-reset-panel" ? child("reset", rect(1060, 8, 126, 28)) : null,
      querySelectorAll: (selector) => selector === ".react-flow__edge-path" ? paths.map((p) => ({ getBBox: () => p })) : children,
      parentElement: { querySelectorAll: (selector) => selector.includes("console-flow-legend") ? [legend] : [] },
    };
    const run = [
      { n: 1, from: "agent", to: "delegation", caption: "Exchange the first token", verdict: "ok" },
      { n: 2, from: "delegation", to: "control", caption: "CONTROL: delegation refused", verdict: "deny" },
      { n: 3, from: "control", to: "agent", caption: "Report the refusal", verdict: "deny" },
    ];
    const selfRefusal = { n: 4, from: "control", to: "control", caption: "CONTROL refused", verdict: "deny" };
    expect(consoleRoute(selfRefusal, false, [...run, selfRefusal])).toEqual({ s: "t", t: "t", sag: 68 });
    const { viewport } = routeViewport({ getViewport: () => ({ x: 0, y: 0, zoom: 1 }) }, root, paths, { minZoom: 0.2, control: legend.getBoundingClientRect(), legend: legend.getBoundingClientRect() });
    expect(viewport).toBeDefined();
    expect(viewport.zoom).toBeLessThanOrEqual(1);
    const screen = (b) => ({ left: b.x * viewport.zoom + viewport.x, top: b.y * viewport.zoom + viewport.y, right: (b.x + b.width) * viewport.zoom + viewport.x, bottom: (b.y + b.height) * viewport.zoom + viewport.y });
    for (const b of [...paths, ...boxes, ...labels]) {
      const fitted = screen(b);
      expect(fitted.left).toBeGreaterThanOrEqual(0);
      expect(fitted.top).toBeGreaterThanOrEqual(0);
      expect(fitted.right).toBeLessThanOrEqual(1200);
      expect(fitted.bottom).toBeLessThanOrEqual(240);
      // A right-hand arc may rise above the legend: it is not under its left-side 360px span.
      expect(fitted.left >= 360 || fitted.right <= 0 || fitted.top >= 28).toBe(true);
    }
    for (const b of [...boxes, ...labels]) expect(screen(b).top).toBeGreaterThanOrEqual(28);
  });

  test("the Reset-button insets reach React Flow as pixels: a bare number is a ratio and clamped every fit to the minimum zoom", () => {
    const src = readFileSync(join(process.cwd(), "src/agent-run/TopologyView.jsx"), "utf8");
    expect(src).toContain("`${v}px`");
    expect(src).toContain("pxInsets || padding");
  });

  test("box outlines and arrows carry their actor colour, before the run too (dashed and faded mean not yet revealed)", () => {
    const css = readFileSync(join(process.cwd(), "src/agent-run/console.css"), "utf8");
    const src = readFileSync(join(process.cwd(), "src/agent-run/TopologyView.jsx"), "utf8");
    expect(css).toContain('--console-actor-border: var(--lane, var(--console-border))');
    expect(css).toContain('--console-actor-fill: var(--console-actor-white)');
    expect(css).toMatch(/\.console-diagram \.tp-edge--future path, \.console-diagram \.tp-edge--future \.react-flow__edge-path \{ stroke: var\(--lane\); stroke-dasharray: 4 4; \}/);
    expect(src).toContain('style: { "--lane": stroke }');
    expect(src).not.toContain('"--lane": revealed ? stroke');
  });

  test("the idle explanation overlays the diagram instead of consuming actor height", () => {
    const css = readFileSync(join(process.cwd(), "src/agent-run/console.css"), "utf8");
    expect(css).toMatch(/\.console-diagram__canvas > \.tp-canvas \{ position: absolute; inset: 0;/);
    expect(css).toMatch(/console-flow-legend \{ position: absolute;/);
    expect(css).toMatch(/\.console-diagram > \.console-empty \{ margin: 0;/);
  });

  test("the collapsed legend does not intercept the Reset control, while its summary still expands", () => {
    const css = readFileSync(join(process.cwd(), "src/agent-run/console.css"), "utf8");
    expect(css).toContain(".console-flow-legend:not([open]) { pointer-events: none; }");
    expect(css).toContain(".console-flow-legend:not([open]) > summary { pointer-events: auto; }");
  });

  test("the six-arc supplied desktop graph fits with captions painted at the 13px floor", async () => {
    const root = document.createElement("div");
    Object.defineProperties(root, { clientWidth: { value: 1514 }, clientHeight: { value: 240 } });
    root.getBoundingClientRect = () => ({ left: 0, top: 0 });
    root.dataset.fitFixture = "true";
    for (const [x, y] of [[0, 0], [240, 0], [0, 82], [480, 0], [480, 82]]) {
      const node = document.createElement("div"); node.className = "react-flow__node";
      node.getBoundingClientRect = () => ({ left: x + 422, top: y + 30, width: 190, height: 70 }); root.append(node);
      const name = document.createElement("span"); name.className = "tp-node__name"; name.textContent = "Actor"; name.style.fontSize = "14px"; node.append(name);
    }
    // These are the exact graph-space boxes painted by the 1600px OBO browser run.
    // Convert every measured element through the same (422,30) viewport translation.
    const captions = [[172.3671875, -38, 85.265625, 26], [164.1796875, -82, 101.640625, 26], [301.0859375, 104, 67.828125, 26], [47.6015625, -82, 94.796875, 26], [507.3984375, -44, 135.203125, 26], [524.6796875, -82, 100.640625, 26]]
      .map(([left, top, width, height]) => [left + 422, top + 30, width, height]);
    for (const [left, top, width, height] of captions) {
      const label = document.createElement("div"); label.className = "dk-label"; label.textContent = "Step"; label.style.fontSize = "14px";
      label.getBoundingClientRect = () => ({ left, top, width, height }); root.append(label);
    }
    const routes = [[191, 35, 48, 1], [95, -45, 240, 44], [191, 117, 288, 1], [57.796875, 13, 74.390625, 68], [537.796875, -31, 74.390625, 30], [537.796875, -69, 74.390625, 68]];
    for (const [x, y, width, height] of routes) {
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path"); path.classList.add("react-flow__edge-path"); path.getBBox = () => ({ x, y, width, height }); root.append(path);
    }
    const legend = document.createElement("details"); legend.className = "console-flow-legend";
    const summary = document.createElement("summary"); summary.getBoundingClientRect = () => ({ left: 0, top: 0, width: 191.09375, height: 28, right: 191.09375, bottom: 28 }); legend.append(summary);
    const parent = document.createElement("div");
    for (const [className, box] of [["react-flow__controls", { left: 12, top: 196, width: 32, height: 32 }], ["tp-reset-panel", { left: 1378.15625, top: 15, width: 120.84375, height: 30.84375 }]]) {
      const control = document.createElement("div"); control.className = className; control.getBoundingClientRect = () => ({ ...box, right: box.left + box.width, bottom: box.top + box.height }); parent.append(control);
    }
    parent.dataset.fitFixture = "true"; parent.append(root, legend); document.body.append(parent);
    const flow = { getViewport: () => ({ x: 422, y: 30, zoom: 1 }), setViewport: vi.fn(() => Promise.resolve(true)) };
    // jsdom does not resolve inline font sizes on this detached fixture; the real browser does.
    const computed = vi.spyOn(window, "getComputedStyle").mockImplementation((element) => ({ fontSize: element.style.fontSize || "" }));
    expect(await compactSuppliedGraph(flow, root)).toBe(true);
    const viewport = flow.setViewport.mock.calls[0][0];
    expect(viewport.zoom).toBeGreaterThanOrEqual(13 / 14);
    expect(14 * viewport.zoom).toBeGreaterThanOrEqual(13);
    expect(root.dataset.fit).toBe("true");
    const reservations = [
      { left: 0, top: 0, width: 191.09375, height: 28 },
      { left: 12, top: 196, width: 32, height: 32 },
      { left: 1378.15625, top: 15, width: 120.84375, height: 30.84375 },
    ].map((b) => ({ ...b, right: b.left + b.width, bottom: b.top + b.height }));
    const paintedBoxes = [...root.querySelectorAll(".react-flow__node")].map((node) => {
      const b = node.getBoundingClientRect(); return [b.left - 422, b.top - 30, b.width, b.height];
    });
    for (const [left, top, width, height] of paintedBoxes) {
      const box = { left: left * viewport.zoom + viewport.x, top: top * viewport.zoom + viewport.y, right: (left + width) * viewport.zoom + viewport.x, bottom: (top + height) * viewport.zoom + viewport.y };
      expect(box.left).toBeGreaterThanOrEqual(0); expect(box.top).toBeGreaterThanOrEqual(0);
      expect(box.right).toBeLessThanOrEqual(1514); expect(box.bottom).toBeLessThanOrEqual(240);
      expect(reservations.some((r) => box.left < r.right && box.right > r.left && box.top < r.bottom && box.bottom > r.top)).toBe(false);
    }
    const routeBounds = [...root.querySelectorAll(".react-flow__edge-path")].map((path) => path.getBBox());
    for (const b of routeBounds) {
      expect(b.x * viewport.zoom + viewport.x).toBeGreaterThanOrEqual(0);
      expect((b.x + b.width) * viewport.zoom + viewport.x).toBeLessThanOrEqual(1514);
      expect(b.y * viewport.zoom + viewport.y).toBeGreaterThanOrEqual(0);
      expect((b.y + b.height) * viewport.zoom + viewport.y).toBeLessThanOrEqual(240);
    }
    computed.mockRestore();
    parent.remove();
  });


  test("an 82px row cannot fit a second actor's upward self-loop and measured caption below another BFF", () => {
    const labels = placeLabels({ clearance: 12, edges: [
      { id: "h1", text: "Sign-in · step 1", from: [190, 35, "right"], to: [240, 35, "left"], size: { w: 135.15625, h: 26 } },
      { id: "h2", text: "Exchange · step 2", from: [95, 0, "top"], to: [335, 0, "top"], sag: 44, size: { w: 153.484375, h: 26 } },
      { id: "h3", text: "Gateway · step 3", from: [57, 82, "top"], to: [133, 82, "top"], sag: 68, size: { w: 153.65625, h: 26 } },
    ], boxes: [[0, 0], [240, 0], [0, 82], [480, 0], [720, 0]].map(([x, y]) => ({ x, y, w: 190, h: 70 })) });
    // This records why the lab must leave room above a second-row self-loop:
    // neither retrying the viewport nor making the font smaller fixes the path.
    expect(labels.get("h3").y).toBeGreaterThan(82);
    expect(labelHasBoxClearance(new Map([["h3", labels.get("h3")]]), [{ x: 0, y: 190, w: 190, h: 70 }], 12)).toBe(false);
  });

  test("the early gateway self-refusal exposes its unresolvable measured caption extent instead of shrinking below 13px", async () => {
    const root = document.createElement("div");
    Object.defineProperties(root, { clientWidth: { value: 1514 }, clientHeight: { value: 240 } });
    root.getBoundingClientRect = () => ({ left: 0, top: 0 });
    for (const [x, y] of [[0, 0], [240, 0], [0, 82], [480, 0], [720, 0]]) {
      const node = document.createElement("div"); node.className = "react-flow__node";
      node.getBoundingClientRect = () => ({ left: x + 302, top: y + 87.5, width: 190, height: 70 }); root.append(node);
      const name = document.createElement("span"); name.className = "tp-node__name"; name.textContent = "Actor"; name.style.fontSize = "14px"; node.append(name);
    }
    // Exact captured failed-fit geometry. These 14px labels need 257.52px
    // at the 13/14 floor; a taller detached fixture is not the browser case.
    for (const [x, y, width] of [[147.421875, -38, 135.15625], [138.2578125, -87, 153.484375], [-17.70013427734375, 164.52001953125, 153.65625]]) {
      const label = document.createElement("div"); label.className = "dk-label"; label.textContent = "Step"; label.style.fontSize = "14px";
      label.getBoundingClientRect = () => ({ left: x + 302, top: y + 87.5, width, height: 26 }); root.append(label);
    }
    for (const [x, y, width, height] of [[95, -45, 240, 44], [57.796875, 13, 74.390625, 68]]) {
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path"); path.classList.add("react-flow__edge-path"); path.getBBox = () => ({ x, y, width, height }); root.append(path);
    }
    const legend = document.createElement("details"); legend.className = "console-flow-legend";
    const summary = document.createElement("summary"); summary.getBoundingClientRect = () => ({ left: 0, top: 0, width: 191.09375, height: 28, right: 191.09375, bottom: 28 }); legend.append(summary);
    const parent = document.createElement("div"); parent.className = "console-diagram";
    parent.append(root, legend); document.body.append(parent);
    for (const [className, box] of [["react-flow__controls", { left: 12, top: 196, width: 32, height: 32 }], ["tp-reset-panel", { left: 1378.15625, top: 15, width: 120.84375, height: 30.84375 }]]) {
      const control = document.createElement("div"); control.className = className; control.getBoundingClientRect = () => ({ ...box, right: box.left + box.width, bottom: box.top + box.height }); root.append(control);
    }
    const steps = document.createElement("button"); steps.className = "console-steps__toggle";
    steps.getBoundingClientRect = () => ({ left: 1311.171875, top: 190.703125, width: 200.828125, height: 48, right: 1512, bottom: 238.703125 }); parent.append(steps);
    const flow = { getViewport: () => ({ x: 302, y: 87.5, zoom: 1 }), setViewport: vi.fn(() => Promise.resolve(true)) };
    const computed = vi.spyOn(window, "getComputedStyle").mockImplementation((element) => ({ fontSize: element.style.fontSize || "" }));
    expect(await compactSuppliedGraph(flow, root)).toBe(false);
    expect(flow.setViewport).not.toHaveBeenCalled();
    computed.mockRestore(); parent.remove();
  });

  test("a collapsed legend reserves only its visible summary, not an invisible full-width graph strip", async () => {
    const root = document.createElement("div");
    Object.defineProperties(root, { clientWidth: { value: 900 }, clientHeight: { value: 240 } });
    root.getBoundingClientRect = () => ({ left: 0, top: 0 });
    const legend = document.createElement("details");
    legend.className = "console-flow-legend";
    const summary = document.createElement("summary");
    legend.getBoundingClientRect = () => ({ left: 0, top: 0, width: 900, height: 28 });
    summary.getBoundingClientRect = () => ({ left: 0, top: 0, width: 230, height: 28 });
    legend.append(summary);
    const parent = document.createElement("div"); parent.append(root, legend); document.body.append(parent);
    for (const left of [0, 240]) {
      const node = document.createElement("div"); node.className = "react-flow__node";
      node.getBoundingClientRect = () => ({ left, top: 30, width: 190, height: 70 }); root.append(node);
      const name = document.createElement("span"); name.className = "tp-node__name"; name.textContent = "Actor"; name.style.fontSize = "14px"; node.append(name);
    }
    const label = document.createElement("div"); label.className = "dk-label"; label.textContent = "Sign-in";
    label.getBoundingClientRect = () => ({ left: 300, top: -20, width: 120, height: 26 }); root.append(label);
    const flow = { getViewport: () => ({ x: 0, y: 0, zoom: 1 }), setViewport: vi.fn(() => Promise.resolve(true)) };
    expect(await compactSuppliedGraph(flow, root)).toBe(true);
    const viewport = flow.setViewport.mock.calls[0][0];
    // The right-hand caption remains high; the low actors stay clear of the real summary.
    expect(-20 * viewport.zoom + viewport.y).toBeGreaterThanOrEqual(0);
    for (const node of root.querySelectorAll(".react-flow__node")) {
      const box = node.getBoundingClientRect();
      const bottom = (box.top + box.height) * viewport.zoom + viewport.y;
      const left = box.left * viewport.zoom + viewport.x;
      expect(bottom <= 28 || left >= 230).toBe(true);
    }
    parent.remove();
  });

  test("the expanded agent passport stays readable instead of inheriting the collapsed actor width", () => {
    fixture();
    const actor = screen.getByTestId("tp-node-agent");
    fireEvent.click(within(actor).getByRole("button", { name: "Agent: show details" }));
    expect(actor).toHaveClass("dk-open");
    expect(actor.getAttribute("data-role")).toBe("The AI agent. It plans the call and asks the back end to run a tool for the customer.");
    expect(actor).toContainElement(screen.getByTestId("node-passport"));
    const css = readFileSync(join(process.cwd(), "src/agent-run/console.css"), "utf8");
    const selector = ".console-diagram .tp-node[data-console=\"true\"].dk-open";
    const desktop = css.match(new RegExp(`${selector.replaceAll("[", "\\[").replaceAll("]", "\\]")} \\{([^}]+)\\}`))?.[1] || "";
    expect(desktop).toContain("width: 300px");
    expect(desktop).toContain("max-width: 300px");
    const phone = css.slice(css.indexOf("@media (max-width: 600px) {")).split("@media (min-width: 1181px)")[0];
    const narrow = phone.match(new RegExp(`${selector.replaceAll("[", "\\[").replaceAll("]", "\\]")} \\{([^}]+)\\}`))?.[1] || "";
    expect(narrow).toContain("max-width: 300px");
    expect(narrow).toContain("padding: 10px 14px");
  });

  test("the legend distinguishes pending and revealed states and adds stopped or held states only from those records", () => {
    expect(consoleLegend([])).toEqual([{ id: "pending", label: "Not yet revealed" }]);
    expect(consoleLegend([hops[0]]).map((item) => item.id)).toEqual(["pending", "complete"]);
    const stopped = { ...hops[1], verdict: "deny" };
    const held = { ...hops[1], verdict: "held" };
    expect(consoleLegend([stopped]).map((item) => item.id)).toContain("refused");
    expect(consoleLegend([held]).map((item) => item.id)).toContain("held");
    expect(consoleLegend([held]).map((item) => item.id)).not.toContain("refused");
    fixture();
    fireEvent.click(screen.getByText("How to read this request flow"));
    const legend = screen.getByLabelText("Request flow legend");
    expect(within(legend).getByText("Not yet revealed")).toHaveAttribute("data-kind", "pending");
    expect(within(legend).getByText("Revealed / completed")).toHaveAttribute("data-kind", "complete");
    expect(within(legend).getByText("Refused")).toHaveAttribute("data-kind", "refused");
    expect(within(legend).queryByText("Approval / waiting")).toBeNull();
  });

  test("generic compact runs keep short labels and distinct measured request/response corridors", () => {
    const steps = [
      { n: 1, kind: "request", from: "agent", to: "mcp", title: "MCP client sends MCP server an MCP message", label: "initialize" },
      { n: 2, kind: "response", from: "mcp", to: "agent", title: "MCP server answers MCP client", label: "Response" },
      { n: 3, kind: "request", from: "agent", to: "mcp", title: "MCP client sends MCP server an MCP message", label: "tools/list" },
      { n: 4, kind: "response", from: "mcp", to: "agent", title: "MCP server answers MCP client", label: "Response" },
      { n: 5, kind: "request", from: "agent", to: "mcp", title: "MCP client sends MCP server an MCP message", label: "tools/call" },
      { n: 6, kind: "response", from: "mcp", to: "agent", title: "MCP server answers MCP client", label: "Response" },
    ];
    expect(steps.map((hop) => diagramCaption(hop, true))).toEqual(["initialize", "Response", "tools/list", "Response", "tools/call", "Response"]);
    expect(diagramCaption({ kind: "sign-in", title: "Consent", label: "alex.morgan lets concierge-agent act for them" })).toBe("Consent");
    expect(diagramCaption({ kind: "request", title: "A meaningful fallback" })).toBe("A meaningful fallback");
    expect(diagramCaption({ kind: "prompt", title: "A long prompt title", label: "Not used" })).toBe("Ask");
    const drawnBeforeSixth = steps.slice(0, 5);
    const routes = steps.map((hop) => consoleRoute(hop, true, steps.slice(0, hop.n)));
    expect(new Set(routes.map((route) => `${route.s}>${route.t}:${route.sag}`)).size).toBe(steps.length);
    // Cloned hops never depend on object identity; an unrevealed seventh hop cannot alter geometry.
    steps.forEach((hop, i) => expect(consoleRoute({ ...hop }, true, [...drawnBeforeSixth, hop])).toEqual(routes[i]));
    expect(consoleRoute(steps[4], true, drawnBeforeSixth)).toEqual(routes[4]);
    const poppy = { n: 1, kind: "poppy-session-call", from: "agent", to: "api", title: "Signed call" };
    expect(consoleRoute(poppy, true, [poppy], false, true)).toEqual({ s: "r", t: "r", sag: 60 });
    for (const route of routes) {
      expect(route.straight).not.toBe(true);
      expect(compactRouteClear(route, { x: 0, y: 0 }, { x: 200, y: 0 }, { width: 150, height: 58.25 }, [{ x: 0, y: 0 }, { x: 200, y: 0 }])).toBe(true);
    }
    expect(consoleRoute({ kind: "request", from: "agent", to: "api" }, true, [])).toBeNull();
    expect(consoleRoute({ kind: "prompt", from: "browser", to: "agent" }, true, [])).toEqual({ s: "r", t: "l", straight: true });
    fixture({ graph: {
      nodes: [{ id: "agent", label: "Acme agent" }, { id: "mcp", label: "Domain server" }],
      edges: [{ source: "agent", target: "mcp", id: "initialize", label: "MCP client sends MCP server an MCP message" }],
    }, run: fixtureRun({ hops: [steps[0]], shown: [steps[0]] }) });
    expect(screen.getByTestId("dk-label-initialize")).toHaveTextContent("MCP client sends MCP server …");
    expect(screen.getByTestId("dk-label-initialize")).not.toHaveTextContent("initialize");
  });

  test("an 18-hop Console request flow groups repeated directed routes without losing their steps", () => {
    media.compact = true;
    const repeated = Array.from({ length: 18 }, (_, i) => ({
      n: i + 1,
      kind: i % 2 ? "response" : "request",
      from: i % 2 ? "mcp" : "agent",
      to: i % 2 ? "agent" : "mcp",
      verdict: "ok",
      title: i % 2 ? "Tool result" : "Tool call",
    }));
    fixture({ run: fixtureRun({ hops: repeated, shown: repeated }) });
    const renderedEdges = screen.getByTestId("console-edges").textContent.split(",").filter(Boolean);
    expect(renderedEdges).toHaveLength(2);
    expect(screen.getAllByTestId(/^dk-label-/)).toHaveLength(2);
    expect(screen.getByTestId("dk-label-h1")).toHaveTextContent("9 calls · steps 1, 3, 5, 7, …");
    expect(screen.getByTestId("dk-label-h1")).toHaveAttribute("title", "9 calls · steps 1, 3, 5, 7, 9, 11, 13, 15, 17");
    expect(screen.getByTestId("dk-label-h2")).toHaveTextContent("9 responses · steps 2, 4, 6,…");
    expect(screen.getByTestId("console-trace-18")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show details" }));
  });

  test("18 intact supplied hop edges group their repeated directed routes without losing trace steps", () => {
    const repeated = Array.from({ length: 18 }, (_, i) => ({
      n: i + 1, kind: i % 2 ? "response" : "request",
      from: i % 2 ? "mcp" : "agent", to: i % 2 ? "agent" : "mcp",
      verdict: "ok", title: i % 2 ? "Tool result" : "Tool call",
    }));
    const graph = {
      nodes: [{ id: "agent", label: "Teaching agent" }, { id: "mcp", label: "Teaching server" }],
      edges: repeated.map((hop) => ({ source: hop.from, target: hop.to, label: hop.title })),
    };
    fixture({ graph, run: fixtureRun({ hops: repeated, shown: repeated }) });
    expect(screen.getByTestId("console-edges").textContent.split(",").filter(Boolean)).toHaveLength(2);
    expect(screen.getAllByTestId(/^dk-label-/)).toHaveLength(2);
    expect(screen.getByTestId("dk-label-hdefault-0")).toHaveTextContent("Tool call · 9 calls · steps …");
    expect(screen.getByTestId("dk-label-hdefault-1")).toHaveTextContent("Tool result · 9 responses · …");
    for (const hop of repeated) expect(screen.getByTestId(`console-trace-${hop.n}`)).toHaveTextContent(hop.title);
    expect(screen.getByRole("button", { name: "Teaching server: show details" })).toBeInTheDocument();
  });

  test("grouped Console routes keep operation names and pending hops truthful without changing Details", () => {
    media.compact = true;
    const flow = [
      { n: 4, kind: "request", from: "agent", to: "mcp", verdict: "ok", title: "List tools" },
      { n: 7, kind: "request", from: "agent", to: "mcp", verdict: "ok", title: "Call a tool" },
      { n: 9, kind: "request", from: "agent", to: "mcp", verdict: "deny", title: "Check another tool" },
    ];
    fixture({ run: fixtureRun({ hops: flow, shown: flow.slice(0, 1) }) });
    expect(screen.getAllByTestId(/^dk-label-/)).toHaveLength(1);
    expect(screen.getByTestId("dk-label-h4")).toHaveTextContent("List tools");
    expect(screen.getByTestId("dk-label-h4")).toHaveAttribute("data-state", "complete");
    fixture({ run: fixtureRun({ hops: flow, shown: flow }) });
    const labels = screen.getAllByTestId(/^dk-label-h4/);
    expect(labels.at(-1)).toHaveTextContent("List tools / Call a tool / C…");
    expect(labels.at(-1)).toHaveAttribute("title", "List tools / Call a tool / Check another tool · steps 4, 7, 9");
    fireEvent.click(labels.at(-1));
    expect(screen.queryAllByTestId("unchanged-details")).toHaveLength(0);
    expect(screen.getByTestId("console-trace-9")).toBeInTheDocument();
    expect(screen.getAllByTestId("console-edge-classes").at(-1)).toHaveTextContent("h4:");
    expect(screen.getAllByTestId("console-edge-classes").at(-1)).toHaveTextContent("tp-edge--deny");
    expect(labels.at(-1)).toHaveAttribute("data-lane", "var(--console-guard)");
  });

  test.each(["deny", "held"])("grouped routes and labels do not leak an unrevealed first %s verdict", (verdict) => {
    media.compact = true;
    const flow = [
      { n: 1, kind: "request", from: "agent", to: "mcp", verdict, title: "Unrevealed first call" },
      { n: 2, kind: "request", from: "agent", to: "mcp", verdict: "ok", title: "Reserve" },
      { n: 3, kind: "request", from: "agent", to: "mcp", verdict: "ok", title: "Confirm" },
    ];
    fixture({ run: fixtureRun({ hops: flow, shown: flow.slice(1, 2) }) });
    expect(screen.getByTestId("console-edge-classes").textContent).not.toMatch(/tp-edge--(deny|warn)/);
    expect(screen.getByTestId("console-edge-styles").textContent).toBe("h1:var(--sq-stroke-agent, var(--lane-agent)):var(--sq-stroke-agent, var(--lane-agent))");
    expect(screen.getByTestId("dk-label-h1")).toHaveAttribute("data-lane", "var(--sq-stroke-agent, var(--lane-agent))");
    expect(screen.getByTestId("dk-label-h1")).toHaveTextContent("Reserve");
    expect(screen.getByTestId("dk-label-h1")).not.toHaveTextContent("steps 1");
  });

  test("a supplied graph that cannot carry every run hop falls back to all evidence routes and keeps its actor descriptions", () => {
    const graph = {
      nodes: [{ id: "app", label: "The protocol app", sub: ["Own supplied role"] }, { id: "as1", label: "Enterprise issuer" }],
      edges: [{ source: "app", target: "as1", label: "The nominal flow" }],
    };
    const calls = Array.from({ length: 4 }, (_, i) => ({ n: i + 1, kind: "sign-in", from: "bff", to: "idp", verdict: i === 3 ? "deny" : "ok", title: i === 3 ? "Refusal returned" : `Recorded protocol call ${i + 1}` }));
    fixture({ graph, run: fixtureRun({ hops: calls, shown: calls }) });
    expect(screen.getByTestId("console-edge-classes")).toHaveTextContent("h1:");
    expect(screen.getByTestId("console-edge-classes")).toHaveTextContent("tp-edge--deny");
    expect(screen.getByTestId("console-edge-classes")).not.toHaveTextContent("hdefault-0");
    expect(screen.getByTestId("dk-label-h1")).toHaveTextContent("Recorded protocol call 1 / R…");
    expect(screen.getByTestId("dk-label-h1")).toHaveAttribute("title", "Recorded protocol call 1 / Recorded protocol call 2 / Recorded protocol call 3 / Refusal returned · steps 1, 2, 3, 4");
    expect(screen.getByTestId("dk-label-h1")).toHaveAttribute("data-lane", "var(--console-guard)");
    expect(screen.getByTestId("console-nodes")).toHaveTextContent("as1:");
    expect(screen.getByTestId("tp-node-app").getAttribute("data-lane")).toBe("neutral");
    expect(screen.getByTestId("tp-node-bff").getAttribute("data-lane")).toBe("bff");
    expect(screen.getByRole("button", { name: "The protocol app: show details" })).toBeInTheDocument();
    expect(screen.getByTestId("console-trace-4")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("tp-node-bff").querySelector("button"));
    for (const call of calls) expect(screen.getByTestId("node-passport")).toHaveTextContent(call.title);
  });

  test("a fully matching supplied graph groups repeated routes around its original first edge and geometry", () => {
    const calls = [1, 2, 3].map((n) => ({ n, from: "app", to: "as1", title: `Matching record ${n}`, verdict: "ok" }));
    const graph = { nodes: [{ id: "app", label: "The protocol app" }, { id: "as1", label: "Enterprise issuer" }], edges: calls.map((hop) => ({ id: `request-${hop.n}`, source: "app", target: "as1", label: `Static ${hop.n}`, sourceHandle: "s-l", targetHandle: "t-r", sag: 70 + hop.n })) };
    const f = fixture({ graph, run: fixtureRun({ hops: calls, shown: calls }) });
    expect(screen.getByTestId("console-edge-classes").textContent.split(",").filter(Boolean)).toHaveLength(1);
    expect(screen.getAllByTestId(/^dk-label-/)).toHaveLength(1);
    expect(screen.getByTestId("console-edge-classes").textContent).toContain("request-1:");
    expect(screen.getByTestId("console-edges").textContent).toContain("request-1:s-l>t-r:71");
    expect(screen.getByTestId("dk-label-request-1")).toHaveTextContent("Static 1 / Static 2 / Static…");
    for (const call of calls) expect(screen.getByTestId(`console-trace-${call.n}`)).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("dk-label-request-1"));
    expect(f.run.onSelect).toHaveBeenCalledWith(1);
    f.result.rerender(<ConsoleViews {...f} run={{ ...f.run, selected: 2 }} />);
    fireEvent.click(screen.getByRole("button", { name: "The protocol app: show details" }));
    fireEvent.click(screen.getByTestId("passport-close-fit"));
    expect(screen.getByTestId("dk-label-request-1")).toHaveTextContent("Static 1 / Static 2 / Static…");
    expect(screen.getByTestId("console-edges").textContent).toContain("request-1:s-l>t-r:71");
    media.compact = true; media.phone = true;
    f.result.rerender(<ConsoleViews {...f} run={{ ...f.run, selected: null }} />);
    expect(screen.getByTestId("dk-label-request-1")).toHaveTextContent("Static 1 / Static 2 / Static…");
  });

  test("a partially revealed intact supplied group captions only its revealed operations", () => {
    const calls = [1, 2, 3].map((n) => ({ n, from: "app", to: "as1", title: `Matching record ${n}`, verdict: "ok" }));
    const graph = { nodes: [{ id: "app", label: "The protocol app" }, { id: "as1", label: "Enterprise issuer" }], edges: calls.map((hop) => ({ id: `request-${hop.n}`, source: "app", target: "as1", label: `Static ${hop.n}`, sourceHandle: "s-l", targetHandle: "t-r", sag: 70 + hop.n })) };
    const f = fixture({ graph, run: fixtureRun({ hops: calls, shown: calls.slice(0, 2) }) });
    expect(screen.getByTestId("dk-label-request-1")).toHaveTextContent("Static 1 / Static 2 · steps …");
    expect(screen.getByTestId("dk-label-request-1")).not.toHaveTextContent("Static 3");
    expect(screen.getByTestId("console-edges").textContent).toContain("request-1:s-l>t-r:71");
    f.result.rerender(<ConsoleViews {...f} run={{ ...f.run, shown: calls.slice(0, 1), live: { ...f.run.live, shown: calls.slice(0, 1) } }} />);
    expect(screen.getByTestId("dk-label-request-1")).toHaveTextContent("Static 1 · step 1");
    expect(screen.getByTestId("dk-label-request-1")).not.toHaveTextContent("Static 2");
    expect(screen.getByTestId("console-edges").textContent).toContain("request-1:s-l>t-r:71");
    f.result.rerender(<ConsoleViews {...f} run={{ ...f.run, shown: calls.slice(0, 2), live: { ...f.run.live, shown: calls.slice(0, 2) } }} />);
    expect(screen.getByTestId("dk-label-request-1")).toHaveTextContent("Static 1 / Static 2 · steps …");
    expect(screen.getByTestId("dk-label-request-1")).not.toHaveTextContent("Static 3");
    expect(screen.getByTestId("console-edges").textContent).toContain("request-1:s-l>t-r:71");
  });

  test("unrevealed single and paired supplied routes retain neutral geometry without future operation labels", () => {
    const calls = [1, 2].map((n) => ({ n, from: "app", to: "as1", title: `Recorded operation ${n}`, verdict: "deny" }));
    const graph = { nodes: ["app", "as1"].map((id) => ({ id, label: id })), edges: calls.map((hop) => ({ id: `h${hop.n}`, source: hop.from, target: hop.to, label: `Secret future operation ${hop.n}` })) };
    const f = fixture({ graph, run: fixtureRun({ hops: calls, shown: [] }) });
    for (const call of calls) {
      const label = screen.getByTestId(`dk-label-h${call.n}`);
      expect(label).toHaveTextContent("");
      expect(label).not.toBeVisible();
      expect(label).toHaveAttribute("data-state", "pending");
      fireEvent.click(label);
    }
    expect(f.run.onSelect).not.toHaveBeenCalled();
    expect(document.body).not.toHaveTextContent("Secret future operation");
    f.result.rerender(<ConsoleViews {...f} run={{ ...f.run, shown: [calls[0]], live: { ...f.run.live, shown: [calls[0]] } }} />);
    expect(screen.getByTestId("dk-label-h1")).toHaveTextContent("Secret future operation 1");
    expect(screen.getByTestId("dk-label-h2")).toHaveTextContent("");
    expect(screen.getByTestId("dk-label-h2")).not.toBeVisible();
    expect(screen.getByTestId("tp-node-as1")).toHaveAttribute("data-state", "deny");
  });

  test("labeled one- and two-member supplied routes retain their recorded captions", () => {
    for (const count of [1, 2]) {
      cleanup();
      const calls = Array.from({ length: count }, (_, n) => ({ n: n + 1, from: "app", to: "as1", title: `Recorded caption ${n + 1}`, verdict: "ok" }));
      const graph = { nodes: [{ id: "app" }, { id: "as1" }], edges: calls.map((hop) => ({ id: `request-${hop.n}`, source: hop.from, target: hop.to, label: `Supplied caption ${hop.n}` })) };
      const f = fixture({ graph, run: fixtureRun({ hops: calls, shown: calls.slice(0, 1) }) });
      expect(screen.getByTestId("dk-label-request-1")).toHaveTextContent("Supplied caption 1 · step 1");
      if (count === 2) {
        f.result.rerender(<ConsoleViews {...f} run={{ ...f.run, shown: calls, live: { ...f.run.live, shown: calls } }} />);
        expect(screen.getByTestId("dk-label-request-1")).toHaveTextContent("Supplied caption 1 · step 1");
        expect(screen.getByTestId("dk-label-request-2")).toHaveTextContent("Supplied caption 2 · step 2");
        expect(screen.queryByText(/· step · step/)).toBeNull();
      }
      cleanup();
      const recorded = { ...calls[0], caption: "Actual recorded operation" };
      fixture({ graph, run: fixtureRun({ hops: [recorded], shown: [recorded] }) });
      expect(screen.getByTestId("dk-label-request-1")).toHaveAttribute("title", "Actual recorded operation · step 1");
    }
  });

  test("an out-of-order partial reveal retains the first matched supplied route identity and geometry", () => {
    const calls = [1, 2, 3].map((n) => ({ n, from: "app", to: "as1", title: `Matching record ${n}`, verdict: "ok" }));
    const graph = { nodes: [{ id: "app", label: "The protocol app" }, { id: "as1", label: "Enterprise issuer" }], edges: calls.map((hop) => ({ id: `h${hop.n}`, source: "app", target: "as1", label: `Static ${hop.n}`, sourceHandle: "s-l", targetHandle: "t-r", sag: 70 + hop.n })) };
    const f = fixture({ graph, run: fixtureRun({ hops: calls, shown: [calls[1]] }) });
    expect(screen.getByTestId("dk-label-h2")).toHaveTextContent("Static 2 · step 2");
    expect(screen.getByTestId("console-edges").textContent).toContain("h2:s-l>t-r:72");
    fireEvent.click(screen.getByTestId("dk-label-h2"));
    expect(f.run.onSelect).toHaveBeenCalledWith(2);
    f.result.rerender(<ConsoleViews {...f} run={{ ...f.run, shown: calls.slice(0, 2), live: { ...f.run.live, shown: calls.slice(0, 2) } }} />);
    expect(screen.getByTestId("dk-label-h1")).toHaveTextContent("Static 1 / Static 2 · steps …");
    expect(screen.getByTestId("dk-label-h1")).toHaveAttribute("title", "Static 1 / Static 2 · steps 1, 2");
    expect(screen.getByTestId("dk-label-h1")).not.toHaveTextContent("Static 3");
    expect(screen.getByTestId("console-edges").textContent).toContain("h1:s-l>t-r:71");
  });

  test("an unlabeled supplied request group falls back to its revealed operation captions", () => {
    const calls = [1, 2, 3].map((n) => ({ n, kind: "request", from: "app", to: "as1", title: `Recorded operation ${n}`, verdict: "ok" }));
    const graph = { nodes: [{ id: "app" }, { id: "as1" }], edges: calls.map((hop) => ({ id: `request-${hop.n}`, source: "app", target: "as1" })) };
    const f = fixture({ graph, run: fixtureRun({ hops: calls, shown: calls.slice(0, 2) }) });
    expect(screen.getByTestId("dk-label-request-1")).toHaveTextContent("Recorded operation 1 / Recor…");
    expect(screen.getByTestId("dk-label-request-1")).toHaveAttribute("title", "Recorded operation 1 / Recorded operation 2 · steps 1, 2");
    f.result.rerender(<ConsoleViews {...f} run={{ ...f.run, shown: calls, live: { ...f.run.live, shown: calls } }} />);
    expect(screen.getByTestId("dk-label-request-1")).toHaveAttribute("title", "Recorded operation 1 / Recorded operation 2 / Recorded operation 3 · steps 1, 2, 3");
  });

  test("a large narrative supplied group summarizes revealed operations instead of growing a clipped caption", () => {
    const calls = Array.from({ length: 18 }, (_, i) => ({ n: i + 1, from: "client", to: "authorization-server", title: `Narrative operation ${i + 1}`, verdict: i === 2 ? "deny" : "ok" }));
    const graph = {
      nodes: [{ id: "client", label: "CIMD client" }, { id: "authorization-server", label: "Teaching authorization server" }],
      edges: calls.map((hop) => ({ id: `request-${hop.n}`, source: "client", target: "authorization-server", label: `Static operation ${hop.n}` })),
    };
    const f = fixture({ graph, run: fixtureRun({ hops: calls, shown: calls.slice(0, 2) }) });
    expect(screen.getByTestId("dk-label-request-1")).toHaveTextContent("2 operations · steps 1, 2");
    expect(screen.getByTestId("dk-label-request-1")).not.toHaveTextContent("Static operation");
    expect(screen.getByTestId("dk-label-request-1")).not.toHaveTextContent("18 operations");
    for (const hop of calls.slice(0, 2)) expect(screen.getByTestId(`console-trace-${hop.n}`)).toBeInTheDocument();
    f.result.rerender(<ConsoleViews {...f} run={{ ...f.run, shown: calls, live: { ...f.run.live, shown: calls } }} />);
    expect(screen.getByTestId("dk-label-request-1")).toHaveTextContent("18 operations · steps 1, 2, …");
    expect(screen.getByTestId("dk-label-request-1")).not.toHaveTextContent("Static operation");
    for (const hop of calls) expect(screen.getByTestId(`console-trace-${hop.n}`)).toBeInTheDocument();
  });

  test("graphWithRunHops preserves a recorded group behind a supplied pending placeholder", () => {
    const calls = [1, 2, 3].map((n) => ({ n, from: "app", to: "as1", title: `Recorded call ${n}`, verdict: "ok" }));
    const graph = { nodes: [{ id: "app" }, { id: "as1" }], edges: [{ id: "request-pending", source: "app", target: "as1" }, ...calls.map((hop) => ({ id: `h${hop.n}`, source: hop.from, target: hop.to }))] };
    expect(graphWithRunHops(graph, calls).edges.map((edge) => `${edge.id}:${edge.hop.n}:${Boolean(edge.pending)}`)).toEqual(["request-pending:default-0:true", "h1:1:false", "h2:2:false", "h3:3:false"]);
  });

  test("a revealed supplied group after an unmatched pending edge preserves its own identity and evidence", () => {
    const calls = [1, 2, 3].map((n, i) => ({ n, from: "app", to: "as1", title: `Recorded call ${n}`, verdict: i === 2 ? "deny" : "ok" }));
    const graph = { nodes: [{ id: "app", label: "The protocol app" }, { id: "as1", label: "Enterprise issuer" }], edges: [{ id: "request-pending", source: "app", target: "as1", label: "Static pending" }, ...calls.map((hop) => ({ id: `h${hop.n}`, source: hop.from, target: hop.to, label: `Static ${hop.n}`, sourceHandle: "s-l", targetHandle: "t-r", sag: 70 + hop.n }))] };
    const f = fixture({ graph, run: fixtureRun({ hops: calls, shown: calls.slice(0, 2) }) });
    // The two recorded members group with the remaining future edge; that keeps one bounded route.
    expect(screen.getAllByTestId(/^dk-label-/)).toHaveLength(1);
    expect(screen.getByTestId("dk-label-h1")).toHaveTextContent("2 operations · steps 1, 2");
    expect(screen.getByTestId("dk-label-h1")).toHaveAttribute("data-state", "complete");
    expect(screen.getByTestId("dk-label-h1")).not.toHaveTextContent(/Static pending|Static 3/);
    expect(screen.queryByTestId("dk-label-request-pending")).toBeNull();
    expect(screen.getByTestId("console-edges").textContent).toContain("h1:s-l>t-r:71");
    expect(screen.getByTestId("console-edge-classes").textContent).not.toContain("h1:tp-edge tp-edge--console tp-edge--future");
    for (const call of calls.slice(0, 2)) expect(screen.getByTestId(`console-trace-${call.n}`)).toBeInTheDocument();
    expect(screen.queryByTestId("console-trace-3")).not.toBeInTheDocument();
    f.result.rerender(<ConsoleViews {...f} run={{ ...f.run, shown: calls, live: { ...f.run.live, shown: calls } }} />);
    expect(screen.getAllByTestId(/^dk-label-/)).toHaveLength(1);
    expect(screen.getByTestId("dk-label-h1")).toHaveTextContent("3 operations · steps 1, 2, 3");
    expect(screen.getByTestId("dk-label-h1")).toHaveAttribute("data-lane", "var(--console-guard)");
    for (const call of calls) expect(screen.getByTestId(`console-trace-${call.n}`)).toBeInTheDocument();
  });

  test("four distinct narrative captions use a bounded summary even with the same request kind", () => {
    const calls = [1, 2, 3, 4].map((n) => ({ n, kind: n === 1 ? "request" : undefined, from: "app", to: "as1", title: `Recorded narrative ${n}`, verdict: "ok" }));
    const graph = { nodes: [{ id: "app" }, { id: "as1" }], edges: calls.map((hop) => ({ id: `request-${hop.n}`, source: "app", target: "as1", label: `Long narrative caption ${hop.n}` })) };
    const f = fixture({ graph, run: fixtureRun({ hops: calls, shown: calls.slice(0, 2) }) });
    expect(screen.getByTestId("dk-label-request-1")).toHaveTextContent("2 operations · steps 1, 2");
    expect(screen.getByTestId("dk-label-request-1")).not.toHaveTextContent("Long narrative caption");
    f.result.rerender(<ConsoleViews {...f} run={{ ...f.run, shown: calls, live: { ...f.run.live, shown: calls } }} />);
    expect(screen.getByTestId("dk-label-request-1")).toHaveTextContent("4 operations · steps 1, 2, 3…");
    expect(screen.getByTestId("dk-label-request-1")).not.toHaveTextContent("Long narrative caption");
    for (const call of calls) expect(screen.getByTestId(`console-trace-${call.n}`)).toHaveTextContent(call.title);
  });

  test("one or two revealed same-kind supplied operations retain their accurate call count", () => {
    const calls = [1, 2, 3].map((n) => ({ n, kind: "request", from: "agent", to: "mcp", title: `Matching record ${n}`, verdict: "ok" }));
    const graph = { nodes: [{ id: "agent", label: "Agent" }, { id: "mcp", label: "Server" }], edges: calls.map((hop) => ({ id: `request-${hop.n}`, source: "agent", target: "mcp", label: "tools/list" })) };
    fixture({ graph, run: fixtureRun({ hops: calls, shown: calls.slice(0, 1) }) });
    expect(screen.getByTestId("dk-label-request-1")).toHaveTextContent("tools/list · 1 call · step 1");
    expect(screen.getByTestId("dk-label-request-1")).not.toHaveTextContent(/3 calls|steps 1, 2, 3/);
  });

  test("three unusually long supplied operations use a bounded caption and stay readable at 1440px", () => {
    const calls = [1, 2, 3].map((n) => ({ n, from: "gateway", to: "mcp", title: `The complete operation narrative for a recorded door decision ${n}`, verdict: n === 2 ? "deny" : "ok" }));
    const graph = { nodes: ["agent", "privilege", "gateway", "mcp", "llm", "hitl"].map((id) => ({ id })), edges: calls.map((hop) => ({ id: `request-${hop.n}`, source: "gateway", target: "mcp", label: hop.title })) };
    fixture({ graph, run: fixtureRun({ hops: calls, shown: calls }) });
    expect(screen.getByTestId("dk-label-request-1")).toHaveTextContent("3 operations · steps 1, 2, 3");
    expect(screen.getByTestId("dk-label-request-1")).not.toHaveTextContent("complete operation narrative");
  });

  test("six readable actors and a bounded supplied caption fit the 1440px supporting canvas", async () => {
    const root = document.createElement("div");
    Object.defineProperties(root, { clientWidth: { value: 1354 }, clientHeight: { value: 240 } });
    root.getBoundingClientRect = () => ({ left: 0, top: 0 });
    const placed = compactConsoleLayout(["agent", "privilege", "gateway", "mcp", "llm", "hitl"]);
    for (const [index, id] of ["agent", "privilege", "gateway", "mcp", "llm", "hitl"].entries()) {
      const node = document.createElement("div"); node.className = "react-flow__node";
      node.getBoundingClientRect = () => ({ left: placed[id].x, top: 110, width: index === 0 || index === 5 ? 190 : 150, height: 74 }); root.append(node);
      const name = document.createElement("span"); name.className = "tp-node__name"; name.textContent = id; node.append(name);
    }
    const label = document.createElement("div"); label.className = "dk-label";
    label.getBoundingClientRect = () => ({ left: 480, top: -40, width: 190, height: 36 }); root.append(label);
    const flow = { getViewport: () => ({ x: 0, y: 0, zoom: 1 }), setViewport: vi.fn(() => Promise.resolve(true)) };
    // A bounded caption may fit only above the measured 13/14 zoom floor.
    const unfittedCaption = label.getBoundingClientRect;
    label.getBoundingClientRect = () => ({ left: 480, top: -120, width: 920, height: 140 });
    expect(await compactSuppliedGraph(flow, root)).toBe(false);
    expect(flow.setViewport).not.toHaveBeenCalled();
    // Only an explicit Fit View may opt into the unreadable recovery viewport.
    expect(await compactSuppliedGraph(flow, root, { fallbackZoom: 0.2 })).toBe(false);
    expect(flow.setViewport).toHaveBeenCalledOnce();
    expect(flow.setViewport.mock.calls[0][0].zoom).toBeGreaterThanOrEqual(0.2);
    expect(root.dataset.fit).not.toBe("true");
    flow.setViewport.mockClear();
    label.getBoundingClientRect = unfittedCaption;
    expect(await compactSuppliedGraph(flow, root)).toBe(true);
    const viewport = flow.setViewport.mock.calls[0][0];
    expect(viewport.zoom).toBeGreaterThanOrEqual(13 / 14);
    root.remove();
  });

  test("a supplied fit never reports success with sub-13px actor text", async () => {
    const root = document.createElement("div");
    Object.defineProperties(root, { clientWidth: { value: 1250 }, clientHeight: { value: 240 } });
    root.getBoundingClientRect = () => ({ left: 0, top: 0 });
    const placed = compactConsoleLayout(["agent", "privilege", "gateway", "mcp", "llm", "hitl"]);
    for (const id of ["agent", "privilege", "gateway", "mcp", "llm", "hitl"]) {
      const node = document.createElement("div"); node.className = "react-flow__node";
      node.getBoundingClientRect = () => ({ left: placed[id].x * 215 / 200, top: 110, width: 190, height: 74 }); root.append(node);
      const name = document.createElement("span"); name.className = "tp-node__name"; name.textContent = id; name.style.fontSize = "14px"; node.append(name);
    }
    const label = document.createElement("div"); label.className = "dk-label"; label.textContent = "Policy decision"; label.style.fontSize = "13px";
    label.getBoundingClientRect = () => ({ left: 480, top: -40, width: 190, height: 36 }); root.append(label);
    const parent = document.createElement("div");
    const control = document.createElement("button"); control.className = "tp-reset-panel";
    control.getBoundingClientRect = () => ({ left: 1100, top: 0, width: 120, height: 32 });
    parent.dataset.fitFixture = "true"; parent.append(control, root); document.body.append(parent);
    const flow = { getViewport: () => ({ x: 0, y: 0, zoom: 1 }), setViewport: vi.fn(() => Promise.resolve(true)) };
    // Captions already painted at 13px may not be scaled further. This graph needs
    // 13/14 for its actors, so the earlier caption floor makes the layout unresolvable.
    expect(await compactSuppliedGraph(flow, root)).toBe(false);
    expect(flow.setViewport).not.toHaveBeenCalled();
    // The same geometry succeeds when captions start at 14px: 13/14 leaves them 13px.
    control.getBoundingClientRect = () => ({ left: 1100, top: 0, width: 120, height: 32 });
    label.style.fontSize = "14px";
    expect(await compactSuppliedGraph(flow, root)).toBe(true);
    expect(flow.setViewport.mock.calls.at(-1)[0].zoom).toBeGreaterThanOrEqual(13 / 14);
    expect(14 * flow.setViewport.mock.calls.at(-1)[0].zoom).toBeGreaterThanOrEqual(13);
    parent.remove();
  });

  test("an unmatched run route is retained beside the supplied actor names instead of disappearing", () => {
    fixture({ graph: { nodes: [{ id: "app", label: "Protocol app" }, { id: "as1", label: "Issuer" }], edges: [{ source: "app", target: "as1" }] }, run: fixtureRun({ hops: [hops[1]], shown: [hops[1]] }) });
    expect(screen.getByTestId("console-edge-classes")).toHaveTextContent("h2:");
    expect(screen.getByTestId("console-edge-classes")).toHaveTextContent("tp-edge--deny");
    expect(screen.getByRole("button", { name: "Protocol app: show details" })).toBeInTheDocument();
    expect(screen.getByTestId("console-trace-2")).toHaveTextContent("Sign-in refused");
  });

  test("a differently directed run hop appends evidence without replacing the supplied five-route graph", () => {
    const graph = { nodes: ["app", "as1", "as2", "mcp"].map((id) => ({ id })), edges: [
      { source: "app", target: "as1", label: "Password grant" },
      { source: "app", target: "as1", label: "Token exchange" },
      { source: "app", target: "as2", label: "ID-JAG redemption" },
      { source: "as2", target: "app", label: "Access token" },
      { source: "app", target: "mcp", label: "Resource request" },
    ] };
    const reversed = { n: 1, from: "as2", to: "as1", title: "Introspection response", verdict: "ok" };
    expect(graphWithRunHops(graph, [reversed]).edges).toHaveLength(6);
    const f = fixture({ graph, run: fixtureRun({ hops: [reversed], shown: [reversed] }) });
    expect(screen.getByTestId("console-edge-classes").textContent.split(",").filter(Boolean)).toHaveLength(6);
    expect(screen.getAllByTestId(/^dk-label-/)).toHaveLength(6);
    const pending = screen.getByTestId("dk-label-hdefault-3");
    expect(pending).toHaveTextContent("");
    expect(pending).not.toBeVisible();
    expect(pending).toHaveAttribute("data-state", "pending");
    fireEvent.click(pending);
    expect(screen.getByTestId("dk-label-h1")).toHaveTextContent("Introspection response");
    fireEvent.click(screen.getByTestId("dk-label-hdefault-2"));
    expect(f.run.onSelect).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId("dk-label-h1"));
    expect(f.run.onSelect).toHaveBeenCalledWith(1);
  });

  test("a phone reflows Poppy's four actors into two aligned rows with bounded call corridors", () => {
    media.compact = true;
    media.phone = true;
    const steps = [
      { n: 1, kind: "prompt", from: "browser", to: "agent", verdict: "ok", title: "Ask" },
      { n: 2, kind: "poppy-discovery", from: "agent", to: "api", verdict: "ok", title: "Discover" },
      { n: 3, kind: "par", from: "agent", to: "idp", verdict: "ok", title: "Push" },
      { n: 4, kind: "redirect-sign-in", from: "browser", to: "idp", verdict: "ok", title: "Sign in" },
      { n: 5, kind: "code-exchange", from: "agent", to: "idp", verdict: "ok", title: "Token" },
      { n: 6, kind: "poppy-session-call", from: "agent", to: "api", verdict: "ok", title: "Signed call" },
      { n: 7, kind: "agent-reply", from: "agent", to: "browser", verdict: "ok", title: "Answer" },
    ];
    fixture({ poppyFlow: true, run: { hops: steps, shown: steps, live: { shown: steps, done: true, playing: false }, selected: null, onSelect: vi.fn(), JsonView: Json, mode: "mock" } });
    expect(compactConsoleLayout(["browser", "agent", "idp", "api"], true, true, true)).toEqual({
      browser: { x: 0, y: 0 }, agent: { x: 140, y: 0 }, idp: { x: 0, y: 150 }, api: { x: 140, y: 150 },
    });
    expect(screen.getByTestId("console-nodes")).toHaveTextContent("browser:0,0");
    expect(screen.getByTestId("console-nodes")).toHaveTextContent("agent:140,0");
    expect(screen.getByTestId("console-nodes")).toHaveTextContent("idp:0,150");
    expect(screen.getByTestId("console-nodes")).toHaveTextContent("api:140,150");
    expect(screen.getByTestId("console-edges")).toHaveTextContent("h2:s-r>t-r:16");
    expect(screen.getByTestId("console-edges")).toHaveTextContent("h6:s-r>t-r:24");
    expect(screen.getByTestId("console-edges")).toHaveTextContent("h7:s-t>t-t:68");
    expect(screen.queryByTestId("inherited-zoom-controls")).toBeNull();
    expect(screen.getAllByRole("button", { name: "Fit View" })).toHaveLength(1);
    const geometry = compactConsoleLayout(["browser", "agent", "idp", "api"], true, true, true);
    const tablet = compactConsoleLayout(["browser", "agent", "idp", "api"], true, false, true);
    expect(tablet).toEqual({
      browser: { x: 0, y: 0 }, agent: { x: 200, y: 0 }, idp: { x: 0, y: 150 }, api: { x: 200, y: 150 },
    });
    for (const stepsToCheck of [steps, steps.map((step) => ({ ...step, n: step.n + 7 }))]) {
      for (const hop of stepsToCheck) {
        const route = consoleRoute(hop, true, stepsToCheck, true, true) || { s: "r", t: "l" };
        const actors = Object.values(geometry).map((point) => ({ ...point, width: 140, height: 58.25 }));
        const at = (name) => ({ ...geometry[name], width: 140, height: 58.25 });
        expect(compactRouteClear(route, at(hop.from), at(hop.to), { width: 140, height: 58.25 }, actors), `${hop.kind} must miss every phone actor`).toBe(true);
      }
    }
    // The full seven-route loop above rejects route interiors crossing any actor, including
    // unrelated cards and bent endpoints that bounding-box-only fitting would miss.
    const atTablet = (name) => ({ ...tablet[name], width: 150, height: 58.25 });
    expect(compactRouteClear(consoleRoute({ kind: "code-exchange", from: "agent", to: "idp" }, true), atTablet("agent"), atTablet("idp"), { width: 150, height: 58.25 }, Object.values(tablet).map((point) => ({ ...point, width: 150, height: 58.25 }))), "the direct Token corridor is clear").toBe(true);
    expect(consoleRoute({ kind: "prompt", from: "browser", to: "agent" }, true)).toEqual({ s: "r", t: "l", straight: true });
    expect(consoleRoute({ kind: "agent-reply", from: "agent", to: "browser" }, true)).toEqual({ s: "l", t: "r", straight: true });
    expect(consoleRoute({ kind: "par", from: "agent", to: "idp" }, true)).toEqual({ s: "l", t: "r", straight: true });
    expect(consoleRoute({ kind: "code-exchange", from: "agent", to: "idp" }, true, steps)).toEqual({ s: "l", t: "t", straight: true });
  });

  test("a revealed refusal reserves its height instead of pushing the working grid below the viewport", () => {
    const rect = Element.prototype.getBoundingClientRect;
    let top = 600;
    Element.prototype.getBoundingClientRect = function () { return this.classList?.contains("console-grid") ? { top, bottom: top + 340, left: 0, right: 1400, width: 1400, height: 340, x: 0, y: top, toJSON() {} } : rect.call(this); };
    const inner = window.innerHeight;
    window.innerHeight = 1000;
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(function () { return this.classList.contains("console-grid") ? 1400 : 0; });
    try {
      const view = fixture();
      expect(document.querySelector(".console-grid").style.getPropertyValue("--console-workspace-height")).toBe("356px");
      top = 650; // the refusal adds 50px above the measured grid
      view.result.rerender(<ConsoleViews {...view} run={fixtureRun({ hops: [hops[1]], shown: [hops[1]], live: { shown: [hops[1]], done: true } })} agent={view.agent} />);
      act(() => { window.dispatchEvent(new Event("resize")); });
      expect(document.querySelector(".console-grid").style.getPropertyValue("--console-workspace-height")).toBe("306px");
    } finally {
      Element.prototype.getBoundingClientRect = rect;
      window.innerHeight = inner;
    }
  });

  test("on a taller window the unsized panels reach the page bottom; a saved height wins and double-click returns to the fill", () => {
    const rect = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function () { return this.classList?.contains("console-grid") ? { top: 500, bottom: 900, left: 0, right: 1400, width: 1400, height: 400, x: 0, y: 500, toJSON() {} } : rect.call(this); };
    const inner = window.innerHeight;
    window.innerHeight = 1200;
    try {
      fixture();
      const trace = screen.getByRole("separator", { name: "Resize Agent activity height" });
      expect(trace).toHaveAttribute("aria-valuenow", "656"); // 1200 - 500 - 44
      fireEvent.keyDown(trace, { key: "ArrowUp" });
      expect(trace).toHaveAttribute("aria-valuenow", "616");
      fireEvent.doubleClick(trace);
      expect(trace).toHaveAttribute("aria-valuenow", "656");
    } finally {
      Element.prototype.getBoundingClientRect = rect;
      window.innerHeight = inner;
    }
  });

  test("the desktop diagram and Chat leave room for the composer while narrower views retain reading space", () => {
    // jsdom has no layout: make this first fixture explicitly wide, like its production desktop counterpart.
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(function () { return this.classList.contains("console-grid") ? 1180 : 0; });
    fixture();
    expect(screen.getByRole("separator", { name: "Diagram height" })).toHaveAttribute("aria-valuenow", "240");
    expect(document.querySelector(".console-grid").style.getPropertyValue("--console-workspace-height")).toBe("420px");
    media.compact = true;
    cleanup();
    fixture();
    expect(screen.getByRole("separator", { name: "Diagram height" })).toHaveAttribute("aria-valuenow", "200");
    expect(screen.getByRole("separator", { name: "Resize Agent activity height" })).toHaveAttribute("aria-valuenow", "600");
  });

  test("an unchanged initial measurement still applies the first desktop template", () => {
    // Deliberately below the desktop threshold: the initializer alone must not accidentally pass this regression.
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(function () { return this.classList.contains("console-grid") ? 1180 : 0; });
    let notify;
    vi.stubGlobal("ResizeObserver", class { constructor(callback) { notify = callback; } observe() {} disconnect() {} });
    fixture();
    const grid = document.querySelector(".console-grid");
    expect(grid).toHaveAttribute("data-seven-tracks");
    expect(grid.style.gridTemplateColumns).toBe("260px 12px minmax(300px, 0.8fr) 12px minmax(220px, 1.2fr) 12px minmax(220px, 0.8fr)");
    // The original symptom must exist before and after an identical size notification.
    act(() => { notify([]); });
    expect(grid).toHaveAttribute("data-seven-tracks");
    expect(grid.style.gridTemplateColumns).toBe("260px 12px minmax(300px, 0.8fr) 12px minmax(220px, 1.2fr) 12px minmax(220px, 0.8fr)");
  });

  test("a direct resize through compact and stacked layouts keeps only row resizing active", async () => {
    const measured = { width: 1180 };
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(function () { return this.classList.contains("console-grid") ? measured.width : 0; });
    // The suite supplies the media query through its FlowControls mock; exercise resizing through its window fallback.
    vi.stubGlobal("ResizeObserver", undefined);
    const resize = vi.spyOn(window, "addEventListener");
    const listener = () => resize.mock.calls.filter(([name, fn]) => name === "resize" && String(fn).includes("setTotal")).at(-1)?.[1]?.();
    media.compact = false;
    fixture();
    const chat = screen.getByRole("separator", { name: "Resize Chat and Agent activity" });
    const evidence = screen.getByRole("separator", { name: "Resize Agent activity and Token chain" });
    expect(document.querySelector(".console-grid")).toHaveAttribute("data-seven-tracks");
    expect(chat).toHaveAttribute("tabindex", "0");
    fireEvent.keyDown(chat, { key: "Home" });
    expect(JSON.parse(localStorage.getItem("agentRun.console-widths:/console-test/")).chat).toBe(240);

    measured.width = 1068;
    await act(async () => { listener(); });
    await waitFor(() => expect(document.querySelector(".console-grid")).toHaveAttribute("data-seven-tracks"));
    expect(chat).toHaveAttribute("tabindex", "0");
    expect(evidence).toHaveAttribute("tabindex", "0");
    fireEvent.keyDown(chat, { key: "ArrowRight" });
    expect(JSON.parse(localStorage.getItem("agentRun.console-widths:/console-test/")).chat).toBe(264);

    measured.width = 1034;
    media.compact = true;
    await act(async () => { listener(); });
    await waitFor(() => expect(chat).toHaveAttribute("tabindex", "-1"));
    expect(evidence).toHaveAttribute("tabindex", "-1");
    fireEvent.keyDown(chat, { key: "ArrowLeft" });
    expect(JSON.parse(localStorage.getItem("agentRun.console-widths:/console-test/")).chat).toBe(264);
    media.compact = false;
  });

  test("a narrower compact row keeps its panels and both splitters active", () => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(function () { return this.classList.contains("console-grid") ? 1068 : 0; });
    fixture();
    expect(document.querySelector(".console-grid")).toHaveAttribute("data-seven-tracks");
    expect(document.querySelector(".console-grid").style.gridTemplateColumns).toBe("260px 12px minmax(300px, 0.8fr) 12px minmax(220px, 1.2fr) 12px minmax(220px, 0.8fr)");
    expect(screen.getByRole("separator", { name: "Resize Chat and Agent activity" })).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("separator", { name: "Resize Agent activity and Token chain" })).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("region", { name: "Chat" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Agent activity" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Active Tokens" })).toBeInTheDocument();
  });

  test("stacked content removes the explicit tracks and disables both splitters", () => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(function () { return this.classList.contains("console-grid") ? 1034 : 0; });
    media.compact = true;
    fixture();
    expect(document.querySelector(".console-grid")).not.toHaveAttribute("data-seven-tracks");
    expect(screen.getByRole("separator", { name: "Resize Chat and Agent activity", hidden: true })).toHaveAttribute("tabindex", "-1");
    expect(screen.getByRole("separator", { name: "Resize Agent activity and Token chain", hidden: true })).toHaveAttribute("tabindex", "-1");
  });

  test("saved widths and a legacy Activity/Token split survive a remount", () => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(function () { return this.classList.contains("console-grid") ? 2000 : 0; });
    localStorage.setItem("agentRun.console-widths:/console-test/", JSON.stringify({ chat: 520, share: 63 }));
    const f = fixture();
    expect(screen.getByRole("separator", { name: "Resize Chat and Agent activity" })).toHaveAttribute("aria-valuenow", "520");
    fireEvent.keyDown(screen.getByRole("separator", { name: "Resize Agent activity and Token chain" }), { key: "ArrowRight" });
    expect(JSON.parse(localStorage.getItem("agentRun.console-widths:/console-test/")).share).toBe(68);
    f.result.unmount();
    localStorage.setItem("agentRun.console-widths:/console-test/", JSON.stringify({ chat: 500, trace: 360, tokens: 240 }));
    fixture();
    expect(screen.getByRole("separator", { name: "Resize Chat and Agent activity" })).toHaveAttribute("aria-valuenow", "500");
    expect(screen.getByRole("separator", { name: "Resize Agent activity and Token chain" })).toHaveAttribute("aria-valuenow", "60");
  });

  test("collapse controls point at the panel body they disclose", () => {
    fixture();
    const toggle = screen.getByRole("button", { name: "Collapse Agent activity" });
    expect(document.getElementById(toggle.getAttribute("aria-controls"))).toHaveClass("console-panel-body");
    fireEvent.click(toggle);
    expect(screen.getByRole("button", { name: "Expand Agent activity" })).toHaveAttribute("aria-expanded", "false");
  });
  test("React Flow hop labels and states come from the run, and only a revealed card selects its evidence", () => {
    const f = fixture({ run: { hops, shown: [hops[0]], live: { shown: [hops[0]], done: false, playing: false }, selected: 1, onSelect: vi.fn(), JsonView: Json, mode: "mock" } });
    expect(screen.getAllByTestId(/dk-label-h/)).toHaveLength(2);
    expect(screen.getByTestId("dk-label-h1")).toHaveAttribute("data-state", "complete");
    expect(screen.getByTestId("dk-label-h2")).toHaveAttribute("data-state", "pending");
    expect(screen.queryByRole("progressbar", { name: "Request progress" })).toBeNull();
    expect(screen.getByTestId("console-progress-status")).toHaveTextContent("Step 1 of 2 · Up next: Sign-in refused");
    expect(screen.getByTestId("topology-canvas")).toBeInTheDocument();
    expect(within(screen.getByTestId("dk-label-h2")).queryByRole("button")).toBeNull(); // An unrevealed route has no actionable label.
    expect(f.onSelect?.mock?.calls || []).toHaveLength(0);
    expect(f.run.onSelect).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId("dk-label-h1"));
    expect(f.run.onSelect).toHaveBeenCalledWith(1);
  });

  test("progress distinguishes a completed run from a refused one without inventing a hop", () => {
    const successful = [{ ...hops[0], verdict: "ok" }];
    const f = fixture({ run: { hops: successful, shown: successful, live: { shown: successful, done: true, playing: false }, JsonView: Json, mode: "mock" } });
    expect(screen.getByTestId("console-progress-status")).toHaveTextContent("Run complete · 1 of 1 steps · Complete");
    f.result.unmount();
    fixture();
    expect(screen.getByTestId("console-progress-status")).toHaveTextContent("Run stopped at step 2 of 2 · Refused");
  });

  test("an early refusal's denominator excludes later unreached planned steps", () => {
    const first = { ...hops[0], n: 1, verdict: "ok" };
    const stop = { ...hops[1], n: 2, verdict: "deny", from: "agent", to: "mcp" };
    const later = { ...hops[1], n: 3, verdict: "ok", from: "mcp", to: "api" };
    const ignored = { ...hops[1], n: 4, verdict: "pending", from: "api", to: "user" };
    fixture({ run: { hops: [first, stop, later, ignored], shown: [first, stop], decision: "deny", live: { shown: [first, stop], done: true, playing: false }, JsonView: Json, mode: "mock" } });
    expect(screen.getByTestId("console-progress-status")).toHaveTextContent("Run stopped at step 2 of 2 · Refused");
  });

  test("an issuer wait reports Waiting for you, never complete", () => {
    const waiting = [hops[0], { ...hops[1], verdict: "obligation" }];
    fixture({ run: { hops: waiting, shown: waiting, live: { shown: waiting, done: false, playing: false }, JsonView: Json, mode: "real" } });
    expect(screen.getByTestId("console-progress-status")).toHaveTextContent("Step 2 of 2 · Waiting for you");
  });

  test("a future hold does not pre-announce an approval wait", () => {
    const futureHeld = [hops[0], { ...hops[1], verdict: "held" }];
    fixture({ run: { hops: futureHeld, shown: [futureHeld[0]], live: { shown: [futureHeld[0]], done: false, playing: false }, JsonView: Json, mode: "mock" } });
    expect(screen.getByTestId("console-progress-status")).toHaveTextContent("Up next: Sign-in refused");
    expect(screen.getByTestId("console-progress-status")).not.toHaveTextContent("Waiting");
  });

  test("Console hides Show each step but Details retains the switch and conversation host", () => {
    const f = fixture({ agent: <AgentColumn agent={{ name: "Named agent" }} composer={{ kind: "chat", onSubmit: vi.fn() }} /> });
    const agent = screen.getByTestId("agent-column");
    expect(screen.queryByRole("switch", { name: "Show each step" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Show details" }));
    expect(screen.getByRole("switch", { name: "Show each step" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("switch", { name: "Show each step" }));
    fireEvent.click(screen.getByRole("button", { name: "Console view" }));
    expect(screen.getByTestId("agent-column")).toBe(agent);
    expect(screen.queryByRole("switch", { name: "Show each step" })).toBeNull();
    expect(f.onAsk).not.toHaveBeenCalled();
  });

  test("Chat and the shared evidence splitter resize from the keyboard; Preset prompts does not", async () => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(function () { return this.classList.contains("console-grid") ? 1400 : 0; });
    const f = fixture();
    // Seven tracks remain, but A2A's pattern has one control between the two evidence panels.
    await waitFor(() => expect(document.querySelector(".console-grid").style.gridTemplateColumns).toBe("260px 12px minmax(300px, 0.8fr) 12px minmax(220px, 1.2fr) 12px minmax(220px, 0.8fr)"));
    const chat = screen.getByRole("separator", { name: "Resize Chat and Agent activity" });
    const evidence = screen.getByRole("separator", { name: "Resize Agent activity and Token chain" });
    expect(screen.getAllByRole("separator").filter((e) => e.classList.contains("console-resize"))).toHaveLength(2);
    expect(document.querySelector(".console-prompts + .console-resize + .console-chat + .console-trace")).not.toBeNull();
    expect(document.querySelector(".console-trace + .console-evidence-splitter + .console-tokens")).not.toBeNull();
    fireEvent.keyDown(evidence, { key: "ArrowRight" });
    expect(JSON.parse(localStorage.getItem("agentRun.console-widths:/console-test/")).share).toBe(65);
    expect(document.querySelector(".console-grid").style.gridTemplateColumns).toContain("minmax(220px, 1.3fr) 12px minmax(220px, 0.7fr)");
    expect(evidence).toHaveAttribute("aria-valuetext", "65% Agent activity, 35% Token chain");
    fireEvent.keyDown(evidence, { key: "Home" });
    expect(evidence).toHaveAttribute("aria-valuenow", evidence.getAttribute("aria-valuemin"));
    fireEvent.keyDown(evidence, { key: "End" });
    expect(evidence).toHaveAttribute("aria-valuenow", evidence.getAttribute("aria-valuemax"));
    fireEvent.doubleClick(evidence);
    expect(evidence).toHaveAttribute("aria-valuenow", "60");
    expect(f.onAsk).not.toHaveBeenCalled();
    fireEvent.keyDown(chat, { key: "End" });
    expect(Number(chat.getAttribute("aria-valuenow")) + 260 + 220 + 220 + 36).toBeLessThanOrEqual(1400);
  });

  test("the Chat separator sets Chat's exact width and persists it without resizing the prompt rail", () => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(function () { return this.classList.contains("console-grid") ? 1400 : 0; });
    fixture();
    const splitter = screen.getByRole("separator", { name: "Resize Chat and Agent activity" });
    fireEvent.keyDown(splitter, { key: "Home" });
    expect(document.querySelector(".console-grid").style.gridTemplateColumns)
      .toBe("260px 12px 240px 12px minmax(220px, 1.2fr) 12px minmax(220px, 0.8fr)");
    expect(JSON.parse(localStorage.getItem("agentRun.console-widths:/console-test/")).chat).toBe(240);
    fireEvent.keyDown(splitter, { key: "ArrowRight", shiftKey: true });
    expect(splitter).toHaveAttribute("aria-valuenow", "336");
    expect(document.querySelector(".console-grid").style.gridTemplateColumns).toContain("260px 12px 336px 12px");
    expect(localStorage.getItem("agentRun.console-widths:/console-test/")).toContain('"chat":336');
    fireEvent.doubleClick(splitter);
    expect(document.querySelector(".console-grid").style.gridTemplateColumns).toContain("minmax(300px, 0.8fr)");
  });

  test("like A2A, the evidence separator follows its pointer and trades space between both panels", () => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(function () { return this.classList.contains("console-grid") ? 1400 : 0; });
    const realComputedStyle = window.getComputedStyle.bind(window);
    vi.spyOn(window, "getComputedStyle").mockImplementation((element, ...args) => {
      const styles = realComputedStyle(element, ...args);
      return element.classList.contains("console-grid") ? new Proxy(styles, { get: (target, property) => property === "gridTemplateColumns" ? "260px 12px 580px 12px 260px 12px 260px" : Reflect.get(target, property, target) }) : styles;
    });
    const f = fixture();
    const splitter = screen.getByRole("separator", { name: "Resize Agent activity and Token chain" });
    splitter.setPointerCapture = vi.fn();
    fireEvent(splitter, new MouseEvent("pointerdown", { bubbles: true, button: 0, clientX: 100 }));
    // A2A listens on the window: a captured drag keeps working after it leaves the handle.
    fireEvent(window, new MouseEvent("pointermove", { bubbles: true, clientX: 152 }));
    fireEvent.pointerUp(window);
    expect(splitter).toHaveAttribute("aria-valuenow", "60");
    expect(splitter).toHaveAttribute("aria-valuetext", "60% Agent activity, 40% Token chain");
    expect(JSON.parse(localStorage.getItem("agentRun.console-widths:/console-test/")).share).toBe(60);
    fireEvent(splitter, new MouseEvent("pointerdown", { bubbles: true, button: 0, clientX: 100 }));
    fireEvent(window, new MouseEvent("pointermove", { bubbles: true, clientX: 108 }));
    fireEvent.pointerUp(window);
    expect(splitter).toHaveAttribute("aria-valuenow", "51.54");
    expect(JSON.parse(localStorage.getItem("agentRun.console-widths:/console-test/")).share).toBe(51.54);
    fireEvent.doubleClick(splitter);
    expect(splitter).toHaveAttribute("aria-valuenow", "60");
    expect(f.onAsk).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("Activity and Active tokens resize vertically by keyboard and pointer, persist separately and collapse safely", () => {
    const f = fixture();
    const grid = document.querySelector(".console-grid");
    const trace = screen.getByRole("separator", { name: "Resize Agent activity height" });
    const tokens = screen.getByRole("separator", { name: "Resize Active Tokens height" });
    expect(trace).toHaveAttribute("aria-valuenow", "420");
    fireEvent.keyDown(trace, { key: "ArrowDown" });
    expect(trace).toHaveAttribute("aria-valuenow", "460");
    expect(grid.style.getPropertyValue("--console-row-height")).toBe("460px");
    expect(screen.getByRole("region", { name: "Agent activity" }).style.getPropertyValue("--console-panel-height")).toBe("460px");
    expect(screen.getByRole("region", { name: "Active Tokens" }).style.getPropertyValue("--console-panel-height")).toBe("420px");
    expect(localStorage.getItem("agentRun.console-height:/console-test/:Agent activity")).toBe("460");
    fireEvent.keyDown(tokens, { key: "End" });
    expect(tokens).toHaveAttribute("aria-valuenow", "900");
    expect(grid.style.getPropertyValue("--console-row-height")).toBe("900px");
    fireEvent.keyDown(tokens, { key: "Home" });
    expect(tokens).toHaveAttribute("aria-valuenow", "200");
    expect(grid.style.getPropertyValue("--console-row-height")).toBe("460px");
    expect(screen.getByRole("region", { name: "Active Tokens" }).style.getPropertyValue("--console-panel-height")).toBe("200px");
    expect(screen.getByRole("region", { name: "Agent activity" }).style.getPropertyValue("--console-panel-height")).toBe("460px");
    trace.setPointerCapture = vi.fn();
    fireEvent(trace, new MouseEvent("pointerdown", { bubbles: true, button: 0, clientY: 100 }));
    fireEvent(window, new MouseEvent("pointermove", { bubbles: true, clientY: 180 }));
    fireEvent.pointerUp(window);
    expect(trace).toHaveAttribute("aria-valuenow", "540");
    expect(grid.style.getPropertyValue("--console-row-height")).toBe("540px");
    expect(screen.getByRole("region", { name: "Agent activity" }).style.getPropertyValue("--console-panel-height")).toBe("540px");
    expect(screen.getByRole("region", { name: "Active Tokens" }).style.getPropertyValue("--console-panel-height")).toBe("200px");
    fireEvent.doubleClick(trace);
    expect(trace).toHaveAttribute("aria-valuenow", "420");
    expect(grid.style.getPropertyValue("--console-row-height")).toBe("420px");
    fireEvent.keyDown(trace, { key: "ArrowDown", shiftKey: true });
    expect(trace).toHaveAttribute("aria-valuenow", "500");
    fireEvent.click(screen.getByRole("button", { name: "Collapse Agent activity" }));
    expect(trace).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByTestId("one-agent")).toBeInTheDocument();
    fireEvent.keyDown(trace, { key: "ArrowDown" });
    expect(trace).toHaveAttribute("aria-valuenow", "500");
    fireEvent.click(screen.getByRole("button", { name: "Collapse Active Tokens" }));
    expect(grid.style.getPropertyValue("--console-row-height")).toBe("44px");
    expect(screen.getByRole("region", { name: "Agent activity" }).getAttribute("data-collapsed")).toBe("true");
    expect(screen.getByRole("region", { name: "Active Tokens" }).getAttribute("data-collapsed")).toBe("true");
    expect(screen.getByRole("button", { name: "Expand Agent activity" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Expand Active Tokens" })).toBeInTheDocument();
    expect(f.onAsk).not.toHaveBeenCalled();
  });

  test("oversized parked content scrolls in its own slot without a fixed dock cap clipping Send or Jump to latest", () => {
    const css = readFileSync(join(process.cwd(), "src/agent-run/console.css"), "utf8");
    const base = readFileSync(join(process.cwd(), "src/agent-run/agent-run.css"), "utf8");
    // Keep the generic bounded dock for standalone agents and pop-out windows;
    // exclude only the two Console host shapes (which are not dock ancestors).
    expect(base).toContain('.agentcol__dock:not([data-flow="console"] *)');
    expect(base).not.toMatch(/(^|\n)\s*\.agentcol__dock \{[^}]*max-height/);
    const workspace = css.match(/^\.console-grid \{([^}]*)\}/m)?.[1] || "";
    expect(workspace).toMatch(/height: var\(--console-workspace-height, var\(--console-row-height, 600px\)\)/);
    const rule = css.match(/\.console-view \[data-flow="console"\] \.agentcol__dock \{([^}]*)\}/)?.[1] || "";
    const body = css.match(/\.console-view \[data-flow="console"\] \.agentcol__body \{([^}]*)\}/)?.[1] || "";
    const parked = css.match(/\.console-view \[data-flow="console"\] \.agentcol__beat, \.console-view \[data-flow="console"\] \.agentcol__panel \{([^}]*)\}/)?.[1] || "";
    // Only the parked content is capped and scrollable. The dock itself must not
    // clip the absolutely anchored jump pill (#1143; Console standard section 2).
    expect(rule).toMatch(/display: flex/);
    expect(rule).toMatch(/flex: 0 1 auto/);
    // No clipped overflow or fixed dock maximum: Jump to latest stays visible (#1143).
    expect(rule).not.toMatch(/(?:^|;)\s*max-height:\s*(?!none)/);
    expect(rule).not.toMatch(/(?:^|;)\s*overflow(?:-x|-y)?:\s*(?!visible)/);
    expect(body).toMatch(/flex: 1 1 min\(10rem, 20%\)/);
    expect(body).toMatch(/overflow-anchor: none/);
    expect(body).toMatch(/min-height: 0/);
    expect(parked).toMatch(/flex: 0 1 auto/);
    expect(parked).toMatch(/min-height: 0/);
    expect(parked).toMatch(/max-height: min\(20rem, var\(--console-workspace-height, var\(--console-row-height, 37\.5rem\)\)\)/);
    expect(parked).toMatch(/overflow-y: auto/);
    // A real content box is required: the old 0%/zero-basis tracks kept overflowing
    // unscrollable buttons across Conversation, evidence and the next phone card.
    expect(parked).not.toMatch(/flex:\s*0\s+0\s+auto/);
    const scroll = css.match(/\.console-view \[data-flow="console"\] \.agentcol__scroll \{([^}]*)\}/)?.[1] || "";
    expect(scroll).toMatch(/flex: 1 1 auto/);
    expect(scroll).toMatch(/min-height: 0/);
  });

  test("stacked grids release collapsed evidence; no intrinsic body row may cover Chat or the next card", () => {
    const css = readFileSync(join(process.cwd(), "src/agent-run/console.css"), "utf8");
    expect(css).toMatch(/\.console-grid \{[^}]*grid-template-rows: minmax\(0, var\(--console-workspace-height, var\(--console-row-height, 600px\)\)\)/);
    expect(css).toMatch(/\.console-grid:not\(\[data-seven-tracks\]\) \{[^}]*grid-auto-rows: min-content/);
  });

  test("small or collapsed evidence leaves Chat and saved evidence sizes independently usable", () => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(function () { return this.classList.contains("console-grid") ? 1180 : 0; });
    localStorage.setItem("agentRun.console-height:/console-test/:Agent activity", "200");
    localStorage.setItem("agentRun.console-height:/console-test/:Active Tokens", "200");
    fixture();
    const grid = document.querySelector(".console-grid");
    expect(grid.style.getPropertyValue("--console-row-height")).toBe("200px");
    expect(grid.style.getPropertyValue("--console-workspace-height")).toBe("340px");
    fireEvent.click(screen.getByRole("button", { name: "Collapse Agent activity" }));
    fireEvent.click(screen.getByRole("button", { name: "Collapse Active Tokens" }));
    expect(grid.style.getPropertyValue("--console-row-height")).toBe("44px");
    expect(grid.style.getPropertyValue("--console-workspace-height")).toBe("340px");
    for (const name of ["Agent activity", "Active Tokens"]) {
      expect(screen.getByRole("region", { name })).toHaveAttribute("data-collapsed", "true");
    }
    expect(screen.getByTestId("one-agent")).toBeInTheDocument();
    expect(screen.getByLabelText("Persistent draft")).toBeInTheDocument();
    cleanup();
    media.compact = true;
    fixture();
    expect(document.querySelector(".console-grid").style.getPropertyValue("--console-workspace-height")).toBe("200px");
    media.compact = false;
    cleanup();
    localStorage.setItem("agentRun.console-height:/console-test/:Agent activity", "700");
    fixture();
    expect(document.querySelector(".console-grid").style.getPropertyValue("--console-workspace-height")).toBe("700px");
  });

  test("stacked Chat keeps a bounded working workspace around a tall embedded approval", () => {
    const css = readFileSync(join(process.cwd(), "src/agent-run/console.css"), "utf8");
    const stacked = css.slice(css.indexOf("@media (max-width: 1100px) {"), css.indexOf("/* Actor surfaces stay opaque"));
    const chat = stacked.match(/\.console-grid > \.console-chat \{([^}]*)\}/)?.[1] || "";
    expect(chat).toMatch(/(?:^|;)\s*height:\s*160px\s*;/);
    expect(chat).toMatch(/(?:^|;)\s*min-height:\s*160px\s*;/);
    expect(stacked).toContain("> .console-chat { order: 1; }");
    expect(chat).not.toMatch(/align-self:\s*start/);
  });

  test("stacked evidence retains its own useful height instead of collapsing to the shared row minimum", () => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(700);
    fixture();
    expect(document.querySelector(".console-grid").hasAttribute("data-seven-tracks")).toBe(false);
    const css = readFileSync(join(process.cwd(), "src/agent-run/console.css"), "utf8");
    expect(css).toContain(".console-grid > .console-collapsible { height: min(var(--console-panel-height, 600px), var(--console-row-height, 600px)); }");
    expect(css).toContain('.console-grid:not([data-seven-tracks]) > .console-collapsible:not([data-collapsed="true"]) { height: var(--console-panel-height, 600px); }');
    expect(css).toContain('.console-grid:not([data-seven-tracks]) > .console-collapsible[data-collapsed="true"] { height: 44px; }');
    expect(css).toContain('.console-collapsible > .console-panel-body { flex: 1 1 auto; min-height: 0; }');
    expect(css).toContain('.console-collapsible--collapsed { align-self: start; height: 44px; flex: 0 0 44px; }');
    // A collapsed desktop track is only 48px wide. Retaining the expanded vertical
    // title or count/badge row grows its min-content track and clips Expand.
    expect(css).toContain('.console-collapsible--collapsed > .console-label { padding: 0; border-bottom: 0; }');
    expect(css).toContain('.console-collapsible--collapsed > .console-label > .console-collapse { width: 44px; height: 44px; margin: 0; }');
    expect(css).toMatch(/\.console-collapsible--collapsed > \.console-label > \.console-label__title,\s*\.console-collapsible--collapsed > \.console-label > \.console-label__metadata \{ display: none; \}/);
    expect(css).toContain('.console-collapsible--collapsed > .console-height-resize { display: none; }');
    expect(css).toContain('.console-view .console-chat > .ca-slot > [data-flow="console"] { flex: 1 1 0; height: auto; min-height: 0; overflow: hidden; }');
    // The duplicated full prompt-chip list must not cover panel/Chapter controls or Send.
    expect(css).toContain('.console-view [data-flow="console"] .agentcol__dock > .agentcol__foot:has(.wtt__groups, .wtt__list) { display: none; }');
    // Consumers may supply classic ungrouped Chips (ai-control) instead of Poppy's grouped
    // Picker. Both duplicate the full prompt rail and both must be excluded from the dock.
    const actualAgent = fixture({ agent: <AgentColumn agent={{ name: "Flat-chip agent" }} chips={{ label: "Chapter prompts", items: [{ id: "one", text: "One prompt", onPick: vi.fn() }] }} composer={{ kind: "chat", onSubmit: vi.fn() }} panel={<button type="button">Chapter controls</button>} /> });
    const foot = document.querySelector('.agentcol__foot');
    expect(foot.matches(':has(.wtt__list)')).toBe(true);
    expect(foot.querySelector('.wtt__groups')).toBeNull();
    expect(css).toContain(':has(.wtt__groups, .wtt__list)');
    expect(actualAgent.onAsk).not.toHaveBeenCalled();
    actualAgent.result.unmount();
    const trace = screen.getByRole("region", { name: "Agent activity" });
    const tokens = screen.getByRole("region", { name: "Active Tokens" });
    fireEvent.click(screen.getByRole("button", { name: "Collapse Agent activity" }));
    fireEvent.click(screen.getByRole("button", { name: "Collapse Active Tokens" }));
    expect(document.querySelector(".console-grid").style.getPropertyValue("--console-row-height")).toBe("44px");
    for (const panel of [trace, tokens]) {
      expect(panel).toHaveAttribute("data-collapsed", "true");
      expect(panel.style.getPropertyValue("--console-panel-height")).toBe("420px");
    }
  });

  test("the diagram resizes vertically and evidence panels collapse without remounting Chat", () => {
    const f = fixture();
    const agent = screen.getByTestId("one-agent");
    const height = screen.getByRole("separator", { name: "Diagram height" });
    expect(screen.getByTestId("console-diagram-canvas").style.height).toBe("240px");
    fireEvent.keyDown(height, { key: "ArrowUp" });
    expect(height).toHaveAttribute("aria-valuenow", "200");
    fireEvent.keyDown(height, { key: "ArrowDown" });
    expect(height).toHaveAttribute("aria-valuenow", "240");
    fireEvent.keyDown(height, { key: "End" });
    expect(height).toHaveAttribute("aria-valuenow", "720");
    fireEvent.keyDown(height, { key: "Home" });
    expect(height).toHaveAttribute("aria-valuenow", "160");
    expect(screen.getByTestId("console-diagram-canvas")).toHaveStyle({ height: "160px" });
    fireEvent.keyDown(height, { key: "ArrowUp" });
    expect(height).toHaveAttribute("aria-valuenow", "160");
    height.setPointerCapture = vi.fn();
    fireEvent(height, new MouseEvent("pointerdown", { bubbles: true, button: 0, clientY: 500 }));
    fireEvent(window, new MouseEvent("pointermove", { bubbles: true, clientY: 640 }));
    fireEvent.pointerUp(window, { clientY: 640 });
    expect(height).toHaveAttribute("aria-valuenow", "300");
    expect(screen.getByTestId("console-diagram-canvas").style.height).toBe("300px");
    for (const [name, evidenceTestId] of [["Agent activity", "console-trace-1"], ["Active Tokens", `console-token-${tokensOf(hops)[0].idx}`]]) {
      const panel = screen.getByRole("region", { name });
      fireEvent.click(within(panel).getByRole("button", { name: `Collapse ${name}` }));
      expect(panel).toHaveAttribute("data-collapsed", "true");
      expect(within(panel).queryByTestId(evidenceTestId)).toBeNull();
      expect(screen.getByRole("separator", { name: "Resize Agent activity and Token chain" })).toHaveAttribute("aria-disabled", "true");
      expect(screen.getByTestId("one-agent")).toBe(agent);
    }
    for (const name of ["Agent activity", "Active Tokens"]) fireEvent.click(within(screen.getByRole("region", { name })).getByRole("button", { name: `Expand ${name}` }));
    expect(screen.getByRole("separator", { name: "Resize Agent activity and Token chain" })).toBeTruthy();
    expect(screen.getByTestId("one-agent")).toBe(agent);
    expect(f.onAsk).not.toHaveBeenCalled();
    expect(f.stepForward).not.toHaveBeenCalled();
  });

  test("a saved width is bounded and a drag never sends or expands evidence", () => {
    localStorage.setItem("agentRun.console-widths:/console-test/", JSON.stringify({ chat: 99999, trace: -4, tokens: null }));
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(function () { return this.classList.contains("console-grid") ? 1400 : 0; });
    const f = fixture();
    const chat = screen.getByRole("separator", { name: "Resize Chat and Agent activity" });
    expect(Number(chat.getAttribute("aria-valuenow")) + 260 + 220 + 220 + 36).toBeLessThanOrEqual(1400);
    chat.setPointerCapture = vi.fn();
    fireEvent(chat, new MouseEvent("pointerdown", { bubbles: true, button: 0, clientX: 100 })); // jsdom's PointerEvent omits button.
    fireEvent(window, new MouseEvent("pointermove", { bubbles: true, clientX: 40 }));
    fireEvent.pointerUp(window, { pointerId: 1 });
    expect(JSON.parse(localStorage.getItem("agentRun.console-widths:/console-test/")).chat).toBe(604);
    expect(f.onAsk).not.toHaveBeenCalled();
  });

  test("an unsaved default Chat starts each keyboard step at its narrow track and can reach the maximum", () => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(function () { return this.classList.contains("console-grid") ? 1400 : 0; });
    const f = fixture();
    const chat = screen.getByRole("separator", { name: "Resize Chat and Agent activity" });
    expect(chat).toHaveAttribute("aria-valuenow", "240");
    fireEvent.keyDown(chat, { key: "ArrowLeft" });
    expect(JSON.parse(localStorage.getItem("agentRun.console-widths:/console-test/")).chat).toBe(240);
    expect(chat).toHaveAttribute("aria-valuenow", "240");
    fireEvent.doubleClick(chat);
    fireEvent.keyDown(chat, { key: "End" });
    expect(chat).toHaveAttribute("aria-valuenow", "664");
    // End expands the narrow default Chat to its maximum without changing the prompt rail.
    expect(JSON.parse(localStorage.getItem("agentRun.console-widths:/console-test/")).chat).toBe(664);
    expect(f.onAsk).not.toHaveBeenCalled();
  });

  test("an unsaved narrow Chat starts its drag at the default track, not its maximum", () => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(function () { return this.classList.contains("console-grid") ? 1400 : 0; });
    const realComputedStyle = window.getComputedStyle.bind(window);
    vi.spyOn(window, "getComputedStyle").mockImplementation((element, ...args) => {
      const styles = realComputedStyle(element, ...args);
      return element.classList.contains("console-grid") ? new Proxy(styles, { get: (target, property) => property === "gridTemplateColumns" ? "260px 12px 240px 12px 432px 12px 432px" : Reflect.get(target, property, target) }) : styles;
    });
    const f = fixture();
    const chat = screen.getByRole("separator", { name: "Resize Chat and Agent activity" });
    expect(chat).toHaveAttribute("aria-valuenow", "240");
    expect(chat).toHaveAttribute("aria-valuemax", "664");
    chat.setPointerCapture = vi.fn();
    fireEvent(chat, new MouseEvent("pointerdown", { bubbles: true, button: 0, clientX: 100 }));
    fireEvent(window, new MouseEvent("pointermove", { bubbles: true, clientX: 160 }));
    fireEvent.pointerUp(window);
    expect(JSON.parse(localStorage.getItem("agentRun.console-widths:/console-test/")).chat).toBe(300);
    expect(chat).toHaveAttribute("aria-valuenow", "300");
    expect(f.onAsk).not.toHaveBeenCalled();
  });
});

describe("29.4-29.7: run-backed diagram, prompts, trace, tokens and Step", () => {
  test("the steps switch is off by default, remembers an explicit choice, and chips share selection with the line labels", () => {
    const { result, ...props } = fixture({ run: fixtureRun({ hops: hops.map((hop) => ({ ...hop, caption: hop.n === 1 ? "Ask the agent" : "Sign-in refused" })) }) });
    const toggle = () => screen.getByRole("switch", { name: "Show steps and API calls" });
    expect(toggle()).not.toBeChecked();
    expect(screen.queryByTestId("console-step-strip")).toBeNull();
    fireEvent.click(toggle());
    expect(screen.getByTestId("console-diagram-canvas").compareDocumentPosition(screen.getByTestId("console-step-strip")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(localStorage.getItem("console-steps:/console-test/")).toBe("true");
    expect(screen.getAllByRole("button", { name: /Step [12]:/ })).toHaveLength(2);
    const done = screen.getByRole("button", { name: /Step 1: Ask the agent, ✓ done/ });
    const refused = screen.getByRole("button", { name: /Step 2: Sign-in refused, ✕ refused/ });
    expect(done).toHaveTextContent("✓ done");
    expect(refused).toHaveTextContent("✕ refused");
    expect(refused).not.toHaveTextContent("No API call");
    fireEvent.click(done);
    expect(props.run.onSelect).toHaveBeenCalledWith(1);
    fireEvent.click(toggle());
    expect(screen.queryByTestId("console-step-strip")).toBeNull();
    expect(localStorage.getItem("console-steps:/console-test/")).toBe("false");
    result.unmount();
    render(<ConsoleViews {...props} />);
    expect(toggle()).not.toBeChecked();
    fireEvent.click(toggle());
    props.layoutProps.onStartOver();
    expect(toggle()).toBeChecked();
    result.unmount();
  });

  test("without a saved choice Start over and mode changes remain off; a saved true survives remount and resets", () => {
    const { result, ...props } = fixture({ run: { hops: [], shown: [], live: { shown: [], done: true }, mode: "mock", runKey: "idle" } });
    const toggle = () => screen.getByRole("switch", { name: "Show steps and API calls" });
    expect(toggle()).not.toBeChecked();
    result.rerender(<ConsoleViews {...props} run={{ ...props.run, mode: "real", runKey: "changed" }} />);
    expect(toggle()).not.toBeChecked();
    fireEvent.click(toggle());
    expect(screen.getByText("Steps appear here when the run reports them.")).toBeInTheDocument();
    props.layoutProps.onStartOver();
    expect(toggle()).toBeChecked();
    result.unmount();
    render(<ConsoleViews {...props} run={{ ...props.run, mode: "mock" }} />);
    expect(toggle()).toBeChecked();
  });

  test("a stubbed Real hop uses its recorded compact API line, redacts its authorization and keeps held/working status", () => {
    const real = [
      { n: 1, from: "agent", to: "mcp", caption: "Call the tool", title: "Ask the banking tool", verdict: "held", request: "POST https://mcp.example/mcp?access_token=synthetic-token\nAuthorization: Bearer synthetic-credential\n\n{\"method\":\"tools/call\"}" },
      { n: 2, from: "mcp", to: "agent", caption: "Working", title: "The tool is running", request: { method: "POST", url: "https://mcp.example/mcp" }, verdict: "running" },
    ];
    fixture({ run: fixtureRun({ hops: real, shown: real, live: { shown: real, done: false, playing: false }, mode: "real" }) });
    fireEvent.click(screen.getByRole("switch", { name: "Show steps and API calls" }));
    const held = screen.getByRole("button", { name: /Step 1: Ask the banking tool, ◷ held/ });
    expect(held).toHaveTextContent("POST /mcp?access_token=synthetic-token");
    expect(held).toHaveAttribute("title", expect.stringContaining("Authorization: <hidden>"));
    expect(held).not.toHaveTextContent("synthetic-credential");
    expect(screen.getByRole("button", { name: /Step 2: The tool is running, … working/ })).toHaveTextContent("POST /mcp");
    expect(screen.getByTestId("console-progress-status")).toHaveTextContent("Overall run: In progress");
    expect(screen.getByTestId("console-progress-status")).toHaveTextContent("Step 2 of 2");
    expect(runProgress({ hops: real, shown: real })).toMatchObject({ state: "running", operation: "The tool is running", position: 2, total: 2 });
  });

  test("a hop without a request line has no invented API row or placeholder", () => {
    const withoutRequest = [{ n: 1, from: "agent", to: "browser", title: "Answer in chat", caption: "Answer", verdict: "ok" }];
    fixture({ run: fixtureRun({ hops: withoutRequest, shown: withoutRequest }) });
    fireEvent.click(screen.getByRole("switch", { name: "Show steps and API calls" }));
    const chip = screen.getByRole("button", { name: /Step 1: Answer in chat/ });
    expect(chip.querySelector(".console-step-chip__api")).toBeNull();
    expect(chip).not.toHaveTextContent(/No API call|No recorded request/);
  });

  test("a narrow Console uses a compact two-column React Flow layout with revealed step labels", () => {
    media.compact = true;
    const fourActors = hops.map((hop, n) => ({ ...hop, n: n + 1, kind: "prompt", verdict: "ok" })).concat([
      { n: 3, from: "idp", to: "browser", kind: "par", verdict: "ok", title: "Return" },
      { n: 4, from: "browser", to: "api", kind: "poppy-session-call", verdict: "ok", title: "Call" },
    ]);
    fixture({ run: { hops: fourActors, shown: fourActors, live: { shown: fourActors, done: true, playing: false }, JsonView: Json, mode: "mock" } });
    expect(screen.getByTestId("topology-canvas")).toHaveAttribute("data-compact", "true");
    expect(screen.getAllByTestId(/dk-label-h/)).toHaveLength(4);
    expect(screen.getByTestId("dk-label-h4")).toHaveTextContent("Signed call");
    expect(screen.getByTestId("console-nodes")).toHaveTextContent("browser:0,0");
    expect(screen.getByTestId("console-nodes")).toHaveTextContent("agent:200,0");
    expect(screen.getByTestId("console-nodes")).toHaveTextContent("idp:200,60");
    expect(screen.getByTestId("console-nodes")).toHaveTextContent("api:0,60");
  });

  test("inline Trace keeps request and response independently disclosed; its pop-out keeps full evidence", () => {
    const f = fixture();
    const entry = screen.getByTestId("console-trace-1");
    fireEvent.click(within(entry).getByRole("button", { name: "Expand step 1", exact: true }));
    const request = within(entry).getByRole("button", { name: "Request", exact: true });
    const response = within(entry).getByRole("button", { name: "Response", exact: true });
    expect(request).toHaveAttribute("aria-expanded", "false");
    expect(response).toHaveAttribute("aria-expanded", "false");
    expect(within(entry).queryByLabelText("Step 1 request", { exact: true })).toBeNull();
    fireEvent.click(request);
    expect(request).toHaveAttribute("aria-expanded", "true");
    expect(within(entry).getByLabelText("Step 1 request", { exact: true })).toBeTruthy();
    expect(response).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(response);
    expect(request).toHaveAttribute("aria-expanded", "false");
    expect(within(entry).getByLabelText("Step 1 response", { exact: true })).toBeTruthy();
    expect(f.onAsk).not.toHaveBeenCalled();
    fireEvent.click(within(entry).getByRole("button", { name: "Pop out step 1", exact: true }));
    const modal = screen.getByRole("dialog");
    expect(within(modal).getByLabelText("Step 1 request", { exact: true })).toBeTruthy();
    expect(within(modal).getByLabelText("Step 1 response", { exact: true })).toBeTruthy();
    expect(within(modal).getByRole("button", { name: "Next step" })).toBeTruthy();
    fireEvent.keyDown(modal, { key: "Escape" });
    expect(within(entry).getByRole("button", { name: "Response", exact: true })).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(screen.getByRole("button", { name: "Show details" }));
    fireEvent.click(screen.getByRole("button", { name: "Console view" }));
    expect(within(entry).getByRole("button", { name: "Response", exact: true })).toHaveAttribute("aria-expanded", "true");
    f.result.rerender(<ConsoleViews {...f} run={{ ...f.run, runKey: "run-two" }} />);
    expect(screen.queryByTestId("step-detail")).toBeNull();
  });

  test("future step routes are dim and not labelled; the refuser and its exact policy reason are named", () => {
    const g = topologyForConsole(hops, [hops[0]]);
    expect(g.edges.map((e) => e.id)).toEqual(["h1", "h2"]);
    expect(g.edges[0].revealed).toBe(true);
    expect(g.edges[1].revealed).toBe(false);
    const f = fixture();
    expect(screen.getByTestId("console-refusal").textContent).toContain("Order access policy");
    expect(screen.getByTestId("console-refusal").textContent).toContain("audience not allowed");
    expect(screen.getByTestId("console-nodes").textContent).toMatch(/idp:\d+,\d+:deny:[^,]*:refused/);
    expect(f.onAsk).not.toHaveBeenCalled();
  });

  test.each([
    ["a bare node", <button type="button" key="extra">Only one lab extra</button>],
    ["node and sheet", { node: <button type="button">Only one lab extra</button>, sheet: <button type="button">Only one sheet extra</button> }],
  ])("Console composes a lab's %s header extra once in the bar and phone sheet", async (_label, extra) => {
    fixture({ shellBar: { brand: { mark: "CT", name: "Console test" }, extra } });
    const barExtra = screen.getByRole("button", { name: "Only one lab extra" });
    expect(barExtra.parentElement.querySelectorAll('[data-testid="extra-view-switch"]').length).toBeGreaterThan(0);
    expect(screen.queryAllByRole("button", { name: "Only one lab extra" })).toHaveLength(1);
    fireEvent.click(screen.getByTestId("menu-button"));
    const sheet = screen.getByTestId("menu-sheet");
    // ConsumerViews deliberately gives a bare node no mobile-sheet copy; { node, sheet } supplies both.
    expect(within(sheet).getAllByRole("button", { name: _label === "a bare node" ? "Show details" : "Only one sheet extra" })).toHaveLength(1);
    expect(within(sheet).getAllByRole("button", { name: "Show details" })).toHaveLength(1);
    expect(document.querySelectorAll('[data-testid="shell-bar"]')).toHaveLength(1);
  });

  test("a new React Flow fit callback does not undo a visitor's positions after a completed route fit", async () => {
    const firstFit = vi.fn(() => Promise.resolve(true));
    const nextFit = vi.fn(() => Promise.resolve(true));
    const props = { graphKey: "pair|1,2|1|0,0 240,0", remeasure: vi.fn(), nodeIds: "browser\0agent" };
    const f = render(<ConsoleRouteFit {...props} fit={firstFit} />);
    await waitFor(() => expect(firstFit).toHaveBeenCalledOnce());
    // Let the transaction commit before React Flow replaces its object after an ordinary node-store update.
    await new Promise(requestAnimationFrame);
    f.rerender(<ConsoleRouteFit {...props} fit={nextFit} remeasure={vi.fn()} />);
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    expect(nextFit).not.toHaveBeenCalled();
  });

  test("a later future hop on the same actor pair invalidates an already completed route fit", async () => {
    const fit = vi.fn(() => Promise.resolve(true));
    const remeasure = vi.fn();
    const f = render(<ConsoleRouteFit graphKey="pair|1,2|1|0,0 240,0" fit={fit} remeasure={remeasure} nodeIds={"browser\0agent"} />);
    await waitFor(() => expect(fit).toHaveBeenCalledOnce());
    f.rerender(<ConsoleRouteFit graphKey="pair|1,2|1|0,0 240,0" fit={fit} remeasure={remeasure} nodeIds={"browser\0agent"} />);
    await new Promise(requestAnimationFrame);
    expect(fit).toHaveBeenCalledOnce();
    // The cast, revealed hop and node geometry are unchanged; the ordered future route has gained hop 3.
    f.rerender(<ConsoleRouteFit graphKey="pair|1,2,3|1|0,0 240,0" fit={fit} remeasure={remeasure} nodeIds={"browser\0agent"} />);
    await waitFor(() => expect(fit).toHaveBeenCalledTimes(2));
    expect(remeasure).toHaveBeenCalledWith(["browser", "agent"]);
  });

  test("a decision-only refusal keeps its terminal position and denominator consistent", () => {
    const done = [1, 2].map((n) => ({ n, from: "app", to: "as1", title: `Recorded ${n}`, verdict: "ok" }));
    fixture({ run: fixtureRun({ hops: done, shown: done, decision: "DENY" }) });
    expect(screen.getByTestId("console-progress-status")).toHaveTextContent("Run stopped at step 2 of 2 · Refused");
    expect(screen.getByTestId("console-progress-status")).not.toHaveTextContent("step 2 of 1");
  });

  test("the steps switch is separate from Reset and is a supplied-fit reservation", async () => {
    fixture();
    const steps = screen.getByRole("switch", { name: "Show steps and API calls" }).closest("label");
    expect(steps).toHaveClass("console-steps__toggle");
    const css = readFileSync(join(process.cwd(), "src/agent-run/console.css"), "utf8");
    expect(css).toMatch(/\.console-diagram__header \{[^}]*right: 12px; bottom: 16px;/);
    expect(css).not.toMatch(/\.console-diagram__header \{[^}]*top: 10px;/);
    const source = readFileSync(join(process.cwd(), "src/agent-run/TopologyView.jsx"), "utf8");
    expect(source).toContain('querySelectorAll(".console-steps__toggle")');
    const parent = screen.getByTestId("console-diagram-canvas").parentElement;
    const root = screen.getByTestId("topology-canvas");
    Object.defineProperties(root, { clientWidth: { value: 900 }, clientHeight: { value: 240 } });
    root.getBoundingClientRect = () => ({ left: 0, top: 0 });
    steps.getBoundingClientRect = () => ({ left: 760, top: 200, width: 130, height: 28 });
    const node = document.createElement("div"); node.className = "react-flow__node";
    node.getBoundingClientRect = () => ({ left: 740, top: 198, width: 190, height: 70 });
    root.append(node);
    const flow = { getViewport: () => ({ x: 0, y: 0, zoom: 1 }), setViewport: vi.fn(() => Promise.resolve(true)) };
    expect(await compactSuppliedGraph(flow, root)).toBe(true);
    const viewport = flow.setViewport.mock.calls[0][0];
    expect(198 * viewport.zoom + viewport.y + 70 * viewport.zoom <= 200 || viewport.x > 0).toBe(true);
    node.remove();
    expect(parent).toBeTruthy();
  });

  test("an adapter refusal after a trailing self-hop anchors its count to the last reached request step", () => {
    const self = { n: 3, from: "gateway", to: "gateway", verdict: "ok" };
    const hops = [{ n: 1, from: "app", to: "idp", verdict: "ok" }, { n: 2, from: "idp", to: "app", verdict: "ok" }, self];
    expect(runProgress({ hops, shown: hops, decision: "DENY" })).toMatchObject({ state: "refused", stateLabel: "Refused", position: 2, total: 2, status: "Run stopped at step 2 of 2" });
    fixture({ run: fixtureRun({ hops, shown: hops, decision: "DENY" }) });
    expect(screen.getByTestId("console-progress-status")).toHaveTextContent("Run stopped at step 2 of 2 · Refused");
    expect(screen.getByTestId("console-progress-status")).not.toHaveTextContent("step 3 of 2");
  });

  test("a generic route fit checks every visible overlay, not only the legend", async () => {
    const root = document.createElement("div");
    Object.defineProperties(root, { clientWidth: { value: 500 }, clientHeight: { value: 240 } });
    root.getBoundingClientRect = () => ({ left: 0, top: 0 });
    const node = document.createElement("div"); node.className = "react-flow__node";
    node.getBoundingClientRect = () => ({ left: 0, top: 0, width: 500, height: 240 }); root.append(node);
    const control = document.createElement("button"); control.className = "react-flow__controls";
    control.getBoundingClientRect = () => ({ left: 180, top: 110, width: 30, height: 60 }); root.append(control);
    const flow = { getViewport: () => ({ x: 0, y: 0, zoom: 1 }), setViewport: vi.fn(() => Promise.resolve(true)) };
    const { fits } = routeViewport(flow, root, [{ x: 190, y: -40, width: 190, height: 210 }], { minZoom: 13 / 14, controls: [control.getBoundingClientRect()] });
    expect(fits).toBe(false);
    control.remove(); root.remove();
  });

  test("Reset positions explicitly refits routes after a drag rather than resetting the fitted viewport again", async () => {
    const writes = [];
    rf.setViewport.mockImplementation((next) => { writes.push(next); return Promise.resolve(true); });
    fixture({ graph: { nodes: [{ id: "agent" }], edges: [] }, run: { hops: [], shown: [], live: { shown: [], done: true, playing: false } } });
    const root = screen.getByTestId("topology-canvas");
    Object.defineProperties(root, { clientWidth: { value: 400 }, clientHeight: { value: 240 } });
    root.getBoundingClientRect = () => ({ left: 0, top: 0 });
    const node = document.createElement("div"); node.className = "react-flow__node";
    node.getBoundingClientRect = () => ({ left: writes.at(-1)?.x || 0, top: 100, width: 190, height: 70 }); root.append(node);
    await waitFor(() => expect(writes.length).toBeGreaterThan(0));
    const before = writes.length;
    fireEvent.click(screen.getByRole("button", { name: "Reset positions" }));
    await waitFor(() => expect(writes.length).toBeGreaterThan(before));
    expect(writes.at(-1)).not.toMatchObject({ padding: expect.anything() });
    expect(root.dataset.fit).toBe("true");
    node.remove();
  });

  test("automatic fitting waits for a stale short route to be replaced by the full detour", async () => {
    const root = document.createElement("div");
    Object.defineProperties(root, { clientWidth: { value: 1510 }, clientHeight: { value: 250 } });
    root.getBoundingClientRect = () => ({ left: 0, top: 0 });
    document.body.append(root);
    const route = document.createElementNS("http://www.w3.org/2000/svg", "path");
    route.setAttribute("class", "react-flow__edge-path");
    route.getBBox = vi.fn(() => ({ x: 220, y: 103, width: 240, height: 44 }));
    root.append(route);
    rf.getNodes = () => [0, 1].map((x) => ({ position: { x: x * 240, y: 103 }, measured: { width: 150, height: 44 } }));
    const pending = fitConsoleRoutes(rf, root, { expectedPaths: 1 });
    // A first sample is not enough to fit; only replace geometry once it has been observed.
    for (let i = 0; i < 3 && route.getBBox.mock.calls.length === 0; i += 1) await new Promise(requestAnimationFrame);
    expect(route.getBBox).toHaveBeenCalled();
    expect(rf.setViewport).not.toHaveBeenCalled();
    route.getBBox = vi.fn(() => ({ x: 220, y: -135, width: 440, height: 326 }));
    await waitFor(() => expect(rf.setViewport).toHaveBeenCalled());
    expect(await pending).toBe(true);
    const viewport = rf.setViewport.mock.calls[0][0];
    expect(-135 * viewport.zoom + viewport.y).toBeGreaterThanOrEqual(0);
    // Standalone geometry has no owning canvas transaction; that owner alone exposes data-fit.
    expect(root.dataset.fit).toBeUndefined();
  });

  test("Reset positions supersedes a pending supplied-graph fit and only the current fit marks success", async () => {
    const writes = [];
    let viewport = { x: 0, y: 0, zoom: 1 };
    rf.getViewport = () => viewport;
    rf.setViewport.mockImplementation((next) => new Promise((resolve) => {
      writes.push(() => { viewport = next; resolve(true); });
    }));
    fixture({ graph: { nodes: [{ id: "agent", label: "Travel agent" }], edges: [] }, run: { hops: [], shown: [], live: { shown: [], done: true, playing: false } } });
    const root = screen.getByTestId("topology-canvas");
    Object.defineProperties(root, { clientWidth: { value: 400 }, clientHeight: { value: 240 } });
    root.getBoundingClientRect = () => ({ left: 0, top: 0 });
    const node = document.createElement("div");
    node.className = "react-flow__node";
    node.getBoundingClientRect = () => ({ left: 0, top: 0, width: 190, height: 56 });
    root.append(node);
    await waitFor(() => expect(writes).toHaveLength(1));
    node.getBoundingClientRect = () => ({ left: 0, top: 0, width: 260, height: 56 });
    fireEvent.click(screen.getByRole("button", { name: "Reset positions" }));
    await waitFor(() => expect(writes).toHaveLength(2));
    // Finish the initial fit after Reset has invalidated it, but before Reset's own
    // viewport write resolves. Only the newer transaction may restore data-fit=true.
    await act(async () => { writes[0](); });
    expect(viewport.x).toBe(105);
    expect(root.dataset.fit).toBe("false");
    await act(async () => { writes[1](); });
    expect(viewport.x).toBe(70);
    await waitFor(() => expect(root.dataset.fit).toBe("true"));
  });

  test("an unfittable supplied landscape cannot claim a successful phone fit", async () => {
    const root = document.createElement("div");
    Object.defineProperties(root, { clientWidth: { value: 313 }, clientHeight: { value: 360 } });
    root.getBoundingClientRect = () => ({ left: 0, top: 0 });
    for (const [x, y] of [[0, 220], [520, 0], [520, 440], [1040, 440]]) {
      const node = document.createElement("div"); node.className = "react-flow__node";
      node.getBoundingClientRect = () => ({ left: x, top: y, width: 150, height: 87 }); root.append(node);
    }
    const name = document.createElement("span");
    Object.defineProperty(name, "className", { value: "tp-node__name" });
    root.querySelector(".react-flow__node").append(name);
    const computedStyle = window.getComputedStyle;
    vi.spyOn(window, "getComputedStyle").mockImplementation(function (...args) { return args[0] === name ? { fontSize: "12px" } : computedStyle.apply(this, args); });
    expect(await compactSuppliedGraph({ getViewport: () => ({ x: 0, y: 0, zoom: 1 }), setViewport: vi.fn(() => Promise.resolve(true)) }, root)).toBe(false);
    expect(root.dataset.fit).not.toBe("true");
    root.remove();
  });

  const suppliedCanvas = (height) => {
    const root = document.createElement("div");
    Object.defineProperties(root, { clientWidth: { value: 1700 }, clientHeight: { value: height } });
    root.getBoundingClientRect = () => ({ left: 0, top: 0 });
    for (const x of [0, 600]) {
      const node = document.createElement("div"); node.className = "react-flow__node";
      node.getBoundingClientRect = () => ({ left: x, top: 0, width: 150, height: 60 }); root.append(node);
    }
    const route = document.createElementNS("http://www.w3.org/2000/svg", "path"); route.classList.add("react-flow__edge-path");
    route.getBBox = () => ({ x: 70, y: -90, width: 600, height: 90 }); root.append(route);
    return root;
  };
  const suppliedFit = async (root) => {
    const flow = { getViewport: () => ({ x: 0, y: 0, zoom: 1 }), setViewport: vi.fn(() => Promise.resolve(true)) };
    expect(await compactSuppliedGraph(flow, root)).toBe(true);
    return flow.setViewport.mock.calls[0][0];
  };

  test("a supplied graph's arcs above the actors are fitted inside the canvas", async () => {
    const viewport = await suppliedFit(suppliedCanvas(200));
    expect(-90 * viewport.zoom + viewport.y).toBeGreaterThanOrEqual(0);
    expect(60 * viewport.zoom + viewport.y).toBeLessThanOrEqual(200);
  });

  test("every supplied fit stays at 1:1: a taller canvas adds space, never 2x actors", async () => {
    const tall = suppliedCanvas(540);
    tall.dataset.maxZoom = "2"; // #1268's separately removed marker must not affect this standard.
    const viewport = await suppliedFit(tall);
    expect(viewport.zoom).toBe(1);
    expect(-90 * viewport.zoom + viewport.y).toBeGreaterThanOrEqual(0);
    expect(60 * viewport.zoom + viewport.y).toBeLessThanOrEqual(540);
  });

  test("three supplied actors and a long route caption fit beside an open legend without top clipping or collisions", async () => {
    const root = document.createElement("div");
    Object.defineProperties(root, { clientWidth: { value: 1200 }, clientHeight: { value: 240 } });
    root.getBoundingClientRect = () => ({ left: 0, top: 0 });
    for (const x of [0, 240, 480]) {
      const node = document.createElement("div"); node.className = "react-flow__node";
      node.getBoundingClientRect = () => ({ left: x + 60, top: 64, width: 190, height: 74 }); root.append(node);
    }
    const route = document.createElementNS("http://www.w3.org/2000/svg", "path"); route.classList.add("react-flow__edge-path");
    route.getBBox = () => ({ x: 0, y: -80, width: 670, height: 144 }); root.append(route);
    const label = document.createElement("div"); label.className = "dk-label";
    label.getBoundingClientRect = () => ({ left: 560, top: -80, width: 360, height: 36 }); root.append(label);
    const legend = document.createElement("details"); legend.open = true;
    legend.getBoundingClientRect = () => ({ left: 0, top: 0, width: 500, height: 64 });
    // jsdom has no layout: make the canvas's parent explicit for its sibling reservations.
    const parent = document.createElement("div"); parent.append(root, legend); document.body.append(parent);
    const flow = { getViewport: () => ({ x: 0, y: 0, zoom: 1 }), setViewport: vi.fn(() => Promise.resolve(true)) };
    expect(await compactSuppliedGraph(flow, root)).toBe(true);
    const viewport = flow.setViewport.mock.calls[0][0];
    expect(-80 * viewport.zoom + viewport.y).toBeGreaterThanOrEqual(0);
    expect(64 * viewport.zoom + viewport.y).toBeGreaterThanOrEqual(64);
    const bounds = [...root.querySelectorAll(".react-flow__node, .dk-label")].map((el) => {
      const b = el.getBoundingClientRect();
      return { left: b.left * viewport.zoom + viewport.x, right: (b.left + b.width) * viewport.zoom + viewport.x, top: b.top * viewport.zoom + viewport.y, bottom: (b.top + b.height) * viewport.zoom + viewport.y };
    });
    for (const b of bounds) {
      expect(b.left).toBeGreaterThanOrEqual(0); expect(b.right).toBeLessThanOrEqual(1200);
      expect(b.top).toBeGreaterThanOrEqual(0); expect(b.bottom).toBeLessThanOrEqual(240);
      expect(b.bottom <= 0 || b.top >= 64 || b.right <= 0 || b.left >= 500).toBe(true);
    }
    parent.remove(); legend.remove();
  });

  test("a tall supplied route caption reserves the compass space instead of clipping at the bottom", async () => {
    const root = document.createElement("div");
    Object.defineProperties(root, { clientWidth: { value: 1200 }, clientHeight: { value: 240 } });
    root.getBoundingClientRect = () => ({ left: 0, top: 0 });
    for (const [left, top, width, height, className] of [
      [100, 105, 180, 74, "react-flow__node"],
      [500, 105, 180, 74, "react-flow__node"],
      [900, 105, 180, 74, "react-flow__node"],
      [500, 175, 190, 68, "dk-label"],
      [100, 75, 190, 37, "dk-label"],
    ]) {
      const box = document.createElement("div"); box.className = className;
      box.getBoundingClientRect = () => ({ left, top, width, height }); root.append(box);
    }
    const route = document.createElementNS("http://www.w3.org/2000/svg", "path"); route.classList.add("react-flow__edge-path");
    route.getBBox = () => ({ x: 100, y: 50, width: 980, height: 115 }); root.append(route);
    const flow = { getViewport: () => ({ x: 0, y: 0, zoom: 1 }), setViewport: vi.fn(() => Promise.resolve(true)) };
    expect(await compactSuppliedGraph(flow, root)).toBe(true);
    const viewport = flow.setViewport.mock.calls[0][0];
    expect(243 * viewport.zoom + viewport.y).toBeLessThanOrEqual(240 - 28);
    root.remove();
  });

  test("a narrow phone reports an unresolved fit instead of centering one actor across both columns", async () => {
    const root = document.createElement("div");
    Object.defineProperties(root, { clientWidth: { value: 353 }, clientHeight: { value: 200 } });
    root.getBoundingClientRect = () => ({ left: 0, top: 0 });
    for (const [left, top, className] of [[0, 60, "react-flow__node"], [200, 60, "react-flow__node"], [80, 20, "dk-label"]]) {
      const box = document.createElement("div"); box.className = className;
      if (className === "dk-label") box.textContent = "A revealed caption";
      const name = document.createElement("span"); name.className = "tp-node__name"; name.textContent = "Actor"; name.style.fontSize = "14px";
      if (className === "react-flow__node") box.append(name);
      box.getBoundingClientRect = () => ({ left, top, width: className === "dk-label" ? 120 : 190, height: className === "dk-label" ? 26 : 70 });
      root.append(box);
    }
    const flow = { getViewport: () => ({ x: 0, y: 0, zoom: 1 }), setViewport: vi.fn(() => Promise.resolve(true)) };
    expect(await compactSuppliedGraph(flow, root, { shrink: true })).toBe(false);
    expect(root.dataset.fit).not.toBe("true");
    root.remove();
  });

  test("an unresolvable short canvas keeps readable text and reports no fit", async () => {
    const root = suppliedCanvas(40);
    const flow = { getViewport: () => ({ x: 0, y: 0, zoom: 1 }), setViewport: vi.fn(() => Promise.resolve(true)) };
    expect(await compactSuppliedGraph(flow, root, { shrink: true })).toBe(false);
    // No geometry-correct solution exists: even an explicit phone fallback is never a successful fit.
    const viewport = flow.setViewport.mock.calls[0][0];
    expect(viewport.zoom).toBeGreaterThanOrEqual(0.85);
  });

  test("a superseded supplied-graph fit cannot report success after its viewport write", async () => {
    const root = document.createElement("div");
    Object.defineProperties(root, { clientWidth: { value: 400 }, clientHeight: { value: 240 } });
    root.getBoundingClientRect = () => ({ left: 0, top: 0 });
    const node = document.createElement("div");
    node.className = "react-flow__node";
    node.getBoundingClientRect = () => ({ left: 0, top: 0, width: 190, height: 56 });
    root.append(node);
    let finish;
    const viewportWrite = new Promise((resolve) => { finish = resolve; });
    const flow = { getViewport: () => ({ x: 0, y: 0, zoom: 1 }), setViewport: vi.fn(() => viewportWrite) };
    let current = true;
    const staleFit = compactSuppliedGraph(flow, root, { isCurrent: () => current });
    current = false;
    finish(true);
    expect(await staleFit).toBe(false);
    expect(root.dataset.fit).not.toBe("true");
    root.remove();
  });

  test("a phone's minimum zoom keeps painted actor boxes and labels inside its own canvas", async () => {
    const root = document.createElement("div");
    Object.defineProperties(root, { clientWidth: { value: 400 }, clientHeight: { value: 360 } });
    root.getBoundingClientRect = () => ({ left: 0, top: 0 });
    const initial = { x: 40, y: -20, zoom: 1 };
    rf.getViewport = () => initial;
    // Screen rectangles are the graph boxes transformed by the current viewport. The route is
    // graph geometry; fitting must combine both in graph space, never add these coordinates raw.
    const boxes = [{ x: -20, y: 180, width: 120, height: 56 }, { x: 140, y: 180, width: 120, height: 56 }];
    for (const box of boxes) {
      const node = document.createElement("div"); node.className = "react-flow__node";
      node.getBoundingClientRect = () => ({ left: box.x * initial.zoom + initial.x, top: box.y * initial.zoom + initial.y, width: box.width * initial.zoom, height: box.height * initial.zoom }); root.append(node);
    }
    const route = document.createElementNS("http://www.w3.org/2000/svg", "path"); route.classList.add("react-flow__edge-path");
    route.getBBox = vi.fn(() => ({ x: 0, y: 0, width: 260, height: 210 })); root.append(route);
    expect(await fitConsoleRoutes(rf, root, { expectedPaths: 1, minZoom: 1 })).toBe(true);
    const viewport = rf.setViewport.mock.calls.at(-1)[0];
    expect(viewport.zoom).toBe(1);
    for (const box of [...boxes, { x: 0, y: 0, width: 260, height: 210 }]) {
      expect(box.x + viewport.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width + viewport.x).toBeLessThanOrEqual(400);
      expect(box.y + viewport.y).toBeGreaterThanOrEqual(0);
      expect(box.y + box.height + viewport.y).toBeLessThanOrEqual(360);
    }
  });

  test("route fitting includes zero-width and zero-height painted arrows in its bounds", async () => {
    const root = document.createElement("div");
    Object.defineProperties(root, { clientWidth: { value: 800 }, clientHeight: { value: 320 } });
    root.getBoundingClientRect = () => ({ left: 0, top: 0 });
    const node = document.createElement("div"); node.className = "react-flow__node";
    node.getBoundingClientRect = () => ({ left: 100, top: 120, width: 190, height: 70 }); root.append(node);
    const horizontal = document.createElementNS("http://www.w3.org/2000/svg", "path"); horizontal.classList.add("react-flow__edge-path");
    horizontal.getBBox = () => ({ x: 100, y: 152, width: 500, height: 0 }); root.append(horizontal);
    const vertical = document.createElementNS("http://www.w3.org/2000/svg", "path"); vertical.classList.add("react-flow__edge-path");
    vertical.getBBox = () => ({ x: 600, y: 20, width: 0, height: 250 }); root.append(vertical);
    const flow = { getViewport: () => ({ x: 0, y: 0, zoom: 1 }), setViewport: vi.fn(() => Promise.resolve(true)) };
    expect(await fitConsoleRoutes(flow, root, { expectedPaths: 2, minZoom: 1 })).toBe(true);
    const viewport = flow.setViewport.mock.calls.at(-1)[0];
    for (const route of [horizontal, vertical]) {
      const box = route.getBBox();
      expect(box.x + viewport.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width + viewport.x).toBeLessThanOrEqual(800);
      expect(box.y + viewport.y).toBeGreaterThanOrEqual(0);
      expect(box.y + box.height + viewport.y).toBeLessThanOrEqual(320);
    }
    root.remove();
  });

  test("compact fitting centers the full fractional graph bounds without discarding boundary pixels", async () => {
    const root = document.createElement("div");
    Object.defineProperties(root, { clientWidth: { value: 305 }, clientHeight: { value: 450 } });
    root.getBoundingClientRect = () => ({ left: 0, top: 0 });
    for (const [x, y, width] of [[0, 0, 120], [140, 0, 120], [0, 150, 120], [140, 150, 140.546875]]) {
      const node = document.createElement("div"); node.className = "react-flow__node";
      node.getBoundingClientRect = () => ({ left: x + 32, top: y + 122, width, height: 56 }); root.append(node);
    }
    const route = document.createElementNS("http://www.w3.org/2000/svg", "path"); route.classList.add("react-flow__edge-path");
    route.getBBox = vi.fn(() => ({ x: 0, y: 0, width: 280.546875, height: 206 })); root.append(route);
    expect(await fitConsoleRoutes(rf, root, { expectedPaths: 1, minZoom: 13 / 14, padding: 0.12 })).toBe(true);
    const viewport = rf.setViewport.mock.calls.at(-1)[0];
    expect(viewport.zoom).toBeLessThanOrEqual(1);
    expect(viewport.zoom).toBeGreaterThanOrEqual(13 / 14);
    // Preserve the library's centered proposal while keeping the 13px floor.
    expect(viewport).toEqual({ x: 23.568960849082146, y: 60.375101532463304, zoom: 0.9461201061352683 });
    for (const [x, y, width] of [[0, 0, 120], [140, 0, 120], [0, 150, 120], [140, 150, 140.546875]]) {
      expect(x * viewport.zoom + viewport.x).toBeGreaterThanOrEqual(0);
      expect((x + width) * viewport.zoom + viewport.x).toBeLessThanOrEqual(305);
      expect(y * viewport.zoom + viewport.y).toBeGreaterThanOrEqual(0);
      expect((y + 56) * viewport.zoom + viewport.y).toBeLessThanOrEqual(450);
    }
  });

  test("Details Topology fits a painted detour route above the node boxes instead of clipping it", async () => {
    const root = document.createElement("div");
    Object.defineProperties(root, { clientWidth: { value: 1510 }, clientHeight: { value: 250 } });
    root.getBoundingClientRect = () => ({ left: 0, top: 0 });
    const route = document.createElementNS("http://www.w3.org/2000/svg", "path");
    route.setAttribute("class", "react-flow__edge-path");
    route.getBBox = vi.fn(() => ({ x: 220, y: -35, width: 4040, height: 225 }));
    root.append(route);
    const setViewport = vi.fn(() => Promise.resolve(true));
    const fitted = await fitConsoleRoutes({ getViewport: () => ({ x: 0, y: 0, zoom: 1 }), setViewport,
      getNodes: () => [0, 1, 2, 3].map((x) => ({ position: { x: x * 240, y: 103 }, measured: { width: 150, height: 44 } })),
    }, root, { expectedPaths: 1 });
    expect(fitted).toBe(true);
    await waitFor(() => expect(setViewport).toHaveBeenCalledOnce());
    const viewport = setViewport.mock.calls[0][0];
    // Old node-only fitting leaves this arc at y=-48; the painted route must be wholly visible.
    expect(route.getBBox).toHaveBeenCalled();
    expect(-35 - 13).toBeLessThan(0);
    expect(viewport.zoom).toBeLessThan(0.4);
    for (const [x, y] of [[220, -35], [4260, -35], [220, 190], [4260, 190]]) {
      expect(x * viewport.zoom + viewport.x).toBeGreaterThanOrEqual(-0.01);
      expect(x * viewport.zoom + viewport.x).toBeLessThanOrEqual(1510.01);
      expect(y * viewport.zoom + viewport.y).toBeGreaterThanOrEqual(-0.01);
      expect(y * viewport.zoom + viewport.y).toBeLessThanOrEqual(250.01);
    }
  });

  test("phone fitting reserves the Reset control's rectangle instead of overlapping a fitted actor", async () => {
    const root = document.createElement("div");
    Object.defineProperties(root, { clientWidth: { value: 305 }, clientHeight: { value: 450 } });
    root.getBoundingClientRect = () => ({ left: 0, top: 0 });
    const nodes = [[0, 0, 120, 56], [200, 0, 140, 85], [0, 170, 120, 56], [200, 170, 140, 56]];
    const zoom = 0.795142;
    const translation = { x: 16, y: 122.625 };
    for (const [x, y, width, height] of nodes) {
      const node = document.createElement("div"); node.className = "react-flow__node";
      node.getBoundingClientRect = () => ({ left: x * zoom + translation.x, top: y * zoom + translation.y, width: width * zoom, height: height * zoom }); root.append(node);
    }
    const control = document.createElement("div"); control.className = "tp-reset-panel";
    control.getBoundingClientRect = () => ({ left: 186.5, top: 12, width: 106.5, height: 34 }); root.append(control);
    const route = document.createElementNS("http://www.w3.org/2000/svg", "path"); route.classList.add("react-flow__edge-path");
    route.getBBox = vi.fn(() => ({ x: 0, y: 0, width: 340, height: 255 })); root.append(route);
    const first = await fitConsoleRoutes(rf, root, { expectedPaths: 1, minZoom: 0.2 });
    const second = await fitConsoleRoutes(rf, root, { expectedPaths: 1, minZoom: 0.2 });
    expect(second, `first=${first} last=${JSON.stringify(rf.setViewport.mock.calls.at(-1)?.[0])}`).toBe(true);
    const viewport = rf.setViewport.mock.calls.at(-1)[0];
    const reserved = control.getBoundingClientRect();
    for (const [x, y, width, height] of nodes) {
      const box = { left: x * viewport.zoom + viewport.x, top: y * viewport.zoom + viewport.y, right: (x + width) * viewport.zoom + viewport.x, bottom: (y + height) * viewport.zoom + viewport.y };
      const overlapX = Math.max(0, Math.min(box.right, reserved.left + reserved.width) - Math.max(box.left, reserved.left));
      const overlapY = Math.max(0, Math.min(box.bottom, reserved.top + reserved.height) - Math.max(box.top, reserved.top));
      expect(overlapX * overlapY).toBe(0);
    }
    root.remove();
  });

  test("short fitting reserves Reset's fixed screen rectangle without changing ordinary padded bounds", async () => {
    const root = document.createElement("div");
    Object.defineProperties(root, { clientWidth: { value: 305 }, clientHeight: { value: 160 } });
    root.getBoundingClientRect = () => ({ left: 0, top: 0 });
    const nodes = [[0, 0, 120, 56], [200, 0, 140, 85], [0, 170, 120, 56], [200, 170, 140, 56]];
    const zoom = 0.795142, translation = { x: 16, y: 122.625 };
    for (const [x, y, width, height] of nodes) {
      const node = document.createElement("div"); node.className = "react-flow__node";
      node.getBoundingClientRect = () => ({ left: x * zoom + translation.x, top: y * zoom + translation.y, width: width * zoom, height: height * zoom }); root.append(node);
    }
    const control = document.createElement("div"); control.className = "tp-reset-panel";
    control.getBoundingClientRect = () => ({ left: 186.5, top: 19, width: 106.5, height: 27 }); root.append(control);
    const route = document.createElementNS("http://www.w3.org/2000/svg", "path"); route.classList.add("react-flow__edge-path");
    route.getBBox = vi.fn(() => ({ x: 0, y: 0, width: 340, height: 255 })); root.append(route);
    expect(await fitConsoleRoutes(rf, root, { expectedPaths: 1 })).toBe(true);
    const viewport = rf.setViewport.mock.calls.at(-1)[0];
    for (const [x, y, width, height] of nodes) {
      const box = { left: x * viewport.zoom + viewport.x, top: y * viewport.zoom + viewport.y, right: (x + width) * viewport.zoom + viewport.x, bottom: (y + height) * viewport.zoom + viewport.y };
      const overlapX = Math.max(0, Math.min(box.right, 293) - Math.max(box.left, 186.5));
      const overlapY = Math.max(0, Math.min(box.bottom, 46) - Math.max(box.top, 19));
      expect(overlapX * overlapY).toBe(0);
      expect(box.left).toBeGreaterThanOrEqual(0);
      expect(box.right).toBeLessThanOrEqual(305);
      expect(box.top).toBeGreaterThanOrEqual(0);
      expect(box.bottom).toBeLessThanOrEqual(160);
    }
    control.remove();
    expect(await fitConsoleRoutes(rf, root, { expectedPaths: 1 })).toBe(true);
    root.remove();
  });

  test("a supported short Console canvas still fits every painted actor and route", async () => {
    const root = document.createElement("div");
    Object.defineProperties(root, { clientWidth: { value: 400 }, clientHeight: { value: 160 } });
    root.getBoundingClientRect = () => ({ left: 0, top: 0 });
    for (const [x, y, width] of [[-20, 0, 120], [140, 0, 120], [-20, 150, 120], [140, 150, 140]]) {
      const node = document.createElement("div"); node.className = "react-flow__node";
      node.getBoundingClientRect = () => ({ left: x, top: y, width, height: 56 }); root.append(node);
    }
    const route = document.createElementNS("http://www.w3.org/2000/svg", "path"); route.classList.add("react-flow__edge-path");
    route.getBBox = vi.fn(() => ({ x: -20, y: 0, width: 300, height: 206 })); root.append(route);
    expect(await fitConsoleRoutes(rf, root, { expectedPaths: 1, minZoom: 0.2 })).toBe(true);
    const viewport = rf.setViewport.mock.calls.at(-1)[0];
    expect(viewport.zoom).toBeLessThan(0.85);
    for (const box of [{ x: -20, y: 0, width: 300, height: 206 }]) {
      expect(box.x * viewport.zoom + viewport.x).toBeGreaterThanOrEqual(0);
      expect(box.y * viewport.zoom + viewport.y).toBeGreaterThanOrEqual(0);
      expect((box.x + box.width) * viewport.zoom + viewport.x).toBeLessThanOrEqual(400.01);
      expect((box.y + box.height) * viewport.zoom + viewport.y).toBeLessThanOrEqual(160.01);
    }
  });

  test("mixed prompt categories keep uncategorized lab prompts visible without inventing a category", () => {
    const f = fixture({ prompts: [prompts[0], prompts[2], { id: "custom", text: "Try a custom request" }] });
    const panel = screen.getByRole("region", { name: "Preset prompts" });
    const groups = within(panel).getAllByRole("group");
    expect(within(groups[0]).getByRole("button", { name: "Try a custom request" })).toBeTruthy();
    expect(within(panel).getByRole("group", { name: "Prompts" })).toBe(groups[0]);
    expect(within(panel).queryByRole("option", { name: "Other prompts" })).toBeNull();
    fireEvent.change(within(panel).getByLabelText("Category"), { target: { value: "Stopping cases" } });
    expect(within(panel).getByRole("button", { name: prompts[2].text })).toBeTruthy();
    fireEvent.click(within(groups[0]).getByRole("button", { name: "Try a custom request" }));
    expect(f.onFill).not.toHaveBeenCalled();
    expect(f.onAsk).not.toHaveBeenCalled();
    expect(screen.getByTestId(`console-prompt-custom`)).toHaveAttribute("aria-disabled", "true");
  });

  test("used presets retain a subtle stateful highlight, including while busy, and remain rerunnable", () => {
    const f = fixture({ usedPrompts: ["  where is   my ORDER?  "] });
    const order = screen.getByRole("button", { name: "Where is my order? (used)" });
    expect(order).toHaveAttribute("aria-pressed", "true");
    expect(order).toHaveClass("console-prompt--used");
    expect(order).toHaveAttribute("title", "Already used — run again");
    expect(screen.getByTestId("console-prompt-unknown")).toHaveAttribute("aria-pressed", "false");
    f.result.rerender(<ConsoleViews {...f} busy />);
    expect(order).toHaveAttribute("aria-pressed", "true");
    expect(order).toHaveClass("console-prompt--used");
    f.result.rerender(<ConsoleViews {...f} />);
    fireEvent.click(order);
    expect(f.onFill).not.toHaveBeenCalled();
    expect(f.onAsk).not.toHaveBeenCalled();
    expect(readFileSync(join(process.cwd(), "src/agent-run/console.css"), "utf8")).toContain('.console-prompt[aria-pressed="true"]');
  });

  test("full Trace pop-out request and response stay fully rendered", () => {
    fixture();
    fireEvent.click(within(screen.getByTestId("console-trace-1")).getByRole("button", { name: "Pop out step 1", exact: true }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByRole("heading", { name: "Request", exact: true })).toBeTruthy();
    expect(within(dialog).getByLabelText("Step 1 request", { exact: true })).toBeTruthy();
    expect(within(dialog).getByRole("button", { name: "Next step" })).toBeTruthy();
    expect(within(dialog).getByRole("button", { name: "RFC info", exact: true })).toBeTruthy();
  });

  test("future tokens, Trace navigation and node passport evidence stay sealed until revealed", () => {
    const f = fixture({ run: fixtureRun({ shown: [hops[0]], live: { shown: [hops[0]], done: false, playing: false, held: true, stepForward: vi.fn() } }), composerStep: true });
    expect(screen.queryByTestId("console-trace-2")).toBeNull();
    expect(screen.queryByRole("button", { name: /Expand access token/ })).toBeNull();
    expect(within(screen.getByRole("region", { name: "Active Tokens" })).getByLabelText("0 active tokens")).toBeTruthy();
    fireEvent.click(within(screen.getByTestId("console-trace-1")).getByRole("button", { name: /Expand step 1/ }));
    expect(within(screen.getByTestId("console-trace-1")).queryByRole("button", { name: "Next step" })).toBeNull();
    expect(within(screen.getByTestId("console-trace-1")).getByRole("button", { name: "Response", exact: true })).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText(/audience not allowed/)).toBeNull();
    const flow = screen.getByTestId("dk-label-h1");
    fireEvent.click(flow);
    expect(flow.textContent).not.toContain("audience not allowed");
    expect(flow.textContent).not.toContain(TOKEN);
    const step = screen.getByRole("button", { name: "Step" });
    expect(step).toHaveAttribute("aria-disabled", "true");
    expect(step.title).toMatch(/held|approval/i);
    fireEvent.click(step);
    expect(f.run.live.stepForward).not.toHaveBeenCalled();
  });

  test("equivalent shown arrays preserve disclosures and close only genuinely stale evidence", () => {
    const f = fixture();
    fireEvent.click(within(screen.getByTestId("console-trace-2")).getByRole("button", { name: /Expand step 2/ }));
    fireEvent.click(within(screen.getByTestId("console-trace-2")).getByRole("button", { name: "Response", exact: true }));
    f.result.rerender(<ConsoleViews {...f} run={{ ...f.run, shown: hops.map((h) => ({ ...h })) }} />);
    expect(screen.getByTestId("console-trace-2").querySelector("details").open).toBe(true);
    expect(screen.getByRole("button", { name: "Response", exact: true })).toHaveAttribute("aria-expanded", "true");
    f.result.rerender(<ConsoleViews {...f} run={{ ...f.run, shown: [hops[0]] }} />);
    expect(screen.queryByTestId("console-trace-2")).toBeNull();
    expect(screen.queryByRole("button", { name: "Response", exact: true })).toBeNull();
  });

  test("a run reset closes Console detail pop-outs instead of showing stale run evidence", () => {
    const f = fixture();
    fireEvent.click(within(screen.getByTestId("console-trace-2")).getByRole("button", { name: "Pop out step 2" }));
    expect(screen.getByRole("dialog")).toBeTruthy();
    f.result.rerender(<ConsoleViews {...f} run={{ ...f.run, runKey: "run-two", shown: [hops[0]] }} />);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("solely uncategorized prompts need no redundant selector or synthetic label", () => {
    const f = fixture({ prompts: [{ id: "one", text: "Use the lab's own prompt" }] });
    const panel = screen.getByRole("region", { name: "Preset prompts" });
    expect(within(panel).queryByLabelText("Category")).toBeNull();
    expect(within(panel).getByRole("group", { name: "Prompts" })).toBeTruthy();
    expect(within(panel).queryByText("Other prompts")).toBeNull();
    expect(within(panel).queryByRole("option", { name: "Other prompts" })).toBeNull();
    fireEvent.click(within(panel).getByRole("button", { name: "Use the lab's own prompt" }));
    expect(f.onFill).not.toHaveBeenCalled();
    expect(f.onAsk).not.toHaveBeenCalled();
    expect(within(panel).getByTestId("console-prompt-one")).toHaveAttribute("aria-disabled", "true");
  });

  test("uncategorized prompts never merge with a supplied Other prompts category", () => {
    fixture({ prompts: [prompts[0], { ...prompts[2], category: "Other prompts" }, { id: "uncategorized", text: "An uncategorized prompt" }] });
    const panel = screen.getByRole("region", { name: "Preset prompts" });
    expect(within(panel).getByRole("group", { name: "Prompts" })).toBeTruthy();
    expect(within(panel).getAllByRole("option").map((el) => el.textContent)).toEqual(["Your order", "Other prompts"]);
    expect(within(panel).getByRole("button", { name: "An uncategorized prompt" })).toBeTruthy();
    expect(within(panel).getAllByRole("button")).toHaveLength(2);
  });

  test("only lab-supplied prompt categories appear, and choosing one starts its visible composer preset", () => {
    const f = fixture();
    const panel = screen.getByRole("region", { name: "Preset prompts" });
    expect(within(panel).getByLabelText("Category")).toHaveValue("Your order");
    expect(within(panel).getAllByRole("button")).toHaveLength(2);
    fireEvent.change(within(panel).getByLabelText("Category"), { target: { value: "Stopping cases" } });
    expect(within(panel).getAllByRole("button")).toHaveLength(1);
    expect(screen.queryByText("Try next")).toBeNull();
    fireEvent.click(within(panel).getByRole("button", { name: prompts[2].text }));
    expect(f.onFill).not.toHaveBeenCalled();
    expect(f.onAsk).not.toHaveBeenCalled();
    // Busy locks the whole preset action; only free-typed text waits for composer Send.
    f.result.rerender(<ConsoleViews {...f} busy />);
    fireEvent.click(within(panel).getByRole("button", { name: prompts[2].text }));
    expect(f.onFill).not.toHaveBeenCalled();
  });

  test("collapsed trace and token rows keep their pop-out buttons outside the hidden disclosure", () => {
    fixture();
    const trace = within(screen.getByTestId("console-trace-2")).getByRole("button", { name: "Pop out step 2" });
    const token = within(screen.getByTestId("console-token-1")).getByRole("button", { name: "Pop out token 1" });
    for (const [row, button] of [["console-trace-2", trace], ["console-token-1", token]]) {
      expect(screen.getByTestId(row).querySelector("details")?.open).toBe(false);
      expect(button.closest("details")).toBeNull();
      expect(button.previousElementSibling).toBeNull();
      expect(button.nextElementSibling?.tagName).toBe("DETAILS");
    }
  });

  test("Trace and token pop-outs are bounded Console modals with accessible dismissal and focus return", async () => {
    fixture();
    const opener = screen.getByRole("button", { name: "Pop out step 2" });
    opener.focus(); // testing-library click does not emulate the browser's pointer-focus step
    fireEvent.click(opener);
    const dialog = screen.getByRole("dialog", { name: "Trace step 2: Sign-in refused" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveClass("console-modal");
    expect(dialog).toHaveAttribute("data-console-modal", "");
    expect(dialog.previousElementSibling).toHaveClass("console-modal-scrim");
    expect(screen.getByTestId("console-view")).toHaveAttribute("inert");
    expect(document.querySelector(".shell-bar")).toHaveAttribute("inert");
    expect(screen.queryByRole("button", { name: "Exit full screen" })).toBeNull();
    const close = within(dialog).getByRole("button", { name: "Close", exact: true });
    expect(dialog.contains(document.activeElement)).toBe(true);
    close.focus();
    fireEvent.keyDown(close, { key: "Tab" });
    expect(within(dialog).getAllByRole("button")[0]).toHaveFocus();
    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => expect(opener).toHaveFocus());
    expect(screen.getByTestId("console-view")).not.toHaveAttribute("inert");
    expect(document.querySelector(".shell-bar")).not.toHaveAttribute("inert");
  });

  test("each real trace row expands inline and pops out its redacted request and denial response", () => {
    const f = fixture();
    const row = screen.getByTestId("console-trace-2");
    expect(within(row).queryByText(/access_denied/)).toBeNull();
    fireEvent.click(within(row).getByRole("button", { name: "Pop out step 2" }));
    expect(within(screen.getByRole("dialog", { name: "Trace step 2: Sign-in refused" })).getByText(/access_denied/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Close", exact: true }));
    fireEvent.click(within(row).getByRole("button", { name: /Expand step 2/ }));
    fireEvent.click(within(row).getByRole("button", { name: "Response", exact: true }));
    expect(within(row).getByText(/access_denied/)).toBeTruthy();
    expect(f.onSelect).toHaveBeenCalledWith(2);
    fireEvent.click(within(row).getByRole("button", { name: "Pop out step 2" }));
    const dialog = screen.getByRole("dialog", { name: "Trace step 2: Sign-in refused" });
    expect(dialog).toBeTruthy();
    expect(within(dialog).getByText(/access_denied/)).toBeTruthy();
    expect(within(dialog).getByText(/audience not allowed/)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "Close", exact: true }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("full Trace pop-out Prev/Next moves both its open hop and the shared selection", () => {
    const f = fixture();
    fireEvent.click(within(screen.getByTestId("console-trace-1")).getByRole("button", { name: "Pop out step 1", exact: true }));
    const detail = within(screen.getByRole("dialog")).getByTestId("step-detail");
    fireEvent.click(within(detail).getByRole("button", { name: "Next step" }));
    expect(screen.getByRole("dialog", { name: "Trace step 2: Sign-in refused" })).toBeTruthy();
    expect(f.run.onSelect).toHaveBeenLastCalledWith(2);
    expect(within(screen.getByRole("dialog")).getByText(/access_denied/)).toBeTruthy();
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Previous step" }));
    expect(screen.getByRole("dialog", { name: "Trace step 1: Ask the agent" })).toBeTruthy();
    expect(f.run.onSelect).toHaveBeenLastCalledWith(1);
  });

  test("the shown token is decoded to its actual header, claims and raw form, and can pop out", () => {
    expect(tokensOf(hops)[0].payload.sub).toBe("casey");
    fixture();
    const panel = screen.getByRole("region", { name: "Active Tokens" });
    expect(within(panel).getByText("MOCK")).toBeTruthy();
    fireEvent.click(within(panel).getByRole("button", { name: /Pop out token 1/ }));
    expect(within(screen.getByRole("dialog", { name: /Active token 1/ })).getByText("casey")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Close", exact: true }));
    fireEvent.click(within(panel).getByRole("button", { name: /Expand access token/ }));
    expect(within(panel).getByLabelText(/Header: how it is signed/).textContent).toContain("HS256");
    expect(within(panel).getByLabelText(/Claims: what it says/).textContent).toContain("casey");
    expect(within(panel).getByLabelText(/The token as sent/).textContent).toContain(TOKEN);
    fireEvent.click(within(panel).getByRole("button", { name: /Pop out token 1/ }));
    expect(screen.getByRole("dialog", { name: /Active token 1/ })).toBeTruthy();
  });

  test("a token pop-out follows the selected step instead of retaining its original token", async () => {
    const second = [b64({ alg: "HS256", typ: "JWT" }), b64({ iss: "https://second.example", aud: "delegated-orders", sub: "delegated-casey" }), "second-signature"].join(".");
    const withSecond = [...hops, { ...hops[1], n: 3, kind: "token-exchange", from: "agent", to: "orders", title: "Call orders", request: { body: { grant_type: "client_credentials" } }, response: { body: { access_token: second } } }];
    const f = fixture({ run: fixtureRun({ hops: withSecond, shown: withSecond, selected: 3 }) });
    fireEvent.click(screen.getByRole("button", { name: "Pop out token 1" }));
    let dialog = screen.getByRole("dialog", { name: "Active token 1: Access token" });
    expect(within(dialog).getByTestId("tokens-detail")).toHaveTextContent("casey");
    await waitFor(() => expect(within(dialog).getByTestId("tokens-detail")).not.toHaveTextContent('"sub":"delegated-casey"'));
    fireEvent.click(within(dialog).getByTestId("token-card-2"));
    expect(f.run.onSelect).toHaveBeenCalledWith(3);
    dialog = screen.getByRole("dialog", { name: `Active token 2: ${tokensOf(withSecond)[1].role}` });
    await waitFor(() => expect(within(dialog).getByTestId("tokens-detail")).toHaveTextContent('"sub":"delegated-casey"'));
    fireEvent.click(within(dialog).getByRole("button", { name: "Step 3: returned as access_token" }));
    expect(within(dialog).getByTestId("tokens-detail")).toHaveTextContent("delegated-casey");
    expect(within(dialog).getByRole("cell", { name: "Subject: who the token is about." })).toBeInTheDocument();
    expect(within(dialog).queryByRole("cell", { name: /^casey$/ })).toBeNull();
  });

  test.each(["mock", "real"])("a %s preset visibly fills then uses the existing composer Send without a duplicate", async (mode) => {
    const dispatch = vi.fn();
    function Host() {
      const [draft, setDraft] = useState("");
      const ask = (text) => { dispatch(text); setDraft(""); };
      return <ConsoleViews labId={`/peer-${mode}/`} prompts={prompts} run={fixtureRun({ mode })}
        agent={<AgentColumn agent={{ name: "Peer" }} composer={{ kind: "chat", value: draft, onChange: setDraft, onSubmit: () => ask(draft) }} />} />;
    }
    render(<Host />);
    fireEvent.click(screen.getByTestId("console-prompt-order"));
    expect(dispatch).not.toHaveBeenCalled();
    expect(screen.getByRole("textbox")).toHaveValue(prompts[0].text);
    expect(screen.getByRole("textbox")).toHaveFocus();
    await waitFor(() => expect(dispatch).toHaveBeenCalledWith(prompts[0].text));
    expect(dispatch).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("textbox")).toHaveValue("");
    fireEvent.click(screen.getByTestId("console-prompt-order"));
    await waitFor(() => expect(dispatch).toHaveBeenCalledTimes(2));
    expect(dispatch).toHaveBeenLastCalledWith(prompts[0].text);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "peer input" } });
    fireEvent.click(screen.getByRole("button", { name: "Send", exact: true }));
    expect(dispatch).toHaveBeenLastCalledWith("peer input");
    expect(dispatch).toHaveBeenCalledTimes(3);
    fireEvent.click(screen.getByRole("button", { name: "Show details" }));
    fireEvent.click(screen.getByRole("button", { name: "Console view" }));
    fireEvent.click(screen.getByTestId("console-prompt-order"));
    expect(screen.getByRole("textbox")).toHaveValue(prompts[0].text);
    await waitFor(() => expect(dispatch).toHaveBeenCalledTimes(4));
    expect(dispatch).toHaveBeenLastCalledWith(prompts[0].text);
    fireEvent.click(screen.getByRole("button", { name: "Send", exact: true }));
    expect(dispatch).toHaveBeenCalledTimes(4); // not a blank or stale-DOM second send
  });

  test("a Console preset auto-sends after a fill-only picker selection", async () => {
    const dispatch = vi.fn();
    function Host() {
      const [draft, setDraft] = useState("");
      return <ConsoleViews labId="/fill-only-then-console/" prompts={prompts} run={fixtureRun()}
        agent={<AgentColumn agent={{ name: "Peer" }} composer={{ kind: "chat", value: draft, onChange: setDraft, onSubmit: () => { dispatch(draft); setDraft(""); } }}
          picker={{ label: "Draft prompts", fillInput: true, fillOnly: true, groups: [{ label: "Draft prompts", items: [{ id: "draft", text: "Keep this editable" }] }] }} />} />;
    }
    render(<Host />);
    fireEvent.change(screen.getByLabelText("Draft prompts"), { target: { value: "draft" } });
    expect(screen.getByRole("textbox")).toHaveValue("Keep this editable");
    await act(() => new Promise((resolve) => setTimeout(resolve, 700)));
    expect(dispatch).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId("console-prompt-order"));
    expect(screen.getByRole("textbox")).toHaveValue(prompts[0].text);
    await waitFor(() => expect(dispatch).toHaveBeenCalledExactlyOnceWith(prompts[0].text));
  });

  test("a preset replaces an earlier composer draft, but editing the fill cancels automatic Send", async () => {
    const dispatch = vi.fn();
    function Host() {
      const [draft, setDraft] = useState("earlier typed text");
      return <ConsoleViews labId="/first-preset/" prompts={prompts} run={fixtureRun()}
        agent={<AgentColumn agent={{ name: "Peer" }} composer={{ kind: "chat", value: draft, onChange: setDraft, onSubmit: () => { dispatch(draft); setDraft(""); } }} />} />;
    }
    render(<Host />);
    fireEvent.click(screen.getByTestId("console-prompt-order"));
    expect(screen.getByRole("textbox")).toHaveValue(prompts[0].text);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "An edited preset" } });
    fireEvent.click(screen.getByRole("button", { name: "Show details" }));
    fireEvent.click(screen.getByRole("button", { name: "Console view" }));
    expect(screen.getByRole("textbox")).toHaveValue("An edited preset");
    await act(() => new Promise((resolve) => setTimeout(resolve, 700)));
    expect(dispatch).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Send", exact: true }));
    expect(dispatch).toHaveBeenCalledExactlyOnceWith("An edited preset");
  });

  test("a shared-agent preset's pending lock lasts only for the visible fill window", async () => {
    const asked = vi.fn();
    const f = fixture({ agent: <MountedComposer onAsk={asked} /> });
    fireEvent.click(screen.getByTestId("console-prompt-order"));
    expect(screen.getByTestId("console-prompt-order")).toHaveAttribute("aria-disabled", "true");
    expect(f.onFill).not.toHaveBeenCalled();
    expect(f.onAsk).not.toHaveBeenCalled();
    await waitFor(() => expect(asked).toHaveBeenCalledOnce());
    await waitFor(() => expect(screen.getByTestId("console-prompt-order")).not.toHaveAttribute("aria-disabled", "true"));
    fireEvent.click(screen.getByTestId("console-prompt-order"));
    expect(screen.getByTestId("composer-input")).toHaveValue(prompts[0].text);
  });

  test("a pending shared-agent preset cannot fire again during a view switch or unmount", async () => {
    const asked = vi.fn();
    const f = fixture({ agent: <MountedComposer onAsk={asked} /> });
    act(() => { screen.getByTestId("console-prompt-order").click(); screen.getByTestId("console-prompt-order").click(); });
    expect(screen.getByTestId("composer-input")).toHaveValue(prompts[0].text);
    expect(screen.getByTestId("console-prompt-order")).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(screen.getByRole("button", { name: "Show details" }));
    f.result.rerender(<ConsoleViews {...f} busy />);
    await act(() => new Promise((resolve) => setTimeout(resolve, 700)));
    expect(asked).not.toHaveBeenCalled();
    f.result.unmount();
    await act(() => new Promise((resolve) => setTimeout(resolve, 700)));
    expect(asked).not.toHaveBeenCalled();
  });

  test.each([
    ["busy becomes idle", true],
    ["Details becomes Console", false],
  ])("an interrupted preset never refills or sends when %s", async (_case, becomesBusy) => {
    const asked = vi.fn();
    const f = fixture({ agent: <MountedComposer onAsk={asked} /> });
    fireEvent.click(screen.getByTestId("console-prompt-order"));
    expect(screen.getByTestId("composer-input")).toHaveValue(prompts[0].text);
    if (becomesBusy) f.result.rerender(<ConsoleViews {...f} busy />);
    else fireEvent.click(screen.getByRole("button", { name: "Show details" }));
    expect(asked).not.toHaveBeenCalled();
    if (!becomesBusy) expect(screen.queryByTestId("console-prompt-order")).toBeNull();
    await act(() => new Promise((resolve) => setTimeout(resolve, 700)));
    expect(asked).not.toHaveBeenCalled();
    if (becomesBusy) f.result.rerender(<ConsoleViews {...f} />);
    else fireEvent.click(screen.getByRole("button", { name: "Console view" }));
    expect(asked).not.toHaveBeenCalled();
    await act(() => new Promise((resolve) => setTimeout(resolve, 700)));
    expect(asked).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId("console-prompt-order"));
    await waitFor(() => expect(asked).toHaveBeenCalledExactlyOnceWith(prompts[0].text));
  });

  test("Reset cancels a pending preset without a later submission", async () => {
    const asked = vi.fn();
    const reset = vi.fn();
    fixture({ agent: <MountedComposer onAsk={asked} />, shellBar: { onReset: reset } });
    fireEvent.click(screen.getByTestId("console-prompt-order"));
    expect(screen.getByTestId("composer-input")).toHaveValue(prompts[0].text);
    fireEvent.click(screen.getByTestId("reset"));
    expect(reset).toHaveBeenCalledOnce();
    await act(() => new Promise((resolve) => setTimeout(resolve, 700)));
    expect(asked).not.toHaveBeenCalled();
    expect(screen.getByTestId("console-prompt-order")).not.toHaveAttribute("aria-disabled", "true");
  });

  test("an evidence hold arriving during a preset cancels Send until the hold is answered; clearing it does not re-arm", async () => {
    const asked = vi.fn();
    const f = fixture({ agent: <MountedComposer onAsk={asked} /> });
    fireEvent.click(screen.getByTestId("console-prompt-order"));
    expect(screen.getByTestId("composer-input")).toHaveValue(prompts[0].text);
    expect(screen.getByRole("button", { name: "Send", exact: true })).not.toHaveAttribute("aria-disabled", "true");
    const heldRun = fixtureRun({ live: { shown: hops, held: true, done: false, playing: false } });
    f.result.rerender(<ConsoleViews {...f} run={heldRun} />);
    expect(f.onAsk).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Send", exact: true })).toHaveAttribute("aria-disabled", "true");
    expect(document.getElementById(screen.getByRole("button", { name: "Send", exact: true }).getAttribute("aria-describedby"))).toHaveTextContent("approval");
    f.result.rerender(<ConsoleViews {...f} run={heldRun} agent={<MountedComposer onAsk={asked} running />} />);
    const running = screen.getByRole("button", { name: "Running…", exact: true });
    expect(running).toHaveAttribute("aria-disabled", "true");
    expect(document.getElementById(running.getAttribute("aria-describedby"))).toHaveTextContent("The agent is working. Wait for its answer.");
    expect(f.layoutProps.onStartOver).not.toHaveBeenCalled();
    f.result.rerender(<ConsoleViews {...f} run={heldRun} />);
    fireEvent.click(screen.getByRole("button", { name: "Send", exact: true }));
    await act(() => new Promise((resolve) => setTimeout(resolve, 700)));
    expect(asked).not.toHaveBeenCalled();
    expect(f.onAsk).not.toHaveBeenCalled();
    f.result.rerender(<ConsoleViews {...f} />);
    await act(() => new Promise((resolve) => setTimeout(resolve, 700)));
    expect(asked).not.toHaveBeenCalled();
    expect(f.onAsk).not.toHaveBeenCalled();
    expect(screen.getByTestId("composer-input")).toHaveValue(prompts[0].text);
    expect(screen.getByRole("button", { name: "Send", exact: true })).not.toHaveAttribute("aria-disabled", "true");
  });

  test("an obligation evidence hop cancels a pending preset and blocks ordinary Send", async () => {
    const asked = vi.fn();
    const f = fixture({ agent: <MountedComposer onAsk={asked} /> });
    const obligation = { ...hops[1], n: 3, verdict: "obligation", title: "Approval required" };
    f.result.rerender(<ConsoleViews {...f} run={fixtureRun({ shown: [...hops, obligation], live: { shown: [...hops, obligation], done: false, playing: false } })} />);
    fireEvent.change(screen.getByTestId("composer-input"), { target: { value: "Do not submit while approval is outstanding" } });
    expect(screen.getByRole("button", { name: "Send", exact: true })).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(screen.getByTestId("console-prompt-order"));
    await act(() => new Promise((resolve) => setTimeout(resolve, 700)));
    expect(asked).not.toHaveBeenCalled();
    expect(f.onAsk).not.toHaveBeenCalled();
  });

  test("an evidence hold does not turn Reset into a modal block: Reset retains the existing held denial", async () => {
    const denied = vi.fn(() => true);
    const started = vi.fn();
    fixture({ agent: <AgentColumn agent={{ name: "Held agent" }} composer={{ kind: "chat", value: "unsent", onChange: vi.fn(), onSubmit: vi.fn() }} onStartOver={started} denyHeld={denied} status="held" heldAt="the issuer" />, layoutProps: { evidence: <aside>Evidence</aside> }, run: fixtureRun({ live: { shown: hops, held: true, done: false, playing: false } }) });
    await act(async () => { window.dispatchEvent(new Event("lab:top-menu-reset")); });
    await waitFor(() => expect(denied).toHaveBeenCalledOnce());
    expect(started).toHaveBeenCalledOnce();
  });

  test("a partially revealed tokenless run does not claim that the whole run carries no tokens", () => {
    fixture({ run: fixtureRun({ shown: [hops[0]] }) });
    expect(screen.getByTestId("tokens-empty")).not.toHaveTextContent("This run carries no tokens.");
  });

  test("an optional supply of no prompts, shell or layout does not prevent rendering", () => {
    fixture({ prompts: undefined, shellBar: undefined, layoutProps: undefined });
    expect(screen.getByTestId("console-no-prompts")).toBeInTheDocument();
  });

  // This copy exists beside ConsoleViews after ordinary single-kit vendoring.
  const readmeTest = existsSync(join(dirname(fileURLToPath(import.meta.url)), "README.md")) ? test : test.skip;
  readmeTest("the vendored README supplies TopMenu's structured mode control and forwards expectAct to its run", () => {
    const readme = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "README.md"), "utf8");
    expect(readme).toContain("mode: { value: mode, onChange: onModeChange }");
    expect(readme).toContain("runKey, JsonView, mode, expectAct");
  });

  test("the token pop-out uses the lab's act expectation", () => {
    fixture({ run: fixtureRun({ selected: hops[1], expectAct: () => true }) });
    fireEvent.click(screen.getByTestId("console-prompt-order"));
    fireEvent.click(screen.getByRole("button", { name: "Pop out token 1" }));
    expect(within(screen.getByRole("dialog")).getByTestId("token-act-1")).toHaveAttribute("data-state", "missing");
  });

  test("a self-hop refusal and its diagram state name the same actual node", () => {
    const self = { ...hops[1], n: 1, from: "mcp", to: "mcp", title: "Tool call refused" };
    fixture({ run: fixtureRun({ hops: [self], shown: [self] }) });
    expect(screen.getByTestId("console-refusal")).toHaveTextContent("Refused at mcp");
    expect(screen.getByTestId("console-nodes")).toHaveTextContent(/mcp:[^:]+:deny:[^,]*:refused/);
  });

  test("a cross-actor gateway self-check refusal names the checked tool", () => {
    const self = { ...hops[1], n: 1, kind: "self-check", from: "gateway", to: "mcp", title: "Tool call refused" };
    fixture({ run: fixtureRun({ hops: [self], shown: [self] }) });
    expect(refusalActorOf(self)).toBe("mcp");
    expect(screen.getByTestId("console-refusal")).toHaveTextContent("Refused at mcp");
    expect(screen.getByTestId("console-nodes")).toHaveTextContent(/mcp:[^:]+:deny:[^:]*:refused/);
    expect(screen.getByTestId("tp-node-mcp")).toHaveAttribute("data-state", "deny");
    expect(screen.getByTestId("tp-node-gateway")).not.toHaveAttribute("data-state", "deny");
    expect(screen.getByTestId("console-progress-status")).toHaveTextContent("Run stopped at step 1 of 1");
    expect(refusalActorOf({ ...self, refusalActor: "gateway" })).toBe("gateway");
    expect(refusalActorOf({ ...self, kind: "gateway-check" })).toBe("mcp");
    cleanup();
    // An edge with the same direction is the actual static route for this hop.
    fixture({ run: fixtureRun({ hops: [self], shown: [self] }), graph: { nodes: [{ id: "gateway" }, { id: "mcp" }], edges: [{ id: "registry", source: "gateway", target: "mcp" }] } });
    expect(screen.getByTestId("topology-canvas")).toHaveAttribute("data-evidence-routes", "");
    expect(screen.getByTestId("dk-label-registry")).toHaveTextContent(self.title);
    expect(screen.queryByTestId("dk-label-h1")).toBeNull();
  });

  test("a refusal on a self-hop is reported as refused, never as Run complete", () => {
    const run = [
      { n: 1, from: "agent", to: "gateway", verdict: "ok" },
      { n: 2, from: "gateway", to: "gateway", verdict: "deny", title: "Policy check" },
      { n: 3, from: "gateway", to: "agent", verdict: "ok" },
    ];
    const progress = runProgress({ hops: run, shown: run.slice(0, 2) });
    expect(progress.state).toBe("refused");
    expect(progress.status).toBe("Run stopped at step 1 of 1");
  });

  test("the Details wrapper around the agent adds no box of its own", () => {
    const css = readFileSync(join(process.cwd(), "src/agent-run/console.css"), "utf8");
    expect(css).toMatch(/^\.console-agent--standard \{ display: contents; \}/m);
  });

  test("Sequence's root SVG paints its complete measured labels without disabling horizontal scrolling or shrinking text", () => {
    const css = readFileSync(join(process.cwd(), "src/agent-run/agent-run.css"), "utf8");
    expect(css).toMatch(/\.evcol__panel\[data-view="sequence"\] \.sq-svg \{ overflow: visible; \}/);
    expect(css).not.toMatch(/\.sq-svg\[data-zoom="fit"\]\s*\{[^}]*min-width:\s*0/);
    expect(css).not.toMatch(/\.sq-svg\[data-zoom="fit"\]\s*\{[^}]*max-width:\s*none/);
    expect(css).not.toMatch(/\[data-view="sequence"\] \.sq-scroll \{[^}]*overflow:\s*visible/);
    const evidence = readFileSync(join(process.cwd(), "src/evidence/evidence.css"), "utf8");
    expect(evidence).toMatch(/\.sq-scroll \{ overflow-x: auto;/);
    expect(evidence).toMatch(/\.sq-al \{ fill: var\(--text\); font: 600 max\(/);
  });

  test("Details keeps Agent and Evidence side by side at desktop widths and its dock has no height cap", () => {
    const css = readFileSync(join(process.cwd(), "src/agent-run/agent-run.css"), "utf8");
    expect(css).toMatch(/@media \(min-width: 900px\)[^{]*\{[^@]*\.work\s*\{[^}]*flex-wrap:\s*nowrap;/);
    expect(css).toMatch(/@media \(min-width: 900px\)[^{]*\{[^@]*\.evcol\s*\{[^}]*flex:\s*1 1 0;/);
    expect(css).toContain('.agentcol__dock:not([data-flow="console"] *) { z-index: 2; display: flex; flex-direction: column; flex: 0 1 auto; flex-basis: auto; }');
  });

  test("a later revealed hop never reclassifies an earlier refusal as Run complete", () => {
    const initial = [hops[0], hops[1], { ...hops[0], n: 3, verdict: "ok", title: "Report recorded" }];
    for (const verdict of ["deny", "error"]) {
      const sequence = initial.map((hop, i) => i === 1 ? { ...hop, verdict } : hop);
      fixture({ run: fixtureRun({ hops: sequence, shown: sequence }) });
      expect(screen.getByTestId("console-progress-status")).not.toHaveTextContent("Run complete");
      expect(screen.getByTestId("console-progress-status")).toHaveTextContent("Refused");
      cleanup();
    }
  });

  test("an explicit run decision, not an expected refused hop, drives the completed-run banner", () => {
    const expectedRefusal = [
      { n: 1, from: "agent", to: "mcp", verdict: "deny", title: "Blocked call correctly rejected" },
      { n: 2, from: "mcp", to: "agent", verdict: "ok", title: "Expected refusal recorded" },
    ];
    expect(runProgress({ hops: expectedRefusal, shown: expectedRefusal })).toMatchObject({ state: "refused" });
    expect(runProgress({ hops: expectedRefusal, shown: expectedRefusal, decision: { outcome: "DENY" } })).toMatchObject({ state: "refused" });
    expect(runProgress({ hops: expectedRefusal, shown: expectedRefusal, decision: { outcome: "ERROR" } })).toMatchObject({ state: "refused" });
    const passing = runProgress({ hops: expectedRefusal, shown: expectedRefusal, decision: { outcome: "PERMIT" } });
    expect(passing).toMatchObject({ state: "complete", status: "Run complete · 2 of 2 steps" });
    expect(runProgress({ hops: expectedRefusal, shown: expectedRefusal, decision: "pass" }).state).toBe("complete");
    expect(runProgress({ hops: expectedRefusal, shown: [expectedRefusal[0]], decision: { outcome: "PERMIT" } }).state).toBe("running");
    fixture({ run: fixtureRun({ hops: expectedRefusal, shown: expectedRefusal, decision: { outcome: "PERMIT" } }) });
    expect(screen.getByTestId("console-progress-status")).toHaveAttribute("data-state", "complete");
    expect(screen.getByTestId("console-progress-status")).toHaveTextContent("Run complete · 2 of 2 steps");
    expect(screen.getByTestId("console-progress-status")).toHaveClass("console-progress");
    expect(screen.getByTestId("console-progress-status")).not.toHaveClass("sr-only");
    expect(screen.getByTestId("console-progress-status")).toHaveTextContent("Overall run: Complete");
    expect(screen.getByTestId("console-progress-status")).toHaveAttribute("data-outcome", "PERMIT");
    expect(screen.getByTestId("console-refusal")).toHaveTextContent("One recorded step was refused as expected; see its evidence below");
    expect(screen.getByTestId("console-refusal")).toHaveTextContent("Blocked call correctly rejected");
  });

  test("the visible overall result retains running, held and overall-denied states", () => {
    const hopsToCheck = [
      { n: 1, from: "agent", to: "mcp", verdict: "ok", title: "First call" },
      { n: 2, from: "mcp", to: "agent", verdict: "deny", title: "Refused reply" },
    ];
    fixture({ run: fixtureRun({ hops: hopsToCheck, shown: hopsToCheck.slice(0, 1), decision: { outcome: "PERMIT" } }) });
    expect(screen.getByTestId("console-progress-status")).toHaveAttribute("data-state", "running");
    expect(screen.getByTestId("console-progress-status")).toHaveTextContent("Overall run: In progress");
    expect(screen.queryByTestId("console-refusal")).toBeNull();
    cleanup();
    const waiting = { ...hopsToCheck[1], verdict: "held", title: "Approval required" };
    fixture({ run: fixtureRun({ hops: [hopsToCheck[0], waiting], shown: [hopsToCheck[0], waiting], live: { shown: [hopsToCheck[0], waiting], done: false, playing: false, held: true } }) });
    expect(screen.getByTestId("console-progress-status")).toHaveAttribute("data-state", "held");
    expect(screen.getByTestId("console-progress-status")).toHaveTextContent("Overall run: Waiting for approval");
    cleanup();
    fixture({ run: fixtureRun({ hops: hopsToCheck, shown: hopsToCheck, decision: { outcome: "DENY" } }) });
    expect(screen.getByTestId("console-progress-status")).toHaveAttribute("data-state", "refused");
    expect(screen.getByTestId("console-progress-status")).toHaveTextContent("Overall run: Refused");
    expect(screen.getByTestId("console-progress-status")).not.toHaveTextContent("One recorded step was refused as expected");
    expect(screen.getByTestId("console-refusal")).toHaveTextContent("Refused reply");
  });

  test("Console actor defaults come from the neutral actor registry, not a specific lab", () => {
    fixture({ run: fixtureRun({ hops: [hops[0], { ...hops[1], verdict: "ok" }] }) });
    expect(screen.getByRole("button", { name: "Agent: show details" })).toHaveTextContent("Agent");
    expect(screen.queryByRole("button", { name: /Poppy|Personal agent|Company API/ })).toBeNull();
  });

  test("a supplied graph keeps its precise neutral actor names and descriptions", () => {
    fixture({ graph: {
      nodes: [{ id: "browser", label: "Customer" }, { id: "agent", label: "Acme travel agent" }, { id: "api", label: "Booking service" }],
      edges: [{ source: "browser", target: "agent", id: "h1" }, { source: "agent", target: "api", id: "h2" }],
    } });
    expect(screen.getByRole("button", { name: "Acme travel agent: show details" })).toBeInTheDocument();
    expect(screen.queryByText("Poppy · your agent")).toBeNull();
  });

  test("a lab-wired composer Step advances the supplied reveal exactly once and never sends", () => {
    expect(nextConsoleStep({ hops, live: { done: false, playing: false, paused: true, index: 0, shown: [hops[0]], stepForward: () => {} } })).toBe(true);
    expect(nextConsoleStep({ hops: [...hops, { ...hops[0], n: 3, verdict: "skip" }, { ...hops[1], n: 4, verdict: "ok" }], live: { done: false, playing: false, shown: [...hops, { n: 3, verdict: "skip" }], stepForward: () => {} } })).toBe(true);
    // A paused adapter may hide some of the hook's entries, but its revealed cursor must describe that same partial view.
    expect(nextConsoleStep({ hops: [...hops, { ...hops[0], n: 3 }], live: { done: false, playing: false, revealed: 1, shown: [hops[0]], stepForward: () => {} } })).toBe(true);
    expect(nextConsoleStep({ hops, live: { done: false, playing: false, revealed: 2, shown: [hops[0]], stepForward: () => {} } })).toBe(false);
    expect(nextConsoleStep({ hops, live: { done: true, playing: false, shown: hops, stepForward: () => {} } })).toBe(false);
    expect(nextConsoleStep({ hops, live: { done: false, playing: false, held: true, shown: [hops[0]], stepForward: () => {} } })).toBe(false);
    const f = fixture({ run: { ...fixtureRun(), live: { shown: [hops[0]], done: false, playing: false, paused: true, index: 0, stepForward: vi.fn() } }, composerStep: true });
    const composer = screen.getByTestId("composer-input").closest("form");
    expect(within(composer).getByRole("button", { name: "Step", exact: true })).toHaveAttribute("title", expect.stringMatching(/Reveal one entry/));
    fireEvent.click(within(composer).getByRole("button", { name: "Step", exact: true }));
    expect(f.run.live.stepForward).toHaveBeenCalledTimes(1);
    expect(f.onAsk).not.toHaveBeenCalled();
  });
  test("Step never invokes the lab callback while disabled, and trailing skipped entries do not enable it", () => {
    const skipped = { ...hops[0], n: 3, verdict: "skip" };
    expect(nextConsoleStep({ hops: [...hops, skipped], live: { done: false, playing: false, paused: true, index: 1, shown: hops, stepForward: () => {} } })).toBe(false);
    expect(nextConsoleStep({ hops: [...hops, skipped, { ...hops[0], n: 4 }], live: { done: false, playing: false, paused: true, index: 1, shown: hops, stepForward: () => {} } })).toBe(true);
    const f = fixture({ run: { ...fixtureRun(), live: { shown: hops, done: false, playing: true, paused: false, index: 1, stepForward: vi.fn() } }, composerStep: true });
    const step = within(screen.getByTestId("composer-input").closest("form")).getByRole("button", { name: "Step", exact: true });
    expect(step).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(step);
    expect(f.run.live.stepForward).not.toHaveBeenCalled();
    expect(f.onAsk).not.toHaveBeenCalled();
  });
});

describe("empty, error and narrow-view contracts", () => {
  test("an empty run supplies no invented trace, token, diagram or Step action", () => {
    fixture({ run: fixtureRun({ hops: [], shown: [] }), prompts: [], composerStep: true });
    expect(screen.getByTestId("console-empty-run")).toBeTruthy();
    expect(screen.getByTestId("tokens-empty").textContent).toMatch(/No token/);
    expect(screen.getByTestId("console-no-prompts")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Step" }).getAttribute("aria-disabled")).toBe("true");
  });
  test("no token decoder output invents a raw value for a masked token", () => {
    const masked = [{ ...hops[1], verdict: "ok", request: { body: { access_token: "eyJhbGciOiJIUzI1NiJ9…" } } }];
    fixture({ run: fixtureRun({ hops: masked, shown: masked }) });
    expect(screen.getByText(/Masked by the lab/)).toBeTruthy();
    expect(screen.queryByText(TOKEN)).toBeNull();
  });
});
describe("deferred and failed run evidence (ai-control exact-diff review)", () => {
  test("pending evidence announces both loads and hides residual hops without claiming zero tokens", () => {
    fixture({ run: fixtureRun({ live: { shown: hops, done: false, playing: false }, evidenceReady: false }) });
    expect(screen.getAllByRole("status", { name: "Loading prepared evidence" })).toHaveLength(3);
    expect(screen.queryByTestId("console-progress-status")).toBeNull();
    expect(screen.queryByTestId("console-empty-run")).toBeNull();
    expect(screen.queryByText(/No trace entries yet/)).toBeNull();
    expect(screen.queryByText(/No token has been carried/)).toBeNull();
    expect(screen.queryByLabelText("0 active tokens")).toBeNull();
    expect(screen.getByLabelText("Active token count unavailable")).toHaveTextContent("—");
    expect(screen.queryByTestId("tokens-empty")).toBeNull();
    expect(screen.queryByTestId("topology-canvas")).toBeNull();
    expect(screen.queryByText("Ask the agent")).toBeNull();
    expect(screen.queryByText(TOKEN)).toBeNull();
  });

  test("a gateway error is named in both panels and Retry only calls the supplied evidence callback", () => {
    const calls = [];
    const retry = vi.fn(() => calls.push("evidence"));
    const f = fixture({ run: fixtureRun({ live: { shown: hops, done: true, playing: false }, evidenceReady: false, error: "Gateway error: 503", retry }) });
    const errors = screen.getAllByTestId("console-evidence-error");
    expect(errors).toHaveLength(3);
    expect(screen.queryByTestId("console-progress-status")).toBeNull();
    expect(screen.queryByTestId("console-empty-run")).toBeNull();
    for (const error of errors) expect(error).toHaveTextContent("Gateway error: 503");
    expect(screen.queryByText(/No trace entries yet/)).toBeNull();
    expect(screen.queryByText(/No token has been carried/)).toBeNull();
    expect(screen.queryByTestId("tokens-empty")).toBeNull();
    expect(screen.queryByTestId("topology-canvas")).toBeNull();
    expect(screen.queryByText("Ask the agent")).toBeNull();
    expect(screen.queryByText(TOKEN)).toBeNull();
    expect(screen.getAllByRole("button", { name: "Try evidence again" })).toHaveLength(3);
    fireEvent.click(screen.getAllByRole("button", { name: "Try evidence again" })[0]);
    expect(retry).toHaveBeenCalledOnce();
    expect(calls).toEqual(["evidence"]);
    expect(f.onAsk).not.toHaveBeenCalled();
    expect(f.result.rerender(<ConsoleViews {...f} run={fixtureRun({ evidenceReady: false, error: new Error("Evidence failed"), retry: vi.fn() })} />)).toBeUndefined();
    expect(screen.getAllByText(/Evidence failed/)).toHaveLength(3);
    expect(screen.getByLabelText("Active token count unavailable")).toHaveTextContent("—");
  });

  test.each([{ evidenceReady: false }, { evidenceReady: false, error: "Evidence failed" }])("held prompts stay locked without busy when evidence is unavailable: %j", (state) => {
    const f = fixture({ run: fixtureRun({ live: { shown: hops, held: true, done: false, playing: false }, ...state }) });
    f.result.rerender(<ConsoleViews {...f} run={{ ...fixtureRun({ ...state, hops: [{ ...hops[hops.length - 1], verdict: "held" }], shown: [{ ...hops[hops.length - 1], verdict: "held" }] }) }} />);
    const preset = screen.getByTestId("console-prompt-order");
    expect(preset).toHaveAttribute("aria-disabled", "true");
    expect(preset).toHaveAttribute("title", "Answer the pending approval before starting another run");
    fireEvent.click(preset);
    expect(f.onFill).not.toHaveBeenCalled();
    expect(f.onAsk).not.toHaveBeenCalled();
  });

  test.each([{ evidenceReady: false }, { evidenceReady: false, error: "Evidence failed" }])("unavailable evidence closes trace and token dialogs without restoring stale details: %j", (state) => {
    const f = fixture();
    fireEvent.click(screen.getByRole("button", { name: "Pop out step 1", exact: true }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    f.result.rerender(<ConsoleViews {...f} run={fixtureRun(state)} />);
    expect(screen.queryByRole("dialog")).toBeNull();
    f.result.rerender(<ConsoleViews {...f} />);
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Pop out token 1", exact: true }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    f.result.rerender(<ConsoleViews {...f} run={fixtureRun(state)} />);
    expect(screen.queryByRole("dialog")).toBeNull();
    f.result.rerender(<ConsoleViews {...f} />);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("an external header publishes before passive effects and stops after removal", () => {
    const phases = [];
    function Probe({ external }) {
      const probeRef = useRef(null);
      const externalSwitches = () => screen.queryAllByRole("button", { name: "Show details" }).filter((node) => probeRef.current?.contains(node)).length;
      const [published, setPublished] = useState(null);
      const publish = useCallback((view) => { phases.push(`published:${view}`); setPublished(view); }, []);
      useLayoutEffect(() => { phases.push(`layout:${externalSwitches()}`); });
      useEffect(() => { phases.push(`passive:${externalSwitches()}`); });
      return <><div ref={probeRef}><button type="button">{published === "console" ? "Show details" : "Console view"}</button></div>
        <ConsoleViews externalHeader={external} onViewChange={publish} labId="/external-phase/" prompts={[]} agent={<Agent turns={[]} />}
        layoutProps={{ onStartOver: vi.fn(), evidence: <aside>Evidence</aside> }} run={{ hops: [], shown: [], mode: "mock", JsonView: Json }} /></>;
    }
    const result = render(<Probe external />);
    expect(phases[0]).toBe("published:console");
    expect(phases.at(-1)).toBe("passive:1");
    expect(phases.filter((p) => p.startsWith("published:"))).toEqual(["published:console"]);
    result.rerender(<Probe external={false} />);
    expect(phases.filter((p) => p.startsWith("published:"))).toEqual(["published:console"]);
    expect(phases.at(-1)).toBe("passive:1");
  });

  test("legacy hop-backed records still show their revealed token count and no retry", () => {
    const f = fixture({ run: fixtureRun({ evidenceReady: true, retry: vi.fn() }) });
    expect(within(screen.getByRole("region", { name: "Active Tokens" })).getByLabelText("1 active tokens")).toBeTruthy();
    expect(screen.getByTestId("topology-canvas")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Try evidence again" })).toBeNull();
    f.result.rerender(<ConsoleViews {...f} run={fixtureRun({ hops: [], shown: [], evidenceReady: true, error: "No evidence" })} />);
    expect(screen.queryByRole("button", { name: "Try evidence again" })).toBeNull();
  });
});

// This comparison belongs to the canonical mirror. Downstream copies are independent
// standalones: their own pin suite checks the copied bytes against agent-run.sha256,
// and they have no sibling shared/ source tree for this test to read.
const canonicalRoot = join(process.cwd(), "../..", "shared/agent-run");
const canonicalCopy = existsSync(join(canonicalRoot, "ConsoleViews.jsx"))
  && existsSync(join(process.cwd(), "../..", "test/agent-ui-mocks-vendored.test.mjs"));
(canonicalCopy ? test : test.skip)("wiring keeps every pinned Console source byte-identical, with current hashes and honest docs", async () => {
  const crypto = await import("node:crypto");
  const sha = (path) => crypto.createHash("sha256").update(readFileSync(path)).digest("hex");
  const source = (name) => join(canonicalRoot, name);
  const changed = ["AgentColumn.jsx", "AgentSlot.jsx", "ConsoleFlow.jsx", "ConsoleViews.jsx", "ConsoleViews.test.jsx", "FullScreen.jsx", "TopologyView.jsx", "console.css", "fullScreen.test.jsx", "useConsoleWidths.js"];
  for (const name of changed) {
    expect(sha(source(name)), `${name} copy`).toBe(sha(join(process.cwd(), "src/agent-run", name)));
  }
  const pinned = new Set();
  for (const line of readFileSync(source("agent-run.sha256"), "utf8").split("\n")) {
    const match = /^([0-9a-f]{64})  (.+)$/.exec(line);
    if (match) {
      pinned.add(match[2]);
      expect(sha(source(match[2])), match[2]).toBe(match[1]);
    }
  }
  for (const name of changed) expect(pinned.has(name), `${name} remains pinned`).toBe(true);
  const mock = readFileSync(join(process.cwd(), "src/mocks/ConsoleMock.jsx"), "utf8");
  expect(mock).toContain("flowControls={liveControl}");
  expect(mock).not.toContain("verdict: \"held\"");
  const readme = readFileSync(source("README.md"), "utf8");
  expect(readme).toContain('import ConsoleViews, { nextConsoleStep } from "./agent-run/ConsoleViews.jsx"');
  expect(readme).toContain("waits the standard 600 ms fill interval and calls `requestSubmit()` once");
  expect(readme).not.toContain("onFill={setDraft} onAsk={ask}");
  expect(readme).not.toContain("then calls `onAsk(text)` at once");
  expect(readme).toContain("2026-12-08-console-then-details.md");
  expect(readFileSync(source("ConsoleViews.jsx"), "utf8")).not.toContain("flushSync");
});

function fixtureRun(overrides = {}) {
  return { hops, shown: hops, live: { shown: hops, done: true, playing: false, stepForward: vi.fn() }, selected: null, onSelect: vi.fn(), onClose: vi.fn(), JsonView: Json, mode: "mock", runKey: "run-one", ...overrides };
}

describe("a short laptop window keeps the prompt box and Send on the first screen (owner 2026-12-09)", () => {
  const canvasHeight = () => Number.parseInt(screen.getByTestId("console-diagram-canvas").style.height, 10);
  const workspaceHeight = () => document.querySelector(".console-grid").style.getPropertyValue("--console-workspace-height");
  const evidenceHeight = () => document.querySelector(".console-grid").style.getPropertyValue("--console-row-height");
  const open = () => render(<ConsoleViews labId="short-screen" graph={{ nodes: [{ id: "a", label: "A" }, { id: "b", label: "B" }], edges: [{ source: "a", target: "b" }] }} run={{ hops: [], shown: [], live: { shown: [], done: true } }} agent={<section aria-label="agent">chat</section>} />);
  afterEach(() => { media.short = false; });
  test("on a wide, short window the working row compacts without changing the agreed diagram", () => {
    media.short = true; open();
    expect(canvasHeight()).toBe(240);
    expect(workspaceHeight()).toBe("300px");
    expect(evidenceHeight()).toBe("300px");
  });
  test("a tall window keeps the agreed compact diagram and evidence default", () => {
    open();
    expect(canvasHeight()).toBe(240);
    expect(workspaceHeight()).toBe("420px"); // the retained 420px panel exceeds the 340px Chat floor
    expect(evidenceHeight()).toBe("420px");
  });
});

// Console audit, owner-approved 2026-12-10: phone diagram, chat first, 13px floor.
describe("Console audit fixes", () => {
  const css = () => readFileSync(join(process.cwd(), "src/agent-run/console.css"), "utf8");
  const phoneCss = () => { const all = css(); return all.slice(all.indexOf("@media (max-width: 600px) {")); };

  test("no Console text is smaller than 13px", () => {
    const small = [...css().matchAll(/font(?:-size)?:\s*[^;{}]*?(\d*\.?\d+)(px|rem)/g)].filter(([, n, unit]) => Number(n) * (unit === "rem" ? 16 : 1) < 13);
    expect(small.map((m) => m[0])).toEqual([]);
  });

  test("on a phone the Details page keeps the chat above the evidence", () => {
    const sheet = readFileSync(join(process.cwd(), "src/agent-run/agent-run.css"), "utf8");
    expect(sheet).not.toMatch(/\.evcol \{ order: -1;/);
  });

  test("a phone uses two actor columns and never overrides the 190px standard down to unreadable thumbnails", () => {
    const seven = compactConsoleLayout(["a", "b", "c", "d", "e", "f", "g"], true, true, false, 289);
    expect(new Set(Object.values(seven).map((p) => p.x))).toEqual(new Set([0, 200]));
    expect(new Set(Object.values(seven).map((p) => p.y))).toEqual(new Set([0, 96, 192, 288]));
    const card = phoneCss().match(/\.tp-node\[data-console="true"\] \{ width: ([^;]+);/)[1];
    expect(card).toBe("min(190px, 51.428571vw)");
    expect(css()).toContain("max-width: 190px;");
  });

  test("on a phone Reset positions and the legend sit under the diagram, not on it", () => {
    media.compact = true; media.phone = true;
    fixture();
    const reset = screen.getByRole("button", { name: "Reset positions" });
    expect(screen.getByTestId("topology-canvas").contains(reset)).toBe(false);
    expect(reset.closest(".tp-reset-panel")).toHaveClass("console-flow-reset");
    expect(phoneCss()).toMatch(/\.console-flow-legend, \.console-flow-reset \{[^}]*top: 100%;/);
    expect(phoneCss()).toMatch(/\.console-diagram__canvas \{ margin-bottom: \d+px;/);
  });
});

describe("Console audit fixes: review follow-up", () => {
  test("phone rows are far enough apart for a card with a two-line subtitle", () => {
    const four = compactConsoleLayout(["a", "b", "c", "d"], true, true, false, 289);
    expect(new Set(Object.values(four).map((p) => p.y))).toEqual(new Set([0, 96]));
    expect(new Set(Object.values(four).map((p) => p.x))).toEqual(new Set([0, 200]));
    expect(compactConsoleLayout(["a", "b", "c", "d"], true, false, false, 700).c.y).toBe(60);
  });

  test("five or six actors get the narrow cards even when the lab asks for the Poppy flow", () => {
    const src = readFileSync(join(process.cwd(), "src/agent-run/TopologyView.jsx"), "utf8");
    expect(src).not.toMatch(/!poppyFlow && \(g\.nodes\.length/);
  });
});
