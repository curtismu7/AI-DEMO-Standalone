#!/usr/bin/env node
/**
 * Roll a shared-file change (a palette token, a shared component) out to the labs, one PR per lab, then pin the labs
 * in the meta repo. It drives scripts/revendor-all.mjs. See "Rolling out a shared change" below for the command order.
 *
 *   node scripts/rollout-palette.mjs --since <ref> --shared-pr <url> [--lab <name>]... [--exclude <name>]... [--batch N] [--yes] [--merge]
 *        [--merge-meta] [--continue] [--work-dir <dir>] [--root <dir>] [--meta <dir>] [--branch <name>] [--run-id <id>]
 *        [--owner <github-user>] [--expect-checks N] [--expect-check <name>]... [--accept-notes] [--allow-unmerged-shared]
 *
 * --merge and --merge-meta REFUSE to run unless you name the required checks: --expect-check <name> (repeatable) and/or
 * --expect-checks N (N >= 1). Only checks that PASS count (a skipped check never satisfies one); the checks seen are
 * printed. Name them for the first real run (look at one lab's PR first), otherwise a lab whose CI never started could be
 * merged on a partial set.
 *
 * Per lab: (1) an isolated git worktree of the lab on a new branch from origin/main, under --work-dir (default
 * $TMPDIR/rollout-<run-id>/); the lab's own checkout is never touched. (2) revendor-all --apply there, then the lab's own
 * scripts/check-ui-standard.sh when present. (3) commit, plain message, no attribution. (4) push the branch. (5) open
 * a PR with gh, templated body. (6) poll `gh pr checks`; squash-merge ONLY with --merge, every check green and the PR
 * mergeable. (7) in a meta-repo worktree, point each merged lab's submodule entry at its merged commit and open ONE
 * meta PR (merged only with --merge-meta and green checks).
 *
 * Before any --yes: --shared must be a clean checkout whose shared/ equals origin/main, and --shared-pr must be MERGED
 * (without --shared-pr, --yes needs --allow-unmerged-shared). Every lab and the meta repo must belong to --owner
 * (default curtismu7): both the fetch and the push URL must be github.com URLs of that owner (ssh host aliases and
 * other hosts are refused, because the owner cannot be told). A merge needs two identical green CI polls (and --expect-checks / --expect-check when given),
 * a mergeable PR, and is pinned to the commit that was checked (--match-head-commit). The branch, the meta branch and
 * the work dir are stable per run (--run-id, default the short sha of --since), so a rerun or a later batch resumes.
 *
 * Resumable: every step is idempotent. A crash after a commit, a push or a PR create is picked up on the next run (the
 * existing commit is reused, an existing PR for the branch is adopted). 'nochange' labs are terminal and never take
 * batch slots. A lab worktree is only reused if it really is a worktree of that lab on the expected branch.
 *
 * Safety: DRY RUN is the default: it prints the plan and makes no network call, no gh call and no git write. Push and
 * PR need --yes; merge needs --merge in addition. Refuses unless `gh auth status` shows curtismu7 active (it never
 * switches accounts: run `gh auth switch --user curtismu7`). Never force-pushes, never deletes a remote branch, never
 * merges red or pending CI. --batch N limits labs per run (default 5). A state file in the work dir makes reruns
 * resumable and idempotent. One lab failing does not stop the others; the first red CI stops the batch unless
 * --continue. Exit 0 all fine, 1 a lab failed or CI red, 2 usage or refused.
 *
 * Rolling out a shared change ("I changed --control-bg, roll it out"):
 *   1. Merge the shared PR in AI-DEMO-Standalone (the labs' CI downloads the sheet from its main). Note SINCE = the
 *      commit on main just BEFORE that merge (git rev-parse <merge-sha>^).
 *   2. node scripts/rollout-palette.mjs --since $SINCE --shared-pr <url>                 # dry run: read the plan
 *   3. gh auth status | grep -A1 curtismu7                                                # must be the active account
 *   4. node scripts/rollout-palette.mjs --since $SINCE --shared-pr <url> --yes            # push + PRs, 5 labs
 *   5. node scripts/rollout-palette.mjs --since $SINCE --shared-pr <url> --yes --merge    # merge the green ones, pin
 *   6. repeat 4 and 5 until the dry run lists no labs; then review and merge the meta PR (or add --merge-meta).
 *   7. node scripts/colour-census.mjs --from-shelf --lab <names>                          # confirm in a browser
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { takeValue, assertLab, assertRef, assertBranch } from './lib/cli.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HERE = path.dirname(fileURLToPath(import.meta.url));
const STEPS = ['planned', 'worktree', 'applied', 'committed', 'pushed', 'pr', 'merged', 'pinned'];
const NO_ATTRIBUTION = /generated with|co-authored-by/i;
const USAGE = 'usage: node scripts/rollout-palette.mjs --since <ref> [--shared-pr <url>] [--lab <name>]... [--exclude <name>]... [--batch N] [--yes] [--merge] [--merge-meta] [--continue] [--run-id <id>] [--owner <user>] [--expect-checks N] [--expect-check <name>]... [--accept-notes] [--allow-unmerged-shared]';
const rank = (s) => STEPS.indexOf(s);
const terminal = (s) => s === 'pinned' || s === 'nochange'; // nothing left to do for this lab

const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...opts });
const git = (cwd, ...args) => run('git', ['-C', cwd, ...args]);
const gitOk = (cwd, ...args) => { try { git(cwd, ...args); return true; } catch { return false; } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pollMs = () => Number(process.env.ROLLOUT_POLL_MS || 30000);
const oneLine = (e) => String(e.message).split('\n')[0];

export function ciState(checks) {
  if (!Array.isArray(checks) || !checks.length) return 'pending'; // no checks reported yet: never merge on silence
  const b = checks.map((c) => c.bucket);
  if (b.some((x) => x === 'fail' || x === 'cancel')) return 'red';
  if (b.some((x) => x === 'pending')) return 'pending';
  return b.every((x) => x === 'pass' || x === 'skipping') && b.includes('pass') ? 'green' : 'pending';
}

const GITHUB_URL = [
  /^https?:\/\/(?:[^@/]+@)?github\.com(?::\d+)?\/([^/]+)\/([^/]+?)(?:\.git)?\/?$/i, // https://github.com/o/r(.git), with user@ or :port
  /^(?:ssh:\/\/)?(?:[^@/]+@)?github\.com[:/](?:\d+\/)?([^/]+)\/([^/]+?)(?:\.git)?\/?$/i, // git@github.com:o/r, ssh://git@github.com:22/o/r
];

/**
 * owner/name of a github.com remote URL. It THROWS for anything else (an ssh host alias, another host, a file URL): the
 * owner cannot be told from such a URL, so nothing is assumed. Test-only: with PALETTE_ALLOW_LOCAL_REMOTES=1 a plain
 * local path is read as `${owner}/<name>`.
 */
export function repoSlug(url, owner = 'curtismu7') {
  const u = url.trim();
  for (const re of GITHUB_URL) { const m = u.match(re); if (m) return `${m[1]}/${m[2]}`; }
  if (process.env.PALETTE_ALLOW_LOCAL_REMOTES === '1' && path.isAbsolute(u)) return `${owner}/${path.basename(u).replace(/\.git$/, '')}`;
  throw new Error(`cannot tell who owns the remote "${u}": it is not a github.com URL (an ssh host alias or another host is refused too)`);
}

/** Refuse a repo that is not owned by the expected account (letter case does not matter on GitHub). */
export function assertOwner(slug, owner, what) {
  if (slug.split('/')[0].toLowerCase() !== owner.toLowerCase()) throw new Error(`${what} belongs to ${slug.split('/')[0]}, not ${owner} (${slug}); refusing to push, open or merge anything for it`);
}

/** The slug of `origin` in `dir`, after checking BOTH its fetch and its push URL belong to `owner`. */
function remoteSlug(dir, owner, what) {
  const urls = [...new Set([git(dir, 'remote', 'get-url', 'origin').trim(), git(dir, 'remote', 'get-url', '--push', 'origin').trim()])];
  const slugs = urls.map((u) => repoSlug(u, owner));
  for (const sl of slugs) assertOwner(sl, owner, what);
  return slugs[0];
}

function parseArgs(argv) {
  const o = { since: null, sharedPr: null, labs: [], exclude: [], batch: 5, yes: false, merge: false, mergeMeta: false, cont: false, acceptNotes: false, allowUnmergedShared: false,
    workDir: null, root: path.join(REPO, 'standalone'), meta: REPO, shared: path.join(REPO, 'shared'), branch: null, owner: 'curtismu7', census: null, maxPolls: 40,
    runId: null, expectChecks: null, expectNames: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    const val = () => { const v = takeValue(argv, i, a); i += 1; return v; };
    if (a === '--yes') o.yes = true;
    else if (a === '--merge') o.merge = true;
    else if (a === '--merge-meta') o.mergeMeta = true;
    else if (a === '--continue') o.cont = true;
    else if (a === '--accept-notes') o.acceptNotes = true;
    else if (a === '--allow-unmerged-shared') o.allowUnmergedShared = true;
    else if (a === '--since') o.since = assertRef(val(), a);
    else if (a === '--shared-pr') o.sharedPr = val();
    else if (a === '--lab') o.labs.push(assertLab(val()));
    else if (a === '--exclude') o.exclude.push(assertLab(val()));
    else if (a === '--batch') o.batch = Number(val());
    else if (a === '--work-dir') o.workDir = path.resolve(val());
    else if (a === '--root') o.root = path.resolve(val());
    else if (a === '--meta') o.meta = path.resolve(val());
    else if (a === '--shared') o.shared = path.resolve(val());
    else if (a === '--branch') o.branch = assertBranch(val());
    else if (a === '--owner') o.owner = val();
    else if (a === '--census-line') o.census = val();
    else if (a === '--max-polls') o.maxPolls = Number(val());
    else if (a === '--run-id') o.runId = assertLab(val());
    else if (a === '--expect-checks') o.expectChecks = Number(val());
    else if (a === '--expect-check') o.expectNames.push(val());
    else throw new Error(`unknown option ${a}`);
  }
  if (!o.since) throw new Error('--since <ref> is required: the meta ref from just before the shared change');
  if (!(o.batch >= 1)) throw new Error('--batch must be a positive number');
  if (o.expectChecks !== null && !(o.expectChecks >= 1)) throw new Error('--expect-checks must be 1 or more');
  if (o.merge && !o.yes) throw new Error('--merge needs --yes');
  if (o.mergeMeta && !o.yes) throw new Error('--merge-meta needs --yes');
  if ((o.merge || o.mergeMeta) && o.expectChecks === null && !o.expectNames.length) throw new Error('--merge and --merge-meta need the required checks named: --expect-check <name> (repeatable) and/or --expect-checks N (N >= 1)');
  if (o.sharedPr) {
    const m = o.sharedPr.match(/^https:\/\/github\.com\/([^/]+)\/AI-DEMO-Standalone\/pull\/\d+$/);
    if (!m || m[1].toLowerCase() !== o.owner.toLowerCase()) throw new Error(`--shared-pr must be https://github.com/${o.owner}/AI-DEMO-Standalone/pull/<n>`);
  }
  return o;
}

/** A stable id for this rollout: --run-id, else the short sha of --since (never the date, which changes at midnight). */
function runIdOf(o) {
  if (o.runId) return o.runId;
  try { return git(o.meta, 'rev-parse', '--short=12', '--verify', '--end-of-options', `${o.since}^{commit}`).trim(); } catch { return o.since.replace(/[^A-Za-z0-9.-]/g, '-'); }
}

/** Refuse unless the ACTIVE gh account is curtismu7: `gh api user` says who is really authenticated; the status text is the fallback. */
function checkGhAccount() {
  let who = '';
  try { who = run('gh', ['api', 'user', '-q', '.login']).trim(); } catch { /* fall back to the status text */ }
  if (!who) {
    let out;
    try { out = run('gh', ['auth', 'status']); } catch (e) { out = `${e.stdout || ''}${e.stderr || ''}`; }
    const block = out.split(/(?=Logged in to)/).find((b) => /Active account:\s*true/.test(b));
    who = (block && (block.match(/account\s+(\S+)/) || [])[1]) || '';
  }
  if (who !== 'curtismu7') throw Object.assign(new Error(`gh's active account is ${who || 'unknown'}, not curtismu7. Run: gh auth switch --user curtismu7`), { refused: true });
}

/** Problems with the shared checkout that would make a rollout copy the wrong content. */
function sharedProblems(o, fetch) {
  const p = [];
  if (fetch) { try { git(o.shared, 'fetch', 'origin', 'main'); } catch { p.push('cannot fetch origin/main for the shared checkout'); } }
  try { if (git(o.shared, 'status', '--porcelain', '--untracked-files=all', '--', '.').trim()) p.push('shared/ has uncommitted or untracked changes'); } catch { p.push('shared/ is not a git checkout'); }
  try { git(o.shared, 'diff', '--quiet', 'origin/main', '--', '.'); } catch { p.push('shared/ differs from origin/main (the rollout must copy exactly what main has)'); }
  if (!gitOk(o.shared, 'merge-base', '--is-ancestor', o.since, 'origin/main')) p.push(`--since ${o.since} is not an ancestor of origin/main`);
  return p;
}

const readState = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : { labs: {}, meta: { n: 1 } });
const saveState = (f, s) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, `${JSON.stringify(s, null, 2)}\n`); };

/** realpath of a path that may not exist yet: the nearest existing ancestor, resolved, plus the rest. */
function realish(p) {
  let q = path.resolve(p); const tail = [];
  while (!fs.existsSync(q)) { tail.unshift(path.basename(q)); q = path.dirname(q); }
  return path.join(fs.realpathSync(q), ...tail);
}
const isInside = (child, parent) => { const r = path.relative(realish(parent), realish(child)); return r === '' || (!r.startsWith('..') && !path.isAbsolute(r)); };

/** revendor-all as a subprocess; returns { code, json }. */
function revendor(o, root, labs, apply) {
  const args = [path.join(HERE, 'revendor-all.mjs'), '--root', root, '--shared', o.shared, '--since', o.since, '--json', ...(apply ? ['--apply'] : []), ...labs.flatMap((l) => ['--lab', l])];
  const r = spawnSync('node', args, { encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.status === 2 || !r.stdout.trim()) throw new Error(`revendor-all failed (exit ${r.status}): ${(r.stderr || '').trim().split('\n').slice(-4).join(' | ')}`);
  return { code: r.status, json: JSON.parse(r.stdout) };
}

/** Labs whose CI reads the canonical sheet from a long-merged branch (chore/header-brand-base-size, 65 labs) go red the moment they are re-vendored:
 * that branch still holds the old sheet. Point the one URL at main, in workflow files only. Returns the repo-relative files changed. */
const STALE_CANONICAL_REF = /(raw\.githubusercontent\.com\/[^/\s]+\/AI-DEMO-Standalone\/)chore\/header-brand-base-size(\/shared\/)/g;
function repointCanonicalRef(wt) {
  const dir = path.join(wt, '.github', 'workflows');
  if (!fs.existsSync(dir)) return [];
  const changed = [];
  for (const f of fs.readdirSync(dir).filter((n) => /\.ya?ml$/.test(n))) {
    const file = path.join(dir, f);
    if (!fs.lstatSync(file).isFile()) continue;
    const text = fs.readFileSync(file, 'utf8');
    const next = text.replace(STALE_CANONICAL_REF, '$1main$2');
    if (next !== text) { fs.writeFileSync(file, next); changed.push(path.posix.join('.github/workflows', f)); }
  }
  return changed;
}

function prBody(o, summary) {
  return [
    '## What changed',
    `Byte-identical re-vendor of shared files from AI-DEMO-Standalone, pins updated: ${summary.files.map((f) => `\`${f}\``).join(', ')}.`,
    '',
    ...(summary.workflow && summary.workflow.length ? ['', `CI fix: ${summary.workflow.map((f) => `\`${f}\``).join(', ')} read the canonical stylesheet from the branch \`chore/header-brand-base-size\` (fully merged, 210 commits behind main, still holding the old sheet), so the check would fail on any re-vendored copy. It now reads from \`main\`.`] : []),
    '',
    '## Checks',
    `- scripts/check-ui-standard.sh against the shared copy: ${summary.check}`,
    `- ${o.census || 'colour census: run after merge (scripts/colour-census.mjs)'}`,
    '',
    '## Merge order',
    `Merge after the shared PR: ${o.sharedPr || '(link missing)'}. This lab's CI downloads the shared stylesheet from the meta repo's main.`,
  ].join('\n');
}

const snapshotKey = (checks) => checks.map((c) => `${c.name}:${c.bucket}`).sort().join('|');
/** The expected checks are present AND passed: a skipped or pending check never satisfies one. */
const hasExpected = (checks, o) => {
  const passed = checks.filter((c) => c.bucket === 'pass');
  return (!o.expectChecks || passed.length >= o.expectChecks) && o.expectNames.every((n) => passed.some((c) => c.name === n));
};

/**
 * CI state of a PR. When merging, 'green' needs two consecutive identical green polls with the expected checks passed
 * (a workflow that registers late must not be mistaken for green); red returns at once; otherwise 'pending'. The checks
 * seen are printed. Without --merge it is a single report-only snapshot.
 */
async function waitForCi(url, o) {
  let prev = null; let shown = null;
  for (let i = 0; i < o.maxPolls; i += 1) {
    let checks;
    try { checks = JSON.parse(run('gh', ['pr', 'checks', url, '--json', 'name,bucket']) || '[]'); } catch (e) { try { checks = JSON.parse(e.stdout || '[]'); } catch { checks = []; } }
    const key = snapshotKey(checks);
    if (o.merge && key !== shown) { shown = key; console.log(`  checks seen for ${url}: ${checks.map((c) => `${c.name}=${c.bucket}`).join(', ') || '(none yet)'}`); }
    let state = ciState(checks);
    if (state === 'green' && !hasExpected(checks, o)) state = 'pending';
    if (state === 'red') return 'red';
    if (!o.merge) return state;
    if (state === 'green') { if (key === prev) return 'green'; prev = key; } else prev = null;
    await sleep(pollMs());
  }
  return 'pending';
}

const viewPr = (url, fields) => JSON.parse(run('gh', ['pr', 'view', url, '--json', fields]));

/** Adopt an existing PR for this branch (a crash after `gh pr create` must not wedge the rerun on "already exists"). */
function findPr(slug, branch) {
  try {
    const list = JSON.parse(run('gh', ['pr', 'list', '--repo', slug, '--head', branch, '--state', 'all', '--json', 'url,state']));
    return (list.find((p) => p.state === 'OPEN') || list[0] || {}).url || null;
  } catch { return null; }
}

/** Merge a PR whose CI was green. Returns { already } (true when it was merged before we looked). */
async function mergePr(url, head) {
  for (let attempt = 0; ; attempt += 1) {
    const v = viewPr(url, 'mergeable,state,headRefOid');
    if (v.state === 'MERGED') return { already: true };
    if (v.state !== 'OPEN') throw new Error(`PR is ${v.state}, not merging`);
    if (head && v.headRefOid && v.headRefOid !== head) throw new Error(`head moved: the PR head is ${v.headRefOid.slice(0, 8)}, we checked ${head.slice(0, 8)}`);
    if (v.mergeable === 'MERGEABLE') break;
    if (v.mergeable === 'UNKNOWN' && attempt < 5) { await sleep(pollMs() * (attempt + 1)); continue; } // GitHub is still computing it
    throw new Error(`not mergeable (${v.state}/${v.mergeable})`);
  }
  run('gh', ['pr', 'merge', url, '--squash', ...(head ? ['--match-head-commit', head] : [])]); // no --delete-branch, no --admin
  return { already: false };
}

/** The merge commit of a merged PR; GitHub can take a moment to report it, so retry. null when it never shows up. */
async function fetchOid(url) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try { const oid = viewPr(url, 'mergeCommit').mergeCommit?.oid; if (oid) return oid; } catch { /* retry */ }
    await sleep(pollMs() * (attempt + 1));
  }
  return null;
}

/** `wt` must be a worktree of its own (not a directory inside some other checkout) on `branch`; otherwise touch nothing. */
function assertWorktree(wt, branch) {
  let top;
  try { top = git(wt, 'rev-parse', '--show-toplevel').trim(); } catch { throw new Error(`${wt} is not a git worktree; refusing to touch it`); }
  if (fs.realpathSync(top) !== fs.realpathSync(wt)) throw new Error(`${wt} is not a worktree of its own (git resolves it to ${top}); refusing to touch it`);
  const head = git(wt, 'rev-parse', '--abbrev-ref', 'HEAD').trim();
  if (head !== branch) throw new Error(`${wt} is on ${head}, not ${branch}; refusing to touch it`);
}

/** Create the worktree, attach to an existing branch when the directory is gone, or verify the one that is there. */
function ensureWorktree(repoDir, wt, branch, base) {
  if (fs.existsSync(wt)) {
    if (fs.statSync(wt).isDirectory() && fs.readdirSync(wt).length === 0) fs.rmdirSync(wt); // a half-made empty directory
    else { assertWorktree(wt, branch); return; }
  }
  git(repoDir, 'worktree', 'prune');
  git(repoDir, 'worktree', 'add', ...(gitOk(repoDir, 'show-ref', '--verify', '--quiet', `refs/heads/${branch}`) ? [wt, branch] : [wt, '-b', branch, base]));
}

/** Commit what is staged, or reuse HEAD when it already carries the change (a crash after `git commit`). Returns the commit sha. */
function commitOrReuse(wt, msg) {
  const staged = !gitOk(wt, 'diff', '--cached', '--quiet');
  if (staged) git(wt, '-c', 'commit.gpgsign=false', 'commit', '-q', '-m', msg);
  else if (Number(git(wt, 'rev-list', '--count', 'origin/main..HEAD').trim()) === 0) throw new Error('nothing to commit and the branch is not ahead of origin/main');
  return git(wt, 'rev-parse', 'HEAD').trim();
}

/** A revendor result is only usable when the lab was processed, nothing blocked, and no notes (unless accepted). */
export function checkRevendorResult(res, code, acceptNotes) {
  if (res.status !== 'ok') throw new Error(`revendor-all skipped this lab (${res.status}); that is a failure, not "nothing to change"`);
  if (code === 1 || res.blocked.length) throw new Error(`blocked: ${res.blocked.join('; ')}`);
  if (res.notes.length && !acceptNotes) throw new Error(`notes (use --accept-notes to go on): ${res.notes.join('; ')}`);
}

/** Steps 1 to 5 for one lab. Mutates its state entry after each step so a rerun resumes; every step is safe to repeat. */
function prepareLab(o, name, st, save) {
  const lab = path.join(o.root, name);
  const wt = path.join(o.workDir, name);
  st.repo = remoteSlug(lab, o.owner, `${name}'s origin`);
  st.branch = o.branch;
  if (rank(st.step) < rank('worktree')) { git(lab, 'fetch', 'origin', 'main'); }
  if (rank(st.step) < rank('pr')) ensureWorktree(lab, wt, o.branch, 'origin/main');
  if (rank(st.step) < rank('worktree')) { st.step = 'worktree'; save(); }
  if (rank(st.step) < rank('applied')) {
    // a failed earlier attempt can leave applied-but-uncommitted files here; start from a clean tree (wt was verified above)
    git(wt, 'reset', '--hard', '-q', 'HEAD'); git(wt, 'clean', '-fdq');
    const r = revendor(o, o.workDir, [name], true);
    const res = r.json.results[0];
    checkRevendorResult(res, r.code, o.acceptNotes);
    if (!res.updates.length) { st.step = 'nochange'; save(); return false; }
    st.workflow = repointCanonicalRef(wt);
    st.files = [...res.updates.map((u) => u.file), ...res.pins, ...st.workflow];
    st.shared = res.updates.map((u) => path.basename(u.file));
    const script = path.join(wt, 'scripts', 'check-ui-standard.sh');
    st.check = 'not present in this lab';
    if (fs.existsSync(script)) {
      const env = { ...process.env, STANDALONE_UI_CANONICAL: path.join(o.shared, 'standalone-ui.css'), STANDALONE_UI_NO_FETCH: '1' };
      const check = (args = []) => spawnSync('bash', [script, ...args], { cwd: wt, encoding: 'utf8', env });
      let c = check();
      // A lab whose pin file is in a format its own check does not read (the hash alone vs hash + name) fails ONLY on the pin line,
      // with the copy matching the canonical sheet. The lab's own --pin writes the format its check expects; use it, then check again.
      if (c.status !== 0 && /^OK +\S+ matches the canonical copy/m.test(c.stdout) && /differs from scripts\/standalone-ui\.sha256/.test(c.stdout)) {
        const p = check(['--pin']);
        if (p.status === 0) { c = check(); st.repinned = true; }
      }
      if (c.status !== 0) throw new Error(`check-ui-standard.sh failed: ${(c.stdout + c.stderr).trim().split('\n').slice(-2).join(' | ')}`);
      st.check = st.repinned ? 'OK (pin file rewritten by the lab\'s own --pin: its format differed from what its check reads)' : 'OK';
    }
    st.step = 'applied'; save();
  }
  if (rank(st.step) < rank('committed')) {
    const msg = `Re-vendor shared styles: ${[...new Set(st.shared)].join(', ')}\n\nByte-identical copies from AI-DEMO-Standalone${o.sharedPr ? ` (${o.sharedPr})` : ''}; pins updated.${st.workflow && st.workflow.length ? ' The CI workflow now reads the canonical stylesheet from main instead of the stale branch chore/header-brand-base-size.' : ''}`;
    if (NO_ATTRIBUTION.test(msg)) throw new Error('commit message would carry an attribution line');
    git(wt, 'add', '--', ...st.files);
    st.commit = commitOrReuse(wt, msg);
    st.step = 'committed'; save();
  }
  if (rank(st.step) < rank('pushed')) {
    git(wt, 'push', '-u', 'origin', o.branch); // never --force
    st.step = 'pushed'; save();
  }
  if (rank(st.step) < rank('pr')) {
    st.pr = findPr(st.repo, o.branch)
      || run('gh', ['pr', 'create', '--repo', st.repo, '--base', 'main', '--head', o.branch, '--title', `Re-vendor shared styles: ${[...new Set(st.shared)].join(', ')}`, '--body', prBody(o, { files: st.files.filter((f) => !(st.workflow || []).includes(f)), check: st.check, workflow: st.workflow })]).trim().split('\n').pop();
    st.step = 'pr'; save();
  }
  return true;
}

/** Record a merge at once, then look the merge commit up (it can be missing for a moment: then the lab is 'needs oid', not pinned). */
async function recordMerge(st, save) {
  st.step = 'merged'; save();
  const oid = await fetchOid(st.pr);
  if (oid) { st.mergeSha = oid; delete st.needsOid; } else st.needsOid = true;
  save();
}

async function main() {
  let o;
  try { o = parseArgs(process.argv.slice(2)); } catch (e) { console.error(`${e.message}\n${USAGE}`); process.exit(2); }
  const runId = runIdOf(o);
  const explicitBranch = o.branch;
  o.workDir ||= path.join(process.env.TMPDIR || os.tmpdir(), `rollout-${runId}`);
  const stateFile = path.join(o.workDir, 'state.json');
  const state = readState(stateFile);
  if (state.branch && explicitBranch && explicitBranch !== state.branch) { console.error(`--branch ${explicitBranch} differs from the branch of this rollout (${state.branch}); use a new --work-dir or --run-id for a new series\n${USAGE}`); process.exit(2); }
  o.branch = state.branch || explicitBranch || `palette-rollout-${runId}`; // the first run's branch name sticks for every later run
  try { assertBranch(o.branch, 'the rollout branch'); assertBranch(`palette-pins-${runId}-1`, 'the meta branch'); } catch (e) { console.error(`${e.message}\n${USAGE}`); process.exit(2); }
  const save = () => saveState(stateFile, state);

  // eligibility: one read-only revendor dry run over the labs
  let plan;
  try { plan = revendor(o, o.root, o.labs, false).json.results; } catch (e) { console.error(e.message); process.exit(2); }
  for (const dir of [o.meta, ...plan.map((r) => path.join(o.root, r.lab))]) {
    if (isInside(o.workDir, dir)) { console.error(`--work-dir ${o.workDir} is inside ${dir}; a rollout must work outside every checkout it reads`); process.exit(2); }
  }
  // a lab the meta repo does not pin (no submodule entry on origin/main) cannot be pinned afterwards; --exclude names labs to leave alone (say why in the PR)
  const pinned = (n) => { try { return git(o.meta, 'ls-tree', 'origin/main', '--', `standalone/${n}`).startsWith('160000'); } catch { return true; } };
  const why = (r) => (o.exclude.includes(r.lab) ? 'excluded (--exclude)' : !pinned(r.lab) ? 'not a submodule of the meta repo (nothing to pin)' : r.status !== 'ok' ? r.status.replace(/^skipped: /, '') : r.blocked.length ? `blocked: ${r.blocked[0]}` : '');
  const eligible = plan.filter((r) => r.status === 'ok' && r.updates.length && !r.blocked.length && !why(r)).map((r) => r.lab);
  const skipped = plan.filter((r) => why(r)).map((r) => ({ lab: r.lab, why: why(r) }));
  const todo = eligible.filter((n) => !terminal(state.labs[n]?.step || 'planned'));
  const batch = todo.slice(0, o.batch);
  const rows = batch.map((n) => ({ lab: n, files: plan.find((r) => r.lab === n).updates.length, ...(state.labs[n] || {}) }));

  if (!o.yes) {
    console.log(`DRY RUN (no network, no gh, no git writes). Since ${o.since}; shared PR ${o.sharedPr || '(not given)'}.`);
    console.log(`${eligible.length} lab(s) need the change, ${skipped.length} skipped, batch of ${batch.length} (--batch ${o.batch}). Work dir ${o.workDir}, branch ${o.branch}.`);
    for (const p of sharedProblems(o, false)) console.log(`NOTE: ${p}; --yes would refuse.`);
    console.log('lab'.padEnd(36) + 'files  would do');
    for (const r of rows) console.log(r.lab.padEnd(36) + String(r.files).padEnd(7) + 'worktree, revendor, check-ui-standard, commit, push, gh pr create');
    for (const s of skipped) console.log(`${s.lab.padEnd(36)}skipped: ${s.why}`);
    console.log(`then, with --merge: wait for the named checks, squash-merge; always: meta worktree, bump ${batch.length} submodule pointer(s), one meta PR (merged only with --merge-meta).`);
    return;
  }

  // preflight: nothing is pushed, opened or merged unless all of this holds
  try {
    checkGhAccount();
    remoteSlug(o.meta, o.owner, 'the meta repo'); // before any fetch
    if (!o.sharedPr && !o.allowUnmergedShared) throw new Error('--shared-pr <url> is required with --yes (or pass --allow-unmerged-shared)');
    remoteSlug(o.shared, o.owner, 'the shared checkout'); // its origin is what gets fetched next
    const problems = sharedProblems(o, true);
    if (problems.length) throw new Error(`shared checkout is not safe to roll out: ${problems.join('; ')}`);
    if (o.sharedPr && viewPr(o.sharedPr, 'state').state !== 'MERGED') throw new Error(`the shared PR ${o.sharedPr} is not MERGED; labs would copy files main does not have`);
  } catch (e) { console.error(e.message); process.exit(2); }

  fs.mkdirSync(o.workDir, { recursive: true });
  state.branch = o.branch; save();
  let failed = false; let stop = false;
  const failedNow = new Set();
  for (const name of batch) {
    const st = (state.labs[name] ||= { step: 'planned' });
    delete st.error; // an error describes the last attempt only
    try { prepareLab(o, name, st, save); } catch (e) { st.error = oneLine(e); failedNow.add(name); failed = true; save(); }
  }
  // CI and merge, after every PR in the batch exists so the checks run side by side
  for (const name of batch) {
    const st = state.labs[name];
    if (stop || failedNow.has(name) || !st.pr || st.step === 'nochange') continue;
    try {
      if (rank(st.step) >= rank('merged')) { if (!st.mergeSha) await recordMerge(st, save); continue; } // merged earlier: only the oid may be missing
      st.ci = await waitForCi(st.pr, o);
      if (st.ci === 'red') { failed = true; if (!o.cont) stop = true; }
      if (o.merge && st.ci === 'green') { await mergePr(st.pr, st.commit); await recordMerge(st, save); }
    } catch (e) { st.error = oneLine(e); failedNow.add(name); failed = true; }
    save();
  }
  if (o.merge) for (const name of batch) { const st = state.labs[name]; if (st.pr && st.step !== 'nochange' && rank(st.step) < rank('merged')) failed = true; } // asked to merge, left unmerged
  // meta: pin the merged labs (submodule entries only), one PR per batch series; a merged or closed PR starts a new one
  delete state.meta.error; delete state.meta.ci;
  const pin = batch.filter((n) => state.labs[n].step === 'merged' && state.labs[n].mergeSha);
  if (pin.length) {
    try {
      let m = state.meta;
      if (m.pr && (m.merged || viewPr(m.pr, 'state').state !== 'OPEN')) m = state.meta = { n: m.n + 1 };
      m.branch ||= `palette-pins-${runId}-${m.n}`; // the first name sticks: a later run (even with another --run-id) keeps pushing to the same PR branch
      const mb = m.branch; const mw = path.join(o.workDir, `meta-${m.n}`);
      const mslug = remoteSlug(o.meta, o.owner, 'the meta repo');
      if (!fs.existsSync(mw)) git(o.meta, 'fetch', 'origin', 'main');
      ensureWorktree(o.meta, mw, mb, 'origin/main');
      for (const n of pin) git(mw, 'update-index', '--cacheinfo', `160000,${state.labs[n].mergeSha},standalone/${n}`);
      m.commit = commitOrReuse(mw, `Pin ${pin.length} lab(s) at their re-vendor commits\n\n${pin.join(', ')}`);
      m.step = 'committed'; save();
      git(mw, 'push', '-u', 'origin', mb); // never --force
      m.step = 'pushed'; save();
      if (!m.pr) m.pr = findPr(mslug, mb) || run('gh', ['pr', 'create', '--repo', mslug, '--base', 'main', '--head', mb, '--title', `Pin lab(s) at their re-vendor commits (${runId}, part ${m.n})`, '--body', `Submodule pointers only.\nShared PR: ${o.sharedPr || '(not given)'}.`]).trim().split('\n').pop();
      m.step = 'pr';
      for (const n of pin) state.labs[n].step = 'pinned';
      save();
      if (o.mergeMeta) {
        m.ci = await waitForCi(m.pr, { ...o, merge: true });
        if (m.ci === 'green') { await mergePr(m.pr, m.commit); m.merged = true; } else failed = true; // red or still pending: asked to merge, left unmerged
        save();
      }
    } catch (e) { state.meta.error = oneLine(e); failed = true; save(); }
  }
  console.log('lab'.padEnd(36) + 'branch'.padEnd(34) + 'PR'.padEnd(52) + 'CI'.padEnd(9) + 'merged'.padEnd(10) + 'pinned');
  for (const n of batch) {
    const s = state.labs[n];
    const merged = rank(s.step) >= rank('merged') ? (s.mergeSha ? 'yes' : 'needs oid') : 'no';
    console.log(n.padEnd(36) + (s.branch || '-').padEnd(34) + (s.pr || s.error || (s.step === 'nochange' ? 'nothing to change' : '-')).padEnd(52) + (s.ci || '-').padEnd(9) + merged.padEnd(10) + String(s.step === 'pinned'));
  }
  if (state.meta.pr) console.log(`meta PR: ${state.meta.pr}${state.meta.merged ? ' (merged)' : ''}`);
  for (const n of batch) if (state.labs[n].error) console.log(`FAILED ${n}: ${state.labs[n].error}`);
  if (state.meta.error) console.log(`FAILED meta: ${state.meta.error}`);
  process.exitCode = failed ? 1 : 0;
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) main();
