#!/usr/bin/env node
/**
 * Fleet drift report: which labs carry a stale or hand-edited copy of a shared package? REPORT-ONLY.
 *
 *   node scripts/fleet-drift.mjs [--root <dir>] [--shared-ref <ref>] [--lab <name>]... [--package <name>]...
 *                                [--fetch] [--prs] [--gh <cmd>] [--json] [--gate] [--repo <dir>]
 *
 * For every lab under --root (default standalone/ of this repo) it reads the lab's origin/main tree with ONE
 * `git ls-tree` (no checkout, no file reads) and compares each vendored copy of a shared file, by git blob id,
 * with shared/ of this repo at --shared-ref (default origin/main, falling back to HEAD):
 *
 *   CURRENT   the copy is identical to the shared file.
 *   BEHIND    identical to an OLDER version of the shared file (N versions behind; the shared commit it matches is shown).
 *   DIVERGED  identical to no version of the shared file: the lab edited it.
 *   MISSING   the lab vendors the package but this file is in none of its copies.
 *
 * Packages: story, agent-run, top-menu, mode-modal, evidence, json, diagram-kit, floating-dialog, th-bridge,
 * privilege-check, hop-detail, brand and shared/standalone-ui.css. --package <name> adds any other shared/<dir>.
 * Tracked files of a package: its top-level .js .jsx .mjs .css .json files, minus tests (*.test.*). A lab "vendors" a
 * package where it has a folder named like the package holding one of its files, or any folder holding one of the
 * package's anchor files (agent-run files live in web/src/components in some labs). Every copy is judged on its own, so a
 * stale second copy (server/src/story next to web/src/story) is not hidden by a current first one.
 *
 * Difference from the neighbouring tools: revendor-all.mjs only moves files changed since --since;
 * check-pins.sh accepts any historical version; shared/story/checkPin.mjs compares a lab only with its own pin.
 * This one compares every lab's origin/main with shared main and says how far behind it is.
 *
 *   --prs     also list each lab's open PRs (gh pr list --repo <owner>/<lab>) and mark, per BEHIND/DIVERGED file, the PRs that
 *             touch that path. gh missing or failing is a warning, never an error ("no PR known").
 *   --fetch   `git fetch origin` in each lab first (writes only remote-tracking refs in the lab's .git). Off by default.
 *   --root    the folder of lab checkouts. In a git worktree of this repo the submodules are empty, so point it at a
 *             checkout that has them (the labs are only read).
 *   --json    one JSON document: { sharedRef, summary, records, labs, skipped }.
 *   --gate    exit 1 when a BEHIND or DIVERGED file has no open PR touching it (implies --prs). Without --gate it exits
 *             0 whatever it finds (2 on a usage error).
 *
 * It never writes to a lab, never commits, never checks anything out. Cost: one git ls-tree per lab and one git log here.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFile, execFileSync } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { takeValue, assertLab, assertRef } from './lib/cli.mjs';

const execFileP = promisify(execFile);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TRACKED_EXT = new Set(['.js', '.jsx', '.mjs', '.css', '.json']);
const SKIP_DIRS = /(^|\/)(node_modules|dist|build|coverage|\.git)(\/|$)/;

/** Default packages. `anchors`: file names that mark a folder as a copy even when it is not named like the package. */
export const PACKAGES = {
  story: { anchors: ['StoryBar.jsx', 'StoryToggle.jsx', 'StoryPanel.jsx'] },
  'agent-run': { anchors: ['EvidenceColumn.jsx', 'AgentColumn.jsx', 'AgentRunLayout.jsx'] },
  'top-menu': { anchors: ['TopMenu.jsx', 'top-menu.css'] },
  'mode-modal': { anchors: ['ModeModal.jsx', 'mode-modal.css'] },
  evidence: { anchors: ['SequenceView.jsx', 'MovieReel.jsx', 'ActorCard.jsx'] },
  json: { anchors: ['JsonPane.jsx', 'JsonPane.css'] },
  'diagram-kit': { anchors: ['DiagramKit.jsx'] },
  'floating-dialog': { anchors: ['FloatingDialog.jsx'] },
  'th-bridge': { anchors: ['th-bridge.css'] },
  'privilege-check': { anchors: ['PrivilegeCheck.jsx'] },
  'hop-detail': { anchors: ['hopDetail.mjs'] },
  'standalone-ui': { single: 'standalone-ui.css', anchors: ['standalone-ui.css'] },
  brand: { anchors: ['airlineBrand.js'] },
  'chat-agent': { anchors: ['ChatPanel.jsx', 'chatAgent.js'] },
  recordings: { anchors: ['RecordingBadge.jsx', 'recording-badge.css'] },
  'run-observability': { anchors: ['RunObservability.jsx', 'run-observability.css'] },
  'gateway-trace': { anchors: ['GatewayTrace.jsx', 'gatewayTrace.js'] },
  'return-link': { anchors: ['ReturnLink.jsx', 'returnTargets.js'] },
  'help-dialog': { anchors: ['HelpDialog.jsx'] },
  'verify-mark': { anchors: ['VerifyMark.jsx', 'VerifyMark.css'] },
};

const GIT_ENV = { ...process.env, GIT_OPTIONAL_LOCKS: '0' };
const gitOut = (cwd, ...args) => execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 29, env: GIT_ENV });
const hasRef = (cwd, ref) => { try { execFileSync('git', ['-C', cwd, 'rev-parse', '-q', '--verify', ref], { stdio: 'ignore', env: GIT_ENV }); return true; } catch { return false; } };
const warn = (m) => process.stderr.write(`fleet-drift: ${m}\n`);

/** `git log --raw` text (commits marked \x01<sha>\t<date>) -> Map shared path -> [{blob, commit, date}] newest first. */
export function parseHistory(raw) {
  const out = new Map();
  let commit = null, date = null;
  for (const line of raw.split('\n')) {
    if (line.startsWith('\x01')) { [commit, date] = line.slice(1).split('\t'); continue; }
    const m = /^:\d+ \d+ \S+ (\S+) ([A-Z])\d*\t(.+)$/.exec(line);
    if (!m || m[2] === 'D' || /^0+$/.test(m[1])) continue;
    if (!out.has(m[3])) out.set(m[3], []);
    out.get(m[3]).push({ blob: m[1], commit, date });
  }
  return out;
}

/** Compare a lab blob with the shared blob and the file's history (newest first). */
export function classifyBlob(labBlob, sharedBlob, versions) {
  if (labBlob === sharedBlob) return { status: 'CURRENT' };
  // History blobs may be abbreviated or full; compare by prefix either way. Index 0 is the current version.
  const i = (versions || []).findIndex((v) => v.blob === labBlob || (v.blob.length < labBlob.length && labBlob.startsWith(v.blob)));
  if (i > 0) return { status: 'BEHIND', behind: i, commit: versions[i].commit, date: versions[i].date };
  return { status: 'DIVERGED' };
}

/** Tracked files of one package from a shared tree (Map path -> blob). */
function trackedFiles(sharedTree, name, def) {
  const files = [];
  if (def.single) {
    const rel = `shared/${def.single}`;
    if (sharedTree.has(rel)) files.push({ name: def.single, rel, blob: sharedTree.get(rel) });
    return files;
  }
  const prefix = `shared/${name}/`;
  for (const [rel, blob] of sharedTree) {
    if (!rel.startsWith(prefix)) continue;
    const base = rel.slice(prefix.length);
    if (base.includes('/') || /\.test\./.test(base) || !TRACKED_EXT.has(path.extname(base))) continue;
    files.push({ name: base, rel, blob });
  }
  return files.sort((a, b) => a.name.localeCompare(b.name));
}

/** Classify one lab. `entries`: [{path, blob}] of its tree. Returns records for every copy plus the packages it vendors. */
export function analyseLab(lab, entries, packages, history) {
  const byDir = new Map();
  for (const e of entries) {
    if (SKIP_DIRS.test(e.path)) continue;
    const dir = path.posix.dirname(e.path);
    if (!byDir.has(dir)) byDir.set(dir, new Map());
    byDir.get(dir).set(path.posix.basename(e.path), e.blob);
  }
  const records = [], vendors = [];
  for (const pkg of packages) {
    const names = new Set(pkg.files.map((f) => f.name));
    const present = new Set();
    let locations = 0;
    for (const [dir, files] of byDir) {
      const named = !pkg.single && path.posix.basename(dir) === pkg.name && [...files.keys()].some((n) => names.has(n));
      const anchored = pkg.anchors.some((a) => files.has(a));
      if (!named && !anchored) continue;
      locations++;
      for (const f of pkg.files) {
        if (!files.has(f.name)) continue;
        present.add(f.name);
        const c = classifyBlob(files.get(f.name), f.blob, history.get(f.rel));
        records.push({ lab, package: pkg.name, file: f.name, path: dir === '.' ? f.name : `${dir}/${f.name}`, ...c });
      }
    }
    if (!locations) continue;
    vendors.push(pkg.name);
    for (const f of pkg.files) if (!present.has(f.name)) records.push({ lab, package: pkg.name, file: f.name, path: null, status: 'MISSING' });
  }
  return { records, vendors };
}

const STATUSES = ['CURRENT', 'BEHIND', 'DIVERGED', 'MISSING'];
export function summarise(records, labs) {
  const by = new Map();
  for (const r of records) {
    if (!by.has(r.package)) by.set(r.package, { package: r.package, CURRENT: 0, BEHIND: 0, DIVERGED: 0, MISSING: 0, labSet: new Set() });
    const s = by.get(r.package);
    s[r.status]++; s.labSet.add(r.lab);
  }
  return [...by.values()].map(({ labSet, ...s }) => ({ package: s.package, labs: labSet.size, ...Object.fromEntries(STATUSES.map((k) => [k, s[k]])) }));
}

/** BEHIND/DIVERGED records that no open PR touches. `prsByLab`: Map lab -> [{number, files:[paths]}]. */
export function gateFailures(records, prsByLab) {
  return records.filter((r) => (r.status === 'BEHIND' || r.status === 'DIVERGED') && !(prsByLab.get(r.lab) || []).some((p) => p.files.includes(r.path)));
}

function labList(repo, root, only) {
  const fromModules = [];
  try {
    for (const line of gitOut(repo, 'config', '-f', '.gitmodules', '--get-regexp', '\\.path$').split('\n')) {
      const m = /\s(standalone\/(.+))$/.exec(line);
      if (m) fromModules.push(m[2]);
    }
  } catch { /* no .gitmodules */ }
  const dirs = fs.existsSync(root) ? fs.readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name) : [];
  const all = [...new Set([...dirs, ...fromModules])].filter((n) => !/-wt$/.test(n) && n !== 'old-files' && n !== 'node_modules').sort();
  return only.length ? all.filter((n) => only.includes(n)) : all;
}

function parseTree(text) {
  const out = [];
  for (const rec of text.split('\0')) {
    const m = /^\d+ blob (\S+)\t(.+)$/s.exec(rec);
    if (m) out.push({ blob: m[1], path: m[2] });
  }
  return out;
}
const repoSlug = (url) => { const m = /github\.com[:/]([^/]+\/[^/]+?)(?:\.git)?\/?$/.exec(url || ''); return m ? m[1] : null; };

async function openPrs(slug, gh) {
  const { stdout } = await execFileP(gh, ['pr', 'list', '--repo', slug, '--state', 'open', '--limit', '100', '--json', 'number,title,files'], { maxBuffer: 1 << 26, timeout: 60000 });
  return JSON.parse(stdout).map((p) => ({ number: p.number, title: p.title, files: (p.files || []).map((f) => f.path) }));
}
async function pool(items, n, fn) {
  const it = items[Symbol.iterator]();
  await Promise.all(Array.from({ length: n }, async () => { for (let x = it.next(); !x.done; x = it.next()) await fn(x.value); }));
}

/** Run the whole comparison. Options: repo, root, sharedRef, labs[], packages[], fetch, prs, gh. */
export async function collect(opts) {
  const repo = opts.repo || REPO, root = opts.root || path.join(repo, 'standalone');
  let sharedRef = opts.sharedRef || 'origin/main';
  if (!hasRef(repo, sharedRef)) { if (opts.sharedRef) throw new Error(`--shared-ref "${sharedRef}" not found in ${repo}`); sharedRef = 'HEAD'; }
  const sharedTree = new Map();
  for (const rec of gitOut(repo, 'ls-tree', '-r', '-z', '--full-tree', sharedRef, 'shared/').split('\0')) {
    const m = /^\d+ blob (\S+)\t(.+)$/s.exec(rec);
    if (m) sharedTree.set(m[2], m[1]);
  }
  const history = parseHistory(gitOut(repo, 'log', '--no-renames', '--raw', '-r', '--no-abbrev', '--format=%x01%H%x09%cs', sharedRef, '--', 'shared/'));
  const wanted = [...new Set([...(opts.packages && opts.packages.length ? opts.packages : Object.keys(PACKAGES))])];
  const packages = wanted.map((name) => {
    const def = PACKAGES[name] || { anchors: [] };
    return { name, single: def.single, anchors: def.anchors, files: trackedFiles(sharedTree, name, def) };
  }).filter((p) => p.files.length);

  const records = [], labs = [], skipped = [];
  const prsByLab = new Map();
  for (const name of labList(repo, root, opts.labs || [])) {
    const dir = path.join(root, name);
    if (!fs.existsSync(path.join(dir, '.git'))) { skipped.push({ lab: name, reason: 'not checked out' }); continue; }
    if (opts.fetch) { try { execFileSync('git', ['-C', dir, 'fetch', 'origin', '-q'], { stdio: 'ignore', timeout: 120000, env: GIT_ENV }); } catch { warn(`${name}: git fetch failed, using the ref as it is`); } }
    const ref = ['origin/main', 'origin/master'].find((r) => hasRef(dir, r));
    if (!ref) { skipped.push({ lab: name, reason: 'no origin/main (or origin/master) ref; run with --fetch' }); continue; }
    let url = '';
    try { url = gitOut(dir, 'config', '--get', 'remote.origin.url').trim(); } catch { /* no remote */ }
    const entries = parseTree(gitOut(dir, 'ls-tree', '-r', '-z', '--full-tree', ref));
    const res = analyseLab(name, entries, packages, history);
    records.push(...res.records);
    labs.push({ name, ref, repo: repoSlug(url), packages: res.vendors });
  }

  if (opts.prs) {
    const gh = opts.gh || 'gh';
    let failed = 0;
    await pool(labs.filter((l) => l.repo), 6, async (l) => {
      try { prsByLab.set(l.name, await openPrs(l.repo, gh)); } catch { failed++; }
    });
    if (failed) warn(`gh pr list failed for ${failed} lab(s) (gh missing or not signed in?); those labs count as "no PR known"`);
  }
  for (const r of records) if (opts.prs) r.prs = (prsByLab.get(r.lab) || []).filter((p) => r.path && p.files.includes(r.path)).map((p) => p.number);
  return { sharedRef, root, packages: packages.map((p) => ({ name: p.name, files: p.files.map((f) => f.name) })), summary: summarise(records, labs), records, labs, skipped, prsByLab };
}

export function formatReport(res) {
  const lines = [];
  const rows = [['package', 'labs', 'current', 'behind', 'diverged', 'missing']];
  for (const s of res.summary) rows.push([s.package, s.labs, s.CURRENT, s.BEHIND, s.DIVERGED, s.MISSING].map(String));
  const w = rows[0].map((_, i) => Math.max(...rows.map((r) => r[i].length)));
  lines.push(`Fleet drift: ${res.labs.length} labs read at origin/main against shared ${res.sharedRef} (copies counted per file)`, '');
  for (const r of rows) lines.push(r.map((c, i) => (i === 0 ? c.padEnd(w[i]) : c.padStart(w[i]))).join('  '));
  const group = new Map();
  for (const r of res.records) {
    if (r.status === 'CURRENT') continue;
    const k = `${r.lab}\t${r.package}`;
    if (!group.has(k)) group.set(k, []);
    group.get(k).push(r);
  }
  if (group.size) lines.push('', 'Drift by lab (BEHIND = an older shared version, DIVERGED = edited, MISSING = file absent):');
  for (const [k, rs] of group) {
    const [lab, pkg] = k.split('\t');
    const parts = [];
    for (const st of ['BEHIND', 'DIVERGED', 'MISSING']) {
      const of = rs.filter((r) => r.status === st);
      if (!of.length) continue;
      const items = of.map((r) => {
        const base = r.file + (r.path && path.posix.dirname(r.path) !== '.' && rs.some((o) => o !== r && o.file === r.file) ? ` @${path.posix.dirname(r.path)}` : '');
        return st === 'BEHIND' ? `${base} (${r.behind} behind, shared ${r.commit.slice(0, 7)})` : base;
      });
      parts.push(`${st} ${items.join(', ')}`);
    }
    const prs = [...new Set(rs.flatMap((r) => r.prs || []))];
    lines.push(`  ${lab} / ${pkg}: ${parts.join('; ')}${res.prsByLab && res.prsByLab.size ? (prs.length ? `  [PR ${prs.map((n) => '#' + n).join(' ')}]` : '  [no PR]') : ''}`);
  }
  if (res.skipped.length) lines.push('', `Skipped (${res.skipped.length}):`, ...res.skipped.map((s) => `  ${s.lab}: ${s.reason}`));
  const none = res.labs.filter((l) => !l.packages.length).length;
  if (none) lines.push('', `${none} labs vendor none of these packages.`);
  return lines.join('\n');
}

export function parseArgs(argv) {
  const o = { labs: [], packages: [], fetch: false, prs: false, json: false, gate: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') o.json = true;
    else if (a === '--fetch') o.fetch = true;
    else if (a === '--prs') o.prs = true;
    else if (a === '--gate') { o.gate = true; o.prs = true; }
    else if (a === '--lab') o.labs.push(assertLab(takeValue(argv, i++, a)));
    else if (a === '--package') o.packages.push(assertLab(takeValue(argv, i++, a)));
    else if (a === '--shared-ref') o.sharedRef = assertRef(takeValue(argv, i++, a), a);
    else if (a === '--root') o.root = path.resolve(takeValue(argv, i++, a));
    else if (a === '--repo') o.repo = path.resolve(takeValue(argv, i++, a));
    else if (a === '--gh') o.gh = takeValue(argv, i++, a);
    else throw new Error(`unknown option ${a}`);
  }
  return o;
}

async function main() {
  let o;
  try { o = parseArgs(process.argv.slice(2)); } catch (e) { console.error(`fleet-drift: ${e.message}`); process.exit(2); }
  const res = await collect(o);
  const fails = o.gate ? gateFailures(res.records, res.prsByLab) : [];
  if (o.json) {
    const { prsByLab, ...rest } = res;
    console.log(JSON.stringify({ ...rest, gateFailures: o.gate ? fails.length : undefined }, null, 2));
  } else {
    console.log(formatReport(res));
    if (o.gate) console.log(`\nGate: ${fails.length} BEHIND/DIVERGED file(s) with no open PR touching them.`);
  }
  process.exitCode = fails.length ? 1 : 0; // not process.exit(): it truncates piped output at 64 KB
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(`fleet-drift: ${e.message}`); process.exit(2); });
