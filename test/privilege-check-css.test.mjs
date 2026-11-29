// Runs in this repo's CI (node --test test/*.test.mjs, no dependencies).
// The gateway card (shared/privilege-check/privilege-check.css) must read only tokens that standalone-ui.css defines,
// and that standalone-ui.css re-defines for dark. A token no stylesheet defines silently falls back to its light
// literal, so the card stayed white in dark mode while the page text turned light: white on white (2026-11-19 --box,
// 2026-11-29 retro-check; the same trap hid --ping-red, a red that was a light value in both themes).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const shared = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'shared');
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const card = strip(fs.readFileSync(path.join(shared, 'privilege-check', 'privilege-check.css'), 'utf8'));
const ui = strip(fs.readFileSync(path.join(shared, 'standalone-ui.css'), 'utf8'));

const definedIn = (css) => new Set([...css.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]));
const readsIn = (css) => [...css.matchAll(/var\(\s*(--[\w-]+)/g)].map((m) => m[1]);
// the tokens standalone-ui.css redefines for the dark theme (inside the dark blocks, not the light :root)
const darkBlocks = [...ui.matchAll(/(?::root:not\(\[data-theme="light"\]\)|:root\[data-theme="dark"\])\s*\{([^}]*)\}/g)].map((m) => m[1]).join('\n');

test('every token the card reads is defined by the card itself or by standalone-ui.css', () => {
  const known = new Set([...definedIn(ui), ...definedIn(card)]);
  const missing = [...new Set(readsIn(card))].filter((t) => !known.has(t));
  assert.deepEqual(missing, [], `undefined token(s) in privilege-check.css: ${missing.join(', ')}`);
});

test('the card surface, text, border, muted and error tokens follow the dark theme', () => {
  // each card token must be defined from a shared token that the dark blocks redefine (surface, text, border, muted, danger-text)
  const dark = definedIn(darkBlocks);
  for (const [cardToken, shared_] of [['--pcard-box', '--surface'], ['--pcard-text', '--text'], ['--pcard-border', '--border'], ['--pcard-muted', '--muted'], ['--pcard-error', '--danger-text']]) {
    const m = card.match(new RegExp(`${cardToken}:\\s*var\\(\\s*(--[\\w-]+)`));
    assert.ok(m, `${cardToken} is defined from a shared token`);
    assert.equal(m[1], shared_, `${cardToken} reads ${shared_}`);
    assert.ok(dark.has(shared_), `${shared_} is redefined for dark in standalone-ui.css`);
  }
});

test('the card CSS keeps the family rules: no own prefers-color-scheme, no !important, no italics, no purple', () => {
  assert.doesNotMatch(card, /prefers-color-scheme/);
  assert.doesNotMatch(card, /!important/);
  assert.doesNotMatch(card, /font-style:\s*italic/);
  // colour literals only on a token definition line (the checker's allowance)
  const stray = card.split('\n').filter((l) => /#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/.test(l) && !/^\s*--[\w-]+:\s*var\(/.test(l));
  assert.deepEqual(stray, []);
});
