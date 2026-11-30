# Fleet drift report spec

**Status:** built   **Owner:** repo owner (merges)

## Goal
One command that shows, per shared package, which labs carry a stale (BEHIND) or hand-edited (DIVERGED) copy of the
shared files, or a partial copy (MISSING), measured on each lab's `origin/main` (not a local checkout), and which open lab PR
touches each stale file. Report-only by default; `--gate` turns BEHIND/DIVERGED with no open PR into exit 1.
Why: nothing catches a stale vendored copy today. `shared/story/checkPin.mjs` compares a lab only with its own pin,
`scripts/check-pins.sh` accepts any historical version, and `scripts/revendor-all.mjs` only moves files changed since `--since`.

## Acceptance criteria
1. A lab file whose git blob equals the shared file at the meta ref is CURRENT.
2. A lab file equal to an older version of that shared file (found in `git log` of the meta repo) is BEHIND, with the number of
   shared versions it trails and the shared commit and date it matches.
3. A lab file equal to no version is DIVERGED.
4. A package folder that exists in a lab but lacks a shared file is MISSING (once per lab and file, only when the file is in none of the lab's copies).
5. Packages: story, agent-run, top-menu, mode-modal, evidence, json, diagram-kit, floating-dialog, th-bridge, privilege-check,
   hop-detail, plus `shared/standalone-ui.css`. `--package <name>` adds any other `shared/<dir>`.
6. Default run exits 0 even with drift; `--gate` exits 1 for a BEHIND/DIVERGED file no open PR touches, 0 otherwise.
7. `--json` prints one JSON document (summary, records, labs, skipped); the text mode prints a table per package and one line per drifted lab and package.
8. `node --test scripts/fleet-drift.test.mjs` passes with fixtures only (temporary git repos, a fake `gh`); no network.
9. Cost: one `git ls-tree` per lab plus one `git log` of the meta repo; no per-file process.

## Unhappy paths (each has a test)
- Lab not checked out (directory missing or no `.git`): listed under "skipped", never fails the run.
- Lab has no `origin/main` (and no `origin/master`): skipped with the reason.
- Lab vendors nothing: counted, not an error.
- A folder named like a package that holds none of its files (for example `data/json/`): ignored.
- `gh` missing or failing (`--prs`): warn, treat as "no PRs known"; the report still prints. With `--gate` that means the gate is strict.
- `--fetch` fails for a lab: warn, use the ref as it is.
- Lab and ref names come from the command line: validated (no leading `-`, no whitespace).

## Out of scope
Fixing drift (that is `revendor-all.mjs` / `rollout-palette.mjs`), the lab `.sha256` pin files, judging whether a DIVERGED edit is wanted,
running or building any lab, the running Docker image (FLEET-7), and a CI job (the gate is opt-in; adding it to CI is the owner's call).

## Protected / must not break
The script reads the labs only through `git -C <lab> ls-tree` and `git show`-free blob ids; it never writes to a lab, never commits, never checks out.
`--fetch` is the only command that touches a lab's `.git` (remote-tracking refs only) and is off by default.

## Verification plan
Unit and fixture tests in `scripts/fleet-drift.test.mjs`; the whole meta suite as CI runs it
(`node --test --test-timeout=900000 test/*.test.mjs scripts/*.test.mjs`); a real run over the ~120 labs, counts pasted in the PR.
No deploy. The owner merges.
