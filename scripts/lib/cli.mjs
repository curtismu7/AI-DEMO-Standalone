// Small argument checks shared by revendor-all, colour-census and rollout-palette.
import { spawnSync } from 'node:child_process';

export const LAB_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*$/; // never a leading '-' or '.': a name is also a path segment

/** The value after option `opt` at argv[i+1]; a usage Error when it is missing or looks like another option. */
export function takeValue(argv, i, opt) {
  const v = argv[i + 1];
  if (v === undefined || v.startsWith('--')) throw new Error(`${opt} needs a value`);
  return v;
}

export function assertLab(name) {
  if (!LAB_RE.test(name)) throw new Error(`invalid name "${name}" (letters, digits, . _ - only, starting with a letter or digit)`);
  return name;
}

/** A git ref given by the user: no leading '-', no whitespace or control characters. */
export function assertRef(ref, opt) {
  if (!ref || ref.startsWith('-') || /[\s\x00-\x1f\x7f]/.test(ref)) throw new Error(`${opt} "${ref}" is not a safe git ref`);
  return ref;
}

/** A branch name git accepts (git check-ref-format --branch), never starting with '-'. */
export function assertBranch(name, opt = '--branch') {
  assertRef(name, opt);
  if (spawnSync('git', ['check-ref-format', '--branch', name], { stdio: 'ignore' }).status !== 0) throw new Error(`${opt} "${name}" is not a valid branch name`);
  return name;
}
