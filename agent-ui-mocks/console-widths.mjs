// Plain-DOM adapter for the incumbent agent-run useConsoleWidths behavior.
// Production migrations reuse shared/agent-run/useConsoleWidths.js directly.
export const CONSOLE_WIDTH_DEFAULTS = Object.freeze({ prompts: 320, chat: 520, share: 60 });
export const CONSOLE_WIDTH_LIMITS = Object.freeze({ prompts: [240, 480], chat: [360, 760], evidence: [280, Infinity] });
const CONSOLE_WIDTH_REVISION = 1;

export function readConsoleWidths(storage, storageKey) {
  let saved = {};
  try { saved = JSON.parse(storage?.getItem(storageKey) || '{}') || {}; } catch { /* defaults */ }
  if (saved.revision !== CONSOLE_WIDTH_REVISION) return { ...CONSOLE_WIDTH_DEFAULTS };
  return Object.fromEntries(Object.keys(CONSOLE_WIDTH_DEFAULTS).map(key => [key, Number.isFinite(saved[key]) ? saved[key] : CONSOLE_WIDTH_DEFAULTS[key]]));
}

export function boundedConsoleShares(total, prompts, chat, share) {
  const separators = 30;
  const available = Math.max(1, total - separators);
  const desiredPrompt = Math.min(prompts, CONSOLE_WIDTH_LIMITS.prompts[1], Math.max(CONSOLE_WIDTH_LIMITS.prompts[0], available - CONSOLE_WIDTH_LIMITS.chat[0] - CONSOLE_WIDTH_LIMITS.evidence[0] * 2));
  const promptWidth = Math.round(Math.min(CONSOLE_WIDTH_LIMITS.prompts[1], Math.max(CONSOLE_WIDTH_LIMITS.prompts[0], desiredPrompt)));
  const maxChat = Math.max(CONSOLE_WIDTH_LIMITS.chat[0], available - promptWidth - CONSOLE_WIDTH_LIMITS.evidence[0] * 2);
  const chatWidth = Math.round(Math.min(maxChat, Math.max(CONSOLE_WIDTH_LIMITS.chat[0], chat)));
  const evidence = Math.max(1, available - promptWidth - chatWidth);
  const minShare = Math.min(50, (CONSOLE_WIDTH_LIMITS.evidence[0] / evidence) * 100);
  const maxShare = Math.max(minShare, 100 - minShare);
  return { promptWidth, chatWidth, share: Math.round(Math.min(maxShare, Math.max(minShare, share)) * 100) / 100 };
}

export function consoleWidthController({ grid, handles, storage, storageKey = 'a2a-console-widths' }) {
  if (!grid || handles.length !== 3) throw new TypeError('Provide the Console grid and three resize handles.');
  // Migrate the old narrow presets once; new deliberate resizes survive reload.
  const saved = readConsoleWidths(storage, storageKey);
  let prompts = saved.prompts;
  let chat = saved.chat;
  let share = saved.share;
  let wideWidths = { ...saved };
  let drag = null, observer;
  const stackedMedia = matchMedia('(max-width: 1450px)');
  let wasStacked = stackedMedia.matches;
  const tracks = () => [...grid.children].filter(el => !el.matches('.gutter'));
  const apply = () => {
    const stacked = stackedMedia.matches;
    if (stacked !== wasStacked) {
      grid.style.gridTemplateColumns = '';
      ({ prompts, chat, share } = wideWidths);
      wasStacked = stacked;
    }
    const widths = stacked ? { ...wideWidths } : boundedConsoleShares(grid.clientWidth, prompts, chat, share);
    if (!stacked) { prompts = widths.promptWidth; chat = widths.chatWidth; share = widths.share; wideWidths = { ...widths }; }
    grid.style.gridTemplateColumns = stacked ? '' : `${widths.promptWidth}px 10px ${widths.chatWidth}px 10px minmax(${CONSOLE_WIDTH_LIMITS.evidence[0]}px,${widths.share / 50}fr) 10px minmax(${CONSOLE_WIDTH_LIMITS.evidence[0]}px,${(100 - widths.share) / 50}fr)`;
    handles.forEach(handle => { handle.tabIndex = stacked ? -1 : 0; handle.dataset.disabled = String(stacked); });
    handles[0].setAttribute('aria-valuenow', String(prompts));
    handles[0].setAttribute('aria-valuetext', `${prompts} pixel Prompts width`);
    handles[1].setAttribute('aria-valuenow', String(chat));
    handles[1].setAttribute('aria-valuetext', `${chat} pixel Chat width`);
    handles[2].setAttribute('aria-valuenow', String(Math.round(share)));
    handles[2].setAttribute('aria-valuetext', `${Math.round(share)}% Agent activity, ${100 - Math.round(share)}% Token chain`);
    try { storage?.setItem(storageKey, JSON.stringify({ revision: CONSOLE_WIDTH_REVISION, prompts, chat, share })); } catch { /* page-only and privacy-safe fallback */ }
  };
  const reset = index => {
    if (index === 0) prompts = CONSOLE_WIDTH_DEFAULTS.prompts;
    if (index === 1) chat = CONSOLE_WIDTH_DEFAULTS.chat;
    if (index === 2) share = CONSOLE_WIDTH_DEFAULTS.share;
    apply();
  };
  const stop = () => {
    drag = null;
    handles.forEach(handle => handle.removeAttribute('data-dragging'));
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', stop);
    window.removeEventListener('pointercancel', stop);
    window.removeEventListener('blur', stop);
  };
  const move = event => {
    if (!drag) return;
    const delta = event.clientX - drag.x;
    if (drag.index === 0) prompts = drag.value + delta;
    if (drag.index === 1) chat = drag.value + delta;
    if (drag.index === 2) share = drag.value + delta / drag.evidence * 100;
    apply();
  };
  const handlers = handles.map((handle, index) => {
    handle.setAttribute('role', 'separator');
    handle.setAttribute('aria-orientation', 'vertical');
    handle.setAttribute('aria-valuemin', index === 2 ? '25' : String(index === 0 ? CONSOLE_WIDTH_LIMITS.prompts[0] : CONSOLE_WIDTH_LIMITS.chat[0]));
    handle.setAttribute('aria-valuemax', index === 2 ? '75' : String(index === 0 ? 480 : 760));
    handle.setAttribute('title', 'Drag or use arrow keys; double-click to restore the default width');
    handle.setAttribute('aria-label', ['Resize Preset prompts and Chat', 'Resize Chat and Agent activity', 'Resize Agent activity and Token chain'][index]);
    const pointerdown = event => {
      if (event.button !== 0 || event.ctrlKey || handle.dataset.disabled === 'true') return;
      event.preventDefault(); stop(); handle.focus({ preventScroll: true }); handle.setPointerCapture?.(event.pointerId);
      const measured = getComputedStyle(grid).gridTemplateColumns.split(' ').map(Number.parseFloat);
      drag = { index, x: event.clientX, value: index === 2 ? share : index === 0 ? prompts : chat, evidence: index === 2 ? measured[4] + measured[6] : 0 };
      handle.dataset.dragging = 'true';
      window.addEventListener('pointermove', move); window.addEventListener('pointerup', stop);
      window.addEventListener('pointercancel', stop); window.addEventListener('blur', stop);
    };
    const keydown = event => {
      if (handle.dataset.disabled === 'true') return;
      const step = event.shiftKey ? 80 : 20;
      const sign = ['ArrowLeft', 'ArrowDown'].includes(event.key) ? -1 : ['ArrowRight', 'ArrowUp'].includes(event.key) ? 1 : 0;
      if (!sign && !['Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      if (index === 0) prompts = event.key === 'Home' ? CONSOLE_WIDTH_LIMITS.prompts[0] : event.key === 'End' ? CONSOLE_WIDTH_LIMITS.prompts[1] : prompts + sign * step;
      if (index === 1) chat = event.key === 'Home' ? CONSOLE_WIDTH_LIMITS.chat[0] : event.key === 'End' ? CONSOLE_WIDTH_LIMITS.chat[1] : chat + sign * step;
      if (index === 2) share = event.key === 'Home' ? 25 : event.key === 'End' ? 75 : share + sign * (step / 4);
      apply();
    };
    const dblclick = () => reset(index);
    handle.addEventListener('pointerdown', pointerdown);
    handle.addEventListener('keydown', keydown);
    handle.addEventListener('dblclick', dblclick);
    return { pointerdown, keydown, dblclick };
  });
  const resize = () => apply();
  if (typeof ResizeObserver === 'function') { observer = new ResizeObserver(resize); observer.observe(grid); }
  else window.addEventListener('resize', resize);
  stackedMedia.addEventListener('change', resize);
  apply();
  return { apply, reset, stop, destroy() { stop(); observer?.disconnect(); stackedMedia.removeEventListener('change', resize); window.removeEventListener('resize', resize); handles.forEach((handle, index) => { for (const [event, listener] of Object.entries({ pointerdown: handlers[index].pointerdown, keydown: handlers[index].keydown, dblclick: handlers[index].dblclick })) handle.removeEventListener(event, listener); }); } };
}
