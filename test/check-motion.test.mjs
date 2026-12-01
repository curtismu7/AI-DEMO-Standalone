import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checkMotion } from '../scripts/check-motion.mjs';

const root = fs.realpathSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
const SCRIPT = path.join(root, 'scripts', 'check-motion.mjs');

function fixture({ motion = '14.14.0', locked = motion, resolved = '14.14.0', dependencySource = null, workspace = false, integrity = true, animate = motion !== null, files = {} } = {}) {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'motion-pin-')));
  const web = path.join(dir, 'web');
  fs.mkdirSync(web, { recursive: true });
  const dependencies = motion === null ? {} : { motion };
  const manifest = { name: 'motion-fixture', private: true, dependencies };
  if (dependencySource !== null) manifest.dependencies['framer-motion'] = dependencySource;
  const webKey = workspace ? 'web' : '';
  const moduleKey = workspace ? 'web/node_modules/motion' : 'node_modules/motion';
  const lock = {
    name: manifest.name,
    lockfileVersion: 3,
    requires: true,
    packages: {
      ...(workspace ? { '': { name: 'workspace-root', workspaces: ['web'] } } : {}),
      [webKey]: { name: manifest.name, dependencies: locked === null ? {} : { motion: locked } },
      ...(resolved === null ? {} : { [moduleKey]: { version: resolved, resolved: `https://registry.npmjs.org/motion/-/motion-${resolved}.tgz`, dependencies: { 'framer-motion': '14.14.0' }, ...(integrity ? { integrity: 'sha512-mock-integrity' } : {}) } }),
    },
  };
  fs.writeFileSync(path.join(web, 'package.json'), JSON.stringify(manifest, null, 2));
  fs.writeFileSync(path.join(workspace ? dir : web, 'package-lock.json'), JSON.stringify(lock, null, 2));
  if (animate) {
    const animation = path.join(web, 'src', 'shared', 'diagram-kit', 'animation');
    fs.mkdirSync(animation, { recursive: true });
    fs.writeFileSync(path.join(animation, 'ArrowAnimation.jsx'), 'import { animate } from "motion/react";\n');
  }
  for (const [name, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
    fs.writeFileSync(path.join(dir, name), text);
  }
  return dir;
}

function errors(options) {
  try { return checkMotion(options).map((e) => e.message); }
  catch (e) { return [e.message]; }
}

test('the mock manifest and resolved lock metadata pin motion 14.14.0; root-spec drift is rejected', () => {
  const web = path.join(root, 'agent-ui-mocks', 'web');
  const manifest = JSON.parse(fs.readFileSync(path.join(web, 'package.json'), 'utf8'));
  const lock = JSON.parse(fs.readFileSync(path.join(web, 'package-lock.json'), 'utf8'));
  assert.equal(manifest.dependencies.motion, '14.14.0');
  assert.equal(lock.packages['node_modules/motion'].version, '14.14.0');
  assert.equal(lock.packages['node_modules/motion'].resolved, 'https://registry.npmjs.org/motion/-/motion-14.14.0.tgz');
  const fixtureDir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'motion-real-')));
  try {
    fs.mkdirSync(path.join(fixtureDir, 'web', 'src', 'shared', 'diagram-kit', 'animation'), { recursive: true });
    fs.writeFileSync(path.join(fixtureDir, 'web', 'src', 'shared', 'diagram-kit', 'animation', 'ArrowAnimation.jsx'), 'import { animate } from "motion/react";\n');
    fs.writeFileSync(path.join(fixtureDir, 'web', 'package.json'), JSON.stringify(manifest));
    lock.packages[''].dependencies.motion = '^14.14.0';
    fs.writeFileSync(path.join(fixtureDir, 'web', 'package-lock.json'), JSON.stringify(lock));
    const actual = errors({ root: fixtureDir, webDirs: [path.join(fixtureDir, 'web')] });
    assert.deepEqual(actual, ['web/package-lock.json: packages[""].dependencies.motion must match package.json (expected "14.14.0", found "^14.14.0")']);
    const cli = spawnSync(process.execPath, [SCRIPT, fixtureDir, 'web'], { encoding: 'utf8' });
    assert.equal(cli.status, 1, `${cli.stdout}${cli.stderr}`);
  } finally { fs.rmSync(fixtureDir, { recursive: true, force: true }); }
});

test('root workspace manifests and their root lockfile use the same exact version', () => {
  const rootDir = fixture();
  try { assert.deepEqual(errors({ root: rootDir, webDirs: [path.join(rootDir, 'web')] }), []); }
  finally { fs.rmSync(rootDir, { recursive: true, force: true }); }
});

test('npm workspace-relative manifest and module keys validate against the lock at the root', () => {
  const rootDir = fixture({ workspace: true });
  try { assert.deepEqual(errors({ root: rootDir, webDirs: [path.join(rootDir, 'web')] }), []); }
  finally { fs.rmSync(rootDir, { recursive: true, force: true }); }
});

test('an app without Motion imports has no unconditional declaration and no lock requirement', () => {
  const rootDir = fixture({ motion: null, animate: false });
  try { assert.deepEqual(errors({ root: rootDir, webDirs: [path.join(rootDir, 'web')] }), []); }
  finally { fs.rmSync(rootDir, { recursive: true, force: true }); }
});

test('the shared animation package cannot leave an app without a Motion declaration', () => {
  const rootDir = fixture({ motion: null, animate: false, files: { 'shared/diagram-kit/animation/ArrowAnimation.jsx': 'import { animate } from "motion/react";' } });
  try { assert.ok(errors({ root: rootDir, webDirs: [path.join(rootDir, 'web')] }).some((m) => m.includes('must be exactly'))); }
  finally { fs.rmSync(rootDir, { recursive: true, force: true }); }
});

for (const [name, options, expected] of [
  ['a caret in the manifest', { motion: '^14.14.0' }, 'web/package.json'],
  ['a caret left in the lockfile root dependency', { locked: '^14.14.0' }, 'package-lock.json'],
  ['another resolved version', { resolved: '14.14.1' }, '14.14.1'],
  ['a missing resolved package', { resolved: null }, 'node_modules/motion'],
  ['a forbidden direct framer-motion dependency', { dependencySource: '14.14.0' }, 'framer-motion'],
  ['a motion import outside the app-local animation folder', { files: { 'web/src/agent-run/Flow.jsx': 'import { animate } from "motion/react";', 'shared/agent-run/Flow.jsx': 'import { animate } from "motion/react";' } }, 'web/src/agent-run/Flow.jsx'],
  ['a forbidden lucide import in an app source', { files: { 'web/src/Button.jsx': 'import { X } from "lucide-react";' } }, 'web/src/Button.jsx'],
  ['a missing lock integrity field', { integrity: false }, 'integrity'],
  ['a motion declaration without an importing app', { animate: false }, 'must not declare motion'],
  ['a missing declaration with a motion import', { motion: null, animate: true }, 'must be exactly'],
  ['a forbidden transitive package hoisted as a direct dependency', { motion: null, animate: false, dependencySource: '14.14.0' }, 'framer-motion'],
  ['a framer-motion import even inside animation', { files: { 'shared/diagram-kit/animation/Other.jsx': 'import { animate } from "framer-motion";' } }, 'framer-motion'],
  ['a Tailwind dependency', { files: { 'web/package.json': JSON.stringify({ dependencies: { motion: '14.14.0', tailwindcss: '4.1.0' } }) } }, 'tailwindcss'],
  ['a shadcn dependency', { files: { 'web/package.json': JSON.stringify({ dependencies: { motion: '14.14.0', shadcn: '1.0.0' } }) } }, 'shadcn'],
  ['a Radix dependency', { files: { 'web/package.json': JSON.stringify({ dependencies: { motion: '14.14.0', '@radix-ui/react-dialog': '1.0.0' } }) } }, '@radix-ui'],
  ['a lucide import', { files: { 'shared/agent-run/Beat.jsx': 'import { X } from "lucide-react";' } }, 'lucide'],
  ['a motion import from a tests folder', { files: { 'web/src/agent-run/test.jsx': 'import { animate } from "motion/react";' } }, 'web/src/agent-run/test.jsx'],
]) {
  test(`rejects ${name}`, () => {
    const rootDir = fixture(options);
    try { assert.ok(errors({ root: rootDir, webDirs: [path.join(rootDir, 'web')] }).some((m) => m.includes(expected)), JSON.stringify(errors({ root: rootDir, webDirs: [path.join(rootDir, 'web')] }))); }
    finally { fs.rmSync(rootDir, { recursive: true, force: true }); }
  });
}
