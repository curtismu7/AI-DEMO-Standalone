// Host-independent reference boundary for the incumbent agent-run useDiagramHeight.
// Production migrations reuse shared/agent-run/useConsoleWidths.js, not this plain-DOM adapter.
// Height never crosses into diagram coordinates, run evidence, or shared-layout storage.

export const DIAGRAM_HEIGHT = Object.freeze({ default: 150, min: 120, max: 720 });
export const boundedDiagramHeight = (value, fallback = DIAGRAM_HEIGHT.default) =>
  Number.isFinite(value) && value >= DIAGRAM_HEIGHT.min && value <= DIAGRAM_HEIGHT.max ? Math.round(value) : fallback;

export function diagramHeightController({ viewport, handle, storage, storageKey, onChange = () => {} }) {
  if (!viewport || !handle) throw new TypeError('Provide a diagram viewport and resize handle.');
  let height = DIAGRAM_HEIGHT.default;
  let maximumHeight = DIAGRAM_HEIGHT.max;
  let drag = null;
  try { height = boundedDiagramHeight(Number(storage?.getItem(storageKey))); } catch { /* page-only fallback */ }
  const clamp = value => Math.max(DIAGRAM_HEIGHT.min, Math.min(maximumHeight, Math.round(value)));
  const resize = value => {
    maximumHeight = Math.min(DIAGRAM_HEIGHT.max, Math.max(DIAGRAM_HEIGHT.min, window.innerHeight - 180));
    height = clamp(value);
    viewport.style.setProperty('height', `${height}px`, 'important');
    handle.setAttribute('aria-valuenow', String(height));
    handle.setAttribute('aria-valuetext', `${height} pixel diagram height`);
    handle.setAttribute('aria-valuemax', String(maximumHeight));
    try { storage?.setItem(storageKey, String(height)); } catch { /* page-only fallback */ }
    resize.onChange(height);
  };
  resize.onChange = onChange;
  const keydown = event => {
    const step = event.shiftKey ? 60 : 20;
    const next = event.key === 'ArrowUp' ? height - step : event.key === 'ArrowDown' ? height + step : event.key === 'Home' ? DIAGRAM_HEIGHT.default : null;
    if (next === null) return;
    event.preventDefault(); resize(next);
  };
  const pointermove = event => { if (drag) resize(drag.height + event.clientY - drag.y); };
  const stop = () => {
    drag = null; handle.removeAttribute('data-dragging');
    window.removeEventListener('pointermove', pointermove);
    window.removeEventListener('pointerup', stop); window.removeEventListener('pointercancel', stop); window.removeEventListener('blur', stop);
  };
  const pointerdown = event => {
    if (event.button !== 0 || event.ctrlKey) return;
    event.preventDefault(); stop(); handle.focus({ preventScroll: true }); handle.setPointerCapture?.(event.pointerId);
    drag = { y: event.clientY, height }; handle.dataset.dragging = 'true';
    window.addEventListener('pointermove', pointermove); window.addEventListener('pointerup', stop); window.addEventListener('pointercancel', stop); window.addEventListener('blur', stop);
  };
  const reset = () => { stop(); resize(DIAGRAM_HEIGHT.default); };
  handle.setAttribute('role', 'separator'); handle.setAttribute('tabindex', '0'); handle.setAttribute('aria-orientation', 'horizontal'); handle.setAttribute('aria-valuemin', String(DIAGRAM_HEIGHT.min));
  handle.addEventListener('keydown', keydown); handle.addEventListener('pointerdown', pointerdown);
  const doubleclick = () => reset(); handle.addEventListener('dblclick', doubleclick);
  resize(height);
  return {
    resize, reset, stop,
    destroy() {
      stop(); handle.removeEventListener('keydown', keydown); handle.removeEventListener('pointerdown', pointerdown); handle.removeEventListener('dblclick', doubleclick);
    }
  };
}
