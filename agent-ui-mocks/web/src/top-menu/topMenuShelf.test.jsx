// shared/top-menu Shelf link (owner, 2026-12-03): labs that passed neither shelfUrl nor a <ShelfLink/> child showed no
// Shelf link (privilege-semantic-cache-LAB after its final-UI conversion). The shelf prop lets TopMenu ask /api/shelf itself.
import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import TopMenu from "./TopMenu.jsx";

const answer = (body, ok = true) => vi.fn(() => Promise.resolve({ ok, json: () => Promise.resolve(body) }));
// Let the fetch -> json -> setState chain finish before asserting that nothing rendered.
const settle = () => new Promise((r) => setTimeout(r, 20));
afterEach(() => { vi.unstubAllGlobals(); });

describe("TopMenu Shelf link", () => {
  it("with shelf, asks /api/shelf once and shows the link it returns", async () => {
    const fetch = answer({ shelfUrl: "https://shelf.example/demo-shelf" });
    vi.stubGlobal("fetch", fetch);
    render(<TopMenu shelf />);
    expect(await screen.findByTestId("shelf-link")).toHaveAttribute("href", "https://shelf.example/demo-shelf");
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch.mock.calls[0][0]).toBe("/api/shelf");
    expect(fetch.mock.calls[0][1].credentials).toBe("omit");
  });

  it("sends the lab's headers and credentials mode", async () => {
    const fetch = answer({ shelfUrl: "https://shelf.example/demo-shelf" });
    vi.stubGlobal("fetch", fetch);
    render(<TopMenu shelf={{ headers: () => ({ "X-Workspace-Id": "ws-1" }), credentials: "same-origin" }} />);
    await screen.findByTestId("shelf-link");
    expect(fetch.mock.calls[0][1].headers["X-Workspace-Id"]).toBe("ws-1");
    expect(fetch.mock.calls[0][1].credentials).toBe("same-origin");
  });

  it("shows no link when /api/shelf has no URL or fails", async () => {
    for (const fetch of [answer({ shelfUrl: null }), answer({}, false), vi.fn(() => Promise.reject(new Error("down")))]) {
      vi.stubGlobal("fetch", fetch);
      const { unmount } = render(<TopMenu shelf />);
      await waitFor(() => expect(fetch).toHaveBeenCalled());
      await settle();
      expect(screen.queryByTestId("shelf-link")).toBeNull();
      unmount();
    }
  });

  it("without shelf, makes no request and adds no link (existing labs keep their own ShelfLink)", async () => {
    const fetch = answer({ shelfUrl: "https://shelf.example/demo-shelf" });
    vi.stubGlobal("fetch", fetch);
    render(<TopMenu />);
    await settle();
    expect(fetch).not.toHaveBeenCalled();
    expect(screen.queryByTestId("shelf-link")).toBeNull();
  });

  it("a given shelfUrl wins without a request", async () => {
    const fetch = answer({ shelfUrl: "https://other.example" });
    vi.stubGlobal("fetch", fetch);
    render(<TopMenu shelf shelfUrl="https://shelf.example/demo-shelf" />);
    expect(screen.getByTestId("shelf-link")).toHaveAttribute("href", "https://shelf.example/demo-shelf");
    await settle();
    expect(fetch).not.toHaveBeenCalled();
  });
});
