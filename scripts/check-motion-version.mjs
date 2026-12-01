#!/usr/bin/env node
// D3: any workspace using the shared arrow animation installs only motion@14.14.0.
// Usage: node scripts/check-motion-version.mjs [workspace ...]
import fs from "node:fs";
import path from "node:path";

const SOURCE = /\.(?:[cm]?[jt]sx?)$/;
const IMPORT = /(?:\bfrom\s*|\bimport\s*(?:\(\s*)?|\brequire\s*\(\s*)(["'])([^"']+)\1/g;
function sourceProblems(dir, base, problems) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = path.relative(base, path.join(dir, entry.name)).split(path.sep).join("/");
    const allowed = rel.startsWith("src/diagram-kit/animation/") || rel.startsWith("shared/diagram-kit/animation/");
    if (entry.isDirectory()) {
      if (!["node_modules", "dist", "build", "coverage", ".git"].includes(entry.name)) sourceProblems(path.join(dir, entry.name), base, problems);
      continue;
    }
    if (!entry.isFile() || !SOURCE.test(entry.name)) continue;
    const source = fs.readFileSync(path.join(dir, entry.name), "utf8");
    for (const match of source.matchAll(IMPORT)) {
      const id = match[2];
      if (id === "framer-motion" || id.startsWith("framer-motion/") || ((id === "motion" || id.startsWith("motion/")) && !allowed)) problems.push(`${path.join(base, rel)}: only diagram-kit/animation may import motion; framer-motion is never allowed (${id})`);
    }
  }
}

export function motionProblems(root) {
  const problems = [];
  // Labs may be a single package or npm workspaces: validate web/package.json too, against the lockfile that actually governs it.
  const packages = [root, path.join(root, "web")].filter((dir, i, all) => fs.existsSync(path.join(dir, "package.json")) && all.findIndex((d) => fs.realpathSync(d) === fs.realpathSync(dir)) === i);
  if (!packages.length) return [`${root}: package.json and package-lock.json are required`];
  return packages.flatMap((dir) => packageProblems(dir, fs.existsSync(path.join(dir, "package-lock.json")) ? dir : root));
}

function packageProblems(root, lockRoot) {
  const problems = [];
  const packagePath = path.join(root, "package.json");
  const lockPath = path.join(lockRoot, "package-lock.json");
  if (!fs.existsSync(packagePath) || !fs.existsSync(lockPath)) return [`${root}: package.json and package-lock.json are required`];
  let pkg; let lock;
  try { pkg = JSON.parse(fs.readFileSync(packagePath, "utf8")); } catch (e) { return [`${packagePath}: ${e.message}`]; }
  try { lock = JSON.parse(fs.readFileSync(lockPath, "utf8")); } catch (e) { return [`${lockPath}: ${e.message}`]; }
  for (const dir of ["src", "shared"]) sourceProblems(path.join(root, dir), lockRoot, problems);
  const direct = pkg.dependencies?.motion;
  if (direct !== "14.14.0") problems.push(`${packagePath}: dependencies.motion must be exactly "14.14.0" (got ${JSON.stringify(direct)})`);
  for (const field of ["devDependencies", "peerDependencies", "optionalDependencies", "overrides"]) {
    if (pkg[field]?.motion !== undefined) problems.push(`${packagePath}: motion must not also appear in ${field}`);
  }
  const workspace = path.relative(lockRoot, root).split(path.sep).join("/");
  if (lock.packages?.[workspace]?.dependencies?.motion !== "14.14.0") problems.push(`${lockPath}: the ${workspace || "root"} dependency must be exactly motion@14.14.0`);
  const resolved = Object.entries(lock.packages || {}).filter(([name]) => /(?:^|\/)node_modules\/motion$/.test(name));
  if (!resolved.length) problems.push(`${lockPath}: motion must resolve to 14.14.0 in the lockfile`);
  for (const [name, entry] of resolved) {
    if (entry.version !== "14.14.0") problems.push(`${lockPath}: ${name} resolves to ${entry.version}, not 14.14.0`);
  }
  for (const field of ["dependencies", "devDependencies", "peerDependencies", "optionalDependencies", "overrides"]) {
    if (pkg[field]?.["framer-motion"]) problems.push(`${packagePath}: do not install framer-motion directly; motion supplies its own compatible transitive copy`);
  }
  return problems;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === new URL(import.meta.url).pathname;
if (isMain) {
  const roots = process.argv.slice(2);
  const problems = roots.flatMap((root) => motionProblems(path.resolve(root)));
  if (!roots.length) problems.push("Usage: node scripts/check-motion-version.mjs <workspace> [workspace ...]");
  if (problems.length) { console.error(problems.map((problem) => `ERROR ${problem}`).join("\n")); process.exitCode = 1; }
  else for (const root of roots) console.log(`OK ${root}: motion 14.14.0 only`);
}
