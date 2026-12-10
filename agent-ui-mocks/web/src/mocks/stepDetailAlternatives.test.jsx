import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { StepDetailAlternative, StepDetailMock } from "./StepDetailMock";
import { UC1_DENY_RUN, UC1_RUN } from "../evidence/fixtures";

afterEach(() => { cleanup(); document.documentElement.style.removeProperty("--fs"); });

const rail = () => screen.getByRole("group", { name: "Steps in this run" });

describe("Step detail visual alternatives", () => {
  it.each(["brief", "technical", "guided"])("keeps the real permitted run in %s", (variant) => {
    render(<StepDetailAlternative variant={variant} hops={UC1_RUN} selected={5} onSelect={() => {}} />);
    if (variant === "technical") expect(screen.getByRole("region", { name: "Step 5 detail" })).toBeInTheDocument();
    expect(rail()).toBeInTheDocument();
    expect(screen.getAllByText("Gateway", { exact: true }).length).toBeGreaterThan(0);
    expect(screen.getAllByTestId("step-call")[0]).toHaveTextContent("POST");
    const alternative = screen.getByTestId(variant === "brief" ? "step-detail-brief" : variant === "technical" ? "step-detail-technical" : "step-detail-guided");
    expect(alternative).toBeInTheDocument();
    if (variant !== "technical") {
      const summary = within(alternative).getByText(/technical evidence|Request, response and filter chain/).closest("summary");
      expect(summary).toBeInTheDocument();
      expect(within(alternative).getAllByTestId("step-detail")[0]).not.toBeVisible();
      fireEvent.click(summary);
      expect(within(summary.closest("details")).getByRole("region", { name: "Step 5 detail" })).toBeInTheDocument();
      expect(within(summary.closest("details")).getByTestId("sdp-fact-answered")).toHaveTextContent("Gateway");
    }
    expect(screen.queryByText("undefined")).not.toBeInTheDocument();
  });

  it("brief opens the incumbent only on request, with all technical evidence intact", () => {
    render(<StepDetailAlternative variant="brief" hops={UC1_DENY_RUN} selected={6} onSelect={() => {}} />);
    expect(screen.getByTestId("denial-reasons")).toHaveTextContent("insufficient_scope");
    expect(screen.getByTestId("refusal-checks")).toHaveTextContent("Scope");
    expect(screen.getAllByTestId("step-detail")[0]).not.toBeVisible();
    fireEvent.click(screen.getByText("Show all technical evidence").closest("summary"));
    expect(screen.getByTestId("sdp-facts")).toHaveTextContent("gateway scope check");
    expect(screen.getByTestId("step-detail")).toBeVisible();
    expect(screen.getByTestId("decision")).toHaveTextContent("gateway scope check");
    expect(screen.getByTestId("rfc-toggle")).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("sdp-narrative")).toHaveTextContent("No tool code ran.");
    fireEvent.click(screen.getByText("Show all technical evidence").closest("summary"));
    expect(screen.getByTestId("step-detail")).not.toBeVisible();
  });

  it("brief says a skipped tool did not run, without claiming completion", () => {
    render(<StepDetailAlternative variant="brief" hops={UC1_DENY_RUN} selected={7} onSelect={() => {}} />);
    expect(screen.getByRole("heading", { name: "The requested step did not run" })).toBeInTheDocument();
    expect(screen.queryByText("The requested step completed")).not.toBeInTheDocument();
    expect(screen.getByTestId("brief-decision")).toHaveTextContent("not in this path");
    expect(screen.getByText("Earlier gateway checks")).toHaveClass("sdm-subheading");
    expect(document.querySelector(".sdm-dossier--skip")).not.toHaveClass("sdm-dossier--permit");
    expect(getComputedStyle(document.querySelector(".sdm-dossier--skip")).borderColor).not.toBe(getComputedStyle(document.querySelector(".sdm-rail__step[data-verdict='deny']")).borderColor);
    expect(screen.getByTestId("refusal-checks")).toHaveTextContent("the token does not carry accounts:read");
    expect(screen.getAllByTestId("nothing-changed")[0]).toHaveTextContent("did not run");
  });

  it("guided shows gateway checks and recorded changes without rederiving the shared evidence", () => {
    const { rerender } = render(<StepDetailAlternative variant="guided" hops={UC1_RUN} selected={5} onSelect={() => {}} />);
    expect(screen.getByTestId("guided-checks")).toHaveTextContent("Signature");
    expect(screen.getByTestId("guided-checks")).toHaveTextContent("Scope");
    rerender(<StepDetailAlternative variant="guided" hops={UC1_RUN} selected={4} onSelect={() => {}} />);
    expect(screen.getByTestId("guided-changes")).toHaveTextContent("scope");
    expect(screen.getByTestId("guided-kv")).toHaveTextContent("token-exchange");
  });

  it("brief never calls an unsuccessful HTTP response completed", () => {
    const failed = { ...UC1_RUN[4], response: { ...UC1_RUN[4].response, status: 503 } };
    const hops = UC1_RUN.map((hop, index) => index === 4 ? failed : hop);
    render(<StepDetailAlternative variant="brief" hops={hops} selected={5} onSelect={() => {}} />);
    expect(screen.getByRole("heading", { name: "The requested step returned an unsuccessful response" })).toBeInTheDocument();
    expect(screen.queryByText("The requested step completed")).not.toBeInTheDocument();
    expect(screen.getByTestId("brief-decision")).toHaveTextContent("done");
  });

  it("brief only calls a recorded successful outcome completed", () => {
    const pending = UC1_RUN.map((hop) => ({ ...hop, verdict: undefined, decision: undefined }));
    render(<StepDetailAlternative variant="brief" hops={pending} selected={5} onSelect={() => {}} />);
    expect(screen.getByRole("heading", { name: "The requested step’s recorded outcome" })).toBeInTheDocument();
    expect(screen.queryByText("The requested step completed")).not.toBeInTheDocument();
  });

  it.each([{ verdict: "held" }, { decision: { outcome: "HOLD" } }])("brief never calls a held step completed: %s", (state) => {
    const held = { ...UC1_RUN[6], ...state };
    render(<StepDetailAlternative variant="brief" hops={UC1_RUN.map((hop) => hop.n === 7 ? held : hop)} selected={7} onSelect={() => {}} />);
    expect(screen.getByRole("heading", { name: "The requested step’s recorded outcome" })).toBeInTheDocument();
    expect(screen.queryByText("The requested step completed")).not.toBeInTheDocument();
    expect(document.querySelector(".sdm-dossier--permit")).toBeNull();
  });

  it("brief reads an unsuccessful textual HTTP response through the shared call parser", () => {
    const failed = { ...UC1_RUN[6], response: "HTTP/1.1 503 Service Unavailable" };
    render(<StepDetailAlternative variant="brief" hops={UC1_RUN.map((hop) => hop.n === 7 ? failed : hop)} selected={7} onSelect={() => {}} />);
    expect(screen.getByRole("heading", { name: "The requested step returned an unsuccessful response" })).toBeInTheDocument();
    expect(screen.queryByText("The requested step completed")).not.toBeInTheDocument();
    expect(document.querySelector(".sdm-dossier--permit")).toBeNull();
  });

  it("brief never calls an obligation step completed", () => {
    const held = { ...UC1_RUN[6], verdict: "obligation", decision: undefined };
    render(<StepDetailAlternative variant="brief" hops={UC1_RUN.map((hop) => hop.n === 7 ? held : hop)} selected={7} onSelect={() => {}} />);
    expect(screen.getByRole("heading", { name: "The requested step’s recorded outcome" })).toBeInTheDocument();
    expect(screen.queryByText("The requested step completed")).not.toBeInTheDocument();
    expect(document.querySelector(".sdm-dossier--permit")).toBeNull();
  });

  it("an operational error after gateway success is neither a policy refusal nor a completed call", () => {
    const failed = { ...UC1_RUN[6], verdict: "error", response: { ...UC1_RUN[6].response, status: 503 }, stages: undefined };
    render(<StepDetailAlternative variant="brief" hops={UC1_RUN.map((hop) => hop.n === 7 ? failed : hop)} selected={7} onSelect={() => {}} />);
    expect(screen.getByRole("heading", { name: "The step returned an error" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "The control stopped the call" })).not.toBeInTheDocument();
    expect(screen.queryByText("Checks completed before this outcome")).not.toBeInTheDocument();
    expect(screen.queryByTestId("refusal-checks")).not.toBeInTheDocument();
    expect(screen.queryByText("The requested step completed")).not.toBeInTheDocument();
  });

  it("guided labels an operational error without claiming an expected policy outcome", () => {
    const failed = { ...UC1_RUN[6], verdict: "error", response: { ...UC1_RUN[6].response, status: 503 } };
    render(<StepDetailAlternative variant="guided" hops={UC1_RUN.map((hop) => hop.n === 7 ? failed : hop)} selected={7} onSelect={() => {}} />);
    expect(screen.getByRole("heading", { name: "Recorded error explanation" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Why this outcome is expected" })).not.toBeInTheDocument();
  });

  it("technical uses the intact shared panel without changing its controls", () => {
    render(<StepDetailAlternative variant="technical" hops={UC1_RUN} selected={4} onSelect={() => {}} />);
    expect(screen.getByTestId("step-detail")).toBeInTheDocument();
    expect(screen.getByTestId("claim-diff")).toHaveTextContent("concierge-agent");
    expect(screen.getByRole("button", { name: "RFC info" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Larger text" })).toBeInTheDocument();
  });

  it("walkthrough exposes the refusal, its specification and the skipped tool without simulating a different run", () => {
    const { rerender } = render(<StepDetailAlternative variant="guided" hops={UC1_DENY_RUN} selected={6} onSelect={() => {}} />);
    expect(screen.getByTestId("guided-explanation")).toHaveTextContent("insufficient_scope");
    expect(screen.getByRole("heading", { name: "Why this outcome is expected" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Previous step" })[0]).toBeInTheDocument();
    expect(screen.getByTestId("step-detail")).not.toBeVisible();
    fireEvent.click(screen.getByText("Request, response and filter chain").closest("summary"));
    expect(screen.getByTestId("step-detail")).toBeVisible();
    expect(screen.getByTestId("sdp-narrative")).toHaveTextContent("No tool code ran.");
    rerender(<StepDetailAlternative variant="guided" hops={UC1_DENY_RUN} selected={7} onSelect={() => {}} />);
    expect(screen.getByTestId("guided-explanation")).toHaveTextContent("the gateway refused it");
    expect(screen.getByRole("heading", { name: "Why nothing happened" })).toBeInTheDocument();
    expect(screen.getAllByTestId("nothing-changed")[0]).toHaveTextContent("did not run");
    expect(screen.getByText("Request, response and filter chain").closest("details")).toHaveAttribute("open");
    expect(screen.getByTestId("sdp-narrative")).toHaveTextContent("the gateway refused it");
    expect(screen.queryByTestId("sdp-facts")).not.toBeInTheDocument();
  });

  it("selects rail steps and supports arrow-key navigation without rerunning", () => {
    const calls = [];
    render(<StepDetailAlternative variant="guided" hops={UC1_RUN} selected={5} onSelect={(n) => calls.push(n)} />);
    const current = screen.getByRole("button", { name: /5 of 8 Gateway/ });
    expect(current).toHaveAttribute("aria-current", "step");
    current.focus();
    fireEvent.keyDown(current, { key: "ArrowRight" });
    expect(calls).toEqual([6]);
    expect(document.activeElement).toHaveTextContent("Authorize");
    fireEvent.click(document.activeElement);
    expect(calls).toEqual([6, 6]);
  });

  it("omits an unknown selection and reports an empty run", () => {
    const { rerender } = render(<StepDetailAlternative variant="brief" hops={UC1_RUN} selected={99} />);
    expect(screen.queryByRole("region", { name: /Step .* detail/ })).not.toBeInTheDocument();
    rerender(<StepDetailAlternative variant="brief" hops={[]} selected={null} />);
    expect(screen.getByText("No step to inspect.")).toBeInTheDocument();
  });
});

describe("Step Detail comparison harness", () => {
  it("shares selection and fixture scenario across alternatives and the incumbent", () => {
    render(<StepDetailMock />);
    expect(screen.getByTestId("step-detail-variant")).toHaveValue("guided");
    expect(screen.getByTestId("step-detail-scenario")).toHaveValue("deny");
    expect(screen.getByTestId("guided-explanation")).toHaveTextContent("insufficient_scope");
    fireEvent.change(screen.getByTestId("step-detail-variant"), { target: { value: "brief" } });
    expect(screen.getAllByTestId("step-detail")[0]).not.toBeVisible();
    fireEvent.change(screen.getByTestId("step-detail-scenario"), { target: { value: "permit" } });
    expect(screen.queryByTestId("denial-reasons")).not.toBeInTheDocument();
    expect(screen.getByTestId("brief-decision")).toHaveTextContent("PERMIT");
    fireEvent.click(screen.getByRole("button", { name: /4 of 8 Exchange/ }));
    fireEvent.change(screen.getByTestId("step-detail-variant"), { target: { value: "incumbent" } });
    expect(screen.getByRole("region", { name: "Step 4 detail" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Reset comparison/ }));
    expect(screen.getByTestId("step-detail-scenario")).toHaveValue("deny");
    expect(screen.getByTestId("step-detail-variant")).toHaveValue("guided");
    expect(screen.getByRole("button", { name: /6 of 7 Refused/ })).toHaveAttribute("aria-current", "step");
  });

  it("uses native disclosures and supports the shared theme control", () => {
    render(<StepDetailMock />);
    const summary = document.querySelector("summary");
    expect(summary).toBeInTheDocument();
    expect(screen.getByTestId("step-detail")).not.toBeVisible();
    fireEvent.click(summary);
    expect(screen.getByTestId("step-detail")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "View: theme and text size" }));
    fireEvent.click(screen.getByRole("button", { name: "Dark" }));
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    expect(screen.getByTestId("mode-real")).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByTestId("mode-real")).toHaveAttribute("title", "Comparison mock only: Real is unavailable.");
    fireEvent.click(screen.getByTestId("mode-real"));
    expect(screen.getByTestId("mode-mock")).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Large" }));
    expect(document.documentElement.style.getPropertyValue("--fs")).toBe("18px");
    fireEvent.click(screen.getByRole("button", { name: "Small" }));
    expect(document.documentElement.style.getPropertyValue("--fs")).toBe("14px");
  });
});
