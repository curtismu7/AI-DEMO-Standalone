// Criterion 30, owner decision 2026-12-07 (allowlist): a scrubbed recording of each first lab's Mock run (poppy-demo, hitl-mfa-lab,
// pingair-agent-governance; fixtures in shared/recordings/fixtures, made by the labs' own Mock code) still renders every evidence view:
// Sequence, Movie reel, Topology, Tokens, Flow, the Run record and the step detail, with no "undefined", no "NaN" and no crash.
// The fixtures store "eyJ" as "~JWT~" so secret scanners do not read the Mock tokens as leaks; it is put back here.
import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import EvidenceColumn from "../agent-run/EvidenceColumn";
import { scrubRun } from "../../../../shared/recordings/scrub.mjs";

const DIR = path.resolve(__dirname, "../../../../shared/recordings/fixtures");
const LABS = ["poppy-demo", "hitl-mfa-lab", "pingair-agent-governance"];
const load = (lab) => JSON.parse(fs.readFileSync(path.join(DIR, `d1-${lab}.json`), "utf8").replace(/~JWT~/g, "eyJ"));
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
        expect(text, `${lab} ${v}`).not.toMatch(/\bundefined\b|\bNaN\b|\[object Object\]/);
      }
    });
  }
});
