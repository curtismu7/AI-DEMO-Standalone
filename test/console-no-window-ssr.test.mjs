// An actual Node renderer, not a DOM test with globals removed afterward.
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "../agent-ui-mocks/web");

test("Console renders a selected controlled Prompt without a browser global", async (t) => {
  assert.equal(typeof globalThis.window, "undefined");
  assert.equal(typeof globalThis.document, "undefined");
  const { createServer } = await import(path.join(root, "node_modules/vite/dist/node/index.js"));
  const { default: React } = await import(path.join(root, "node_modules/react/index.js"));
  const { renderToString } = await import(path.join(root, "node_modules/react-dom/server.js"));
  const server = await createServer({ root, configFile: path.join(root, "vite.config.js"), server: { middlewareMode: true, hmr: false, watch: null }, appType: "custom", logLevel: "error" });
  t.after(() => server.close());
  const { default: ConsoleViews } = await server.ssrLoadModule("/src/agent-run/ConsoleViews.jsx");
  const markup = renderToString(React.createElement(ConsoleViews, {
    labId: "node-ssr",
    prompts: [{ id: "selected", text: "A selected prompt" }],
    agentProps: { composer: { value: "A selected prompt" } },
    agent: React.createElement("div", null, "agent"),
    run: { hops: [] },
  }));
  assert.match(markup, /aria-pressed="true"/);
  assert.equal(typeof globalThis.window, "undefined");
  assert.equal(typeof globalThis.document, "undefined");
});
