// sceneRail.js: opt-in chapter helpers for live Story. scenesFromSteps counts eligible bubble steps; sceneAt maps a zero-based eligible bubble position.
// sceneSection adds no tabindex and never focuses/scrolls. The controls issue callbacks only. Styling/motion belongs to the page or parent shared CSS.

export function scenesFromSteps(steps = [], mode = 'real') {
  const scenes = [];
  for (const step of steps) {
    if (step?.type !== 'bubble') continue;
    let eligible = !step.modes || step.modes.includes(mode);
    try { if (step.when && step.when() === false) eligible = false; } catch { /* the engine also shows a failed condition */ }
    if (!eligible) continue;
    if (!step.scene?.key) { scenes.push(null); continue; } // an ungrouped bubble separates repeated consecutive scene keys
    const current = scenes.at(-1);
    const label = step.scene.label || step.scene.key;
    if (current?.key === step.scene.key && current.label === label) { current.weight += 1; current.stepKeys.push(step.key); }
    else scenes.push({ key: step.scene.key, label, weight: 1, stepKeys: [step.key] });
  }
  return scenes.filter(Boolean);
}

export function sceneAt(scenes = [], bubbleIndex = -1) {
  if (!scenes.length || bubbleIndex < 0) return { index: -1, step: 0, steps: 0 };
  let at = 0;
  for (let index = 0; index < scenes.length; index += 1) {
    const weight = Math.max(1, Number(scenes[index].weight) || 1);
    if (bubbleIndex < at + weight) return { index, step: bubbleIndex - at + 1, steps: weight };
    at += weight;
  }
  const index = scenes.length - 1;
  return { index, step: Math.max(1, Number(scenes[index].weight) || 1), steps: Math.max(1, Number(scenes[index].weight) || 1) };
}

export function sceneSection({ doc = document, id, title, label = '', className = '' } = {}) {
  if (!id) throw new Error('sceneSection needs an id');
  const section = doc.createElement('section'); section.id = `scene-${id}`; section.className = `story-scene${className ? ` ${className}` : ''}`;
  section.setAttribute('aria-labelledby', `scene-${id}-title`);
  section.style.scrollMarginTop = 'calc(var(--head-h, 0px) + var(--s-4, 16px))';
  section.style.scrollMarginBottom = 'var(--story-rail-h, 0px)';
  const heading = doc.createElement('p'); heading.className = 'story-scene__chapter'; heading.textContent = label;
  const h = doc.createElement('h2'); h.id = `scene-${id}-title`; h.textContent = title || label || id;
  section.append(heading, h);
  return section;
}

export function sceneRail({ doc = document, root = doc.documentElement, scenes = [], index = -1, step = 0, steps = 0 } = {}) {
  if (!Array.isArray(scenes) || !scenes.length) return null;
  const rail = doc.createElement('nav'); rail.className = 'story-scene-rail'; rail.setAttribute('aria-label', 'Story scenes');
  const list = doc.createElement('ol');
  scenes.forEach((scene, i) => {
    const item = doc.createElement('li'); item.className = i === index ? 'current' : ''; item.dataset.scene = scene.key;
    if (i === index) item.setAttribute('aria-current', 'step');
    item.textContent = scene.label || scene.key;
    if (i === index && steps > 0) item.setAttribute('aria-label', `Scene ${i + 1} of ${scenes.length}: ${scene.label || scene.key}, step ${step} of ${steps}`);
    list.appendChild(item);
  });
  rail.appendChild(list); root.appendChild(rail);
  return rail;
}

export function createSceneControls({ doc = document, rail = null, onPrevious = () => {}, onNext = () => {}, onChange = () => {}, nextDisabled = false, previousDisabled = false } = {}) {
  const controls = doc.createElement('div'); controls.className = 'story-scene-controls'; controls.setAttribute('role', 'group'); controls.setAttribute('aria-label', 'Scene navigation');
  const previous = doc.createElement('button'); previous.type = 'button'; previous.textContent = 'Previous'; previous.disabled = previousDisabled;
  const toggle = doc.createElement('button'); toggle.type = 'button'; toggle.className = 'story-scene-toggle';
  toggle.textContent = rail?.querySelector?.('[aria-current="step"]')?.textContent || rail?.children?.[0]?.children?.find?.((c) => c.className === 'current')?.textContent || 'Scenes';
  toggle.setAttribute('aria-expanded', String(rail ? !rail.hidden : false));
  const next = doc.createElement('button'); next.type = 'button'; next.textContent = 'Next'; next.disabled = nextDisabled;
  for (const button of [previous, toggle, next]) { button.style.minHeight = '44px'; button.style.minWidth = '44px'; }
  previous.addEventListener('click', onPrevious); next.addEventListener('click', onNext);
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute?.('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    if (rail) rail.hidden = !open;
    onChange(open);
  });
  controls.append(previous, toggle, next);
  return controls;
}
