import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, renderHook, screen, within } from "@testing-library/react";
import AgentColumn from "./AgentColumn";
import EvidenceColumn from "./EvidenceColumn";
import TokensView from "./TokensView";
import { useRevealedHops } from "./useRevealedHops";
import { UC1_RUN, UC1_DENY_RUN } from "../evidence/fixtures";

// React Flow (Topology) measures the DOM; jsdom has no layout, so give it the few browser APIs it reads.
class RO { observe() {} unobserve() {} disconnect() {} }
globalThis.ResizeObserver = globalThis.ResizeObserver || RO;
globalThis.DOMMatrixReadOnly = globalThis.DOMMatrixReadOnly || class { constructor() { this.m22 = 1; } };
Object.defineProperties(HTMLElement.prototype, { offsetWidth: { configurable: true, get() { return 200; } }, offsetHeight: { configurable: true, get() { return 80; } } });

// the lab passes its own pinned JsonPane; the tests use a stand-in that only proves the claims reach it
const JsonView = ({ value, label, hot }) => <div data-testid={`json-${label.split(":")[0].toLowerCase()}`} data-hot={(hot || []).join(",")}>{JSON.stringify(value)}</div>;
const agent = { initials: "AI", name: "Test agent", actingFor: "Alex · Acme" };
afterEach(cleanup);

describe("AgentColumn", () => {
  test("starter first, then the turns; the header says who and the status in words", () => {
    const { rerender } = render(<AgentColumn agent={agent} starter={{ title: "Test agent at Acme", blurb: "Type something." }} status="idle" />);
    expect(screen.getByTestId("starters")).toHaveTextContent("Test agent at Acme");
    expect(screen.getByTestId("agent-status")).toHaveTextContent("Ready");
    rerender(<AgentColumn agent={agent} status="waiting" turns={[{ id: 1, you: "hello", who: "Agent", text: "hi there", outcome: "PERMIT" }]} />);
    expect(screen.queryByTestId("starters")).toBeNull();
    expect(screen.getByTestId("turn-answer-text")).toHaveTextContent("hi there");
    expect(screen.getByTestId("agent-status")).toHaveTextContent("Waiting for you");
    for (const [s, w] of [["handoff", "Ready to hand off"], ["refused", "Refused"], ["held", "Waiting for approval"], ["done", "Done"], ["running", "Running"]]) {
      rerender(<AgentColumn agent={agent} status={s} />);
      expect(screen.getByTestId("agent-status")).toHaveTextContent(w);
    }
  });

  test("the dancing Ping mark shows while the agent works, and goes when it answers", () => {
    const { rerender } = render(<AgentColumn agent={agent} turns={[{ id: 1, you: "go", working: true }]} />);
    expect(within(screen.getByTestId("turns")).getByRole("status")).toHaveAttribute("aria-label", "Working on it…");
    rerender(<AgentColumn agent={agent} turns={[{ id: 1, you: "go", text: "done", who: "Agent" }]} />);
    expect(screen.queryByTestId("ping-spinner")).toBeNull();
  });

  test("slots: renderTurn replaces the turn, foot replaces the chips", () => {
    render(<AgentColumn agent={agent} turns={[{ id: 7, said: "x" }]} renderTurn={(t) => <li key={t.id} data-testid="my-turn">{t.said}!</li>} foot={<p data-testid="my-foot">prompts</p>} chips={{ label: "Chips", items: [{ id: 1, text: "c", onPick() {} }] }} />);
    expect(screen.getByTestId("my-turn")).toHaveTextContent("x!");
    expect(screen.getByTestId("my-foot")).toBeInTheDocument();
    expect(screen.queryByTestId("wtt")).toBeNull();
  });

  test("chips run their pick; a pressed chip says so", () => {
    const pick = vi.fn();
    render(<AgentColumn agent={agent} chips={{ label: "What to type", items: [{ id: "a", text: "One", onPick: pick, pressed: true }] }} />);
    fireEvent.click(screen.getByRole("button", { name: "One" }));
    expect(pick).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "One" })).toHaveAttribute("aria-pressed", "true");
  });

  describe("chat composer", () => {
    const type = (v) => fireEvent.change(screen.getByTestId("composer-input"), { target: { value: v } });
    const key = (k, extra = {}) => fireEvent.keyDown(screen.getByTestId("composer-input"), { key: k, ...extra });

    test("Enter sends the text once and clears the box; empty or running sends nothing", () => {
      const send = vi.fn();
      const { rerender } = render(<AgentColumn agent={agent} composer={{ kind: "chat", onSubmit: send }} />);
      expect(screen.getByTestId("composer-send")).toHaveAttribute("aria-disabled", "true");
      fireEvent.submit(screen.getByTestId("composer-input").closest("form"));
      expect(send).not.toHaveBeenCalled();
      type("  pay Sam  ");
      fireEvent.submit(screen.getByTestId("composer-input").closest("form"));
      expect(send).toHaveBeenCalledTimes(1);
      expect(send).toHaveBeenCalledWith("  pay Sam  ");
      expect(screen.getByTestId("composer-input")).toHaveValue("");
      rerender(<AgentColumn agent={agent} composer={{ kind: "chat", onSubmit: send, running: true }} />);
      type("again");
      fireEvent.submit(screen.getByTestId("composer-input").closest("form"));
      expect(send).toHaveBeenCalledTimes(1);
    });

    test("maxLength reaches the input", () => {
      render(<AgentColumn agent={agent} composer={{ kind: "chat", onSubmit() {}, maxLength: 400 }} />);
      expect(screen.getByTestId("composer-input")).toHaveAttribute("maxlength", "400");
    });

    test("Up and Down walk the prompts used before; Down past the newest restores the draft", () => {
      const turns = [{ id: 1, you: "first" }, { id: 2, you: "second" }, { id: 3, you: "second" }, { id: 4, you: "third" }];
      render(<AgentColumn agent={agent} turns={turns} composer={{ kind: "chat", onSubmit() {} }} />);
      type("half typed");
      key("ArrowUp"); expect(screen.getByTestId("composer-input")).toHaveValue("third");
      key("ArrowUp"); expect(screen.getByTestId("composer-input")).toHaveValue("second"); // the repeat in a row is one entry
      key("ArrowUp"); expect(screen.getByTestId("composer-input")).toHaveValue("first");
      key("ArrowUp"); expect(screen.getByTestId("composer-input")).toHaveValue("first"); // the oldest stays
      key("ArrowDown"); expect(screen.getByTestId("composer-input")).toHaveValue("second");
      key("ArrowDown"); expect(screen.getByTestId("composer-input")).toHaveValue("third");
      key("ArrowDown"); expect(screen.getByTestId("composer-input")).toHaveValue("half typed");
      key("ArrowDown"); expect(screen.getByTestId("composer-input")).toHaveValue("half typed"); // nothing newer
    });

    test("history comes from composer.history when the lab keeps it; turns with said work too; modifiers and an empty history do nothing", () => {
      const { rerender } = render(<AgentColumn agent={agent} composer={{ kind: "chat", onSubmit() {} }} />);
      key("ArrowUp"); expect(screen.getByTestId("composer-input")).toHaveValue("");
      rerender(<AgentColumn agent={agent} turns={[{ id: 1, said: "from said" }]} composer={{ kind: "chat", onSubmit() {} }} />);
      key("ArrowUp", { shiftKey: true }); expect(screen.getByTestId("composer-input")).toHaveValue("");
      key("ArrowUp"); expect(screen.getByTestId("composer-input")).toHaveValue("from said");
      rerender(<AgentColumn agent={agent} turns={[{ id: 1, said: "ignored" }]} composer={{ kind: "chat", onSubmit() {}, history: ["kept by the lab"] }} />);
      key("ArrowUp"); key("ArrowUp"); expect(screen.getByTestId("composer-input")).toHaveValue("kept by the lab");
    });

    test("typing after recalling a prompt leaves the walk (Down no longer moves)", () => {
      render(<AgentColumn agent={agent} turns={[{ id: 1, you: "one" }, { id: 2, you: "two" }]} composer={{ kind: "chat", onSubmit() {} }} />);
      key("ArrowUp"); type("two edited");
      key("ArrowDown"); expect(screen.getByTestId("composer-input")).toHaveValue("two edited");
    });

    test("controlled composer: history and the drop-down go through onChange", () => {
      const change = vi.fn();
      render(<AgentColumn agent={agent} turns={[{ id: 1, you: "old" }]} composer={{ kind: "chat", value: "now", onChange: change, onSubmit() {} }} />);
      key("ArrowUp"); expect(change).toHaveBeenCalledWith("old");
    });

    test("the drop-down lists the prompts for the selected use case and fills the box without sending", () => {
      const send = vi.fn();
      render(<AgentColumn agent={agent} composer={{ kind: "chat", onSubmit: send, suggestions: { label: "Prompts for UC12", items: [{ id: "a", text: "Show my balance" }, { id: "b", text: "What do I have?" }] } }} />);
      const sel = screen.getByTestId("prompt-suggestions");
      expect(within(sel).getAllByRole("option").map((o) => o.textContent)).toEqual(["Prompts for UC12", "Show my balance", "What do I have?"]);
      fireEvent.change(sel, { target: { value: "b" } });
      expect(screen.getByTestId("composer-input")).toHaveValue("What do I have?");
      expect(send).not.toHaveBeenCalled();
    });

    test("no drop-down when the use case has no prompts", () => {
      render(<AgentColumn agent={agent} composer={{ kind: "chat", onSubmit() {}, suggestions: { label: "x", items: [] } }} />);
      expect(screen.queryByTestId("prompt-suggestions")).toBeNull();
    });
  });

  test("run composer: one Run button, off while running", () => {
    const run = vi.fn();
    const { rerender } = render(<AgentColumn agent={agent} composer={{ kind: "run", label: "Run use case", onSubmit: run }} />);
    fireEvent.click(screen.getByRole("button", { name: "Run use case" }));
    expect(run).toHaveBeenCalledTimes(1);
    rerender(<AgentColumn agent={agent} composer={{ kind: "run", onSubmit: run, running: true }} />);
    expect(screen.getByTestId("composer-run")).toBeDisabled();
  });
});

describe("EvidenceColumn", () => {
  const props = { hops: UC1_RUN, shown: UC1_RUN, selected: 4, onSelect() {}, started: true, JsonView };

  test("four views as chips, Sequence first; the chips switch the view and the step detail stays", () => {
    render(<EvidenceColumn {...props} />);
    const tabs = within(screen.getByTestId("evidence-tabs")).getAllByRole("button").map((b) => b.textContent);
    expect(tabs).toEqual(["Sequence", "Movie reel", "Topology", "Tokens"]);
    expect(screen.getByTestId("evtab-sequence")).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("sequence-view")).toBeInTheDocument();
    expect(screen.getByTestId("step-detail")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("evtab-tokens"));
    expect(screen.getByTestId("tokens-view")).toBeInTheDocument();
    expect(screen.getByTestId("step-detail")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("evtab-topology"));
    expect(screen.getByTestId("topology-canvas")).toBeInTheDocument();
  });

  test("Movie reel as a view is the reel (no second strip under it); other views have the one-row strip", () => {
    render(<EvidenceColumn {...props} defaultView="reel" />);
    expect(document.querySelectorAll(".rl").length).toBe(1);
    fireEvent.click(screen.getByTestId("evtab-sequence"));
    expect(document.querySelectorAll(".rl").length).toBe(1);
    expect(document.querySelector(".reel-vertical")).not.toBeNull();
  });

  test("controlled view: the lab owns it (Quick Config); null shows the no-view message", () => {
    const onView = vi.fn();
    const { rerender } = render(<EvidenceColumn {...props} view="reel" onView={onView} />);
    expect(screen.getByTestId("evtab-reel")).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByTestId("evtab-tokens"));
    expect(onView).toHaveBeenCalledWith("tokens");
    expect(screen.getByTestId("evtab-reel")).toHaveAttribute("aria-pressed", "true"); // nothing moved until the lab says so
    rerender(<EvidenceColumn {...props} view={null} onView={onView} />);
    expect(screen.getByTestId("no-view")).toBeInTheDocument();
  });

  test("views limits the chips; Tokens is not offered without a JsonPane", () => {
    const { rerender } = render(<EvidenceColumn {...props} views={["sequence", "topology"]} />);
    expect(screen.queryByTestId("evtab-reel")).toBeNull();
    rerender(<EvidenceColumn {...props} JsonView={undefined} />);
    expect(screen.queryByTestId("evtab-tokens")).toBeNull();
  });

  test("slots: the lab's own view, lead, header extra, count, children and replace", () => {
    const { rerender } = render(<EvidenceColumn {...props} viewContent={{ topology: <p data-testid="my-topology">mine</p> }} view="topology" lead={<p data-testid="lead">go deeper</p>}
      headerExtra={<button type="button">Full page</button>} count="UC1 · 8 hops" hint="Click a step"><p data-testid="kept">the lab's panel</p></EvidenceColumn>);
    expect(screen.getByTestId("my-topology")).toBeInTheDocument();
    expect(screen.getByTestId("lead")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Full page" })).toBeInTheDocument();
    expect(screen.getByTestId("evidence-count")).toHaveTextContent("UC1 · 8 hops");
    expect(screen.getByTestId("kept")).toBeInTheDocument();
    rerender(<EvidenceColumn {...props} replace={<p data-testid="summary">hand-off summary</p>}><p data-testid="kept">the lab's panel</p></EvidenceColumn>);
    expect(screen.getByTestId("summary")).toBeInTheDocument();
    expect(screen.queryByTestId("evidence-tabs")).toBeNull();
    expect(screen.getByTestId("kept")).toBeInTheDocument();
  });

  test("a hint shows while no hop is selected; the dancing mark shows while the run arrives; the banner says the outcome in words", () => {
    render(<EvidenceColumn {...props} selected={null} hint="Click a step for its detail" working decision={{ outcome: "DENY", text: "Nothing reached the tool." }} />);
    expect(screen.getByText("Click a step for its detail")).toBeInTheDocument();
    expect(within(screen.getByTestId("evidence-column")).getByRole("status")).toHaveAttribute("aria-label", "Drawing the run…");
    expect(screen.getByTestId("decision")).toHaveTextContent("REFUSED");
  });

  test("nothing run yet: lanes are drawn from the whole run, no empty-state text, the count says so", () => {
    render(<EvidenceColumn hops={UC1_RUN} shown={[]} selected={null} onSelect={() => {}} started={false} JsonView={JsonView} />);
    expect(screen.getByTestId("evidence-count")).toHaveTextContent("nothing run yet");
    expect(screen.queryByTestId("sequence-empty")).toBeNull();
  });
});

describe("TokensView", () => {
  test("empty until a token is issued", () => {
    render(<TokensView shown={[]} selected={null} onSelect={() => {}} JsonView={JsonView} />);
    expect(screen.getByTestId("tokens-empty")).toBeInTheDocument();
  });
  test("the chain in order, and the exchange's claim diff through the lab's JsonPane with the changed claims marked", () => {
    const pick = vi.fn();
    render(<TokensView shown={UC1_RUN} selected={4} onSelect={pick} JsonView={JsonView} />);
    expect([...screen.getByLabelText("Tokens issued in this run, in order").querySelectorAll(".tk-chip__t b")].map((n) => n.textContent)).toEqual(["User token", "Agent token", "Delegated token"]);
    expect(screen.getByTestId("tokens-changed")).toHaveTextContent("aud, scope, client_id, act, azp");
    expect(screen.getByTestId("json-before").dataset.hot).toBe("aud,scope,client_id,act,azp");
    expect(screen.getByTestId("json-after")).toHaveTextContent("concierge-agent");
    fireEvent.click(within(screen.getByLabelText("Tokens issued in this run, in order")).getAllByRole("button")[0]);
    expect(pick).toHaveBeenCalledWith(1);
  });
  test("a refused run shows only the tokens that were issued", () => {
    render(<TokensView shown={UC1_DENY_RUN} selected={5} onSelect={() => {}} JsonView={JsonView} />);
    expect(within(screen.getByLabelText("Tokens issued in this run, in order")).getAllByRole("button")).toHaveLength(3);
  });
});

describe("useRevealedHops", () => {
  beforeEach(() => { vi.useFakeTimers(); vi.stubEnv("MODE", "development"); });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); });
  const held = UC1_RUN.map((h) => (h.n === 6 ? { ...h, verdict: "held" } : h));

  test("a new run plays from the first hop, one at a time, and stops at the end", () => {
    const { result } = renderHook(() => useRevealedHops({ hops: UC1_RUN, runKey: "a", intervalMs: 100 }));
    expect(result.current.revealed).toBe(1);
    expect(result.current.playing).toBe(true);
    act(() => { vi.advanceTimersByTime(300); });
    expect(result.current.revealed).toBe(4);
    act(() => { vi.advanceTimersByTime(2000); });
    expect(result.current.revealed).toBe(UC1_RUN.length);
    expect(result.current.playing).toBe(false);
    expect(result.current.done).toBe(true);
  });
  test("a new run key starts over; an empty run shows nothing", () => {
    const { result, rerender } = renderHook((p) => useRevealedHops(p), { initialProps: { hops: UC1_RUN, runKey: "a", intervalMs: 100 } });
    act(() => { vi.advanceTimersByTime(2000); });
    rerender({ hops: UC1_DENY_RUN, runKey: "b", intervalMs: 100 });
    expect(result.current.revealed).toBe(1);
    rerender({ hops: [], runKey: "c", intervalMs: 100 });
    expect(result.current.shown).toEqual([]);
    expect(result.current.done).toBe(false);
  });
  test("a held hop pauses the reveal; answering it (same run, new hops) carries on from there", () => {
    const { result, rerender } = renderHook((p) => useRevealedHops(p), { initialProps: { hops: held, runKey: "a", intervalMs: 100 } });
    act(() => { vi.advanceTimersByTime(3000); });
    expect(result.current.revealed).toBe(6);
    expect(result.current.held).toBe(true);
    expect(result.current.playing).toBe(false);
    expect(result.current.done).toBe(false);
    rerender({ hops: UC1_RUN, runKey: "a", intervalMs: 100 });
    expect(result.current.held).toBe(false);
    act(() => { vi.advanceTimersByTime(3000); });
    expect(result.current.revealed).toBe(UC1_RUN.length);
    expect(result.current.done).toBe(true);
  });
  test("Play / Replay: toggling at the end replays from the first hop; a hold ignores it", () => {
    const { result } = renderHook(() => useRevealedHops({ hops: UC1_RUN, runKey: "a", intervalMs: 100 }));
    act(() => { vi.advanceTimersByTime(2000); });
    act(() => { result.current.toggle(); });
    expect(result.current.revealed).toBe(1);
    expect(result.current.playing).toBe(true);
    const h = renderHook(() => useRevealedHops({ hops: held, runKey: "a", intervalMs: 100 }));
    act(() => { vi.advanceTimersByTime(3000); });
    act(() => { h.result.current.toggle(); });
    expect(h.result.current.revealed).toBe(6);
  });
  test("test mode and reduced motion show everything at once (up to a hold)", () => {
    vi.stubEnv("MODE", "test");
    const a = renderHook(() => useRevealedHops({ hops: UC1_RUN, runKey: "a" }));
    expect(a.result.current.revealed).toBe(UC1_RUN.length);
    const b = renderHook(() => useRevealedHops({ hops: held, runKey: "a" }));
    expect(b.result.current.revealed).toBe(6);
    expect(b.result.current.held).toBe(true);
  });
});
