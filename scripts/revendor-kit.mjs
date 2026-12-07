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
 *   --root <dir>   directory of lab CHECKOUTS OR DETACHED WORKTREES. Required (there is no
 *                  default: pointing it at the meta repo's standalone/ checkout is refused).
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
 * Exit 0 when no lab is BLOCKED or DIVERGED, 1 when at least one is BLOCKED or DIVERGED, 2 on a
 * usage error. It never pushes, never opens a lab PR, never merges; rollout-palette.mjs owns that
 * layer (a future change wires this tool in there). It never writes inside the meta repo's
 * standalone/ checkout.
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

/** Parse the kit's canonical pin text: lines of `<hash>  <path>` (comments and blanks skipped).
 * Returns one entry per line with the path VERBATIM as written in the pin (so a nested path
 * like `branding/ping-logo.png` keeps its subfolder, and a path that names a lab destination
 * like `standalone/foo-LAB/web/src/...` keeps its full destination).
 */
function parseKitPin(text) {
  const files = [];
  for (const line of text.split('\n')) {
    if (!line || line.startsWith('#')) continue;
    const m = /^([0-9a-f]{64})\s+\*?(\S+)\s*$/.exec(line);
    if (!m) continue;
    files.push({ pinPath: m[2], hash: m[1] });
  }
  return files;
}

/** True when a kit file should be re-vendored (not the README, not a test file, not the pin). */
function isKitFile(p) {
  const base = path.posix.basename(p);
  if (base === 'README.md') return false;
  if (/\.test\./.test(base)) return false;
  if (base.endsWith('.sha256')) return false;
  return true;
}

/** Reduce a pin path (as written in shared/<kit>/<kit>.sha256) to a path relative to the kit
 * folder on disk in the lab. The canonical conventions:
 *   - "TopMenu.jsx"                        -> TopMenu.jsx
 *   - "branding/ping-logo.png"             -> branding/ping-logo.png
 *   - "standalone/<lab>/web/src/<kit>/X"   -> X   (or with a nested tail: "branding/x.png")
 *   - "web/src/<kit>/X"                    -> X
 * We drop the prefix up to and including the kit name. Anything else (rare) is left verbatim.
 */
function pinPathToKitRel(pinPath, kit) {
  const parts = pinPath.split('/');
  const idx = parts.lastIndexOf(kit);
  if (idx >= 0 && idx < parts.length - 1) return parts.slice(idx + 1).join('/');
  // single-component path or one that never names the kit folder: just strip any leading prefix we know about
  return pinPath;
}

/** Read the kit at <ref>: list of { rel (kit-relative), content (Buffer), sha, historyPath },
 * plus the per-file history (Map full-repo-path -> [{blob, commit, date}, ...]) for classifyBlob. */
function readKit(meta, kit, ref) {
  const prefix = `shared/${kit}/`;
  let tree;
  try { tree = gitText(meta, 'ls-tree', '-r', '-z', '--full-tree', ref, '--', prefix); } catch { throw Object.assign(new Error(`shared/${kit} does not exist at ${ref}`), { usage: true }); }
  const entries = new Map();
  for (const rec of tree.split('\0').filter(Boolean)) {
    const m = /^\d+ blob (\S+)\t(.+)$/s.exec(rec);
    if (m) entries.set(m[2], m[1]); // full shared path -> git blob id at <ref>
  }
  const pinPath = `${prefix}${kit}.sha256`;
  let pinText;
  try { pinText = gitText(meta, 'show', `${ref}:${pinPath}`); } catch { throw Object.assign(new Error(`shared/${kit}/${kit}.sha256 is missing at ${ref}: cannot tell which files belong to the kit`), { usage: true }); }
  const tracked = parseKitPin(pinText).filter((p) => isKitFile(p.pinPath));
  // A pin entry normally names just the kit-relative path (basename or nested). Some pins carry full
  // destination paths like "standalone/<lab>/web/src/<kit>/X" — strip back to the kit-relative form.
  // The canonical shared path is shared/<kit>/<kit-rel>.
  const files = [];
  const missing = [];
  for (const p of tracked) {
    const kitRel = pinPathToKitRel(p.pinPath, kit);
    const repoPath = `${prefix}${kitRel}`;
    if (!entries.has(repoPath)) { missing.push(repoPath); continue; }
    const content = git(meta, 'show', `${ref}:${repoPath}`);
    files.push({ rel: kitRel, repoPath, content, sha: sha(content), blob: entries.get(repoPath) });
  }
  if (missing.length) throw Object.assign(new Error(`shared/${kit}/${kit}.sha256 at ${ref} names file(s) not present in the kit tree: ${missing.join(', ')}`), { usage: true });
  const history = parseHistory(gitText(meta, 'log', '--no-renames', '--raw', '-r', '--no-abbrev', '--format=%x01%H%x09%cs', ref, '--', prefix));
  return { files, history, pinText };
}

/** Read the lab's current pin text (the first <kit>.sha256 we find beside any kit folder). */
function readLabPin(labDir, kit) {
  const pinFile = path.join(labDir, `${kit}.sha256`);
  if (fs.existsSync(pinFile)) return { path: pinFile, text: fs.readFileSync(pinFile, 'utf8') };
  return null;
}

/** Discover the kit's folders in a lab (same anchors logic as fleet-drift: a folder named <kit>/
 *  holding one of the kit's tracked files OR any folder holding one of the kit's anchor files).
 *  Files inside the kit's own `branding/` etc. subfolder are NOT separate copies — those subfolders
 *  belong to the kit and are walked as part of the kit folder. We recognise them by skipping
 *  descending into a discovered kit folder. */
function labKitFolders(lab, kit, kitAtRef) {
  const def = PACKAGES[kit] || { anchors: [] };
  const kitTopNames = new Set(kitAtRef.files.map((f) => f.rel.split('/')[0])); // top-level names: "AgentColumn.jsx", "branding"
  const anchorsTop = new Set((def.anchors || []).map((a) => a.split('/')[0]));
  const out = [];
  const walk = (dir) => {
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    const files = [];
    const subdirs = [];
    for (const e of entries) {
      if (e.name === 'node_modules' || e.name === '.git') continue;
      const p = path.join(dir, e.name);
      if (e.isDirectory()) subdirs.push(p);
      else files.push(e.name);
    }
    const basename = path.basename(dir);
    const named = basename === kit && (files.some((n) => kitTopNames.has(n)) || subdirs.some((s) => kitTopNames.has(path.basename(s))));
    const anchored = anchorsTop.size > 0 && (files.some((n) => anchorsTop.has(n)) || subdirs.some((s) => anchorsTop.has(path.basename(s))));
    if (named || anchored) {
      out.push(dir);
      return; // do not recurse into a kit folder: subfolders are part of the kit itself
    }
    for (const sub of subdirs) walk(sub);
  };
  walk(lab);
  return out;
}

/** Plan: replace / add / remove files in this lab's kit folder. Paths are kit-relative
 * (e.g. "Base.jsx", "branding/ping-logo.png"). */
function planForLabFolder(labDir, kit, kitAtRef) {
  const files = new Map(kitAtRef.files.map((f) => [f.rel, f]));
  const presentSet = new Set();
  const collectPresent = (dir, prefix = '') => {
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      if (e.name === '.git') continue;
      const rel = prefix ? `${prefix}/${e.name}` : e.name;
      if (e.isDirectory()) collectPresent(path.join(dir, e.name), rel);
      else presentSet.add(rel);
    }
  };
  collectPresent(labDir);
  const res = { replace: [], add: [], remove: [], diverged: [], inSync: [] };
  for (const f of kitAtRef.files) {
    const target = path.join(labDir, f.rel);
    if (!presentSet.has(f.rel)) { res.add.push(f.rel); continue; }
    const have = sha(fs.readFileSync(target));
    if (have === f.sha) { res.inSync.push(f.rel); continue; }
    const hist = kitAtRef.history.get(f.repoPath) || [];
    // Use git blob ids so we share fleet-drift's exact comparison rule.
    const labBlob = gitBlobId(labDir, f.rel);
    const verdict = classifyBlob(labBlob, f.blob, hist);
    if (verdict.status === 'DIVERGED') { res.diverged.push(f.rel); continue; }
    res.replace.push(f.rel);
  }
  // A file this lab's pin lists that the kit no longer carries should be removed ONLY IF the
  // on-disk bytes still match the recorded pin hash (an edited file is the lab's own; never delete it).
  const pin = readLabPin(labDir, kit);
  if (pin) {
    for (const line of pin.text.split('\n')) {
      if (!line || line.startsWith('#')) continue;
      const m = /^([0-9a-f]{64})\s+\*?(\S+)\s*$/.exec(line);
      if (!m) continue;
      const kitRel = pinPathToKitRel(m[2], kit);
      if (!isKitFile(m[2])) continue;
      if (files.has(kitRel)) continue;
      if (!presentSet.has(kitRel)) continue;
      let have;
      try { have = sha(fs.readFileSync(path.join(labDir, kitRel))); } catch { continue; }
      if (have === m[1]) res.remove.push(kitRel);
      else res.diverged.push(kitRel); // safeguard: kit removed it BUT the lab edited it. Block the lab.
    }
  }
  return res;
}

/** Git blob id of a lab file (`git hash-object <file>`; never stages anything). */
function gitBlobId(labDir, name) {
  try { return gitText(labDir, 'hash-object', '--', name).trim(); } catch { return null; }
}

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

/** Relative imports in `content` (a file we would write to absPath) that the lab neither has
 * nor will have after this run. `plannedAdditions` is a Set of absolute paths of files this
 * run will create; `replacements` is a Set of paths whose existing content is being swapped
 * (those count as present). `allKitRelByFolder` is a Map(folderAbsPath -> Set<kitRel>) of
 * the kit's FINAL contents at that folder, so an import satisfied by a sibling kit file added
 * in the same operation (or one that lives in another copy of the kit in the same lab) is
 * accepted. */
function missingImports(labRoot, absPath, content, plannedAdditions, allKitRelByFolder) {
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
  const candidateKitPaths = (p) => {
    // the import is at p; map to "<folder>/<kitRel>"
    for (const [folder, rels] of allKitRelByFolder) {
      const rel = path.relative(folder, p);
      if (!rel.startsWith('..') && !path.isAbsolute(rel)) {
        const krel = rel.split(path.sep).join('/');
        if (rels.has(krel)) return true;
        // also accept when the kit will bring this with a Vite-resolved extension/index
        for (const kr of rels) {
          if (kr === krel) return true;
          for (const ext of VITE_EXT) if (kr === krel + ext || kr === `${krel}/index${ext}`) return true;
        }
      }
    }
    return false;
  };
  return [...new Set(specs)].filter((spec) => {
    const p = path.resolve(base, spec.replace(/\?.*$/, ''));
    if (plannedAdditions.has(p)) return false; // satisfied by an addition in this run
    if (candidateKitPaths(p)) return false; // satisfied by a kit copy (this or another folder)
    const candidates = [p, ...VITE_EXT.map((e) => p + e), ...VITE_EXT.map((e) => path.join(p, 'index' + e))];
    return !candidates.some((c) => isExactFile(labRoot, c) || plannedAdditions.has(c));
  });
}

/** Open PRs of a lab repo (gh pr list). Returns [number, ...] of PR numbers whose files touch any kit folder. */
function openPrsTouchingKit(labRoot, kitFolders, gh) {
  let url;
  try { url = gitText(labRoot, 'config', '--get', 'remote.origin.url').trim(); } catch { return []; }
  const m = /github\.com[:/]([^/]+\/[^/]+?)(?:\.git)?\/?$/.exec(url);
  if (!m) return [];
  const slug = m[1];
  let raw;
  try {
    raw = execFileSync(gh, ['pr', 'list', '--repo', slug, '--state', 'open', '--limit', '100', '--json', 'number,title,files'], { encoding: 'utf8', maxBuffer: 1 << 26, timeout: 60000 });
  } catch {
    return null;
  }
  const relFolders = kitFolders.map((d) => path.relative(labRoot, d).split(path.sep).join('/'));
  let prs;
  try { prs = JSON.parse(raw || '[]'); } catch { return null; }
  if (!Array.isArray(prs)) return null;
  return prs.filter((p) => p && typeof p.number === 'number' && Array.isArray(p.files) && p.files.some((f) => f && typeof f.path === 'string' && relFolders.some((rf) => f.path === rf || f.path.startsWith(`${rf}/`)))).map((p) => p.number);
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
  // Per folder: plan the bring-to-fit, then verify imports against the FINAL lab state.
  const perFolder = folders.map((folder) => ({ folder, plan: planForLabFolder(folder, kit, kitAtRef) }));
  // If ANY folder has a DIVERGED file, the whole lab is reported DIVERGED, nothing written.
  // (Matches revendor-all's "one blocked file: nothing is written for the lab".)
  for (const { folder, plan } of perFolder) {
    if (plan.diverged.length) res.divergedFiles.push(...plan.diverged.map((rel) => path.relative(labRoot, path.join(folder, rel))));
  }
  if (res.divergedFiles.length) return { ...res, status: 'DIVERGED', updates: [], adds: [], removes: [], pinRewrites: [] };

  // Final-state view: the kit rels each folder will hold after this run.
  const allKitRelByFolder = new Map();
  for (const { folder, plan } of perFolder) {
    const final = new Set([...plan.inSync, ...plan.replace, ...plan.add]);
    allKitRelByFolder.set(folder, final);
  }
  const writes = new Map(); // absolute path -> Buffer | string
  const removals = [];
  const hashSubs = []; // [oldHash, newHash | null]
  const plannedAdditions = new Set();
  for (const { plan } of perFolder) {
    for (const rel of plan.add) {
      const f = kitAtRef.files.find((x) => x.rel === rel);
      const tgt = path.join(labRoot, folders[perFolder.indexOf(perFolder.find((p) => p.plan === plan))], rel);
      plannedAdditions.add(tgt);
    }
  }
  // Simpler: collect planned additions directly.
  for (const { folder, plan } of perFolder) for (const rel of plan.add) plannedAdditions.add(path.join(folder, rel));
  for (const { folder, plan } of perFolder) {
    for (const rel of plan.replace) {
      const f = kitAtRef.files.find((x) => x.rel === rel);
      const tgt = path.join(folder, rel);
      const before = fs.readFileSync(tgt);
      hashSubs.push([sha(before), f.sha]);
      const missing = missingImports(labRoot, tgt, f.content, plannedAdditions, allKitRelByFolder);
      if (missing.length) res.blocked.push(`${path.relative(labRoot, tgt)} (the new copy imports ${missing.join(', ')}, which this lab does not carry)`);
      writes.set(tgt, f.content);
      res.updates.push({ file: path.relative(labRoot, tgt), from: sha(before).slice(0, 8), to: f.sha.slice(0, 8) });
    }
    for (const rel of plan.add) {
      const f = kitAtRef.files.find((x) => x.rel === rel);
      const tgt = path.join(folder, rel);
      const missing = missingImports(labRoot, tgt, f.content, plannedAdditions, allKitRelByFolder);
      if (missing.length) res.blocked.push(`${path.relative(labRoot, tgt)} (the new file imports ${missing.join(', ')}, which this lab does not carry)`);
      writes.set(tgt, f.content);
      res.adds.push(path.relative(labRoot, tgt));
    }
    for (const rel of plan.remove) {
      const tgt = path.join(folder, rel);
      hashSubs.push([sha(fs.readFileSync(tgt)), null]);
      removals.push(tgt);
      res.removes.push(path.relative(labRoot, tgt));
    }
    res.inSyncFiles.push(...plan.inSync.map((rel) => path.relative(labRoot, path.join(folder, rel))));
    // pin file: rebuild line-by-line, dropping removed files, preserving comments and path forms.
    const pin = readLabPin(folder, kit);
    if (pin) {
      const newFiles = new Map(kitAtRef.files.map((f) => [f.rel, f]));
      const out = [];
      const seen = new Set();
      for (const line of pin.text.split('\n')) {
        if (line.startsWith('#') || !line.trim()) { out.push(line); continue; }
        const m = /^([0-9a-f]{64})\s+\*?(\S+)\s*$/.exec(line);
        if (!m) { out.push(line); continue; }
        if (!isKitFile(m[2])) { out.push(line); continue; }
        const kitRel = pinPathToKitRel(m[2], kit);
        if (!newFiles.has(kitRel)) continue; // the kit no longer carries this file: drop the pin line
        const f = newFiles.get(kitRel);
        out.push(`${f.sha}  ${m[2]}`);
        seen.add(kitRel);
      }
      // Append pin entries for kit files added in this run (deterministic order; basename or nested path).
      for (const f of kitAtRef.files) {
        if (seen.has(f.rel)) continue;
        out.push(`${f.sha}  ${f.rel}`);
      }
      const newText = `${out.join('\n').replace(/\n+$/, '')}\n`;
      if (newText !== pin.text) {
        writes.set(pin.path, newText);
        res.pinRewrites.push(path.relative(labRoot, pin.path));
      }
    }
  }
  // Hash rewrites across the rest of the lab (code constants, *.sha256 lines, bare hashes).
  for (const [oldHash, newHash] of hashSubs) {
    if (!newHash) continue;
    const plan = planPins(labRoot, oldHash, newHash);
    for (const b of plan.blocked) res.blocked.push(b);
    for (const [file, text] of plan.edits) {
      const abs = path.join(labRoot, file);
      if (!writes.has(abs)) {
        writes.set(abs, text);
        if (!res.pinRewrites.includes(file)) res.pinRewrites.push(file);
      }
    }
  }
  if (res.blocked.length) return { ...res, status: 'BLOCKED', updates: [], adds: [], removes: [], pinRewrites: [] };
  if (!res.updates.length && !res.adds.length && !res.removes.length && !res.pinRewrites.length) res.status = 'CURRENT';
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
  // Safety: --root must never be the meta repo's shared standalone/ checkout (or any subfolder of it).
  // Compare by realpath: a symlinked --root pointing at the shared checkout is refused too.
  const realRoot = fs.existsSync(opts.root) ? fs.realpathSync(opts.root) : path.resolve(opts.root);
  const protectedStandalone = (() => { try { return fs.realpathSync(path.join(REPO, 'standalone')); } catch { return null; } })();
  if (protectedStandalone) {
    const rel = path.relative(protectedStandalone, realRoot);
    if (rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel))) {
      console.error(`--root ${opts.root} resolves into the meta repo's standalone/ checkout (${protectedStandalone}); refusing to apply there. Use a folder of detached worktrees under $TMPDIR.\n${USAGE}`);
      process.exit(2);
    }
  }
  // The same guard for the meta repo the tool reads: --root must not live inside opts.meta either.
  const realMeta = (() => { try { return fs.realpathSync(opts.meta); } catch { return null; } })();
  if (realMeta) {
    const rel = path.relative(path.join(realMeta, 'standalone'), realRoot);
    if (rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel))) {
      console.error(`--root ${opts.root} resolves into the meta checkout's standalone/ (${path.join(realMeta, 'standalone')}); refusing.\n${USAGE}`);
      process.exit(2);
    }
  }
  let kitAtRef;
  try { kitAtRef = readKit(opts.meta, opts.kit, opts.at); }
  catch (e) { console.error(e.message); process.exit(2); }
  const names = opts.labs.length ? opts.labs : fs.readdirSync(opts.root, { withFileTypes: true }).filter((e) => e.isDirectory() && !e.name.startsWith('.') && !e.name.endsWith('-wt')).map((e) => e.name).sort();
  const results = names.map((n) => {
    const labRoot = path.join(opts.root, n);
    if (opts.apply) {
      // --apply: realpath-confinement. The lab folder must exist and live inside opts.root.
      let labReal;
      try { labReal = fs.realpathSync(labRoot); } catch { return { lab: n, status: 'skipped: not checked out', updates: [], adds: [], removes: [], divergedFiles: [], inSyncFiles: [], pinRewrites: [], blocked: [], notes: [] }; }
      const rel = path.relative(realRoot, labReal);
      if (rel.startsWith('..') || path.isAbsolute(rel)) {
        return { lab: n, status: 'BLOCKED', blocked: [`${labRoot} resolves outside --root ${realRoot}; refusing to write there`], updates: [], adds: [], removes: [], divergedFiles: [], inSyncFiles: [], pinRewrites: [], notes: [] };
      }
    }
    return processLab(n, labRoot, opts.kit, kitAtRef, opts);
  });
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
      if (r.status === 'CURRENT' && !r.updates.length && !r.adds.length && !r.removes.length && !r.pinRewrites.length) continue;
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
  // Exit non-zero when anything is BLOCKED or DIVERGED (per spec acceptance criterion 3 & 4: both
  // are "reported, not modified", and the spec explicitly requires §3 DIVERGED to exit 1).
  process.exitCode = (total.blocked || total.diverged) ? 1 : 0;
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) main();
