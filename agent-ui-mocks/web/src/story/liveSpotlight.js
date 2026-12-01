// liveSpotlight.js: a fixed, non-intercepting red outline and dim for a live Story target. The page remains scrollable and its controls remain usable.
// It never calls scrollIntoView/focus and never transforms or locks the document. Parent motion CSS may animate .story-live-spotlight later.

export function createLiveSpotlight({ doc = (typeof document !== 'undefined' ? document : null), target, top = null } = {}) {
  if (!doc) throw new Error('createLiveSpotlight needs a document');
  const view = doc.defaultView || globalThis;
  let current = null; let restored = null; let box = null; let destroyed = false;
  const resolve = () => {
    try {
      const value = typeof target === 'function' ? target() : target;
      const node = typeof value === 'string' ? doc.querySelector(value) : value;
      return node && node.isConnected !== false && typeof node.getBoundingClientRect === 'function' ? node : null;
    } catch { return null; }
  };
  const offset = () => {
    if (typeof top === 'number') return Number.isFinite(top) ? Math.max(0, top) : 0;
    if (top == null) return 0;
    try {
      const value = typeof top === 'function' ? top() : top;
      if (value != null && value !== '') {
        const measured = typeof value === 'number' ? value : value?.getBoundingClientRect?.().bottom;
        if (Number.isFinite(measured)) return Math.max(0, measured);
      }
      const tokens = doc.defaultView?.getComputedStyle?.(doc.documentElement);
      const parsed = Number.parseFloat(tokens?.getPropertyValue('--head-h'));
      return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
    } catch { return 0; }
  };
  const restore = () => {
    if (!restored) return;
    const { node, outline, outlineOffset, hadClass } = restored;
    node.style.outline = outline; node.style.outlineOffset = outlineOffset;
    if (!hadClass) node.classList?.remove('story-live-spotlight');
    box?.remove?.(); box = null; restored = null; current = null;
  };
  const refresh = () => {
    if (destroyed) return null;
    const node = resolve();
    if (node !== current) {
      restore(); current = node;
      if (node) {
        restored = { node, outline: node.style.outline || '', outlineOffset: node.style.outlineOffset || '', hadClass: !!node.classList?.contains?.('story-live-spotlight') };
        node.style.outline = '3px solid var(--accent)'; node.style.outlineOffset = '3px'; node.classList?.add('story-live-spotlight');
        box = doc.createElement('div'); box.className = 'story-live-spotlight-dim'; box.setAttribute('aria-hidden', 'true');
        Object.assign(box.style, { position: 'fixed', zIndex: '2147483644', pointerEvents: 'none', borderRadius: '6px', boxShadow: '0 0 0 9999px color-mix(in srgb, var(--box-dark) 55%, transparent)' });
        doc.documentElement.appendChild(box);
      }
    }
    if (!node) return null;
    const r = node.getBoundingClientRect(); const topEdge = offset();
    Object.assign(box.style, {
      left: `${Math.max(0, r.left - 6)}px`, top: `${Math.max(topEdge, r.top - 6)}px`,
      width: `${Math.max(0, Math.min(r.right, view.innerWidth || r.right) - Math.max(0, r.left) + 12)}px`,
      height: `${Math.max(0, Math.min(r.bottom, view.innerHeight || r.bottom) - Math.max(topEdge, r.top) + 12)}px`,
    });
    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
  };
  const onScroll = () => { refresh(); };
  view.addEventListener?.('scroll', onScroll, true); view.addEventListener?.('resize', onScroll);
  refresh();
  return {
    refresh,
    active: () => !!current && !destroyed,
    box: () => { if (!current) return null; const r = current.getBoundingClientRect(); return { top: r.top, left: r.left, right: r.right, bottom: r.bottom }; },
    destroy: () => { if (destroyed) return; destroyed = true; view.removeEventListener?.('scroll', onScroll, true); view.removeEventListener?.('resize', onScroll); restore(); },
  };
}
