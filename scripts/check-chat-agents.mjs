#!/usr/bin/env node
/**
 * Chat-agent format guard (rules 21 + 31): every lab chat is the family's chat.
 *
 *   node scripts/check-chat-agents.mjs [--root <dir>] [--allowlist <file>] [--json]
 *                                      [--require-checkout] [--lab <name>]...
 *
 * The family has two sanctioned chat surfaces:
 *   - the shared agent-run kit (`agent-run/AgentColumn`) on a final-UI-converted lab
 *     (criterion 21: greeting, All-prompts picker, one handler, evidence; no chips= prop);
 *   - the shared chat panel (`chat-agent/ChatPanel`) where a presenter drives the lab's
 *     flow conversationally (rule 31; vendored byte-for-byte — the lab's own pin test
 *     guards the bytes, this guard only guards PRESENCE).
 *
 * A lab that calls `/api/agent` or `/api/chat` from its web UI with NEITHER import, and
 * that renders its own `<textarea>` composer, has a hand-rolled chat: a fourth version of
 * the interface the owner ruled out. This guard reports it and fails, unless the lab is on
 * the allowlist (`scripts/chat-agent-allowlist.txt`, one `<lab> <reason>` per line, reasons
 * seeded from docs/CHAT-DRIVER-SWEEP.md). An allowlist entry that no longer matches a
 * hand-rolled chat is stale and fails the run: the list only shrinks.
 *
 * Path-segment rule: `/api/agent-graph` and `/api/agentcore-console` are NOT chat callers;
 * only the exact segments `/api/agent` and `/api/chat` (optionally followed by / ? " ' or
 * end of string) count.
 *
 *   --lab <name>        also enforce the retired chips= contract, even when a separate
 *                       hand-rolled-chat allowlist waiver exists. A fleet run reports pending
 *                       chips migrations as chipsNote (advisory, exit 0); a targeted run fails.
 *   --require-checkout  fail when a lab named in scripts/chat-agent-enforced.txt is not on
 *                       disk (CI inits exactly those submodules; a missing enforced lab
 *                       must not pass silently). Local runs default to warn; locally an
 *                       allowlisted lab that is merely absent is a warning too (absence
 *                       proves nothing), while a lab ON DISK that no longer matches its
 *                       entry is a hard stale failure in every mode.
 *   --json              machine output: { root, summary, records }.
 *
 * It never writes to a lab. Cost: one directory walk per lab.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DEFAULT = path.join(HERE, '..', 'standalone');
export const ALLOWLIST_DEFAULT = path.join(HERE, 'chat-agent-allowlist.txt');
export const ENFORCED_DEFAULT = path.join(HERE, 'chat-agent-enforced.txt');

const SKIP = /(^|\/)(node_modules|dist|build|coverage|\.git)(\/|$)/;
const SCAN_EXT = new Set(['.jsx', '.js']);
// One chat-caller regex, segment-anchored: /api/agent and /api/chat, optionally with a
// continuation (/api/chat/meta), a query, or a quote/end — never /api/agent-graph.
// Known blind spot (accepted, documented): a path built by template interpolation
// (`${base}/api/chat`) or an absolute URL does not match; no current lab builds calls
// that way, and the sweep's own-endpoint rows cover labs whose paths differ.
const CHAT_CALL = /["'`]\/api\/(?:agent|chat)(?:[/?#"'`]|$)/;
const TEXTAREA = /<textarea[\s/>]/i;
// The two sanctioned imports (path suffix match so `../agent-run/AgentColumn.jsx` counts;
// `.js` and `.jsx` both accepted — a lab may vendor the kit as either).
const KIT_IMPORT = /from\s+["'][^"']*(?:agent-run\/AgentColumn(?:\.jsx?)?|chat-agent\/ChatPanel(?:\.jsx?)?)["']/;
// Criterion 21 is one All-prompts menu: the old chips= surface is retired.
const CHIPS = /\bchips\s*=/;

const parseListFile = (file) => (fs.existsSync(file)
  ? fs.readFileSync(file, 'utf8').split('\n')
    .map((l) => l.replace(/#.*$/, '').trim()).filter(Boolean)
  : []);

/** One web-source file's chat signals. `text`/`rel` are derived once per file. */
export function classifyFile(rel, text) {
  const kit = KIT_IMPORT.test(text);
  const callsChat = CHAT_CALL.test(text);
  const composer = TEXTAREA.test(text);
  const chips = CHIPS.test(text);
  // A hand-rolled chat: it talks to the chat API and renders its own composer, and it is
  // not a file that uses the sanctioned component. An api.js helper calls the API without
  // rendering anything, so it is never a finding by itself.
  const handRolled = !kit && callsChat && composer;
  return { rel, kit, callsChat, composer, handRolled, chips };
}

/** Walk one lab's web sources and classify the lab. */
export function classifyLab(labDir) {
  const files = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, entry.name);
      if (entry.isDirectory()) { if (!SKIP.test(p)) walk(p); continue; }
      if (!SCAN_EXT.has(path.extname(entry.name)) || /\.test\./.test(entry.name)) continue;
      let text; try { text = fs.readFileSync(p, 'utf8'); } catch { continue; }
      files.push(classifyFile(path.relative(labDir, p).split(path.sep).join('/'), text));
    }
  };
  const web = path.join(labDir, 'web', 'src');
  if (fs.existsSync(web)) walk(web);
  // Files that call the chat API from a lab-local api helper count as chat plumbing only
  // when some component renders the composer; keep both views for the report.
  const chatFiles = files.filter((f) => f.callsChat);
  const kitFiles = files.filter((f) => f.kit);
  const handRolled = files.filter((f) => f.handRolled);
  const chipsFiles = files.filter((f) => f.kit && f.chips);
  const hasChat = chatFiles.length > 0 || handRolled.length > 0;
  const usesKit = kitFiles.length > 0;
  let status;
  if (!hasChat) status = 'no-chat';
  else if (usesKit && handRolled.length === 0) status = 'kit';
  else if (usesKit) status = 'kit-plus-extra';
  else status = 'own-ui';
  return { hasChat, usesKit, status, chatFiles: chatFiles.map((f) => f.rel), kitFiles: kitFiles.map((f) => f.rel), handRolled: handRolled.map((f) => f.rel), chipsFiles: chipsFiles.map((f) => f.rel) };
}

/** The whole fleet scan. Labs are directories under root (missing ones are skipped). */
export function scanFleet({ root = ROOT_DEFAULT, allowlistFile = ALLOWLIST_DEFAULT, labs = [] } = {}) {
  const allow = new Map(parseListFile(allowlistFile).map((l) => {
    const i = l.indexOf(' ');
    const name = i < 0 ? l : l.slice(0, i);
    const reason = i < 0 ? '' : l.slice(i + 1).trim();
    // `own-endpoint:` marks a lab whose chat runs over its own API path (not /api/agent or
    // /api/chat): the guard cannot see that chat, so only its sweep row governs it.
    return [name, { reason, ownEndpoint: /own-endpoint:/.test(reason) }];
  }));
  const names = labs.length ? labs : fs.readdirSync(root)
    .filter((d) => fs.existsSync(path.join(root, d, 'web', 'src')))
    .sort();
  const records = [];
  for (const name of names) {
    const dir = path.join(root, name);
    if (!fs.existsSync(path.join(dir, 'web', 'src'))) { records.push({ lab: name, status: 'missing', allowlisted: allow.has(name) }); continue; }
    const c = classifyLab(dir);
    const allowlisted = allow.has(name);
    const chipsNote = c.chipsFiles.length
      ? `retired chips= prop on the agent column: ${c.chipsFiles.join(', ')}`
      : null;
    const finding = c.status === 'own-ui' && !allowlisted
      ? `hand-rolled chat (no shared agent-run/AgentColumn or chat-agent/ChatPanel import): ${c.handRolled.join(', ')}`
      : c.status === 'kit-plus-extra'
        ? `a sanctioned chat exists, but a second hand-rolled composer was found: ${c.handRolled.join(', ')}`
        : null;
    const chipsFinding = !finding && chipsNote && labs.includes(name) ? chipsNote : null;
    records.push({ lab: name, status: c.status, allowlisted, finding: finding || chipsFinding, chipsNote, ...c });
  }
  // A stale allowlist entry is itself a failure: the list only shrinks. "Stale" means the
  // lab is ON DISK and no longer carries a hand-rolled chat surface (adopted the kit, or
  // lost its chat). A lab that is merely ABSENT (not checked out / empty gitlink) is a
  // different state: it cannot prove staleness, so it is reported as `absentAllowlist`
  // (part of the exit code only under --require-checkout, where CI guarantees the checkout;
  // locally it is a warning, so a partial checkout still yields a usable targeted run).
  // Labs with their own chat endpoint (never /api/agent|/api/chat) are exempt by design:
  // the guard's signal is the family chat contract, and their sweep rows govern them.
  const stale = [...allow.entries()]
    .filter(([l, a]) => {
      if (a.ownEndpoint) return false;
      const rec = records.find((r) => r.lab === l);
      return rec && rec.status !== 'missing' && (rec.status === 'no-chat' || rec.status === 'kit') && rec.chipsFiles.length === 0;
    })
    .map(([l]) => l);
  const absentAllowlist = [...allow.entries()]
    .filter(([l, a]) => {
      if (a.ownEndpoint) return false;
      const rec = records.find((r) => r.lab === l);
      return !rec || rec.status === 'missing';
    })
    .map(([l]) => l);
  const findings = records.filter((r) => r.finding);
  const chipsMigrations = records.filter((r) => r.chipsNote).length;
  return { root, summary: { labs: records.length, findings: findings.length, chipsMigrations, stale: stale.length, absent: absentAllowlist.length }, records, staleAllowlist: stale, absentAllowlist };
}

export function main(argv = process.argv.slice(2)) {
  const has = (f) => argv.includes(f);
  const val = (f, d) => { const i = argv.indexOf(f); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };
  const result = scanFleet({
    root: val('--root', ROOT_DEFAULT),
    allowlistFile: val('--allowlist', ALLOWLIST_DEFAULT),
    labs: argv.flatMap((a, i) => (a === '--lab' && argv[i + 1] ? [argv[i + 1]] : [])),
  });
  if (has('--json')) { console.log(JSON.stringify(result, null, 1)); }
  else {
    for (const r of result.records) {
      if (r.status === 'missing') console.log(`skip (missing): ${r.lab}`);
      else console.log(`${r.finding ? 'FAIL' : 'ok '} ${r.lab}  ${r.status}${r.finding ? ` — ${r.finding}` : r.chipsNote ? ` — migration: ${r.chipsNote}` : ''}${r.allowlisted ? '  [allowlisted]' : ''}`);
    }
    for (const s of result.staleAllowlist) console.log(`FAIL stale allowlist entry: ${s} (the lab is on disk and no longer carries a hand-rolled chat — remove the line)`);
    for (const a of result.absentAllowlist) console.log(`warn allowlist lab not on disk: ${a} (absence proves nothing; run with the lab checked out to test staleness)`);
    console.log(`chat-agent guard: ${result.summary.labs} labs, ${result.summary.findings} finding(s), ${result.summary.chipsMigrations} chips migration note(s), ${result.summary.stale} stale, ${result.summary.absent} absent allowlist entr(ies)`);
  }
  // Exit 1 on a finding, on a PROVEN stale entry, or — under --require-checkout (CI) — on
  // an absent allowlist/enforced lab, where the checkout is guaranteed and absence is real.
  let code = result.summary.findings || result.summary.stale ? 1 : 0;
  if (has('--require-checkout')) {
    for (const a of result.absentAllowlist) { console.log(`FAIL allowlist lab not checked out: ${a} (git submodule update --init standalone/${a})`); code = 1; }
    const enforced = parseListFile(ENFORCED_DEFAULT).map((l) => l.split(/\s+/)[0]).filter(Boolean);
    const missing = enforced.filter((l) => !fs.existsSync(path.join(val('--root', ROOT_DEFAULT), l, 'web', 'src')));
    for (const m of missing) { console.log(`FAIL enforced lab not checked out: ${m} (git submodule update --init standalone/${m})`); code = 1; }
  }
  return code;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(main());
