import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";
import CallLine from "./CallLine";
import { callOf } from "./calls";
import StepDetailPanel from "./StepDetailPanel";
import SequenceView from "./SequenceView";
import MovieReel from "./MovieReel";
// The raw CSS wrap contract is checked by test/evidence.test.mjs (Vite does not expose imported CSS here).

const call = { n: 1, from: "agent", to: "gateway", kind: "gateway-check", title: "Call", narrative: "Call", fact: "sent", request: { method: "POST", url: "https://id.example/v1/check", headers: { Authorization: "Bearer actual-key-that-must-not-appear", "X-Trace": "abc" }, body: { amount: 120 } }, response: { status: 202 } };
const answer = { n: 2, from: "gateway", to: "agent", kind: "gateway-check", title: "Answer", narrative: "Answer", fact: "received", response: { status: 403, error: "insufficient_scope" }, answers: 1 };

afterEach(cleanup);
describe("recorded API call lines", () => {
  test("draws the recorded route, tool, answer, status and a hidden secret, never the secret value", () => {
    const h = { ...call, tool: "tools/call", request: { ...call.request, url: `https://id.example/${"long/".repeat(40)}`, headers: { ...call.request.headers, "X-Api-Key": "another-hidden-secret" } } };
    render(<CallLine hop={h} tool={h.tool} />);
    const line = screen.getByTestId("api-call");
    expect(line).toHaveTextContent("POST https://id.example/long/long/");
    expect(line).toHaveTextContent("202");
    expect(line).toHaveTextContent("Authorization: <hidden>");
    expect(line).toHaveTextContent("X-Api-Key: <hidden>");
    expect(line).toHaveTextContent("X-Trace: abc");
    expect(line).not.toHaveTextContent("actual-key-that-must-not-appear");
    expect(line).not.toHaveTextContent("another-hidden-secret");
    expect(line.querySelector(".ev-call__request").className).toContain("ev-call__request");
  });
  test("an explicit reverse answer names its call and retains its own 403", () => {
    render(<CallLine hop={answer} hops={[call, answer]} />);
    expect(screen.getByTestId("api-call")).toHaveTextContent("Answer to call 1");
    expect(screen.getByTestId("api-call")).toHaveTextContent("POST https://id.example/v1/check");
    expect(screen.queryByTestId("api-call").textContent).not.toContain("202");
    expect(screen.getByText("403")).toHaveClass("ev-call__status--error");
    expect(callOf(answer, [call, answer]).response.status).toBe(403);
  });
  test("an empty object is no recorded request, a hold waits, and textual records show only their first request line", () => {
    const { rerender } = render(<CallLine hop={{ n: 1, request: {} }} />);
    expect(screen.getByTestId("api-call")).toHaveTextContent("No API call");
    expect(screen.getByTestId("api-call")).toHaveTextContent("No recorded request");
    rerender(<CallLine hop={{ ...call, response: null, verdict: "held" }} />);
    expect(screen.getByTestId("api-call")).toHaveTextContent("No answer yet");
    rerender(<CallLine hop={{ n: 4, request: "PUT /resource/next\nAuthorization: actual-key-that-must-not-appear" }} compact />);
    expect(screen.getByTestId("api-call")).toHaveTextContent("PUT /resource/next");
    rerender(<CallLine hop={{ n: 5, request: "Internal mock policy check" }} />);
    expect(screen.getByTestId("api-call")).toHaveTextContent("Internal mock policy check");
    rerender(<CallLine hop={{ n: 6, fact: "The mock policy runs inside the lab" }} />);
    expect(screen.getByTestId("api-call")).toHaveTextContent("No API call");
    expect(screen.getByTestId("api-call")).toHaveTextContent("The mock policy runs inside the lab");
  });
  test("only a unique reverse-actor hop pairs implicitly; unresolved and ambiguous answers invent no route", () => {
    expect(callOf({ n: 2, from: "gateway", to: "agent", response: { status: 200 } }, [call, { n: 2, from: "gateway", to: "agent" }]).hop).toBe(call);
    expect(callOf({ n: 3, from: "gateway", to: "agent", response: { status: 200 } }, [call, { ...call, n: 2 }, { n: 3, from: "gateway", to: "agent" }]).kind).toBe("none");
    expect(callOf({ n: 3, from: "idp", to: "agent", response: { status: 200 }, narrative: "POST /invented" }, [call, { n: 3, from: "idp", to: "agent" }]).kind).toBe("none");
    expect(callOf({ ...answer, answers: 99 }, [call, answer]).kind).toBe("none");
    expect(callOf({ ...answer, from: "unrelated", answers: 1 }, [call, answer]).kind).toBe("none");
    const independent = { ...call, n: 2, from: "agent", to: "policy" };
    const first = { ...answer, n: 3, answers: undefined };
    const second = { ...answer, n: 4, from: "policy", to: "agent", answers: undefined };
    expect(callOf(first, [call, independent, first, second]).hop).toBe(call);
    expect(callOf(second, [call, independent, first, second]).hop).toBe(independent);
  });
  test("compact long method/path content is intact; CSS permits it to wrap in test/evidence.test.mjs", () => {
    const endpoint = "authentication-context/authorize/refresh";
    render(<CallLine hop={{ ...call, request: { method: "POST", url: `https://id.example/${endpoint}` } }} compact />);
    expect(screen.getByTestId("api-call").querySelector(".ev-call__request")).toHaveTextContent(endpoint);
  });

  test("the detail, sequence and movie reel reuse the same line", () => {
    const { rerender } = render(<StepDetailPanel hops={[call]} selected={1} />);
    expect(screen.getByTestId("step-call")).toHaveTextContent("POST https://id.example/v1/check");
    rerender(<SequenceView hops={[call]} selected={1} />);
    expect(screen.getByTestId("sequence-call-1")).toHaveTextContent("POST /v1/check");
    rerender(<MovieReel hops={[call]} selected={1} />);
    expect(screen.getByTestId("reel-call-1")).toHaveTextContent("POST /v1/check");
    expect(screen.getByTestId("frame-1")).toHaveTextContent("sent");
    expect(screen.getByTestId("reel-call-1").querySelector(".ev-call__request")).toHaveTextContent("POST /v1/check");
    expect(screen.getByTestId("frame-1")).not.toHaveTextContent("POST /v1/check");
    expect(screen.getByTestId("reel-call-1").closest("li").querySelector("[data-testid='frame-1']")).toBe(screen.getByTestId("frame-1"));
    expect(screen.getByTestId("frame-1").nextElementSibling).toContainElement(screen.getByTestId("reel-call-1"));
    rerender(<StepDetailPanel hops={[{ ...call, request: {} }]} selected={1} />);
    expect(screen.getByText("No recorded request.")).toBeTruthy();
  });
});
