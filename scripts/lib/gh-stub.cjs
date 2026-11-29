#!/usr/bin/env node
// A stand-in for `gh`, for the rollout tests only: it records every call and answers from a JSON config. It never
// touches the network. Copy it to <bin>/gh (executable) and put <bin> first on PATH.
//
// env: STUB_CFG (config file), STUB_LOG (call log; state files live beside it), STUB_REMOTES (dir of <repo>.git bare repos)
// config: { active, activeSecond, accounts, login, apiFails, sharedState, checks: {repo: [checks] | [[snapshot], ...]}, mergeable: str | {repo: str | [seq]},
//           headOverride: {repo: sha}, mergeCommitNull }
const fs = require('fs');
const cp = require('child_process');
const crypto = require('crypto');

const a = process.argv.slice(2);
const cfg = JSON.parse(fs.readFileSync(process.env.STUB_CFG, 'utf8'));
const LOG = process.env.STUB_LOG;
const REG = `${LOG}.prs`;
fs.appendFileSync(LOG, `${JSON.stringify(a)}\n`);
const reg = fs.existsSync(REG) ? JSON.parse(fs.readFileSync(REG, 'utf8')) : {};
const save = () => fs.writeFileSync(REG, JSON.stringify(reg));
const repoOf = (u) => u.split('/')[4];
const arg = (n) => a[a.indexOf(n) + 1];
const counter = (key) => { const f = `${LOG}.${key}`; const n = fs.existsSync(f) ? Number(fs.readFileSync(f, 'utf8')) : 0; fs.writeFileSync(f, String(n + 1)); return n; };
const pick = (v, repo) => (v && typeof v === 'object' && !Array.isArray(v) ? v[repo] : v);

if (a[0] === 'auth') {
  const accounts = cfg.accounts || (cfg.activeSecond ? [['someone-else', false], [cfg.active, true]] : [[cfg.active, true], ['someone-else', false]]);
  console.log(`github.com\n${accounts.map(([n, on]) => `  ✓ Logged in to github.com account ${n} (keyring)\n  - Active account: ${on}`).join('\n')}`);
} else if (a[0] === 'api' && a[1] === 'user') {
  if (cfg.apiFails) { console.error('gh: api failed'); process.exit(1); }
  const accounts = cfg.accounts || [[cfg.active, true]];
  console.log(cfg.login || (accounts.find(([, on]) => on) || [])[0] || '');
} else if (a[0] === 'pr' && a[1] === 'list') {
  const repo = arg('--repo').split('/')[1];
  const head = arg('--head');
  console.log(JSON.stringify(Object.entries(reg).filter(([, r]) => r.repo === repo && r.head === head).map(([url, r]) => ({ url, state: r.merged ? 'MERGED' : 'OPEN' }))));
} else if (a[0] === 'pr' && a[1] === 'create') {
  const slug = arg('--repo');
  if (Object.values(reg).some((r) => r.repo === slug.split('/')[1] && r.head === arg('--head'))) { console.error(`a pull request for branch "${arg('--head')}" already exists`); process.exit(1); }
  const n = counter('n') + 1;
  const url = `https://github.com/${slug}/pull/${n}`;
  reg[url] = { repo: slug.split('/')[1], head: arg('--head') };
  save();
  console.log(url);
} else if (a[0] === 'pr' && a[1] === 'checks') {
  const repo = repoOf(a[2]);
  let seq = (cfg.checks || {})[repo] || [{ name: 'ci', bucket: 'pass' }];
  if (Array.isArray(seq[0])) seq = seq[Math.min(counter(`polls.${repo}`), seq.length - 1)];
  console.log(JSON.stringify(seq));
} else if (a[0] === 'pr' && a[1] === 'view') {
  const url = a[2];
  const fields = arg('--json').split(',');
  const r = reg[url] || {};
  const full = {};
  if (url.includes('/AI-DEMO-Standalone/')) full.state = cfg.sharedState || 'MERGED';
  else {
    full.state = r.merged ? 'MERGED' : 'OPEN';
    if (fields.includes('mergeable')) { const m = pick(cfg.mergeable, r.repo) || 'MERGEABLE'; full.mergeable = Array.isArray(m) ? m[Math.min(counter(`mg.${r.repo}`), m.length - 1)] : m; }
    if (fields.includes('headRefOid')) {
      const o = (cfg.headOverride || {})[r.repo];
      full.headRefOid = o || cp.execFileSync('git', ['--git-dir', `${process.env.STUB_REMOTES}/${r.repo}.git`, 'rev-parse', `refs/heads/${r.head}`], { encoding: 'utf8' }).trim();
    }
    if (fields.includes('mergeCommit')) full.mergeCommit = cfg.mergeCommitNull ? null : { oid: crypto.createHash('sha1').update(url).digest('hex') };
  }
  console.log(JSON.stringify(Object.fromEntries(fields.filter((f) => f in full).map((f) => [f, full[f]]))));
} else if (a[0] === 'pr' && a[1] === 'merge') {
  const r = reg[a[2]];
  const want = arg('--match-head-commit');
  const real = cp.execFileSync('git', ['--git-dir', `${process.env.STUB_REMOTES}/${r.repo}.git`, 'rev-parse', `refs/heads/${r.head}`], { encoding: 'utf8' }).trim();
  if (want && want !== ((cfg.headOverride || {})[r.repo] || real)) { console.error('head branch was modified'); process.exit(1); }
  r.merged = true;
  save();
}
