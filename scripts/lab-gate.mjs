#!/usr/bin/env node
/**
 * lab-gate: every mechanical review check on one lab PR, so the builder fixes misses before `gh pr ready` and the
 * reviewer spends time only on judgement. Spec: docs/specs/2026-12-07-lab-gate.md (the contract).
 *
 *   node scripts/lab-gate.mjs --repo curtismu7/<repo> --pr <N> [--lab <folder>] [--lab-dir <checkout>] [--meta <dir>]
 *                             [--mode pre-ready|review] [--head <sha>] [--allow-closed] [--json] [--gh <cmd>]
 *
 * Head = the PR's headRefOid (or --head), base = its baseRefOid; diffs are base...head, commits base..head.
 * The lab is judged in a temp folder <tmp>/labs/<folder> (a blobless clone, or a detached worktree of --lab-dir) and
 * the meta checkers run from a detached worktree of this repo at origin/main (or --meta). Every temp worktree and clone
 * is removed at the end. It never writes to GitHub and never edits a checkout.
 *
 * Output: one line per check, `<ID> <PASS|FAIL|WARN|NOTE|UNVERIFIED> <title>: <reason> [locations]`. Locations are
 * file:line and the config key that matched, capped at 20 ("+N more"). Matched text from a PR body or a diff is NEVER
 * printed (it may hold a secret). Exit 0 no FAIL, 1 any FAIL, 2 usage or infrastructure error.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { PACKAGES, parseHistory, classifyBlob, analyseLab, trackedFiles } from './fleet-drift.mjs';
import { takeValue, assertLab, assertRef } from './lib/cli.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const CONFIG_FILE = path.join(HERE, 'lab-gate.config.json');
export const OWNER_NOREPLY = '49688644+curtismu7@users.noreply.github.com';
// GitHub's own committer on web merges and squash merges ("GitHub <noreply@github.com>"); never an author.
const GITHUB_WEB_FLOW = 'noreply@github.com';
const GH_ACCOUNT = 'curtismu7';
const CAP = 20;
const PRIVATE_PATHS = ['/Users/', '/private/var/', '/var/folders/', '/private/tmp/'];
const EMPTY_BLOB = 'e69de29bb2d1d6434b8b29ae775ad8c2e48c5391';
const TEST_FILE = /(^|\/)(__tests__|tests?|e2e)\/.*\.[cm]?[jt]sx?$|\.(test|spec)\.[cm]?[jt]sx?$/;
const RUNNER_CONFIG = /(^|\/)((vitest|vite|jest|playwright)\.config\.[cm]?[jt]s|\.mocharc[^/]*|package\.json)$/;
const RUNNER_EXCLUDE = /exclude|IgnorePatterns|testIgnore|skip-pattern/i;
const SKIP_ADDED = /\b(?:it|test|describe|suite)\.(?:skip|only|todo)\b|\bx(?:it|describe|test)\s*\(|[{,]\s*(?:skip|only|todo)\s*:\s*(?:true|['"`])/;
const KEEP_LIST = /(keep|allow|exclu|ignore|skip|except)/i;
const LIST_ENTRY = /^\s*['"`][^'"`]+['"`]\s*[:,\]]/;
const UUID = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi;
const IMPORT_ONLY = /ERR_MODULE_NOT_FOUND|cannot find (?:module|package)|import (?:error|fail)/i;
const ASSERTION_FAILURE = /\b(?:assert(?:ion|ed)?|expect(?:ed|ation)?)\b[^.\n;]*\b(?:fail(?:ed|ure)?|mismatch|differ(?:ed|ent)?)\b|\b(?:fail(?:ed|ure)?|mismatch|differ(?:ed|ent)?)\b[^.\n;]*\b(?:assert(?:ion|ed)?|expect(?:ed|ation)?)\b/i;

export const JUDGEMENT = [
  'Evidence truthfulness: every view and the chat say the same thing about the same run',
  'Real request correctness: the Real call, claims and mode notice are right (Real mutation is UNVERIFIED here)',
  'Scope and owner decisions: the PR does what its handoff asked and nothing else',
];

export class InfraError extends Error {}
const infra = (m) => new InfraError(m);

/** The real runners. Tests pass their own. Every gh and git call of lab-gate goes through these. */
export function makeDeps({ gh = 'gh', nodePath = process.execPath } = {}) {
  const opts = { encoding: 'utf8', maxBuffer: 1 << 29, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, GIT_OPTIONAL_LOCKS: '0', GIT_TERMINAL_PROMPT: '0' } };
  return {
    gh: (args) => execFileSync(gh, args, { ...opts, timeout: 120000 }),
    git: (cwd, ...args) => execFileSync('git', ['-c', 'core.quotePath=false', '-C', cwd, ...args], { ...opts, timeout: 600000 }),
    node: (args, cwd, captureDir) => {
      if (!captureDir) return spawnSync(nodePath, args, { cwd, encoding: 'utf8', maxBuffer: 1 << 29, timeout: 600000 });
      // A checker may call process.exit after a large console.log; a file, unlike a pipe, receives the complete JSON.
      const tag = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
      const stdout = path.join(captureDir, `${tag}.out`), stderr = path.join(captureDir, `${tag}.err`);
      const out = fs.openSync(stdout, 'w'), err = fs.openSync(stderr, 'w');
      try {
        const r = spawnSync(nodePath, args, { cwd, stdio: ['ignore', out, err], timeout: 600000 });
        return { ...r, stdout: fs.readFileSync(stdout, 'utf8'), stderr: fs.readFileSync(stderr, 'utf8') };
      } finally {
        fs.closeSync(out); fs.closeSync(err);
        fs.rmSync(stdout, { force: true }); fs.rmSync(stderr, { force: true });
      }
    },
    gitBase: process.env.LAB_GATE_GIT_BASE || 'https://github.com',
  };
}

// ---------------------------------------------------------------- small helpers
const short = (s) => String(s).slice(0, 8);
export function capped(locs) {
  return locs.length > CAP ? [...locs.slice(0, CAP), `+${locs.length - CAP} more`] : locs;
}
const check = (id, title, status, reason, locations = []) => ({ id, title, status, reason, locations: capped(locations) });
export function globRe(glob) {
  let re = '';
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === '*' && glob[i + 1] === '*') { if (glob[i + 2] === '/') { re += '(?:.*/)?'; i += 2; } else { re += '.*'; i++; } }
    else if (c === '*') re += '[^/]*';
    else re += c.replace(/[.+?^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${re}$`);
}
const gitBlobId = (buf) => crypto.createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const tryGit = (deps, cwd, ...a) => { try { return deps.git(cwd, ...a); } catch { return null; } };
const json = (text, what) => { try { return JSON.parse(text); } catch { throw infra(`${what}: unreadable answer`); } };

/** Parse a unified diff (git diff -M) into entries { from, to, added:[{line,text,ctx}], removed:[{line,text}] }. */
export function parseDiff(text) {
  const entries = [];
  let cur = null, oldLn = 0, newLn = 0, header = '', recent = [], inHunk = false;
  for (const line of text.split('\n')) {
    if (line.startsWith('diff --git ')) { cur = { from: null, to: null, added: [], removed: [] }; entries.push(cur); inHunk = false; continue; }
    if (!cur) continue;
    if (!inHunk && line.startsWith('--- ')) { cur.from = line === '--- /dev/null' ? null : line.slice(6); continue; }
    if (!inHunk && line.startsWith('+++ ')) { cur.to = line === '+++ /dev/null' ? null : line.slice(6); continue; }
    const h = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@ ?(.*)$/.exec(line);
    if (h) inHunk = true;
    if (h) { oldLn = Number(h[1]); newLn = Number(h[2]); header = h[3]; recent = []; continue; }
    if (line.startsWith('+')) { cur.added.push({ line: newLn++, text: line.slice(1), ctx: [header, ...recent].join('\n') }); recent.push(line.slice(1)); }
    else if (line.startsWith('-')) cur.removed.push({ line: oldLn++, text: line.slice(1) });
    else if (line.startsWith(' ')) { oldLn++; newLn++; recent.push(line.slice(1)); }
    if (recent.length > 6) recent.shift();
  }
  for (const e of entries) e.path = e.to || e.from;
  return entries.filter((e) => e.path);
}

/** `git diff --name-status -z -M` -> [{status, path, from}] */
function parseNameStatus(text) {
  const parts = text.split('\0').filter((p) => p !== '');
  const out = [];
  for (let i = 0; i < parts.length;) {
    const st = parts[i++];
    if (/^[RC]/.test(st)) { const from = parts[i++], to = parts[i++]; out.push({ status: st[0], from, path: to }); }
    else out.push({ status: st[0], from: null, path: parts[i++] });
  }
  return out;
}

function parseTree(text) {
  const out = [];
  for (const rec of text.split('\0')) {
    const m = /^\d+ blob (\S+)\t(.+)$/s.exec(rec);
    if (m) out.push({ blob: m[1], path: m[2] });
  }
  return out;
}

/** The attribution patterns, read from the meta repo's scripts/check-no-ai-attribution.sh (called, not copied). */
export function attributionPatterns(meta) {
  const file = path.join(meta, 'scripts', 'check-no-ai-attribution.sh');
  if (!fs.existsSync(file)) throw infra(`${file} not found in the meta checkout`);
  const sh = fs.readFileSync(file, 'utf8');
  const pick = (name) => { const m = new RegExp(`^${name}='([^']*)'`, 'm').exec(sh); if (!m) throw infra(`no ${name}= line in check-no-ai-attribution.sh`); return m[1].replace(/\[\[:space:\]\]/g, '\\s'); };
  return { pat: new RegExp(pick('pat'), 'i'), self: new RegExp(pick('self_coauthor'), 'i') };
}
const attributed = (text, p) => text.split('\n').filter((l) => !p.self.test(l)).some((l) => p.pat.test(l));

/** Lab folder for a repo, from the meta .gitmodules (path standalone/<folder>, url .../<repo>[.git]). */
export function folderFor(meta, repoName) {
  const file = path.join(meta, '.gitmodules');
  if (fs.existsSync(file)) {
    const text = fs.readFileSync(file, 'utf8');
    for (const block of text.split(/^\[submodule /m)) {
      const p = /^\s*path\s*=\s*standalone\/(\S+)\s*$/m.exec(block), u = /^\s*url\s*=\s*(\S+)\s*$/m.exec(block);
      if (p && u && u[1].replace(/\.git$/, '').replace(/\/$/, '').split('/').pop() === repoName) return p[1];
    }
  }
  return repoName;
}

export function parseArgs(argv) {
  const o = { mode: 'review', allowClosed: false, json: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') o.json = true;
    else if (a === '--allow-closed') o.allowClosed = true;
    else if (a === '--repo') { o.repo = takeValue(argv, i++, a); if (!/^[A-Za-z0-9-]+\/[A-Za-z0-9._-]+$/.test(o.repo)) throw new Error('--repo must be owner/name'); }
    else if (a === '--pr') { o.pr = takeValue(argv, i++, a); if (!/^[1-9]\d*$/.test(o.pr)) throw new Error('--pr must be a number'); }
    else if (a === '--lab') o.lab = assertLab(takeValue(argv, i++, a));
    else if (a === '--lab-dir') o.labDir = path.resolve(takeValue(argv, i++, a));
    else if (a === '--meta') o.meta = path.resolve(takeValue(argv, i++, a));
    else if (a === '--mode') { o.mode = takeValue(argv, i++, a); if (!['pre-ready', 'review'].includes(o.mode)) throw new Error('--mode is pre-ready or review'); }
    else if (a === '--head') { o.head = assertRef(takeValue(argv, i++, a), a).toLowerCase(); if (!/^[0-9a-f]{7,40}$/.test(o.head)) throw new Error('--head must be a commit sha'); }
    else if (a === '--gh') o.gh = takeValue(argv, i++, a);
    else throw new Error(`unknown option ${a}`);
  }
  if (!o.repo || !o.pr) throw new Error('--repo and --pr are required');
  return o;
}

// ---------------------------------------------------------------- the checks
function checkA(pr, o) {
  const T = 'PR state';
  if (pr.state !== 'OPEN') {
    const why = `state ${pr.state}${pr.mergedBy && pr.mergedBy.login ? `, merged by ${pr.mergedBy.login}` : ''}`;
    return o.allowClosed ? check('A', T, 'NOTE', `${why} (--allow-closed)`) : check('A', T, 'FAIL', why);
  }
  if (pr.isDraft) return check('A', T, 'NOTE', o.mode === 'pre-ready' ? 'draft (mark it ready when every FAIL is fixed)' : 'still a draft: drafts block the merge');
  return check('A', T, 'PASS', 'open');
}

function checkB(deps, o, head) {
  const T = 'Checks at head';
  const runs = [], st = [];
  for (const [suffix, target] of [['check-runs', runs], ['status', st]]) {
    for (let page = 1; ; page++) {
      const data = json(deps.gh(['api', `repos/${o.repo}/commits/${head}/${suffix}?per_page=100&page=${page}`]), suffix);
      const items = (suffix === 'check-runs' ? data.check_runs : data.statuses) || [];
      target.push(...items);
      if (items.length < 100) break;
    }
  }
  const latest = new Map();
  // The REST API returns statuses newest first; a later success supersedes an earlier failure for the same context.
  for (const s of st) if (!latest.has(s.context)) latest.set(s.context, { name: s.context, state: s.state === 'pending' ? 'PENDING' : s.state === 'success' ? 'SUCCESS' : 'FAILURE' });
  const all = [
    ...runs.map((r) => ({ name: r.name, state: r.status !== 'completed' ? 'PENDING' : String(r.conclusion || '').toUpperCase() })),
    ...latest.values(),
  ];
  if (!all.length) return check('B', T, 'FAIL', 'no check ran at this head');
  const bad = all.filter((c) => c.state !== 'PENDING' && !['SUCCESS', 'NEUTRAL', 'SKIPPED'].includes(c.state));
  const pending = all.filter((c) => c.state === 'PENDING');
  if (bad.length) return check('B', T, 'FAIL', `${bad.length} of ${all.length} checks not green`, bad.map((c) => `${c.name}: ${c.state}`));
  if (pending.length) return check('B', T, o.mode === 'pre-ready' ? 'WARN' : 'FAIL', `${pending.length} of ${all.length} checks still pending`, pending.map((c) => c.name));
  return check('B', T, 'PASS', `${all.length} checks green`);
}

function checkC(deps, o, pr, head) {
  const T = 'Behind main';
  const cmp = json(deps.gh(['api', `repos/${o.repo}/compare/${encodeURIComponent(pr.baseRefName)}...${head}`]), 'compare');
  const n = Number(cmp.behind_by || 0);
  return n ? check('C', T, 'WARN', `${pr.baseRefName} has ${n} commit(s) the head lacks: merge ${pr.baseRefName} in (never rebase)`) : check('C', T, 'PASS', `up to date with ${pr.baseRefName}`);
}

function checkD(deps, o, changed) {
  const T = 'Clash';
  const prs = json(deps.gh(['pr', 'list', '--repo', o.repo, '--state', 'open', '--limit', '100', '--json', 'number,files']), 'pr list');
  const mine = new Set(changed.map((c) => c.path));
  const locs = [];
  for (const p of prs) {
    if (String(p.number) === String(o.pr)) continue;
    for (const f of p.files || []) if (mine.has(f.path)) locs.push(`${f.path} (#${p.number})`);
  }
  const nums = new Set(locs.map((l) => /#(\d+)\)$/.exec(l)[1]));
  return locs.length ? check('D', T, 'WARN', `${nums.size} other open PR(s) touch ${locs.length} of the same files`, locs) : check('D', T, 'PASS', 'no other open PR touches these files');
}

function checkE(ctx) {
  const T = 'Identity and attribution';
  const { deps, lab, base, head, pr, cfg, attr } = ctx;
  const owner = new Set((cfg.ownerEmails || []).map((e) => e.toLowerCase()));
  const raw = deps.git(lab, 'log', '--format=%H%x00%ae%x00%ce%x00%B%x1e', `${base}..${head}`);
  const fails = [], warns = [];
  let n = 0;
  for (const rec of raw.split('\x1e')) {
    const [sha, ae, ce, body] = rec.replace(/^\n/, '').split('\0');
    if (!sha || !/^[0-9a-f]{40}$/.test(sha)) continue;
    n++;
    for (const [who, mail] of [['author', ae], ['committer', ce]]) {
      const m = String(mail).toLowerCase();
      if (m === OWNER_NOREPLY || (who === 'committer' && m === GITHUB_WEB_FLOW)) continue;
      if (owner.has(m)) warns.push(`${short(sha)} ${who}: ownerEmails`);
      else fails.push(`${short(sha)} ${who}: not the owner noreply address`);
    }
    if (attributed(body || '', attr)) fails.push(`${short(sha)} message: AI attribution`);
  }
  if (attributed(pr.body || '', attr)) fails.push('PR body: AI attribution');
  if (fails.length) return check('E', T, 'FAIL', `${fails.length} problem(s) in ${n} commit(s) and the PR body`, [...fails, ...warns]);
  if (warns.length) return check('E', T, 'WARN', `${warns.length} commit identity(ies) use an owner address that is not the noreply one: squash at merge with a clean message`, warns);
  return check('E', T, 'PASS', `${n} commit(s): owner noreply identity, no AI attribution`);
}

function checkF(ctx) {
  const T = 'Private paths';
  const locs = [];
  const hit = (t) => PRIVATE_PATHS.some((p) => t.includes(p));
  for (const e of ctx.diff) for (const a of e.added) if (hit(a.text)) locs.push(`${e.path}:${a.line}`);
  (ctx.pr.body || '').split('\n').forEach((l, i) => { if (hit(l)) locs.push(`PR body line ${i + 1}`); });
  return locs.length ? check('F', T, 'FAIL', `${locs.length} added line(s) or body line(s) hold a private local path`, locs) : check('F', T, 'PASS', 'no private local path in added lines or the body');
}

/** Index of the version current AT `floor` in a newest-first version list (the first one that is an ancestor of it). */
function floorIndex(ctx, versions, floor) {
  const v = versions || [];
  for (let i = 0; i < v.length; i++) if (ctx.isAncestor(v[i].commit, floor)) return i;
  return v.length - 1; // the file was added after the floor: every version counts
}

function checkG(ctx) {
  const T = 'Kit currency';
  const { cfg, metaIdx, folder, labEntries, changed, labFile } = ctx;
  const names = [...new Set([...Object.keys(PACKAGES), ...Object.keys(cfg.floors || {})])].filter((n) => !(cfg.parked || []).includes(n) && n !== 'brand');
  const packages = names.map((name) => {
    const def = PACKAGES[name] || { anchors: [] };
    return { name, single: def.single, anchors: def.anchors, files: trackedFiles(metaIdx.tree, name, def) };
  }).filter((p) => p.files.length);
  const { records, vendors } = analyseLab(folder, labEntries, packages, metaIdx.history);
  if (!vendors.length) return check('G', T, 'NOTE', 'not applicable: no vendored kit found');
  const fails = [], notes = [];
  for (const r of records) {
    if (r.status === 'MISSING' || r.status === 'CURRENT') continue;
    const rel = `shared/${PACKAGES[r.package] && PACKAGES[r.package].single ? PACKAGES[r.package].single : `${r.package}/${r.file}`}`;
    let matched = r;
    if (matched.status === 'DIVERGED' && r.file === 'hopDetail.mjs') {
      // The one known exception: a "// Vendored from ... @ <sha>" first line on the hop-detail copy.
      const text = labFile(r.path);
      if (text && /^\/\/ Vendored from /.test(text.toString('utf8'))) {
        const rest = text.subarray(text.indexOf(0x0a) + 1);
        const versions = metaIdx.history.get(rel) || [];
        matched = { ...r, ...classifyBlob(gitBlobId(rest), versions[0] && versions[0].blob, versions), header: true };
      }
    }
    if (matched.status === 'CURRENT') continue;
    if (matched.status === 'DIVERGED') { fails.push(`${r.path} (${r.package}: DIVERGED, matches no shared version)`); continue; }
    const floor = cfg.floors && cfg.floors[r.package];
    // Version indexes are not git generations: mixed-version kits and commits that change files in a group differ.
    const floorCommit = floor ? ctx.resolveFloor(floor) : null;
    const below = floorCommit && !ctx.isAncestor(floorCommit, matched.commit);
    const touched = changed.some((file) => {
      if (file.path === r.path) return true;
      const dir = path.posix.dirname(r.path);
      const paths = [file.path, file.from].filter(Boolean);
      // In a named kit folder every changed file, including a nested asset, belongs to that package.
      if (path.posix.basename(dir) === r.package) return paths.some((p) => p.startsWith(`${dir}/`));
      if (!paths.some((p) => path.posix.dirname(p) === dir)) return false;
      // Alternate kit locations (for example web/src/components) require a file belonging to that package.
      const pkg = packages.find((p) => p.name === r.package);
      return [file.path, file.from].filter(Boolean).some((p) => pkg.files.some((f) => f.name === path.posix.basename(p)));
    });
    if (below) fails.push(`${r.path} (${r.package}: BEHIND ${matched.behind}, older than floor ${short(floor)})`);
    else if (touched) fails.push(`${r.path} (${r.package}: BEHIND ${matched.behind}, and the PR touches this kit)`);
    else notes.push(`${r.path} (${r.package}: BEHIND ${matched.behind}, matches ${short(matched.commit)})`);
  }
  if (fails.length) return check('G', T, 'FAIL', `${fails.length} vendored file(s) stale or edited in ${vendors.length} kit(s)`, [...fails, ...notes]);
  if (notes.length) return check('G', T, 'NOTE', `${notes.length} vendored file(s) BEHIND but at or after their floor and untouched by the PR`, notes);
  return check('G', T, 'PASS', `${vendors.length} kit(s) current: ${vendors.join(', ')}`);
}

/** Resolve a pin line's name to lab files (shasum -c from the pin's directory, plus the known pin spellings). */
function pinTargets(pinPath, name, folder, labPaths) {
  const dir = path.posix.dirname(pinPath);
  const cands = [];
  if (name) {
    const n = name.replace(/^\*/, '').replace(/^\.\//, '');
    cands.push(path.posix.normalize(path.posix.join(dir, n)), n, n.replace(new RegExp(`^standalone/${folder}/`), ''));
    if (n.startsWith('shared/')) cands.push(path.posix.join(dir, path.posix.basename(n)));
    return [...new Set(cands)].filter((c) => labPaths.has(c)).slice(0, 1);
  }
  // Bare-hash pin: <X>.sha256 pins the file X (same folder first, then any file named X or X.<ext>).
  const x = path.posix.basename(pinPath).replace(/\.sha256$/, '');
  if (labPaths.has(path.posix.join(dir, x))) return [path.posix.join(dir, x)];
  return [...labPaths].filter((p) => { const b = path.posix.basename(p); return b === x || (b.startsWith(`${x}.`) && !b.endsWith('.sha256')); });
}
const pinLines = (text) => text.split('\n').map((l, i) => ({ i: i + 1, l: l.trim() })).filter((x) => x.l && !x.l.startsWith('#'));

function checkH(ctx) {
  const T = 'Pins';
  const { labEntries, folder, labFile, changed, deps, lab, mb } = ctx;
  const labPaths = new Set(labEntries.map((e) => e.path));
  const pins = labEntries.filter((e) => e.path.endsWith('.sha256') && !/(^|\/)node_modules\//.test(e.path));
  const changedPins = changed.filter((c) => c.path.endsWith('.sha256') || (c.from && c.from.endsWith('.sha256')));
  if (!pins.length && !changedPins.length) return check('H', T, 'NOTE', 'not applicable: the lab carries no *.sha256 pin');
  const fails = [], warns = [], unver = [];
  let verified = 0;
  for (const p of pins) {
    const text = labFile(p.path).toString('utf8');
    for (const { i, l } of pinLines(text)) {
      const m = /^([0-9a-f]{64})(?:\s+(.+))?$/i.exec(l);
      if (!m) { fails.push(`${p.path}:${i} (not a sha256 line)`); continue; }
      const targets = pinTargets(p.path, m[2] && m[2].trim(), folder, labPaths);
      if (!targets.length) { if (m[2]) fails.push(`${p.path}:${i} (named file not in the lab)`); else unver.push(`${p.path}:${i} (bare hash, no file found)`); continue; }
      if (targets.some((t) => sha256(labFile(t)) === m[1].toLowerCase())) verified++;
      else fails.push(`${p.path}:${i} (hash does not match ${targets.length > 1 ? 'any candidate file' : 'the file'})`);
    }
  }
  // A pin line removed against base (by name; a bare hash counts as one line).
  for (const c of changedPins) {
    const was = tryGit(deps, lab, 'show', `${mb}:${c.from || c.path}`);
    if (was === null) continue;
    const now = c.status === 'D' ? '' : (labPaths.has(c.path) ? labFile(c.path).toString('utf8') : '');
    const key = (x, index) => { const m = /^[0-9a-f]{64}(?:\s+(.+))?$/i.exec(x.l); return m ? m[2] ? `named:${m[2].trim()}` : `bare:${index}` : null; };
    for (const [index, x] of pinLines(was).entries()) {
      const k = key(x, index);
      const after = new Set(pinLines(now).map(key));
      if (k && !after.has(k)) warns.push(`${c.from || c.path}:${x.i} (pin line removed)`);
    }
  }
  fails.push(...unver);
  if (fails.length) return check('H', T, 'FAIL', `${fails.length} pin line(s) do not verify (${verified} verify)`, [...fails, ...warns]);
  if (warns.length) return check('H', T, 'WARN', `${warns.length} pin line(s) removed against base (${verified} verify)`, warns);
  return check('H', T, unver.length && !verified ? 'NOTE' : 'PASS', `${verified} pin line(s) verify${unver.length ? `, ${unver.length} bare hash(es) with no file to check` : ''}`, unver);
}

function checkI(ctx) {
  const T = 'Parked kits';
  const parked = ctx.cfg.parked || [];
  if (!parked.length) return check('I', T, 'PASS', 'no parked kit configured');
  const blobs = new Map();
  for (const [rel, versions] of ctx.metaIdx.history) {
    const pkg = parked.find((p) => rel.startsWith(`shared/${p}/`));
    if (pkg) for (const v of versions) if (v.blob !== EMPTY_BLOB) blobs.set(v.blob, pkg);
  }
  const byPath = new Map(ctx.labEntries.map((e) => [e.path, e.blob]));
  const locs = ctx.changed.filter((c) => ['A', 'C', 'R'].includes(c.status)).filter((c) => blobs.has(byPath.get(c.path))).map((c) => `${c.path} (${blobs.get(byPath.get(c.path))})`);
  return locs.length ? check('I', T, 'FAIL', `${locs.length} added file(s) are copies of a parked kit`, locs) : check('I', T, 'PASS', `no added file copies a parked kit (${parked.join(', ')})`);
}

function checkJ(ctx) {
  const T = 'Meta checkers';
  const { deps, meta, labsRoot, folder } = ctx;
  const fails = [], notes = [];
  const run = (script, args) => {
    const r = deps.node([path.join(meta, 'scripts', script), ...args], meta, path.dirname(labsRoot));
    if (r.error || r.status === null || r.status === undefined) { fails.push(`${script}: did not complete (exit ${r.status ?? 'spawn error'})`); return null; }
    try {
      const result = JSON.parse(r.stdout);
      if (r.status !== 0) fails.push(`${script}: exited ${r.status}; its JSON findings are reported below`);
      return result;
    } catch { fails.push(`${script}: no readable JSON result${r.stderr ? ' (checker diagnostics withheld)' : ''} (exit ${r.status})`); return null; }
  };
  const up = run('check-ui-patterns.mjs', ['--root', labsRoot, '--app', folder, '--json']);
  const upApps = up && Array.isArray(up.apps) && up.apps.filter((a) => a && a.name === folder);
  const upComplete = up && upApps.length === 1 && upApps[0].status === 'analysed' && Array.isArray(up.pages) && Array.isArray(up.errors) && up.summary && Number.isInteger(up.summary.failing) && up.summary.failing >= 0;
  if (up && !upComplete) fails.push('check-ui-patterns.mjs: incomplete result for the requested lab');
  if (upComplete) {
    const pages = up.pages;
    const bad = pages.filter((p) => p.enforced && !p.clean);
    for (const p of bad) fails.push(`ui-patterns ENFORCED FAIL ${typeof p.key === 'string' ? p.key : '(unknown page)'}: ${(Array.isArray(p.drift) ? p.drift : []).join(',')}`);
    if (!pages.length) notes.push('ui-patterns: no page found');
    const failures = up.summary.failing + up.errors.length;
    if (failures) fails.push(`ui-patterns: ${failures} enforced failure(s)/checker error(s) reported in its JSON result`);
  }
  const as = run('check-agent-standard.mjs', ['--meta', meta, '--enforce', '--root', labsRoot, '--lab', folder, '--json']);
  const requested = as && Array.isArray(as.results) && as.results.filter((r) => r && r.lab === folder);
  const asComplete = as && Array.isArray(as.results) && requested.length === 1 && (requested[0].skipped === 'no web/src (no web UI, or not checked out)' || (requested[0].criteria && typeof requested[0].criteria === 'object' && !Array.isArray(requested[0].criteria) && ['24', '25', '26', '27', '28', '29'].every((c) => requested[0].criteria[c] && ['PASS', 'FAIL', 'N/A', 'NOTE'].includes(requested[0].criteria[c].status) && Array.isArray(requested[0].criteria[c].rows) && requested[0].criteria[c].rows.every((row) => row && ['PASS', 'FAIL', 'N/A', 'NOTE'].includes(row.status)))));
  if (as && !asComplete) fails.push('check-agent-standard.mjs: incomplete result for the requested lab');
  if (asComplete) {
    for (const r of requested) {
      if (r.skipped) { notes.push('agent-standard: skipped (no web UI)'); continue; }
      for (const [c, v] of Object.entries(r.criteria)) {
        if (v.status === 'FAIL') fails.push(`agent-standard ${c}`);
        for (const row of v.rows) if (row.status === 'FAIL') fails.push(`agent-standard ${row.check || c}${row.where ? ` ${row.where}` : ''}`);
      }
    }
  }
  if (fails.length) return check('J', T, 'FAIL', `${fails.length} finding(s) from check-ui-patterns / check-agent-standard`, fails);
  if (!up || !as) return check('J', T, 'FAIL', 'a checker did not return a result', fails);
  return check('J', T, notes.length === 2 ? 'NOTE' : 'PASS', notes.length ? `no FAIL (${notes.join('; ')})` : 'check-ui-patterns and check-agent-standard --enforce: no FAIL', []);
}

function inHistoryPath(cfg, p) { return (cfg.historyPaths || []).some((g) => globRe(g).test(p)); }
const protectedRes = (cfg) => (cfg.protected || []).map((s, i) => ({ re: new RegExp(s, 'g'), key: `protected[${i}]` }));

function checkK(ctx) {
  const T = 'Brand';
  const { cfg, metaIdx, labEntries, diff, findRetired } = ctx;
  const fails = [];
  const brand = labEntries.filter((e) => /(^|\/)brand\/(airlineBrand\.js|airlineBrand\.test\.mjs|brand\.sha256)$/.test(e.path));
  const floor = cfg.floors && cfg.floors.brand;
  for (const e of brand) {
    const versions = metaIdx.history.get(`shared/brand/${path.posix.basename(e.path)}`) || [];
    const fi = floor ? floorIndex(ctx, versions, ctx.resolveFloor(floor)) : versions.length - 1;
    const ok = versions.slice(0, fi + 1).some((v) => v.blob === e.blob);
    if (!ok) fails.push(`${e.path} (not a shared/brand version at or after ${short(floor || 'any')})`);
  }
  const prot = protectedRes(cfg);
  const extra = (cfg.retiredExtra || []).map((s, i) => ({ re: new RegExp(s), key: `retiredExtra[${i}]` }));
  let scanned = 0;
  for (const e of diff) {
    if (inHistoryPath(cfg, e.path) || /(^|\/)brand\/airlineBrand(\.test)?\.m?js$/.test(e.path)) continue;
    for (const a of e.added) {
      scanned++;
      let t = a.text;
      for (const p of prot) t = t.replace(p.re, ' ');
      if (findRetired(t).length) fails.push(`${e.path}:${a.line} (RETIRED_AIRLINE_NAMES)`);
      else { const x = extra.find((r) => r.re.test(t)); if (x) fails.push(`${e.path}:${a.line} (${x.key})`); }
    }
  }
  if (fails.length) return check('K', T, 'FAIL', `${fails.length} brand file(s) or added line(s) fail`, fails);
  if (!brand.length) return check('K', T, 'NOTE', `not applicable: no brand files (retired-name scan of ${scanned} added line(s) clean)`);
  return check('K', T, 'PASS', `${brand.length} brand file(s) at or after ${short(floor || '')}; ${scanned} added line(s) clean`);
}

function checkL(ctx) {
  const T = 'Protected ids';
  const prot = protectedRes(ctx.cfg);
  const locs = [];
  for (const e of ctx.diff) {
    const added = e.added.map((a) => a.text).join('\n');
    for (const r of e.removed) {
      for (const p of prot) {
        const ids = [...r.text.matchAll(p.re)].map((m) => m[0]);
        if (ids.some((id) => !added.includes(id))) { locs.push(`${e.from || e.path}:${r.line} (${p.key})`); break; }
      }
    }
  }
  return locs.length ? check('L', T, 'FAIL', `${locs.length} removed line(s) drop a protected id the same file no longer keeps`, locs) : check('L', T, 'PASS', 'no protected id removed');
}

function checkM(ctx) {
  const T = 'Tests not weakened';
  const { changed, diff, deps, lab, mb, head } = ctx;
  const fails = [], warns = [];
  for (const c of changed) if ((c.status === 'D' || c.status === 'R') && TEST_FILE.test(c.from || c.path) && !(c.status === 'R' && TEST_FILE.test(c.path))) fails.push(`${c.from || c.path} (test file deleted or renamed out of the suite)`);
  const count = (t, re) => (t.match(re) || []).length;
  for (const e of diff) {
    const isTest = TEST_FILE.test(e.path);
    for (const a of e.added) {
      if (isTest && SKIP_ADDED.test(a.text)) fails.push(`${e.path}:${a.line} (.skip/.only/.todo added)`);
      else if (RUNNER_CONFIG.test(e.path) && RUNNER_EXCLUDE.test(a.text)) warns.push(`${e.path}:${a.line} (exclusion added to a test runner config)`);
      else if (isTest && LIST_ENTRY.test(a.text) && KEEP_LIST.test(a.ctx)) warns.push(`${e.path}:${a.line} (entry added to a keep/exclude list)`);
    }
  }
  for (const c of changed) {
    if (c.status === 'D' || c.status === 'A' || !TEST_FILE.test(c.path)) continue;
    const was = tryGit(deps, lab, 'show', `${mb}:${c.from || c.path}`), now = tryGit(deps, lab, 'show', `${head}:${c.path}`);
    if (was === null || now === null) continue;
    const TESTS = /\b(?:it|test)\s*\(/g, ASSERTS = /\bexpect\s*\(|\bassert\b/g;
    if (count(now, TESTS) < count(was, TESTS)) warns.push(`${c.path} (fewer it()/test() calls than base)`);
    if (count(now, ASSERTS) < count(was, ASSERTS)) warns.push(`${c.path} (fewer expect()/assert calls than base)`);
  }
  if (fails.length) return check('M', T, 'FAIL', `${fails.length} test weakening(s)`, [...fails, ...warns]);
  if (warns.length) return check('M', T, 'WARN', `${warns.length} possible test weakening(s)`, warns);
  return check('M', T, 'PASS', 'no test deleted, skipped or thinned');
}

function checkN(ctx) {
  const T = 'Dependencies';
  const { changed, labEntries, deps, lab, mb, head, cfg } = ctx;
  if (!labEntries.some((e) => path.posix.basename(e.path) === 'package.json')) return check('N', T, 'NOTE', 'not applicable: no package.json');
  const allow = cfg.allowDeps || {};
  const fields = ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies'];
  const locs = [];
  const all = (j) => { const m = new Map(); for (const f of fields) for (const [k, v] of Object.entries((j && j[f]) || {})) m.set(k, v); return m; };
  for (const c of changed) {
    if (path.posix.basename(c.path) !== 'package.json' || c.status === 'D') continue;
    let now, was = {};
    try { now = JSON.parse(deps.git(lab, 'show', `${head}:${c.path}`)); } catch { locs.push(`${c.path} (not valid JSON)`); continue; }
    const before = tryGit(deps, lab, 'show', `${mb}:${c.from || c.path}`);
    if (before) try { was = JSON.parse(before); } catch { /* treat as empty */ }
    const prev = all(was);
    for (const [name, spec] of all(now)) if (!prev.has(name) && allow[name] !== spec) locs.push(`${c.path} (new dependency not on allowDeps)`);
  }
  return locs.length ? check('N', T, 'FAIL', `${locs.length} new dependency(ies) not on the allow list`, locs) : check('N', T, 'PASS', 'no new dependency outside allowDeps');
}

/** The Self-check section of a body: { line, items:[{line,text}] } or null. */
export function selfCheck(body) {
  const lines = (body || '').split('\n');
  const at = lines.findIndex((l) => /^\s*(?:#{1,6}\s*|\*\*\s*)Self-check\b/i.test(l));
  if (at < 0) return null;
  const items = [];
  for (let i = at + 1; i < lines.length && !/^\s*#{1,6}\s/.test(lines[i]); i++) if (/^\s*(?:[-*+]|\d+[.)])\s+/.test(lines[i])) items.push({ line: i + 1, text: lines[i] });
  return { line: at + 1, items };
}

function checkO(ctx) {
  const T = 'PR body';
  const { pr, changed, cfg, deps, meta, lab } = ctx;
  const body = pr.body || '';
  const branch = pr.headRefName || '';
  const fails = [];
  const rules = [];
  if (/^feat\/agent-evidence/.test(branch) || changed.some((c) => /real/i.test(path.posix.basename(c.from || c.path)) || /real/i.test(path.posix.basename(c.path)))) {
    rules.push('Self-check, Doors, Real');
    const sc = selfCheck(body);
    if (!sc) fails.push('no Self-check heading');
    else {
      const numbered = sc.items.every((item, index) => new RegExp(`^\\s*(?:[-*+]\\s+)?(?:\\[[ xX]\\]\\s+)?${index + 1}[.)]\\s+`).test(item.text));
      if (sc.items.length < 5 || !numbered) fails.push(`Self-check needs items 1-5 in order (body line ${sc.line})`);
    }
    if (!/^\s*(?:[-*]\s*)?\**\s*Doors for the owner:/im.test(body)) fails.push('no "Doors for the owner:" line');
    if (!/^\s*(?:[-*]\s*)?\**Real:\**\s*(?:wired and stub-tested \(\d+ Real tests?\)|BLOCKED: \S)/im.test(body)) fails.push('no "Real: wired and stub-tested (<n> Real tests) | BLOCKED: <what>" line');
  }
  const brandFloor = (cfg.floors && cfg.floors.brand) || '';
  if (/^feat\/pingair-brand/.test(branch)) {
    rules.push('brand floor named');
    const shas = body.match(/\b[0-9a-f]{7,40}\b/g) || [];
    if (!brandFloor || !shas.some((s) => brandFloor.startsWith(s) || s.startsWith(brandFloor))) fails.push('the brand floor commit (floors.brand) is not named');
  }
  let named = 0;
  body.split('\n').forEach((l, i) => {
    for (const s of l.replace(UUID, ' ').match(/\b[0-9a-f]{7,40}\b/g) || []) {
      if (!/[0-9]/.test(s) || !/[a-f]/.test(s)) continue;
      named++;
      const ok = [meta, lab].some((d) => tryGit(deps, d, 'cat-file', '-e', `${s}^{commit}`) !== null);
      if (!ok) fails.push(`body line ${i + 1}: a named sha is in neither meta nor the lab`);
    }
  });
  if (named) rules.push(`${named} sha(s) exist`);
  if (fails.length) return check('O', T, 'FAIL', `${fails.length} missing or wrong item(s)`, fails);
  if (!rules.length) return check('O', T, 'NOTE', `not applicable: branch ${branch || '(none)'} needs no body section and names no sha`);
  return check('O', T, 'PASS', rules.join('; '));
}

function checkP(ctx) {
  const T = 'Real mutation';
  const sc = selfCheck(ctx.pr.body || '');
  const first = sc && sc.items[0];
  if (first && IMPORT_ONLY.test(first.text) && !ASSERTION_FAILURE.test(first.text)) return check('P', T, 'FAIL', `Self-check item 1 cites only an import error as proof (body line ${first.line})`);
  return check('P', T, 'UNVERIFIED', 'not run in v1: the reviewer checks each Real test fails with its Real branch removed');
}

// ---------------------------------------------------------------- the run
function prView(deps, o) {
  let out;
  try { out = deps.gh(['pr', 'view', o.pr, '--repo', o.repo, '--json', 'number,state,isDraft,mergedBy,baseRefOid,headRefOid,baseRefName,headRefName,body']); }
  catch { throw infra(`gh pr view ${o.pr} --repo ${o.repo} failed (PR not found or gh not signed in)`); }
  return json(out, 'gh pr view');
}

function metaIndex(deps, meta) {
  const tree = new Map();
  for (const e of parseTree(deps.git(meta, 'ls-tree', '-r', '-z', '--full-tree', 'HEAD', 'shared/'))) tree.set(e.path, e.blob);
  const history = parseHistory(deps.git(meta, 'log', '--no-renames', '--raw', '-r', '--no-abbrev', '--format=%x01%H%x09%cs', 'HEAD', '--', 'shared/'));
  return { tree, history };
}

async function loadRetired(meta) {
  const own = path.join(HERE, '..', 'shared', 'brand', 'airlineBrand.js');
  const file = fs.existsSync(path.join(meta, 'shared', 'brand', 'airlineBrand.js')) ? path.join(meta, 'shared', 'brand', 'airlineBrand.js') : own;
  return (await import(pathToFileURL(file).href)).findRetiredNames;
}

/** Run every check. Returns { header, checks, result, fails, warns }. Throws InfraError for exit 2. */
export async function runGate(o, deps, cfgIn) {
  const cfg = cfgIn || json(fs.readFileSync(CONFIG_FILE, 'utf8'), 'lab-gate.config.json');
  let login;
  try { login = deps.gh(['api', 'user', '--jq', '.login']).trim(); } catch { throw infra(`gh is not signed in: run gh auth switch --user ${GH_ACCOUNT}`); }
  if (login !== GH_ACCOUNT) throw infra(`gh account is ${login || '(none)'}, not ${GH_ACCOUNT}: run gh auth switch --user ${GH_ACCOUNT}`);
  const pr = prView(deps, o);
  if (!/^[0-9a-f]{40}$/.test(pr.headRefOid || '') || !/^[0-9a-f]{40}$/.test(pr.baseRefOid || '')) throw infra('gh pr view gave no head or base sha');
  let head = pr.headRefOid;
  if (o.head) {
    try { head = deps.gh(['api', `repos/${o.repo}/commits/${o.head}`, '--jq', '.sha']).trim(); } catch { throw infra(`--head ${o.head} not found in ${o.repo}`); }
    if (!/^[0-9a-f]{40}$/.test(head)) throw infra(`--head ${o.head} did not expand to a full commit sha`);
    if (o.head.length === 40 && head !== o.head) throw infra(`--head did not resolve to the requested commit`);
  }
  const base = pr.baseRefOid;
  const tmp = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'lab-gate-'));
  const cleanup = [];
  try {
    // meta: --meta as given, or a detached worktree of this repo at origin/main after a fetch
    let meta = o.meta;
    if (meta && tryGit(deps, meta, 'rev-parse', '--verify', 'HEAD') === null) throw infra('invalid --meta checkout');
    if (!meta) {
      meta = path.join(tmp, 'meta');
      try { deps.git(HERE, 'fetch', '-q', 'origin', 'main'); deps.git(HERE, 'worktree', 'add', '-q', '--detach', meta, 'origin/main'); }
      catch { throw infra('could not fetch origin/main or add the meta worktree'); }
      cleanup.push(() => deps.git(HERE, 'worktree', 'remove', '--force', meta));
    }
    const metaSha = deps.git(meta, 'rev-parse', 'HEAD').trim();
    const folder = o.lab || folderFor(meta, o.repo.split('/')[1]);
    const labsRoot = path.join(tmp, 'labs');
    const lab = path.join(labsRoot, folder);
    fs.mkdirSync(labsRoot, { recursive: true });
    const have = (dir, sha) => tryGit(deps, dir, 'cat-file', '-e', `${sha}^{commit}`) !== null;
    if (o.labDir) {
      for (const sha of [base, head]) if (!have(o.labDir, sha)) { try { deps.git(o.labDir, 'fetch', '-q', 'origin', sha); } catch { throw infra(`fetch of ${short(sha)} into --lab-dir failed`); } }
      if (o.head && pr.state === 'OPEN' && head !== pr.headRefOid) {
        try { deps.git(o.labDir, 'fetch', '-q', '--no-tags', 'origin', `+refs/pull/${o.pr}/head:refs/lab-gate/pr-${o.pr}-head`); } catch { throw infra('fetch of the open PR head into --lab-dir failed'); }
      }
      try { deps.git(o.labDir, 'worktree', 'add', '-q', '--detach', lab, head); } catch { throw infra('git worktree add of the PR head failed'); }
      cleanup.push(() => deps.git(o.labDir, 'worktree', 'remove', '--force', lab));
    } else {
      try {
        deps.git(labsRoot, 'clone', '-q', '--filter=blob:none', '--no-checkout', `${deps.gitBase}/${o.repo}.git`, folder);
        deps.git(lab, 'fetch', '-q', 'origin', `+refs/pull/${o.pr}/head:refs/remotes/origin/lab-gate-pr`);
        for (const sha of [base, head]) if (!have(lab, sha)) deps.git(lab, 'fetch', '-q', 'origin', sha);
        deps.git(lab, 'checkout', '-q', '--detach', head);
      } catch { throw infra(`clone or fetch of ${o.repo} failed`); }
    }
    if (o.head && head !== pr.headRefOid && pr.state === 'OPEN' && tryGit(deps, lab, 'merge-base', '--is-ancestor', head, pr.headRefOid) !== '') throw infra('--head must be the PR head or an earlier commit reachable from it');
    if (o.head && head !== pr.headRefOid && pr.state !== 'OPEN' && !o.allowClosed) throw infra('a historical --head on a closed PR requires --allow-closed');
    const mb = deps.git(lab, 'merge-base', base, head).trim();
    const ancestors = new Map();
    const floors = new Map();
    const ctx = {
      o, deps, cfg, pr, base, head, mb, meta, lab, labsRoot, folder,
      labFile: (rel) => { try { const target = path.resolve(lab, rel); if (target === lab || !target.startsWith(`${lab}${path.sep}`)) throw new Error('unsafe path'); return fs.readFileSync(target); } catch { return Buffer.alloc(0); } },
      attr: attributionPatterns(meta),
      metaIdx: metaIndex(deps, meta),
      findRetired: await loadRetired(meta),
      labEntries: parseTree(deps.git(lab, 'ls-tree', '-r', '-z', '--full-tree', head)),
      changed: parseNameStatus(deps.git(lab, 'diff', '--name-status', '-z', '-M', `${base}...${head}`)),
      diff: parseDiff(deps.git(lab, 'diff', '-M', '--unified=3', '--no-color', '--no-ext-diff', `${base}...${head}`)),
      resolveFloor: (f) => {
        if (!floors.has(f)) { const s = tryGit(deps, meta, 'rev-parse', '-q', '--verify', `${f}^{commit}`); if (!s) throw infra(`config floor ${f} is not a commit in the meta checkout`); floors.set(f, s.trim()); }
        return floors.get(f);
      },
      isAncestor: (a, b) => {
        const k = `${a} ${b}`;
        if (!ancestors.has(k)) ancestors.set(k, tryGit(deps, meta, 'merge-base', '--is-ancestor', a, b) !== null);
        return ancestors.get(k);
      },
    };
    const checks = [
      checkA(pr, o), checkB(deps, o, head), checkC(deps, o, pr, head), checkD(deps, o, ctx.changed),
      checkE(ctx), checkF(ctx), checkG(ctx), checkH(ctx), checkI(ctx), checkJ(ctx), checkK(ctx), checkL(ctx),
      checkM(ctx), checkN(ctx), checkO(ctx), checkP(ctx),
    ];
    const again = prView(deps, o);
    if (again.headRefOid !== pr.headRefOid) throw infra('head moved during the run, re-run');
    const fails = checks.filter((c) => c.status === 'FAIL').length, warns = checks.filter((c) => c.status === 'WARN').length;
    return { header: { repo: o.repo, pr: Number(o.pr), head, base, meta: metaSha, mode: o.mode, lab: folder }, checks, result: fails ? 'FAIL' : 'PASS', fails, warns };
  } finally {
    for (const f of cleanup.reverse()) { try { f(); } catch { /* best effort */ } }
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

export function formatText(r) {
  const h = r.header;
  const lines = [`lab-gate ${h.repo} #${h.pr} (${h.lab})`, `  head ${h.head}  base ${h.base}  meta ${h.meta}  mode ${h.mode}`, ''];
  for (const c of r.checks) lines.push(`${c.id} ${c.status} ${c.title}: ${c.reason}${c.locations.length ? ` [${c.locations.join('; ')}]` : ''}`);
  lines.push('', `lab-gate: ${r.result} (${r.fails} fail, ${r.warns} warn)`, 'JUDGEMENT LEFT TO THE REVIEWER:', ...JUDGEMENT.map((j) => `  - ${j}`));
  return lines.join('\n');
}

/** CLI entry. Returns the exit code; `log` gets stdout text, `err` stderr text. */
export async function main(argv, { deps, log = console.log, err = console.error, config } = {}) {
  let o;
  try { o = parseArgs(argv); } catch (e) { err(`lab-gate: ${e.message}`); return 2; }
  try {
    const r = await runGate(o, deps || makeDeps({ gh: o.gh }), config);
    if (o.json) log(JSON.stringify({ header: r.header, checks: r.checks.map(({ id, status, title, reason, locations }) => ({ id, status, title, reason, locations })), result: r.result }, null, 2));
    else log(formatText(r));
    return r.result === 'FAIL' ? 1 : 0;
  } catch (e) {
    err(`lab-gate: ${e instanceof InfraError ? e.message : `infrastructure error: ${e.message.split('\n')[0]}`}`);
    return 2;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).then((code) => { process.exitCode = code; });
}
