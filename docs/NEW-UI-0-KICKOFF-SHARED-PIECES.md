# New UI, kickoff: build the missing shared pieces (A1 to A5), nothing else

Paste the block below to the building agent (Kimi Pro, GLM or any other). It starts **part A only** of [`NEW-UI-1-ONE-APP.md`](NEW-UI-1-ONE-APP.md): the shared pieces. It does not convert an app, and it does not start the fleet re-vendor pass.

## Why part A only, and why now

- The fleet re-vendor pass (spec 6b) waits for A1 to A5, because A1 changes `shared/standalone-ui.css` again. Re-vendoring first means every lab needs a second pass.
- A bare re-vendor is not safe. A trial on four labs failed every lab's own `test` check: the wave-4 header (#782) removed `data-testid="mode-select"` and `theme-select`. Each lab must move its takes, tests and e2e off the removed ids in the same PR as its re-vendor (doc 1 part B, step B2). The runbook has no compatibility ids, and the owner decided on 2026-11-30 not to add any: the shared header keeps no \`mode-select\` or \`theme-select\`, and the labs convert.
- State when this page was written (`origin/main` 4c734ead): all seven files that the doc 1 section 3 check looks for were MISSING, the branch `final-ui/hitl-pilot-shared` did not exist, and no open PR touched A1 to A5. `ui-patterns` was the only failing job on main (stale vendored `standalone-ui.css` and `top-menu.css`, rules V1 and P10).
- `shared/story`: the owner said yes on one condition (the `feat/readable-holds` branch on main). PR #814 from that branch is merged, but #817 on the same branch was still open. If #817 touches `shared/story`, Story is PARKED.

## The prompt

```
Build the missing shared pieces for the new UI. Nothing else.
In curtismu7/AI-DEMO-Standalone, on main, read docs/NEW-UI-1-ONE-APP.md and do part A only (section 3). Do NOT convert any app (no part B), do not touch any lab, and do not run or start a fleet re-vendor.

Steps:
1. git fetch origin main, then run the section 3 check. If it prints MISSING for any file and branch final-ui/hitl-pilot-shared does not exist, build A1 to A5 on that branch from origin/main, in that order, one commit per piece, as ONE DRAFT PR. Tests first for each piece. Tokens only. Rules keyed on data attributes, never bare .chip or .verdict. The only library you may add is motion at exactly 14.14.0.
2. Do not change shared/top-menu, the Mode control or any existing test id. Do not add compatibility ids. If you think the header needs a change, write BLOCKED with the question and continue.
3. shared/story: run the feat/readable-holds check in section 3. PR #814 from that branch is merged, but #817 on the same branch is still open. If #817 touches shared/story, write PARKED for Story and do everything else.
4. A1 changes shared/standalone-ui.css. When done, run `shasum -a 256 shared/standalone-ui.css` and put the hash in the PR description. The owner needs it before the fleet re-vendor pass.
5. Stop and report: the PR link, test counts, what is BLOCKED or PARKED, and the command to see the harness page.

You cannot ask questions: write BLOCKED with the question and continue with the next step that does not depend on it.
Rules: GitHub account curtismu7 only; no AI attribution anywhere (no "Generated with", no Co-Authored-By); own git worktree, never the main checkout; stage files explicitly (never git add -A); never force-push; never merge; never edit a vendored copy inside a lab; Mock only. Check uptime before heavy runs and send tests and builds to the Air with air-test.
```

## After it reports

The owner reviews the draft PR and merges it. Then the fleet re-vendor pass and the per-lab conversions can start, in the order set out in [`NEW-UI-2-SWEEP.md`](NEW-UI-2-SWEEP.md). Both wait for the new `standalone-ui.css` hash from step 4.
