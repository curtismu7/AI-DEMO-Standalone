// Opt-in live Story helpers. No DOM dependency: the browser is a tiny supplied fake, so CI needs no browser package.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createLiveSpotlight } from '../shared/story/liveSpotlight.js';
import { createLiveIndicator, liveBlurb } from '../shared/story/liveIndicator.js';
import { readRunHops, liveIndex } from '../shared/story/liveIndex.js';
import { scenesFromSteps, sceneAt, sceneSection, sceneRail, createSceneControls } from '../shared/story/sceneRail.js';

function fakeDocument() {
  const style = new Map();
  const props = new Map();
  const root = {
    appendChild(child) { (this.children ||= []).push(child); child.remove = () => { this.children = this.children.filter((v) => v !== child); }; return child; },
    style: {
      setProperty: (k, v) => style.set(k, String(v)),
      removeProperty: (k) => style.delete(k),
    },
    dataset: {},
  };
  const target = { current: null };
  const listeners = new Map();
  const view = {
    addEventListener: (n, f) => { if (!listeners.has(n)) listeners.set(n, new Set()); listeners.get(n).add(f); },
    removeEventListener: (n, f) => listeners.get(n)?.delete(f),
  };
  return {
    documentElement: root,
    createElement: (tag) => ({ tagName: tag.toUpperCase(), style: {}, className: '', dataset: {}, attributes: {}, setAttribute(k, v) { this.attributes[k] = String(v); }, remove() {} }),
    defaultView: view,
    getComputedStyle: () => ({ getPropertyValue: (k) => props.get(k) || '' }),
    style, props, listeners, target,
  };
}

test('live spotlight follows its target, offsets the sticky header, and never scrolls or locks the page', () => {
  const doc = fakeDocument();
  let focus = 0; let scroll = 0;
  const thisRect = { left: 20, top: 90, right: 220, bottom: 140, width: 200, height: 50 };
  const target = {
    isConnected: true,
    style: {},
    classList: { add() {}, remove() {} },
    focus: () => { focus += 1; },
    scrollIntoView: () => { scroll += 1; },
    getBoundingClientRect: () => thisRect,
  };
  doc.target = target;
  doc.props.set('--head-h', '64px');
  const spot = createLiveSpotlight({ doc, target: () => target });
  assert.equal(target.getBoundingClientRect().top, 90);
  assert.equal(spot.active(), true);
  assert.equal(focus, 0); assert.equal(scroll, 0);
  assert.equal(doc.documentElement.style.overflow, undefined);
  assert.equal(spot.box().top, 90);
  doc.props.set('--head-h', '96');
  thisRect.top = 240; thisRect.bottom = 290;
  const scrollListener = doc.listeners.get('scroll').values().next().value;
  scrollListener();
  assert.equal(spot.box().top, 240, 'capture-phase scroll follows the target');
  assert.equal(scroll, 0, 'the helper never auto-scrolls');
  spot.destroy();
  assert.equal(spot.active(), false);
});

test('spotlight replaces and restores only its own inline outline and class', () => {
  const target = { isConnected: true, getBoundingClientRect: () => ({ left: 1, top: 2, right: 3, bottom: 4, width: 2, height: 2 }), style: { outline: 'old', outlineOffset: '2px' }, classList: { values: new Set(['host']), add(v) { this.values.add(v); }, contains(v) { return this.values.has(v); }, remove(v) { this.values.delete(v); } } };
  const spot = createLiveSpotlight({ doc: fakeDocument(), target: () => target });
  assert.equal(target.style.outline, '3px solid var(--accent)');
  assert.equal(target.classList.values.has('story-live-spotlight'), true);
  spot.destroy();
  assert.equal(target.style.outline, 'old'); assert.equal(target.style.outlineOffset, '2px');
  assert.equal(target.classList.values.has('host'), true);
});

test('current hop is read-only: executing work is not described as agent talk, an agent reply is', () => {
  assert.equal(liveBlurb({ phase: 'executing', hop: { kind: 'tool-dispatched', label: 'Read balance' } }).label, 'Executing');
  assert.equal(liveBlurb({ phase: 'talking', hop: { kind: 'agent-reply' } }).label, 'Talking');
  assert.equal(liveBlurb({ phase: 'talking', hop: { kind: 'tool-dispatched' } }).label, 'Executing', 'a wrong phase cannot call a tool agent talk');
  assert.equal(liveBlurb({ phase: 'executing', hop: { kind: 'tool-dispatched', label: 'Read balance' } }).text, 'Executing: Read balance');
  assert.equal(liveBlurb({ phase: 'idle', hop: null }), null);
  assert.throws(() => { liveBlurb({ phase: 'executing', hop: { kind: 'tool-dispatched' } }).hop.kind = 'agent-reply'; }, TypeError);
});

test('indicator reads the optional runHops subscription, and malformed host data shows no activity', () => {
  const doc = fakeDocument();
  const hops = [{ kind: 'tool-dispatched', label: 'Read balance', ran: true }];
  let notify; const seen = [];
  const host = { runHops: () => hops, onRun: (f) => { notify = f; return () => { notify = null; }; } };
  const indicator = createLiveIndicator({ doc, host, getPhase: () => 'executing' });
  const off = indicator.subscribe((v) => seen.push(v));
  notify(); assert.equal(seen.at(-1).text, 'Executing: Read balance');
  host.runHops = () => { throw new Error('gone'); };
  notify(); assert.equal(seen.at(-1), null);
  assert.equal(doc.documentElement.children[0].style.top, 'var(--head-h, 0px)');
  assert.equal(doc.documentElement.children[0].style.position, 'fixed');
  assert.equal(doc.documentElement.children[0].attributes['aria-live'], 'off');
  off(); indicator.destroy(); assert.equal(notify, null); assert.deepEqual(doc.documentElement.children, []);
});

test('indicator reads engine.current, tracks a changing header offset, and ignores a direct stale hop after Reset', () => {
  const doc = fakeDocument();
  const engine = { current: { hop: { kind: 'tool-dispatched', label: 'From engine' } } };
  const indicator = createLiveIndicator({ doc, engine, initialHop: { kind: 'agent-reply' }, getPhase: () => 'executing' });
  assert.equal(indicator.read().text, 'Executing: From engine');
  engine.current = null;
  assert.equal(indicator.read(), null, 'Reset clears engine activity instead of using initialHop');
  engine.current = { hop: { kind: 'tool-dispatched', label: 'From engine' } };
  const measured = createLiveIndicator({ doc, engine, top: () => Number.parseFloat(doc.props.get('--head-h')), getPhase: () => 'executing' });
  doc.props.set('--head-h', '96px');
  measured.refresh(); assert.equal(doc.documentElement.children.at(-1).style.top, '96px');
  measured.destroy();
  indicator.refresh(); assert.equal(doc.documentElement.children[0].style.top, 'var(--head-h, 0px)');
  assert.equal(doc.style.get('--story-live-indicator-h'), '36px');
  indicator.destroy(); assert.equal(doc.style.has('--story-live-indicator-h'), false);
  const direct = createLiveIndicator({ doc, host: {}, initialHop: { kind: 'agent-reply' }, getPhase: () => 'talking' });
  assert.equal(direct.read().text, 'Talking: The agent is composing a reply'); direct.destroy();
});

test('liveIndex reads current from an engine when available and falls back to runHops without it', () => {
  const hops = [{ kind: 'gateway-check' }, { kind: 'agent-reply' }];
  const engine = { current: { hops, index: 1 } };
  assert.equal(Object.isFrozen(liveIndex(engine, {}).hop), true);
  assert.equal(liveIndex(engine, { runHops: () => [] }).hop.kind, 'agent-reply');
  assert.equal(liveIndex({}, { runHops: () => hops }).index, 1);
  assert.equal(liveIndex({}, {}).hop, null);
  assert.equal(readRunHops({ runHops: () => ({ bad: true }) }), null);
  const bad = { runHops: () => { throw new Error('unavailable'); } };
  assert.deepEqual(liveIndex({ current: { hops: null } }, bad), { hop: null, index: -1, hops: [] });
});

test('scene index counts eligible bubbles only and stays correct across Back and hidden steps', () => {
  const steps = [
    { key: 'open', type: 'slide' },
    { key: 'a1', type: 'bubble', scene: { key: 'ask', label: 'Ask' } },
    { key: 'skip', type: 'bubble', scene: { key: 'ask', label: 'Ask' }, when: () => false },
    { key: 'b1', type: 'bubble', scene: { key: 'run', label: 'Run' } },
    { key: 'b2', type: 'bubble', scene: { key: 'run', label: 'Run' } },
  ];
  const scenes = scenesFromSteps(steps);
  assert.deepEqual(scenes.map((s) => [s.key, s.weight]), [['ask', 1], ['run', 2]]);
  assert.deepEqual(scenesFromSteps([{ type: 'bubble', modes: ['mock'], scene: { key: 'mock' } }], 'mock').map((s) => s.key), ['mock']);
  assert.equal(scenesFromSteps(steps, 'mock').length, 2, 'steps without modes are eligible in both modes');
  assert.deepEqual(sceneAt(scenes, 1), { index: 1, step: 1, steps: 2 }, 'Next enters the next scene');
  assert.deepEqual(sceneAt(scenes, 0), { index: 0, step: 1, steps: 1 }, 'Back returns to the first scene');
  assert.deepEqual(sceneAt(scenes, 0), { index: 0, step: 1, steps: 1 });
  assert.deepEqual(sceneAt(scenes, 1), { index: 1, step: 1, steps: 2 });
  assert.deepEqual(sceneAt(scenes, 2), { index: 1, step: 2, steps: 2 });
});

function element(tag) {
  const children = [];
  return {
    tagName: tag.toUpperCase(), children, style: {}, dataset: {}, attributes: {},
    className: '', textContent: '', hidden: false, isConnected: true,
    getBoundingClientRect() { return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }; },
    setAttribute(k, v) { this.attributes[k] = String(v); }, getAttribute(k) { return this.attributes[k]; },
    append(...more) { children.push(...more); }, appendChild(child) { children.push(child); return child; },
    addEventListener(type, f) { this[`on${type}`] = f; },
  };
}

test('sceneSection is an unfocused chapter with header scroll offsets', () => {
  const doc = { createElement: element };
  const section = sceneSection({ doc, id: 'decision', title: 'Decision', label: 'Chapter 2' });
  assert.equal(section.tagName, 'SECTION'); assert.equal(section.className, 'story-scene');
  assert.equal(section.attributes['aria-labelledby'], 'scene-decision-title');
  assert.equal(section.attributes.tabindex, undefined);
  assert.equal(section.style.scrollMarginTop, 'calc(var(--head-h, 0px) + var(--s-4, 16px))');
  assert.equal(section.children[1].textContent, 'Decision');
  assert.equal(section.children[0].textContent, 'Chapter 2');
});

test('scene controls expose Previous, scene toggle and Next with 44px targets and no focus movement', () => {
  const doc = { createElement: element, documentElement: element('html') }; const calls = [];
  const rail = sceneRail({ doc, scenes: [{ key: 'a', label: 'Ask' }, { key: 'b', label: 'Run' }], index: 1 });
  const controls = createSceneControls({ doc, rail, onPrevious: () => calls.push('previous'), onNext: () => calls.push('next') });
  assert.equal(controls.children.length, 3);
  assert.deepEqual(controls.children.map((c) => c.textContent), ['Previous', 'Run', 'Next']);
  assert.equal(controls.children[0].style.minHeight, '44px'); assert.equal(controls.children[2].style.minHeight, '44px');
  assert.equal(controls.children[1].attributes['aria-expanded'], 'true');
  controls.children[1].onclick();
  assert.equal(rail.hidden, true); assert.equal(controls.children[1].attributes['aria-expanded'], 'false');
  controls.children[1].onclick();
  assert.equal(rail.hidden, false); assert.equal(controls.children[1].attributes['aria-expanded'], 'true');
  controls.children[0].onclick(); controls.children[2].onclick();
  assert.deepEqual(calls, ['previous', 'next']);
});
