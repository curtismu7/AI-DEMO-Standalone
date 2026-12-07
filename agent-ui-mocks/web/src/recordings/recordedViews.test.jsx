// Criterion 30, owner decision 2026-12-07 (allowlist): a scrubbed recording of each first lab's Mock run (poppy-demo, hitl-mfa-lab,
// pingair-agent-governance; fixtures in shared/recordings/fixtures, made by the labs' own Mock code) still renders every evidence view:
// Sequence, Movie reel, Topology, Tokens, Flow, the Run record and the step detail, with no "undefined", no "NaN" and no crash.
// The fixtures store "eyJ" as "~JWT~" so secret scanners do not read the Mock tokens as leaks; it is put back here.
import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import EvidenceColumn from "../agent-run/EvidenceColumn";
import { scrubRun, allowlistRun } from "../../../../shared/recordings/scrub.mjs";

const DIR = path.resolve(__dirname, "../../../../shared/recordings/fixtures");
const LABS = ["poppy-demo", "hitl-mfa-lab", "pingair-agent-governance"];
// The fixtures' useCase is a description; a lab's capture sends its replay id, so the id is the lab name here.
const load = (lab) => ({ ...JSON.parse(fs.readFileSync(path.join(DIR, `d1-${lab}.json`), "utf8").replace(/~JWT~/g, "eyJ")), useCase: lab });
const START = Date.UTC(2026, 11, 7, 15);

beforeEach(() => { try { localStorage.clear(); } catch { /* none */ } window.history.replaceState({}, "", "/"); });
afterEach(cleanup);

describe("a scrubbed recording renders in every evidence view", () => {
  for (const lab of LABS) {
    it(`${lab}: Sequence, Movie reel, Topology, Tokens, Flow, Run record and the step detail`, () => {
      const raw = load(lab);
      expect(raw.hops.length).toBeGreaterThan(0);
      // No Mock run passed: every field the allowlist does not keep is a placeholder (the hardest case for the views).
      const rec = scrubRun({ ...raw, startedAt: START, labVersion: "1" }, { cast: [], realHosts: ["gw.internal-real.net"], now: () => new Date(START) });
      const hops = rec.hops.map((h) => ({ ...h, source: "recorded", recordedAt: rec.recordedAt }));
      const views = [];
      const { container } = render(<EvidenceColumn hops={hops} shown={hops} started selected={hops[0].n} onSelect={() => {}} working={false} />);
      for (const v of ["sequence", "reel", "topology", "tokens", "flow"]) {
        fireEvent.click(screen.getByTestId(`evtab-${v}`));
        expect(screen.getByTestId("evpanel")).toHaveAttribute("data-view", v);
        views.push([v, container.textContent]);
      }
      fireEvent.click(screen.getByTestId("evtab-sequence"));
      fireEvent.click(screen.getByTestId("toggle-run-record"));
      expect(screen.getByTestId("run-record")).toBeTruthy();
      views.push(["run record", container.textContent]);
      for (const [v, text] of views) {
        expect(text.length, `${lab} ${v} drew something`).toBeGreaterThan(20);
        // no word boundaries: Topology draws "1. undefined2. …" when a hop has no title, which \bundefined\b missed
        expect(text, `${lab} ${v}`).not.toMatch(/undefined|NaN|\[object Object\]/);
      }
    });
  }
});

// Round 6 (Peer 87): with the lab's Mock run as opts.mock, a Real run shaped like it keeps what the views show, and the views show it:
// a tool name, a verdict chip and a decoded token claim. The fixture is its own Mock run here, the case where Real matched Mock.
const SHOWS = {
  "poppy-demo": { tool: null, claim: true },
  "hitl-mfa-lab": { tool: "create_transfer", claim: false },
  "pingair-agent-governance": { tool: "book_airline_flight", claim: true },
};
describe("with the Mock run, the recording shows its content", () => {
  for (const lab of LABS) {
    it(`${lab}: tool name, verdict chip and decoded claim are on screen`, () => {
      const raw = load(lab);
      // allowlistRun, not scrubRun: with the fixture as its own Mock run, Mock ids (jti) survive and the second layer refuses them,
      // which a Real run never meets (its ids differ from the Mock's). This test is about what the views draw.
      const rec = allowlistRun({ ...raw, startedAt: START, labVersion: "1" }, { cast: [], realHosts: ["gw.internal-real.net"], now: () => new Date(START), mock: raw });
      const hops = rec.hops.map((h) => ({ ...h, source: "recorded", recordedAt: rec.recordedAt }));
      // select the hop that calls the tool, so its step detail is open
      const { tool } = SHOWS[lab];
      const pick = (tool && hops.find((h) => JSON.stringify(h.request || {}).includes(tool))) || hops[0];
      const { container } = render(<EvidenceColumn hops={hops} shown={hops} started selected={pick.n} onSelect={() => {}} working={false} />);
      const texts = [];
      fireEvent.click(screen.getByTestId("evtab-reel"));
      const chips = [...container.querySelectorAll(".rl2-verdict")].map((c) => c.textContent.trim());
      expect(chips.length, `${lab} verdict chips`).toBeGreaterThan(0);
      expect(chips.every((c) => c.length > 0 && c !== "[not kept]"), `${lab} verdict chip words: ${chips.join(",")}`).toBe(true);
      for (const v of ["sequence", "reel", "topology", "tokens", "flow"]) {
        fireEvent.click(screen.getByTestId(`evtab-${v}`));
        texts.push(container.textContent);
        if (v === "tokens" && SHOWS[lab].claim) {
          const claims = screen.getAllByTestId("tokens-detail").map((n) => n.textContent).join(" ");
          expect(claims, `${lab} decoded claims`).toMatch(/\b(?:scope|sub|aud|iss)\b/);
          expect(claims, `${lab} decoded claim values`).not.toMatch(/\[not kept\]/);
        }
      }
      if (tool) expect(texts.join(" "), `${lab} tool name`).toContain(tool);
      expect(texts.join(" "), `${lab} with the Mock run`).not.toMatch(/undefined|NaN|\[object Object\]/);
    });
  }
});
