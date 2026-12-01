import { useEffect, useRef, useState } from "react";
import { createStory } from "../story/engine";
import { createOverlay } from "../story/overlay";
import StoryBar from "../story/StoryBar";
import "../story/story.css";

const SIMULATED_HOPS = [
  { ran: true, decision: null, origin: "simulated", label: "Mock request prepared" },
  { ran: true, decision: "allowed", origin: "simulated", label: "Simulated read permitted" },
  { ran: true, decision: "refused", origin: "simulated", label: "Simulated write refused" },
  { ran: false, decision: null, origin: "simulated", label: "Not in this simulated run" },
];

const CAPTIONS = {
  opening: {
    header: "Live Story effects harness",
    title: "One page, three Story effects",
    lead: "A simulated walk-through of spotlight, proof counters and chapters.",
    colA: { heading: "What is real", lines: ["The shared Story engine, overlay, controls and styles.", "Ordinary scrolling and Next, Back and Exit navigation."] },
    colB: { heading: "What is simulated", lines: ["Every hop, response and count on this isolated page.", "No tenant, network request, real lab or recording."] },
    verdict: "Next opens the mock page under the opening slide.",
  },
  steps: {
    shell: { title: "The shell stays visible", text: "This long mock name can wrap. Proof counters will sit below this header, never hide its Story controls." },
    target: { title: "Spotlight without a scroll lock", text: "The shared overlay dims and boxes this target. Wheel and arrow-key scrolling remain available while it is highlighted." },
    evidence: { title: "Counts come from mock data", text: "Populate the page to feed four simulated hops to runHops. The strip counts the data; nothing is invented." },
    dock: { title: "Chapter and composer share the bottom", text: "The chapter rail raises the Story controls and makes room for this docked composer. It contains no real endpoint." },
  },
};

export default function StoryMock() {
  const [view, setView] = useState("demo");
  const [hops, setHops] = useState([]);
  const [story, setStory] = useState(null);
  const storyRef = useRef(null);
  const overlayRef = useRef(null);
  const cleanupRef = useRef(null);
  const mockRef = useRef(null);
  const [theme, setTheme] = useState(() => new URLSearchParams(location.search).get("theme") === "dark" ? "dark" : "light");
  const [prompt, setPrompt] = useState("");
  const header = useRef(null);
  const hopsRef = useRef([]);
  const runListeners = useRef(new Set());

  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  useEffect(() => {
    if (!story) return undefined;
    let observer;
    const measureDock = () => {
      const bar = document.querySelector(".story-bar");
      if (bar && typeof ResizeObserver !== "undefined") {
        observer?.disconnect();
        observer = new ResizeObserver(measureDock);
        observer.observe(bar);
      }
      const height = story.state().active && bar ? bar.getBoundingClientRect().height + 24 : 0;
      mockRef.current?.style.setProperty("--story-mock-controls-height", `${height}px`);
    };
    const off = story.subscribe((state) => { measureDock(); if (!state.active) setView("demo"); });
    measureDock();
    return () => { observer?.disconnect(); off(); };
  }, [story]);
  useEffect(() => {
    if (view !== "story") { storyRef.current = null; setStory(null); return undefined; }
    const overlay = createOverlay();
    overlayRef.current = overlay;
    const host = {
      mode: () => "mock",
      query: (selector) => document.querySelector(selector),
      mark: () => ({ simulated: true }),
      waitForRun: async () => ({ ok: true }),
      runHops: () => hopsRef.current,
      header: () => header.current,
      // The mock header is sticky: reserve its height plus its normal-flow offset.
      headerBottom: () => {
        const rect = header.current?.getBoundingClientRect();
        if (!rect || typeof scrollY !== 'number') return 0;
        const stickyTop = parseFloat(getComputedStyle(header.current).top) || 0;
        return rect.top === stickyTop ? rect.height + stickyTop : rect.bottom;
      },
      onRun: (listener) => { runListeners.current.add(listener); return () => runListeners.current.delete(listener); },
    };
    const engine = createStory({
      host,
      overlay,
      captions: CAPTIONS,
      prefix: "story-mock-harness",
      steps: [
        { key: "opening", type: "slide", trigger: "load" },
        { key: "shell", type: "bubble", trigger: "load", target: ".story-mock__header", scene: { key: "intro", label: "Visible shell" } },
        { key: "target", type: "bubble", trigger: "load", target: "#story-mock-target", spot: true, scene: { key: "spot", label: "Scrollable spotlight" } },
        { key: "evidence", type: "bubble", trigger: "load", target: "#story-mock-evidence", scene: { key: "proof", label: "Simulated proof" } },
        { key: "dock", type: "bubble", trigger: "load", target: "#story-mock-dock", scene: { key: "proof", label: "Simulated proof" } },
      ],
    });
    storyRef.current = engine;
    setStory(engine);
    const destroy = () => {
      if (cleanupRef.current !== destroy) return;
      cleanupRef.current = null;
      storyRef.current = null;
      overlayRef.current = null;
      engine.destroy();
      overlay.destroy();
    };
    cleanupRef.current = destroy;
    engine.start();
    return () => { destroy(); setStory(null); };
  }, [view]);

  const updateHops = (next) => {
    hopsRef.current = next;
    setHops(next);
    runListeners.current.forEach((listener) => listener());
  };
  const populate = () => updateHops(SIMULATED_HOPS.map((hop) => ({ ...hop })));
  const reset = () => updateHops([]);
  const changeView = (nextView) => {
    if (nextView === view) return;
    cleanupRef.current?.();
    window.scrollTo(0, 0);
    setStory(null);
    setView(nextView);
  };

  return <div className="story-mock" ref={mockRef}>
    <header className="shell-bar story-mock__header" ref={header}>
      <span className="shell-brand"><span className="shell-logo" aria-hidden="true">SM</span><span className="shell-brand__text"><span className="shell-brand__name">Story components mock — a deliberately long laboratory name for resilient wrapping</span><span className="shell-brand__tag">Isolated · Mock · Simulated</span></span></span>
      <span className="story-mock__controls">
        <button type="button" onClick={() => setTheme((value) => value === "light" ? "dark" : "light")} aria-label="Switch Story mock theme">{theme === "light" ? "Dark" : "Light"} theme</button>
        <span className="story-toggle" role="group" aria-label="Story mock view">
          <button type="button" aria-pressed={view === "demo"} onClick={() => changeView("demo")}>Demo</button>
          <button type="button" aria-pressed={view === "story"} onClick={() => changeView("story")}>Story</button>
        </span>
      </span>
    </header>
    <main className="story-mock__main">
      <section className="story-mock__target" id="story-mock-target" aria-labelledby="story-mock-heading">
        <p className="kicker">Mock target · Simulated</p>
        <h1 id="story-mock-heading">A scrollable home garden insurance claims concierge with single chaparral dwelling coverage workspace</h1>
        <p>Empty until populated. This plain-data harness demonstrates Story placement without a real application or service.</p>
        <p>Add enough room below to scroll this long-named target and verify that a spotlight does not capture the page.</p>
      </section>
      <section className="story-mock__evidence" id="story-mock-evidence" aria-label="Simulated hop data">
        <h2>Mock hop data</h2>
        <div className="story-mock__actions">
          <button type="button" className="primary" onClick={populate}>Populate simulated hops</button>
          <button type="button" onClick={populate}>Run simulated hops</button>
          <button type="button" onClick={reset}>Reset empty</button>
        </div>
        {hops.length ? <ol>{hops.map((hop, index) => <li key={`${hop.label}-${index}`}>Mock · {hop.label} · {hop.ran ? hop.decision ?? "no decision" : "not run"}</li>)}</ol> : <p>No hops yet. The proof strip is empty.</p>}
        <p>Simulated data only; these labels are supplied directly by this page.</p>
      </section>
      <section className="story-mock__scroll-card" aria-label="Additional scrolling content"><h2>Room to scroll</h2><p>Story targets remain usable in a document rather than being frozen for a recording. Next and Back remain manual controls.</p></section>
      <form className="story-mock__dock" id="story-mock-dock" hidden={view !== "story"} onSubmit={(event) => { event.preventDefault(); populate(); }}>
        <label htmlFor="story-mock-prompt">Mock composer</label>
        <input id="story-mock-prompt" value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="Type a simulated request; it is never sent" />
        <button type="submit">Simulate</button>
      </form>
    </main>
    {story ? <StoryBar story={story} mock /> : null}
  </div>;
}
