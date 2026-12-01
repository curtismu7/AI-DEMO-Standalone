import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'shared', 'evidence');

test('evidence.sha256 pins exactly the files labs vendor, including CSS and behaviour tests', () => {
  const pinText = fs.readFileSync(path.join(dir, 'evidence.sha256'), 'utf8');
  assert.match(pinText.split('\n')[0], /^# sha256 of the files apps copy unchanged into web\/src\/evidence\/\. Re-pin: shasum -a 256 /);
  const entries = pinText.split('\n').filter((l) => l && !l.startsWith('#')).map((l) => l.trim().split(/\s+/));
  const files = fs.readdirSync(dir).filter((f) => !f.endsWith('.sha256') && f !== 'README.md').sort();
  assert.deepEqual(entries.map(([, f]) => f).sort(), files);
  for (const [hash, file] of entries) assert.equal(createHash('sha256').update(fs.readFileSync(path.join(dir, file))).digest('hex'), hash, `${file} changed: rerun the exact command in evidence.sha256`);
  const command = pinText.split('\n')[0].split('Re-pin: ')[1].replace(/\s*>\s*evidence\.sha256\s*$/, '');
  const generated = spawnSync(command, { cwd: dir, shell: '/bin/sh', encoding: 'utf8' });
  assert.equal(generated.status, 0, generated.stderr);
  assert.deepEqual(generated.stdout.trim().split('\n'), entries.map(([hash, file]) => `${hash}  ${file}`));
});
