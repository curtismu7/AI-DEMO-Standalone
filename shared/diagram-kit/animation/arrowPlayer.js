// Borrow React Flow's SVG for one draw and always give its inline styles back.
const HIDE = "0 99999";
const ARROW_STYLES = ["animation", "strokeDasharray", "strokeDashoffset", "stroke", "markerEnd"];
const defaultFrame = () => new Promise((r) => (typeof requestAnimationFrame === "function" ? requestAnimationFrame(() => r()) : setTimeout(r, 16)));
export const defaultEdgeSelector = (i, steps = []) => `.react-flow__edge[data-id="${steps[i]?.n == null ? `e${i}` : `h${steps[i].n}`}"] path.react-flow__edge-path`;
export const defaultBoxSelector = (id) => `[data-testid="dk-node-${id}"]`;

export function restoreArrow(path) {
  if (path) for (const k of ARROW_STYLES) path.style[k] = "";
}
export function hideArrow(path) {
  path.style.animation = "none";
  path.style.markerEnd = "none";
  path.style.strokeDasharray = HIDE;
}

export function createArrowPlayer({ getRoot, getPacket = () => null, animate, nextFrame = defaultFrame, findTries = 10, edgeSelector = defaultEdgeSelector, boxSelector = defaultBoxSelector }) {
  let token = 0;
  let hidePacket = false;
  let controls = [];
  let borrowed = new Set();
  let activeSteps = [];
  const edgeOf = (root, i) => root?.querySelector(edgeSelector(i, activeSteps)) || null;
  const showPacket = (on) => { const dot = getPacket(); if (dot) dot.style.opacity = on && !hidePacket ? "1" : "0"; };

  function cancel() {
    token++;
    for (const c of controls) { try { c.stop(); } catch { /* already finished */ } }
    controls = [];
    for (const p of borrowed) restoreArrow(p);
    borrowed = new Set();
    showPacket(false);
  }
  async function find(i, my) {
    for (let n = 0; n <= findTries; n++) {
      if (my !== token) return null;
      const path = edgeOf(getRoot(), i);
      if (path && typeof path.getTotalLength === "function" && typeof path.getPointAtLength === "function") return path;
      await nextFrame();
    }
    return null;
  }
  function pulse(box) {
    if (!box || typeof box.animate !== "function") return;
    const a = box.animate([{ transform: "scale(1)" }, { transform: "scale(1.06)" }, { transform: "scale(1)" }], { duration: 420, easing: "ease-out" });
    controls.push({ stop: () => a.cancel() });
  }
  function drawOne(path, color, dur, my) {
    return new Promise((resolve) => {
      if (my !== token) { resolve(); return; }
      let settled = false;
      const finish = () => { if (!settled) { settled = true; resolve(); } };
      const dot = getPacket();
      path.style.stroke = color;
      if (dot) dot.style.setProperty("--pk", color);
      const c = animate(0, 1, {
        duration: dur, ease: "easeInOut",
        onUpdate: (t) => {
          if (my !== token) return;
          const len = path.getTotalLength();
          path.style.strokeDasharray = `${len}`;
          path.style.strokeDashoffset = `${len * (1 - t)}`;
          const p = path.getPointAtLength(len * t);
          if (dot) dot.style.transform = `translate(${p.x - 8}px, ${p.y - 8}px)`;
          showPacket(true);
        },
        onComplete: () => { if (my !== token) { finish(); return; } restoreArrow(path); borrowed.delete(path); showPacket(false); finish(); },
      });
      // Stopping a controller need not call onComplete, but it must settle play().
      controls.push({ stop: () => { c.stop(); finish(); } });
    });
  }
  async function play({ from, to, steps, colorFor, dur }) {
    cancel();
    const my = token;
    activeSteps = steps;
    // A late completion from the old run must never restore the new run's path.
    const oldPaths = borrowed;
    borrowed = new Set();
    for (const p of oldPaths) restoreArrow(p);
    const root = getRoot();
    for (let i = from; i <= to; i++) {
      const s = steps[i];
      if (!s || s.ghost || s.from === s.to) continue;
      const p = edgeOf(root, i);
      if (p) { hideArrow(p); borrowed.add(p); }
    }
    for (let i = from; i <= to; i++) {
      if (my !== token) return;
      const s = steps[i];
      if (!s || s.ghost) continue;
      if (s.from === s.to) {
        pulse(getRoot()?.querySelector(boxSelector(s.to)));
        continue;
      }
      const path = await find(i, my);
      if (!path || my !== token) continue;
      if (!borrowed.has(path)) { hideArrow(path); borrowed.add(path); }
      await drawOne(path, colorFor(i), dur, my);
      if (my !== token) return;
      pulse(getRoot()?.querySelector(boxSelector(s.to)));
    }
  }
  return { play, cancel, setHidePacket(b) { hidePacket = !!b; if (hidePacket) showPacket(false); }, get busy() { return borrowed.size > 0; } };
}
