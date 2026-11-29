# One palette, one standard: every lab on the shared UI spec

**Status:** draft   **Owner:** curtismu7 (decides the open questions at the end)

**Tooling status:** the scripts named below (`revendor-all.mjs`, `colour-census.mjs`, `rollout-palette.mjs`), rule T4, the standards section 10b and `docs/specs/2026-11-29-conformance-queue.txt` are on the sibling branches `one-palette-scripts` and `one-palette-t4` (PRs stacked on #741). They are not in this branch; merge the three PRs together. Until then the acceptance criteria that name them are not runnable from this branch alone.

Survey date 2026-11-29 over the 123 directories under `standalone/` of the main checkout that are not `-wt` worktrees (`ls standalone | grep -v -e '-wt$' | wc -l`), at the meta repo's pinned versions. Counts come from file scans of each lab's tracked files
(`git -C <lab> ls-files`) and from `scripts/check-ui-patterns.mjs`; no lab except privilege-demo-LAB was rendered in a browser. A vendored copy counts as identical when its sha256 equals that of `origin/main:shared/standalone-ui.css` before #741.

## Goal
A change to the family's colours is one edit to `shared/standalone-ui.css` plus a re-vendor, and every lab follows it. Today it is not:
some labs do not load the shared sheet, some paint from a second palette, and 157 pages break other rules of the UI standard
(`shared/STANDALONE-UI-PATTERNS.md`). This work fixes both: the palette, and the labs that do not follow the standard. New apps get the new
colours by following the standard (section 4, track 1).

Triggered by PR #741 (lighter dark theme, grey control fill) and pilot PR privilege-demo-LAB #47.

## Where we are (measured)
- 119 labs have a UI. 111 carry a copy of the shared sheet identical to `origin/main`; 8 do not (group A).
- Group A, do not load it properly (8): `ap-agentic-apps-lab`, `ap-fed-identity-lab`, `ap-platform-agents-lab`, `ap-registry-lab`,
  `ap-self-hosted-lab` (one static page each, about 35 KB inline CSS, own dark tokens `#0e131b`, `#171e29`), `learning-hub-LAB` (own `theme.css`),
  `mfa-admin-mcp-lab` and `pf-agent-client-sync-lab` (stale vendored copy; the latter also has its own `--bg #16181c`, `--surface #22252b`).
- Group B, own `--th-*` hex palette (8): `a2a-lab-LAB`, `agent-preferences-lab`, `ai-demo-standalone-LAB`, `delegation-lab-LAB`, `hitl-mfa-lab-LAB`,
  `mcp-gateway-lab-LAB`, `pf-agent-client-sync-lab`, `learning-hub-LAB`. Page `#0b1220`, card `#131c2e`. 14 other labs define `--th-*` but already
  alias it to shared tokens; they follow the sheet. `pf-agent-client-sync-lab` and `learning-hub-LAB` are in both group A and group B: they are counted once
  in the totals (the groups are not disjoint) and done once, in W4, which also moves them onto the bridge.
- Group C, load the sheet and override page colours in their own CSS (about 8): `demo-field-guide-LAB`, `mcp-demo-client-privilege-LAB`,
  `muse-LAB`, `diagram-studio-LAB`, `poppy-agent-tester-LAB` (a mock page, probably not served), `privilege-a2a-anthropic-demo-LAB` (setup guide),
  `id-jag-standalone-LAB`, `privilege-rate-limit-LAB` (own dark rules, to confirm in a browser).
- Group D, shared pieces with fixed colours: story overlay (12 labs), diagram controls (11 labs).
- 480 pages checked, 265 enforced (0 failing), 157 with advisory drift. Most frequent: P9 one primary button (127 pages), P10 button colours (58),
  P2 banner first (47), H1 (45), P3 (25), P1 (17), A2 (16), C1 (16), V1 (16), J1 (14), M1 (12).
- Re-vendor fan-out: `top-menu.css` in 112 labs, `JsonPane.css` in 100, `floating-dialog.css` in 83, `privilege-check.css` in 15
  (its hash is also hard-coded in each lab's pin test).

## Acceptance criteria (each one a runnable check)
1. **Census:** `node scripts/colour-census.mjs` loads each lab in dark mode and every lab's body background computes to `--bg`
   (`#0b2238`), card to `--surface`, controls to `--control-bg` (`#3b4149`). Exit 0.
2. **Rule T4** in `check-ui-patterns.mjs` reports 0 offenders. The allowlist starts with today's offenders and ends empty.
3. **Track 2:** `node scripts/check-ui-patterns.mjs --strict` reports 0 pages with DRIFT in every lab (the 157 advisory pages are fixed or removed).
4. **New apps:** scaffolding a new lab and running the checker gives 0 DRIFT without touching colours (it gets the palette by vendoring the sheet).
5. **No leftover pairs:** in every lab moved onto the bridge, `git grep -nE 'var\(--th-[a-z-]+-(lt|dk)\)'` finds nothing (known direct users today: `ai-demo-standalone-LAB`, `hitl-mfa-lab-LAB`).
6. **One-edit test:** change `--bg` in `shared/standalone-ui.css`, run `scripts/revendor-all.mjs --apply` on a copy of three labs, and the census
   reports the new value for those three. No other file edited.
7. **Light theme unchanged** for every control: computed fills before and after match (verified on the pilot: Presenter `#eff0f1`, inputs `#ffffff`).

## Unhappy paths (each needs a check too)
- **Stale vendored copy:** the lab's CI fails (today's behaviour). Check: re-vendor script reports the lab and its CI turns green after it.
- **Dirty or empty lab checkout:** `revendor-all.mjs` skips it and says why; it never edits a lab with uncommitted changes.
- **Unknown pin format:** the script reports it and changes nothing for that file.
- **Dark text on the new surface fails contrast** (for example `--th-*` status colours, lab-specific chips): the census and rule C1 flag it; fix the token, not the page.
- **A lab needs a colour outside the tokens** (a brand logo, a diagram role): allowed through `--box-*` and `--lane-*` / `--dg-*` tokens only; a literal needs an allow-comment with a reason, as today.
- **Lab not checked out or not running:** census reports `unknown`, never `pass`.
- **Repeated run of the re-vendor script:** idempotent; second run changes nothing.

## Plan

### Track 1: one palette
1. **Standard** (this PR): colour section and rule T4 in `STANDALONE-UI-PATTERNS.md`; rule 30 in `STANDALONE-RULES.md`; `--bg-lab`, `--control-bg` documented.
2. **Bridge** `shared/th-bridge/th-bridge.css`: the `--th-*` mapping the 14 migrated labs already carry, as one vendored file for the 8 that do not.
3. **Rule T4** + allowlist; **`scripts/revendor-all.mjs`** (dry run by default); **`scripts/colour-census.mjs`**.
4. **Waves** (one PR per lab, each with the census line, a dark and light screenshot, no merge without the owner's go):
   - W1 pilot: privilege-demo-LAB (#47). Merge #741 only when W2 is ready (it turns CI red in every other lab until re-vendored).
   - W2 about 84 labs that follow the sheet: re-vendor sheet, top-menu, privilege-check, JsonPane, floating-dialog; spot check 5 in a browser.
   - W3 group B (six labs not also in group A): move onto the bridge; pilot a2a-lab-LAB first. Lab-local names the bridge does not define (`--th-text-body`, `--th-text-invert` in ai-demo-standalone-LAB) are fixed in the lab.
   - W4 group A: the five `ap-*` labs share one template, fix once (they are not git checkouts in the main checkout yet, so they need a clone first); then learning-hub-LAB, mfa-admin-mcp-lab and pf-agent-client-sync-lab, the last two on the bridge as well.
   - W5 group C by hand: muse-LAB and diagram-studio-LAB are the largest.
   - W6 group D per the owner's decision.

### Track 2: bring non-conforming labs fully onto the standard (not only colours)
Work queue: `node scripts/check-ui-patterns.mjs --list-advisory` (saved in `docs/specs/2026-11-29-conformance-queue.txt`), fewest DRIFT rules first.
For each lab, in the same PR as its W2 to W5 work:
- fix every DRIFT rule on its pages: shell bar and banner first (P1, P2), one primary button per state (P9), button colours from tokens (P10), headings and
  landmarks (H1, H2), page frame (P3), JSON through the shared JsonPane (J1), Mock/Real toggle (M1), accessible names (A1, A2), token contrast (C1), loads the shared sheet (V1);
- remove the lab from the T4 allowlist and from the advisory list;
- when a rule keeps failing the same way in many labs, fix it once in the shared component and re-vendor (P9 and P10 are the likely ones).
Order by queue. Done for a lab means the checker shows 0 DRIFT for it and the browser check (dark, light, 375 px) is clean.

### Stop it coming back
- Rule T4 enforced once the allowlist is empty.
- Census in the meta repo's CI.
- Stale-sheet CI check warns for 7 days after a canonical change, then fails (open question 3).

## Out of scope
- Changing the light theme, the Ping Red primary, `--box-dark`, or the diagram role colours.
- The two lab categories that are not labs: the `agent-run` component (own approval regime; 2 labs) and AI-DEMO2.
- Rewriting the `--th-*` diagram components onto the shared tokens (the bridge is enough).

## Protected / must not break
Auth and token flows; the shell bar, banner and primary-button rules; light theme fills; the vendored-pin checks; flags that default OFF; no AI attribution in any commit or PR.

## Verification plan
Tier 2. Per PR: repo gate, `node --test test/ui-patterns*.test.mjs` (141+), checker summary pasted, census output pasted, real-browser screenshots in dark and light at 1280 and 375 px,
independent `/code-review` of the diff, then the owner's go before merge. The Air was unreachable on 2026-11-29; heavy runs fall back to this Mac and say so.

## Open questions for the owner (recommended answer first)
1. Bridge or full rewrite for group B? Bridge now; rewrite when a lab is touched anyway.
2. Story overlay and diagram boxes: dark in both themes by design? If yes, point them at `--box-dark`.
3. CI cliff: warn for 7 days, then fail? Or fail immediately as today.
4. Chips, JsonPane toggle, floating-dialog icon buttons: grey control fill too? Left on the old fill for now.
5. Hold #741 until W2 is ready? Recommended: yes.
