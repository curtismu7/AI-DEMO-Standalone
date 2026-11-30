#!/usr/bin/env node
/**
 * Dark-mode colour census: does each lab's front page paint from the shared palette?
 *
 *   node scripts/colour-census.mjs --url <name>=<url> [--url ...] [--json]
 *   node scripts/colour-census.mjs --from-shelf --lab <name> [--lab ...] [--json]
 *
 * Loads each URL in a real browser with the DARK colour scheme and reads three computed backgrounds:
 *   page     body (or #root / html when body is transparent)      expected --bg         #0b2238
 *   card     first .card / .panel / [class*=card|panel]            expected --surface    #1b3450
 *   control  first secondary button, else input or select          expected --control-bg #3b4149
 * Verdict per lab: yes (everything found matches), no (something found differs), unknown (page did not load, or no
 * page background could be read). Override the expectations with --expect-bg / --expect-surface / --expect-control
 * (hex). --from-shelf builds https://local.ping-devops.com:8443/<lab>/ (the lab-proxy hostname; never a raw loopback
 * port). --timeout <ms> per page (default 20000). Exit: 0 all yes, 1 any no, 2 usage, 3 only unknowns (no mismatch).
 *
 * Run it after a rollout (scripts/rollout-palette.mjs) to confirm the labs really follow the shared palette.
 *
 * Browser: python3 with the `playwright` package and its Chromium (the webapp-testing skill's toolchain; node
 * playwright is not installed here). It is used through a subprocess, so the repo gains no dependency. If python3
 * playwright is missing the script says so and exits 2.
 */
import { spawnSync } from 'node:child_process';
import { takeValue, assertLab } from './lib/cli.mjs';

const DEFAULTS = { bg: '#0b2238', surface: '#1b3450', control: '#3b4149' };

const PY = String.raw`
import json, os, sys
from playwright.sync_api import sync_playwright
JS = """() => {
  const clear = (c) => !c || c === 'transparent' || /rgba\\(0, 0, 0, 0\\)/.test(c);
  const bg = (e) => getComputedStyle(e).backgroundColor;
  const seen = (e) => { const r = e.getBoundingClientRect(); return r.width > 40 && r.height > 12; };
  const first = (sel) => [...document.querySelectorAll(sel)].find(seen);
  const page = [document.body, document.querySelector('#root'), document.documentElement].filter(Boolean).map(bg).find((c) => !clear(c)) || null;
  const card = first('.card, .panel, [class*="card" i], [class*="panel" i]');
  const control = first('button:not(.primary):not([aria-pressed="true"]):not([aria-selected="true"]):not(:disabled)')
    || first('input:not([type=checkbox]):not([type=radio]):not([type=hidden]), select');
  return { page, card: card ? bg(card) : null, control: control ? bg(control) : null };
}"""
urls = json.loads(os.environ['CENSUS_URLS']); timeout = int(os.environ['CENSUS_TIMEOUT'])
out = []
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(color_scheme='dark', ignore_https_errors=True, viewport={'width': 1280, 'height': 900})
    for name, url in urls:
        pg = ctx.new_page()
        try:
            pg.goto(url, wait_until='load', timeout=timeout)
            pg.wait_for_timeout(800)  # SPAs paint after load
            out.append({'name': name, 'url': url, **pg.evaluate(JS)})
        except Exception as e:
            out.append({'name': name, 'url': url, 'error': str(e).splitlines()[0][:160]})
        pg.close()
    b.close()
print(json.dumps(out))
`;

const rgb = (hex) => {
  const h = hex.replace('#', '');
  return `rgb(${[0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).join(', ')})`;
};

export function verdict(row, expect) {
  if (row.error || !row.page) return 'unknown';
  const pairs = [['page', expect.bg], ['card', expect.surface], ['control', expect.control]];
  return pairs.every(([k, want]) => row[k] === null || row[k] === rgb(want)) ? 'yes' : 'no';
}

export const shelfUrl = (lab) => `https://local.ping-devops.com:8443/${lab}/`; // the lab-proxy hostname, never a raw loopback port

const USAGE = 'usage: node scripts/colour-census.mjs (--url <name>=<url>)... | (--from-shelf --lab <name>...) [--json] [--timeout <ms>] [--expect-bg <hex>] [--expect-surface <hex>] [--expect-control <hex>]';

function parseArgs(argv) {
  const o = { urls: [], labs: [], fromShelf: false, json: false, timeout: 20000, expect: { ...DEFAULTS } };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    const val = () => { const v = takeValue(argv, i, a); i += 1; return v; };
    if (a === '--json') o.json = true;
    else if (a === '--from-shelf') o.fromShelf = true;
    else if (a === '--lab') o.labs.push(assertLab(val()));
    else if (a === '--timeout') o.timeout = Number(val());
    else if (a === '--expect-bg') o.expect.bg = val();
    else if (a === '--expect-surface') o.expect.surface = val();
    else if (a === '--expect-control') o.expect.control = val();
    else if (a === '--url') {
      const [name, ...rest] = val().split('=');
      if (!name || !rest.length) throw new Error('--url needs name=url');
      o.urls.push([assertLab(name), rest.join('=')]);
    } else throw new Error(`unknown option ${a}`);
  }
  if (o.fromShelf) for (const l of o.labs) o.urls.push([l, shelfUrl(l)]);
  else if (o.labs.length) throw new Error('--lab needs --from-shelf (or give --url name=url)');
  if (!o.urls.length) throw new Error('nothing to check: give --url name=url or --from-shelf --lab <name>');
  return o;
}

function main() {
  let o;
  try { o = parseArgs(process.argv.slice(2)); } catch (e) { console.error(`${e.message}\n${USAGE}`); process.exit(2); }
  const r = spawnSync('python3', ['-c', PY], { encoding: 'utf8', env: { ...process.env, CENSUS_URLS: JSON.stringify(o.urls), CENSUS_TIMEOUT: String(o.timeout) } });
  if (r.status !== 0) {
    console.error(/No module named 'playwright'/.test(r.stderr) ? 'python3 playwright is not installed (pip install playwright; playwright install chromium)' : r.stderr.trim().split('\n').slice(-3).join('\n'));
    process.exit(2);
  }
  const rows = JSON.parse(r.stdout.trim().split('\n').pop()).map((x) => ({ ...x, follows: verdict(x, o.expect) }));
  if (o.json) console.log(JSON.stringify({ expected: o.expect, rows }, null, 2));
  else {
    const w = Math.max(4, ...rows.map((x) => x.name.length));
    console.log(`${'lab'.padEnd(w)}  ${'page'.padEnd(20)} ${'card'.padEnd(20)} ${'control'.padEnd(20)} follows shared palette`);
    for (const x of rows) console.log(`${x.name.padEnd(w)}  ${(x.page ?? '-').padEnd(20)} ${(x.card ?? '-').padEnd(20)} ${(x.control ?? '-').padEnd(20)} ${x.follows}${x.error ? ` (${x.error})` : ''}`);
    console.log(`expected: page ${rgb(o.expect.bg)}, card ${rgb(o.expect.surface)}, control ${rgb(o.expect.control)}`);
  }
  const no = rows.some((x) => x.follows === 'no');
  process.exitCode = no ? 1 : rows.some((x) => x.follows === 'unknown') ? 3 : 0;
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) main();
