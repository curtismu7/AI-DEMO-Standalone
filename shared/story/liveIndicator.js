// liveIndicator.js: honest activity from the host's read-only runHops() and optional onRun(cb). No polling, scrolling or network.
// "Executing" is the default for work hops; "Talking" only when the current hop records an agent reply/message.

import { readRunHops } from './liveIndex.js';

const TALKING = new Set(['agent-reply', 'agent-message', 'assistant-reply', 'assistant-message']);
export function liveBlurb({ phase = 'idle', hop = null } = {}) {
  if (!hop || phase === 'idle' || phase === 'done' || phase === 'stopped') return null;
  const talking = TALKING.has(hop.kind);
  const label = talking ? 'Talking' : 'Executing';
  const subject = typeof hop.label === 'string' && hop.label.trim() ? hop.label.trim()
    : typeof hop.tool === 'string' && hop.tool.trim() ? hop.tool.trim()
      : talking ? 'The agent is composing a reply' : 'The current hop is running';
  return Object.freeze({ label, text: `${label}: ${subject}`, hop: Object.freeze({ ...hop }) });
}

const pixels = (doc, header) => {
  try {
    const value = typeof header === 'function' ? header() : header;
    const measured = typeof value === 'number' ? value : value?.getBoundingClientRect?.().bottom;
    return Number.isFinite(measured) ? `${Math.max(0, measured)}px` : 'var(--head-h, 0px)';
  } catch { return 'var(--head-h, 0px)'; }
};

// With doc, the helper owns one .story-live-indicator strip. It can also be used headlessly for status text/proof-derived host UI.
export function createLiveIndicator({ doc = null, host, engine = null, getPhase = () => (host?.runInFlight?.() ? 'executing' : 'idle'), initialHop = null, top = null } = {}) {
  const subs = new Set(); const offs = []; let disposed = false; let last;
  const own = !!doc;
  const node = own ? doc.createElement('div') : null;
  if (node) {
    node.className = 'story-live-indicator'; node.setAttribute('aria-live', 'off'); node.setAttribute('aria-hidden', 'true');
    Object.assign(node.style, { position: 'fixed', top: 'var(--head-h, 0px)', left: '0', right: '0', zIndex: '2147483643', pointerEvents: 'none', boxSizing: 'border-box', padding: '10px 16px', color: 'var(--text)', background: 'var(--bg)' });
    node.dataset.active = 'false';
  }
  const read = () => {
    if (host && typeof host.runHops === 'function' && readRunHops(host) === null) return null;
    const current = engine && typeof engine.current === 'object' ? { hop: engine.current?.hop || null }
      : initialHop ? { hop: initialHop }
        : (() => { const hops = readRunHops(host || engine); return { hop: hops?.at(-1) || null }; })();
    const phase = (() => { try { return getPhase(current); } catch { return 'idle'; } })();
    return liveBlurb({ phase, hop: current.hop });
  };
  const render = () => {
    last = read();
    if (node) {
      node.hidden = !last; node.dataset.active = String(!!last);
      node.setAttribute('aria-hidden', String(!last)); node.textContent = last?.text || '';
    }
    return last;
  };
  const notify = () => { if (disposed) return; const value = render(); subs.forEach((f) => f(value)); };
  const offset = () => {
    if (!node) return;
    node.style.top = top == null ? 'var(--head-h, 0px)' : pixels(doc, top);
    if (own) doc.documentElement.style.setProperty('--story-live-indicator-h', `${node.getBoundingClientRect?.().height || 36}px`);
  };
  const onResize = () => offset();
  if (typeof host?.onRun === 'function') { try { const off = host.onRun(notify); if (typeof off === 'function') offs.push(off); } catch { /* an optional host cannot break Story */ } }
  if (host && host !== engine && typeof engine?.onRun === 'function') { try { const off = engine.onRun(notify); if (typeof off === 'function') offs.push(off); } catch { /* optional */ } }
  if (typeof engine?.subscribe === 'function') { try { const off = engine.subscribe(notify); if (typeof off === 'function') offs.push(off); } catch { /* optional */ } }
  doc?.defaultView?.addEventListener?.('resize', onResize);
  render(); offset();
  if (own) doc.documentElement.appendChild(node);
  return {
    read,
    refresh: () => { if (disposed) return null; offset(); return render(); },
    subscribe: (f) => { subs.add(f); f(read()); return () => subs.delete(f); },
    destroy: () => {
      disposed = true; subs.clear(); offs.splice(0).forEach((off) => off());
      doc?.defaultView?.removeEventListener?.('resize', onResize);
      if (own) { node.remove?.(); doc.documentElement.style.removeProperty('--story-live-indicator-h'); }
    },
  };
}
