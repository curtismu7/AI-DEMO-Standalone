#!/usr/bin/env node
/**
 * Re-vendor shared files into the labs and re-pin their hashes, in one command.
 *
 * A shared file (shared/standalone-ui.css, shared/top-menu/top-menu.css, ...) is copied byte for byte into each lab and
 * pinned by sha256. When the shared file changes, every lab needs the new copy AND its pins updated. This does that.
 *
 *   node scripts/revendor-all.mjs [--since <ref>] [--lab <name>]... [--root <dir>] [--shared <dir>] [--apply] [--json]
 *
 *   --since <ref>   the meta-repo ref from BEFORE the shared change (default origin/main). A shared file counts as
 *                   "changed" when it differs from its content at <ref>; only changed files are re-vendored.
 *   --lab <name>    only this lab (repeatable). Default: every directory under --root.
 *   --root <dir>    directory of labs (default standalone/ of this repo). Point it at a folder of lab WORKTREES to apply.
 *   --shared <dir>  the shared folder (default shared/ of this repo).
 *   --apply         write the changes. Without it this is a DRY RUN and writes nothing.
 *   --json          machine-readable result.
 *
 * What it does, per lab, per changed shared file whose basename the lab already carries:
 *   - copy equals any EARLIER version of that shared file (the one at <ref>, or older: an unmodified copy that is
 *     behind)                            -> replace it with the current shared file and update every pin that names the
 *     old hash: bare-hash files, "hash  path" lines in *.sha256 (comment lines kept), and hash constants in code and
 *     test files (.js .mjs .cjs .jsx .ts .tsx .json .sh .yml). A reference in any other file type is listed, not edited.
 *   - copy equals the current file     -> already in sync, nothing to do.
 *   - copy matches no past version     -> "diverged": the lab edited it. Reported, never touched.
 *   - any file that still names the old hash (any letter case) and is not a recognised pin or a code file (.py, .yaml,
 *     .md, Dockerfile, an unrecognised *.sha256 line, ...) -> BLOCKED: NOTHING is written for that lab (a new copy with
 *     a stale reference would break it). Reported, not guessed.
 * To roll a change out to every lab (branch, commit, push, PR, merge, pin), use scripts/rollout-palette.mjs, which runs this.
 * A new copy whose relative imports name a file the lab lacks BLOCKS the lab (it would not build).
 * It never adds a file a lab does not already carry, skips labs that are not checked out or have uncommitted tracked
 * changes, and never commits or pushes. Exit 1 if anything was BLOCKED, 2 on a usage error.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { takeValue, assertLab, assertRef } from './lib/cli.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CODE_EXT = new Set(['.js', '.mjs', '.cjs', '.jsx', '.ts', '.tsx', '.json', '.sh', '.yml']);
const SKIP_NAMES = (n) => n === 'README.md' || n.endsWith('.sha256') || n.endsWith('-mock.html');
const HEX64 = /^[0-9a-f]{64}$/;

const history = new Map(); // shared path -> Set of sha256 of every earlier version (last 80 commits touching it)
/** True when `hash` is the sha256 of some earlier version of the shared file `item.rel`: an unmodified, stale copy. */
function isEarlierVersion(item, hash) {
  if (!history.has(item.rel)) {
    const seen = new Set();
    for (const c of gitText(item.top, 'log', '--format=%H', '-n', '80', '--', item.rel).split('\n').filter(Boolean)) {
      try { seen.add(sha(git(item.top, 'show', `${c}:${item.rel}`))); } catch { /* file absent in that commit */ }
    }
    history.set(item.rel, seen);
  }
  return history.get(item.rel).has(hash);
}

const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
// GIT_OPTIONAL_LOCKS=0: `git status` must not refresh the index, so a dry run leaves a lab's .git untouched
const GIT_ENV = { ...process.env, GIT_OPTIONAL_LOCKS: '0' };
const git = (cwd, ...args) => execFileSync('git', ['-C', cwd, ...args], { encoding: 'buffer', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 28, env: GIT_ENV });
const gitText = (cwd, ...args) => git(cwd, ...args).toString('utf8');

const USAGE = 'usage: node scripts/revendor-all.mjs [--since <ref>] [--lab <name>]... [--root <dir>] [--shared <dir>] [--apply] [--json]';

function parseArgs(argv) {
  const o = { root: path.join(REPO, 'standalone'), shared: path.join(REPO, 'shared'), since: 'origin/main', labs: [], apply: false, json: false };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--apply') o.apply = true;
    else if (a === '--json') o.json = true;
    else if (a === '--lab') { o.labs.push(assertLab(takeValue(argv, i, a))); i += 1; }
    else if (a === '--root') { o.root = path.resolve(takeValue(argv, i, a)); i += 1; }
    else if (a === '--shared') { o.shared = path.resolve(takeValue(argv, i, a)); i += 1; }
    else if (a === '--since') { o.since = assertRef(takeValue(argv, i, a), a); i += 1; }
    else throw new Error(`unknown option ${a}`);
  }
  return o;
}

/** Shared files whose content differs from <since>: [{ name, rel, top, cur (Buffer), old (hash), now (hash) }]. */
function changedSharedFiles(shared, since) {
  const top = fs.realpathSync(gitText(shared, 'rev-parse', '--show-toplevel').trim());
  const dir = fs.realpathSync(shared);
  const files = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.name === 'node_modules' || e.name === '.git') continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (!SKIP_NAMES(e.name)) files.push(path.relative(top, p));
    }
  };
  walk(dir);
  // two git calls instead of one per file: blob ids at <since>, and blob ids of the files as they are now
  const before = new Map();
  for (const line of gitText(top, 'ls-tree', '-r', '--end-of-options', since, '--', path.relative(top, dir)).split('\n').filter(Boolean)) {
    const [meta, rel] = line.split('\t');
    before.set(rel, meta.split(' ')[2]);
  }
  const nowIds = execFileSync('git', ['-C', top, 'hash-object', '--stdin-paths'], { input: files.join('\n'), encoding: 'utf8' }).split('\n');
  const out = [];
  files.forEach((rel, i) => {
    if (!before.has(rel) || before.get(rel) === nowIds[i]) return; // new file (no lab carries it) or unchanged
    const cur = fs.readFileSync(path.join(top, rel));
    out.push({ name: path.basename(rel), rel, top, cur, old: sha(git(top, 'show', '--end-of-options', `${since}:${rel}`)), now: sha(cur) });
  });
  return out;
}

/**
 * Plan the pin edits for one old hash in one lab. Returns { edits: Map(file -> text), blocked: [..], notes: [..] }.
 * Every file that still names the old hash (any letter case) must be a recognised pin or a code/test file we can
 * rewrite; anything else BLOCKS the lab, because a new copy with a stale reference would break that lab.
 */
function planPins(lab, item, read) {
  const edits = new Map();
  const blocked = [];
  const notes = [];
  let hits = [];
  try { hits = gitText(lab, 'grep', '-l', '-i', '-F', '-e', item.old).split('\n').filter(Boolean); } catch { /* none */ }
  const oldRe = new RegExp(item.old, 'i');
  for (const f of hits) {
    const ext = path.extname(f);
    const text = read(f);
    if (!oldRe.test(text)) continue; // an earlier copy in this lab already rewrote this pin
    if (f.endsWith('.sha256')) {
      const out = text.split('\n').map((line) => {
        if (!line.includes(item.old) || line.startsWith('#')) return line;
        if (line.trim() === item.old) return line.replace(item.old, item.now); // bare hash
        if (new RegExp(`^${item.old}[ ]+\\*?\\S`).test(line)) return line.replace(item.old, item.now); // "hash  path"
        return line;
      }).join('\n');
      if (out.split('\n').some((l) => !l.startsWith('#') && oldRe.test(l))) blocked.push(`${f}: unrecognised pin format`);
      else edits.set(f, out);
    } else if (CODE_EXT.has(ext)) {
      const out = text.split(item.old).join(item.now);
      if (oldRe.test(out)) blocked.push(`${f}: the old hash appears in a form that cannot be rewritten safely (upper-case?)`);
      else edits.set(f, out);
    } else {
      blocked.push(`${f}: names the old hash but is not a recognised pin (.sha256) or code file (${ext || 'no extension'})`);
    }
  }
  return { edits, blocked, notes };
}

const JS_EXT = new Set(['.js', '.mjs', '.cjs', '.jsx', '.ts', '.tsx']);
// What Vite tries for an extensionless import (its default resolve.extensions), and the same list for index files.
const VITE_EXT = ['.mjs', '.js', '.mts', '.ts', '.jsx', '.tsx', '.json'];
// After these keywords a "/" starts a regular expression, not a division.
const EXPR_KEYWORDS = new Set(['return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'throw', 'case', 'do', 'else', 'yield', 'await']);

/**
 * The module specifiers a JS/TS/JSX source imports: `import ... from "x"`, `export ... from "x"`, `import "x"` and `import("x")`.
 * One pass over the text that skips comments, strings, template literals (with ${} nested to any depth) and, as a best effort,
 * regular expression literals, so a "/*" inside a string or a "//" comment cannot hide a real import and an import written in a
 * comment is never counted. A quote that does not close on its line (an apostrophe in JSX text) is read as punctuation.
 */
export function importSpecifiers(src) {
  const toks = []; // { t: 'id' | 'num' | 'str' | 'tpl' | 're' | 'p', v }
  const holes = []; // one entry per open ${ ... }: the depth of { } inside it
  const n = src.length;
  let i = 0;
  const readTemplate = () => { // from just inside a ` (or just after a ${...}'s closing }): true when the template ended
    while (i < n) {
      if (src[i] === '\\') { i += 2; continue; }
      if (src[i] === '`') { i += 1; return true; }
      if (src[i] === '$' && src[i + 1] === '{') { i += 2; holes.push(0); return false; }
      i += 1;
    }
    return true;
  };
  const regexAllowed = () => {
    const p = toks[toks.length - 1];
    if (!p) return true;
    if (p.t === 'id') return EXPR_KEYWORDS.has(p.v);
    if (p.t === 'p') return p.v !== ')' && p.v !== ']' && p.v !== '<'; // after < it is a JSX closing tag (</p>), not a regex
    return false; // after a number, string, template or regex
  };
  while (i < n) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i += 1; continue; }
    if (c === '/' && src[i + 1] === '*') { const e = src.indexOf('*/', i + 2); i = e < 0 ? n : e + 2; continue; }
    if (c === '"' || c === "'") {
      let j = i + 1;
      let v = '';
      while (j < n && src[j] !== c && src[j] !== '\n') { if (src[j] === '\\') { v += src[j + 1] ?? ''; j += 2; } else { v += src[j]; j += 1; } }
      if (src[j] === c) { toks.push({ t: 'str', v }); i = j + 1; } else { toks.push({ t: 'p', v: c }); i += 1; }
      continue;
    }
    if (c === '`') {
      const at = i + 1;
      i += 1;
      const ended = readTemplate();
      const raw = src.slice(at, i - 1);
      toks.push(ended && !raw.includes('${') ? { t: 'str', v: raw } : { t: 'tpl' });
      continue;
    }
    if (c === '{') { if (holes.length) holes[holes.length - 1] += 1; toks.push({ t: 'p', v: c }); i += 1; continue; }
    if (c === '}') {
      if (holes.length && holes[holes.length - 1] === 0) { holes.pop(); i += 1; readTemplate(); continue; } // back inside the template
      if (holes.length) holes[holes.length - 1] -= 1;
      toks.push({ t: 'p', v: c }); i += 1; continue;
    }
    if (c === '/' && regexAllowed()) {
      let j = i + 1;
      let cls = false;
      while (j < n && src[j] !== '\n') {
        if (src[j] === '\\') { j += 2; continue; }
        if (src[j] === '[') cls = true;
        else if (src[j] === ']') cls = false;
        else if (src[j] === '/' && !cls) break;
        j += 1;
      }
      if (src[j] === '/') { j += 1; while (j < n && /[\w$]/.test(src[j])) j += 1; toks.push({ t: 're' }); i = j; continue; }
      // no closing / on this line: not a regex after all, read it as a division
    }
    if (/[A-Za-z_$\u0080-\uffff]/.test(c)) { let j = i + 1; while (j < n && /[\w$\u0080-\uffff]/.test(src[j])) j += 1; toks.push({ t: 'id', v: src.slice(i, j) }); i = j; continue; }
    if (/[0-9]/.test(c)) { let j = i + 1; while (j < n && /[\w.]/.test(src[j])) j += 1; toks.push({ t: 'num' }); i = j; continue; }
    if (/\s/.test(c)) { i += 1; continue; }
    toks.push({ t: 'p', v: c }); i += 1;
  }
  const specs = [];
  toks.forEach((k, x) => {
    if (k.t !== 'id' || toks[x - 1]?.v === '.') return; // obj.import / obj.from are not keywords
    const a = toks[x + 1];
    if ((k.v === 'from' || k.v === 'import') && a?.t === 'str') specs.push(a.v); // import/export ... from "x", import "x"
    else if (k.v === 'import' && a?.v === '(' && toks[x + 2]?.t === 'str') specs.push(toks[x + 2].v); // import("x")
  });
  return specs;
}

/** True when `p` is a file whose every path segment below `root` has exactly that letter case (macOS ignores case, Linux CI does not). */
function isExactFile(root, p) {
  if (!fs.existsSync(p) || !fs.statSync(p).isFile()) return false;
  const rel = path.relative(root, p);
  const parts = rel.startsWith('..') || path.isAbsolute(rel) ? [path.basename(p)] : rel.split(path.sep);
  let dir = rel.startsWith('..') || path.isAbsolute(rel) ? path.dirname(p) : root;
  for (const part of parts) {
    if (!fs.readdirSync(dir).includes(part)) return false;
    dir = path.join(dir, part);
  }
  return true;
}

/**
 * Relative imports in a new shared copy that this lab does not carry. A copy that imports a file the lab lacks would break
 * its build (TopMenu.jsx -> ./pageScroll.js, agent-run/rightDragScroll.js -> ../top-menu/pageScroll), and this tool never adds
 * files, so such a lab is BLOCKED: vendor the new file with the lab's sweep PR first. A specifier resolves the way Vite does:
 * as written, then with each of VITE_EXT, then as a folder's index file; a ?query (./x.svg?raw) is dropped first.
 */
function missingImports(lab, f, cur) {
  if (!JS_EXT.has(path.extname(f))) return [];
  const specs = importSpecifiers(cur.toString('utf8')).filter((s) => /^\.{1,2}\//.test(s));
  const base = path.dirname(path.join(lab, f));
  return [...new Set(specs)].filter((spec) => {
    const p = path.resolve(base, spec.replace(/\?.*$/, ''));
    return ![p, ...VITE_EXT.map((e) => p + e), ...VITE_EXT.map((e) => path.join(p, 'index' + e))].some((c) => isExactFile(lab, c));
  });
}

function processLab(name, lab, changed, opts) {
  const res = { lab: name, status: 'ok', updates: [], inSync: 0, diverged: [], blocked: [], notes: [], pins: [] };
  if (!fs.existsSync(path.join(lab, '.git'))) return { ...res, status: 'skipped: not checked out' };
  if (gitText(lab, 'status', '--porcelain', '--untracked-files=no').trim()) return { ...res, status: 'skipped: uncommitted changes' };
  const byName = new Map();
  for (const c of changed) byName.set(c.name, [...(byName.get(c.name) || []), c]);
  const tracked = gitText(lab, 'ls-files').split('\n').filter((f) => f && byName.has(path.basename(f)));
  const writes = new Map(); // file -> Buffer | string
  for (const f of tracked) {
    const have = sha(fs.readFileSync(path.join(lab, f)));
    const cands = byName.get(path.basename(f));
    const found = cands.find((c) => c.old === have || isEarlierVersion(c, have));
    const item = found && found.now !== have ? { ...found, old: have } : null;
    if (!item) {
      if (cands.some((c) => c.now === have)) res.inSync += 1;
      else res.diverged.push(f);
      continue;
    }
    const plan = planPins(lab, item, (pf) => (typeof writes.get(pf) === 'string' ? writes.get(pf) : fs.readFileSync(path.join(lab, pf), 'utf8')));
    res.notes.push(...plan.notes);
    if (plan.blocked.length) { res.blocked.push(...plan.blocked.map((b) => `${f} (${b})`)); continue; }
    const missing = missingImports(lab, f, item.cur);
    if (missing.length) { res.blocked.push(`${f} (the new copy imports ${missing.join(', ')}, which this lab does not carry: vendor it first)`); continue; }
    writes.set(f, item.cur);
    res.updates.push({ file: f, kind: path.extname(f).slice(1) || 'file', from: item.old.slice(0, 8), to: item.now.slice(0, 8) });
    for (const [pf, text] of plan.edits) {
      writes.set(pf, text);
      if (!res.pins.includes(pf)) res.pins.push(pf);
    }
  }
  if (res.blocked.length) { res.updates = []; res.pins = []; return res; } // one blocked file: nothing is written for this lab
  if (opts.apply) for (const [f, data] of writes) fs.writeFileSync(path.join(lab, f), data);
  return res;
}

function main() {
  let opts;
  try { opts = parseArgs(process.argv.slice(2)); } catch (e) { console.error(`${e.message}\n${USAGE}`); process.exit(2); }
  let changed;
  try { changed = changedSharedFiles(opts.shared, opts.since); } catch (e) { console.error(`cannot compare shared/ with ${opts.since}: ${e.message}`); process.exit(2); }
  const names = opts.labs.length ? opts.labs : fs.readdirSync(opts.root, { withFileTypes: true }).filter((e) => e.isDirectory() && !e.name.startsWith('.') && !e.name.endsWith('-wt')).map((e) => e.name).sort();
  const results = names.map((n) => processLab(n, path.join(opts.root, n), changed, opts));
  const total = { labs: results.length, updated: 0, files: {}, pinFiles: 0, skipped: 0, diverged: 0, blocked: 0 };
  for (const r of results) {
    if (r.status !== 'ok') total.skipped += 1;
    if (r.updates.length) total.updated += 1;
    for (const u of r.updates) total.files[u.kind] = (total.files[u.kind] || 0) + 1;
    total.pinFiles += r.pins.length;
    total.diverged += r.diverged.length;
    total.blocked += r.blocked.length;
  }
  if (opts.json) console.log(JSON.stringify({ since: opts.since, apply: opts.apply, changedShared: changed.map((c) => c.rel), total, results }, null, 2));
  else {
    console.log(`${opts.apply ? 'APPLY' : 'DRY RUN'}: ${changed.length} shared file(s) changed since ${opts.since}: ${changed.map((c) => c.rel).join(', ') || 'none'}`);
    for (const r of results) {
      if (r.status !== 'ok') { console.log(`  ${r.lab}: ${r.status}`); continue; }
      if (!r.updates.length && !r.diverged.length && !r.blocked.length) continue;
      console.log(`  ${r.lab}`);
      for (const u of r.updates) console.log(`    ${opts.apply ? 'updated' : 'would update'} ${u.file} (${u.from} -> ${u.to})`);
      for (const p of r.pins) console.log(`      pin ${p}`);
      for (const d of r.diverged) console.log(`    DIVERGED ${d} (neither the old nor the new shared copy; left alone)`);
      for (const b of r.blocked) console.log(`    BLOCKED ${b}`);
      for (const n of r.notes) console.log(`    note ${n}`);
    }
    console.log(`total: ${total.labs} labs, ${total.updated} with changes, ${total.skipped} skipped, files ${JSON.stringify(total.files)}, ${total.pinFiles} pin/constant files, ${total.diverged} diverged, ${total.blocked} blocked`);
  }
  // exitCode, not process.exit(): exiting right after a large write to a pipe truncates it at 64 KB
  process.exitCode = total.blocked ? 1 : 0;
}

// Run only as a command, so the tests can import importSpecifiers without starting a sweep.
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) main();
