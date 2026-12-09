// Criterion 28, one top menu (spec docs/specs/2026-12-06-top-menu-standard.md, agreed 2026-12-06).
// The bar's regions, the tools' order and each control's type, the View and Help menus, the phone sheet and the overflow guard.
import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ShellBar from "./ShellBar.jsx";
import TopMenu, { CATALOGUE, chooseFit } from "./TopMenu.jsx";

const NAV = { items: [{ id: "run", label: "Agent run" }, { id: "gate", label: "Transfer gate" }], current: "run", onSelect: vi.fn() };
const full = (over = {}) => ({
  brand: { mark: "HITL", name: "HITL MFA Lab", href: "#run" },
  nav: NAV,
  mode: { value: "real", onChange: vi.fn(), realAvailable: true },
  demoStory: { value: "demo", onChange: vi.fn() },
  present: { active: false, onToggle: vi.fn() },
  talkTrack: { active: false, onToggle: vi.fn() },
  onReset: vi.fn(),
  extra: { node: <button type="button" className="tbtn" data-testid="extra-workspace">Workspace</button>, sheet: <button type="button" data-testid="sheet-extra-workspace">Workspace</button> },
  help: { onClick: vi.fn() },
  version: "v1.4.2",
  postman: { repo: "curtismu7/x-LAB", slug: "x" },
  theme: { value: "auto", onChange: vi.fn() },
  fontSize: { value: "M", onChange: vi.fn() },
  vertical: { value: "airlines", onChange: vi.fn(), options: [{ id: "airlines", label: "Airline" }, { id: "banking", label: "Bank" }] },
  showSignIn: true,
  signedIn: { subject: null, onSignIn: vi.fn(), onSignOut: vi.fn() },
  returnTo: { href: "/customer-agent/", label: "Customer Agent" },
  shelfUrl: "https://shelf.example/",
  ...over,
});
const row = () => screen.getByTestId("top-menu").querySelector(".top-menu__row");
const order = () => [...row().querySelectorAll(":scope > [data-cat]")].map((e) => e.dataset.cat).filter((c, i, a) => a.indexOf(c) === i);

describe("ShellBar: brand and nav on the left, tools on the right", () => {
  it("draws brand, then nav, then the tools, inside one shell-bar", () => {
    render(<ShellBar {...full()} />);
    const bar = screen.getByTestId("shell-bar");
    expect(bar).toHaveClass("shell-bar", "shell-bar--std");
    const kids = [...bar.querySelector(".shell-bar__in").children].map((e) => e.dataset.testid || e.className);
    expect(kids[0]).toBe("shell-brand");
    expect(kids[1]).toMatch(/shell-bar__nav/);
    expect(kids[2]).toBe("top-menu");
    expect(screen.getByTestId("shell-brand")).toHaveAttribute("title", "HITL MFA Lab");
  });

  it("marks the current tab and calls onSelect", () => {
    render(<ShellBar {...full()} />);
    const nav = screen.getByRole("navigation", { name: "Lab sections" });
    expect(within(nav).getByRole("link", { name: "Agent run" })).toHaveAttribute("aria-current", "page");
    fireEvent.click(within(nav).getByRole("link", { name: "Transfer gate" }));
    expect(NAV.onSelect).toHaveBeenCalledWith("gate");
  });

  it("never draws the nav inside the tool row", () => {
    render(<ShellBar {...full()} />);
    expect(row().querySelector("nav")).toBeNull();
  });
});

describe("the tools: one order, one type each", () => {
  it("draws the full set in the catalogue order", () => {
    render(<ShellBar {...full()} />);
    expect(order()).toEqual(["T1", "T2", "T3", "T4", "T5", "T6", "T7", "T8", "T10", "T11", "T12", "T13"]);
    expect(CATALOGUE.map((c) => c.id)).toEqual(["B1", "N1", "T1", "T2", "T3", "T4", "T5", "T6", "T7", "T8", "T9", "T10", "T11", "T12", "T13"]);
  });

  it("draws the minimum set (Help, View, Shelf) and nothing else", () => {
    render(<ShellBar brand={{ mark: "MRS", name: "MCP Resource Server" }} help={{}} shelfUrl="https://shelf.example/" theme={{ value: "auto", onChange() {} }} />);
    expect(order()).toEqual(["T7", "T8", "T12", "T13"]);
  });

  it("gives each control its type", () => {
    render(<ShellBar {...full()} />);
    expect(screen.getByRole("group", { name: "Mode" })).toHaveAttribute("data-testid", "mode-seg");
    expect(screen.getByRole("group", { name: "Demo or Story" })).toHaveAttribute("data-testid", "story-toggle");
    expect(screen.getByTestId("presenter")).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByTestId("talk-track-toggle")).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByTestId("reset")).toHaveAccessibleName(/Reset the lab/);
    expect(screen.getByTestId("help-menu")).toHaveAttribute("aria-haspopup", "menu");
    expect(screen.getByTestId("view-menu")).toHaveAttribute("aria-haspopup");
    expect(screen.getByTestId("shelf-link").tagName).toBe("A");
    expect(screen.getByTestId("return-link")).toHaveAttribute("href", "/customer-agent/");
    expect(screen.getByTestId("return-link")).toHaveTextContent("Back to Customer Agent");
  });

  it("has no version or Postman button and no Vertical select in the row", () => {
    render(<ShellBar {...full()} />);
    expect(row().querySelector('[data-testid="version"]')).toBeNull();
    expect(row().querySelector('[data-testid="postman-download"]')).toBeNull();
    expect(row().querySelector("select")).toBeNull();
  });

  it("draws Sign in as a neutral bar button after View, not centred and not red", () => {
    const onSignIn = vi.fn();
    render(<ShellBar {...full({ signedIn: { subject: null, onSignIn } })} />);
    const b = screen.getByTestId("sign-in");
    expect(b).toHaveClass("tbtn");
    expect(b).not.toHaveClass("top-menu__signin");
    expect(b.closest(".top-menu__signin-slot")).toBeNull();
    fireEvent.click(b);
    expect(onSignIn).toHaveBeenCalledTimes(1);
  });

  it("signed in: a menu with the subject and Sign out", () => {
    const onSignOut = vi.fn();
    render(<ShellBar {...full({ signedIn: { subject: "Ana Gomez", onSignOut } })} />);
    const who = screen.getByTestId("who");
    expect(who).toHaveAttribute("aria-haspopup", "menu");
    fireEvent.click(who);
    fireEvent.click(screen.getByTestId("sign-out"));
    expect(onSignOut).toHaveBeenCalled();
  });

  it("Demo | Story calls onChange and has a one-button form for narrow bars", () => {
    const onChange = vi.fn();
    render(<ShellBar {...full({ demoStory: { value: "demo", onChange } })} />);
    fireEvent.click(screen.getByTestId("story-toggle-story"));
    expect(onChange).toHaveBeenCalledWith("story");
    const one = screen.getByTestId("story-toggle-one");
    expect(one).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(one);
    expect(onChange).toHaveBeenLastCalledWith("story");
  });

  it("locked Real keeps its lock, tooltip and refuses the click", () => {
    const onChange = vi.fn();
    render(<ShellBar {...full({ mode: { value: "mock", onChange, realAvailable: false, realHint: "Not configured" } })} />);
    const real = screen.getByTestId("mode-real");
    expect(real).toHaveAttribute("aria-disabled", "true");
    expect(real).toHaveAttribute("title", "Not configured");
    fireEvent.click(real);
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("the View menu: the one theme control", () => {
  it("holds Theme, Text size (Small, Medium, Large; no stepper) and Business", () => {
    const p = full();
    render(<ShellBar {...p} />);
    fireEvent.click(screen.getByTestId("view-menu"));
    const pop = screen.getByTestId("view-pop");
    expect(within(pop).getByRole("group", { name: "Theme" })).toBeInTheDocument();
    expect(within(within(pop).getByRole("group", { name: "Text size" })).getAllByRole("button").map((b) => b.textContent)).toEqual(["Small", "Medium", "Large"]);
    expect(within(pop).queryByTestId("view-font-stepper")).toBeNull();
    const biz = within(pop).getByRole("group", { name: "Business" });
    expect(biz).toHaveAttribute("data-testid", "vertical-select");
    fireEvent.click(within(biz).getByRole("button", { name: "Bank" }));
    expect(p.vertical.onChange).toHaveBeenCalledWith("banking");
    fireEvent.click(within(pop).getByRole("button", { name: "Dark" }));
    expect(p.theme.onChange).toHaveBeenCalledWith("dark");
  });

  it("takes plain string options for Business too", () => {
    render(<ShellBar {...full({ vertical: { value: "a", onChange() {}, options: ["a", "b"] } })} />);
    fireEvent.click(screen.getByTestId("view-menu"));
    expect(within(screen.getByTestId("vertical-select")).getAllByRole("button").map((b) => b.textContent)).toEqual(["a", "b"]);
  });

  it("Escape closes it and returns focus to its button", () => {
    render(<ShellBar {...full()} />);
    fireEvent.click(screen.getByTestId("view-menu"));
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByTestId("view-pop")).toBeNull();
    expect(document.activeElement).toBe(screen.getByTestId("view-menu"));
  });
});

describe("the Help menu", () => {
  it("holds Help, What's new in the version and Postman, with arrow keys", () => {
    const onVersion = vi.fn();
    const p = full({ onVersion });
    render(<ShellBar {...p} />);
    fireEvent.click(screen.getByTestId("help-menu"));
    const menu = screen.getByRole("menu", { name: "Help" });
    const items = within(menu).getAllByRole("menuitem");
    expect(items.map((i) => i.dataset.testid)).toEqual(["help-link", "version", "postman-download"]);
    expect(items[1]).toHaveTextContent("What's new in v1.4.2");
    expect(document.activeElement).toBe(items[0]);
    fireEvent.keyDown(items[0], { key: "ArrowDown" });
    expect(document.activeElement).toBe(items[1]);
    fireEvent.keyDown(items[1], { key: "End" });
    expect(document.activeElement).toBe(items[2]);
    fireEvent.keyDown(items[2], { key: "Home" });
    expect(document.activeElement).toBe(items[0]);
    fireEvent.click(items[1]);
    expect(onVersion).toHaveBeenCalled();
    expect(screen.queryByRole("menu", { name: "Help" })).toBeNull();
  });

  it("Escape closes it and returns focus", () => {
    render(<ShellBar {...full()} />);
    fireEvent.click(screen.getByTestId("help-menu"));
    fireEvent.keyDown(screen.getAllByRole("menuitem")[0], { key: "Escape" });
    expect(screen.queryByRole("menu", { name: "Help" })).toBeNull();
    expect(document.activeElement).toBe(screen.getByTestId("help-menu"));
  });

  it("a help href opens in a new tab", () => {
    render(<ShellBar {...full({ help: { href: "https://docs.example/" } })} />);
    fireEvent.click(screen.getByTestId("help-menu"));
    const link = screen.getByTestId("help-link");
    expect(link.tagName).toBe("A");
    expect(link).toHaveAttribute("target", "_blank");
  });
});

describe("the phone sheet holds every tool the bar hides, in the bar's order", () => {
  it("lists nav, Mode, Demo/Story, tools, Help items, Sign in, Back to, Shelf and the View body with Business", () => {
    const p = full();
    render(<ShellBar {...p} />);
    fireEvent.click(screen.getByTestId("menu-button"));
    const sheet = screen.getByTestId("menu-sheet");
    const ids = [...sheet.querySelectorAll("[data-testid]")].map((e) => e.dataset.testid);
    const want = ["sheet-nav-run", "sheet-nav-gate", "sheet-mode-seg", "sheet-story-toggle", "sheet-present", "sheet-talk-track", "sheet-reset", "sheet-extra-workspace", "sheet-help-link", "sheet-version", "sheet-postman-download", "sheet-sign-in", "sheet-return-link", "sheet-shelf-link", "sheet-vertical-select"];
    for (const id of want) expect(ids, id).toContain(id);
    expect(want.map((id) => ids.indexOf(id))).toEqual([...want.map((id) => ids.indexOf(id))].sort((a, b) => a - b));
    expect(within(sheet).getByRole("link", { name: "Agent run" })).toHaveAttribute("aria-current", "page");
    fireEvent.click(screen.getByTestId("sheet-mode-mock"));
    expect(p.mode.onChange).toHaveBeenCalledWith("mock");
  });

  it("closes only for an explicitly opted-in destination control, not an arbitrary lab extra", () => {
    const destination = vi.fn();
    const labAction = vi.fn();
    const extra = { node: null, sheet: <><button data-testid="arbitrary-sheet-action" onClick={labAction}>Lab action</button><button data-top-menu-close data-testid="sheet-destination" onClick={destination}>Show details</button></> };
    render(<ShellBar {...full({ extra })} />);
    fireEvent.click(screen.getByTestId("menu-button"));
    fireEvent.click(screen.getByTestId("arbitrary-sheet-action"));
    expect(labAction).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("menu-sheet")).toBeInTheDocument();
    screen.getByTestId("sheet-destination").focus();
    fireEvent.click(screen.getByTestId("sheet-destination"));
    expect(destination).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId("menu-sheet")).toBeNull();
    expect(screen.getByTestId("menu-button")).toHaveFocus();
  });

  it("phone mode keeps locked Real and its setup tooltip", () => {
    const onChange = vi.fn();
    render(<ShellBar {...full({ mode: { value: "mock", onChange, realAvailable: false, realHint: "Not configured" } })} />);
    fireEvent.click(screen.getByTestId("menu-button"));
    const real = screen.getByTestId("sheet-mode-real");
    expect(real).toHaveAttribute("aria-disabled", "true");
    expect(real).toHaveAttribute("title", "Not configured");
    expect(real.querySelector("svg.ic")).toBeInTheDocument();
    fireEvent.click(real);
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("legacy TopMenu without ShellBar keeps working", () => {
  it("still draws children in the row when there is no nav prop", () => {
    render(<TopMenu help={{}}><nav aria-label="Lab sections"><a href="#a">A</a></nav></TopMenu>);
    expect(row().querySelector("nav")).not.toBeNull();
  });

  it("takes a bare node as extra", () => {
    render(<TopMenu extra={<span data-testid="x-extra">x</span>} />);
    expect(screen.getByTestId("x-extra")).toBeInTheDocument();
  });
});

describe("review fixes (PR #1043)", () => {
  it("marks a bar with nav, so the Menu button shows from 600 up only when there is a nav", () => {
    const { unmount } = render(<ShellBar {...full()} />);
    expect(screen.getByTestId("shell-bar")).toHaveClass("shell-bar--nav");
    unmount();
    render(<ShellBar {...full({ nav: undefined })} />);
    expect(screen.getByTestId("shell-bar")).not.toHaveClass("shell-bar--nav");
  });

  it("the phone sheet: aria-controls, Escape closes and returns focus, a click outside closes", () => {
    render(<ShellBar {...full()} />);
    const btn = screen.getByTestId("menu-button");
    fireEvent.click(btn);
    const sheet = screen.getByTestId("menu-sheet");
    expect(sheet.id).toBeTruthy();
    expect(btn).toHaveAttribute("aria-controls", sheet.id);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByTestId("menu-sheet")).toBeNull();
    expect(btn).toHaveFocus();
    fireEvent.click(btn);
    expect(screen.getByTestId("menu-sheet")).toBeInTheDocument();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByTestId("menu-sheet")).toBeNull();
    fireEvent.click(btn);
    fireEvent.pointerDown(screen.getByTestId("menu-sheet"));
    expect(screen.getByTestId("menu-sheet")).toBeInTheDocument();
  });

  it("picking a Help item returns focus to the Help button", () => {
    const onVersion = vi.fn();
    render(<ShellBar {...full({ onVersion })} />);
    fireEvent.click(screen.getByTestId("help-menu"));
    fireEvent.click(screen.getByTestId("version"));
    expect(onVersion).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("help-menu")).toHaveFocus();
  });

  it("the signed-in menu does not reopen by itself after the sign-in goes away", () => {
    const props = full({ signedIn: { subject: "Ana", onSignOut: vi.fn() } });
    const { rerender } = render(<ShellBar {...props} />);
    fireEvent.click(screen.getByTestId("who"));
    expect(screen.getByTestId("sign-out")).toBeInTheDocument();
    rerender(<ShellBar {...props} showSignIn={false} />);
    rerender(<ShellBar {...props} />);
    expect(screen.queryByTestId("sign-out")).toBeNull();
  });
});

describe("the overflow guard's measurement", () => {
  // jsdom has no layout: give the row a 1000px box with 16px end padding, and put the last tool's right edge past the
  // padded edge until the guard reaches step 2. scrollWidth alone would say it fits (the Shelf clip).
  it("steps up when the last tool passes the row's padded edge, even when scrollWidth fits", () => {
    const rect = (o) => ({ left: 0, top: 0, bottom: 56, height: 56, x: 0, y: 0, toJSON() {}, ...o });
    const spyR = vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function () {
      if (this.classList?.contains("shell-bar__in")) return rect({ right: 1000, width: 1000 });
      const bar = this.closest?.(".shell-bar--std");
      const f = Number(bar?.dataset.fit || 0);
      return rect({ right: f >= 2 ? 900 : 990, width: 40 });
    });
    const spyC = vi.spyOn(Element.prototype, "getClientRects").mockImplementation(() => [rect({})]);
    const spyS = vi.spyOn(window, "getComputedStyle");
    spyS.mockImplementation((el) => ({ paddingRight: el.classList?.contains("shell-bar__in") ? "16px" : "0px", getPropertyValue: () => "" }));
    try {
      render(<ShellBar {...full({ brand: { name: "" } })} />);
      expect(screen.getByTestId("shell-bar").dataset.fit).toBe("2");
    } finally { spyR.mockRestore(); spyC.mockRestore(); spyS.mockRestore(); }
  });
});

describe("the overflow guard", () => {
  it("applies steps until the row fits, and stops at the phone layout", () => {
    const steps = [];
    expect(chooseFit((f) => steps.push(f), () => steps.length >= 3)).toBe(2);
    expect(steps).toEqual([0, 1, 2]);
    const all = [];
    expect(chooseFit((f) => all.push(f), () => false)).toBe(5);
    expect(all).toEqual([0, 1, 2, 3, 4, 5]);
  });
});
