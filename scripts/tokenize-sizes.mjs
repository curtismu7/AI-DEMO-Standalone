#!/usr/bin/env node
/**
 * Size-token codemod (kit round 6, A0; handoff docs/HANDOFF-2026-12-07-consumer-agent-ui.md).
 *
 * Replaces a literal type size, radius or spacing value with the shared token that has EXACTLY that value
 * (same number, same unit), so the computed value is unchanged and a later change to the token reaches it:
 *   font-size                          0.8125rem -> var(--fs-xs) ... (rem values of --fs-*)
 *   border-radius, border-*-radius     6px -> var(--r-sm) ...        (px values of --r-*)
 *   padding*, margin*, gap, row-gap, column-gap   8px -> var(--s-2) ... (px values of --s-*)
 * The token values are read from shared/standalone-ui.css (:root), never hard-coded here.
 * Never touched: custom-property definitions, negative values, a value with another unit (0.5rem padding stays),
 * anything inside a var() fallback, other properties. A value with no token of that exact value stays literal.
 *
 *   node scripts/tokenize-sizes.mjs --check <file.css ...>   exit 1 and list what would change
 *   node scripts/tokenize-sizes.mjs --write <file.css ...>   rewrite in place
 * Labs run it in their own Phase B PR on their own CSS; the shared kit sheets ran it in A0.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const SHARED_SHEET = path.resolve(HERE, '..', 'shared', 'standalone-ui.css');

const FAMILIES = [
  { prefix: 'fs', props: /^font-size$/ },
  { prefix: 'r', props: /^border(?:-(?:top|bottom)-(?:left|right))?-radius$/ },
  { prefix: 's', props: /^(?:padding|margin)(?:-(?:top|right|bottom|left|block|inline)(?:-(?:start|end))?)?$|^(?:row-|column-)?gap$/ },
];

/** The size tokens defined in the first :root block of a sheet: { fs: Map(value -> name), r: ..., s: ... } and name -> value. */
export function readTokens(css = fs.readFileSync(SHARED_SHEET, 'utf8')) {
  const root = /:root\s*\{([\s\S]*?)\n\}/.exec(css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')));
  const byValue = { fs: new Map(), r: new Map(), s: new Map() };
  const byName = new Map();
  if (!root) return { byValue, byName };
  for (const m of root[1].matchAll(/(--(fs|r|s)-[\w-]+)\s*:\s*([^;]+);/g)) {
    const [, name, fam, raw] = m;
    const value = raw.trim();
    byName.set(name, value);
    if (/^\d*\.?\d+(?:px|rem)$/.test(value) && !byValue[fam].has(value)) byValue[fam].set(value, name);
  }
  return { byValue, byName };
}

/** Walk the declarations of a stylesheet, calling fn(prop, value) for each; returns the sheet with values replaced. */
function mapDecls(css, fn) {
  let out = '';
  let i = 0;
  // Find "prop: value" after { or ; on a copy with comments blanked (same length), so a comment between
  // declarations hides nothing; a declaration with a comment inside its value is left alone.
  const masked = css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
  const re = /([{;]\s*)([a-zA-Z-]+)(\s*:\s*)([^;{}]*)/g;
  let m;
  while ((m = re.exec(masked))) {
    const [, lead, prop, colon] = m;
    const start = m.index + lead.length + prop.length + colon.length;
    const end = m.index + m[0].length;
    const value = css.slice(start, end);
    if (prop.startsWith('--') || value.includes('/*')) continue;
    const next = fn(prop.toLowerCase(), value);
    if (next === value) continue;
    out += css.slice(i, start) + next;
    i = end;
  }
  return out + css.slice(i);
}

/** Replace a literal with its token where one property family has a token of exactly that value. */
export function tokenize(css, tokens = readTokens()) {
  return mapDecls(css, (prop, value) => {
    const fam = FAMILIES.find((f) => f.props.test(prop));
    if (!fam) return value;
    const map = tokens.byValue[fam.prefix];
    // Leave var(...) groups (including fallbacks) alone: blank them while scanning, then restore.
    const held = [];
    const masked = value.replace(/var\([^()]*(?:\([^()]*\)[^()]*)*\)/g, (v) => `\u0000${held.push(v) - 1}\u0000`);
    const swapped = masked.replace(/(^|[\s(,])(\d*\.?\d+(?:px|rem))(?![\w.%-])/g, (whole, pre, lit) => (map.has(lit) ? `${pre}var(${map.get(lit)})` : whole));
    return swapped.replace(/\u0000(\d+)\u0000/g, (_, n) => held[Number(n)]);
  });
}

/** The inverse, for proofs: every var(--fs|r|s-*) with a known value is replaced by that value. */
export function expand(css, tokens = readTokens()) {
  return css.replace(/var\((--(?:fs|r|s)-[\w-]+)\)/g, (whole, name) => tokens.byName.get(name) ?? whole);
}

function main() {
  const [mode, ...files] = process.argv.slice(2);
  if (!['--check', '--write'].includes(mode) || !files.length) {
    console.error('usage: tokenize-sizes.mjs --check|--write <file.css ...>');
    process.exit(2);
  }
  const tokens = readTokens();
  let pending = 0;
  for (const f of files) {
    const before = fs.readFileSync(f, 'utf8');
    const after = tokenize(before, tokens);
    if (after === before) continue;
    const changed = before.split('\n').filter((l, n) => l !== after.split('\n')[n]).length;
    pending += changed;
    if (mode === '--write') fs.writeFileSync(f, after);
    console.log(`${mode === '--write' ? 'rewrote' : 'would rewrite'} ${changed} line(s) in ${f}`);
  }
  if (mode === '--check' && pending) process.exit(1);
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) main();
