// Metadata guards for shared/agent-run. Behavioural tests run in agent-ui-mocks/web.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "shared", "agent-run");
const read = (f) => fs.readFileSync(path.join(dir, f), "utf8");

function pinnedFiles(pin) {
  return pin.split("\n").filter((line) => line && !line.startsWith("#")).map((line) => line.trim().split(/\s+/));
}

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

test("PingSpinner uses a relative default asset path under a lab prefix", () => {
  assert.match(read("PingSpinner.jsx"), /src = "branding\/ping-logo\.png"/);
  assert.doesNotMatch(read("PingSpinner.jsx"), /src = "\/branding\//);
});
