#!/usr/bin/env node
/**
 * Meta-only dependency and import guard for the final UI (D3).
 * Usage: node scripts/check-motion.mjs [repository-root] [web-dir ...]
 * Web directories default to the mocks and one-level lab web directories.
 * npm workspace lockfiles are interpreted relative to the lock, not process.cwd().
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const EXPECTED = '14.14.0';
const FORBIDDEN_PACKAGE = /^(?:framer-motion|tailwindcss|@tailwindcss\/.+|tailwind|shadcn|@radix-ui\/.+|lucide(?:-.+)?)$/;
const FORBIDDEN_IMPORT = /^(?:framer-motion|motion|lucide(?:-.+)?)(?:\/.*)?$/;
const SOURCE = /\.[cm]?[jt]sx$/;
const SKIP = new Set(['node_modules', '.git', 'dist', 'build', 'coverage']);
const DEPENDENCY_FIELDS = ['dependencies', 'devDependencies', 'optionalDependencies'];

function json(file) { return JSON.parse(fs.readFileSync(file, 'utf8')); }
function lockFor(webDir) {
  let dir = webDir;
  while (true) {
    const candidate = path.join(dir, 'package-lock.json');
    if (fs.existsSync(candidate)) return candidate;
    const parent = path.dirname(dir);
    if (parent === dir) return candidate;
    dir = parent;
  }
}
function sourceFiles(root) {
  const out = [];
  function walk(dir) {
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const entry of entries) {
      if (SKIP.has(entry.name)) continue;
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(file);
      else if (entry.isFile() && SOURCE.test(entry.name)) out.push(file);
    }
  }
  walk(root);
  return out;
}
function importsOf(file) {
  const text = fs.readFileSync(file, 'utf8');
  return [...text.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\brequire\s*\(\s*)["']([^"']+)["']|\bimport\s*["']([^"']+)["']/g)].map((m) => m[1] || m[2]);
}
function lockRelative(file, base) {
  return path.relative(base, file).split(path.sep).join('/');
}
function manifestKey(webDir, lockDir) {
  const relative = lockRelative(webDir, lockDir);
  return relative === '.' || !relative ? '' : relative;
}
function motionEntry(webRel, packages) {
  // npm normally uses web/node_modules/motion for a workspace whose dependency
  // version differs from another workspace, even when no other version exists.
  const candidates = [
    webRel ? `${webRel}/node_modules/motion` : null,
    'node_modules/motion',
    ...Object.keys(packages).filter((key) => key.endsWith('/node_modules/motion')),
  ].filter(Boolean);
  return [...new Set(candidates)];
}

export function checkMotion({ root, webDirs } = {}) {
  if (!root) throw new Error('checkMotion needs a repository root');
  root = path.resolve(root);
  const errors = [];
  const fail = (file, message) => errors.push({ file, message: `${path.relative(root, file)}: ${message}` });
  const allowedAnimation = (file) => {
    const relative = path.relative(root, file).split(path.sep);
    const i = relative.lastIndexOf('diagram-kit');
    return i > 0 && (relative[i - 1] === 'shared' || (relative[i - 2] === 'src' && webDirs?.some((web) => path.relative(path.join(web, 'src'), file).split(path.sep)[0] === 'diagram-kit'))) && relative[i + 1] === 'animation';
  };
  const invalidImports = (file) => importsOf(file).filter((name) => {
    if (name === 'motion' || name.startsWith('motion/')) return !allowedAnimation(file);
    return FORBIDDEN_IMPORT.test(name) || /^(?:@radix-ui\/|tailwindcss(?:\/|$)|shadcn(?:\/|$))/.test(name);
  });
  const hasAnimation = (dir) => sourceFiles(dir).some((file) => allowedAnimation(file) && importsOf(file).some((name) => name === 'motion' || name.startsWith('motion/')));
  // A root-level shared/ applies to checked-out lab submodules; a mock has its
  // own local shared/ under web/src and can differ while it is being vendored.
  for (const file of sourceFiles(path.join(root, 'shared'))) for (const name of invalidImports(file)) {
    fail(file, `forbidden or misplaced dependency import "${name}" (motion is confined to shared/diagram-kit/animation/)`);
  }

  for (const webDir of webDirs || []) {
    const manifestFile = path.join(webDir, 'package.json');
    let manifest;
    try { manifest = json(manifestFile); } catch (e) { fail(manifestFile, e.message); continue; }
    const localFiles = sourceFiles(webDir);
    for (const file of localFiles) for (const name of invalidImports(file)) {
      fail(file, `forbidden or misplaced dependency import "${name}" (motion is confined to shared/diagram-kit/animation/)`);
    }
    const needsMotion = hasAnimation(webDir) || hasAnimation(path.join(root, 'shared'));
    const declared = manifest.dependencies?.motion;
    if (!needsMotion && declared !== undefined) {
      fail(manifestFile, 'must not declare motion when neither this web app nor shared/ imports it');
    } else if (needsMotion && declared !== EXPECTED) {
      fail(manifestFile, `dependencies.motion must be exactly "${EXPECTED}" when the web app or shared/ imports it (it is ${JSON.stringify(declared)})`);
    }
    for (const field of DEPENDENCY_FIELDS) for (const name of Object.keys(manifest[field] || {})) {
      if (FORBIDDEN_PACKAGE.test(name)) fail(manifestFile, `forbidden ${field} dependency "${name}" (no Tailwind, shadcn, Radix, lucide or direct framer-motion, including a transitive package promoted to direct)`);
    }

    const lockFile = lockFor(webDir);
    let lock;
    try { lock = json(lockFile); } catch (e) { fail(lockFile, `lockfile is required beside the workspace or web manifest: ${e.message}`); continue; }
    if (!lock.packages || typeof lock.packages !== 'object' || !Number.isInteger(lock.lockfileVersion) || lock.lockfileVersion < 2) {
      fail(lockFile, 'valid npm lock metadata is required (lockfileVersion >= 2 and a packages map)'); continue;
    }
    const lockDir = path.dirname(lockFile);
    const webRel = manifestKey(webDir, lockDir);
    if (webRel.startsWith('../') || path.isAbsolute(webRel)) { fail(manifestFile, 'workspace manifest must be inside its npm lockfile root'); continue; }
    const locked = lock.packages[webRel];
    if (!locked) fail(lockFile, `packages[${JSON.stringify(webRel)}] is missing for this workspace manifest`);
    const lockedSpec = locked?.dependencies?.motion;
    if (lockedSpec !== declared) fail(lockFile, `packages[${JSON.stringify(webRel)}].dependencies.motion must match package.json (expected ${JSON.stringify(declared)}, found ${JSON.stringify(lockedSpec)})`);
    if (!needsMotion) continue;
    const keys = motionEntry(webRel, lock.packages);
    const matching = keys.filter((key) => lock.packages[key]);
    if (!matching.length) fail(lockFile, 'a node_modules/motion entry is missing at this workspace or the lock root');
    for (const key of matching) {
      const entry = lock.packages[key];
      if (entry.version !== EXPECTED || !entry.resolved?.includes(`/motion/-/motion-${EXPECTED}.tgz`) || typeof entry.integrity !== 'string' || !/^sha(?:256|384|512)-\S+/.test(entry.integrity) || entry.dependencies?.['framer-motion'] !== EXPECTED) {
        fail(lockFile, `packages[${JSON.stringify(key)}] must have version ${EXPECTED}, its registry tarball, integrity and framer-motion ${EXPECTED} (version=${JSON.stringify(entry.version)}, resolved=${JSON.stringify(entry.resolved)})`);
      }
    }
  }
  return errors;
}

function discoverWebs(root) {
  const out = [];
  const direct = path.join(root, 'agent-ui-mocks', 'web');
  if (fs.existsSync(path.join(direct, 'package.json'))) out.push(direct);
  if (!fs.existsSync(path.join(root, 'standalone'))) return out;
  for (const name of fs.readdirSync(path.join(root, 'standalone'))) {
    if (SKIP.has(name)) continue;
    const web = path.join(root, 'standalone', name, 'web');
    if (fs.existsSync(path.join(web, 'package.json'))) out.push(web);
  }
  return out;
}

export function main(args = process.argv.slice(2)) {
  const root = path.resolve(args[0] || new URL('../', import.meta.url).pathname);
  const webDirs = args.length > 1 ? args.slice(1).map((d) => path.resolve(root, d)) : discoverWebs(root);
  const errors = checkMotion({ root, webDirs });
  if (errors.length) {
    for (const e of errors) console.error(`FAIL ${e.message}`);
    console.error(`Motion gate: ${errors.length} violation(s)`);
    return 1;
  }
  console.log(`Motion gate: PASS (${webDirs.length} web manifest(s), conditionally pinned motion ${EXPECTED}, all web/shared imports checked)`);
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) process.exitCode = main();
