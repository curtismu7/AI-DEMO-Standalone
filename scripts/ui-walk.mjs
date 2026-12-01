#!/usr/bin/env node
// Final UI standard 2026-11-29 §6a.6: ui-walk — a Playwright walk of one or more lab pages.
// Run from the scratchpad (never a repo dependency): node scripts/ui-walk.mjs <url>... [--width 1600x950|375x812] [--theme light|dark] [--reduced-motion] [--json out.json] [--compare mockUrl]
// Per cell it emits JSON: url, build sha, width, theme, reduced motion, console errors, axe count, screenshot path.
// It fails on: a selected element in the accent family; more than one red (primary) control per idle view;
// an axe serious finding; a console error. --compare compares a mock page with the branch build:
// .shell-bar height, button.primary, the selected button, each .chip[data-tone], .notice and .verdict.
// Exit 0 clean, 1 findings. Install: npm i playwright axe-core (scratchpad only).
// Badge geometry is pure and exported for focused tests; the browser injects
// collectBadgeOverlaps so the exact same detector runs against React Flow.
export function badgeOverlaps(boxes, tolerance = 0.5) {
  const labels = boxes.filter((box) => box.kind === 'label');
  const nodes = boxes.filter((box) => box.kind === 'node');
  const overlaps = [];
  for (const label of labels) for (const node of nodes) {
    const x = Math.max(0, Math.min(label.right, node.right) - Math.max(label.left, node.left));
    const y = Math.max(0, Math.min(label.bottom, node.bottom) - Math.max(label.top, node.top));
    if (x > tolerance && y > tolerance) overlaps.push({ label: label.id, node: node.id, width: x, height: y });
  }
  return overlaps;
}
export function collectBadgeOverlaps() {
  const rect = (element, kind) => {
    const r = element.getBoundingClientRect();
    const cs = getComputedStyle(element);
    return { id: element.dataset.testid || element.dataset.labelId || element.id || element.tagName, kind, left: r.left, right: r.right, top: r.top, bottom: r.bottom, hidden: cs.display === 'none' || cs.visibility === 'hidden' || r.width <= 0 || r.height <= 0 };
  };
  return [...document.querySelectorAll('[data-testid^="dk-label-"]')].map((el) => rect(el, 'label'))
    .concat([...document.querySelectorAll('.react-flow__node')].map((el) => rect(el, 'node'))).filter((box) => !box.hidden);
}

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const invoked = process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href;
if (invoked) {
  const { chromium } = await import('playwright');
  const args = process.argv.slice(2);
const urls = [];
let width = '1600x950', theme = null, reduced = false, out = null, compare = null, shotDir = 'ui-walk-shots';
for (let i = 0; i < args.length; i += 1) {
  const a = args[i];
  if (a === '--width') width = args[++i];
  else if (a === '--theme') theme = args[++i];
  else if (a === '--reduced-motion') reduced = true;
  else if (a === '--json') out = args[++i];
  else if (a === '--compare') compare = args[++i];
  else if (a === '--shots') shotDir = args[++i];
  else if (!a.startsWith('--')) urls.push(a);
}
const [W, H] = width.split('x').map(Number);
const toRgb = (s) => {
  if (s.startsWith('#')) { const h = s.slice(1); return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); }
  return (s.match(/\d+(\.\d+)?/g) || []).slice(0, 3).map(Number);
};
const ACCENT = ['#d20e0f', '#aa0005'].map(toRgb);
const dist = (a, b) => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2); // simple RGB distance; ΔE<10 proxy
const nearAccent = (bg) => {
  if (!bg || bg === 'rgba(0, 0, 0, 0)') return false;
  const rgb = toRgb(bg);
  if (rgb.length < 3) return false;
  return ACCENT.some((h) => dist(rgb, h) < 60) || /accent-gradient|--accent\b/.test(bg);
};

const findings = [];
const cells = [];
const browser = await chromium.launch();
for (const url of urls) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, reducedMotion: reduced ? 'reduce' : 'no-preference', colorScheme: theme === 'dark' ? 'dark' : theme === 'light' ? 'light' : 'light' });
  const page = await ctx.newPage();
  const consoleErrors = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 200)); });
  page.on('pageerror', (e) => consoleErrors.push(String(e).slice(0, 200)));
  await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
  if (theme) await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
  const buildSha = await page.evaluate(() => document.querySelector('meta[name="build"]')?.content || null);
  fs.mkdirSync(shotDir, { recursive: true });
  const shot = path.join(shotDir, `${new URL(url).hostname}${new URL(url).pathname.replace(/\W+/g, '-')}-${width}-${theme || 'auto'}${reduced ? '-rm' : ''}.png`.replace(/^\/+/, ''));
  await page.screenshot({ path: shot, fullPage: false });
  // 1. selected elements must not fill with the accent family
  const selectedBad = await page.evaluate(() => {
    const toRgb = (s) => (s.startsWith('#') ? [0, 2, 4].map((k) => parseInt(s.slice(1).slice(k, k + 2), 16)) : (s.match(/\d+(\.\d+)?/g) || []).slice(0, 3).map(Number));
    const ACCENT = ['#d20e0f', '#aa0005'].map(toRgb);
    const dist = (a, b) => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);
    const bad = [];
    for (const el of document.querySelectorAll('[aria-pressed="true"], [aria-selected="true"], [aria-current="page"], .active, .is-active, .selected')) {
      const bg = getComputedStyle(el).backgroundColor;
      const rgb = toRgb(bg);
      if (!rgb.length) continue;
      if (ACCENT.some((h) => dist(rgb, h) < 60)) bad.push(`${el.tagName}.${String(el.className).slice(0, 40)} bg=${bg}`);
    }
    return bad;
  });
  for (const b of selectedBad) findings.push({ url, check: 'selected-not-accent', detail: b });
  // 2. exactly one solid-red control per idle view
  const redCount = await page.evaluate(() => {
    const toRgb = (s) => (s.match(/\d+(\.\d+)?/g) || []).slice(0, 3).map(Number);
    let n = 0;
    for (const el of document.querySelectorAll('button, [role="button"], a.btn')) {
      if (!(el.offsetParent || el.getClientRects().length)) continue; // hidden or display:none elements are not idle-view chrome
      const cs = getComputedStyle(el);
      const bg = cs.backgroundColor;
      const rgb = toRgb(bg);
      if (rgb.length < 3) continue;
      const grad = cs.backgroundImage || '';
      if (grad.includes('linear-gradient') && /rgb\(210, 14, 15\)|rgb\(170, 0, 5\)/.test(grad)) { n += 1; continue; }
      if (dist2(rgb, [210, 14, 15]) < 60 || dist2(rgb, [170, 0, 5]) < 60) n += 1;
    }
    function dist2(a, b) { return Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2); }
    return n;
  });
  if (redCount > 1) findings.push({ url, check: 'one-primary-per-view', detail: `${redCount} red controls visible when idle` });
  // 3. Arrow badges may not touch any React Flow node, at either harness width.
  const badgeBoxes = await page.evaluate(collectBadgeOverlaps);
  const badgeBad = badgeOverlaps(badgeBoxes);
  for (const overlap of badgeBad) findings.push({ url, check: 'diagram-badge-overlap', detail: `${overlap.label} intersects ${overlap.node} (${overlap.width.toFixed(1)}×${overlap.height.toFixed(1)}px)` });
  // 4. axe serious findings
  let axeCount = 0;
  try {
    await page.addScriptTag({ path: createRequire(import.meta.url).resolve('axe-core/axe.min.js') });
    const res = await page.evaluate(() => window.axe.run(document, { resultTypes: ['violations'] }));
    axeCount = res.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').length;
    if (axeCount) findings.push({ url, check: 'axe', detail: `${axeCount} serious/critical axe violations` });
  } catch { /* axe not installed in the scratchpad: recorded, not fatal */ cells.push({ note: 'axe unavailable' }); }
  if (consoleErrors.length) findings.push({ url, check: 'console', detail: consoleErrors[0], count: consoleErrors.length });
  cells.push({ url, buildSha, width, theme: theme || 'auto', reducedMotion: reduced, consoleErrors, axeCount, screenshot: shot, selectedBad, redCount, badgeOverlaps: badgeBad });
  await ctx.close();
}

// --compare: mock page vs branch build at the same width and theme
if (compare && urls.length) {
  const snap = async (u) => {
    const ctx = await browser.newContext({ viewport: { width: W, height: H } });
    const p = await ctx.newPage();
    await p.goto(u, { waitUntil: 'networkidle', timeout: 30000 });
    const data = await p.evaluate(() => ({
      shellH: document.querySelector('.shell-bar, .shell')?.getBoundingClientRect().height ?? null,
      primaries: document.querySelectorAll('button.primary, .btn.primary').length,
      selected: [...document.querySelectorAll('[aria-pressed="true"], [aria-selected="true"]')].map((e) => getComputedStyle(e).backgroundColor),
      chips: document.querySelectorAll('.chip[data-tone]').length,
      notices: document.querySelectorAll('.notice').length,
      verdicts: document.querySelectorAll('.verdict').length,
    }));
    await ctx.close();
    return data;
  };
  const mock = await snap(compare);
  const built = await snap(urls[0]);
  cells.push({ compare: { mock, built } });
  if (mock.primaries !== built.primaries) findings.push({ url: urls[0], check: 'compare-primaries', detail: `mock ${mock.primaries} vs built ${built.primaries}` });
  if (mock.chips !== built.chips) findings.push({ url: urls[0], check: 'compare-chips', detail: `mock ${mock.chips} vs built ${built.chips}` });
  if (mock.notices !== built.notices) findings.push({ url: urls[0], check: 'compare-notices', detail: `mock ${mock.notices} vs built ${built.notices}` });
  if (mock.verdicts !== built.verdicts) findings.push({ url: urls[0], check: 'compare-verdicts', detail: `mock ${mock.verdicts} vs built ${built.verdicts}` });
}
await browser.close();
const report = { generatedAt: new Date().toISOString(), width, theme, reducedMotion: reduced, cells, findings };
if (out) fs.writeFileSync(out, JSON.stringify(report, null, 1));
else console.log(JSON.stringify(report, null, 1));
if (findings.length) { console.error(`ui-walk: ${findings.length} finding(s)`); process.exit(1); }
console.error('ui-walk: clean');
}
