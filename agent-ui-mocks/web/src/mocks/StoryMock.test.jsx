import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import { beforeEach, describe, expect, test } from "vitest";
import StoryMock from "./StoryMock";

const next = async () => { await act(async () => { fireEvent.click(screen.getByTestId("story-next")); }); };
const back = async () => { await act(async () => { fireEvent.click(screen.getByTestId("story-back")); }); };
const story = async () => { await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Story", exact: true })); }); };
const openingSlide = () => waitFor(() => expect(document.querySelector('.story-slide')).toHaveTextContent('One page, three Story effects'));

// Restore explicit geometry here: shared overlay tests replace the prototype's
// zero-sized jsdom boxes, and defer their own restoration to an async teardown.
beforeEach(() => {
  HTMLElement.prototype.getBoundingClientRect = function () {
    if (this.classList?.contains("story-bar")) return { left: 0, top: 0, width: 0, height: 0, right: 0, bottom: 0 };
    return { left: 20, top: 100, width: 300, height: 100, right: 320, bottom: 200 };
  };
});
describe("isolated Story mock harness", () => {
  test("starts with an opening slide and reaches spotlight and chapter bubbles", async () => {
    render(<StoryMock />);
    expect(screen.queryByTestId("story-bar")).toBeNull();
    expect(screen.getByText("No hops yet. The proof strip is empty.")).toBeInTheDocument();
    expect(document.querySelector(".story-mock__dock").hidden).toBe(true);
    await story();
    await openingSlide();
    expect(document.querySelector(".story-mock__dock").hidden).toBe(false);
    expect(document.querySelector('.story-slide')).toHaveAttribute('aria-label', 'One page, three Story effects');
    expect(screen.queryByRole("group", { name: "Chapters" })).toBeNull();
    await next();
    expect(document.querySelector(".story-rail").textContent).toContain("Scene 1 of 3");
    expect(document.querySelector(".story-hl")).not.toHaveClass("spot");
    await next();
    expect(document.querySelector(".story-hl")).toHaveClass("spot");
    expect(document.documentElement.style.overflow).not.toBe("hidden");
    expect(document.querySelector(".story-proof")).toBeNull();
  });

  test("populate and reset drive runHops proof cells without real claims", async () => {
    render(<StoryMock />);
    await story();
    await openingSlide();
    await next();
    fireEvent.click(screen.getByRole("button", { name: "Populate simulated hops" }));
    const proof = document.querySelector(".story-proof");
    expect(proof.textContent).toContain("Hops run3");
    expect(proof.textContent).toContain("Allowed1");
    expect(proof.textContent).toContain("Refused1");
    expect(proof.textContent).toContain("Simulated");
    expect(proof.textContent).not.toContain("Logged by the product");
    fireEvent.click(screen.getByRole("button", { name: "Reset empty" }));
    expect(document.querySelector(".story-proof")).toBeNull();
  });

  test("finish, back and empty reset do not leave stale proof", async () => {
    render(<StoryMock />);
    await story(); await openingSlide();
    fireEvent.click(screen.getByRole("button", { name: "Populate simulated hops" }));
    for (let i = 0; i < 5; i += 1) await next();
    expect(document.querySelector(".story-proof")).toBeNull();
    expect(screen.getByRole("button", { name: "Restart" })).toBeInTheDocument();
    await back();
    expect(document.querySelector(".story-proof")).not.toBeNull();
    expect(document.querySelectorAll("button.primary")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Reset empty" }));
    expect(document.querySelector(".story-proof")).toBeNull();
  });

  test("back, next, exit and mode cleanup restore overlays", async () => {
    render(<StoryMock />);
    await story();
    await openingSlide();
    await next(); await next();
    expect(document.querySelector(".story-hl")).toHaveClass("spot");
    expect(document.querySelector(".story-mock").style.getPropertyValue("--story-mock-controls-height")).toBe("24px");
    await back();
    expect(document.querySelector(".story-hl")).not.toHaveClass("spot");
    expect(document.body.style.transform).toBe("");
    await next();
    expect(document.querySelector(".story-hl")).toHaveClass("spot");
    await act(async () => { fireEvent.click(screen.getByTestId("story-exit")); });
    await waitFor(() => expect(screen.queryByTestId("story-bar")).toBeNull());
    expect(document.querySelector(".story-hl,.story-bub,.story-rail,.story-proof")).toBeNull();
    expect(document.body.style.transform).toBe("");
    expect(document.documentElement.style.paddingBottom).toBe("");
    expect(document.documentElement.style.getPropertyValue("--story-rail-h")).toBe("");
    await story();
    await openingSlide();
    fireEvent.click(screen.getByRole("button", { name: "Demo", exact: true }));
    expect(document.querySelector(".story-slide,.story-hl,.story-bub,.story-rail,.story-proof")).toBeNull();
  });

  test("repeated Story to Demo switches destroy every overlay listener and observer", async () => {
    const disconnects = [];
    const active = new Set();
    const overlayListener = (listener, event, callback) => listener === window && ((event === 'resize' && callback.name === 'reflow') || (event === 'scroll' && callback.name === 'scrolled'));
    const origAdd = window.addEventListener;
    const origRemove = window.removeEventListener;
    window.addEventListener = function(...args) {
      const result = origAdd.apply(this, args);
      if (overlayListener(this, ...args) && ![...active].some((entry) => entry[0] === this && entry[1] === args[0] && entry[2] === args[1])) active.add([this, args[0], args[1]]);
      return result;
    };
    window.removeEventListener = function(...args) {
      const result = origRemove.apply(this, args);
      for (const entry of active) if (entry[0] === this && entry[1] === args[0] && entry[2] === args[1]) active.delete(entry);
      return result;
    };
    const Observer = globalThis.ResizeObserver;
    globalThis.ResizeObserver = class extends Observer {
      constructor(callback) { super(callback); this.disconnected = false; disconnects.push(this); }
      disconnect() { this.disconnected = true; super.disconnect(); }
    };
    try {
      const app = render(<StoryMock />);
      for (let i = 0; i < 3; i += 1) {
        await story(); await openingSlide(); await next();
        expect(active).toHaveLength(2);
        await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Demo", exact: true })); });
        expect(active).toHaveLength(0);
      }
      expect(disconnects.length).toBeGreaterThan(0);
      expect(disconnects.every((observer) => observer.disconnected)).toBe(true);
      app.unmount();
    } finally {
      globalThis.ResizeObserver = Observer;
      window.addEventListener = origAdd;
      window.removeEventListener = origRemove;
    }
  });
});
