#!/usr/bin/env node
/**
 * Roll a shared-file change (a palette token, a shared component) out to the labs, one PR per lab, then pin the labs
 * in the meta repo. It drives scripts/revendor-all.mjs. See "Rolling out a shared change" below for the command order.
 *
 *   node scripts/rollout-palette.mjs --since <ref> --shared-pr <url> [--lab <name>]... [--batch N] [--yes] [--merge]
 *        [--merge-meta] [--continue] [--work-dir <dir>] [--root <dir>] [--meta <dir>] [--branch <name>] [--run-id <id>]
 *        [--owner <github-user>] [--expect-checks N] [--expect-check <name>]... [--accept-notes] [--allow-unmerged-shared]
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
 * (default curtismu7). A merge needs two identical green CI polls (and --expect-checks / --expect-check when given),
 * a mergeable PR, and is pinned to the commit that was checked (--match-head-commit). The branch, the meta branch and
 * the work dir are stable per run (--run-id, default the short sha of --since), so a rerun or a later batch resumes.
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
const USAGE = 'usage: node scripts/rollout-palette.mjs --since <ref> [--shared-pr <url>] [--lab <name>]... [--batch N] [--yes] [--merge] [--merge-meta] [--continue] [--run-id <id>] [--owner <user>] [--expect-checks N] [--expect-check <name>]... [--accept-notes] [--allow-unmerged-shared]';
const rank = (s) => STEPS.indexOf(s);

const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...opts });
const git = (cwd, ...args) => run('git', ['-C', cwd, ...args]);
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

export function repoSlug(url, owner = 'curtismu7') {
  const m = url.trim().match(/github\.com[:/]([^/]+)\/(.+?)(?:\.git)?$/);
  return m ? `${m[1]}/${m[2]}` : `${owner}/${path.basename(url.trim()).replace(/\.git$/, '')}`;
}

/** Refuse a repo that is not owned by the expected account: nothing is pushed, opened or merged for it. */
export function assertOwner(slug, owner, what) {
  if (slug.split('/')[0] !== owner) throw new Error(`${what} belongs to ${slug.split('/')[0]}, not ${owner} (${slug}); refusing to push, open or merge anything for it`);
}

function parseArgs(argv) {
  const o = { since: null, sharedPr: null, labs: [], batch: 5, yes: false, merge: false, mergeMeta: false, cont: false, acceptNotes: false, allowUnmergedShared: false,
    workDir: null, root: path.join(REPO, 'standalone'), meta: REPO, shared: path.join(REPO, 'shared'), branch: null, owner: 'curtismu7', census: null, maxPolls: 40,
    runId: null, expectChecks: 1, expectNames: [] };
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
  if (!(o.expectChecks >= 1)) throw new Error('--expect-checks must be 1 or more');
  if (o.merge && !o.yes) throw new Error('--merge needs --yes');
  if (o.mergeMeta && !o.yes) throw new Error('--merge-meta needs --yes');
  return o;
}

/** A stable id for this rollout: --run-id, else the short sha of --since (never the date, which changes at midnight). */
function runIdOf(o) {
  if (o.runId) return o.runId;
  try { return git(o.meta, 'rev-parse', '--short=12', '--verify', '--end-of-options', `${o.since}^{commit}`).trim(); } catch { return o.since.replace(/[^A-Za-z0-9.-]/g, '-'); }
}

/** Refuse unless gh's ACTIVE account is curtismu7, whichever order gh lists the accounts in. Never switches accounts. */
function checkGhAccount() {
  let out;
  try { out = run('gh', ['auth', 'status']); } catch (e) { out = `${e.stdout || ''}${e.stderr || ''}`; }
  const block = out.split(/(?=Logged in to)/).find((b) => /Active account:\s*true/.test(b));
  const who = block && (block.match(/account\s+(\S+)/) || [])[1];
  if (who !== 'curtismu7') throw Object.assign(new Error(`gh's active account is ${who || 'unknown'}, not curtismu7. Run: gh auth switch --user curtismu7`), { refused: true });
}

/** Problems with the shared checkout that would make a rollout copy the wrong content. */
function sharedProblems(o, fetch) {
  const p = [];
  if (fetch) { try { git(o.shared, 'fetch', 'origin', 'main'); } catch { p.push('cannot fetch origin/main for the shared checkout'); } }
  try { if (git(o.shared, 'status', '--porcelain', '--untracked-files=all', '--', '.').trim()) p.push('shared/ has uncommitted or untracked changes'); } catch { p.push('shared/ is not a git checkout'); }
  try { git(o.shared, 'diff', '--quiet', 'origin/main', '--', '.'); } catch { p.push('shared/ differs from origin/main (the rollout must copy exactly what main has)'); }
  return p;
}

const readState = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : { labs: {}, meta: { n: 1 } });
const saveState = (f, s) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, `${JSON.stringify(s, null, 2)}\n`); };

/** revendor-all as a subprocess; returns { code, json }. */
function revendor(o, root, labs, apply) {
  const args = [path.join(HERE, 'revendor-all.mjs'), '--root', root, '--shared', o.shared, '--since', o.since, '--json', ...(apply ? ['--apply'] : []), ...labs.flatMap((l) => ['--lab', l])];
  const r = spawnSync('node', args, { encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.status === 2 || !r.stdout.trim()) throw new Error(`revendor-all failed (exit ${r.status}): ${(r.stderr || '').trim().split('\n').slice(-4).join(' | ')}`);
  return { code: r.status, json: JSON.parse(r.stdout) };
}

function prBody(o, summary) {
  return [
    '## What changed',
    `Byte-identical re-vendor of shared files from AI-DEMO-Standalone, pins updated: ${summary.files.map((f) => `\`${f}\``).join(', ')}.`,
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
const hasExpected = (checks, o) => checks.length >= o.expectChecks && o.expectNames.every((n) => checks.some((c) => c.name === n));

/**
 * CI state of a PR. When merging, 'green' needs two consecutive identical green polls with the expected checks present
 * (a workflow that registers late must not be mistaken for green); red returns at once; otherwise 'pending'.
 * Without --merge it is a single report-only snapshot.
 */
async function waitForCi(url, o) {
  let prev = null;
  for (let i = 0; i < o.maxPolls; i += 1) {
    let checks;
    try { checks = JSON.parse(run('gh', ['pr', 'checks', url, '--json', 'name,bucket']) || '[]'); } catch (e) { try { checks = JSON.parse(e.stdout || '[]'); } catch { checks = []; } }
    let state = ciState(checks);
    if (state === 'green' && !hasExpected(checks, o)) state = 'pending';
    if (state === 'red') return 'red';
    if (!o.merge) return state;
    if (state === 'green') { const key = snapshotKey(checks); if (key === prev) return 'green'; prev = key; } else prev = null;
    await sleep(pollMs());
  }
  return 'pending';
}

const viewPr = (url, fields) => JSON.parse(run('gh', ['pr', 'view', url, '--json', fields]));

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

/** A revendor result is only usable when the lab was processed, nothing blocked, and no notes (unless accepted). */
export function checkRevendorResult(res, code, acceptNotes) {
  if (res.status !== 'ok') throw new Error(`revendor-all skipped this lab (${res.status}); that is a failure, not "nothing to change"`);
  if (code === 1 || res.blocked.length) throw new Error(`blocked: ${res.blocked.join('; ')}`);
  if (res.notes.length && !acceptNotes) throw new Error(`notes (use --accept-notes to go on): ${res.notes.join('; ')}`);
}

/** Steps 1 to 5 for one lab. Mutates its state entry after each step so a rerun resumes. */
function prepareLab(o, name, st, save) {
  const lab = path.join(o.root, name);
  const wt = path.join(o.workDir, name);
  st.repo = repoSlug(git(lab, 'remote', 'get-url', 'origin').trim(), o.owner);
  assertOwner(st.repo, o.owner, `${name}'s origin`);
  st.branch = o.branch;
  if (rank(st.step) < rank('worktree')) {
    git(lab, 'fetch', 'origin', 'main');
    if (!fs.existsSync(wt)) git(lab, 'worktree', 'add', wt, '-b', o.branch, 'origin/main');
    st.step = 'worktree'; save();
  }
  if (rank(st.step) < rank('applied')) {
    // a failed earlier attempt can leave applied-but-uncommitted files here; start from a clean tree
    git(wt, 'reset', '--hard', '-q', 'HEAD'); git(wt, 'clean', '-fdq');
    const r = revendor(o, o.workDir, [name], true);
    const res = r.json.results[0];
    checkRevendorResult(res, r.code, o.acceptNotes);
    if (!res.updates.length) { st.step = 'nochange'; save(); return false; }
    st.files = [...res.updates.map((u) => u.file), ...res.pins];
    st.shared = res.updates.map((u) => path.basename(u.file));
    const script = path.join(wt, 'scripts', 'check-ui-standard.sh');
    st.check = 'not present in this lab';
    if (fs.existsSync(script)) {
      const c = spawnSync('bash', [script], { cwd: wt, encoding: 'utf8', env: { ...process.env, STANDALONE_UI_CANONICAL: path.join(o.shared, 'standalone-ui.css'), STANDALONE_UI_NO_FETCH: '1' } });
      if (c.status !== 0) throw new Error(`check-ui-standard.sh failed: ${(c.stdout + c.stderr).trim().split('\n').slice(-2).join(' | ')}`);
      st.check = 'OK';
    }
    st.step = 'applied'; save();
  }
  if (rank(st.step) < rank('committed')) {
    const msg = `Re-vendor shared styles: ${[...new Set(st.shared)].join(', ')}\n\nByte-identical copies from AI-DEMO-Standalone${o.sharedPr ? ` (${o.sharedPr})` : ''}; pins updated.`;
    if (NO_ATTRIBUTION.test(msg)) throw new Error('commit message would carry an attribution line');
    git(wt, 'add', '--', ...st.files);
    git(wt, '-c', 'commit.gpgsign=false', 'commit', '-q', '-m', msg);
    st.commit = git(wt, 'rev-parse', 'HEAD').trim();
    st.step = 'committed'; save();
  }
  if (rank(st.step) < rank('pushed')) {
    git(wt, 'push', '-u', 'origin', o.branch); // never --force
    st.step = 'pushed'; save();
  }
  if (rank(st.step) < rank('pr')) {
    const out = run('gh', ['pr', 'create', '--repo', st.repo, '--base', 'main', '--head', o.branch, '--title', `Re-vendor shared styles: ${[...new Set(st.shared)].join(', ')}`, '--body', prBody(o, { files: st.files, check: st.check })]);
    st.pr = out.trim().split('\n').pop();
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
  o.workDir ||= path.join(process.env.TMPDIR || os.tmpdir(), `rollout-${runId}`);
  const stateFile = path.join(o.workDir, 'state.json');
  const state = readState(stateFile);
  o.branch = state.branch || o.branch || `palette-rollout-${runId}`; // the first run's branch name sticks for every later run
  const save = () => saveState(stateFile, state);

  // eligibility: one read-only revendor dry run over the labs
  const plan = revendor(o, o.root, o.labs, false).json.results;
  const eligible = plan.filter((r) => r.status === 'ok' && r.updates.length && !r.blocked.length).map((r) => r.lab);
  const skipped = plan.filter((r) => r.status !== 'ok' || r.blocked.length).map((r) => ({ lab: r.lab, why: r.status !== 'ok' ? r.status.replace(/^skipped: /, '') : `blocked: ${r.blocked[0]}` }));
  const todo = eligible.filter((n) => rank(state.labs[n]?.step || 'planned') < rank('pinned'));
  const batch = todo.slice(0, o.batch);
  const rows = batch.map((n) => ({ lab: n, files: plan.find((r) => r.lab === n).updates.length, ...(state.labs[n] || {}) }));

  if (!o.yes) {
    console.log(`DRY RUN (no network, no gh, no git writes). Since ${o.since}; shared PR ${o.sharedPr || '(not given)'}.`);
    console.log(`${eligible.length} lab(s) need the change, ${skipped.length} skipped, batch of ${batch.length} (--batch ${o.batch}). Work dir ${o.workDir}, branch ${o.branch}.`);
    for (const p of sharedProblems(o, false)) console.log(`NOTE: ${p}; --yes would refuse.`);
    console.log('lab'.padEnd(36) + 'files  would do');
    for (const r of rows) console.log(r.lab.padEnd(36) + String(r.files).padEnd(7) + `worktree, revendor, check-ui-standard, commit, push, gh pr create${o.merge ? ', wait for green CI, squash-merge' : ''}`);
    for (const s of skipped) console.log(`${s.lab.padEnd(36)}skipped: ${s.why}`);
    console.log(`then: meta worktree, bump ${batch.length} submodule pointer(s), one meta PR${o.mergeMeta ? ', merge when green' : ' (not merged)'}.`);
    return;
  }

  // preflight: nothing is pushed, opened or merged unless all of this holds
  try {
    checkGhAccount();
    assertOwner(repoSlug(git(o.meta, 'remote', 'get-url', 'origin'), o.owner), o.owner, 'the meta repo'); // before any fetch
    if (!o.sharedPr && !o.allowUnmergedShared) throw Object.assign(new Error('--shared-pr <url> is required with --yes (or pass --allow-unmerged-shared)'), { refused: true });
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
  // meta: pin the merged labs (submodule entries only), one PR per batch series; a merged or closed PR starts a new one
  const pin = batch.filter((n) => state.labs[n].step === 'merged' && state.labs[n].mergeSha);
  if (pin.length) {
    try {
      let m = state.meta;
      if (m.pr && (m.merged || viewPr(m.pr, 'state').state !== 'OPEN')) m = state.meta = { n: m.n + 1 };
      m.branch ||= `palette-pins-${runId}-${m.n}`; // the first name sticks: a later run (even with another --run-id) keeps pushing to the same PR branch
      const mb = m.branch; const mw = path.join(o.workDir, `meta-${m.n}`);
      if (!fs.existsSync(mw)) { git(o.meta, 'fetch', 'origin', 'main'); git(o.meta, 'worktree', 'add', mw, '-b', mb, 'origin/main'); }
      for (const n of pin) git(mw, 'update-index', '--cacheinfo', `160000,${state.labs[n].mergeSha},standalone/${n}`);
      git(mw, '-c', 'commit.gpgsign=false', 'commit', '-q', '-m', `Pin ${pin.length} lab(s) at their re-vendor commits\n\n${pin.join(', ')}`);
      m.commit = git(mw, 'rev-parse', 'HEAD').trim();
      git(mw, 'push', '-u', 'origin', mb);
      if (!m.pr) m.pr = run('gh', ['pr', 'create', '--repo', repoSlug(git(o.meta, 'remote', 'get-url', 'origin'), o.owner), '--base', 'main', '--head', mb, '--title', `Pin lab(s) at their re-vendor commits (${runId}, part ${m.n})`, '--body', `Submodule pointers only.\nShared PR: ${o.sharedPr || '(not given)'}.`]).trim().split('\n').pop();
      for (const n of pin) state.labs[n].step = 'pinned';
      save();
      if (o.mergeMeta) {
        m.ci = await waitForCi(m.pr, { ...o, merge: true });
        if (m.ci === 'green') { await mergePr(m.pr, m.commit); m.merged = true; } else if (m.ci === 'red') failed = true; // pending: left for a later run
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
