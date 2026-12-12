// Metadata guards for shared/agent-run. Behavioural tests run in agent-ui-mocks/web.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { checkPin } from "../shared/agent-run/checkPin.mjs";

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "shared", "agent-run");
const read = (f) => fs.readFileSync(path.join(dir, f), "utf8");

function pinnedFiles(pin) {
  return pin.split("\n").filter((line) => line && !line.startsWith("#")).map((line) => line.trim().split(/\s+/));
}

test("the agent-run package keeps exactly one manifest, under its vendored web tree", () => {
  const extra = path.join("agent-ui-mocks", "scripts", "agent-run.sha256");
  assert.equal(fs.existsSync(extra), false, `${extra}: an unused second manifest goes stale; keep only web/src/agent-run/agent-run.sha256`);
});

test("agent-run.sha256 pins every vendored file, including Flow and all behaviour tests", () => {
  const lines = read("agent-run.sha256").split("\n");
  assert.match(lines[0], /^# sha256 of the files apps copy unchanged/);
  const pins = pinnedFiles(read("agent-run.sha256"));
  assert.equal(new Set(pins.map(([, file]) => file)).size, pins.length, "each file must have exactly one manifest entry");
  const expected = fs.readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && !["README.md", "agent-run.sha256"].includes(entry.name))
    .map((entry) => entry.name).concat("branding/ping-logo.png").sort();
  assert.deepEqual(pins.map(([, file]) => file).sort(), expected);
  for (const [hash, file] of pins) {
    assert.equal(createHash("sha256").update(fs.readFileSync(path.join(dir, file))).digest("hex"), hash, `${file}: regenerate agent-run.sha256`);
  }
});

test("the lab integrity checker refuses an empty manifest and a missing package tree", () => {
  const lab = mkdtempSync(path.join(tmpdir(), "agent-run-pin-"));
  const problems = checkPin(lab);
  assert.ok(problems.length > 0, "a missing package is not a valid vendored kit");
  mkdirSync(path.join(lab, "web/src/agent-run"), { recursive: true });
  writeFileSync(path.join(lab, "web/src/agent-run/agent-run.sha256"), "# comment only\n");
  assert.ok(checkPin(lab).length > 0, "an empty manifest cannot approve an empty package");
});

test("agent-run CSS has readable type, neutral selected states and no secondary inner scrollers", () => {
  const css = read("agent-run.css").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.doesNotMatch(css, /font-size:\s*[^;]*(?:\d+px|[^;]*\bem\b)/);
  assert.doesNotMatch(css, /text-transform:\s*uppercase|letter-spacing:\s*0\./);
  for (const selector of [".wtt__groups", ".evcol .sdp", ".agentcol[data-talking] .agentcol__foot"]) {
    const rule = css.split("}").find((part) => part.split("{")[0].trim() === selector);
    if (rule) for (const match of rule.matchAll(/max-height:\s*([^;]+)/g)) assert.equal(match[1].trim(), "none");
  }
  assert.doesNotMatch(css, /\.approval\s*\{[^}]*border-left:\s*[2-9]/);
  assert.match(css, /\.evcol button\[aria-pressed="true"\][^{]*\{[^}]*background: var\(--surface-2\)/);
  assert.match(css, /\.evcol button\[aria-pressed="true"\][^{]*\{[^}]*box-shadow: inset 0 -3px 0 var\(--accent-line\)/);
  assert.doesNotMatch(css, /\.flow \.dk-label--dim\s*\{[^}]*opacity|\.flow \.fnode\[data-state="idle"\]\s*\{[^}]*opacity/);
  assert.match(read("../../shared/standalone-ui.css"), /\.step-num\s*\{[^}]*color: var\(--on-box\)/);
});

test("desktop Agent : Evidence defaults to 1:2 with a bounded Agent height; phone and floating rules stay intact", () => {
  const css = read("agent-run.css");
  assert.match(css, /\.work\s*\{[^}]*--agent-gap:\s*var\(--s-3\)/);
  assert.match(css, /\.agentcol\s*\{[^}]*flex:\s*1\s+1\s+clamp\(380px,\s*30vw,\s*470px\)/, "agent-only keeps its natural growth");
  assert.match(css, /\.agent-run--two-column\s+\.agentcol:not\(\.agentcol--floating\):not\(\.agentcol--window\)\s*\{[^}]*flex:\s*0\s+1\s+var\(--agent-w,\s*clamp\(320px,\s*calc\(\(100% - var\(--agent-gap, var\(--s-3\)\)\) \/ 3\),\s*760px\)\)/);
  assert.match(css, /\.agent-run--two-column:has\(> \.agentcol-note\)\s*\{\s*flex-wrap:\s*wrap;/);
  const height = css.match(/@media \(min-width: 900px\)[\s\S]*?(\.work[^\{]+)\s*\{[^}]*height:\s*min\(760px,\s*calc\(100dvh - 2 \* var\(--s-4\)\)\)/);
  assert.ok(height, "two-column details keeps its bounded Agent height");
  assert.match(height[1], /\.agent-run--two-column/, "a generic agent-only page keeps its intrinsic height");
  assert.match(height[1], /\)\s+\.agentcol/, "the bounded height reaches the Agent through its placement hosts");
  assert.match(css, /@media \(max-width: 899px\) \{ \.agentcol \{ height: auto; max-height: none; \} \}/);
  assert.doesNotMatch(css, /@media \(max-width: 899px\)[^]*\.evcol\s*\{\s*order:\s*-1/, "current main keeps Agent before Evidence on a phone");
  assert.doesNotMatch(css, /clamp\(340px, 30vw, 460px\)/);
});

test("PingSpinner uses a relative default asset path under a lab prefix", () => {
  assert.match(read("PingSpinner.jsx"), /src = "branding\/ping-logo\.png"/);
  assert.doesNotMatch(read("PingSpinner.jsx"), /src = "\/branding\//);
});
