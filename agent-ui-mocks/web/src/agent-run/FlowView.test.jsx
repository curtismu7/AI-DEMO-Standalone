import { beforeEach, describe, expect, it, vi } from "vitest";
import { animateFrom } from '../diagram-kit/animation/ArrowAnimation.jsx';
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import EvidenceColumn from "./EvidenceColumn";
import FlowView from "./FlowView";
import { useRevealedHops } from "./useRevealedHops";
import { act, renderHook } from "@testing-library/react";

const hops = [
  { n: 1, from: "agent", to: "authorize", title: "Check the transfer", label: "policy", verdict: "ok", request: '{"amount":40}', response: '{"effect":"PERMIT"}' },
  { n: 2, from: "authorize", to: "hitl", title: "Wait for approval", label: "approval", verdict: "held" },
  { n: 3, from: "hitl", to: "authorize", title: "Decision", label: "decision", verdict: "ok" },
];
const props = { hops, shown: hops.slice(0, 1), started: true, selected: null, onSelect: () => {}, runKey: "run-1" };

beforeEach(() => { cleanup(); });

describe("FlowView", () => {
  it('uses the existing starter line and adds unknown actors without losing a self-hop', () => {
    render(<FlowView {...props} hops={[]} shown={[]} />);
    expect(screen.getByTestId('flow-starter')).toHaveTextContent('The flow draws here, hop by hop, when the agent runs.');
    cleanup();
    const self = [{ n: 9, from: 'browser', to: 'browser', label: 'Evaluate', verdict: 'info' }];
    const { container } = render(<FlowView {...props} hops={self} shown={self} />);
    expect(screen.getByTestId('tp-node-browser')).toBeInTheDocument();
    expect(container.querySelectorAll('.flow-arrow')).toHaveLength(0);
    expect(container.querySelector('.packet')).not.toBeNull();
  });

  it("is opt-in and Sequence stays the default view", () => {
    const { rerender } = render(<EvidenceColumn {...props} />);
    expect(screen.getByTestId("evtab-sequence")).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByTestId("evtab-flow")).toBeNull();
    rerender(<EvidenceColumn {...props} views={["sequence", "flow"]} />);
    expect(screen.getByTestId("evtab-sequence")).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByTestId("evtab-flow"));
    expect(screen.getByTestId("evpanel")).toHaveAttribute("data-view", "flow");
    expect(screen.queryByTestId("flow-canvas")).not.toBeNull();
  });

  it("draws only the revealed route and gives its newest arrow the hop tone", () => {
    const { container, rerender } = render(<FlowView {...props} />);
    expect(container.querySelectorAll(".flow-arrow")).toHaveLength(1);
    expect(container.querySelector(".flow-arrow--now.flow-arrow--ok")).not.toBeNull();
    rerender(<FlowView {...props} shown={hops.slice(0, 2)} />);
    expect(container.querySelectorAll(".flow-arrow")).toHaveLength(2);
    expect(container.querySelector(".flow-arrow--now.flow-arrow--wait")).not.toBeNull();
  });

  it("opens the kit passport with the actual request and response", () => {
    const { container } = render(<FlowView {...props} />);
    fireEvent.click(screen.getByRole("button", { name: "Agent: show details" }));
    expect(container.querySelector(".dk-passport")).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Check the transfer" }));
    expect(screen.getByText(/amount/)).not.toBeNull();
    expect(screen.getByText(/PERMIT/)).not.toBeNull();
  });

  it("opens the Flow route's real passports from a box deep link", () => {
    const previous = window.location.href;
    window.history.replaceState({}, '', `${window.location.pathname}?box=agent`);
    const { unmount } = render(<FlowView {...props} />);
    expect(screen.getByTestId('dk-passport-agent')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Check the transfer' }));
    expect(screen.getByText(/amount/)).not.toBeNull();
    unmount();
    window.history.replaceState({}, '', previous);
  });

  it("keeps keyboard controls and maps speed factors to milliseconds", () => {
    const controls = { playing: false, held: false, revealed: 1, total: 3, speed: 650, toggle: vi.fn(), replay: vi.fn(), stepBack: vi.fn(), stepForward: vi.fn(), setSpeed: vi.fn() };
    render(<FlowView {...props} {...controls} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    fireEvent.click(screen.getByRole("button", { name: "Replay", exact: true }));
    fireEvent.click(screen.getByRole("button", { name: "Previous hop" }));
    fireEvent.click(screen.getByRole("button", { name: "Next hop" }));
    fireEvent.change(screen.getByRole("combobox", { name: "Playback speed" }), { target: { value: "2" } });
    expect(controls.toggle).toHaveBeenCalledOnce();
    expect(controls.replay).toHaveBeenCalledOnce();
    expect(controls.stepBack).toHaveBeenCalledOnce();
    expect(controls.stepForward).toHaveBeenCalledOnce();
    expect(controls.setSpeed).toHaveBeenCalledWith(325);
    expect(screen.getByRole("status")).toHaveTextContent("Hop 1 of 3");
  });

  it('rings only the deciding and end nodes at rest, while a held route stays amber', () => {
    const { container } = render(<FlowView {...props} shown={hops} />);
    expect(container.querySelector('[data-testid="tp-node-authorize"]')).toHaveAttribute('data-state', 'ok');
    expect(container.querySelector('[data-testid="tp-node-hitl"]')).toHaveAttribute('data-state', 'idle');
    const held = render(<FlowView {...props} shown={hops.slice(0, 2)} />);
    expect(held.container.querySelector('[data-testid="tp-node-hitl"]')).toHaveAttribute('data-state', 'wait');
  });

  it('leaves only the current hold active when the revealed slice moves on', () => {
    const run = [...hops, { n: 4, from: 'hitl', to: 'gateway', verdict: 'held' }];
    const { rerender } = render(<FlowView {...props} hops={run} shown={run.slice(0, 2)} />);
    rerender(<FlowView {...props} hops={run} shown={run} />);
    expect(screen.getByTestId('tp-node-authorize')).toHaveAttribute('data-state', 'idle');
    expect(screen.getByTestId('tp-node-hitl')).toHaveAttribute('data-state', 'idle');
    expect(screen.getByTestId('tp-node-gateway')).toHaveAttribute('data-state', 'wait');
    expect(document.querySelectorAll('.flow-node[data-state="wait"]')).toHaveLength(1);
  });

  it('wires replay and run changes to the player and prevents stale self-hop indexing', () => {
    const state = (step, sig, runKey = 0, replay = 0) => ({ step, sig, runKey, replay });
    expect(animateFrom(state(0, 'agent>authorize', 1, 0), state(0, 'agent>authorize', 1, 1))).toBe(0);
    expect(animateFrom(state(0, 'agent>authorize', 1, 0), state(0, 'agent>authorize', 2, 0))).toBe(0);
    expect(animateFrom(state(0, 'agent>authorize', 2, 0), state(1, 'agent>authorize|authorize>hitl', 2, 0))).toBe(1);
    const self = [{ n: 1, from: 'agent', to: 'authorize', verdict: 'ok' }, { n: 2, from: 'authorize', to: 'authorize', verdict: 'held' }];
    const { container, unmount } = render(<FlowView {...props} hops={self} shown={self} runKey="self" />);
    expect(container.querySelectorAll('.flow-arrow')).toHaveLength(1);
    expect(screen.getByTestId('tp-node-authorize')).toHaveAttribute('data-state', 'wait');
    unmount();
  });

  it("reduced motion renders the end state without packet, Play, Replay or speed", () => {
    window.matchMedia = vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    const { container } = render(<FlowView {...props} shown={hops} playing toggle={vi.fn()} replay={vi.fn()} />);
    expect(container.querySelectorAll(".flow-arrow")).toHaveLength(3);
    expect(container.querySelector(".packet")).toBeNull();
    expect(screen.queryByRole("button", { name: "Play" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Replay", exact: true })).toBeNull();
    expect(screen.queryByRole("combobox", { name: "Playback speed" })).toBeNull();
    expect(screen.getByRole("button", { name: "Previous hop" })).not.toBeNull();
    expect(screen.getByRole("button", { name: "Next hop" })).not.toBeNull();
  });
});

describe("reveal stepping", () => {
  it("Prev and Next pause, respect holds, and keep skipped hops with the previous hop", () => {
    const run = [hops[0], { ...hops[1], verdict: "skip" }, hops[2]];
    const { result } = renderHook(() => useRevealedHops({ hops: run, runKey: "steps", animate: false }));
    expect(result.current.revealed).toBe(3);
    act(() => result.current.stepBack());
    expect(result.current.revealed).toBe(1);
    act(() => result.current.stepBack());
    expect(result.current.revealed).toBe(0);
    act(() => result.current.stepForward());
    expect(result.current.revealed).toBe(2);
    expect(result.current.playing).toBe(false);
  });

  it("does not step past a hold and reports replay explicitly", () => {
    const { result } = renderHook(() => useRevealedHops({ hops, runKey: "hold", animate: false }));
    expect(result.current.revealed).toBe(2);
    expect(result.current.held).toBe(true);
    act(() => result.current.stepForward());
    expect(result.current.revealed).toBe(2);
    const before = result.current.replaySignal;
    act(() => result.current.replay());
    expect(result.current.replaySignal).toBe(before + 1);
    expect(result.current.revealed).toBe(2);
  });
});
