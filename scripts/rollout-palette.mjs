#!/usr/bin/env node
/**
 * Roll a shared-file change (a palette token, a shared component) out to the labs, one PR per lab, then pin the labs
 * in the meta repo. It drives scripts/revendor-all.mjs. See "Rolling out a shared change" below for the command order.
 *
 *   node scripts/rollout-palette.mjs --since <ref> --shared-pr <url> [--lab <name>]... [--batch N] [--yes] [--merge]
 *        [--merge-meta] [--continue] [--work-dir <dir>] [--root <dir>] [--meta <dir>] [--branch <name>]
 *
 * Per lab: (1) an isolated git worktree of the lab on a new branch from origin/main, under --work-dir (default
 * $TMPDIR/rollout-<date>/); the lab's own checkout is never touched. (2) revendor-all --apply there, then the lab's own
 * scripts/check-ui-standard.sh when present. (3) commit, plain message, no attribution. (4) push the branch. (5) open
 * a PR with gh, templated body. (6) poll `gh pr checks`; squash-merge ONLY with --merge, every check green and the PR
 * mergeable. (7) in a meta-repo worktree, point each merged lab's submodule entry at its merged commit and open ONE
 * meta PR (merged only with --merge-meta and green checks).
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

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HERE = path.dirname(fileURLToPath(import.meta.url));
const STEPS = ['planned', 'worktree', 'applied', 'committed', 'pushed', 'pr', 'merged', 'pinned'];
const NO_ATTRIBUTION = /generated with|co-authored-by/i;
const today = () => new Date().toISOString().slice(0, 10);
const rank = (s) => STEPS.indexOf(s);

const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...opts });
const git = (cwd, ...args) => run('git', ['-C', cwd, ...args]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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

function parseArgs(argv) {
  const o = { since: null, sharedPr: null, labs: [], batch: 5, yes: false, merge: false, mergeMeta: false, cont: false,
    workDir: null, root: path.join(REPO, 'standalone'), meta: REPO, shared: path.join(REPO, 'shared'), branch: null, owner: 'curtismu7', census: null, maxPolls: 40 };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i]; const next = () => argv[(i += 1)];
    if (a === '--yes') o.yes = true;
    else if (a === '--merge') o.merge = true;
    else if (a === '--merge-meta') o.mergeMeta = true;
    else if (a === '--continue') o.cont = true;
    else if (a === '--since') o.since = next();
    else if (a === '--shared-pr') o.sharedPr = next();
    else if (a === '--lab') o.labs.push(next());
    else if (a === '--batch') o.batch = Number(next());
    else if (a === '--work-dir') o.workDir = path.resolve(next());
    else if (a === '--root') o.root = path.resolve(next());
    else if (a === '--meta') o.meta = path.resolve(next());
    else if (a === '--shared') o.shared = path.resolve(next());
    else if (a === '--branch') o.branch = next();
    else if (a === '--owner') o.owner = next();
    else if (a === '--census-line') o.census = next();
    else if (a === '--max-polls') o.maxPolls = Number(next());
    else throw new Error(`unknown option ${a}`);
  }
  if (!o.since) throw new Error('--since <ref> is required: the meta ref from just before the shared change');
  if (!(o.batch >= 1)) throw new Error('--batch must be a positive number');
  if (o.merge && !o.yes) throw new Error('--merge needs --yes');
  if (o.mergeMeta && !o.yes) throw new Error('--merge-meta needs --yes');
  o.branch ||= `palette-rollout-${today()}`;
  o.workDir ||= path.join(process.env.TMPDIR || os.tmpdir(), `rollout-${today()}`);
  return o;
}

/** Refuse unless gh's ACTIVE account is curtismu7. Never switches accounts. */
function checkGhAccount() {
  let out;
  try { out = run('gh', ['auth', 'status']); } catch (e) { out = `${e.stdout || ''}${e.stderr || ''}`; }
  const block = out.split(/(?=Logged in to)/).find((b) => /Active account:\s*true/.test(b));
  const who = block && (block.match(/account\s+(\S+)/) || [])[1];
  if (who !== 'curtismu7') throw Object.assign(new Error(`gh's active account is ${who || 'unknown'}, not curtismu7. Run: gh auth switch --user curtismu7`), { refused: true });
}

const readState = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : { labs: {}, meta: {} });
const saveState = (f, s) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, `${JSON.stringify(s, null, 2)}\n`); };

/** revendor-all as a subprocess; returns { code, json }. */
function revendor(o, root, labs, apply) {
  const args = [path.join(HERE, 'revendor-all.mjs'), '--root', root, '--shared', o.shared, '--since', o.since, '--json', ...(apply ? ['--apply'] : []), ...labs.flatMap((l) => ['--lab', l])];
  const r = spawnSync('node', args, { encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.status === 2 || !r.stdout.trim()) throw new Error(`revendor-all failed (exit ${r.status}): ${(r.stderr || '').trim().split('\n').slice(-4).join(' | ')}`);
  return { code: r.status, json: JSON.parse(r.stdout) };
}

function prBody(o, lab, summary) {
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

async function waitForCi(url, o) {
  let state = 'pending';
  for (let i = 0; i < o.maxPolls; i += 1) {
    let out;
    try { out = run('gh', ['pr', 'checks', url, '--json', 'name,bucket']); } catch (e) { out = e.stdout || '[]'; }
    state = ciState(JSON.parse(out || '[]'));
    if (state !== 'pending' || !o.merge) return state; // only wait when we might merge
    await sleep(Number(process.env.ROLLOUT_POLL_MS || 30000));
  }
  return state;
}

function mergePr(url) {
  const v = JSON.parse(run('gh', ['pr', 'view', url, '--json', 'mergeable,state']));
  if (v.state !== 'OPEN' || v.mergeable !== 'MERGEABLE') throw new Error(`not mergeable (${v.state}/${v.mergeable})`);
  run('gh', ['pr', 'merge', url, '--squash']); // no --delete-branch, no --admin
  return JSON.parse(run('gh', ['pr', 'view', url, '--json', 'mergeCommit'])).mergeCommit?.oid || null;
}

/** Steps 1 to 5 for one lab. Mutates its state entry after each step so a rerun resumes. */
function prepareLab(o, name, st, save) {
  const lab = path.join(o.root, name);
  const wt = path.join(o.workDir, name);
  const remoteUrl = git(lab, 'remote', 'get-url', 'origin').trim();
  st.repo = repoSlug(remoteUrl, o.owner);
  st.branch = o.branch;
  if (rank(st.step) < rank('worktree')) {
    git(lab, 'fetch', 'origin', 'main');
    if (!fs.existsSync(wt)) git(lab, 'worktree', 'add', wt, '-b', o.branch, 'origin/main');
    st.step = 'worktree'; save();
  }
  if (rank(st.step) < rank('applied')) {
    const r = revendor(o, o.workDir, [name], true);
    const res = r.json.results[0];
    if (r.code === 1 || res.blocked.length) throw new Error(`blocked: ${res.blocked.join('; ')}`);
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
    const body = prBody(o, name, { files: st.files, check: st.check });
    const out = run('gh', ['pr', 'create', '--repo', st.repo, '--base', 'main', '--head', o.branch, '--title', `Re-vendor shared styles: ${[...new Set(st.shared)].join(', ')}`, '--body', body]);
    st.pr = out.trim().split('\n').pop();
    st.step = 'pr'; save();
  }
  return true;
}

async function main() {
  let o;
  try { o = parseArgs(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exit(2); }
  const stateFile = path.join(o.workDir, 'state.json');
  const state = readState(stateFile);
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
    console.log('lab'.padEnd(36) + 'files  would do');
    for (const r of rows) console.log(r.lab.padEnd(36) + String(r.files).padEnd(7) + `worktree, revendor, check-ui-standard, commit, push, gh pr create${o.merge ? ', wait for green CI, squash-merge' : ''}`);
    for (const s of skipped) console.log(`${s.lab.padEnd(36)}skipped: ${s.why}`);
    console.log(`then: meta worktree, bump ${batch.length} submodule pointer(s), one meta PR${o.mergeMeta ? ', merge when green' : ' (not merged)'}.`);
    process.exit(0);
  }

  try { checkGhAccount(); } catch (e) { console.error(e.message); process.exit(2); }
  fs.mkdirSync(o.workDir, { recursive: true });
  let failed = false; let stop = false;
  for (const name of batch) {
    const st = (state.labs[name] ||= { step: 'planned' });
    try { prepareLab(o, name, st, save); } catch (e) { st.error = String(e.message).split('\n')[0]; failed = true; save(); }
  }
  // CI and merge, after every PR in the batch exists so the checks run side by side
  for (const name of batch) {
    const st = state.labs[name];
    if (stop || st.error || !st.pr || st.step === 'nochange') continue;
    try {
      st.ci = await waitForCi(st.pr, o);
      if (st.ci === 'red') { failed = true; if (!o.cont) stop = true; }
      if (o.merge && st.ci === 'green' && rank(st.step) < rank('merged')) { st.mergeSha = mergePr(st.pr); st.step = 'merged'; }
    } catch (e) { st.error = String(e.message).split('\n')[0]; failed = true; }
    save();
  }
  // meta: pin the merged labs (submodule entries only)
  const merged = batch.filter((n) => state.labs[n].step === 'merged' && state.labs[n].mergeSha);
  if (merged.length) {
    try {
      const mw = path.join(o.workDir, 'meta'); const mb = `palette-pins-${today()}`;
      if (!fs.existsSync(mw)) { git(o.meta, 'fetch', 'origin', 'main'); git(o.meta, 'worktree', 'add', mw, '-b', mb, 'origin/main'); }
      for (const n of merged) git(mw, 'update-index', '--cacheinfo', `160000,${state.labs[n].mergeSha},standalone/${n}`);
      git(mw, '-c', 'commit.gpgsign=false', 'commit', '-q', '-m', `Pin ${merged.length} lab(s) at their re-vendor commits\n\n${merged.join(', ')}`);
      git(mw, 'push', '-u', 'origin', mb);
      if (!state.meta.pr) state.meta.pr = run('gh', ['pr', 'create', '--repo', repoSlug(git(o.meta, 'remote', 'get-url', 'origin'), o.owner), '--base', 'main', '--head', mb, '--title', `Pin ${merged.length} lab(s) at their re-vendor commits`, '--body', `Submodule pointers only: ${merged.join(', ')}.\nShared PR: ${o.sharedPr || '(not given)'}.`]).trim().split('\n').pop();
      for (const n of merged) state.labs[n].step = 'pinned';
      if (o.mergeMeta && (await waitForCi(state.meta.pr, { ...o, merge: true })) === 'green') { mergePr(state.meta.pr); state.meta.merged = true; }
      save();
    } catch (e) { state.meta.error = String(e.message).split('\n')[0]; failed = true; save(); }
  }
  console.log('lab'.padEnd(36) + 'branch'.padEnd(28) + 'PR'.padEnd(52) + 'CI'.padEnd(9) + 'merged'.padEnd(8) + 'pinned');
  for (const n of batch) {
    const s = state.labs[n];
    console.log(n.padEnd(36) + (s.branch || '-').padEnd(28) + (s.pr || s.error || (s.step === 'nochange' ? 'nothing to change' : '-')).padEnd(52) + (s.ci || '-').padEnd(9) + String(rank(s.step) >= rank('merged')).padEnd(8) + String(s.step === 'pinned'));
  }
  if (state.meta.pr) console.log(`meta PR: ${state.meta.pr}${state.meta.merged ? ' (merged)' : ''}`);
  for (const n of batch) if (state.labs[n].error) console.log(`FAILED ${n}: ${state.labs[n].error}`);
  process.exit(failed ? 1 : 0);
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) main();
