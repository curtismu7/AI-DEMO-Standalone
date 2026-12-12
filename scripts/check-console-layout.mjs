#!/usr/bin/env node
/*
 * Canonical Console first-screen / four-column browser regression.
 *   scripts/check-console-layout.mjs [--url http://host/#console] [--out "$TMPDIR/report"]
 * Without --url, builds agent-ui-mocks/web and serves its offline Mock on an
 * ephemeral loopback port. With --url, checks a separately started Mock.
 * Python Playwright 1.60.0+ and Chromium are required; a missing browser fails.
 */
import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const here = resolve(import.meta.dirname, "..");
const urlAt = process.argv.indexOf("--url");
const ownUrl = urlAt >= 0 ? process.argv[urlAt + 1] : "";
if (urlAt >= 0 && !ownUrl) {
  console.error("--url needs a value");
  process.exit(2);
}
const port = 5500 + process.pid % 400;
const url = ownUrl || `http://127.0.0.1:${port}/#console`;
let child;
const exit = (code) => { child?.kill("SIGTERM"); process.exitCode = code; };

if (!ownUrl) {
  console.log("Build the offline canonical Mock (#console).");
  const build = spawnSync("npm", ["run", "build"], { cwd: resolve(here, "agent-ui-mocks/web"), stdio: "inherit" });
  if (build.status !== 0) exit(build.status || 1);
}
if (!process.exitCode) {
  const version = spawnSync("python3", ["-c", 'import importlib.metadata; print(importlib.metadata.version("playwright"))'], { encoding: "utf8" });
  const [major, minor] = (version.stdout || "0.0").trim().split(".").map(Number);
  if (version.status !== 0 || major < 1 || major === 1 && minor < 60) {
    console.error("Python Playwright 1.60.0+ is required (python3 -m pip install playwright==1.60.0; python3 -m playwright install chromium).");
    exit(2);
  } else {
    if (!ownUrl) {
      // The report captures browser behavior; never interleave access-log noise with it.
      child = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1", "--directory", resolve(here, "agent-ui-mocks/web/dist")], { stdio: ["ignore", "ignore", "ignore"] });
      process.on("exit", () => child.kill("SIGTERM"));
      child.on("error", (error) => { console.error(`Preview server: ${error.message}`); exit(1); });
      const http = await import("node:http");
      for (let n = 0; n < 40; n += 1) {
        const ready = await new Promise((done) => {
          const req = http.get(`http://127.0.0.1:${port}/`, (res) => { res.resume(); done(res.statusCode === 200); });
          req.on("error", () => done(false)); req.setTimeout(500, () => { req.destroy(); done(false); });
        });
        if (ready) break;
        await new Promise((done) => setTimeout(done, 100));
        if (n === 39) exit(1);
      }
    }
    if (!process.exitCode) {
      const run = spawnSync("python3", [resolve(here, "scripts/console-layout.py"), "--url", url, ...process.argv.slice(2)], { stdio: "inherit" });
      exit(run.status ?? 1);
    }
  }
}
