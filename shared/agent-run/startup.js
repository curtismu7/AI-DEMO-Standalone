import { startConsoleViewOf } from "./ConsoleViews.jsx";

// These helpers choose a destination only. A mounted ConsoleViews or a lab's own page-tab
// controller owns state and browser navigation; no route selects or executes a scenario.
// Detail route names and the history-state key belong to the host, not this generic package.
export function startupDestination({ search = "", hash = "", explicitTab = null, detailTabs = ["details"], fallbackTab = detailTabs[0] } = {}) {
  if (!Array.isArray(detailTabs) || !detailTabs.length || !detailTabs.every((tab) => typeof tab === "string" && tab && tab !== "console") || !detailTabs.includes(fallbackTab)) throw new Error("Unknown initial Details route");
  if (explicitTab != null && explicitTab !== "console" && !detailTabs.includes(explicitTab)) throw new Error(`Unknown initial Details route: ${explicitTab}`);
  if (hash === "#console" || explicitTab === "console") return { view: "console", tab: "console" };
  if (explicitTab) return { view: "details", tab: explicitTab };
  if (hash) return { view: "details", tab: detailTabs.includes(hash.slice(1)) ? hash.slice(1) : fallbackTab };
  return { view: startConsoleViewOf("", undefined, search), tab: startConsoleViewOf("", undefined, search) === "console" ? "console" : fallbackTab };
}

export function startupRoute(destination) {
  if (!destination || typeof destination.tab !== "string" || !destination.tab) throw new Error("Unknown startup route");
  return `#${destination.tab}`;
}

export function startupState(destination, state = {}, tabKey = "tab") {
  return { ...state, [tabKey]: destination.tab, consoleView: destination.view };
}
