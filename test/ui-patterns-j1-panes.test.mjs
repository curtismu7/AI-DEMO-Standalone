// J1's full-view contract covers the named evidence, tool, passport and JSON surfaces.
// It remains deliberately scoped: an unrelated scrollable log is not automatically a JSON pane.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runCheck } from "../scripts/check-ui-patterns.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const fixture = path.join(here, "fixtures", "ui-patterns", "clean-react");
const canonical = path.join(here, "..", "shared", "standalone-ui.css");

function check(css) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ui-j1-panes-"));
  const app = path.join(root, "clean-react");
  try {
    fs.cpSync(fixture, app, { recursive: true });
    fs.copyFileSync(canonical, path.join(app, "web", "src", "standalone-ui.css"));
    fs.appendFileSync(path.join(app, "web", "src", "app.css"), `\n${css}\n`);
    const result = runCheck({ appDirs: [app], allowlist: [], canonicalCss: canonical });
    return result.pages.flatMap((page) => page.results.filter((rule) => rule.rule === "J1" && rule.status === "DRIFT").flatMap((rule) => rule.locs));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

for (const selector of [".sdp", ".step-detail", ".wtt__groups", ".tool-list", ".dk-passport", ".dk-call-detail", ".sdk-call-args", ".json-out"]) {
  test(`J1 rejects a capped ${selector}`, () => {
    const hits = check(`${selector} { max-height: 20rem; overflow-y: auto; }`);
    assert.ok(hits.some((hit) => hit.msg.includes("caps a")), `${selector} should be J1 DRIFT`);
  });
}

test("J1 accepts full-height detail and JSON panes, and an unrelated log scroller", () => {
  const hits = check(".sdp { max-height: none; overflow: visible; } .json-out { height: auto; } .request-log { max-height: 20rem; overflow-y: auto; }");
  assert.deepEqual(hits, []);
});
