# Handoff for Kimi: build the missing shared components (new UI, doc 0)

You work alone and cannot ask questions. **Owner:** curtismu7.

The whole brief is in the repo, and it is the only source of truth: `docs/NEW-UI-0-BUILD-COMPONENTS.md` in `curtismu7/AI-DEMO-Standalone` on `main` (added by #827; it replaces an earlier kickoff page and this page's older version). Read it first, then the pages it names. Do not work from any copy of it.

## Paste this to Kimi

```text
Build the missing shared components of the new UI. In curtismu7/AI-DEMO-Standalone, on main, read docs/NEW-UI-0-BUILD-COMPONENTS.md and follow it. Do not change any app.
Commit and push after each component, one draft PR. Stop and report when done.
You cannot ask questions: write BLOCKED with the question and continue with the next component.
GitHub account curtismu7 only, no AI attribution, own worktree, explicit staging, never force-push, Mock only, never merge. Tests first.
```

## What was true when this page was written (origin/main e18c87ba, checked)

- Nothing is built: all seven files in the doc 0 section 3 check were MISSING; no `final-ui/hitl-pilot-shared` branch existed; none of the A1 selectors (`.chip[data-tone]`, `.notice[data-tone]`, `.verdict[data-verdict]`, `.now`, `.well`, `.code-tag`, `.card-grid`, `.step-num`, `.field-error`) were in `shared/standalone-ui.css`. Re-run the section 3 check yourself before you build.
- The components are A1 to A6 (A6 is the live Story effects; its go is given and `feat/readable-holds` is on `main`).
- **Owner decision, 2026-11-30:** no compatibility test ids. Do not change `shared/top-menu`, the Mode control or any existing test id; the labs convert off `mode-select`, `theme-select`, `font-select`, `font-stepper` later.
- `ui-patterns` is red on `main` (stale vendored `standalone-ui.css` and `top-menu.css` in about 26 labs). That is expected and stays red until the sweep. Do not chase it, and do not start a fleet re-vendor.
- The owner needs `shasum -a 256 shared/standalone-ui.css` from your report: the re-vendor pass waits for it.
