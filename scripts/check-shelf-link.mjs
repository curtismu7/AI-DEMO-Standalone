#!/usr/bin/env node
/**
 * Shelf link check (owner, 2026-12-03): every lab whose header is the shared TopMenu or ShellBar shows the Shelf link.
 * Labs converted to the final UI dropped it without any check noticing (privilege-semantic-cache-LAB #13).
 *
 *   node scripts/check-shelf-link.mjs [--root <labs dir>] [--app <lab>]... [--json]
 *
 * Reads files only (no git, no network). For each lab under --root (default standalone/ of this repo) whose own
 * web/src code renders <TopMenu>, three things must hold:
 *   link     a <TopMenu> or <ShellBar> opening tag passes shelf or shelfUrl, or the lab renders its own <ShelfLink>
 *            (comments, tests and the vendored top-menu/ and shelf-link copies do not count)
 *   route    the server answers GET /api/shelf (mountShelfRoute from shared/shelf-link-server, or its own route), found in
 *            the lab's non-web code (server/, src/, ...; not web/, scripts/, video/, docs/ or tests)
 *   compose  a compose file (lab root or deploy/) sets SHELF_URL (or SHELF_LINK_URL, where SHELF_URL means something else,
 *            as in demo-map-LAB), because a container cannot read ~/Development/.env
 * Labs without either shared component are skipped. Exit 1 when a checked lab misses any of the three.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SKIP_DIRS = new Set(["node_modules", "dist", "build", ".git", "coverage", "top-menu", "shelf-link"]);
const CODE = /\.(jsx?|mjs|cjs|tsx?)$/;
const isTest = (f) => /\.(test|spec)\.[a-z]+$/.test(f) || f.split(path.sep).some((p) => p === "__tests__" || p === "test" || p === "tests" || p === "e2e");

function walk(dir, out = []) {
  let entries;
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of entries) {
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) walk(path.join(dir, e.name), out); }
    else if (CODE.test(e.name)) out.push(path.join(dir, e.name));
  }
  return out;
}

// Blank out comments, keeping strings (a URL's "//" stays) and line structure.
export function stripComments(src) {
  let out = "";
  for (let i = 0; i < src.length; i++) {
    const c = src[i], n = src[i + 1];
    if (c === "/" && n === "/") { while (i < src.length && src[i] !== "\n") i++; out += "\n"; continue; }
    if (c === "/" && n === "*") { i += 2; while (i < src.length && !(src[i] === "*" && src[i + 1] === "/")) { if (src[i] === "\n") out += "\n"; i++; } i++; continue; }
    if (c === '"' || c === "'" || c === "`") {
      const q = c; out += c; i++;
      while (i < src.length && src[i] !== q) { if (src[i] === "\\") { out += src[i++]; } out += src[i++]; }
      out += q; continue;
    }
    out += c;
  }
  return out;
}

// The text of every <TopMenu ...> opening tag, braces and strings respected.
export function topMenuTags(src, component = "TopMenu") {
  const tags = [];
  const re = new RegExp(`<${component}\\b`, "g");
  let m;
  while ((m = re.exec(src))) {
    let i = m.index + m[0].length, depth = 0, q = null;
    for (; i < src.length; i++) {
      const c = src[i];
      if (q) { if (c === "\\") i++; else if (c === q) q = null; continue; }
      if (c === '"' || c === "'" || c === "`") q = c;
      else if (c === "{") depth++;
      else if (c === "}") depth--;
      else if (c === ">" && depth === 0) break;
    }
    tags.push(src.slice(m.index, i + 1));
  }
  return tags;
}

// A tag's attribute names at brace depth 0 (so `mode={{ shelf: 1 }}` does not count as a shelf prop).
export function attrNames(tag) {
  const names = [];
  let depth = 0, q = null, word = "";
  const component = tag.match(/^<([A-Za-z][A-Za-z0-9]*)\b/)?.[1];
  for (let i = component ? component.length + 1 : 0; i < tag.length; i++) {
    const c = tag[i];
    if (q) { if (c === "\\") i++; else if (c === q) q = null; continue; }
    if (depth === 0 && /[A-Za-z0-9_-]/.test(c)) { word += c; continue; }
    if (word) { names.push(word); word = ""; }
    if (c === '"' || c === "'" || c === "`") q = c;
    else if (c === "{") depth++;
    else if (c === "}") depth--;
  }
  if (word) names.push(word);
  return names;
}

export function checkLab(labDir) {
  const web = walk(path.join(labDir, "web", "src")).filter((f) => !isTest(path.relative(labDir, f)));
  const sources = web.map((f) => stripComments(fs.readFileSync(f, "utf8")));
  const tags = sources.flatMap((s) => [...topMenuTags(s), ...topMenuTags(s, "ShellBar")]);
  if (!tags.length) return null;
  const link = tags.some((t) => attrNames(t).some((a) => a === "shelf" || a === "shelfUrl")) || sources.some((s) => /<ShelfLink\b/.test(s));
  const NOT_SERVER = new Set(["web", "scripts", "video", "docs", "e2e", "test", "tests", "public"]);
  let top = [];
  try { top = fs.readdirSync(labDir, { withFileTypes: true }); } catch { /* none */ }
  const server = top.flatMap((e) => (e.isDirectory() ? (NOT_SERVER.has(e.name) || SKIP_DIRS.has(e.name) ? [] : walk(path.join(labDir, e.name))) : [])).filter((f) => !isTest(path.relative(labDir, f)));
  const route = server.some((f) => /mountShelfRoute\s*\(|["'`]\/(api\/)?shelf["'`]/.test(stripComments(fs.readFileSync(f, "utf8"))));
  const composeFiles = [labDir, path.join(labDir, "deploy")].flatMap((d) => {
    try { return fs.readdirSync(d).filter((f) => /^(docker-)?compose[\w.-]*\.ya?ml$/.test(f)).map((f) => path.join(d, f)); } catch { return []; }
  });
  const compose = composeFiles.some((f) => /^\s*-?\s*SHELF_(LINK_)?URL\s*[:=]/m.test(fs.readFileSync(f, "utf8")));
  return { link, route, compose, ok: link && route && compose };
}

function main(argv) {
  const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  let root = path.join(repo, "standalone");
  const apps = [];
  let json = false;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--root") root = path.resolve(argv[++i]);
    else if (argv[i] === "--app") apps.push(argv[++i]);
    else if (argv[i] === "--json") json = true;
    else { console.error(`unknown argument ${argv[i]}`); return 2; }
  }
  const names = apps.length ? apps : fs.readdirSync(root, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort();
  const results = [];
  for (const name of names) {
    const r = checkLab(path.join(root, name));
    if (r) results.push({ lab: name, ...r });
    else if (apps.length) results.push({ lab: name, skipped: "no <TopMenu> or <ShellBar> in web/src" });
  }
  if (json) console.log(JSON.stringify(results, null, 2));
  else for (const r of results) {
    if (r.skipped) { console.log(`SKIP     ${r.lab}: ${r.skipped}`); continue; }
    const miss = ["link", "route", "compose"].filter((k) => !r[k]);
    console.log(r.ok ? `OK       ${r.lab}` : `MISSING  ${r.lab}: ${miss.join(", ")}`);
  }
  return results.some((r) => r.ok === false) ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
