// The A3 (WP-J) beat slot in AgentColumn. Separate from agent-run.test.jsx so the existing suite is never edited.
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import AgentColumn from "./AgentColumn.jsx";
import Beat from "./Beat.jsx";

const cssText = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "agent-run.css"), "utf8");

const agent = { initials: "AI", name: "Helper", actingFor: "you" };
const chat = (extra = {}) => ({ kind: "chat", onSubmit: vi.fn(), running: false, placeholder: "Ask", ...extra });
const media = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });

beforeEach(() => {
  vi.useFakeTimers();
  window.matchMedia = vi.fn(media);
});
afterEach(() => {
  cleanup();
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("AgentColumn beat slot", () => {
  it("renders the beat inside the dock above the Now line and the composer", () => {
    render(<AgentColumn agent={agent} now={{ word: "Held", text: "Waiting for approval.", state: "held", announce: "Held." }}
      composer={chat()} beat={<Beat title="Approve $300?" onApprove={async () => ({ receipt: "r-1", expiresAt: new Date(Date.now() + 60000).toISOString() })} />} />);
    const dock = document.querySelector(".agentcol__dock");
    const card = screen.getByRole("region", { name: "Approval" });
    expect(dock.contains(card)).toBe(true);
    const now = screen.getByTestId("now-line");
    expect(dock.contains(now)).toBe(true);                    // D1: the Now line moved into the dock
    expect(now).toHaveClass("now", "agentcol__now");            // the new class plus the old hook, the test id unchanged
    expect(card.compareDocumentPosition(now) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(now.compareDocumentPosition(screen.getByTestId("composer-input")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(document.querySelector(".agentcol > .agentcol__now")).toBeNull();  // no second Now line above the body
  });

  it("focus goes into the beat and returns to the composer when it closes", () => {
    const beat = <Beat title="Approve?" onApprove={async () => ({ receipt: "r-1" })} />;
    const { rerender } = render(<AgentColumn agent={agent} composer={chat()} beat={beat} />);
    expect(screen.getByRole("region", { name: "Approval" })).toHaveFocus();
    rerender(<AgentColumn agent={agent} composer={chat()} beat={null} />);
    expect(screen.getByTestId("composer-input")).toHaveFocus();
  });

  it("holds focus on the same card while its phase changes (no re-key)", () => {
    const { rerender } = render(<AgentColumn agent={agent} composer={chat()} beat={<Beat title="Approve?" phase="approval" onApprove={async () => ({ receipt: "r-1" })} />} />);
    const card = screen.getByRole("region", { name: "Approval" });
    rerender(<AgentColumn agent={agent} composer={chat()} beat={<Beat title="Approve?" phase="receipt" receiptId="r-1" onApprove={async () => ({ receipt: "r-1" })} />} />);
    expect(screen.getByRole("region", { name: "Approval" })).toBe(card);
    expect(card).toHaveFocus();
  });

  it("greys Send while a beat is open, says why, and never submits", () => {
    const onSubmit = vi.fn();
    render(<AgentColumn agent={agent} composer={chat({ onSubmit })} turns={[{ id: "t1", you: "Move $300", text: "I need an approval." }]}
      beat={<Beat title="Approve?" onApprove={async () => ({ receipt: "r-1" })} />} />);
    const input = screen.getByTestId("composer-input");
    const send = screen.getByTestId("composer-send");
    fireEvent.change(input, { target: { value: "Do it anyway" } });
    expect(send).toHaveAttribute("aria-disabled", "true");
    const why = document.getElementById(send.getAttribute("aria-describedby"));
    expect(why.textContent).toMatch(/approval/i);
    fireEvent.click(send);
    fireEvent.submit(send.closest("form"));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(send.className).not.toMatch(/danger/);
  });

  it("locks the Run composer too, and lifts the lock when the beat closes", () => {
    const onSubmit = vi.fn();
    const composer = { kind: "run", onSubmit, running: false, label: "Run" };
    const { rerender } = render(<AgentColumn agent={agent} composer={composer} beat={<Beat title="Approve?" onApprove={async () => ({ receipt: "r-1" })} />} />);
    const run = screen.getByTestId("composer-run");
    expect(run).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(run);
    expect(onSubmit).not.toHaveBeenCalled();
    rerender(<AgentColumn agent={agent} composer={composer} beat={null} />);
    expect(screen.getByTestId("composer-run")).not.toHaveAttribute("aria-disabled");
    fireEvent.click(screen.getByTestId("composer-run"));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("keeps the composer reason when the agent is busy instead of the beat reason", () => {
    render(<AgentColumn agent={agent} composer={chat({ running: true })} turns={[{ id: "t1", you: "Hi", working: true }]}
      beat={<Beat title="Approve?" onApprove={async () => ({ receipt: "r-1" })} />} />);
    const send = screen.getByTestId("composer-send");
    expect(send).toHaveAttribute("aria-disabled", "true");
    expect(document.getElementById(send.getAttribute("aria-describedby")).textContent).toMatch(/working/i);
  });

  it("leaves a plain chat untouched when no beat is passed", () => {
    const onSubmit = vi.fn();
    render(<AgentColumn agent={agent} composer={chat({ onSubmit })} turns={[{ id: "t1", you: "Hi", text: "Hello." }]} />);
    fireEvent.change(screen.getByTestId("composer-input"), { target: { value: "Hello" } });
    fireEvent.click(screen.getByTestId("composer-send"));
    expect(onSubmit).toHaveBeenCalledWith("Hello");
  });

  it("collapses the starter prompts to one row once the chat is talking", () => {
    const { container, rerender } = render(<AgentColumn agent={agent} composer={chat()} chips={{ label: "What to type", items: [{ id: "a", text: "Move $300", onPick: vi.fn() }] }} />);
    expect(container.querySelector(".agentcol").getAttribute("data-talking")).toBeNull();
    rerender(<AgentColumn agent={agent} composer={chat()} turns={[{ id: "t1", you: "Move $300", text: "Held." }]} chips={{ label: "What to type", items: [{ id: "a", text: "Move $300", onPick: vi.fn() }] }} />);
    expect(container.querySelector(".agentcol")).toHaveAttribute("data-talking", "true");
  });

  it("still marks the column as having an open beat for the layout", () => {
    const { container, rerender } = render(<AgentColumn agent={agent} composer={chat()} />);
    expect(container.querySelector(".agentcol")).not.toHaveAttribute("data-beat");
    rerender(<AgentColumn agent={agent} composer={chat()} beat={<Beat title="Approve?" onApprove={async () => ({ receipt: "r-1" })} />} />);
    expect(container.querySelector(".agentcol")).toHaveAttribute("data-beat", "open");
  });

  it("lab beat content keeps its own keyboard behaviour: Enter submits a code, arrows move a radio group", () => {
    const verify = vi.fn();
    function MfaBody() {
      return (
        <form onSubmit={(e) => { e.preventDefault(); verify(); }}>
          <label htmlFor="code">Code</label>
          <input id="code" name="code" inputMode="numeric" />
          <div role="radiogroup" aria-label="Method">
            <button type="button" role="radio" aria-checked="true">Push</button>
            <button type="button" role="radio" aria-checked="false">Code</button>
          </div>
        </form>
      );
    }
    render(<AgentColumn agent={agent} composer={chat()} beat={<Beat title="Verify" onApprove={async () => ({ receipt: "r-1" })}><MfaBody /></Beat>} />);
    const code = screen.getByLabelText("Code");
    fireEvent.change(code, { target: { value: "123456" } });
    fireEvent.submit(code.closest("form"));
    expect(verify).toHaveBeenCalledTimes(1);
    const group = screen.getByRole("radiogroup", { name: "Method" });
    expect(group).toBeInTheDocument();
    fireEvent.keyDown(group, { key: "ArrowRight" });          // bubbles into the card without a submit
    expect(verify).toHaveBeenCalledTimes(1);
  });

  it("contains a crashing card, preserves the chat and returns focus to the composer", () => {
    const onOutcome = vi.fn();
    const onBeatReset = vi.fn();
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    function BrokenApproval() { throw new Error("Approval chunk unavailable"); }
    render(<AgentColumn agent={agent} composer={chat()} beat={<BrokenApproval onOutcome={onOutcome} />} onBeatReset={onBeatReset} />);
    expect(screen.getByRole("alert")).toHaveTextContent("The approval card could not load. Try again.");
    expect(document.querySelector(".agentcol__who")).toHaveTextContent("Helper acting for you");
    expect(screen.getByRole("region", { name: "Agent" })).toBeInTheDocument();
    expect(onOutcome).toHaveBeenCalledWith(expect.objectContaining({ outcome: "failed", phase: "approval" }));
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onBeatReset).toHaveBeenCalledOnce();
    consoleError.mockRestore();
  });

  it("does not announce the beat through the Now live region", () => {
    render(<AgentColumn agent={agent} now={null} composer={chat()} beat={<Beat title="Approve?" onApprove={async () => ({ receipt: "r-1" })} />} />);
    expect(screen.getByTestId("now-announce")).toBeEmptyDOMElement();
  });
});

describe("A3 stylesheet contract (final-ui §4.5, §3.9)", () => {
  const wide = cssText.slice(cssText.lastIndexOf("@media (min-width: 900px)"));
  const narrow = cssText.slice(cssText.indexOf("@media (max-width: 899px)"), cssText.indexOf("/* The beat slot"));

  it("D1: at 900px and wider the column is sticky beside the evidence, capped by the viewport", () => {
    expect(wide).toMatch(/\.agentcol \{[^}]*position: sticky/);
    expect(wide).toMatch(/\.agentcol \{[^}]*top: var\(--s-4\)/);
    expect(wide).toMatch(/\.agentcol \{[^}]*max-height: calc\(100dvh - 2 \* var\(--s-4\)\)/);
  });

  it("the column never hides its overflow (that broke the sticky dock), only the transcript scrolls", () => {
    expect(cssText).not.toMatch(/\.agentcol \{[^}]*overflow: hidden/);
    expect(cssText).toMatch(/\.agentcol__scroll \{[^}]*overflow-y: auto/);
  });

  it("below 900px the evidence column comes first and the dock sticks to the bottom of the screen", () => {
    expect(narrow).toMatch(/\.evcol \{ order: -1/);
    expect(narrow).toMatch(/\.agentcol__dock \{[^}]*position: sticky; bottom: 0/);
  });

  it("the beat sits in the dock and the starter prompts collapse to one row once the chat is talking", () => {
    expect(cssText).toMatch(/\.agentcol__beat \{[^}]*padding/);
    expect(cssText).toMatch(/\.agentcol\[data-talking\] \.agentcol__foot \.wtt__list \{[^}]*flex-wrap: nowrap/);
    expect(cssText).toMatch(/\.agentcol__dock > \.agentcol__now \{[^}]*border-bottom: 0/);
  });

  it("the approval card is the warn tint with a 1px edge and no side stripe, tokens only", () => {
    const beat = cssText.match(/(^|\n)\.beat \{([^}]*)\}/)[2];
    expect(beat).toContain("border: 1px solid var(--status-warn)");
    expect(beat).toContain("background: var(--warn-bg)");
    expect(beat).not.toContain("border-left");
    expect(cssText).toMatch(/\.beat__notice\[data-tone="error"\] \{[^}]*background: var\(--deny-bg\)/);
    expect(cssText).toMatch(/\.beat__steps li\[data-state="current"\] \{[^}]*font-weight: var\(--w-bold\)/);
    expect(cssText).not.toMatch(/\.beat[^{]*\{[^}]*#[0-9a-fA-F]{3,8}/);
    expect(cssText).not.toMatch(/\.beat[^{]*\{[^}]*rgba\(/);
  });

  it("the picker opts into base-select inside @supports, with blue group headings and neutral options", () => {
    const supports = cssText.slice(cssText.indexOf("@supports (appearance: base-select)"));
    expect(supports.length).toBeGreaterThan(0);
    expect(supports).toMatch(/select\.wtt__select, select\.wtt__select::picker\(select\)/);
    expect(supports).toMatch(/appearance: base-select/);
    expect(supports).toMatch(/select\.agentcol__suggest::picker\(select\)/);
    expect(supports).toMatch(/::picker\(select\) \{[^}]*background: var\(--surface\)/);
    expect(supports).toMatch(/::picker\(select\) \{[^}]*border: 1px solid var\(--border\)/);
    expect(supports).toMatch(/optgroup \{[^}]*color: var\(--link\)/);
    expect(supports).toMatch(/optgroup \{[^}]*font-weight: 700/);
    expect(supports).toMatch(/optgroup \{[^}]*font-size: var\(--fs-sm\)/);
    expect(supports).toMatch(/optgroup option \{[^}]*color: var\(--text\)/);
    expect(supports).toMatch(/optgroup option \{[^}]*font-weight: 400/);
    expect(supports).toMatch(/option:checked \{[^}]*background: var\(--surface-2\)/);
  });
});
