// Criterion 21, owner 2026-12-08: every new agent vendor a shared kit with the dancing Ping waiting mark.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...parts) => fs.readFileSync(path.join(root, ...parts), "utf8");
const spinnerRequired = (source) => /import\s+PingSpinner\s+from\s+["']\.\/PingSpinner(?:\.jsx)?["']/.test(source) && /<PingSpinner\b/.test(source);
const danceRequired = (css) => /@keyframes\s+ping-identity-dance-inside/.test(css) && /animation:\s*ping-identity-dance-inside\s+[\d.]+s[^;]*infinite/.test(css);

for (const [kit, component, pending] of [
  ["agent-run", "AgentColumn", "thinking"],
  ["chat-agent", "ChatPanel", "busy"],
]) {
  test(`${kit}: the shared agent UI uses PingSpinner while the model/run is pending`, () => {
    const source = read("shared", kit, `${component}.jsx`);
    assert.ok(spinnerRequired(source), "PingSpinner import and render are required");
    assert.ok(source.includes(pending), `${component} must guard its waiting UI by the pending state`);
    assert.ok(fs.existsSync(path.join(root, "shared", kit, "branding", "ping-logo.png")), "vendor the official mark with the kit");
  });
}

test("both shared waiting components use the official mark and its accessible status", () => {
  for (const kit of ["agent-run", "chat-agent"]) {
    const source = read("shared", kit, "PingSpinner.jsx");
    assert.match(source, /branding\/ping-logo\.png/);
    assert.match(source, /role="status"/);
    assert.match(source, /aria-live="polite"/);
    assert.match(source, /data-testid="ping-spinner"/);
    assert.match(read("shared", kit, `${kit}.sha256`), /(?:^|\s)(?:\*)?PingSpinner\.jsx$/m);
    assert.match(read("shared", kit, `${kit}.sha256`), /branding\/ping-logo\.png$/m);
  }
});

test("removing the dancing Ping waiting contract is caught", () => {
  const original = { agent: read("shared", "agent-run", "AgentColumn.jsx"), css: read("shared", "agent-run", "ping-spinner.css") };
  for (const [kind, text] of [["component", original.agent], ["stylesheet", original.css]]) {
    const broken = kind === "component" ? text.replace(/<PingSpinner\b[^/]*\/>/, "<span>Thinking…</span>") : text.replace(/@keyframes\s+ping-identity-dance-inside/g, "@keyframes replaced");
    assert.notEqual(broken, text);
    assert.equal(kind === "component" ? spinnerRequired(broken) : danceRequired(broken), false);
  }
});

test("the mark dances while pending and remains visible but still under reduced motion", () => {
  for (const kit of ["agent-run", "chat-agent"]) {
    const css = read("shared", kit, "ping-spinner.css");
    assert.ok(danceRequired(css));
    assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[^}]*animation:\s*none/);
    assert.match(read("shared", kit, "PingSpinner.jsx"), /className="ping-spinner__mark"/);
  }
});
