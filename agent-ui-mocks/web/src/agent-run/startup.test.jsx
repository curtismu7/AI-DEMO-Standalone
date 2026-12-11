import { beforeEach, describe, expect, test } from "vitest";
import { startupDestination, startupRoute, startupState } from "./startup.js";

beforeEach(() => { window.history.replaceState(null, "", "/"); sessionStorage.clear(); });
const DETAIL_TABS = ["gate", "diagram", "talk"];

describe("shared Console startup", () => {
  test("an ordinary bare load ignores storage and a stored Details tab", () => {
    window.history.replaceState({ tab: "gate", consoleView: "details" }, "", "/");
    sessionStorage.setItem("agentRun.console:/a-lab/", JSON.stringify("details"));
    expect(startupDestination({ hash: "", detailTabs: DETAIL_TABS, fallbackTab: "gate" })).toEqual({ view: "console", tab: "console" });
  });

  test("host-owned explicit Console, Details and Diagram routes retain their destinations", () => {
    for (const [input, expected] of [
      [{ hash: "#console", explicitTab: "console" }, { view: "console", tab: "console" }],
      [{ hash: "#gate", explicitTab: "gate" }, { view: "details", tab: "gate" }],
      [{ hash: "#diagram", explicitTab: "diagram" }, { view: "details", tab: "diagram" }],
      [{ hash: "", explicitTab: "gate" }, { view: "details", tab: "gate" }],
      [{ search: "?details=1", hash: "#console", explicitTab: "gate" }, { view: "console", tab: "console" }],
      [{ search: "?classic=1", hash: "#diagram", explicitTab: "diagram" }, { view: "details", tab: "diagram" }],
      [{ search: "?details=1" }, { view: "details", tab: "gate" }],
      [{ search: "?classic=1" }, { view: "console", tab: "console" }],
    ]) expect(startupDestination({ ...input, detailTabs: DETAIL_TABS, fallbackTab: "gate" })).toEqual(expected);
    expect(() => startupDestination({ hash: "#other", explicitTab: "other", detailTabs: DETAIL_TABS, fallbackTab: "gate" })).toThrow("Unknown initial Details route");
  });

  test("the helper supplies no host-only route names or history-state key", () => {
    const destination = startupDestination({ hash: "#evidence" });
    expect(destination).toEqual({ view: "details", tab: "details" });
    expect(startupState(destination)).toEqual({ tab: "details", consoleView: "details" });
  });

  test("history entries and URLs are supplied by the host without executing anything", () => {
    window.history.replaceState(startupState({ view: "details", tab: "diagram" }, window.history.state, "a2aTab"), "", "#diagram");
    const current = { hash: window.location.hash, explicitTab: window.history.state.a2aTab };
    const destination = startupDestination({ ...current, detailTabs: DETAIL_TABS, fallbackTab: "gate" });
    expect(destination).toEqual({ view: "details", tab: "diagram" });
    expect(startupRoute(destination)).toBe("#diagram");
    expect(startupState(destination, {}, "a2aTab")).toEqual({ a2aTab: "diagram", consoleView: "details" });
  });
});
