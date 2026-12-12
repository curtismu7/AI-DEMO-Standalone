import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

const composer = readFileSync(new URL("../shared/agent-run/AgentColumn.jsx", import.meta.url), "utf8");
const consoleViews = readFileSync(new URL("../shared/agent-run/ConsoleViews.jsx", import.meta.url), "utf8");

test("a picked prompt waits for its exact visible fill and cannot requestSubmit while busy", () => {
  assert.match(composer, /const PICK_SEND_MS = 600;/);
  assert.match(composer, /const timer = setTimeout\(\(\) => \{[\s\S]*?if \(!fillOnly\.current && !composer\.preset\?\.fillOnly && !busy && !resetPendingRef\.current && !retainedSendCancelled\.current && !preset\?\.cancelled\) form\.current\?\.requestSubmit\(\);[\s\S]*?\}, PICK_SEND_MS\);/);
  assert.match(composer, /if \(shown !== picked\.text\) \{ pickActive\.current = false; pickerCancel\.current\?\.\(\); setPicked\(null\);/);
  assert.match(composer, /\}, \[picked, shown, busy\]\);/);
});

test("a Console preset marks the real composer, never a direct onFill/onAsk dispatch", () => {
  assert.match(composer, /data-preset-pending=\{preset \? "" : undefined\}/);
  assert.match(composer, /if \(previousPreset\.current && !preset\) \{/);
  assert.doesNotMatch(consoleViews, /\bonFill\b|\bonAsk\b|flushSync/);
});
