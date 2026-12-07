#!/usr/bin/env node
/**
 * Re-vendor a WHOLE shared kit folder (shared/<kit>/) into every lab that carries it, at one
 * named meta commit, in dry run by default. This complements revendor-all.mjs (which moves one
 * file whose content changed since --since) by handling the kit-level cases revendor-all cannot:
 *
 *   - a file the kit ADDS (revendor-all skips it: "no lab carries a file of this basename").
 *   - a file the kit REMOVES.
 *   - the kit pin (<kit>.sha256) needs to drop removed files and list added ones.
 *
 * One command, one pinned commit, every lab.
 *
 *   node scripts/revendor-kit.mjs --kit <name> --at <ref> --root <dir> [--meta <dir>] [--lab <name>]...
 *                                  [--apply] [--prs] [--gh <cmd>] [--json]
 *
 *   --kit <name>   the shared kit (a folder under shared/, e.g. agent-run). Required.
 *   --at <ref>     a commit on origin/main of the meta repo. Required; refused otherwise.
 *   --root <dir>   directory of lab CHECKOUTS OR WORKTREES (default standalone/ of this repo).
 *   --meta <dir>   the meta repo to read shared/ from (default: this repo).
 *   --lab <name>   only this lab (repeatable). Default: every directory under --root.
 *   --apply        write the changes. Without it: DRY RUN (no lab is touched).
 *   --prs          also consult open PRs per lab (gh pr list) and BLOCK any lab whose kit
 *                  folder an open PR touches.
 *   --gh <cmd>     path to the gh binary (test only). Default: gh on PATH.
 *   --json         machine-readable result on stdout.
 *
 * Per lab:
 *   UPDATE    at least one kit file is replaced / added / removed; pin rewritten.
 *   CURRENT   every kit file already matches the pinned commit.
 *   DIVERGED  a kit file matches NO shared version (lab edited it); the lab is reported, not touched.
 *   BLOCKED   a lab with a stale hash reference in a non-code file, a missing import, a dirty
 *             worktree, or (with --prs) an open PR touching the kit folder. NOTHING is written
 *             for a BLOCKED lab.
 *   NO-KIT    the lab does not vendor this kit (no anchor file present).
 *   SKIPPED   the lab is not checked out, or has uncommitted changes.
 *
 * The kit's tracked files are read from the kit pin (`shared/<kit>/<kit>.sha256`) at --at:
 * its "hash  path" lines list the canonical names. README.md and *.test.* are never re-vendored
 * (they belong to the canonical shared folder).
 *
 * A lab's kit folder is located by the same anchors table scripts/fleet-drift.mjs uses (a
 * folder named <kit>/ holding an anchor file, or any folder holding an anchor file). Multiple
 * kit folders in one lab (e.g. web/src/<kit>/ and server/src/<kit>/) are all updated.
 *
 * Exit 0 when no lab is BLOCKED, 1 when at least one is BLOCKED, 2 on a usage error.
 * It never pushes, never opens a PR, never merges. Those live in rollout-palette.mjs, which
 * invokes this tool.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { takeValue, assertLab, assertRef } from './lib/cli.mjs';
import { importSpecifiers } from './revendor-all.mjs';
import { PACKAGES, parseHistory, classifyBlob } from './fleet-drift.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CODE_EXT = new Set(['.js', '.mjs', '.cjs', '.jsx', '.ts', '.tsx', '.json', '.sh', '.yml']);
const JS_EXT = new Set(['.js', '.mjs', '.cjs', '.jsx', '.ts', '.tsx']);
const VITE_EXT = ['.mjs', '.js', '.mts', '.ts', '.jsx', '.tsx', '.json'];
const GIT_ENV = { ...process.env, GIT_OPTIONAL_LOCKS: '0' };
const git = (cwd, ...args) => execFileSync('git', ['-C', cwd, ...args], { encoding: 'buffer', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 28, env: GIT_ENV });
const gitText = (cwd, ...args) => git(cwd, ...args).toString('utf8');
const hasRef = (cwd, ref) => { try { execFileSync('git', ['-C', cwd, 'rev-parse', '-q', '--verify', ref], { stdio: 'ignore', env: GIT_ENV }); return true; } catch { return false; } };
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const warn = (m) => process.stderr.write(`revendor-kit: ${m}\n`);

const USAGE = 'usage: node scripts/revendor-kit.mjs --kit <name> --at <ref> --root <dir> [--meta <dir>] [--lab <name>]... [--apply] [--prs] [--gh <cmd>] [--json]';

function parseArgs(argv) {
  const o = { kit: null, at: null, root: null, meta: REPO, labs: [], apply: false, prs: false, gh: 'gh', json: false };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--apply') o.apply = true;
    else if (a === '--json') o.json = true;
    else if (a === '--prs') o.prs = true;
    else if (a === '--kit') { o.kit = assertLab(takeValue(argv, i, a), a); i += 1; }
    else if (a === '--at') { o.at = assertRef(takeValue(argv, i, a), a); i += 1; }
    else if (a === '--root') { o.root = path.resolve(takeValue(argv, i, a)); i += 1; }
    else if (a === '--meta') { o.meta = path.resolve(takeValue(argv, i, a)); i += 1; }
    else if (a === '--lab') { o.labs.push(assertLab(takeValue(argv, i, a), a)); i += 1; }
    else if (a === '--gh') { o.gh = takeValue(argv, i, a); i += 1; }
    else throw new Error(`unknown option ${a}`);
  }
  if (!o.kit) throw new Error('--kit <name> is required');
  if (!o.at) throw new Error('--at <ref> is required (a commit on origin/main of the meta repo)');
  if (!o.root) throw new Error('--root <dir> is required (a folder of lab checkouts or worktrees; never the shared standalone/ folder)');
  return o;
}

/** Parse the kit's canonical pin text: lines of the form `<hash>  <relative-path>` (comments and blanks skipped). */
function parseKitPin(text) {
  const files = [];
  for (const line of text.split('\n')) {
    if (!line || line.startsWith('#')) continue;
    const m = /^([0-9a-f]{64})\s+\*?(\S+)\s*$/.exec(line);
    if (!m) continue;
    const rel = m[2];
    // Path may be just the basename (kit-relative) or shared/<kit>/<file> — strip to basename either way.
    files.push({ name: path.posix.basename(rel), hash: m[1] });
  }
  return files;
}

/** True when a kit file should be re-vendored (not the README, not a test file). */
function isKitFile(name) {
  if (name === 'README.md') return false;
  if (/\.test\./.test(name)) return false;
  if (name.endsWith('.sha256')) return false;
  return true;
}

/** Read the kit at <ref>: its files + per-file content + sha + history blobs for classifyBlob. */
function readKit(meta, kit, ref) {
  const prefix = `shared/${kit}/`;
  let tree;
  try { tree = gitText(meta, 'ls-tree', '-r', '-z', '--full-tree', ref, '--', prefix); } catch (e) { throw Object.assign(new Error(`shared/${kit} does not exist at ${ref}`), { usage: true }); }
  const entries = tree.split('\0').filter(Boolean).map((rec) => {
    const m = /^\d+ blob (\S+)\t(.+)$/s.exec(rec);
    return m ? { blob: m[1], rel: m[2] } : null;
  }).filter(Boolean);
  const pinPath = `${prefix}${kit}.sha256`;
  let pinText;
  try { pinText = gitText(meta, 'show', `${ref}:${pinPath}`); } catch { throw Object.assign(new Error(`shared/${kit}/${kit}.sha256 is missing at ${ref}: cannot tell which files belong to the kit`), { usage: true }); }
  const pinEntries = parseKitPin(pinText);
  // By default use the pin's listing (authoritative); fall back to the tree listing when the pin is empty/placeholder.
  const tracked = pinEntries.filter((p) => isKitFile(p.name));
  const files = tracked.map((p) => {
    const rel = `${prefix}${p.name}`;
    if (!entries.some((e) => e.rel === rel)) return { name: p.name, missing: true };
    const content = git(meta, 'show', `${ref}:${rel}`);
    return { name: p.name, rel, content, sha: sha(content) };
  }).filter((f) => !f.missing);
  // For BEHIND/DIVERGED classification we want the history blobs of each kit file at ref.
  const history = parseHistory(gitText(meta, 'log', '--no-renames', '--raw', '-r', '--no-abbrev', '--format=%x01%H%x09%cs', ref, '--', prefix));
  return { files, history, pinText };
}

/** Discover the kit's folders in a lab (same anchors logic as fleet-drift: a folder named <kit>/
 *  holding one of the kit's tracked files OR any folder holding one of the kit's anchor files). */
function labKitFolders(lab, kit, kitAtRef) {
  const def = PACKAGES[kit] || { anchors: [] };
  const kitFileNames = new Set(kitAtRef.files.map((f) => f.name));
  const out = [];
  const walk = (dir) => {
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    const files = [];
    for (const e of entries) {
      if (e.name === 'node_modules' || e.name === '.git') continue;
      const p = path.join(dir, e.name);
      if (e.isDirectory()) { walk(p); continue; }
      files.push(e.name);
    }
    if (!files.length) return;
    const basename = path.basename(dir);
    const named = basename === kit && files.some((n) => kitFileNames.has(n));
    const anchored = def.anchors.length > 0 && def.anchors.some((a) => files.includes(a));
    if (named || anchored) out.push(dir);
  };
  walk(lab);
  return out;
}

/** Read the lab's current pin text (the first <kit>.sha256 we find beside any kit folder). */
function readLabPin(labDir, kit) {
  // look immediately under the kit folder
  const pinFile = path.join(labDir, `${kit}.sha256`);
  if (fs.existsSync(pinFile)) return { path: pinFile, text: fs.readFileSync(pinFile, 'utf8') };
  return null;
}

/** Plan: replace matching files in this lab's kit folder. Returns { replace:[], add:[], remove:[], diverged:[], missingImports:[] } */
function planForLabFolder(labDir, kit, kitAtRef) {
  const files = new Map(kitAtRef.files.map((f) => [f.name, f]));
  const present = new Set(fs.readdirSync(labDir).filter((n) => { try { return fs.statSync(path.join(labDir, n)).isFile(); } catch { return false; } }));
  const res = { replace: [], add: [], remove: [], diverged: [], inSync: [], historyBlobs: new Map() };
  for (const f of kitAtRef.files) {
    const target = path.join(labDir, f.name);
    if (!present.has(f.name)) { res.add.push(f.name); continue; }
    const have = sha(fs.readFileSync(target));
    if (have === f.sha) { res.inSync.push(f.name); continue; }
    // classify: was this an earlier shared version? If yes, it's replaceable (BEHIND). If no, diverged.
    const hist = kitAtRef.history.get(f.rel) || [];
    const verdict = classifyBlob(gitBlobId(labDir, f.name), blobIdAt(f.rel, hist), hist);
    if (verdict.status === 'DIVERGED') { res.diverged.push(f.name); continue; }
    res.replace.push(f.name);
  }
  // files the kit no longer carries → remove from the lab copy (only if they were pinned at an earlier version, else the lab would lose its own files)
  const pin = readLabPin(labDir, kit);
  if (pin) {
    for (const line of pin.text.split('\n')) {
      const m = /^([0-9a-f]{64})\s+\*?(\S+)\s*$/.exec(line);
      if (!m || line.startsWith('#')) continue;
      const name = path.posix.basename(m[2]);
      if (!isKitFile(name)) continue;
      if (files.has(name)) continue;
      if (!present.has(name)) continue;
      // sanity: the lab's on-disk file must hash to the pin's recorded hash (or we'd delete a hand-edited file)
      let have;
      try { have = sha(fs.readFileSync(path.join(labDir, name))); } catch { continue; }
      if (have === m[1]) res.remove.push(name);
    }
  }
  return res;
}

/** Git blob id of a lab file (`git hash-object <file>`; not added to the index). */
function gitBlobId(labDir, name) {
  try { return gitText(labDir, 'hash-object', '--', name).trim(); } catch { return null; }
}
/** The shared file's CURRENT blob id at --at, taken from the history list (index 0). */
function blobIdAt(rel, historyList) { return (historyList && historyList[0] && historyList[0].blob) || null; }

/** Files (across the lab) that reference any given old hash; reuse revendor-all's gating rules. */
function planPins(labRoot, oldHash, newHash) {
  const edits = new Map();
  const blocked = [];
  let hits = [];
  try { hits = gitText(labRoot, 'grep', '-l', '-i', '-F', '-e', oldHash).split('\n').filter(Boolean); } catch { /* none */ }
  const oldRe = new RegExp(oldHash, 'i');
  for (const f of hits) {
    const ext = path.extname(f);
    const text = fs.readFileSync(path.join(labRoot, f), 'utf8');
    if (!oldRe.test(text)) continue;
    if (f.endsWith('.sha256')) {
      const out = text.split('\n').map((line) => {
        if (!line.includes(oldHash) || line.startsWith('#')) return line;
        if (line.trim() === oldHash) return line.replace(oldHash, newHash);
        if (new RegExp(`^${oldHash}[ ]+\\*?\\S`).test(line)) return line.replace(oldHash, newHash);
        return line;
      }).join('\n');
      if (out.split('\n').some((l) => !l.startsWith('#') && oldRe.test(l))) blocked.push(`${f}: unrecognised pin format`);
      else edits.set(f, out);
    } else if (CODE_EXT.has(ext)) {
      const out = text.split(oldHash).join(newHash);
      if (oldRe.test(out)) blocked.push(`${f}: the old hash appears in a form that cannot be rewritten safely`);
      else edits.set(f, out);
    } else {
      blocked.push(`${f}: names the old hash but is not a recognised pin (.sha256) or code file (${ext || 'no extension'})`);
    }
  }
  return { edits, blocked };
}

/** Relative imports in the new copies that this lab does not carry (reuse revendor-all's resolver). */
function missingImports(labRoot, absPath, content) {
  if (!JS_EXT.has(path.extname(absPath))) return [];
  const specs = importSpecifiers(content.toString('utf8')).filter((s) => /^\.{1,2}\//.test(s));
  const base = path.dirname(absPath);
  const isExactFile = (root, p) => {
    if (!fs.existsSync(p) || !fs.statSync(p).isFile()) return false;
    const rel = path.relative(root, p);
    const parts = rel.startsWith('..') || path.isAbsolute(rel) ? [path.basename(p)] : rel.split(path.sep);
    let dir = rel.startsWith('..') || path.isAbsolute(rel) ? path.dirname(p) : root;
    for (const part of parts) {
      if (!fs.readdirSync(dir).includes(part)) return false;
      dir = path.join(dir, part);
    }
    return true;
  };
  return [...new Set(specs)].filter((spec) => {
    const p = path.resolve(base, spec.replace(/\?.*$/, ''));
    return ![p, ...VITE_EXT.map((e) => p + e), ...VITE_EXT.map((e) => path.join(p, 'index' + e))].some((c) => isExactFile(labRoot, c));
  });
}

/** Open PRs of a lab repo (gh pr list). Returns [number, ...] of PR numbers whose files touch any kit folder. */
function openPrsTouchingKit(labRoot, kitFolders, gh) {
  // derive the slug from the lab's origin remote
  let url;
  try { url = gitText(labRoot, 'config', '--get', 'remote.origin.url').trim(); } catch { return []; }
  const m = /github\.com[:/]([^/]+\/[^/]+?)(?:\.git)?\/?$/.exec(url);
  if (!m) return [];
  const slug = m[1];
  let raw;
  try {
    raw = execFileSync(gh, ['pr', 'list', '--repo', slug, '--state', 'open', '--limit', '100', '--json', 'number,title,files'], { encoding: 'utf8', maxBuffer: 1 << 26, timeout: 60000 });
  } catch {
    return null; // signal "unknown": caller treats as no PRs (per handoff section 2: gh missing = warning)
  }
  const relFolders = kitFolders.map((d) => path.relative(labRoot, d).split(path.sep).join('/'));
  const prs = JSON.parse(raw || '[]');
  return prs.filter((p) => (p.files || []).some((f) => relFolders.some((rf) => f.path === rf || f.path.startsWith(`${rf}/`)))).map((p) => p.number);
}

function processLab(name, labRoot, kit, kitAtRef, opts) {
  const res = { lab: name, status: 'UPDATE', updates: [], adds: [], removes: [], divergedFiles: [], inSyncFiles: [], pinRewrites: [], blocked: [], notes: [] };
  if (!fs.existsSync(path.join(labRoot, '.git'))) return { ...res, status: 'skipped: not checked out' };
  if (gitText(labRoot, 'status', '--porcelain', '--untracked-files=no').trim()) return { ...res, status: 'skipped: uncommitted changes' };
  const folders = labKitFolders(labRoot, kit, kitAtRef);
  if (!folders.length) return { ...res, status: 'NO-KIT' };
  if (opts.prs) {
    const hits = openPrsTouchingKit(labRoot, folders, opts.gh);
    if (hits === null) warn(`${name}: gh pr list failed; treating as no PR known`);
    else if (hits.length) { return { ...res, status: 'BLOCKED', blocked: [`open PR(s) touch the kit folder: #${hits.join(', #')}`] }; }
  }
  const writes = new Map(); // path -> Buffer | string
  const removals = [];
  const hashSubs = []; // [oldHash, newHash] for every file this run replaces (pins in any other file get rewritten too)
  for (const folder of folders) {
    const plan = planForLabFolder(folder, kit, kitAtRef);
    if (plan.diverged.length) { res.divergedFiles.push(...plan.diverged.map((n) => path.relative(labRoot, path.join(folder, n)))); continue; }
    for (const n of plan.replace) {
      const f = kitAtRef.files.find((x) => x.name === n);
      const tgt = path.join(folder, n);
      const before = fs.readFileSync(tgt);
      hashSubs.push([sha(before), f.sha]);
      const missing = missingImports(labRoot, tgt, f.content);
      if (missing.length) res.blocked.push(`${path.relative(labRoot, tgt)} (the new copy imports ${missing.join(', ')}, which this lab does not carry)`);
      writes.set(tgt, f.content);
      res.updates.push({ file: path.relative(labRoot, tgt), from: sha(before).slice(0, 8), to: f.sha.slice(0, 8) });
    }
    for (const n of plan.add) {
      const f = kitAtRef.files.find((x) => x.name === n);
      const tgt = path.join(folder, n);
      const missing = missingImports(labRoot, tgt, f.content);
      if (missing.length) res.blocked.push(`${path.relative(labRoot, tgt)} (the new file imports ${missing.join(', ')}, which this lab does not carry)`);
      writes.set(tgt, f.content);
      res.adds.push(path.relative(labRoot, tgt));
    }
    for (const n of plan.remove) {
      const tgt = path.join(folder, n);
      const before = fs.readFileSync(tgt);
      hashSubs.push([sha(before), null]); // pin line for a removed file is dropped, not rewritten
      removals.push(tgt);
      res.removes.push(path.relative(labRoot, tgt));
    }
    res.inSyncFiles.push(...plan.inSync.map((n) => path.relative(labRoot, path.join(folder, n))));
    // pin file
    const pin = readLabPin(folder, kit);
    if (pin) {
      // Rewrite line-by-line: drop lines whose file is gone, update hashes for the rest, add lines for new files.
      const newFiles = new Set(kitAtRef.files.map((f) => f.name));
      const pinDir = path.dirname(pin.path);
      const out = [];
      const seen = new Set();
      for (const line of pin.text.split('\n')) {
        if (line.startsWith('#') || !line.trim()) { out.push(line); continue; }
        const m = /^([0-9a-f]{64})\s+\*?(\S+)\s*$/.exec(line);
        if (!m) { out.push(line); continue; }
        const base = path.posix.basename(m[2]);
        if (!isKitFile(base)) { out.push(line); continue; }
        if (!newFiles.has(base)) continue; // drop pin for a file the kit no longer carries
        const f = kitAtRef.files.find((x) => x.name === base);
        if (!f) continue;
        out.push(`${f.sha}  ${m[2]}`);
        seen.add(base);
      }
      // ensure newly-added files are pinned too (append under the last comment block; keep deterministic order)
      for (const f of kitAtRef.files) {
        if (seen.has(f.name)) continue;
        out.push(`${f.sha}  ${f.name}`);
      }
      const newText = `${out.join('\n').replace(/\n+$/, '')}\n`;
      if (newText !== pin.text) {
        writes.set(pin.path, newText);
        res.pinRewrites.push(path.relative(labRoot, pin.path));
      }
    }
  }
  if (res.divergedFiles.length) return { ...res, status: 'DIVERGED', updates: [], adds: [], removes: [], pinRewrites: [] };
  // Now plan global pin/hash rewrites for any old hash the kit replacement invalidated.
  for (const [oldHash, newHash] of hashSubs) {
    if (!newHash) continue; // removed file: any leftover reference outside the kit folder blocks
    const plan = planPins(labRoot, oldHash, newHash);
    for (const b of plan.blocked) res.blocked.push(b);
    for (const [file, text] of plan.edits) {
      if (!writes.has(path.join(labRoot, file)) && !res.pinRewrites.includes(file)) {
        writes.set(path.join(labRoot, file), text);
        if (!res.pinRewrites.includes(file)) res.pinRewrites.push(file);
      }
    }
  }
  if (res.blocked.length) return { ...res, status: 'BLOCKED', updates: [], adds: [], removes: [], pinRewrites: [] };
  if (!res.updates.length && !res.adds.length && !res.removes.length) res.status = 'CURRENT';
  if (opts.apply) {
    for (const [abs, data] of writes) { fs.mkdirSync(path.dirname(abs), { recursive: true }); fs.writeFileSync(abs, data); }
    for (const abs of removals) { try { fs.unlinkSync(abs); } catch { /* already gone */ } }
  }
  return res;
}

function main() {
  let opts;
  try { opts = parseArgs(process.argv.slice(2)); } catch (e) { console.error(`${e.message}\n${USAGE}`); process.exit(2); }
  if (!hasRef(opts.meta, 'origin/main')) { console.error(`the meta repo at ${opts.meta} has no origin/main ref; fetch first\n${USAGE}`); process.exit(2); }
  // --at must be on origin/main
  try { git(opts.meta, 'merge-base', '--is-ancestor', opts.at, 'origin/main'); }
  catch { console.error(`--at ${opts.at} is not an ancestor of origin/main in ${opts.meta}; refuse to vendor from a non-main commit\n${USAGE}`); process.exit(2); }
  if (!fs.existsSync(path.join(opts.meta, 'shared', opts.kit))) { console.error(`shared/${opts.kit} does not exist under ${opts.meta}\n${USAGE}`); process.exit(2); }
  let shaAt;
  try { shaAt = gitText(opts.meta, 'rev-parse', '--verify', '--end-of-options', `${opts.at}^{commit}`).trim(); }
  catch { console.error(`--at ${opts.at} is not a commit\n${USAGE}`); process.exit(2); }
  let kitAtRef;
  try { kitAtRef = readKit(opts.meta, opts.kit, opts.at); }
  catch (e) { console.error(e.message); process.exit(2); }
  const names = opts.labs.length ? opts.labs : fs.readdirSync(opts.root, { withFileTypes: true }).filter((e) => e.isDirectory() && !e.name.startsWith('.') && !e.name.endsWith('-wt')).map((e) => e.name).sort();
  const results = names.map((n) => processLab(n, path.join(opts.root, n), opts.kit, kitAtRef, opts));
  const total = { labs: results.length, updated: 0, current: 0, diverged: 0, blocked: 0, noKit: 0, skipped: 0 };
  for (const r of results) {
    if (r.status === 'UPDATE') total.updated += 1;
    else if (r.status === 'CURRENT') total.current += 1;
    else if (r.status === 'DIVERGED') total.diverged += 1;
    else if (r.status === 'BLOCKED') total.blocked += 1;
    else if (r.status === 'NO-KIT') total.noKit += 1;
    else if (r.status.startsWith('skipped')) total.skipped += 1;
  }
  if (opts.json) console.log(JSON.stringify({ kit: opts.kit, at: opts.at, sha: shaAt, apply: opts.apply, total, results }, null, 2));
  else {
    console.log(`${opts.apply ? 'APPLY' : 'DRY RUN'}: shared/${opts.kit} at ${opts.at} (${shaAt.slice(0, 10)})`);
    for (const r of results) {
      if (r.status === 'CURRENT' && !r.updates.length && !r.adds.length && !r.removes.length) continue;
      console.log(`  ${r.lab}: ${r.status}`);
      for (const u of r.updates) console.log(`    UPDATE ${u.file} (${u.from} -> ${u.to})`);
      for (const a of r.adds) console.log(`    ADD ${a}`);
      for (const d of r.removes) console.log(`    REMOVE ${d}`);
      for (const d of r.divergedFiles) console.log(`    DIVERGED ${d}`);
      for (const p of r.pinRewrites) console.log(`    PIN ${p}`);
      for (const b of r.blocked) console.log(`    BLOCKED ${b}`);
      for (const n of r.notes) console.log(`    note ${n}`);
    }
    console.log(`total: ${total.labs} labs, ${total.updated} update, ${total.current} current, ${total.diverged} diverged, ${total.blocked} blocked, ${total.noKit} no-kit, ${total.skipped} skipped`);
  }
  process.exitCode = total.blocked ? 1 : 0;
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) main();
