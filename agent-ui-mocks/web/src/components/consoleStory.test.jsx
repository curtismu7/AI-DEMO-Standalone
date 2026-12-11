// Auto Story through ConsoleViews (spec docs/specs/2026-12-10-console-auto-story.md). Console is "site", Details is the evidence view,
// one real AgentColumn and the existing run move between them; the external shell receives one Story control.
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useCallback, useState } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import AgentColumn from "../agent-run/AgentColumn";
import ConsoleViews from "../agent-run/ConsoleViews";
import ShellBar from "../top-menu/ShellBar";
import useAutoStory from "../story/useAutoStory.js";
import { createAutoHost } from "../story/autoHost.js";

vi.mock("../story/useAutoStory.js", async (load) => {
  const mod = await load();
  return { default: vi.fn(mod.default) };
});

const LAB = "/console-story/";
const prompts = [{ id: "a", text: "refund $120", outcome: "allowed" }];
const site = { story: { header: "Console Story", lead: "A generated walk of the actual run." } };
const hops = [{ n: 1, kind: "prompt", from: "browser", to: "agent", verdict: "ok", title: "The prompt", mock: true, request: { body: { text: "refund $120" } }, response: { body: { text: "Answer." } } }];

function Fixture({ start = "console", mode = "mock", storyData = {}, answerHold = () => {}, runHops = () => hops }) {
  const [turns, setTurns] = useState([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [viewState, setViewState] = useState({ view: start, extra: null, demoStory: { value: "demo", onChange: () => {} } });
  const ask = (text) => {
    setTurns((old) => [...old, { id: old.length, you: text, who: "Agent", text: "The refund is recorded." }]);
    setDraft("");
  };
  const effectiveMode = mode ?? storyData.mode;
  const story = { site, mode: effectiveMode, modeKnown: effectiveMode === "mock" || effectiveMode === "real", sendPrompt: ask, answerHold, runHops, ...storyData };
  const onViewChange = useCallback((view, extra, demoStory) => setViewState({ view, extra, demoStory }), []);
  return <>
    <ShellBar brand={{ mark: "CS", name: "Console Story" }} demoStory={viewState.demoStory} extra={viewState.extra} />
    <ConsoleViews externalHeader labId={LAB} prompts={prompts} story={story} busy={busy}
      onViewChange={onViewChange}
      agent={<AgentColumn agent={{ name: "Console agent" }} turns={turns} composer={{ kind: "chat", value: draft, onChange: setDraft, running: busy, onSubmit: () => ask(draft) }} />}
      layoutProps={{ evidence: <aside data-testid="console-story-evidence"><div data-testid="turn-answer-text">The refund is recorded.</div><div data-testid="evidence-column"><span data-hop-index="1">Prompt hop</span></div></aside> }}
      run={{ hops, shown: hops, live: { shown: hops, done: true, playing: false }, mode: "mock", runKey: "one" }}
      details={(slot) => <main data-testid="console-story-details">{slot}<p>Details</p></main>} />
  </>;
}

const storyHost = (api, mode = api.mode) => createAutoHost({ api: () => ({ ...api, mode }), site, prompts, root: document, isVisible: () => true });

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "getClientRects").mockImplementation(function () { return this.classList.contains("story-spotlight") ? [] : [{}]; });
  localStorage.clear(); sessionStorage.clear();
  window.history.replaceState(null, "", `${LAB}?story=1`);
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({ overrides: null }) }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

test("Console supplies the actual view, run and hold interface to the canonical Story host", async () => {
  render(<Fixture />);
  await waitFor(() => expect(useAutoStory).toHaveBeenCalled());
  const call = useAutoStory.mock.calls.at(-1)[0];
  expect(call.enabled).toBe(true);
  expect(call.site).toEqual(site);
  expect(call.prompts).toEqual(prompts);
  expect(call.api.view).toBe("site");
  expect(call.api.mode).toBe("mock");
  expect(call.api.modeKnown).toBe(true);
  expect(call.api.runHops()).toEqual(hops);
  expect(document.querySelector('[data-testid="site-panel"]')).toContainElement(screen.getByTestId("composer-input"));
  await waitFor(() => expect(document.querySelector(".story-bar")).toBeInTheDocument());
  expect(screen.getByRole("button", { name: "Next" })).toBeInTheDocument();
});

test("hold approval stays Mock-only and an omitted resolution remains pending", async () => {
  const answerHold = vi.fn();
  const { unmount } = render(<Fixture answerHold={answerHold} storyData={{ held: true, holdApproved: false }} />);
  const api = useAutoStory.mock.calls.at(-1)[0].api;
  expect(api.held).toBe(true);
  expect(api.holdApproved).toBe(false);
  const { host: mockHost } = storyHost(api);
  mockHost.send({ prompt: { hold: true } });
  expect(answerHold).toHaveBeenCalledExactlyOnceWith(true);
  unmount();
  render(<Fixture />);
  const live = useAutoStory.mock.calls.at(-1)[0].api;
  expect("holdApproved" in live).toBe(false);
  const { host: realHost } = storyHost(live, "real");
  await expect(realHost.send({ prompt: { hold: true } })).resolves.toBeUndefined();
  expect(answerHold).toHaveBeenCalledTimes(1);
});

test("a generated walk starts on Console, opens Details and exits without another prompt", async () => {
  render(<Fixture />);
  await waitFor(() => expect(document.querySelector(".story-bar")).toBeInTheDocument());
  expect(document.querySelector(".console-grid")).toBeInTheDocument();
  for (let i = 0; i < 7; i++) {
    const send = screen.queryByTestId("composer-send");
    if (send && send.textContent === "Send" && !send.disabled && document.querySelector(".story-bar")?.textContent.includes("Your turn")) {
      fireEvent.click(send);
    } else if (screen.queryByRole("button", { name: "Show details" })) {
      fireEvent.click(screen.getByRole("button", { name: "Show details" }));
    } else fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await act(() => new Promise((resolve) => setTimeout(resolve, 80)));
  }
  await waitFor(() => expect(screen.getByTestId("console-story-details")).toBeInTheDocument());
  fireEvent.click(screen.getByRole("button", { name: "Exit" }));
  await waitFor(() => expect(document.querySelector(".story-bar")).toBeNull());
  expect(document.querySelector(".console-grid")).toBeInTheDocument();
  expect(screen.getAllByText("The refund is recorded.").length).toBeGreaterThan(0);
  expect(screen.getByTestId("composer-input")).toHaveValue("");
});

test("external shell carries exactly one Story toggle and unknown mode prevents startup", async () => {
  render(<Fixture />);
  await waitFor(() => expect(document.querySelector(".story-bar")).toBeInTheDocument());
  expect(document.querySelectorAll('[data-testid="story-toggle"]')).toHaveLength(1);
  expect(screen.getByTestId("story-toggle-story")).toHaveAttribute("aria-pressed", "true");
  cleanup();
  window.history.replaceState(null, "", LAB);
  render(<Fixture mode={null} />);
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
  expect(useAutoStory.mock.calls.at(-1)[0].api.modeKnown).toBe(false);
  expect(document.querySelector(".story-bar")).toBeNull();
});
