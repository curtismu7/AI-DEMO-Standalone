# Fleet re-vendor of a whole shared kit — spec

**Status:** verified (Tier 2: tests + dry-run + independent review clean after one round of MUST-FIX corrections; meta CI green; opencode review verdict in the PR; awaiting Claude 87 review; owner merges)
**Owner:** curtismu7
**Handoff:** `docs/HANDOFF-2026-12-07-fleet-revendor.md` (on `feat/lab-gate`). Tier 2: tests first, meta CI green, independent review, owner merges.

## Goal
Today `scripts/revendor-all.mjs` only re-vendors *single files whose content changed since `--since`* into labs that already carry a file of that basename. That works for a one-file palette swap, but it does not move a **whole kit folder** (e.g. `shared/agent-run/`, 56 files plus `agent-run.sha256`) when a kit gains a file, loses a file, or a lab simply fell behind. We need one command that re-vendors a whole named kit into every lab that carries it, at one pinned meta commit, dry run by default, so a fleet-wide kit upgrade (rulebook `faster-upgrades` step 2; owner: "I have over 100 labs") is one operation instead of 121.

## Acceptance criteria (each is a runnable check)

1. `node scripts/revendor-kit.mjs --kit agent-run --at <meta-sha> --root <tmp-of-lab-worktrees>` prints a per-lab plan (UPDATE / CURRENT / DIVERGED / BLOCKED, with file lists) and **writes nothing**. Exit 0 when nothing is BLOCKED, 1 when at least one lab is BLOCKED, 2 on usage error.
2. With `--apply` the same command replaces every kit file in each non-blocked lab with the bytes from `<meta-sha>:shared/<kit>/<file>`, deletes files the kit no longer carries, creates files the kit newly adds (same lab path), and rewrites the kit pin (`<kit>.sha256`) by those paths. File contents are byte-identical to the pinned meta commit.
3. A lab whose kit copy is **DIVERGED** (its on-disk blob is neither the current shared version nor any earlier one, per `git log --raw` history at `--at`) is listed, not touched. The same `classifyBlob` rule `fleet-drift` uses.
4. A lab with an **open PR that touches the kit folder** is reported as `BLOCKED: open PR #N` and not touched. (Lookup goes through `gh pr list --repo <owner>/<lab>` — same shape `fleet-drift.mjs` already uses; failure = warning, not block.)
5. `--at` is required, must resolve to a commit on the meta repo's `origin/main` (verified with `git merge-base --is-ancestor <at> origin/main`), and is reported per lab so the PR body can name it.
6. Pin rewrites cover the formats `revendor-all.mjs` already understands: `<kit>/<kit>.sha256` (`hash  path` lines, comments kept), `<kit>/<file>.sha256`, bare-hash files, and JS/TS/JSON code constants. An old hash appearing in any other file (yaml, md, Dockerfile, …) BLOCKS that lab, exactly as `revendor-all`.
7. The kit's *pin* (`shared/<kit>/<kit>.sha256`) is the source of truth for which files belong to the kit at `--at`; its `hash  path` lines list the kit's tracked files. `README.md`, `*.test.*`, and the `.sha256` itself are not re-vendored by default (each lab keeps its own copies of those, since `*.test.*` belongs to the canonical shared folder and is forbidden to ship per-lab by the kit rules).
8. The kit's **anchor** path inside a lab is discovered by `fleet-drift.mjs`'s `analyseLab` (folder named `<kit>/` containing an anchor file OR any folder holding an anchor file). `server/src/vendor/` (hop-detail) and other alternates are handled by the same `PACKAGES` anchors table — I add `agent-run`, `chat-agent`, `run-observability`, `gateway-trace`, `recordings`, `return-link`, `help-dialog`, `verify-mark` rows where missing.
9. The whole command runs against a `--root` of **detached lab worktrees**, exactly like `revendor-all` and `rollout-palette` — no writes to `~/Development/AI-DEMO-Standalone/standalone/`, no branch push, no PR creation. Those live in `rollout-palette` (still invoked separately) and are *out of scope* here per handoff section 3.
10. A dry run over `shared/agent-run` at current `origin/main` against a `$TMPDIR` folder of detached lab worktrees completes in under 2 minutes, prints one row per lab, and its plan is pasted into the PR.

## Unhappy paths (each needs a test)

- **DIVERGED copy** in any file of the kit: that lab is reported, not modified, exit 1.
- **Stale hash reference in a non-code file** (yaml, md, Dockerfile): BLOCKED, nothing written for that lab (matches `revendor-all`).
- **Missing anchor** (lab has the kit but no anchor file left) — kit is reported MISSING for that lab, not modified.
- **Lab not checked out** (empty submodule folder) or **uncommitted changes**: skipped with reason; never blocks the others.
- **`--at` not on `origin/main`**: usage error, exit 2, nothing written.
- **`--kit` unknown or absent in `shared/`**: usage error, exit 2.
- **Open PR touching the kit folder**: BLOCKED (criterion 4).
- **Kit removes a file the lab has**: the lab's copy is deleted by `--apply`, and the pin line for it is dropped.
- **Kit adds a file the lab lacks**: created at the same lab-relative path (the rest of the kit lives in the same folder).
- **Lab has the kit in two places** (e.g. `web/src/agent-run/` and `server/src/agent-run/`): both copies are re-vendored, pins rewritten once.
- **`gh` missing or auth fails when checking open PRs**: warn, treat the lab as "no PR known", do not block.

## Out of scope
- No pushes, no lab PRs, no merges, no pin PRs in the meta repo. `rollout-palette.mjs` keeps that job; this tool is the *dry-run + apply-on-local-worktrees* layer only. Per handoff section 3, this job makes **no writes to any lab repo**.
- No code changes inside `shared/<kit>/` itself (rulebook rule 15: never edit a vendored copy from the lab side).
- No new kit definitions beyond what `PACKAGES` already needs for the dry run named in the handoff (`shared/agent-run`).
- No UI changes, no browser proof — CLI tool only (handoff section 5: N/A).
- No Real-mode wiring or stub tests (handoff section 3: N/A).

## Protected / must not break
- `scripts/revendor-all.mjs` and its tests stay green unchanged.
- `scripts/rollout-palette.mjs` and its tests stay green unchanged.
- `scripts/fleet-drift.mjs` and its tests stay green; additions to `PACKAGES` are additive (new entries, never edits of existing ones).
- Dry run is the default. `--apply` only writes inside `--root`. Never inside `~/Development/AI-DEMO-Standalone/standalone/`, which is the shared checkout.
- No force-pushes, no `git add -A`, no AI attribution, `curtismu7` only.

## Verification plan
1. `node --test test/*.test.mjs scripts/*.test.mjs` on the Air (or locally with fallout noted), via `air-test /Users/cmuir/Development/AI-DEMO-Standalone-wt/fleet-revendor -- node --test test/*.test.mjs scripts/*.test.mjs`.
2. `bash scripts/check-no-ai-attribution.sh` in the worktree.
3. `node scripts/revendor-kit.mjs --kit agent-run --at origin/main --root <tmp-of-detached-lab-worktrees>` — paste plan in the PR.
4. Independent review by the opencode `reviewer` subagent on the saved diff.
5. Meta CI green on the PR before `gh pr ready`.

## Open design points

**Two plausible designs for "where is the kit in this lab?"** (handoff section 2 step 1):

- **(A) Single anchor.** Each kit has a per-lab list of folders that hold its files (derived from `PACKAGES` anchors). The tool re-vendors into that folder.
- **(B) Per-file paths.** The pin file at the lab lists `hash  path` lines; replace each path's contents. The kit's current pin at `--at` lists the canonical paths; map by basename.

`revendor-all` already does (B) per file. (A) is what `fleet-drift.analyseLab` does for drift classification. **Decision: (A) and (B) are combined — discover the kit folder per lab via (A), then per file under that folder do (B)** (match by basename; paths are lab-relative). This handles "two copies in one lab" (criterion: same kit folder twice) without inventing new path logic.

**Two plausible designs for "what about a new file the kit adds?"**: (i) always create it in the kit's folder; (ii) BLOCK and ask the owner. **Decision: (i)** — `revendor-all`'s `missingImports` check still applies (a new copy that imports a file the lab lacks BLOCKS), so a genuinely unknown dependency is caught.

**`// Vendored from` header on hop-detail:** the handoff calls this out as making a copy DIVERGED. Resolution: the kit's *canonical* `hopDetail.mjs` already starts with that header (`shared/hop-detail/hopDetail.mjs` line 1). A lab copy that equalizes it is CURRENT; one that drops it is BEHIND; one that edits anything else is DIVERGED. No special case needed — `classifyBlob` already distinguishes. The spec records this so a future maintainer does not re-introduce the hand-wringing.
