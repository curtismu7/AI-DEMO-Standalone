// Criterion 26 (final UI standard, 2026-12-06): the evidence column five ways, the Tokens chain and Encoder, the page-scroll chord, and the
// page holding still while a run draws. Runs in a lab that vendors agent-run/, evidence/ and diagram-kit/ (vitest + Testing Library + jsdom).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import EvidenceColumn from "./EvidenceColumn";
import TokensView from "./TokensView";
import AgentColumn from "./AgentColumn";
import { installRightDragScroll } from "./rightDragScroll";

const b64u = (v) => btoa(JSON.stringify(v)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const jwt = (header, payload) => `${b64u(header)}.${b64u(payload)}.c2ln`;
const ACCESS = jwt({ alg: "ES256", typ: "at+jwt" }, { iss: "https://idp.example", sub: "alice", aud: "https://api.example", scope: "read", jti: "at-1", iat: 1000, exp: 4600 });
const H = (n, extra = {}) => ({ n, from: "agent", to: "gateway", title: `Step ${n}`, kind: "gateway-check", verdict: "ok", mock: true, ...extra });
const hops = [H(1, { response: { status: 200, body: { access_token: ACCESS } } }), H(2, { from: "gateway", to: "mcp" })];
const base = { hops, shown: hops, started: true, selected: null, onSelect: () => {}, working: false };

beforeEach(() => { try { localStorage.clear(); } catch { /* none */ } window.history.replaceState({}, "", "/"); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("five views in every agent lab", () => {
  it("offers all five in order by default, Tokens without a JsonView, and opens on Sequence", () => {
    render(<EvidenceColumn {...base} />);
    const tabs = within(screen.getByTestId("evidence-tabs")).getAllByRole("button").map((b) => b.dataset.view);
    expect(tabs).toEqual(["sequence", "reel", "topology", "tokens", "flow"]);
    expect(screen.getByTestId("evpanel")).toHaveAttribute("data-view", "sequence");
    fireEvent.click(screen.getByTestId("evtab-tokens"));
    expect(screen.getByTestId("tokens-view")).toBeTruthy();
  });

  it("the one-row strip (aside.reel-vertical) rides under Topology and Tokens only, as a focusable labelled region", () => {
    render(<EvidenceColumn {...base} />);
    const strip = () => document.querySelector(".evcol__canvas > aside.reel-vertical");
    expect(strip()).toBeNull();
    fireEvent.click(screen.getByTestId("evtab-tokens"));
    expect(strip()).not.toBeNull();
    const region = within(strip()).getByRole("region", { name: /Steps of this run/ });
    expect(region).toHaveAttribute("tabindex", "0");
    fireEvent.click(screen.getByTestId("evtab-topology"));
    expect(strip()).not.toBeNull();
    fireEvent.click(screen.getByTestId("evtab-reel"));
    expect(strip()).toBeNull();
  });
});

describe("Run record toggle", () => {
  it("is off by default and remembered per lab (behind the lab-proxy every lab shares one origin)", () => {
    window.history.replaceState({}, "", "/lab-a/");
    render(<EvidenceColumn {...base} />);
    const toggle = screen.getByTestId("toggle-run-record");
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByTestId("run-record")).toBeNull();
    fireEvent.click(toggle);
    expect(screen.getByTestId("run-record")).toBeTruthy();
    expect(localStorage.getItem("cal.ev.record:lab-a")).toBe("on");
    cleanup();
    window.history.replaceState({}, "", "/lab-b/");
    render(<EvidenceColumn {...base} />);
    expect(screen.getByTestId("toggle-run-record")).toHaveAttribute("aria-pressed", "false");
    cleanup();
    window.history.replaceState({}, "", "/lab-a/#chat");
    render(<EvidenceColumn {...base} />);
    expect(screen.getByTestId("toggle-run-record")).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("run-record")).toBeTruthy();
  });
});

describe("Tokens: the chain, the decoder and the Encoder", () => {
  it("a run with no tokens says so and still offers Decode your own token and the Encoder, with no empty cards", () => {
    render(<TokensView shown={[H(1)]} selected={null} onSelect={() => {}} />);
    expect(screen.getByTestId("tokens-empty")).toHaveTextContent(/No token/);
    expect(screen.getByText("Decode your own token")).toBeTruthy();
    expect(screen.queryByTestId(/^token-card-/)).toBeNull();
    fireEvent.click(screen.getByTestId("tokens-mode-encode"));
    expect(screen.getByTestId("tokens-encoder")).toBeTruthy();
    expect(screen.getByTestId("encoder-claims").value).toMatch(/"sub"/);
  });

  it("a token that does not decode gets a card that says so with its raw text; the rest of the chain still draws", () => {
    const bad = "eyJub3QganNvbg.eyJhbHNvIG5vdA.c2ln";
    render(<TokensView shown={[H(1, { request: { body: { assertion: bad } } }), ...hops]} selected={null} onSelect={() => {}} />);
    expect(screen.getByTestId("token-card-1")).toHaveTextContent(/could not be read/i);
    expect(screen.getByTestId("token-card-1")).toHaveTextContent(bad);
    expect(screen.getByTestId("token-card-2")).toHaveTextContent("Access token");
  });

  it("a token the lab masks is listed as masked and never decoded", () => {
    const shown = [H(1, { request: { headers: { authorization: `Bearer ${ACCESS.slice(0, 20)}…` } } }), ...hops];
    render(<TokensView shown={shown} selected={null} onSelect={() => {}} />);
    expect(screen.getByTestId("token-card-1")).toHaveTextContent(/masked/i);
    expect(screen.queryByTestId("token-card-2")).toBeNull();
    expect(document.body.textContent).not.toContain("alice");
  });

  it("WebCrypto unavailable: the throwaway key is off with the reason, and keep and none still work", async () => {
    vi.stubGlobal("crypto", {});
    render(<TokensView shown={hops} selected={null} onSelect={() => {}} />);
    fireEvent.click(screen.getByTestId("tokens-mode-encode"));
    const throwaway = screen.getByRole("radio", { name: /throwaway/i });
    expect(throwaway).toBeDisabled();
    expect(screen.getByTestId("encoder-no-crypto")).toHaveTextContent(/secure/i);
    expect(screen.getByTestId("encoder-note")).toHaveTextContent(/Unchanged/);
    fireEvent.click(screen.getByRole("radio", { name: /alg: none/i }));
    await waitFor(() => expect(screen.getByTestId("encoder-note")).toHaveTextContent(/alg none/));
  });

  it("never fetches while encoding, even when signing with a throwaway key", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    render(<TokensView shown={hops} selected={null} onSelect={() => {}} />);
    fireEvent.click(screen.getByTestId("tokens-mode-encode"));
    fireEvent.change(screen.getByTestId("encoder-claims"), { target: { value: JSON.stringify({ sub: "mallory" }) } });
    await waitFor(() => expect(screen.getByTestId("encoder-note")).toHaveTextContent(/Tampered/));
    fireEvent.click(screen.getByRole("radio", { name: /throwaway/i }));
    await waitFor(() => expect(screen.getByTestId("encoder-note")).toHaveTextContent(/throwaway key/), { timeout: 5000 });
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe("the page scrolls, not the panels", () => {
  const ev = (type, init) => { const e = new MouseEvent(type, { bubbles: true, cancelable: true, ...init }); document.body.dispatchEvent(e); return e; };
  it("a right click alone keeps the browser's menu; the left-then-right drag scrolls and swallows the click", () => {
    const panel = document.createElement("div");
    panel.className = "fullscreen--fixed";
    let top = 100;
    Object.defineProperty(panel, "scrollTop", { configurable: true, get: () => top, set: (v) => { top = v; } });
    document.body.appendChild(panel);
    const off = installRightDragScroll();
    try {
      expect(ev("mousedown", { button: 2, buttons: 2 }).defaultPrevented).toBe(false);
      expect(ev("contextmenu", { button: 2, buttons: 2 }).defaultPrevented).toBe(false);
      window.dispatchEvent(new MouseEvent("mouseup", { button: 2, buttons: 0 }));
      ev("mousedown", { button: 0, buttons: 1, clientY: 200 });
      expect(ev("mousedown", { button: 2, buttons: 3, clientY: 200 }).defaultPrevented).toBe(true);
      expect(ev("contextmenu", { button: 2, buttons: 3 }).defaultPrevented).toBe(true);
      const move = new MouseEvent("mousemove", { bubbles: true, cancelable: true, buttons: 3, clientY: 150 });
      window.dispatchEvent(move);
      expect(top).toBe(150);
      expect(document.documentElement.classList.contains("rds-dragging")).toBe(true);
      window.dispatchEvent(new MouseEvent("mouseup", { button: 0, buttons: 0 }));
      const click = new MouseEvent("click", { bubbles: true, cancelable: true });
      window.dispatchEvent(click);
      expect(click.defaultPrevented).toBe(true);
    } finally {
      off();
      panel.remove();
    }
    expect(document.documentElement.classList.contains("rds-dragging")).toBe(false);
  });
});

describe("during a run the page holds still", () => {
  it("does not scroll the page while the newest turn is working, and nudges it once the run ends", () => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({ top: 900, bottom: 1300, left: 0, right: 400, width: 400, height: 400, x: 0, y: 900, toJSON() {} });
    const scrollBy = vi.fn();
    vi.stubGlobal("scrollBy", scrollBy);
    window.scrollBy = scrollBy;
    const agent = { name: "Agent" };
    const composer = { kind: "chat", onSubmit: () => {} };
    const turns = (extra) => [{ id: 1, you: "Book it" }, { id: 2, text: "", ...extra }];
    const { rerender } = render(<AgentColumn agent={agent} composer={composer} turns={turns({ working: true, steps: [H(1)] })} />);
    scrollBy.mockClear();
    rerender(<AgentColumn agent={agent} composer={composer} turns={turns({ working: true, steps: [H(1), H(2)] })} />);
    rerender(<AgentColumn agent={agent} composer={composer} turns={turns({ working: true, steps: [H(1), H(2), H(3)] })} />);
    expect(scrollBy).not.toHaveBeenCalled();
    act(() => { rerender(<AgentColumn agent={agent} composer={composer} turns={turns({ working: false, text: "Booked.", steps: [H(1), H(2), H(3)] })} />); });
    expect(scrollBy).toHaveBeenCalled();
  });
});
