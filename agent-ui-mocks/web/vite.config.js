import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
// The component tests of the vendored shared folders (agent-run, evidence) run here, where every sibling they import is vendored.
export default defineConfig({
  plugins: [react(), { name: "mock-info", configureServer(server) {
    server.middlewares.use("/api/info", (_req, res) => { res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify({ source: "mock" })); });
  } }],
  test: { environment: "jsdom", include: ["src/agent-run/*.test.jsx", "src/evidence/*.test.jsx", "src/diagram-kit/**/*.test.js*", "src/floating-dialog/*.test.jsx", "src/components/*.test.jsx", "src/story/*.test.jsx", "src/mocks/*.test.jsx", "src/run-observability/*.test.jsx", "src/top-menu/*.test.jsx", "src/mode-modal/*.test.jsx", "src/recordings/*.test.jsx"], css: false, setupFiles: ["src/testSetup.js"], testTimeout: 30000, pool: "forks", poolOptions: { forks: { maxForks: 1 } } },
});
