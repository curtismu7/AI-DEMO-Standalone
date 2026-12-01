import { useEffect, useRef, useState } from "react";
import { createStory } from "../story/engine";
import { createOverlay } from "../story/overlay";
import StoryBar from "../story/StoryBar";
import "../story/story.css";

// Preview only: the live effects read the current mock DOM and mock hop records.
export default function StoryMock() {
  const [on, setOn] = useState(false);
  const [story, setStory] = useState(null);
  const [hops, setHops] = useState([]);
  const [wrapped, setWrapped] = useState(false);
  const hopsRef = useRef(hops);
  const listeners = useRef(new Set());
  hopsRef.current = hops;

  useEffect(() => {
    if (!on) { setStory(null); return undefined; }
    const overlay = createOverlay({ scale: 0.7 });
    const host = {
      mode: () => "mock",
      query: (selector) => document.querySelector(selector),
      mark: () => ({ runs: 0 }),
      waitForRun: async () => ({ ok: true }),
      runHops: () => hopsRef.current,
      header: () => document.getElementById("story-mock-header"),
      // This preview header scrolls away, unlike an app's fixed shell header: reserve its height, not its transient viewport bottom.
      headerBottom: () => document.getElementById("story-mock-header").offsetHeight,
      onRun: (callback) => { listeners.current.add(callback); return () => listeners.current.delete(callback); },
    };
    const steps = [
      { key: "opening", type: "slide", trigger: "load" },
      { key: "agent", type: "bubble", trigger: "load", target: "#story-agent", spot: true, scene: { key: "setup", label: "Set the scene" } },
      { key: "run", type: "bubble", trigger: "load", target: "#story-run", before: () => { document.querySelector(".story-mock")?.scrollIntoView({ block: "start", behavior: "instant" }); }, scene: { key: "evidence", label: "Run and evidence" } },
      { key: "proof", type: "bubble", trigger: "load", target: "#story-run-evidence", when: () => hopsRef.current.length > 0, scene: { key: "evidence", label: "Run and evidence" } },
      { key: "nested", type: "bubble", trigger: "load", target: "#story-nested-target", spot: 1.2, scene: { key: "evidence", label: "Run and evidence" } },
      { key: "closing", type: "slide", trigger: "load" },
    ];
    const slide = (title, lead) => ({ header: "Live Story effects · mock only", title, lead, verdict: "The page stays usable and every effect is removable.", colA: { heading: "Live page", lines: ["Scroll with the wheel or arrow keys", "Move with Next and Back"] }, colB: { heading: "Evidence", lines: ["Counts come from the current mock run", "An empty run shows no proof strip"] } });
    const captions = {
      opening: slide("A scrollable guided walkthrough", "Spotlight, proof counters and chapter progress on one mock page."),
      closing: slide("Return to the ordinary page", "Exit restores the page without a dim, proof strip or chapter rail."),
      steps: {
        agent: { title: "The delegated agent", text: "The dim and red box follow this card without locking or magnifying the page." },
        run: { title: "Run the mock", text: "This control publishes the current mock run; it sends no request." },
        proof: { title: "Evidence, not invented counts", text: "The strip reflects these hop records and disappears when they are reset." },
        nested: { title: "Nested scrolling still works", text: "Scroll this panel and the spotlight re-measures its target." },
      },
    };
    const nextStory = createStory({ steps, captions, overlay, host });
    const unsubscribe = nextStory.subscribe((state) => { if (!state.active) setOn(false); });
    setStory(nextStory);
    nextStory.start();
    return () => { unsubscribe(); nextStory.destroy(); overlay.destroy(); setStory(null); };
  }, [on]);

  const run = () => {
    setHops([
      { ran: true, decision: "allowed", origin: "simulated" },
      { ran: true, decision: "refused", origin: "simulated" },
      { ran: false, decision: null, origin: "simulated" },
    ]);
    queueMicrotask(() => listeners.current.forEach((notify) => notify()));
  };
  const reset = () => { setHops([]); queueMicrotask(() => listeners.current.forEach((notify) => notify())); };

  return <section className="story-mock" aria-label="Live Story component preview">
    <header id="story-mock-header" className={wrapped ? "story-mock-header wrapped" : "story-mock-header"}>
      <h2>Story effects with a deliberately long delegated-agent demonstration name</h2>
      <button type="button" onClick={() => setOn((value) => !value)} aria-pressed={on}>{on ? "Demo" : "Story"}</button>
      <button type="button" onClick={() => setWrapped((value) => !value)} aria-pressed={wrapped}>Wrap header</button>
    </header>
    <div className="story-mock-grid">
      <article id="story-agent" className="card"><h3>Delegated agent</h3><p>A mock agent asks the gateway to act for a customer.</p></article>
      <article className="card"><h3>Mock run</h3><button id="story-run" type="button" onClick={run}>Publish mock hops</button> <button type="button" onClick={reset}>Clear mock hops</button><p id="story-run-evidence">{hops.length ? `${hops.filter((hop) => hop.ran).length} hops ran in this simulated run.` : "No run yet: no counter is shown."}</p></article>
    </div>
    <div className="story-mock-nested" tabIndex={0} aria-label="Nested scrolling example">
      <div className="story-mock-nested-space" />
      <article id="story-nested-target" className="card"><h3>Inside a scrolling panel</h3><p>Wheel, keyboard and container scrolling remain available.</p></article>
      <div className="story-mock-nested-space" />
    </div>
    {story ? <StoryBar story={story} mock /> : null}
  </section>;
}
