# ui-patterns CI debt: get `main` green without weakening rules

**Status:** agreed — owner picked **Option A** on 2026-12-01 (all enforced pages stay enforced; CI stays red per batch until each page converts)   **Owner:** Curtis Muir

## Goal
Restore the `ui-patterns` CI job to green on `main` by re-vendoring the current shared stylesheet and converting the enforced pages that genuinely drift — never by weakening a rule or shrinking the enforced list to hide drift.

## Root cause (evidence, not guesswork)
- Waves #775/#781/#782 (2026-11-29/30) tightened the shared standard: new tokens, neutral selection replacing accent-filled selected controls (P10), the 13px type floor (T5), no side stripes over 1px (S1), and rewrote `shared/standalone-ui.css`.
- The enforced allowlist (`scripts/ui-pattern-converted.txt`, 344 lines, baseline 2026-11-10) was never re-baselined, and labs' pinned `standalone-ui.css` copies were never bumped.
- Result: every run since 2026-11-30 fails — latest on `main` (`55618516`, run 46644470849): **308 pages, 264 enforced failures**; findings P10/T5/S1/V1 on nearly every page.
- Decisive detail: most T5/S1 findings point **into the labs' vendored `web/src/styles/standalone-ui.css`** (old pinned copy), not into lab-owned code. V1 is by definition the vendored copy differing from shared. So a pin bump alone clears a large majority of findings; P10 is genuine per-lab work (labs' own `app.css` accent-selected controls).

## Phased plan (each phase its own PRs, fleet tooling first)
1. **Re-vendor sweep.** Run the existing `scripts/revendor-all.mjs` / `check-drift.sh` flow: bump every lab's pinned `standalone-ui.css` (and any other drifted shared files) to the current shared bytes, one PR per lab or small batch. Expect this to clear V1 and most sheet-sourced T5/S1.
2. **Pilot P10 conversion.** Pick the smallest enforced single-page lab (candidates: `worker-demo-LAB`, `session-LAB`, `no-tool-no-promise-LAB` — one page each) and convert its selected-control styling to the neutral `--accent-line` pattern. Measure the effort; that calibrates the fleet estimate.
3. **Fleet P10 conversion** in batches, one PR per lab, same pattern as the mode-modal rollout runbook.
4. **Allowlist hygiene.** Only after a page passes, confirm its allowlist line; pages that will not be converted stay enforced and red until they are.

## Acceptance criteria (runnable checks)
1. `node scripts/check-ui-patterns.mjs --require-checkout` exits 0 on a fully checked-out tree.
2. GitHub CI run on `main` shows `ui-patterns: success` alongside the other six jobs.
3. `shared/standalone-ui.css` SHA-256 is `726e22dd272f34dfcc47cadbafc5a2a00cc832132d52068baee9fe6f68708797` at every step (no rule or token weakening).
4. Every lab pin file touched in phase 1 matches `shared/` byte-for-byte (`checkPin`-style assertions pass).
5. No rule id in `scripts/check-ui-patterns.mjs` changes semantics in any PR of this effort.

## Unhappy paths
- **Private/unreachable lab** blocks `--require-checkout`: the CI workflow already checks out only allowlisted apps; keep that, and convert such labs last with the owner's go-ahead.
- **A lab's own design intentionally uses accent-selected controls** (needs a design decision): stop, report, do not guess (mode-modal runbook precedent).
- **Re-vendor breaks a lab's local override** (lab edited its vendored copy): `check-drift.sh` reports locally-edited copies and leaves them alone; route those to the pilot-style manual conversion.
- **Sweeper deletes unpushed worktrees** (happened twice): commit and push each lab branch before starting the next.

## Out of scope
- Weakening, toggling off, or allowlisting-away any rule; touching `.verdict`, text sizing/caps, live magnification decisions (owner-controlled).
- Story/video effects, real-lab feature changes, tenant or proxy changes.
- Merging anything without the owner's explicit go.

## Owner decision (resolved 2026-12-01)
- **Allowlist re-baseline:** the 264 enforced pages were baselined against the 2026-11-10 standard. **Owner chose Option A:** keep them enforced and fix all; CI stays red until each batch lands. No temporary downgrade to advisory, no allowlist shrinking.

## Verification plan
- Phase gates: criteria 1–5 above after each phase.
- Per lab (rule 15): update that lab's row in `~/Development/UI-STANDARD-STATUS.md` in the same step its status changes; re-measure with `node scripts/fleet-drift.mjs --json --prs` from the AI-DEMO-Standalone checkout before each batch.
- Browser spot-check per converted lab at 1920×1080 and 375px, both themes (screenshots read, per global rule 9).
- Independent review (`/code-review` on the diff) before any merge; owner says go before each merge and before any allowlist change.
