// scripts/check-shelf-link.mjs: every TopMenu lab shows the Shelf link (owner, 2026-12-03).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { checkLab, attrNames, topMenuTags } from "./check-shelf-link.mjs";

const script = path.join(path.dirname(fileURLToPath(import.meta.url)), "check-shelf-link.mjs");
const ROUTE = "import { mountShelfRoute } from './shelfLink.js';\nmountShelfRoute(router);\n";
const COMPOSE = "services:\n  lab:\n    environment:\n      SHELF_URL: ${SHELF_URL:-}\n";

function lab(root, name, { app, server = ROUTE, compose = COMPOSE, extra = {} }) {
  const dir = path.join(root, name);
  const files = { "web/src/App.jsx": app, "server/src/app.js": server, "docker-compose.yml": compose, ...extra };
  for (const [rel, body] of Object.entries(files)) {
    if (body == null) continue;
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), body);
  }
  return dir;
}
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "shelf-check-"));

test("a TopMenu with the shelf prop, the route and SHELF_URL passes", () => {
  const root = tmp();
  assert.deepEqual(checkLab(lab(root, "a", { app: "<TopMenu\n  mode={{ value: m }}\n  shelf\n  onReset={reset}\n/>" })), { link: true, route: true, compose: true, ok: true });
});

test("shelfUrl, shelf={{ headers }} and a lab's own <ShelfLink/> child each count as the link", () => {
  const root = tmp();
  assert.equal(checkLab(lab(root, "u", { app: "<TopMenu shelfUrl={info?.shelfUrl} />" })).link, true);
  assert.equal(checkLab(lab(root, "h", { app: "<TopMenu shelf={{ headers: () => ({ a: '>' }) }} help={{}} />" })).link, true);
  assert.equal(checkLab(lab(root, "c", { app: "<TopMenu help={{}}>\n  <ShelfLink />\n</TopMenu>" })).link, true);
});

test("a TopMenu with none of them misses link, route and compose (the semantic-cache case)", () => {
  const root = tmp();
  const r = checkLab(lab(root, "psc", { app: "<TopMenu mode={{ value: 'mock' }} help={{ href: 'https://x.example/#readme' }} />", server: "router.get('/health', h);\n", compose: "services:\n  lab:\n    image: x\n" }));
  assert.deepEqual(r, { link: false, route: false, compose: false, ok: false });
});

test("comments, words in text, nested object keys and the vendored top-menu copy do not count", () => {
  const root = tmp();
  const app = [
    "// pass your own <ShelfLink/> via children",
    "/* shelfUrl={x} */",
    "<TopMenu mode={{ shelf: true, shelfUrl: 'x' }} help={{ title: 'shelf entry' }} />",
    "<p>The shelf entry says <b>shelf</b>.</p>",
  ].join("\n");
  const r = checkLab(lab(root, "n", { app, extra: { "web/src/top-menu/TopMenu.jsx": "export default () => <ShelfLink />;" } }));
  assert.equal(r.link, false);
});

test("tests do not count for the link or the route", () => {
  const root = tmp();
  const r = checkLab(lab(root, "t", { app: "<TopMenu />", server: "x\n", extra: { "web/src/App.test.jsx": "<TopMenu shelf />", "server/src/shelf.test.js": "get('/api/shelf')" } }));
  assert.equal(r.link, false);
  assert.equal(r.route, false);
});

test("a lab without TopMenu or ShellBar is skipped", () => {
  const root = tmp();
  assert.equal(checkLab(lab(root, "s", { app: "<header><ShelfLink /></header>" })), null);
});

test("ShellBar owns the shared header too: shelfUrl is checked, not skipped", () => {
  const root = tmp();
  assert.deepEqual(checkLab(lab(root, "a", { app: "<ShellBar shelfUrl={shelf?.url} />" })), { link: true, route: true, compose: true, ok: true });
  assert.deepEqual(checkLab(lab(root, "b", { app: "<ShellBar help={{ onClick: help }} />", server: "x\n", compose: "services: {}\n" })), { link: false, route: false, compose: false, ok: false });
});

test("nested ShellBar object keys and vendored ShellBar source still do not count", () => {
  const root = tmp();
  const r = checkLab(lab(root, "n", { app: "<ShellBar mode={{ shelfUrl: 'nested' }} />", extra: { "web/src/top-menu/ShellBar.jsx": "<TopMenu shelfUrl={shelfUrl} />" } }));
  assert.equal(r.link, false);
});

test("attribute parsing keeps to depth 0 and strings", () => {
  const [tag] = topMenuTags('<TopMenu a="x > y" b={{ c: { shelf: 1 } }} shelf>');
  assert.deepEqual(attrNames(tag), ["a", "b", "shelf"]);
});

test("the CLI exits 1 when a lab misses something, 0 when all pass, and names what is missing", () => {
  const root = tmp();
  lab(root, "good", { app: "<TopMenu shelf />" });
  lab(root, "bad", { app: "<TopMenu />", compose: "services: {}\n" });
  let out = "", code = 0;
  try { out = execFileSync(process.execPath, [script, "--root", root], { encoding: "utf8" }); } catch (e) { out = e.stdout; code = e.status; }
  assert.equal(code, 1);
  assert.match(out, /^MISSING  bad: link, compose$/m);
  assert.match(out, /^OK       good$/m);
  assert.equal(execFileSync(process.execPath, [script, "--root", root, "--app", "good"], { encoding: "utf8" }).trim(), "OK       good");
});

test("the route may live outside server/ and the compose file in deploy/", () => {
  const root = tmp();
  const r = checkLab(lab(root, "d", { app: "<TopMenu shelf />", server: null, compose: null, extra: { "src/shelfLink.js": "router.get('/api/shelf', h);\n", "deploy/docker-compose.yml": COMPOSE } }));
  assert.deepEqual(r, { link: true, route: true, compose: true, ok: true });
});

test("SHELF_LINK_URL in compose also counts (demo-map-LAB keeps SHELF_URL for its Real shelf)", () => {
  const root = tmp();
  const r = checkLab(lab(root, "m", { app: "<TopMenu shelf />", compose: "services:\n  lab:\n    environment:\n      SHELF_LINK_URL: ${SHELF_LINK_URL:-}\n" }));
  assert.equal(r.compose, true);
});
