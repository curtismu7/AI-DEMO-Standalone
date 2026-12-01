// The pin protects every vendored source, stylesheet, test and branding file.
// The regeneration header and byte-equality gate also protect the mock copies.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, 'shared', 'agent-run');
const PIN = path.join(DIR, 'agent-run.sha256');

function entries(dir, pin) {
  return fs.readFileSync(pin, 'utf8').split('\n').map((line) => line.trim()).filter((line) => line && !line.startsWith('#')).map((line) => {
    const [hash, ...parts] = line.split(/\s+/);
    return { hash, file: parts.join(' ') };
  });
}
function digest(file) { return createHash('sha256').update(fs.readFileSync(file)).digest('hex'); }

test('agent-run.sha256 pins every vendored file, including the current CSS, with no omissions', () => {
  const manifest = entries(DIR, PIN);
  const expected = fs.readdirSync(DIR, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => path.relative(DIR, path.join(e.parentPath, e.name)).split(path.sep).join('/')).filter((name) => !name.endsWith('.sha256') && name !== 'README.md').sort();
  assert.deepEqual(manifest.map((e) => e.file).sort(), expected);
  for (const entry of manifest) assert.equal(digest(path.join(DIR, entry.file)), entry.hash, `${entry.file} differs from its pin`);
});

test('agent-run README names the correct regeneration command', () => {
  const readme = fs.readFileSync(path.join(DIR, 'README.md'), 'utf8');
  assert.match(readme, /Regenerate `agent-run\.sha256` with the command in its first line/);
  const pin = fs.readFileSync(PIN, 'utf8');
  assert.match(pin.split('\n')[0], /^# sha256 of the files apps copy unchanged into web\/src\/agent-run\/\. Re-pin: (?:LC_ALL=C )?shasum -a 256 .* > agent-run\.sha256$/);
  const command = pin.split('\n')[0].split('Re-pin: ')[1].replace(/\s*>\s*agent-run\.sha256\s*$/, '');
  const generated = spawnSync(command, { cwd: DIR, shell: '/bin/sh', encoding: 'utf8' });
  assert.equal(generated.status, 0, generated.stderr);
  assert.deepEqual(generated.stdout.trim().split('\n'), pin.trim().split('\n').slice(1));
});

test('agent-run CSS uses tokens and the final-UI floor, edges and uncapped panes', () => {
  const css = fs.readFileSync(path.join(DIR, 'agent-run.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const declarations = [...css.matchAll(/(^|[;{])\s*(font(?:-size)?)\s*:\s*([^;}]+)/gm)].map((m) => ({ property: m[2], value: m[3].trim() }));
  assert.ok(declarations.length > 0);
  for (const { property, value } of declarations) {
    assert.doesNotMatch(value, /(?:^|[^\w.-])(?:\d*\.)?\d+px\b/, `${property} uses a literal pixel type size: ${value}`);
    assert.match(value, /var\(--fs-(?:xs|sm|md|lg|xl|2xl)\)|^inherit$/, `${property} must use the shared type scale: ${value}`);
  }
  assert.doesNotMatch(css, /text-transform:\s*uppercase|letter-spacing:\s*0\.0[468]em/);
  assert.doesNotMatch(css, /\.approval\s*\{[^}]*border-left:\s*[2-9]/);
  assert.doesNotMatch(css, /\.wtt__groups\s*\{[^}]*max-height:\s*132px/);
  assert.doesNotMatch(css, /\.evcol \.sdp\s*\{[^}]*max-height:\s*380px/);
  assert.doesNotMatch(css, /\.agentcol\[data-talking\]\s*\.agentcol__foot\s*\{[^}]*max-height:\s*108px/);
  assert.match(css, /\.step-num\s*\{[^}]*var\(--/);
  assert.match(css, /\.flow-arrow \.react-flow__edge-path\s*\{[^}]*stroke-dasharray:\s*6 8/);
  assert.match(css, /\.flow-arrow--seen \.react-flow__edge-path\s*\{[^}]*stroke-dasharray:\s*none/);
  assert.match(css, /\.evcol \.flow-canvas \.dk-label--on\s*\{[^}]*color:\s*var\(--text\)/);
});
