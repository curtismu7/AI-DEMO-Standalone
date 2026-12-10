// The mocks harness is a byte-for-byte copy of its shared packages, never a second implementation.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkLab } from "../scripts/check-agent-standard.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const shared = path.join(root, "shared");
const src = path.join(root, "agent-ui-mocks", "web", "src");
const packages = [["agent-run", "agent-run"], ["diagram-kit", "diagram-kit"], ["evidence", "evidence"], ["floating-dialog", "floating-dialog"], ["json", "components"], ["error-boundary", "error-boundary"], ["story", "story"], ["mode-modal", "mode-modal"]];
// Harness integration only: it composes the vendored Console, ShellBar and Story, so it cannot belong to any one pinned package.
const integrationOnly = new Set(["components/consoleStory.test.jsx"]);
const files = (dir, prefix = "") => fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const name = prefix ? `${prefix}/${entry.name}` : entry.name;
  return entry.isDirectory() ? files(path.join(dir, entry.name), name) : [name];
});

test("each shared component used by the mocks is synchronized byte for byte", () => {
  for (const [pkg, dest] of packages) {
    const names = files(path.join(shared, pkg));
    for (const name of names) assert.ok(fs.existsSync(path.join(src, dest, name)), `missing ${dest}/${name}`);
    assert.deepEqual(files(path.join(src, dest)).filter((name) => !integrationOnly.has(`${dest}/${name}`)).sort(), names.sort(), `${dest}: stray or missing vendored files`);
    for (const name of names) assert.deepEqual(fs.readFileSync(path.join(src, dest, name)), fs.readFileSync(path.join(shared, pkg, name)), `${dest}/${name}: copy from shared/, never edit the mock copy`);
  }
  assert.deepEqual(fs.readFileSync(path.join(src, "standalone-ui.css")), fs.readFileSync(path.join(shared, "standalone-ui.css")), "standalone-ui.css: synchronize the mock");
  // The preview's pre-existing TopMenu is intentionally not part of A1-A6; keep checking only the new work in this branch.
  // Check the packages introduced by this branch only when the preview also contains them (its older ModeModal remains untouched).
  if (fs.existsSync(path.join(src, "mode-modal/mode-modal.css"))) {
    assert.deepEqual(fs.readFileSync(path.join(src, "mode-modal/mode-modal.css")), fs.readFileSync(path.join(shared, "mode-modal/mode-modal.css")), "mode-modal.css: synchronize the mock");
  }
});

test("the real mock preserves its direct layout row ahead of ConsoleViews and later direct tags", () => {
  const result = checkLab(path.join(root, "agent-ui-mocks"));
  assert.deepEqual(result.criteria["24"].rows.filter((row) => row.check === "24.layout"), [{
    status: "PASS", check: "24.layout", msg: "renders the kit AgentRunLayout", where: "web/src/mocks/ChatMock.jsx:62",
  }]);
});

test("the mock harness runs every included component suite and supplies browser API stubs", () => {
  const vite = fs.readFileSync(path.join(src, "..", "vite.config.js"), "utf8");
  for (const glob of ["src/agent-run/*.test.jsx", "src/evidence/*.test.jsx", "src/diagram-kit/**/*.test.js*", "src/floating-dialog/*.test.jsx", "src/components/*.test.jsx", "src/story/*.test.jsx", "src/mocks/*.test.jsx", "src/mode-modal/*.test.jsx"]) assert.ok(vite.includes(`"${glob}"`), glob);
  const setup = fs.readFileSync(path.join(src, "testSetup.js"), "utf8");
  assert.match(setup, /matchMedia/);
  assert.match(setup, /Element\.prototype\.animate/);
  assert.match(fs.readFileSync(path.join(src, "App.jsx"), "utf8"), /from "\.\/agent-run\/PingSpinner"/);
});
