import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("the reference mock demonstrates canonical selection, compact stacking and splitter direction", () => {
  const mock = readFileSync(new URL("../docs/console-view-mock/index.html", import.meta.url), "utf8");
  assert.ok(mock.includes('.prompt.used{background:var(--head);color:var(--ink);font-weight:700;box-shadow:inset 0 -3px 0 var(--accent-line);border-color:var(--ink)}'));
  assert.ok(mock.includes(':root{--accent-line:var(--red)}'));
  assert.ok(mock.includes(':root[data-theme=dark]{--accent-line:#fca5a5}'));
  assert.ok(!mock.includes('@media(max-width:1100px)'));
  assert.equal(mock.match(/@media\(max-width:900px\)/g)?.length, 2);
  assert.ok(mock.includes("g.style.setProperty('--chat',Math.max(240,a+d)+'px')"));
});
