// node --test scripts/colour-census.test.mjs
// A local fixture server on 127.0.0.1 (test only) serves three pages; the script loads them in dark mode.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { execFile, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { verdict, shelfUrl } from './colour-census.mjs';

const SCRIPT = path.join(process.env.PALETTE_SCRIPTS_DIR || path.dirname(fileURLToPath(import.meta.url)), 'colour-census.mjs'); // PALETTE_SCRIPTS_DIR: run against another copy
const hasPlaywright = spawnSync('python3', ['-c', 'import playwright'], { stdio: 'ignore' }).status === 0;

// light by default, the shared dark palette only under prefers-color-scheme: dark, so a pass proves the dark scheme was used
const page = (dark) => `<!doctype html><meta charset=utf-8><meta name=color-scheme content="dark light"><style>
body{margin:0;background:#fff}.card{padding:20px;margin:10px;background:#fff}button{background:#fff;min-height:40px;padding:8px 16px}
@media (prefers-color-scheme: dark){${dark}}</style><body><div class=card>card</div><button>Presenter</button>`;
const PAGES = {
  '/good': page('body{background:#0b2238}.card{background:#1b3450}button{background:#3b4149}'),
  '/bad': page('body{background:#123456}.card{background:#1b3450}button{background:#3b4149}'),
};
let server; let base; let closedPort;
before(async () => {
  server = http.createServer((req, res) => { const b = PAGES[req.url]; res.writeHead(b ? 200 : 404, { 'content-type': 'text/html' }); res.end(b || 'no'); });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
  const s = net.createServer(); await new Promise((r) => s.listen(0, '127.0.0.1', r)); closedPort = s.address().port; await new Promise((r) => s.close(r));
});
after(() => server.close());

const run = (...args) => new Promise((resolve) => execFile('node', [SCRIPT, ...args], { encoding: 'utf8' }, (err, stdout, stderr) => resolve({ code: err ? err.code : 0, stdout, stderr })));

test('verdict(): yes when everything found matches, no on a mismatch, unknown without a page colour', () => {
  const want = { bg: '#0b2238', surface: '#1b3450', control: '#3b4149' };
  assert.equal(verdict({ page: 'rgb(11, 34, 56)', card: 'rgb(27, 52, 80)', control: 'rgb(59, 65, 73)' }, want), 'yes');
  assert.equal(verdict({ page: 'rgb(11, 34, 56)', card: null, control: null }, want), 'yes');
  assert.equal(verdict({ page: 'rgb(11, 34, 56)', card: 'rgb(1, 2, 3)', control: null }, want), 'no');
  assert.equal(verdict({ page: null }, want), 'unknown');
  assert.equal(verdict({ error: 'timeout' }, want), 'unknown');
});

test('usage errors exit 2', async () => {
  assert.equal((await run()).code, 2);
  assert.equal((await run('--lab', 'x')).code, 2);
  assert.equal((await run('--from-shelf', '--lab')).code, 2); // a missing value
  assert.equal((await run('--from-shelf', '--lab', '-x')).code, 2); // a lab name never starts with '-'
  assert.equal((await run('--bogus')).code, 2);
});

test('--from-shelf uses the lab-proxy hostname, never a loopback port', () => {
  assert.equal(shelfUrl('demo-LAB'), 'https://local.ping-devops.com:8443/demo-LAB/');
});

test('pass, fail and unknown paths in one run, in dark mode', async (t) => {
  if (!hasPlaywright) return t.skip('python3 playwright not installed');
  const r = await run('--url', `good=${base}/good`, '--url', `bad=${base}/bad`, '--url', `gone=http://127.0.0.1:${closedPort}/`, '--timeout', '5000', '--json');
  const rows = Object.fromEntries(JSON.parse(r.stdout).rows.map((x) => [x.name, x]));
  assert.equal(rows.good.follows, 'yes');
  assert.deepEqual([rows.good.page, rows.good.card, rows.good.control], ['rgb(11, 34, 56)', 'rgb(27, 52, 80)', 'rgb(59, 65, 73)']);
  assert.equal(rows.bad.follows, 'no');
  assert.equal(rows.bad.page, 'rgb(18, 52, 86)');
  assert.equal(rows.gone.follows, 'unknown');
  assert.ok(rows.gone.error);
  assert.equal(r.code, 1); // a mismatch wins over an unknown
});

test('only passing pages exit 0; only unknowns exit 3', async (t) => {
  if (!hasPlaywright) return t.skip('python3 playwright not installed');
  assert.equal((await run('--url', `good=${base}/good`, '--timeout', '5000')).code, 0);
  assert.equal((await run('--url', `gone=http://127.0.0.1:${closedPort}/`, '--timeout', '3000')).code, 3);
});
