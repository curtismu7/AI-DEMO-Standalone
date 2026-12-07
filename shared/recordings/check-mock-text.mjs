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
// Every refusal is listed with its path and the rule it hit, never any part of the value: a lab's Mock may read real values (an .env).
// The path (hops[4].label) is enough to find the string in the lab's files. A run is named by its useCase only when that is an id.
// Exit 0 when nothing is refused, 1 when anything is, 2 on a usage error or a module that cannot be read.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { allowlistRun, findLeaks, ScrubError } from './scrub.mjs';
import { CONFIG_FILE } from './replay.mjs';

// The use-case id rule of allowlistRun (scrub.mjs): anything else may be a description or a value, so the run is named by position.
const USE_CASE_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,47}$/;
// An error's kind only: its message may hold a value the lab read. The scrubber's own refusals never echo a value.
const kind = (e) => (e instanceof ScrubError ? e.message : typeof e?.name === 'string' && /^[A-Za-z]{1,40}$/.test(e.name) ? e.name : 'error');

/** runs: Mock runs; config: { cast, realHosts, extraClaims }. Returns [{ run, where, rule }]; a run that cannot be scrubbed gives one row. */
export function checkMockText(runs, config = {}) {
  const out = [];
  runs.forEach((run, i) => {
    let name = `run ${i + 1}`;
    try {
      const uc = run?.useCase;
      if (typeof uc === 'string' && USE_CASE_ID.test(uc)) name = uc;
      const rec = allowlistRun({ startedAt: 0, ...run }, { ...config, mock: run, now: () => new Date(0) });
      for (const leak of findLeaks(rec, config)) {
        const cut = leak.indexOf(': ');
        out.push({ run: name, where: leak.slice(0, cut), rule: leak.slice(cut + 2) });
      }
    } catch (e) { out.push({ run: name, where: 'recording', rule: kind(e) }); }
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
    console.error(`${config.mockRuns}: could not load the Mock runs (${kind(e)})`);
    return 2;
  }
  if (!Array.isArray(runs) || !runs.length) { console.error(`${config.mockRuns}: no Mock runs exported`); return 2; }
  const rows = checkMockText(runs, config);
  for (const r of rows) console.log(`${r.run}  ${r.where}  [${r.rule}]`);
  console.log(rows.length ? `check-mock-text: ${rows.length} refused in ${runs.length} Mock run(s): reword each flagged Mock string; never loosen findLeaks` : `check-mock-text: ${runs.length} Mock run(s) pass`);
  return rows.length ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { process.exitCode = await main(process.argv.slice(2)); } catch (e) { console.error(`check-mock-text: stopped (${kind(e)})`); process.exitCode = 2; }
}
