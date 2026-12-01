import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Beat, { receiptSeconds } from "./Beat.jsx";

const at = (seconds) => new Date(Date.now() + seconds * 1000).toISOString();
const receipt = (extra = {}) => ({ outcome: "receipt", receipt: { id: "rc-1", expiresAt: at(125) }, ...extra });

function deferred() {
  let resolve;
  const promise = new Promise((yes) => { resolve = yes; });
  return { promise, resolve };
}

function open(props = {}) {
  const composerRef = { current: document.createElement("input") };
  document.body.appendChild(composerRef.current);
  const view = render(<Beat title="Approve moving $300?" onApprove={async () => receipt()} onDeny={async () => ({ outcome: "denied" })} composerRef={composerRef} {...props} />);
  return { ...view, composerRef };
}

const media = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });

describe("Beat receipt transition", () => {
  beforeEach(() => {
    vi.useRealTimers();
    window.matchMedia = media;
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  it("removes the receipt at exit without replacing the stable card", async () => {
    const { container, composerRef, rerender } = open({ phase: "receipt", receiptId: "rc-1", expiresAt: at(125) });
    const card = container.firstChild;
    expect(screen.getByRole("group", { name: "Approval receipt" })).toHaveAttribute("data-motion-phase", "receipt");
    await act(async () => {
      rerender(<Beat title="Approved" phase="lapsed" receiptId="rc-1" expiresAt="" composerRef={composerRef} />);
    });
    expect(container.firstChild).toBe(card);
    await waitFor(() => expect(screen.queryByRole("group", { name: "Approval receipt" })).not.toBeInTheDocument());
    expect(screen.getAllByText("Lapsed")).not.toHaveLength(0);
  });
});

describe("Beat", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.useFakeTimers();
    window.matchMedia = vi.fn(media);
  });
  afterEach(() => {
    cleanup();
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  it("rounds a deadline up to one at the fractional millisecond before expiry", () => {
    expect(receiptSeconds(Date.now() + 0.001, Date.now())).toBe(1);
    expect(receiptSeconds(Date.now(), Date.now())).toBe(0);
  });

  it("keeps one keyed container through approval, denied, failed and lapsed phases", () => {
    const { container, rerender } = open();
    const card = container.firstChild;
    expect(card).toHaveClass("beat");
    for (const phase of ["receipt", "denied", "failed", "lapsed", "approval"]) {
      rerender(<Beat title="Approve moving $300?" phase={phase} receiptId="rc-1" expiresAt={at(30)} />);
      expect(container.firstChild).toBe(card);
      expect(card.querySelector("input, textarea")).toBeNull();
    }
  });

  it("shows controlled failure honestly and keeps the decision buttons available", () => {
    open({ phase: "failed" });
    expect(screen.getByText("Failed")).toHaveAttribute("data-tone", "deny");
    expect(screen.queryByText("Lapsed")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Approve" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Deny" })).toBeInTheDocument();
  });

  it("shows a controlled executed response as completed, never lapsed", () => {
    open({ phase: "executed", receiptId: "rc-1" });
    expect(screen.getByText("Executed", { selector: ".chip" })).toHaveAttribute("data-tone", "ok");
    expect(within(screen.getByRole("group", { name: "Execution confirmation" })).getByText("The approved action was executed.")).toBeInTheDocument();
    expect(screen.getByText("rc-1")).toBeInTheDocument();
    expect(screen.queryByText("Lapsed")).not.toBeInTheDocument();
  });

  it("renders a server-returned failed phase as Failed, not a pending approval", async () => {
    const onOutcome = vi.fn();
    const { container } = open({ onApprove: async () => ({ phase: "failed", message: "The gateway did not record that decision." }), onOutcome });
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Approve" })));
    expect(container.firstChild).toHaveAttribute("data-phase", "failed");
    expect(screen.getByText("Failed", { selector: ".chip" })).toHaveAttribute("data-tone", "deny");
    expect(screen.queryByText("Waiting")).not.toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("The gateway did not record that decision.");
    expect(screen.getByRole("button", { name: "Approve" })).toBeInTheDocument();
    expect(onOutcome).toHaveBeenCalledWith(expect.objectContaining({ phase: "failed", outcome: "failed" }));
  });

  it("renders a server-returned executed phase as completed", async () => {
    const onOutcome = vi.fn();
    open({ onApprove: async () => ({ phase: "executed", receiptId: "rc-1" }), onOutcome });
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Approve" })));
    expect(screen.getByText("Executed", { selector: ".chip" })).toHaveAttribute("data-tone", "ok");
    expect(within(screen.getByRole("group", { name: "Execution confirmation" })).getByText("The approved action was executed.")).toBeInTheDocument();
    expect(screen.getByText("rc-1")).toBeInTheDocument();
    expect(screen.queryByText("Lapsed")).not.toBeInTheDocument();
    expect(onOutcome).toHaveBeenCalledWith(expect.objectContaining({ phase: "executed", outcome: "executed", receiptId: "rc-1" }));
  });

  it("moves focus into the stable card on phase changes and restores it to the composer", () => {
    const { container, composerRef, rerender, unmount } = open();
    const card = container.firstChild;
    expect(card).toHaveFocus();
    card.querySelector("button").focus();
    rerender(<Beat title="Approved" phase="receipt" receiptId="rc-1" expiresAt={at(30)} composerRef={composerRef} />);
    expect(container.firstChild).toBe(card);
    expect(card).toHaveFocus();
    unmount();
    expect(composerRef.current).toHaveFocus();
  });

  it("locks submit synchronously for an atomic double click", async () => {
    const call = deferred();
    const onApprove = vi.fn(() => call.promise);
    const { container } = open({ onApprove });
    const approve = screen.getByRole("button", { name: "Approve" });
    fireEvent.click(approve);
    fireEvent.click(approve);
    expect(onApprove).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Approving…" })).toHaveAttribute("aria-disabled", "true");
    await act(async () => call.resolve(receipt()));
    expect(container.firstChild).toHaveTextContent("Approved");
  });

  it("keeps the prompt and reports failed approval and denial without a success outcome", async () => {
    const onOutcome = vi.fn();
    const { rerender } = open({ onApprove: async () => { throw new Error("Server refused"); }, onOutcome });
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Approve" })));
    expect(screen.getByRole("alert")).toHaveTextContent("Server refused");
    expect(screen.getByRole("button", { name: "Approve" })).toBeInTheDocument();
    expect(onOutcome).toHaveBeenCalledWith(expect.objectContaining({ outcome: "failed", phase: "approval" }));
    rerender(<Beat title="Approve moving $300?" onDeny={async () => ({ outcome: "failed", message: "No response" })} onOutcome={onOutcome} />);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Deny" })));
    expect(screen.getByRole("alert")).toHaveTextContent("No response");
    expect(screen.queryByText("Denied")).not.toBeInTheDocument();
  });

  it("reports an outcome and counts receipt expiry exactly with the wait-word Lapsed", async () => {
    const onOutcome = vi.fn();
    const { container } = open({ onOutcome });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Approve" })); await Promise.resolve(); });
    expect(onOutcome).toHaveBeenCalledWith(expect.objectContaining({ outcome: "receipt", phase: "receipt", receipt: "rc-1" }));
    expect(screen.getByText("2:05 remaining")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(124999));
    expect(screen.queryByText("Lapsed")).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByText("Lapsed")).toHaveAttribute("data-tone", "wait");
    expect(container.firstChild).toBe(container.querySelector(".beat"));
    expect(screen.getByText("0:00 remaining")).toBeInTheDocument();
    expect(onOutcome).toHaveBeenLastCalledWith(expect.objectContaining({ outcome: "lapsed", phase: "lapsed", receipt: "rc-1" }));
  });

  it("keeps a controlled executed outcome after its receipt locally expires, without losing the receipt id", async () => {
    const onOutcome = vi.fn();
    const { container, rerender, composerRef } = open({ phase: "receipt", receiptId: "rc-1", expiresAt: at(30), onOutcome });
    act(() => vi.advanceTimersByTime(30000));
    expect(container.firstChild).toHaveAttribute("data-phase", "lapsed");
    rerender(<Beat title="Approved" phase="executed" receiptId="rc-1" expiresAt={at(-1)} composerRef={composerRef} onOutcome={onOutcome} />);
    expect(container.firstChild).toHaveAttribute("data-phase", "executed");
    expect(within(screen.getByRole("group", { name: "Execution confirmation" })).getByText("rc-1")).toBeInTheDocument();
    expect(screen.queryByText("Lapsed")).not.toBeInTheDocument();
    rerender(<Beat title="Approved" phase="receipt" receiptId="rc-1" expiresAt={at(-1)} composerRef={composerRef} onOutcome={onOutcome} />);
    expect(container.firstChild).toHaveAttribute("data-phase", "lapsed");
    expect(onOutcome).toHaveBeenCalledTimes(1); // the authoritative transition does not emit another local expiry
  });

  it("renders a past receipt as lapsed on mount without starting a timer", () => {
    open({ phase: "receipt", receiptId: "old-1", expiresAt: at(-1) });
    expect(screen.getAllByText("Lapsed")).not.toHaveLength(0);
  });

  it("treats invalid expiry as an error, not a live countdown", () => {
    const onReset = vi.fn();
    open({ phase: "receipt", receiptId: "rc-1", expiresAt: "not-a-date", onReset });
    expect(screen.getByRole("alert")).toHaveTextContent("Invalid receipt expiry");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onReset).toHaveBeenCalledOnce();
  });

  it("checks the server's expire result before claiming expiry", async () => {
    const onExpire = vi.fn(async () => ({ outcome: "failed", message: "Expire failed" }));
    open({ onExpire });
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Let it expire" })));
    expect(screen.getByRole("alert")).toHaveTextContent("Expire failed");
    expect(screen.getByRole("button", { name: "Approve" })).toBeInTheDocument();
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it("ignores stale async answers and never clears a newer generation's busy flag", async () => {
    const first = deferred();
    const second = deferred();
    const onApprove = vi.fn().mockImplementationOnce(() => first.promise).mockImplementationOnce(() => second.promise);
    const { rerender } = open({ onApprove, phase: "approval" });
    fireEvent.click(screen.getByRole("button", { name: "Approve" }));
    rerender(<Beat title="A new request" runKey="new" onApprove={onApprove} />);
    fireEvent.click(screen.getByRole("button", { name: "Approve" }));
    await act(async () => first.resolve(receipt({ receipt: "stale" })));
    expect(screen.queryByText("stale")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Approving…" })).toHaveAttribute("aria-disabled", "true");
    await act(async () => second.resolve(receipt({ receipt: "fresh" })));
    expect(screen.getByText("fresh")).toBeInTheDocument();
  });

  it("does not invent a Deny action or approve without a server action", async () => {
    const onOutcome = vi.fn();
    open({ onApprove: undefined, onDeny: undefined, onOutcome });
    expect(screen.queryByRole("button", { name: "Deny" })).not.toBeInTheDocument();
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Approve" })));
    expect(screen.getByRole("alert")).toHaveTextContent("Nothing was sent");
    expect(screen.getByRole("button", { name: "Approve" })).toBeInTheDocument();
    expect(onOutcome).toHaveBeenCalledWith(expect.objectContaining({ outcome: "failed", phase: "approval" }));
  });

  it("rejects a successful response with no receipt and accepts custom steps", async () => {
    const onOutcome = vi.fn();
    open({ onApprove: async () => ({}), steps: ["Request", "Approver", "Receipt"], onOutcome });
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual(["Request", "Approver", "Receipt"]);
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Approve" })); await Promise.resolve(); });
    expect(screen.getByRole("alert")).toHaveTextContent("no receipt");
    expect(screen.queryByText("Approved")).not.toBeInTheDocument();
    expect(onOutcome).toHaveBeenCalledWith(expect.objectContaining({ outcome: "failed" }));
  });

  it("keeps a receipt lapsed after a controlled prop render and cancels its timers", async () => {
    const onOutcome = vi.fn();
    const { rerender, container, unmount } = open({ phase: "receipt", receiptId: "rc-1", expiresAt: at(30), onOutcome });
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByText("0:29 remaining")).toBeInTheDocument();   // the countdown is live, scheduled on window.setTimeout
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    act(() => vi.advanceTimersByTime(29000));
    expect(screen.getAllByText("Lapsed")).not.toHaveLength(0);
    await act(async () => rerender(<Beat phase="receipt" receiptId="rc-1" onOutcome={onOutcome} />));
    expect(container.firstChild).toHaveAttribute("data-phase", "lapsed");
    expect(onOutcome).toHaveBeenCalledTimes(1);
    rerender(<Beat phase="receipt" receiptId="fresh-2" runKey="fresh" expiresAt={at(30)} />);   // a new run re-arms the countdown
    expect(container.firstChild).toHaveAttribute("data-phase", "receipt");
    const timerCountBeforeUnmount = vi.getTimerCount();
    expect(timerCountBeforeUnmount).toBeGreaterThan(0);
    unmount();
    expect(vi.getTimerCount()).toBeLessThan(timerCountBeforeUnmount);
    act(() => vi.runAllTimers());
    expect(onOutcome).toHaveBeenCalledTimes(1);                       // no late lapsed outcome after unmount
  });

  it("honors reduced motion through CSS, with no inline animation or Motion dependency", () => {
    window.matchMedia.mockImplementation(() => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
    open({ phase: "receipt", receiptId: "rc-1", expiresAt: at(30) });
    expect(screen.getByRole("group", { name: "Approval receipt" })).not.toHaveAttribute("style");
  });

  it("announces state changes, not each countdown tick", () => {
    const { rerender } = open();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    rerender(<Beat title="Approved" phase="receipt" receiptId="rc-1" expiresAt={at(30)} />);
    expect(screen.getByRole("status")).toHaveTextContent("Approved. Receipt rc-1.");
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByRole("status")).toHaveTextContent("Approved. Receipt rc-1.");
  });
});
