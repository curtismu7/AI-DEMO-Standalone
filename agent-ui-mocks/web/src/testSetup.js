import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

// The mocks include packages whose upstream test runner provides this cleanup.
// Keep each mounted view and portal out of the next case.
afterEach(() => { cleanup(); });

// React Flow measures the DOM; jsdom has no layout, so give it the few browser APIs it reads.
class RO {
  static reads = [];
  constructor(read) { this.read = read; RO.reads.push(this); }
  observe(element) { this.target = element; this.read?.([{ target: element, contentRect: { width: element.clientWidth || 200, height: element.clientHeight || 80 } }]); }
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver = globalThis.ResizeObserver || RO;
globalThis.DOMMatrixReadOnly = globalThis.DOMMatrixReadOnly || class { constructor() { this.m22 = 1; } };
Object.defineProperties(HTMLElement.prototype, {
  offsetWidth: { configurable: true, get() { return 200; } },
  offsetHeight: { configurable: true, get() { return 80; } },
});

// Some Node versions expose a half-working global localStorage that shadows jsdom's; use a plain in-memory one.
if (typeof globalThis.localStorage?.clear !== "function") {
  const store = new Map();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k), clear: () => store.clear() },
  });
}

// jsdom has no scrolling; the reel and the step scroll call these.
Element.prototype.scrollTo = Element.prototype.scrollTo || function scrollTo() {};
Element.prototype.scrollIntoView = Element.prototype.scrollIntoView || function scrollIntoView() {};
window.scrollTo = () => {};

// The live motion preference and WAAPI are browser APIs jsdom does not implement.
window.matchMedia = window.matchMedia || ((query) => ({ media: query, matches: false, addEventListener() {}, removeEventListener() {} }));
Element.prototype.animate = Element.prototype.animate || function animate() { return { cancel() {}, finished: Promise.resolve() }; };
