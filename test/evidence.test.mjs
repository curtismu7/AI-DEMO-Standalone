// Pin and CSS contract for shared/evidence. Component behaviour runs in the mocks harness.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "shared", "evidence");
const read = (f) => fs.readFileSync(path.join(dir, f), "utf8");

test("evidence.sha256 pins every file a lab copies, including its tests and fixtures", () => {
  const lines = read("evidence.sha256").split("\n");
  assert.match(lines[0], /^# sha256.*Re-pin: shasum -a 256/);
  const pins = lines.filter((line) => line && !line.startsWith("#")).map((line) => line.trim().split(/\s+/));
  const expected = fs.readdirSync(dir).filter((f) => !["README.md", "evidence.sha256"].includes(f)).sort();
  assert.deepEqual(pins.map(([, file]) => file).sort(), expected);
  for (const [hash, file] of pins) assert.equal(createHash("sha256").update(read(file)).digest("hex"), hash, `${file}: regenerate evidence.sha256`);
});

test("compact recorded method/path wraps in its available rail rather than clipping", () => {
  const rule = read("evidence.css").match(/\.ev-call--compact \.ev-call__request\s*\{[^}]+\}/)?.[0] || "";
  assert.match(rule, /overflow-wrap:\s*anywhere/);
  assert.match(rule, /word-break:\s*break-word/);
  assert.match(rule, /white-space:\s*pre-wrap/);
  assert.doesNotMatch(rule, /text-overflow:\s*ellipsis|overflow:\s*hidden|white-space:\s*nowrap/);
});

test("evidence text meets the final UI scale and the sequence only scrolls horizontally", () => {
  const css = read("evidence.css").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.doesNotMatch(css, /font-size:\s*[^;]*(?:\d+px|[^;]*\bem\b)/);
  assert.doesNotMatch(css, /text-transform:\s*uppercase|letter-spacing:\s*0\./);
  assert.match(css, /\.sq-scroll\s*\{[^}]*max-height:\s*none/);
  assert.doesNotMatch(css, /\.sq-scroll\s*\{[^}]*overflow:\s*auto/);
  assert.match(css, /\.sdp__num\s*\{[^}]*background: var\(--surface-2\)/);
  assert.match(css, /\.sdp__num\s*\{[^}]*color: var\(--text\)/);
  assert.doesNotMatch(css, /\.rl-f\[aria-current="step"\]\s*\{[^}]*transform/);
});
