#!/usr/bin/env node
// recordings (shared; pin recordings.sha256): before a lab captures, its Mock text must pass this check (owner, 2026-12-07).
// A recording borrows the Mock run's words (labels, narratives, spec text, the reply) and, where a Real value is not kept, its values.
// findLeaks stays strict and never trusts Mock text, so a Mock label it reads as a credential refuses every capture. This lists them.
//
//   node check-mock-text.mjs <lab dir>
//
// <lab dir>/recordings/recordings.config.json gives cast, realHosts and extraClaims, and "mockRuns": a module path (relative to the
// lab dir) whose `mockRuns` export (or default export) is an array of Mock runs, or a function returning one (sync or async).
// Each run goes through the scrubber as if Real had matched Mock exactly (allowlistRun with itself as the Mock run), then findLeaks.
// Every refusal is listed with its path and the rule it hit. Mock prose hit by a credential rule is also shown, credential hidden, so it
// can be reworded; no other value is ever printed (a lab's Mock may read real values).
// Exit 0 when nothing is refused, 1 when anything is, 2 on a usage error.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { allowlistRun, findLeaks, scrubCreds, ScrubError } from './scrub.mjs';
import { CONFIG_FILE } from './replay.mjs';

const at = (root, where) => {
  let v = root;
  for (const m of where.replace(/^recording/, '').matchAll(/\.([^.[\]]+)|\[(\d+)\]/g)) { if (v == null) return undefined; v = v[m[1] ?? Number(m[2])]; }
  return v;
};
// Mock prose (hop text, spec text, stage and decision words, the reply): the only place a refusal is wording to change.
const PROSE = /^recording(?:\.reply|\.hops\[\d+\]\.(?:label|title|narrative|fact|note|answeredBy|spec\..+|stages\[\d+\]\.(?:name|note)|decision\.(?:by|reasons(?:\[\d+\])?)))$/;
// A lab's Mock may read real values (an .env), so a value is never printed: a credential-rule hit in Mock prose is shown with the
// credential hidden (the wording to change); any other hit (a UUID, host, email, id, header or body value) gives its path and rule only.
const show = (v, where, rule) => {
  if (typeof v !== 'string' || !PROSE.test(where) || !rule.endsWith('(credential)')) return '';
  const s = JSON.stringify(scrubCreds(v));
  return s.length > 120 ? `${s.slice(0, 117)}...` : s;
};

/** runs: Mock runs; config: { cast, realHosts, extraClaims }. Returns [{ run, where, rule, text }]; a run the scrubber refuses outright gives one row. */
export function checkMockText(runs, config = {}) {
  const out = [];
  runs.forEach((run, i) => {
    const name = `${run?.useCase ?? `run ${i + 1}`}`;
    const opts = { ...config, mock: run, now: () => new Date(Number.isFinite(run?.startedAt) ? run.startedAt : 0) };
    let rec;
    try { rec = allowlistRun({ startedAt: 0, ...run }, opts); } catch (e) { out.push({ run: name, where: 'recording', rule: e instanceof ScrubError ? e.message : String(e), text: '' }); return; }
    for (const leak of findLeaks(rec, config)) {
      const cut = leak.indexOf(': ');
      const where = leak.slice(0, cut);
      const rule = leak.slice(cut + 2);
      out.push({ run: name, where, rule, text: show(at(rec, where), where, rule) });
    }
  });
  return out;
}

async function main(argv) {
  const dir = argv[0];
  if (!dir || argv.length > 1) { console.error('usage: node check-mock-text.mjs <lab dir>'); return 2; }
  const cfgFile = path.join(dir, 'recordings', CONFIG_FILE);
  let config;
  try { config = JSON.parse(fs.readFileSync(cfgFile, 'utf8')); } catch (e) { console.error(`${cfgFile}: ${e.code === 'ENOENT' ? 'missing' : 'not valid JSON'}`); return 2; }
  if (typeof config.mockRuns !== 'string') { console.error(`${cfgFile}: set "mockRuns" to the module that exports the lab's Mock runs`); return 2; }
  let runs;
  try {
    const mod = await import(pathToFileURL(path.resolve(dir, config.mockRuns)).href);
    runs = mod.mockRuns ?? mod.default;
    if (typeof runs === 'function') runs = await runs();
  } catch (e) {
    // The lab's own error text may hold a value it read: only its kind is printed.
    console.error(`${config.mockRuns}: could not load the Mock runs (${e?.name || 'error'}${e?.code ? ` ${e.code}` : ''})`);
    return 2;
  }
  if (!Array.isArray(runs) || !runs.length) { console.error(`${config.mockRuns}: no Mock runs exported`); return 2; }
  const rows = checkMockText(runs, config);
  for (const r of rows) console.log(`${r.run}  ${r.where}  [${r.rule}]${r.text ? `  ${r.text}` : ''}`);
  console.log(rows.length ? `check-mock-text: ${rows.length} refused in ${runs.length} Mock run(s): reword each flagged Mock string; never loosen findLeaks` : `check-mock-text: ${runs.length} Mock run(s) pass`);
  return rows.length ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = await main(process.argv.slice(2));
