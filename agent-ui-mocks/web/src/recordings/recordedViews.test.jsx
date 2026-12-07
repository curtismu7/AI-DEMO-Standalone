// Criterion 30, owner decision 2026-12-07 (allowlist): a scrubbed recording of each first lab's Mock run (poppy-demo, hitl-mfa-lab,
// pingair-agent-governance; fixtures in shared/recordings/fixtures, made by the labs' own Mock code) still renders every evidence view:
// Sequence, Movie reel, Topology, Tokens, Flow, the Run record and the step detail, with no "undefined", no "NaN" and no crash.
// The fixtures store "eyJ" as "~JWT~" so secret scanners do not read the Mock tokens as leaks; it is put back here.
import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import EvidenceColumn from "../agent-run/EvidenceColumn";
import { verdictWord } from "../evidence/lanes";
import { scrubRun } from "../../../../shared/recordings/scrub.mjs";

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
  "poppy-demo": { tool: null, scope: "bookings:read" },
  // hitl names its tool only inside a request text longer than 256 characters: kept only when borrowed from the Mock hop at the
  // same place (the test below), never by vouching (the length cap comes first).
  "hitl-mfa-lab": { tool: null, scope: null },
  "pingair-agent-governance": { tool: "book_airline_flight", scope: "flights:book" },
};
describe("with the Mock run, the recording shows its content", () => {
  for (const lab of LABS) {
    it(`${lab}: the hops' own verdict words, the tool name and decoded claims are on screen`, () => {
      const raw = load(lab);
      // The Mock run carries the same values, but not at the same place (request and response one level down): nothing is
      // borrowed as the fallback. The tool name and the scope are left out of it as values (tokens too, they carry the scope),
      // so mockHas cannot vouch for them: only the tool rule (the Mock hop's own tool field) and scope vouching (the Mock's
      // scope words, in another order) keep them. Dropping either rule, or mockHas, turns this test red.
      const { tool, scope } = SHOWS[lab];
      const scrubbed = (v) => typeof v === "string" ? (/eyJ/.test(v) ? "[token]" : v === tool ? "other_tool" : scope && v.includes(scope) ? "other words" : v) : Array.isArray(v) ? v.map(scrubbed) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, scrubbed(x)])) : v;
      const mock = { ...raw, params: { ...raw.params, scope: scope ? `${scope} openid` : undefined },
        hops: raw.hops.map((h) => ({ ...scrubbed(h), tool: tool && JSON.stringify(h.request || {}).includes(tool) ? tool : undefined, request: { moved: scrubbed(h.request) }, response: { moved: scrubbed(h.response) } })) };
      // The whole pipeline, findLeaks included: the fixtures carry the reworded Mock labels (check-mock-text passes on them).
      const rec = scrubRun({ ...raw, startedAt: START, labVersion: "1" }, { cast: [], realHosts: ["gw.internal-real.net"], now: () => new Date(START), mock });
      expect(rec.hops.map((h) => h.verdict), `${lab} verdicts`).toEqual(raw.hops.map((h) => h.verdict));
      const hops = rec.hops.map((h) => ({ ...h, source: "recorded", recordedAt: rec.recordedAt }));
      // open the step that calls the tool (JSON-RPC tools/call: params.name), the field the tool rule keeps
      const calls = (h) => /tools\/call/.test(JSON.stringify(h.request || {}));
      const pick = tool ? hops.find((h) => calls(h) && new RegExp(`name\\W+${tool}`).test(JSON.stringify(h.request))) : hops[0];
      expect(pick, `${lab}: the recorded request still names ${tool}`).toBeTruthy();
      const { container } = render(<EvidenceColumn hops={hops} shown={hops} started selected={pick.n} onSelect={() => {}} working={false} />);
      const texts = [];
      fireEvent.click(screen.getByTestId("evtab-reel"));
      const chips = [...container.querySelectorAll(".rl2-thumb")].map((t) => [Number(t.querySelector(".rl2-n")?.textContent), t.querySelector(".rl2-verdict")?.textContent.trim()]);
      expect(chips.length, `${lab} verdict chips`).toBeGreaterThan(0);
      for (const [n, word] of chips) expect(word, `${lab} step ${n} chip`).toBe(verdictWord(raw.hops.find((h) => h.n === n).verdict));
      if (tool) expect(screen.getAllByTestId("step-detail").map((d) => d.textContent).join(" "), `${lab} tool name in the step detail`).toContain(tool);
      for (const v of ["sequence", "reel", "topology", "tokens", "flow"]) {
        fireEvent.click(screen.getByTestId(`evtab-${v}`));
        texts.push(container.textContent);
        if (v === "tokens" && SHOWS[lab].scope) {
          // every token card in turn: the scope may sit on any of them
          const claims = [...container.querySelectorAll('[data-testid^="token-card-"]')].map((card) => { fireEvent.click(card); return screen.getAllByTestId("tokens-detail").map((n) => n.textContent).join(" "); }).join(" ");
          // the scope claim's own row in the decoded table: "scope claims<value>Scope: what the holder may do."
          const rows = [...claims.matchAll(/scope claims(.*?)Scope: what/g)].map((m) => m[1]);
          expect(rows.some((r) => r.split(" ").includes(SHOWS[lab].scope)), `${lab} decoded scope rows: ${rows.join(" | ")}`).toBe(true);
          expect(claims, `${lab} decoded claim values`).not.toMatch(/\[not kept\]/);
        }
      }
      expect(texts.join(" "), `${lab} with the Mock run`).not.toMatch(/undefined|NaN|\[object Object\]/);
    });
  }
});
it("hitl-mfa-lab: with the Mock hop at the same place, the recorded request text names its tool in the step detail", () => {
  const raw = load("hitl-mfa-lab");
  const rec = scrubRun({ ...raw, startedAt: START, labVersion: "1" }, { cast: [], realHosts: ["gw.internal-real.net"], now: () => new Date(START), mock: raw });
  const hops = rec.hops.map((h) => ({ ...h, source: "recorded", recordedAt: rec.recordedAt }));
  render(<EvidenceColumn hops={hops} shown={hops} started selected={1} onSelect={() => {}} working={false} />);
  expect(screen.getAllByTestId("step-detail").map((d) => d.textContent).join(" ")).toContain("create_transfer");
});
