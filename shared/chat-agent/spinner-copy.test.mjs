// The chat kit carries the dancing Ping mark as byte-equal copies of shared/agent-run's, so a lab that
// vendors only chat-agent gets the same component and motion. Re-copy from agent-run when it changes.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const COPIES = ["PingSpinner.jsx", "ping-spinner.css", "branding/ping-logo.png"];

test("PingSpinner, its css and the logo equal shared/agent-run's byte for byte", () => {
  for (const f of COPIES) {
    assert.ok(readFileSync(path.join(HERE, f)).equals(readFileSync(path.join(HERE, "..", "agent-run", f))), `${f} differs from shared/agent-run/${f}`);
  }
});

test("chat-agent.sha256 pins every copy", () => {
  const pinned = readFileSync(path.join(HERE, "chat-agent.sha256"), "utf8").split("\n").map(l => l.trim().split(/\s+/)[1]).filter(Boolean);
  for (const f of COPIES) assert.ok(pinned.includes(f), `${f} is not in chat-agent.sha256`);
});
