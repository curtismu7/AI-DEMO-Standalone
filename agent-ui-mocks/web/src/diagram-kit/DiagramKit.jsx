// The React half of the diagram kit. See README.md for how a lab wires it in (about ten lines).
//
//   ArrowNoLabel    an edge type that draws the curve only; the labels are drawn by EdgeLabels, above the boxes
//   EdgeLabels      every arrow's label, in a layer above the boxes, each on the first spot along its arrow that touches no other
//                   label and no box (diagramKit.js placeLabels); the label of the active arrow is marked and raised
//   Passport        the details of one expanded box (group, code pointers, reach, arrows in and out)
//   PassportActions the context an expanded box uses: open another box, close itself, make a link to itself
//   FitOpen         brings an expanded box fully into view; collapsing it fits the whole diagram again
import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { BaseEdge, ViewportPortal, useReactFlow, useStore } from "@xyflow/react";
import { arrowPath, placeLabels } from "./diagramKit.js";

/* ---------------------------------------------------------------- the arrow */

/** The curve only. An SVG label would sit under the boxes, so the label is not drawn here. Register as edgeTypes={{ arrow: ArrowNoLabel }}.
 *  `data.sag` sets a same-side detour's depth (arrowPath); pass the same value as the label item's `sag`. */
// Only SVG-safe props reach BaseEdge's <path>: React Flow also hands an edge component animated, the handle ids, pathOptions, selected and
// more, and spread onto the path they made React print an unknown-prop error on every render (mock v2 acceptance, 2026-12-06).
export function ArrowNoLabel({ id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, data, style, markerStart, markerEnd, interactionWidth }) {
  // A detour routed under (or over, or beside) a box uses the same geometry as the badge placement in diagramKit.js.
  return <BaseEdge id={id} path={arrowPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, sag: data?.sag })} style={style} markerStart={markerStart} markerEnd={markerEnd} interactionWidth={interactionWidth} />;
}

/* ---------------------------------------------------------------- the labels */

// The boxes as React Flow measured them. (A lab's nodes are controlled, so the sizes are not on them: they are read from the store.)
const boxesOf = (fallback) => (s) => [...s.nodeLookup.values()].map((n) => ({ id: n.id, x: n.internals.positionAbsolute.x, y: n.internals.positionAbsolute.y, w: n.measured?.width ?? fallback.w, h: n.measured?.height ?? fallback.h }));
const sameBoxes = (a, b) => a.length === b.length && a.every((n, i) => n.id === b[i].id && n.x === b[i].x && n.y === b[i].y && n.w === b[i].w && n.h === b[i].h);

/**
 * Render inside <ReactFlow>.
 * @param items     [{ id, text, source, target, sourceHandle, targetHandle, active?, dim?, selected?, prefer?, sag? }] one per arrow, in drawing order
 *                  (sag: a same-side detour's depth, the same value its ArrowNoLabel edge gets as data.sag)
 * @param pointFor  (box, handleId) => [x, y, Position] | null : slotPoint / sidePoint / inOutPoint from diagramKit.js, or your own
 * @param present   true in presenter mode (bigger type)
 * @param onSelect  (item) => void : makes a label clickable (it then takes clicks); without it labels take none, so boxes under them stay draggable
 * @param onMeasure (Map<label id, { x, y, w, h }>) => void : changed visible graph-space bounds only
 * @param fallback  { w, h } the size to assume for a box React Flow has not measured yet
 */
export function EdgeLabels({ items, pointFor, present = false, onSelect, onMeasure, fallback = { w: 180, h: 60 } }) {
  const boxes = useStore(useMemo(() => boxesOf(fallback), [fallback.w, fallback.h]), sameBoxes); // eslint-disable-line react-hooks/exhaustive-deps
  const zoom = useStore((state) => state.transform[2]);
  const els = useRef(new Map());
  const observer = useRef(null);
  const reported = useRef(null);
  const measuredText = useRef(new Map());
  const [sizes, setSizes] = useState(() => new Map()); // graph-space label id -> { w, h }; until then the placement estimates
  const measure = (element) => {
    // offsetWidth/Height are the zoom-independent inputs; the border-box rect carries their
    // fractional extent. Rounding 25.625px to 26 leaves its painted border 0.1875px outside 12px air.
    const w = element.offsetWidth, h = element.offsetHeight, rect = element.getBoundingClientRect();
    // A ResizeObserver may arrive after the store's zoom update but before the
    // viewport's style commit. Do not combine its rect with that future zoom.
    const viewport = element.closest?.(".react-flow__viewport-portal")?.parentElement;
    const cssTransform = viewport ? getComputedStyle(viewport).transform : "none";
    // transform:none never scales the rect, even when this store's zoom differs.
    // A missing DOMMatrixReadOnly follows the same readable measured-at-mount fallback.
    const scale = viewport && cssTransform !== "none" && typeof globalThis.DOMMatrixReadOnly === "function"
      ? new globalThis.DOMMatrixReadOnly(cssTransform).a : 1;
    return scale > 0 && Number.isFinite(scale) ? { w: rect.width / scale, h: rect.height / scale } : { w, h };
  };
  const measureSizes = (elements) => setSizes((previous) => {
    let next = null;
    for (const element of elements) {
      const { w, h } = measure(element), old = previous.get(element.dataset.labelId);
      if (w > 0 && h > 0) {
        // Record text only with its actual sample. A zero-size observation does
        // not consume a reveal's change, and an equal-size notification after
        // placement cannot publish the estimate then the measured coordination.
        measuredText.current.set(element.dataset.labelId, element.textContent);
        if (!old || old.w !== w || old.h !== h) { next ||= new Map(previous); next.set(element.dataset.labelId, { w, h }); }
      }
    }
    return next || previous;
  });
  useEffect(() => {
    if (typeof ResizeObserver !== "function") { measureSizes([...els.current.values()]); return undefined; }
    observer.current = new ResizeObserver((entries) => measureSizes(entries.map(({ target }) => target)));
    for (const element of els.current.values()) observer.current.observe(element);
    return () => observer.current.disconnect();
  }, []);
  const placed = useMemo(() => {
    const by = new Map(boxes.map((b) => [b.id, b]));
    const input = items.flatMap((e) => {
      const a = by.get(e.source); const b = by.get(e.target);
      const from = a && pointFor(a, e.sourceHandle); const to = b && pointFor(b, e.targetHandle);
      return from && to && (e.text || e.pendingPlaceholder) ? [{ id: e.id, text: e.text, from, to, prefer: e.prefer ?? 0, sag: e.sag, size: sizes.get(e.id), pendingPlaceholder: e.pendingPlaceholder, selfLoop: e.selfLoop, at: e.at }] : [];
    });
    return placeLabels({ edges: input, boxes, fontPx: present ? 14 : 11, clearance: items.find((item) => item.clearance != null)?.clearance });
  }, [boxes, items, present, sizes, pointFor]);
  // placeLabels retains clear authored centres and rejects colliding ones through
  // its ordinary actor/caption search. No post-search coordinate override here.
  useLayoutEffect(() => {
    // The same DOM node can carry new revealed text at the same size, without a
    // resize notification. Sample committed text; report only settled placement.
    const changed = items.filter((item) => !item.pendingPlaceholder && item.text).map((item) => els.current.get(item.id)).filter((element) => element && measuredText.current.get(element.dataset.labelId) !== element.textContent);
    if (changed.length) measureSizes(changed);
  }, [items]);
  // Relations, not graph size, are the predicate: a viewport zoom cannot change
  // these graph-space bounds. The graph-key refit stays one small transaction.
  useLayoutEffect(() => {
    const labels = [...items.flatMap((item) => {
      const at = !item.pendingPlaceholder && placed.get(item.id), size = sizes.get(item.id);
      return at && size ? [[item.id, { x: at.x - size.w / 2, y: at.y - size.h / 2, w: size.w, h: size.h }]] : [];
    })].sort(([a], [b]) => a.localeCompare(b));
    if (reported.current === null && !labels.length) return;
    const signature = JSON.stringify(labels);
    if (signature === reported.current) return;
    // Later removal of all captions is reportable; equivalent callbacks are not a refit.
    if (labels.length && items.some((item) => item.text && !item.pendingPlaceholder && placed.has(item.id) && !sizes.has(item.id))) return;
    reported.current = signature; onMeasure?.(new Map(labels));
  }, [items, boxes, sizes, placed, onMeasure]);
  return (
    <ViewportPortal>
      {items.filter((e) => placed.has(e.id)).map((e) => {
        const at = placed.get(e.id);
        const cls = `dk-label${e.active ? " dk-label--on" : ""}${e.dim ? " dk-label--dim" : ""}${e.selected ? " dk-label--sel" : ""}${onSelect && !e.pendingPlaceholder ? " dk-label--click" : ""}`;
        const select = onSelect && !e.pendingPlaceholder ? () => onSelect(e) : undefined;
        return (
          <div key={e.id} ref={(el) => { if (el) { els.current.set(e.id, el); observer.current?.observe(el); } else els.current.delete(e.id); }} data-label-id={e.id} data-testid={`dk-label-${e.id}`} data-label-placeholder={e.pendingPlaceholder ? "true" : undefined} data-state={e.dim ? "pending" : e.state} hidden={e.pendingPlaceholder || undefined}
            className={cls} title={e.fullText || undefined} role={select ? "button" : undefined} tabIndex={select ? 0 : undefined} aria-label={select ? `Select ${e.number == null ? (/(?:steps? \d[\d, ]*)$/.exec(e.text)?.[0] || "diagram connection") : `step ${e.number}`}: ${e.text}` : undefined} style={{ ...e.style, transform: `translate(-50%, -50%) translate(${at.x}px, ${at.y}px)`, zIndex: e.active ? 3 : 1 }} onClick={select} onKeyDown={select ? (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); select(); } } : undefined}>{e.number != null && <span className="dk-label__number" aria-hidden="true">{e.number}</span>}<span className="dk-label__caption">{e.text}</span></div>
        );
      })}
    </ViewportPortal>
  );
}

/* ---------------------------------------------------------------- the view */

/** An expanded box is brought fully into view (zoomed in, up to 100%, so its details are readable); collapsing it fits everything again,
 *  also at most 100% (criterion 26: every fit in Topology and Flow is at most 1:1; React Flow's own default would allow 2x). */
export function FitOpen({ open, closePadding = 0.12, fitView }) {
  const fitted = fitView || useReactFlow().fitView;
  const was = useRef(null);
  useEffect(() => {
    const before = was.current; was.current = open;
    if (!open && !before) return undefined;
    const t = setTimeout(() => fitted(open ? { nodes: [{ id: open }], padding: 0.2, maxZoom: 1, duration: 250 } : { padding: closePadding, maxZoom: 1, duration: 250 }), 120); // after the box has been re-measured
    return () => clearTimeout(t);
  }, [open, fitted, closePadding]);
  return null;
}

/* ---------------------------------------------------------------- the box details */

/** What an expanded box can do: open another box (an arrow's far end), close itself, and build a link to itself. */
export const PassportActions = createContext({ open: () => {}, close: () => {}, link: () => "" });

/** Fallback renderer for a call part when a lab does not pass its JsonPane: plain text, never markup. */
function PlainJson({ value }) {
  return <pre className="dk-call-plain">{typeof value === "string" ? value : JSON.stringify(value, null, 2)}</pre>;
}

const callPart = (part) => {
  if (part == null) return null;
  if (typeof part === "string") {
    const m = /^(?:(?:GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS) \S+(?: HTTP\/[\d.]+)?|HTTP\/[\d.]+ \d{3}.*)\s*$/m.exec(part.trim()) ? part : null;
    // An HTTP transcript: head (status/request line + headers) as text, body parsed for the pane when it is JSON.
    if (m) {
      const split = /(\r?\n\r?\n)/.exec(part);
      return split ? { head: part.slice(0, split.index), body: part.slice(split.index + split[0].length) } : { head: part, body: null };
    }
    try { return { body: JSON.parse(part) }; } catch { return { body: part }; }
  }
  return { body: part };
};

/** One part of a call (request or response): the wire head (request/status line + headers) as text, the body through JsonView. */
function CallPart({ label, part, JsonView, hot }) {
  if (!part) return null;
  return (
    <div className="dk-call-part" data-testid={`dk-call-${label.toLowerCase()}`}>
      <p className="dk-call-head">{part.head ?? ""}</p>
      {part.body != null && part.body !== "" && <JsonView value={part.body} label={label} hot={hot} />}
    </div>
  );
}

const verdictClass = { deny: "dk-call--deny", held: "dk-call--held", error: "dk-call--error", obligation: "dk-call--held" };

/**
 * The details of one box (a boxPassport result), drawn inside the box when it is expanded. Text is React text only; the one link is
 * built from a validated GitHub URL. The whole block stops clicks and drags (nodrag nopan nowheel) so using it never moves the box,
 * pans the canvas or collapses the box.
 *
 * `JsonView` is how a call's request/response are shown: pass the lab's vendored shared JsonPane (default export, rules 24/24b —
 * Form/JSON views, tokens decoded). Without it the parts render as plain text, which is a fallback, not the standard.
 */
export function Passport({ p, JsonView = PlainJson }) {
  const { open, close, link } = useContext(PassportActions);
  const [copy, setCopy] = useState({ state: "", url: "" });
  const [openCall, setOpenCall] = useState(null);
  const copyLink = async () => {
    const url = link(p.id);
    try { await navigator.clipboard.writeText(url); setCopy({ state: "Copied", url: "" }); return; } catch { /* not a secure page, or no permission */ }
    try {
      const t = document.createElement("textarea"); t.value = url; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0";
      document.body.appendChild(t); t.select(); const ok = document.execCommand("copy"); t.remove();
      if (ok) { setCopy({ state: "Copied", url: "" }); return; }
    } catch { /* fall through: show the link to copy by hand */ }
    setCopy({ state: "", url });
  };
  const list = (title, items, testId) => (
    <section aria-label={title} data-testid={testId} className={`dk-sec dk-sec--${title === "Outgoing" ? "out" : "in"}`}>
      <h4>{title} · {items.length}</h4>
      {items.length === 0 ? <p className="dk-passport-none">none</p> : (
        <ul className="dk-passport-list">{items.map((x, i) => (
          <li key={i} className="dk-passport-row"><button type="button" className="dk-passport-go" onClick={() => open(x.id)}>{x.label}</button>{x.arrow && <span className="dk-passport-arrow" title={x.arrow}>{x.arrow}</span>}</li>
        ))}</ul>
      )}
    </section>
  );
  const calls = p.calls ?? [];
  const callsList = (title, cs, testId) => (
    <section aria-label={title} data-testid={testId} className={`dk-sec ${title === "Sent" ? "dk-sec--out dk-sec--sent" : "dk-sec--in dk-sec--received"}`}>
      <h4>{title} · {cs.length}</h4>
      {cs.length === 0 ? <p className="dk-passport-none">none</p> : (
        <ul className="dk-passport-list">{cs.map((c, i) => {
          const v = c.hop.verdict ?? "ok";
          const isOpen = openCall === `${c.id}:${i}`;
          return (
            <li key={i} className={`dk-passport-row dk-call ${verdictClass[v] ?? ""}`}>
              <button type="button" className="dk-passport-go" aria-expanded={isOpen} onClick={() => setOpenCall(isOpen ? null : `${c.id}:${i}`)}>
                {c.hop.title ?? c.arrow ?? c.id}
              </button>
              <span className="dk-passport-arrow" title={c.hop.fact ?? ""}>{c.hop.fact ?? ""}</span>
              <span className={`dk-call-verdict dk-call-verdict--${v}`}>{v}</span>
              {isOpen && <div className="dk-call-detail">
                <CallPart label="Request" part={callPart(c.hop.request)} JsonView={JsonView} hot={["grant_type", "scope", "aud", "sub", "act", "may_act"]} />
                <CallPart label="Response" part={callPart(c.hop.response)} JsonView={JsonView} hot={["access_token", "error", "decision", "outcome", "verdict", "scope"]} />
                {c.hop.spec?.refs?.length > 0 && (
                  <p className="dk-call-refs">{c.hop.spec.refs.map((r, j) => <span key={j}>{j > 0 && " · "}<a href={r.url} target="_blank" rel="noopener noreferrer">{r.label}</a></span>)}</p>
                )}
              </div>}
            </li>
          );
        })}</ul>
      )}
    </section>
  );
  return (
    <div className="dk-passport nodrag nopan nowheel" data-testid={`dk-passport-${p.id}`} onClick={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}>
      {p.group && <div><span className="dk-passport-chip">{p.group.label}</span></div>}
      {p.sources.length > 0 && (
        <section aria-label="Source" data-testid="dk-passport-sources" className="dk-sec dk-sec--source">
          <h4>Source</h4>
          {p.repo && <p className="dk-passport-repo">{p.repo.name} @ {p.repo.rev}</p>}
          <ul>{p.sources.map((s, i) => (
            <li key={i}>{s.label && <span>{s.label}: </span>}{s.href ? <a href={s.href} target="_blank" rel="noopener noreferrer">{s.text}</a> : <code>{s.text}</code>}</li>
          ))}</ul>
        </section>
      )}
      <section aria-label="Reach" data-testid="dk-passport-reach" className="dk-sec dk-sec--reach"><h4>Reach</h4><p><span className="dk-up">Upstream {p.upstream}</span> · <span className="dk-down">Downstream {p.downstream}</span></p></section>
      {callsList("Sent", calls.filter((c) => c.from === p.id), "dk-passport-sent")}
      {callsList("Received", calls.filter((c) => c.to === p.id), "dk-passport-received")}
      {list("Outgoing", p.outgoing, "dk-passport-outgoing")}
      {list("Incoming", p.incoming, "dk-passport-incoming")}
      <div className="dk-passport-actions">
        <button type="button" onClick={copyLink} data-testid="dk-passport-copy">{copy.state || "Copy link"}</button>
        <button type="button" onClick={close} data-testid="dk-passport-close">Close</button>
      </div>
      {copy.url && <input className="dk-passport-url" readOnly value={copy.url} aria-label="Link to this box" onFocus={(e) => e.target.select()} data-testid="dk-passport-url" />}
    </div>
  );
}
