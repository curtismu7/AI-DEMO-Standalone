// Criterion 25 (final UI standard, owner 2026-12-06): the visitor controls the chat: "Show each step" and Start over.
// Written before the code (Tier 2). The switch's neutral (never red) on state is a CSS rule, checked in a real browser.
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import AgentColumn from "./AgentColumn";
import AgentRunLayout from "./AgentRunLayout";
import Beat from "./Beat";
import EvidenceColumn from "./EvidenceColumn";

beforeEach(() => { localStorage.clear(); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

const agent = { initials: "A", name: "Refund agent" };
const H = (n, o = {}) => ({ n, from: "agent", to: "gateway", kind: "gateway-check", title: `Ask the policy ${n}`, narrative: "x", fact: "f", ...o });
const ev = (hops = []) => <EvidenceColumn hops={hops} shown={hops} selected={null} onSelect={() => {}} onCloseDetail={() => {}} started={hops.length > 0} />;
const settle = () => act(() => new Promise((r) => setTimeout(r, 60)));
const deferred = () => { let resolve; let reject; const p = new Promise((a, b) => { resolve = a; reject = b; }); return { p, resolve, reject }; };
const done = { id: 1, you: "refund $5", text: "Refunded $5.", steps: [H(1), H(2)] };

// A lab in miniature: it owns the run, the hold and the clear; the shared column only calls it.
function Lab({ start = [done], held = false, deny, approve = vi.fn(), onStartOver, labId, heldAt, denyHeld, running = false, extra = {} }) {
  const [turns, setTurns] = useState(start);
  const [hold, setHold] = useState(held);
  const [gen, setGen] = useState(0);
  const [busy, setBusy] = useState(running);
  const clear = (info) => { onStartOver?.(info); setGen(info.generation); setTurns([]); setHold(false); setBusy(false); };
  const beat = hold ? <Beat title="Approve the refund?" generation={gen} onApprove={approve} onDeny={deny} /> : null;
  return (
    <AgentRunLayout labId={labId} onStartOver={clear} heldAt={heldAt} denyHeld={denyHeld}
      agent={<AgentColumn agent={agent} status={hold ? "held" : busy ? "running" : "done"} beat={beat} turns={turns}
        starter={{ title: "Hi, I move refunds", blurb: "Pick a prompt" }} chips={{ label: "Try one", items: [{ id: "a", text: "refund $5", onPick: () => {} }] }}
        composer={{ kind: "chat", running: busy, onSubmit: (t) => setTurns((x) => [...x, { id: x.length + 1, you: t, text: "ok", steps: [H(1)] }]) }} {...extra} />}
      evidence={ev(turns.length ? [H(1)] : [])} />
  );
}
const stepsSwitch = () => screen.getByRole("switch", { name: "Show each step" });
const startOver = () => screen.getByTestId("start-over");

describe("Show each step", () => {
  test("on by default: each reply lists its steps", () => {
    render(<Lab />);
    expect(stepsSwitch()).toBeChecked();
    expect(screen.getByTestId("turn-steps")).toBeInTheDocument();
  });
  test("off: the reply keeps its words and result, and says in real text how many steps are hidden", () => {
    render(<Lab />);
    fireEvent.click(stepsSwitch());
    expect(stepsSwitch()).not.toBeChecked();
    expect(screen.queryByTestId("turn-steps")).toBeNull();
    expect(screen.getByTestId("turn-answer-text")).toHaveTextContent("Refunded $5.");
    expect(screen.getByTestId("steps-hidden")).toHaveTextContent("2 steps hidden. The evidence shows each one.");
  });
  test("one hidden step is said in the singular", () => {
    render(<Lab start={[{ ...done, steps: [H(1)] }]} />);
    fireEvent.click(stepsSwitch());
    expect(screen.getByTestId("steps-hidden")).toHaveTextContent(/^1 step hidden\./);
  });
  test("the evidence does not change, and a held run's approval card is never hidden", () => {
    render(<Lab held deny={() => Promise.resolve()} start={[{ ...done, extra: <div className="approval" data-testid="appr">Approve?</div> }]} />);
    fireEvent.click(stepsSwitch());
    expect(screen.getByTestId("beat")).toBeVisible();
    expect(screen.getByTestId("appr")).toBeVisible();
    expect(screen.getByTestId("evidence-column")).toBeInTheDocument();
  });
  test("a lab's own renderTurn is told whether to show steps", () => {
    const renderTurn = vi.fn((t, opts) => <li key={t.id} data-testid="own-turn">{opts?.showSteps ? "steps" : "result only"}</li>);
    render(<Lab extra={{ renderTurn }} />);
    expect(screen.getByTestId("own-turn")).toHaveTextContent("steps");
    fireEvent.click(stepsSwitch());
    expect(screen.getByTestId("own-turn")).toHaveTextContent("result only");
  });
  test("the choice survives a reload, per lab", () => {
    const { unmount } = render(<Lab labId="/a/" />);
    fireEvent.click(stepsSwitch());
    unmount();
    render(<Lab labId="/a/" />);
    expect(stepsSwitch()).not.toBeChecked();
    cleanup();
    render(<Lab labId="/b/" />);
    expect(stepsSwitch()).toBeChecked();
  });
  test("Story turns steps on while it runs and gives the remembered choice back after", () => {
    render(<Lab labId="/a/" />);
    fireEvent.click(stepsSwitch());
    act(() => { window.dispatchEvent(new CustomEvent("story:view", { detail: { on: true } })); });
    expect(stepsSwitch()).toBeChecked();
    expect(screen.getByTestId("turn-steps")).toBeInTheDocument();
    act(() => { window.dispatchEvent(new CustomEvent("story:view", { detail: { on: false } })); });
    expect(stepsSwitch()).not.toBeChecked();
  });
});

describe("Start over", () => {
  test("aria-disabled until something has run, with a reason, and it stays focusable", () => {
    render(<Lab start={[]} />);
    const b = startOver();
    expect(b).toHaveAttribute("aria-disabled", "true");
    expect(b).not.toBeDisabled();
    expect(document.getElementById(b.getAttribute("aria-describedby"))).toHaveTextContent(/nothing to start over/i);
  });
  test("a lab that passes no onStartOver gets the button disabled with a reason, never a fake clear", () => {
    render(<AgentColumn agent={agent} turns={[done]} composer={{ kind: "chat", onSubmit: () => {} }} />);
    const b = startOver();
    expect(b).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(b);
    expect(screen.getByText("refund $5")).toBeInTheDocument();
    expect(document.getElementById(b.getAttribute("aria-describedby")).textContent).toMatch(/Reset the lab/);
  });
  test("one click, no confirm: clears to the greeting with the Try one chips, announces, and leaves the cursor in the type box", async () => {
    const f = vi.fn();
    render(<Lab onStartOver={f} />);
    fireEvent.click(startOver());
    await settle();
    expect(f).toHaveBeenCalledOnce();
    expect(f.mock.calls[0][0].generation).toBe(1);
    expect(screen.queryByText("refund $5", { selector: ".turn__said" })).toBeNull();
    expect(screen.getByTestId("starters")).toHaveTextContent("Hi, I move refunds");
    expect(screen.getByTestId("wtt")).toBeInTheDocument();
    expect(screen.getByTestId("start-over-announce")).toHaveTextContent("Started over");
    expect(document.activeElement).toBe(screen.getByTestId("composer-input"));
    expect(startOver()).toHaveAttribute("aria-disabled", "true");
  });
  test("each Start over bumps the generation", async () => {
    const f = vi.fn();
    render(<Lab onStartOver={f} />);
    fireEvent.click(startOver());
    fireEvent.submit(screen.getByTestId("composer-input").closest("form"), {});
    fireEvent.change(screen.getByTestId("composer-input"), { target: { value: "again" } });
    fireEvent.submit(screen.getByTestId("composer-input").closest("form"));
    fireEvent.click(startOver());
    await settle();
    expect(f.mock.calls.map((c) => c[0].generation)).toEqual([1, 2]);
  });
  test("during a run it stops it (the lab clears) and keeps the settings: steps choice, width, place", async () => {
    render(<Lab running labId="/a/" />);
    fireEvent.click(stepsSwitch());
    fireEvent.keyDown(screen.getByRole("separator"), { key: "Home" });
    fireEvent.click(screen.getByRole("button", { name: "Float the agent over the page" }));
    expect(startOver()).not.toHaveAttribute("aria-disabled");
    fireEvent.click(startOver());
    await settle();
    expect(screen.getByTestId("agent-status")).not.toHaveTextContent("Running");
    expect(stepsSwitch()).not.toBeChecked();
    expect(screen.getByTestId("agent-column")).toHaveClass("agentcol--floating");
    expect(localStorage.getItem("agent-run.width:/a/")).toBe("320");
  });
  test("Start over and the steps switch stay usable while a beat is open", () => {
    render(<Lab held deny={() => Promise.resolve()} />);
    expect(startOver()).not.toHaveAttribute("aria-disabled");
    expect(stepsSwitch()).not.toHaveAttribute("aria-disabled");
    expect(screen.getByTestId("composer-send")).toHaveAttribute("aria-disabled", "true");
  });
  test("during a hold it calls the lab's deny once, never approve, and clears only after the deny answers", async () => {
    const d = deferred();
    const deny = vi.fn(() => d.p);
    const approve = vi.fn();
    const f = vi.fn();
    render(<Lab held deny={deny} approve={approve} onStartOver={f} />);
    fireEvent.click(startOver());
    fireEvent.click(startOver());
    await settle();
    expect(deny).toHaveBeenCalledOnce();
    expect(f).not.toHaveBeenCalled();
    expect(screen.getByTestId("beat")).toBeInTheDocument();
    await act(async () => { d.resolve(true); await d.p; });
    await settle();
    expect(f).toHaveBeenCalledOnce();
    expect(approve).not.toHaveBeenCalled();
    expect(screen.queryByTestId("beat")).toBeNull();
  });
  test("a failed deny clears nothing: the card stays pending with Try again, a status line says so; a second Start over clears and the line stays until the next run", async () => {
    const deny = vi.fn(() => Promise.reject(new Error("PingID did not answer.")));
    const f = vi.fn();
    render(<Lab held deny={deny} onStartOver={f} heldAt="PingID" />);
    fireEvent.click(startOver());
    await settle();
    expect(f).not.toHaveBeenCalled();
    expect(screen.getByTestId("beat")).toHaveAttribute("data-phase", "pending");
    expect(screen.getByTestId("beat-error")).toHaveTextContent("Try again");
    const line = screen.getByTestId("start-over-note");
    expect(line).toHaveAttribute("role", "status");
    expect(line).toHaveTextContent("The held call could not be denied at PingID: deny it there");
    fireEvent.click(startOver());
    await settle();
    expect(deny).toHaveBeenCalledOnce();
    expect(f).toHaveBeenCalledOnce();
    expect(screen.getByTestId("start-over-note")).toHaveTextContent("could not be denied at PingID");
    fireEvent.change(screen.getByTestId("composer-input"), { target: { value: "next" } });
    fireEvent.submit(screen.getByTestId("composer-input").closest("form"));
    await settle();
    expect(screen.queryByTestId("start-over-note")).toBeNull();
  });
  test("a deny that resolves false counts as failed", async () => {
    const f = vi.fn();
    render(<Lab held deny={() => Promise.resolve(false)} onStartOver={f} />);
    fireEvent.click(startOver());
    await settle();
    expect(f).not.toHaveBeenCalled();
    expect(screen.getByTestId("start-over-note")).toBeInTheDocument();
  });
  test("a hold shown as a turn's approval card (no Beat) is denied through the lab's denyHeld", async () => {
    const denyHeld = vi.fn(() => Promise.resolve());
    const f = vi.fn();
    render(<Lab denyHeld={denyHeld} onStartOver={f} start={[{ ...done, extra: <div className="approval">Approve?</div> }]} />);
    fireEvent.click(startOver());
    await settle();
    expect(denyHeld).toHaveBeenCalledOnce();
    expect(f).toHaveBeenCalledOnce();
  });
  test("during Story it tells the lab, so the lab ends the Story", async () => {
    const f = vi.fn();
    render(<Lab onStartOver={f} />);
    act(() => { window.dispatchEvent(new CustomEvent("story:view", { detail: { on: true } })); });
    fireEvent.click(startOver());
    await settle();
    expect(f.mock.calls[0][0].story).toBe(true);
  });
  test("it works from a floating agent", async () => {
    const f = vi.fn();
    render(<Lab onStartOver={f} />);
    fireEvent.click(screen.getByRole("button", { name: "Float the agent over the page" }));
    fireEvent.click(startOver());
    await settle();
    expect(f).toHaveBeenCalledOnce();
  });
  test("it works from the agent's own window", async () => {
    const frame = document.createElement("iframe");
    document.body.appendChild(frame);
    const doc = frame.contentDocument;
    const fw = { document: doc, closed: false, focus() {}, addEventListener() {}, removeEventListener() {}, close() { this.closed = true; } };
    vi.spyOn(window, "open").mockImplementation(() => fw);
    const f = vi.fn();
    render(<Lab onStartOver={f} />);
    fireEvent.click(screen.getByRole("button", { name: "Open the agent in its own window" }));
    await settle();
    fireEvent.click(within(doc.body).getByTestId("start-over"));
    await settle();
    expect(f).toHaveBeenCalledOnce();
    expect(doc.activeElement).toBe(within(doc.body).getByTestId("composer-input"));
  });
});
